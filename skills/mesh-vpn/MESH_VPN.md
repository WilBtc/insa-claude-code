# INSA Punchhole Mesh VPN

**Version:** 0.1.0
**Type:** P2P Mesh VPN with AI Agent Orchestration
**Protocol:** QUIC + Noise Protocol + WireGuard

## Architecture

```
┌─────────────────────────────────────────────────────────┐
│                   INSA MESH NETWORK                     │
│                      (insa-mesh)                        │
└─────────────────────────┬───────────────────────────────┘
                          │
        ┌─────────────────┼─────────────────┐
        ▼                 ▼                 ▼
   ┌─────────┐       ┌─────────┐       ┌─────────┐
   │  nas1   │◄─────►│   dev   │◄─────►│ gateway │
   │ .0.3    │       │  .0.4   │       │  .0.5   │
   │:9010    │       │ :9000   │       │ :9000   │
   └─────────┘       └─────────┘       └─────────┘
        ▲                 ▲                 ▲
        │                 │                 │
        └─────────────────┼─────────────────┘
                          │
                    ┌─────────┐
                    │ pixel9  │
                    │  .0.8   │
                    │ :9000   │
                    └─────────┘
```

## Nodes

| Node ID | IP Address | Port | Role | Status |
|---------|------------|------|------|--------|
| **nas1** | 100.64.0.3 | 9010 | Primary Server | ✅ Online |
| **dev** | 100.64.0.4 | 9000 | Dev Server | ✅ Online |
| **gateway** | 100.64.0.5 | 9000 | Security Gateway | ⚫ Offline |
| **pixel9** | 100.64.0.8 | 9000 | Mobile Admin | ⚫ Offline |

## Security Features

| Feature | Status | Description |
|---------|--------|-------------|
| Transport | QUIC | Native QUIC protocol |
| Cert Pinning | ✅ Enabled | 3 pinned certificates |
| Rate Limiting | ✅ Enabled | Max 5 conn/IP |
| DoS Protection | ✅ Active | Automatic protection |
| Traffic Padding | ✅ Active | Prevents traffic analysis |
| Audit Logging | ✅ Enabled | Full audit trail |
| PQC Hybrid | ✅ Active | Post-quantum ready |

### Encryption Layers
1. **Layer 1:** VPN (WireGuard/Headscale) - Required
2. **Layer 2:** QUIC TLS 1.3 - Active
3. **Layer 3:** Noise Protocol XX - Active
4. **Layer 4:** Traffic Padding - Active

**Security Score: 100/100**

## CLI Commands

### Status & Peers
```bash
# Show mesh status
punchhole-mesh status

# List all peers
punchhole-mesh peers

# Security status
punchhole-mesh security

# Validate configuration
punchhole-mesh validate
```

### Remote Execution
```bash
# Execute command on peer
punchhole-mesh exec dev "uname -a"
punchhole-mesh exec nas1 "docker ps"

# Interactive shell (like SSH)
punchhole-mesh shell dev

# Run script on peer
punchhole-mesh run dev /path/to/script.sh
```

### File Transfer
```bash
# Push file to peer
punchhole-mesh file push ./local.txt dev:/tmp/remote.txt

# Pull file from peer
punchhole-mesh file pull dev:/tmp/file.txt ./local.txt

# Sync directory
punchhole-mesh file sync ./local-dir dev:/remote-dir
```

### AI Agent Management
```bash
# Start Claude Code agent on peer
punchhole-mesh agent start claude-code --peer dev

# Start Ollama on peer
punchhole-mesh agent start ollama --peer nas1

# Check agent status
punchhole-mesh agent status --all

# List running agents
punchhole-mesh agent list

# Send task to agent
punchhole-mesh agent task claude-code --peer dev "Analyze the codebase"

# Stop agent
punchhole-mesh agent stop ollama --peer nas1
```

### Deployment
```bash
# Deploy config to peer
punchhole-mesh deploy config.toml --peer dev

# Deploy to all peers
punchhole-mesh deploy config.toml --all
```

### Secrets Management
```bash
# List secrets
punchhole-mesh secrets list

# Set secret
punchhole-mesh secrets set API_KEY "secret-value"

# Get secret
punchhole-mesh secrets get API_KEY

# Delete secret
punchhole-mesh secrets delete API_KEY
```

## Claude Code Skill

### JavaScript API
```javascript
const MeshVPN = require('~/.claude/skills/mesh-vpn/index.cjs');
const mesh = new MeshVPN();

// Status
mesh.status();              // Daemon status
mesh.peers();               // All peers (JSON)
mesh.onlinePeers();         // Online peers only
mesh.summary();             // Full summary

// Remote Execution
mesh.exec('dev', 'uname -a');        // Execute on dev
mesh.execAll('docker ps');           // Execute on all peers

// File Transfer
mesh.push('./local.txt', 'dev:/tmp/remote.txt');
mesh.pull('dev:/tmp/file.txt', './local.txt');
mesh.sync('./local-dir', 'dev:/remote-dir');

// AI Agents
mesh.agentStart('claude-code', 'dev');
mesh.agentStop('ollama', 'nas1');
mesh.agentStatus();
mesh.agentList();
mesh.agentTask('claude-code', 'dev', 'Review this PR');

// Security
mesh.security();
mesh.healthCheck();
```

### CLI
```bash
node ~/.claude/skills/mesh-vpn/index.cjs status
node ~/.claude/skills/mesh-vpn/index.cjs peers
node ~/.claude/skills/mesh-vpn/index.cjs exec dev "docker ps"
node ~/.claude/skills/mesh-vpn/index.cjs summary
node ~/.claude/skills/mesh-vpn/index.cjs health
```

## Configuration

Location: `~/.config/punchhole-mesh/config.toml`

```toml
[node]
node_id = "nas1"
listen_addr = "0.0.0.0:9010"

[[peers.bootstrap_peers]]
node_id = "dev"
addresses = ["100.64.0.4:9000"]

[[peers.bootstrap_peers]]
node_id = "gateway"
addresses = ["100.64.0.5:9000"]

[network]
max_connections_per_peer = 3
connection_timeout_secs = 15
keepalive_interval_secs = 15

[discovery]
enable_mdns = true
enable_dht = true

[dht]
dht_port = 9001
mesh_id = "insa-mesh"
```

## Use Cases

### 1. Remote Server Administration
```bash
# Check all servers
punchhole-mesh exec dev "df -h"
punchhole-mesh exec gateway "systemctl status"

# Deploy updates
punchhole-mesh file push ./update.sh dev:/tmp/
punchhole-mesh exec dev "chmod +x /tmp/update.sh && /tmp/update.sh"
```

### 2. AI Agent Orchestration
```bash
# Start Claude Code on dev server
punchhole-mesh agent start claude-code --peer dev

# Send coding task
punchhole-mesh agent task claude-code --peer dev "Fix the authentication bug"

# Check progress
punchhole-mesh agent status claude-code --peer dev
```

### 3. Distributed Backup
```bash
# Sync backup directory
punchhole-mesh file sync /backup dev:/archive

# Verify integrity
punchhole-mesh exec dev "sha256sum /archive/*"
```

### 4. Security Monitoring
```bash
# Check security on all nodes
punchhole-mesh exec-all "cat /var/log/auth.log | tail -20"

# Deploy security config
punchhole-mesh deploy security.toml --all
```

---
*INSA Mesh VPN - Secure P2P Infrastructure*
