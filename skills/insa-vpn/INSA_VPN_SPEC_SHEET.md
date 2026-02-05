# INSA VPN - Complete Specification Sheet

**Version**: 1.0.0
**Last Updated**: January 21, 2026
**Classification**: INTERNAL - Security Sensitive
**Binary**: `/usr/local/bin/insa-vpn`
**Config**: `/etc/insa-vpn/config.toml`

---

## 1. Executive Summary

INSA VPN is a unified military/industrial-grade VPN meeting NSA CNSA 2.0 and FIPS 140-3 requirements. It provides:
- **Layer 3 VPN** via TUN interface (`insa0`)
- **P2P Mesh Overlay** for remote execution, shells, and file transfer
- **Post-Quantum Cryptography** (ML-KEM-1024 + X25519 hybrid)
- **Automatic Failover** to WireGuard backup
- **RBAC + ACL** security policies

---

## 2. Architecture Overview

```
┌─────────────────────────────────────────────────────────────────────────┐
│                         INSA VPN Architecture                            │
├─────────────────────────────────────────────────────────────────────────┤
│                                                                          │
│  ┌───────────────────────────────────────────────────────────────────┐  │
│  │                        insa-vpn CLI                                │  │
│  │  Commands: daemon | tunnel | mesh | exec | shell | file | agent   │  │
│  └───────────────────────────────────────────────────────────────────┘  │
│                                    │                                     │
│         ┌──────────────────────────┼──────────────────────────┐         │
│         ▼                          ▼                          ▼         │
│  ┌─────────────┐          ┌─────────────────┐         ┌─────────────┐  │
│  │ insa-tunnel │          │   insa-mesh     │         │ insa-agent  │  │
│  │   Layer 3   │          │   App Overlay   │         │  AI Agents  │  │
│  │  TUN: insa0 │          │  Port: 9050     │         │  Sandboxed  │  │
│  └─────────────┘          └─────────────────┘         └─────────────┘  │
│         │                          │                          │         │
│         ▼                          ▼                          ▼         │
│  ┌─────────────┐          ┌─────────────────┐         ┌─────────────┐  │
│  │insa-security│◄────────►│   insa-crypto   │◄───────►│ insa-audit  │  │
│  │  ACL/RBAC   │          │   CNSA 2.0      │         │ NIST 800-53 │  │
│  └─────────────┘          └─────────────────┘         └─────────────┘  │
│                                                                          │
└─────────────────────────────────────────────────────────────────────────┘
```

---

## 3. Network Topology

### 3.1 VPN Networks

| Network | Subnet | Purpose | Interface |
|---------|--------|---------|-----------|
| SecureTunnel (Primary) | 10.200.0.0/24 | Production VPN | insa0 |
| WireGuard (Backup) | 10.201.0.0/24 | Failover | wg-fallback |
| Tailscale (Legacy) | 100.64.0.0/24 | Migration | tailscale0 |

### 3.2 Node IP Addresses

| Node ID | Node Name | SecureTunnel | WireGuard | Tailscale |
|---------|-----------|--------------|-----------|-----------|
| nas1 | insa-server-2 | 10.200.0.3 | 10.201.0.3 | 100.64.0.3 |
| admin | admin-laptop | 10.200.0.1 | 10.201.0.1 | 100.64.0.6 |
| gateway | insa-security-node | 10.200.0.2 | 10.201.0.2 | 100.64.0.5 |
| dev | insa-dev-server | 10.200.0.4 | 10.201.0.4 | 100.64.0.4 |

### 3.3 Ports

| Service | Port | Protocol | Description |
|---------|------|----------|-------------|
| Mesh Transport | 9050 | TCP | Primary mesh communication |
| Exec Server | 9002 | TCP | Remote command execution |
| File Transfer | 9003 | TCP | Push/pull file operations |
| Admin API | 9100 | TCP | REST API (localhost) |
| Metrics | 9101 | TCP | Prometheus metrics |
| PunchHole VPN | 51825 | UDP | SecureTunnel |
| WireGuard Backup | 51823 | UDP | Failover VPN |

---

## 4. CLI Reference

### 4.1 Global Options

```bash
insa-vpn [OPTIONS] <COMMAND>

Options:
  -c, --config <FILE>    Config file [default: /etc/insa-vpn/config.toml]
  -v, --verbose          Verbose output
  -h, --help             Print help
  -V, --version          Print version
```

### 4.2 Commands Reference

#### Daemon Commands

```bash
# Start daemon (creates TUN interface, binds mesh transport)
insa-vpn daemon start

# Stop daemon gracefully
insa-vpn daemon stop

# Show daemon status
insa-vpn daemon status

# Reload configuration without restart
insa-vpn daemon reload
```

**Daemon Behavior:**
- Creates TUN interface (e.g., `insa0`)
- Binds mesh transport on port 9050
- Spawns accept loop for incoming connections
- Initializes crypto (FIPS mode if configured)
- Starts failover monitor if enabled

#### Tunnel Commands

```bash
# Bring up TUN interface
insa-vpn tunnel up

# Bring down TUN interface
insa-vpn tunnel down

# Show tunnel status (interface, peers, routes)
insa-vpn tunnel status

# Show routing table
insa-vpn tunnel routes

# Manual failover to WireGuard backup
insa-vpn tunnel failover

# Restore to primary SecureTunnel
insa-vpn tunnel restore
```

**Tunnel States:**
- `NotCreated` - Interface doesn't exist
- `Created` - Interface created but not up
- `Up` - Interface active and routing traffic
- `Down` - Interface down (administratively)
- `Error` - Configuration or hardware error

#### Mesh Commands

```bash
# List all mesh peers with status
insa-vpn mesh peers

# Ping a specific peer
insa-vpn mesh ping <PEER_ID>

# Show mesh status (transport, connections)
insa-vpn mesh status
```

**Peer States:**
- `Disconnected` - No active connection
- `Connecting` - Handshake in progress
- `Connected` - Active encrypted session
- `Failed` - Connection failed

#### Remote Execution

```bash
# Execute command on single peer
insa-vpn exec <PEER_ID> "<COMMAND>"

# Execute on all peers
insa-vpn exec <PEER_ID> "<COMMAND>" --all

# Examples:
insa-vpn exec dev "uname -a"
insa-vpn exec gateway "docker ps"
insa-vpn exec nas1 "systemctl status insa-vpn" --all
```

**Exec Protocol:**
1. Connect to peer's mesh port (9050)
2. Send handshake (0x01)
3. Send ExecRequest (0x10) with command
4. Receive ExecResponse (0x11) with exit_code, stdout, stderr

**ExecResult Structure:**
```rust
struct ExecResult {
    exit_code: i32,      // -1 if killed by signal
    stdout: String,
    stderr: String,
    duration_ms: u64,
}
```

#### Interactive Shell

```bash
# Start interactive shell on peer
insa-vpn shell <PEER_ID>

# Example:
insa-vpn shell dev
# Now in shell on dev...
$ hostname
insa-dev-server
$ exit
```

**Shell Protocol:**
- Message types: ShellStart (0x20), ShellData (0x21), ShellResize (0x22), ShellClose (0x23)
- Default shell: `/bin/bash`
- Default terminal: 80x24

#### File Transfer

```bash
# Push file to peer
insa-vpn file push <LOCAL_PATH> <PEER>:<REMOTE_PATH>

# Pull file from peer
insa-vpn file pull <PEER>:<REMOTE_PATH> <LOCAL_PATH>

# Sync files bidirectionally
insa-vpn file sync <PEER_ID> <SRC> <DST>

# Examples:
insa-vpn file push ./script.sh dev:/tmp/script.sh
insa-vpn file pull gateway:/etc/hosts ./gateway-hosts
insa-vpn file sync dev /home/wil/project /opt/project
```

**File Transfer Implementation:**
- Uses base64 encoding over exec for portability
- Chunk size: 65536 bytes (64KB)
- Max file size: 1GB (configurable)

#### Agent Management

```bash
# Start agent on peer
insa-vpn agent start <AGENT_NAME> --peer <PEER_ID>

# Stop running agent
insa-vpn agent stop <AGENT_ID>

# List all agents
insa-vpn agent list

# View agent logs
insa-vpn agent logs <AGENT_ID> [--lines 100]

# Examples:
insa-vpn agent start claude-code --peer dev
insa-vpn agent list
insa-vpn agent logs abc123-def456 --lines 50
insa-vpn agent stop abc123-def456
```

**Agent States:**
- `Starting` - Agent process launching
- `Running` - Agent actively executing
- `Idle` - Agent waiting for tasks
- `Stopping` - Agent shutting down
- `Stopped` - Agent terminated normally
- `Failed` - Agent crashed or errored

**Known Agents:**
- `claude-code` → `/usr/local/bin/claude-code`
- `custom-agent` → `/usr/local/bin/custom-agent`

#### Security Commands

```bash
# Show security posture summary
insa-vpn security status

# Run compliance audit (IEC 62443, NIST 800-53)
insa-vpn security audit

# Rotate cryptographic keys
insa-vpn security rotate-keys

# ACL management
insa-vpn security acl show
insa-vpn security acl add "<RULE>"
insa-vpn security acl remove <RULE_ID>

# Examples:
insa-vpn security status
insa-vpn security acl add "admin:allow:*"
insa-vpn security acl add "dev:deny:shell"
```

**ACL Rule Format:**
```
<peer_pattern>:<action>:<operation>

peer_pattern: * (all), peer_id, prefix*
action: allow, deny
operation: exec, shell, file, tunnel, agent, * (all)
```

#### Administration

```bash
# Generate new keypair
insa-vpn admin keygen [--output /etc/insa-vpn]

# Export config for peer distribution
insa-vpn admin export-config <OUTPUT_FILE>

# Import peer configuration
insa-vpn admin import-peer <CONFIG_FILE>

# Show Prometheus metrics
insa-vpn admin metrics

# Health check
insa-vpn admin health

# Validate configuration file
insa-vpn admin validate-config

# Migrate from legacy systems
insa-vpn admin migrate \
    --securetunnel /etc/punchhole/securetunnel.toml \
    --mesh /etc/punchhole/mesh.toml \
    --output /etc/insa-vpn/config.toml
```

#### Dashboard

```bash
# Launch interactive TUI dashboard
insa-vpn dashboard
```

**Dashboard Features:**
- Real-time system metrics (CPU, memory, network)
- Peer status visualization
- Tunnel health monitoring
- Agent activity log

---

## 5. Configuration Reference

### 5.1 Configuration File Structure

```toml
# /etc/insa-vpn/config.toml

#─────────────────────────────────────────────────────────────────────────
# Node Identity
#─────────────────────────────────────────────────────────────────────────
[node]
id = "nas1"                          # Unique node identifier (required)
name = "insa-server-2"               # Human-readable name

#─────────────────────────────────────────────────────────────────────────
# Cryptography (CNSA 2.0 Compliant)
#─────────────────────────────────────────────────────────────────────────
[crypto]
pqc_algorithm = "ML-KEM-1024"        # FIPS 203 post-quantum KEM
symmetric = "AES-256-GCM"            # FIPS 197 symmetric encryption
hash = "SHA-384"                     # FIPS 180-4 hash function
hybrid_mode = true                   # X25519 + ML-KEM combined
fips_mode = false                    # Enable FIPS 140-3 mode

[crypto.keys]
storage = "file"                     # file | tpm2 | pkcs11 | memory
private_key_file = "/etc/insa-vpn/private.key"
public_key_file = "/etc/insa-vpn/public.key"

[crypto.session]
static_key_usage = "authentication"  # Static keys for auth only
ephemeral_keys = true                # Fresh keys per session
ephemeral_algorithm = "X25519+ML-KEM-1024"
session_key_lifetime = 3600          # 1 hour (seconds)
rekey_before_expiry = 300            # 5 minutes before expiry

#─────────────────────────────────────────────────────────────────────────
# Tunnel Configuration (Layer 3 VPN)
#─────────────────────────────────────────────────────────────────────────
[tunnel]
enabled = true
interface = "insa0"                  # TUN interface name
address = "10.200.0.3/24"           # CIDR address
mtu = 1400                          # MTU size
dns = ["10.200.0.1"]                # DNS servers

[tunnel.routing]
advertise_subnets = ["192.168.1.0/24"]  # Subnets to advertise
accept_routes = true                 # Accept routes from peers

[tunnel.onion]
enabled = false                      # 3-hop onion routing (optional)
guard_nodes = ["gateway"]
exit_nodes = ["dev"]

[tunnel.failover]
enabled = true
backup = "wireguard"                 # Backup VPN type
interface = "wg-fallback"            # Backup interface name
check_interval = 10                  # Health check interval (seconds)
fail_threshold = 3                   # Failures before failover
recovery_threshold = 5               # Successes before recovery

#─────────────────────────────────────────────────────────────────────────
# Mesh Configuration (Application Overlay)
#─────────────────────────────────────────────────────────────────────────
[mesh]
enabled = true
listen = "0.0.0.0:9050"              # Mesh transport address

[mesh.exec]
enabled = true
port = 9002                          # Exec server port
allowed_commands = ["*"]             # Empty = all allowed, or ["docker", "systemctl"]
timeout = 300                        # Command timeout (seconds)

[mesh.shell]
enabled = true
default_shell = "/bin/bash"
cols = 80                            # Terminal width
rows = 24                            # Terminal height

[mesh.file]
enabled = true
port = 9003
max_size = "1GB"                     # Maximum file size
allowed_paths = []                   # Empty = all allowed
denied_paths = []                    # Paths to deny

[mesh.agents]
enabled = true
allowed = ["claude-code", "custom-agent"]
sandbox = true                       # Sandbox agent execution
max_concurrent = 5                   # Max concurrent agents

#─────────────────────────────────────────────────────────────────────────
# Peer Definitions
#─────────────────────────────────────────────────────────────────────────
[[peers]]
id = "admin"
name = "admin-laptop"
public_key = "base64_encoded_public_key_here"
endpoints = ["10.201.0.1:9050", "100.64.0.6:9050"]
tunnel_ip = "10.200.0.1"
role = "administrator"

[[peers]]
id = "gateway"
name = "insa-security-node"
public_key = "base64_encoded_public_key_here"
endpoints = ["10.201.0.2:9050", "100.64.0.5:9050"]
tunnel_ip = "10.200.0.2"
role = "gateway"

[[peers]]
id = "dev"
name = "insa-dev-server"
public_key = "base64_encoded_public_key_here"
endpoints = ["10.201.0.4:9050", "100.64.0.4:9050"]
tunnel_ip = "10.200.0.4"
role = "developer"

#─────────────────────────────────────────────────────────────────────────
# Security Policies
#─────────────────────────────────────────────────────────────────────────
[security]
zero_trust = true                    # Verify everything
require_mutual_auth = true           # Two-way authentication
certificate_pinning = true           # Pin peer certificates
key_rotation_days = 30               # Rotate keys every 30 days

[security.acl]
default = "deny"                     # Default deny all
rules = [
    { peer = "admin", allow = ["*"], deny = [], priority = 100 },
    { peer = "gateway", allow = ["tunnel", "exec"], deny = [], priority = 90 },
    { peer = "dev", allow = ["exec", "file"], deny = ["shell"], priority = 80 },
]

[security.rbac]
enabled = true
roles_file = "/etc/insa-vpn/roles.toml"

#─────────────────────────────────────────────────────────────────────────
# Audit Logging (NIST 800-53 Compliant)
#─────────────────────────────────────────────────────────────────────────
[audit]
enabled = true
syslog = true
syslog_facility = "local0"
structured_json = true
retention_days = 365
log_file = "/var/log/insa-vpn/audit.log"
integrity_protection = true          # Hash chain for tamper detection
hash_algorithm = "SHA-384"
sign_entries = false                 # Sign with node key
remote_syslog = "10.200.0.1:514"    # Remote syslog server
remote_syslog_tls = true

[audit.events]
connection = true
authentication = true
command_execution = true
file_transfer = true
key_rotation = true
policy_change = true
acl_violation = true
failover = true

#─────────────────────────────────────────────────────────────────────────
# Administration Interface
#─────────────────────────────────────────────────────────────────────────
[admin]
api_enabled = true
listen = "127.0.0.1:9100"            # REST API (localhost only)
metrics_enabled = true
metrics_port = 9101
metrics_listen = "0.0.0.0"           # Prometheus endpoint

[admin.auth]
required = true
method = "token"                     # token | mutual_tls | unix_socket_creds
token_env = "INSA_VPN_ADMIN_TOKEN"

[admin.rate_limit]
requests_per_minute = 60
burst = 10
```

### 5.2 Configuration Defaults

| Setting | Default Value | Description |
|---------|---------------|-------------|
| crypto.pqc_algorithm | ML-KEM-1024 | Post-quantum algorithm |
| crypto.symmetric | AES-256-GCM | Symmetric encryption |
| crypto.hash | SHA-384 | Hash function |
| crypto.hybrid_mode | true | X25519 + ML-KEM |
| crypto.fips_mode | false | FIPS 140-3 mode |
| crypto.keys.storage | file | Key storage backend |
| crypto.session.session_key_lifetime | 3600 | Session lifetime (sec) |
| crypto.session.rekey_before_expiry | 300 | Rekey interval (sec) |
| tunnel.interface | insa0 | TUN interface name |
| tunnel.mtu | 1400 | MTU size |
| tunnel.failover.check_interval | 10 | Health check (sec) |
| tunnel.failover.fail_threshold | 3 | Failures to failover |
| tunnel.failover.recovery_threshold | 5 | Successes to recover |
| mesh.listen | 0.0.0.0:9050 | Mesh transport addr |
| mesh.exec.port | 9002 | Exec server port |
| mesh.exec.timeout | 300 | Command timeout (sec) |
| mesh.shell.default_shell | /bin/bash | Default shell |
| mesh.file.port | 9003 | File transfer port |
| mesh.file.max_size | 1GB | Max file size |
| security.acl.default | deny | Default ACL action |
| security.key_rotation_days | 30 | Key rotation interval |
| audit.retention_days | 365 | Log retention period |
| admin.listen | 127.0.0.1:9100 | Admin API address |
| admin.metrics_port | 9101 | Prometheus port |
| admin.rate_limit.requests_per_minute | 60 | Rate limit |

---

## 6. Cryptographic Specification

### 6.1 Algorithms

| Function | Algorithm | Standard | Key Size |
|----------|-----------|----------|----------|
| Key Exchange (PQC) | ML-KEM-1024 | FIPS 203 | 1568B pub / 3168B priv |
| Key Exchange (Classical) | X25519 | RFC 7748 | 32B |
| Symmetric Encryption | AES-256-GCM | FIPS 197 | 32B key / 12B nonce |
| Hash Function | SHA-384 | FIPS 180-4 | 48B digest |
| Digital Signatures | ML-DSA-87 | FIPS 204 | 2592B pub / 4896B priv |
| Key Derivation | HKDF-SHA-384 | RFC 5869 | Variable |
| Protocol | Noise_XX | Noise Framework | - |

### 6.2 Hybrid Key Exchange

```
                     Initiator                         Responder
                        │                                  │
    Generate ephemeral: │                                  │
    (x25519_eph, pk_e)  │     ─── e ──────────────────►   │
    (mlkem_eph, pk_m)   │     ─── pk_m ───────────────►   │
                        │                                  │ Encapsulate:
                        │                                  │ x25519_ss = DH(e, s)
                        │                                  │ mlkem_ss, ct = Encap(pk_m)
                        │     ◄── s, ct, encrypted ───    │
    Decapsulate:        │                                  │
    x25519_ss = DH(s,e) │                                  │
    mlkem_ss = Decap(ct)│                                  │
                        │                                  │
    Combined SS:        │                                  │
    hkdf_sha384(        │                                  │
      "INSA-VPN.hybrid.v1",                                │
      x25519_ss || mlkem_ss || pk_e || pk_m                │
    )                   │                                  │
```

### 6.3 Constants

```rust
// ML-KEM-1024
pub const MLKEM_PUBLIC_KEY_SIZE: usize = 1568;
pub const MLKEM_SECRET_KEY_SIZE: usize = 3168;
pub const MLKEM_CIPHERTEXT_SIZE: usize = 1568;
pub const MLKEM_SHARED_SECRET_SIZE: usize = 32;

// X25519
pub const X25519_PUBLIC_KEY_SIZE: usize = 32;
pub const X25519_SECRET_KEY_SIZE: usize = 32;

// AES-256-GCM
pub const AES_KEY_SIZE: usize = 32;
pub const AES_NONCE_SIZE: usize = 12;
pub const AES_TAG_SIZE: usize = 16;

// SHA-384
pub const SHA384_DIGEST_SIZE: usize = 48;

// Noise
pub const MAX_NOISE_MESSAGE_SIZE: usize = 65535;

// Double Ratchet
pub const MAX_SKIP_KEYS: u32 = 1000;
pub const CHAIN_KEY_SIZE: usize = 32;
pub const MESSAGE_KEY_SIZE: usize = 32;

// Domain Separation
pub const HYBRID_KEM_DOMAIN: &[u8] = b"INSA-VPN.hybrid-kem.v1";
pub const ROOT_CHAIN_DOMAIN: &[u8] = b"INSA-VPN.ratchet.root.v1";
pub const SEND_CHAIN_DOMAIN: &[u8] = b"INSA-VPN.ratchet.send.v1";
pub const RECV_CHAIN_DOMAIN: &[u8] = b"INSA-VPN.ratchet.recv.v1";
```

---

## 7. Binary Protocol Specification

### 7.1 Message Format

```
┌────────┬─────────────┬─────────────────────────────────────┐
│ Type   │ Length      │ Payload                              │
│ 1 byte │ 4 bytes BE  │ N bytes                              │
└────────┴─────────────┴─────────────────────────────────────┘
```

### 7.2 Message Types

| Type | Value | Direction | Description |
|------|-------|-----------|-------------|
| Handshake | 0x01 | Bidirectional | Initial connection setup |
| ExecRequest | 0x10 | Client → Server | Command execution request |
| ExecResponse | 0x11 | Server → Client | Command execution result |
| ShellStart | 0x20 | Client → Server | Start shell session |
| ShellData | 0x21 | Bidirectional | Shell I/O data |
| ShellResize | 0x22 | Client → Server | Terminal resize |
| ShellClose | 0x23 | Bidirectional | Close shell session |
| FilePushRequest | 0x30 | Client → Server | Initiate file push |
| FilePushData | 0x31 | Client → Server | File chunk data |
| FilePushComplete | 0x32 | Client → Server | File push complete |
| FilePullRequest | 0x33 | Client → Server | Request file pull |
| FilePullResponse | 0x34 | Server → Client | File pull response |
| Ping | 0xF0 | Bidirectional | Keep-alive |
| Pong | 0xF1 | Bidirectional | Keep-alive response |
| Error | 0xFF | Bidirectional | Error message |

### 7.3 Handshake Payload

```
┌─────────────────────────────────────────────────────────────┐
│ node_id_length: 4 bytes (BE)                                │
│ node_id: N bytes (UTF-8)                                    │
│ public_key_length: 4 bytes (BE)                             │
│ public_key: 1600 bytes (X25519 32B + ML-KEM 1568B)         │
└─────────────────────────────────────────────────────────────┘
```

### 7.4 ExecRequest Payload

```
┌─────────────────────────────────────────────────────────────┐
│ command_length: 4 bytes (BE)                                │
│ command: N bytes (UTF-8)                                    │
│ cwd_length: 4 bytes (BE)                                    │
│ cwd: N bytes (UTF-8, optional)                              │
│ timeout: 4 bytes (BE, seconds)                              │
└─────────────────────────────────────────────────────────────┘
```

### 7.5 ExecResponse Payload

```
┌─────────────────────────────────────────────────────────────┐
│ exit_code: 4 bytes (BE, signed)                             │
│ stdout_length: 4 bytes (BE)                                 │
│ stdout: N bytes (UTF-8)                                     │
│ stderr_length: 4 bytes (BE)                                 │
│ stderr: N bytes (UTF-8)                                     │
│ duration_ms: 8 bytes (BE)                                   │
└─────────────────────────────────────────────────────────────┘
```

---

## 8. Systemd Service

### 8.1 Service File

```ini
# /etc/systemd/system/insa-vpn.service
[Unit]
Description=INSA VPN - CNSA 2.0 Compliant Unified VPN
After=network-online.target
Wants=network-online.target

[Service]
Type=notify
ExecStart=/usr/local/bin/insa-vpn daemon start
ExecReload=/bin/kill -HUP $MAINPID
Restart=always
RestartSec=5
WatchdogSec=30

# Security hardening
NoNewPrivileges=yes
ProtectSystem=strict
ProtectHome=read-only
PrivateTmp=no
MemoryDenyWriteExecute=yes
ReadWritePaths=/etc/insa-vpn /var/log/insa-vpn /var/run/insa-vpn /var/lib/insa-vpn /tmp

[Install]
WantedBy=multi-user.target
```

### 8.2 Service Commands

```bash
# Start service
sudo systemctl start insa-vpn

# Stop service
sudo systemctl stop insa-vpn

# Restart service
sudo systemctl restart insa-vpn

# Reload configuration
sudo systemctl reload insa-vpn

# Enable on boot
sudo systemctl enable insa-vpn

# Check status
sudo systemctl status insa-vpn

# View logs
journalctl -u insa-vpn -f
journalctl -u insa-vpn --since "1 hour ago"
```

---

## 9. File Locations

| Path | Purpose |
|------|---------|
| `/usr/local/bin/insa-vpn` | Main binary |
| `/etc/insa-vpn/config.toml` | Configuration file |
| `/etc/insa-vpn/private.key` | Private key (PEM) |
| `/etc/insa-vpn/public.key` | Public key (PEM) |
| `/etc/insa-vpn/roles.toml` | RBAC roles definition |
| `/var/log/insa-vpn/audit.log` | Audit log |
| `/var/log/insa-vpn/vpn.log` | VPN daemon log |
| `/var/run/insa-vpn/insa-vpn.pid` | PID file |
| `/var/run/insa-vpn/insa-vpn.sock` | IPC socket |
| `/var/lib/insa-vpn/` | Persistent state |
| `/tmp/insa-vpn.sock` | IPC socket (default) |

---

## 10. Error Codes

### 10.1 Exit Codes

| Code | Meaning |
|------|---------|
| 0 | Success |
| 1 | General error |
| 2 | Configuration error |
| 3 | Permission denied |
| 4 | Peer not found |
| 5 | Connection failed |
| 6 | Authentication failed |
| 7 | Timeout |
| 8 | Protocol error |

### 10.2 Error Types

```rust
// CryptoError
FipsInitFailed, KeyGenFailed, EncapsulationFailed, DecapsulationFailed,
EncryptionFailed, DecryptionFailed, InvalidKeySize, InvalidNonceSize,
InvalidCiphertext, AuthenticationFailed, NoiseError, RatchetError,
KeyExpired, ReplayDetected, RngFailed, SerializationError, HkdfFailed

// TunnelError
DeviceNotFound, InterfaceError, InvalidAddress, RoutingError,
FailoverError, ConfigurationError

// MeshError
PeerNotFound, ConnectionFailed, ProtocolError, CommandNotAllowed,
ShellError, FileNotFound, TransferFailed, Timeout, Closed

// SecurityError
AuthenticationFailed, AuthorizationDenied, InvalidCredentials,
PermissionDenied, PeerNotFound, RoleDenied, SignatureVerificationFailed

// AuditError
WriteError, ReadError, CompressionError, SyslogError, HashChainBroken,
SignatureVerificationFailed

// AgentError
SpawnFailed, ConfigError, InvalidAgentType, TimeoutExceeded,
SandboxError, CommunicationError
```

---

## 11. Compliance Matrix

| Standard | Requirement | Implementation |
|----------|-------------|----------------|
| NSA CNSA 2.0 | ML-KEM-1024 | pqcrypto-kyber 0.8 |
| NSA CNSA 2.0 | AES-256 | aws-lc-rs FIPS |
| NSA CNSA 2.0 | SHA-384+ | aws-lc-rs |
| FIPS 140-3 | Validated module | aws-lc-rs Level 1 |
| FIPS 203 | ML-KEM | pqcrypto-kyber |
| NIST 800-53 | AU-2 Audit events | insa-audit |
| NIST 800-53 | AU-9 Audit protection | Hash chain |
| NIST 800-53 | AU-10 Non-repudiation | Digital signatures |
| NIST 800-53 | SC-12 Key management | HSM/TPM support |
| NIST 800-53 | SC-13 Crypto protection | FIPS algorithms |
| CISA Zero Trust | Identity verification | Mutual Noise XX |
| CISA Zero Trust | Device validation | Certificate pinning |
| CISA Zero Trust | Network segmentation | ACL + RBAC |
| IEC 62443 SL3 | FR 1 Authentication | Multi-factor capable |
| IEC 62443 SL3 | FR 2 Use Control | RBAC + ACL |
| IEC 62443 SL3 | FR 3 System Integrity | Hash chain audit |
| IEC 62443 SL3 | FR 4 Confidentiality | PQC + AES-256 |

---

## 12. Troubleshooting

### 12.1 Common Issues

**Daemon won't start:**
```bash
# Check systemd status
systemctl status insa-vpn

# Check for port conflicts
ss -tlnp | grep 9050

# Check config validity
insa-vpn admin validate-config

# Check permissions
ls -la /etc/insa-vpn/
```

**Peer connection failed:**
```bash
# Check mesh status
insa-vpn mesh status
insa-vpn mesh peers

# Test connectivity
ping 10.201.0.4  # WireGuard backup
insa-vpn mesh ping dev

# Check firewall
sudo iptables -L -n | grep 9050
```

**Exec commands failing:**
```bash
# Test locally first
insa-vpn exec nas1 "hostname"

# Check ACL rules
insa-vpn security acl show

# Check allowed commands in config
grep allowed_commands /etc/insa-vpn/config.toml
```

**File transfer issues:**
```bash
# Check PrivateTmp
systemctl show insa-vpn | grep PrivateTmp

# Test with small file first
echo "test" > /tmp/test.txt
insa-vpn file push /tmp/test.txt dev:/tmp/test.txt
```

### 12.2 Diagnostic Commands

```bash
# Full health check
insa-vpn admin health

# View metrics
curl -s http://localhost:9101/metrics

# Check tunnel interface
ip addr show insa0
ip route | grep insa0

# Check WireGuard backup
sudo wg show wg-fallback

# View recent logs
journalctl -u insa-vpn --since "10 minutes ago" --no-pager
```

---

## 13. Quick Reference

### 13.1 Essential Commands

```bash
# Status checks
insa-vpn daemon status
insa-vpn tunnel status
insa-vpn mesh peers
insa-vpn admin health

# Remote operations
insa-vpn exec <peer> "<command>"
insa-vpn shell <peer>
insa-vpn file push <local> <peer>:<remote>
insa-vpn file pull <peer>:<remote> <local>

# Service management
sudo systemctl start/stop/restart insa-vpn
sudo systemctl status insa-vpn
journalctl -u insa-vpn -f
```

### 13.2 Network Quick Reference

```
Primary VPN: 10.200.0.0/24 (insa0)
Backup VPN:  10.201.0.0/24 (wg-fallback)
Legacy:      100.64.0.0/24 (tailscale)

nas1:    10.200.0.3 / 10.201.0.3
admin:   10.200.0.1 / 10.201.0.1
gateway: 10.200.0.2 / 10.201.0.2
dev:     10.200.0.4 / 10.201.0.4

Mesh Port: 9050
Exec Port: 9002
Admin API: 127.0.0.1:9100
Metrics:   0.0.0.0:9101
```

---

**Document Version**: 1.0.0
**Created**: January 21, 2026
**Author**: Claude Code AI
**Classification**: INTERNAL USE ONLY - SECURITY SENSITIVE
