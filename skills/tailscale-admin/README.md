# Tailscale Admin Skill for Claude Code

Complete Tailscale administration with full sudo access.

## Quick Start

```bash
# Show status
ts-status

# List all devices
ts-devices

# Advertise Docker network
ts-advertise-route --subnet 172.28.0.0/16

# Configure HTTPS access
ts-serve --port 8200 --path /alkhorayef --funnel

# Quick setup for new deployment
ts-quick-setup --subnet 172.28.0.0/16 --hostname alkhorayef-platform --funnel
```

## Available Commands

### Device Management
- `ts-devices` - List all Tailscale devices
- `ts-ssh` - SSH to device via Tailscale
- `ts-ping` - Ping device
- `ts-status` - Show comprehensive status

### Route Management
- `ts-advertise-route` - Advertise subnet route
- `ts-approve-routes` - Approve advertised routes
- `ts-routes` - Manage all routes

### Serve/Funnel
- `ts-serve` - Configure Tailscale Serve/Funnel
- `ts-quick-setup` - One-command setup

### ACL Management
- `ts-acl-get` - Get current ACL
- `ts-acl-update` - Update ACL
- `ts-acl-validate` - Validate ACL

### Key Management
- `ts-key-create` - Create auth key
- `ts-keys-list` - List all keys
- `ts-key-delete` - Delete key

### Utilities
- `ts-whoami` - Show current identity
- `ts-logs` - View Tailscale logs
- `ts-admin-console` - Open admin console

## Installation

Already installed at: `~/.claude/skills/tailscale-admin/`

## Authentication

Uses sudo access with the following config:
- Full Tailscale CLI access (`tailscale` command)
- Tailscale API via environment variable
- No password required for Tailscale commands

## Examples

### Fix Alkhorayef Platform Access

```bash
# 1. Advertise Docker network
ts-advertise-route --subnet 172.28.0.0/16

# 2. Configure Serve/Funnel
ts-serve --port 8200 --path /alkhorayef --funnel

# 3. Check status
ts-status
```

### Deploy New Client

```bash
# Quick setup
ts-quick-setup \
  --subnet 192.168.100.0/24 \
  --hostname client-site-gateway \
  --funnel

# Then approve route in admin console
```

### Monitor Network

```bash
# List all devices
ts-devices

# Check specific device
ts-ping --device alkhorayef-nginx

# View logs
ts-logs --follow
```

## Support

Full documentation in the INSA Tailscale skill package.
