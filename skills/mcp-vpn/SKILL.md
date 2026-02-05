# VPN Admin Skill

Unified VPN management for INSA infrastructure combining Headscale admin API and Tailscale client operations.

## Version
- **Version:** 2.0.0
- **Updated:** 2026-01-07

## Architecture

```
+----------------------------------------------------------+
|              INSA VPN NETWORK                            |
+----------------------------------------------------------+
|                                                          |
|  Headscale Server (100.64.0.5:8080)                     |
|    - Self-hosted WireGuard coordination                  |
|    - REST API for admin operations                       |
|    - Postgres backend (replicated to insa-server-2)      |
|                                                          |
|  Tailscale Clients                                       |
|    - Native mesh networking                              |
|    - MagicDNS (.insa.vpn suffix)                        |
|    - Exit node support                                   |
|                                                          |
+----------------------------------------------------------+
```

## Quick Start

### JavaScript Usage
```javascript
const VPNSkill = require('~/.claude/skills/mcp-vpn/index.cjs');
const vpn = new VPNSkill();

// Health check
const health = await vpn.healthCheck();

// List all nodes
const nodes = await vpn.listNodes();

// Ping a node
const ping = await vpn.ping({ target: 'insa-dev-server' });

// Get topology
const topology = await vpn.getTopology({ format: 'ascii' });
```

### CLI Usage
```bash
node ~/.claude/skills/mcp-vpn/index.cjs <command>

# Commands:
health     # Full health check with alerts
nodes      # List all Headscale nodes
status     # Tailscale client status
users      # List Headscale users
ping <ip>  # Ping a specific node
topology   # Show ASCII network topology
register   # Generate node registration command
keys       # List pre-auth keys
```

## API Reference

### Headscale Admin Operations

| Method | Description | Parameters |
|--------|-------------|------------|
| `listNodes()` | List all registered nodes | `{ cached, user }` |
| `getNode()` | Get specific node details | `{ nodeId, name }` |
| `listUsers()` | List all users/namespaces | - |
| `createPreAuthKey()` | Create registration key | `{ user, reusable, ephemeral, expiration }` |
| `listPreAuthKeys()` | List existing keys | `{ user }` |
| `deleteNode()` | Remove a node | `{ nodeId, confirm: true }` |
| `renameNode()` | Rename a node | `{ nodeId, newName }` |
| `getRoutes()` | Get advertised routes | `{ nodeId }` |
| `headscaleHealth()` | Check API health | - |

### Tailscale Client Operations

| Method | Description | Parameters |
|--------|-------------|------------|
| `tailscaleStatus()` | Get local Tailscale status | `{ detailed }` |
| `ping()` | Ping a peer node | `{ target, count }` |
| `setExitNode()` | Configure exit node | `{ node, disable }` |

### Unified Operations

| Method | Description | Parameters |
|--------|-------------|------------|
| `healthCheck()` | Comprehensive health status | `{ includeLatency }` |
| `getTopology()` | Network topology view | `{ format: 'ascii'|'summary' }` |
| `registerNode()` | Get registration instructions | `{ user }` |

## Node Reference

| Name | IP | Role |
|------|-----|------|
| insa-server-1 | 100.64.0.1 | Apps (ERPNext) |
| insa-server-2 | 100.64.0.3 | Security (this host) |
| insa-dev-server | 100.64.0.4 | Development |
| insa-security-node | 100.64.0.5 | Gateway (Headscale) |
| insa-admin-laptop | 100.64.0.6 | Admin workstation |
| insa-workstation-1 | 100.64.0.7 | Office workstation |
| pixel-cc | 100.64.0.8 | Mobile device |

## Configuration

The skill uses these defaults (configurable via constructor):

```javascript
const vpn = new VPNSkill({
    headscaleUrl: 'http://100.64.0.5:8080',
    headscaleKey: 'SW7m7QGB7A...',
    cacheTTL: 60000  // 1 minute
});
```

## Health Check Response

```json
{
  "success": true,
  "timestamp": "2026-01-07T19:30:00.000Z",
  "health": "HEALTHY",
  "summary": {
    "online": 6,
    "offline": 1,
    "total": 7
  },
  "nodes": [
    {
      "name": "insa-server-2",
      "ip": "100.64.0.3",
      "role": "security",
      "headscaleOnline": true,
      "tailscaleOnline": true,
      "latency": "0.5ms",
      "direct": true
    }
  ],
  "alerts": []
}
```

## Integration with Auto-Skill Loader

The VPN skill is auto-detected when keywords match:
- "vpn", "tailscale", "headscale"
- "mesh", "wireguard", "network topology"
- "node registration", "pre-auth key"

## Slash Commands

- `/vpn-status` - Quick VPN health overview
- `/vpn-nodes` - List all nodes with status
- `/vpn-topology` - Show network diagram
- `/vpn-register` - Generate registration key

## Related Files

- `~/.claude/CLAUDE.md` - Main configuration with API keys
- `/home/wil/obsidian-vault/Infrastructure/Headscale-VPN-Topology.md` - Full documentation
- `~/.claude/skills/cluster-vpn/` - Legacy cluster VPN skill
