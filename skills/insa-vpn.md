# INSA VPN Skill

**Full admin control over INSA VPN - CNSA 2.0 compliant unified VPN**

## Quick Reference

### Status Commands
```bash
insa-vpn daemon status     # Daemon status
insa-vpn tunnel status     # Tunnel interface status
insa-vpn mesh peers        # List all mesh peers
insa-vpn admin health      # Full health check
```

### Remote Operations
```bash
insa-vpn exec <peer> "<cmd>"           # Execute command on peer
insa-vpn shell <peer>                  # Interactive shell
insa-vpn file push <local> <peer>:<remote>  # Push file
insa-vpn file pull <peer>:<remote> <local>  # Pull file
```

### Failover Management
```bash
insa-vpn tunnel failover   # Switch to WireGuard backup
insa-vpn tunnel restore    # Return to primary SecureTunnel
```

## Node Reference

| Node | Name | SecureTunnel IP | WireGuard IP |
|------|------|-----------------|--------------|
| nas1 | insa-server-2 | 10.200.0.3 | 10.201.0.3 |
| admin | admin-laptop | 10.200.0.1 | 10.201.0.1 |
| gateway | insa-security-node | 10.200.0.2 | 10.201.0.2 |
| dev | insa-dev-server | 10.200.0.4 | 10.201.0.4 |

## JavaScript Skill API

```javascript
const InsaVpn = require('~/.claude/skills/insa-vpn/index.cjs');
const vpn = new InsaVpn();

// Status
vpn.daemonStatus();
vpn.tunnelStatus();
vpn.meshPeers();
vpn.onlinePeers();

// Remote execution
vpn.exec('dev', 'hostname');
vpn.execAll('uname -a');
vpn.shell('dev');  // Returns command to run

// File transfer
vpn.filePush('./local.txt', 'dev', '/tmp/remote.txt');
vpn.filePull('dev', '/tmp/remote.txt', './local.txt');
vpn.deployToAll('./script.sh', '/opt/script.sh');

// Agents
vpn.agentStart('claude-code', 'dev');
vpn.agentList();
vpn.agentStop('agent-id');

// Security
vpn.securityStatus();
vpn.securityAudit();
vpn.aclShow();
vpn.aclAdd('dev', 'allow', 'exec');

// Composite operations
vpn.fullHealthCheck();
vpn.quickNetworkTest();
vpn.summary();
```

## Hooks API

```javascript
const hooks = require('~/.claude/skills/insa-vpn/hooks.cjs');

// Health monitoring
hooks.healthCheck();
hooks.connectivityMonitor();
hooks.failoverMonitor();
hooks.securityMonitor();

// Auto-healing
hooks.autoHeal({ dryRun: true });   // Preview fixes
hooks.autoHeal({ dryRun: false });  // Apply fixes

// Validation
hooks.preExecValidation('dev', 'rm -rf /');  // Blocked
hooks.preExecValidation('dev', 'ls -la');    // Allowed
```

## CLI Commands

```bash
# Skill CLI
node ~/.claude/skills/insa-vpn/index.cjs status
node ~/.claude/skills/insa-vpn/index.cjs health
node ~/.claude/skills/insa-vpn/index.cjs peers
node ~/.claude/skills/insa-vpn/index.cjs exec dev "hostname"
node ~/.claude/skills/insa-vpn/index.cjs exec-all "uname -a"
node ~/.claude/skills/insa-vpn/index.cjs network-test
node ~/.claude/skills/insa-vpn/index.cjs summary

# Hooks CLI
node ~/.claude/skills/insa-vpn/hooks.cjs health
node ~/.claude/skills/insa-vpn/hooks.cjs connectivity
node ~/.claude/skills/insa-vpn/hooks.cjs failover
node ~/.claude/skills/insa-vpn/hooks.cjs security
node ~/.claude/skills/insa-vpn/hooks.cjs heal-dry
node ~/.claude/skills/insa-vpn/hooks.cjs heal
```

## Systemd Service

```bash
# Service management
sudo systemctl start insa-vpn
sudo systemctl stop insa-vpn
sudo systemctl restart insa-vpn
sudo systemctl reload insa-vpn
sudo systemctl status insa-vpn

# Logs
journalctl -u insa-vpn -f
journalctl -u insa-vpn --since "1 hour ago"
```

## Configuration

**Config file:** `/etc/insa-vpn/config.toml`

Key sections:
- `[node]` - Node identity
- `[crypto]` - CNSA 2.0 crypto settings
- `[tunnel]` - TUN interface config
- `[mesh]` - P2P overlay config
- `[[peers]]` - Peer definitions
- `[security]` - ACL/RBAC policies
- `[audit]` - NIST 800-53 audit logging

## Ports

| Port | Service |
|------|---------|
| 9050 | Mesh Transport |
| 9002 | Exec Server |
| 9003 | File Transfer |
| 9100 | Admin API |
| 9101 | Prometheus Metrics |
| 51825 | PunchHole VPN |
| 51823 | WireGuard Backup |

## Full Spec Sheet

See: `~/.claude/skills/insa-vpn/INSA_VPN_SPEC_SHEET.md`

## Error Handling

Exit codes:
- 0: Success
- 1: General error
- 2: Configuration error
- 3: Permission denied
- 4: Peer not found
- 5: Connection failed
- 6: Authentication failed
- 7: Timeout
- 8: Protocol error
