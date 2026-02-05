# Server Cluster & VPN Management Skill

**Version**: 1.0.0
**Purpose**: Server cluster management, Tailscale VPN, and infrastructure orchestration
**Target**: Multi-server environments with Tailscale mesh networking

## Overview

This skill provides Claude with expertise in managing server clusters, Tailscale VPN networks, and distributed infrastructure for INSA's multi-site deployment.

## Capabilities

### Tailscale VPN Management
- **Device Management**: Add, remove, authorize devices
- **ACL Configuration**: Access control policies
- **Subnet Routing**: Advertise and accept routes
- **Exit Nodes**: Configure internet gateways
- **MagicDNS**: DNS configuration and custom domains
- **Funnel/Serve**: Expose services to internet

### Server Cluster Operations
- **Node Management**: Add/remove cluster nodes
- **Service Discovery**: Track services across nodes
- **Load Balancing**: HAProxy, Nginx, Traefik
- **Health Monitoring**: Node and service health checks
- **Failover**: Automatic failover configuration

### Infrastructure
- **SSH Management**: Key distribution, bastion hosts
- **Configuration Sync**: Ansible, rsync patterns
- **Backup Coordination**: Cross-server backup strategies
- **Log Aggregation**: Centralized logging setup

## INSA Network Topology

```
┌─────────────────────────────────────────────────────────────┐
│                    TAILSCALE NETWORK                         │
│                    (100.x.x.x/8)                            │
├─────────────────────────────────────────────────────────────┤
│                                                              │
│  ┌─────────────┐        ┌─────────────┐                     │
│  │    NSA1     │◄──────►│    IAC1     │                     │
│  │ 100.64.238.91│        │100.100.101.1│                     │
│  │  (Primary)  │        │ (Secondary) │                     │
│  └──────┬──────┘        └──────┬──────┘                     │
│         │                      │                             │
│         ▼                      ▼                             │
│  ┌─────────────┐        ┌─────────────┐                     │
│  │  Services:  │        │  Services:  │                     │
│  │ - Docker    │        │ - PostgreSQL│                     │
│  │ - Grafana   │        │ - Redis     │                     │
│  │ - Wazuh     │        │ - Backups   │                     │
│  │ - IoT Apps  │        │ - Replicas  │                     │
│  └─────────────┘        └─────────────┘                     │
│                                                              │
└─────────────────────────────────────────────────────────────┘
```

## Servers Reference

| Server | Tailscale IP | Role | Services |
|--------|-------------|------|----------|
| **nsa1** | 100.64.238.91 | Primary | Docker, Grafana, Wazuh, IoT Apps |
| **iac1** | 100.100.101.1 | Secondary | PostgreSQL, Redis, Backups |

## Quick Commands

### Tailscale Operations
```bash
# Check status
tailscale status

# List devices in network
tailscale status --json | jq '.Peer | keys'

# Ping another device
tailscale ping iac1

# Advertise subnet routes
tailscale up --advertise-routes=192.168.1.0/24

# Accept routes from other nodes
tailscale up --accept-routes

# Enable exit node
tailscale up --advertise-exit-node

# Use exit node
tailscale up --exit-node=<exit-node-ip>

# Expose service (Funnel)
tailscale funnel 8080

# Serve locally on tailnet
tailscale serve https / http://localhost:3000
```

### SSH Management
```bash
# SSH via Tailscale
ssh user@iac1  # Uses MagicDNS

# Copy files between servers
rsync -avz --progress /local/path/ user@iac1:/remote/path/

# SSH tunnel for port forwarding
ssh -L 5432:localhost:5432 user@iac1

# Execute remote command
ssh user@iac1 'docker ps'
```

### Service Health Checks
```bash
# Check service on remote
ssh user@iac1 'systemctl status postgresql'

# Check Docker containers on remote
ssh user@iac1 'docker ps --format "table {{.Names}}\t{{.Status}}"'

# Test connectivity
nc -zv iac1 5432  # PostgreSQL
nc -zv iac1 6379  # Redis
```

### Backup Operations
```bash
# Sync backups nsa1 -> iac1
rsync -avz --delete /home/wil/backups/ user@iac1:/backups/nsa1/

# Database backup over Tailscale
pg_dump -h iac1 -U postgres dbname > backup.sql

# Redis backup
ssh user@iac1 'redis-cli BGSAVE'
```

## ACL Configuration

### Example Tailscale ACL
```json
{
  "acls": [
    // Admins can access everything
    {"action": "accept", "src": ["group:admin"], "dst": ["*:*"]},

    // Servers can communicate with each other
    {"action": "accept", "src": ["tag:server"], "dst": ["tag:server:*"]},

    // IoT devices only to specific services
    {"action": "accept", "src": ["tag:iot"], "dst": ["tag:server:8086,1883"]},

    // Default deny
    {"action": "deny", "src": ["*"], "dst": ["*:*"]}
  ],
  "groups": {
    "group:admin": ["user@example.com"]
  },
  "tagOwners": {
    "tag:server": ["group:admin"],
    "tag:iot": ["group:admin"]
  }
}
```

## Service Discovery

### Docker Services Across Cluster
```yaml
# docker-compose.yml with Tailscale networking
services:
  app:
    image: myapp
    environment:
      - DATABASE_URL=postgresql://user:pass@iac1:5432/db
      - REDIS_URL=redis://iac1:6379
    extra_hosts:
      - "iac1:100.100.101.1"
```

### Service Registry Pattern
```bash
# Register service (using Redis on iac1)
redis-cli -h iac1 HSET services:web nsa1 '{"port":8080,"health":"/health"}'

# Discover services
redis-cli -h iac1 HGETALL services:web
```

## Monitoring Integration

### Cross-Server Prometheus
```yaml
# prometheus.yml
scrape_configs:
  - job_name: 'nsa1'
    static_configs:
      - targets: ['localhost:9090']

  - job_name: 'iac1'
    static_configs:
      - targets: ['iac1:9090']
```

### Health Check Script
```bash
#!/bin/bash
# check-cluster-health.sh

SERVERS=("nsa1" "iac1")

for server in "${SERVERS[@]}"; do
    if tailscale ping -c 1 "$server" > /dev/null 2>&1; then
        echo "✓ $server: reachable"
    else
        echo "✗ $server: unreachable"
    fi
done
```

## Failover Patterns

### Database Failover
```bash
# Check primary status
ssh iac1 'pg_isready -h localhost'

# Promote standby (if primary fails)
ssh standby 'pg_ctl promote -D /var/lib/postgresql/data'
```

### Service Failover with HAProxy
```
# haproxy.cfg
backend app_servers
    balance roundrobin
    option httpchk GET /health
    server nsa1 100.64.238.91:8080 check
    server iac1 100.100.101.1:8080 check backup
```

## Integration Points

- Works with `security-engineer` for access control
- Integrates with `mcp-docker` for container management
- Supports `industrial-engineer` for OT network segmentation

---

**Maintained by**: INSA Automation Corp
