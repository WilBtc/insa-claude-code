# INSA Server 2 - Network Map

**Generated:** 2026-01-15
**Scanner:** INSA net-scan v0.1.0 (Rust, memory-safe)

## Server Identity

| Property | Value |
|----------|-------|
| Hostname | insa-server-2 |
| Primary IP | 192.168.0.231 |
| Secondary IP | 192.168.0.100 |
| Gateway | 192.168.0.1 |
| Tailscale IP | 100.64.0.3 |
| DefGuard VPN | 10.100.1.3 |
| PunchVPN | 100.82.217.230 |

## Network Interfaces

### Physical
- **eno1**: 192.168.0.231/24 (Primary LAN)
- **eno1**: 192.168.0.100/24 (Secondary/Alias)

### VPN
- **tailscale0**: 100.64.0.3 (Headscale mesh)
- **punchvpn0**: 100.82.217.230 (PunchVPN mesh)
- **defguard**: 10.100.1.3 (DefGuard VPN)

### Docker Bridges
| Bridge | Subnet | Purpose |
|--------|--------|---------|
| br-5178fee4d161 | 172.31.0.0/16 | alkhorayef-net |
| br-5fb59e64d6cc | 172.21.0.0/16 | ai-soc-network |
| br-a9bf7827fa73 | 172.18.0.0/16 | monitoring |
| docker0 | 172.17.0.0/16 | default bridge |

## Local Network Hosts (192.168.0.0/24)

### Infrastructure
| IP | Services | Role |
|----|----------|------|
| 192.168.0.1 | dns(53), http(80) | Router/Gateway |
| 192.168.0.3 | ssh(22), smb(445), rdp(3389), dns(53) | File Server |
| 192.168.0.10 | ssh(22), dns(53), http(80) | DNS Server |
| 192.168.0.100 | ssh(22), smtp(25), http(80,443,8080,8443,8888) | This Server (alias) |

### Workstations
| IP | Services | Role |
|----|----------|------|
| 192.168.0.11 | smb(445), rdp(3389) | Windows Workstation |
| 192.168.0.128 | smb(445) | Windows Client |
| 192.168.0.160 | smb(445) | Windows Client |

### IoT/Network Devices
| IP | Services | Role |
|----|----------|------|
| 192.168.0.4 | http(80), https(443) | Network Device |
| 192.168.0.19 | http(80) | IoT Device |
| 192.168.0.68 | telnet(23), http(80) | IoT/Legacy Device |
| 192.168.0.98 | https(443) | Secure Device |

### Servers
| IP | Services | Role |
|----|----------|------|
| 192.168.0.141 | ssh(22), http(80), https(443) | Dev Server (insa-dev-server) |
| 192.168.0.231 | ssh(22), http(80,443,8080) | This Server (primary) |

## VPN Topology

### Tailscale Mesh (Headscale)
```
┌─────────────────────────────────────────┐
│         Headscale Coordinator           │
│    netg.tailc58ea3.ts.net              │
└────────────────┬────────────────────────┘
                 │
    ┌────────────┼────────────┐
    ▼            ▼            ▼
┌─────────┐ ┌─────────┐ ┌─────────┐
│ nsa1    │ │ iac1    │ │ laptop  │
│100.64.  │ │100.64.  │ │100.64.  │
│ 0.3     │ │ 0.4     │ │ 0.6     │
└─────────┘ └─────────┘ └─────────┘
```

### Node List
| Node | IP | Status | Role |
|------|-----|--------|------|
| insa-server-2 | 100.64.0.3 | Primary | This server |
| insa-dev-server | 100.64.0.4 | Active | Development |
| insa-admin-laptop | 100.64.0.6 | Active | Admin workstation |
| debian-seqzopa2 | 100.64.0.12 | Offline | Security tools |

## Docker Services (This Server)

### Alkhorayef ESP Platform (172.31.0.0/16)
| Container | IP | Ports | Service |
|-----------|-----|-------|---------|
| alkhorayef-frontend | 172.31.0.x | 3050:80 | Leptos WASM UI |
| alkhorayef-api | 172.31.0.x | 8100:8000 | FastAPI Backend |
| alkhorayef-timescaledb | 172.31.0.x | 5440:5432 | TimescaleDB |
| alkhorayef-redis | 172.31.0.x | 6389:6379 | Redis Cache |
| alkhorayef-grafana | 172.31.0.x | 3000:3000 | Dashboards |
| alkhorayef-gateway | 172.31.0.x | 8080,8090,9090 | Rust Gateway |
| ollama-local-ai | 172.31.0.8 | 11434 | Local LLM |

### Security Stack (172.22.0.0/16)
| Container | Service |
|-----------|---------|
| wazuh-manager | SIEM |
| zeek | Network Analysis |
| elasticsearch | Log Storage |

## Routing Table

| Destination | Via | Interface |
|-------------|-----|-----------|
| default | 192.168.0.1 | eno1 |
| 100.64.0.0/10 | - | punchvpn0 |
| 100.64.0.4 | - | tailscale0 |
| 10.100.0.0/16 | - | defguard |

## Claude Code Skills Available

### Network Admin Skill
```javascript
const NetworkAdmin = require('~/.claude/skills/network-admin/index.cjs');
const admin = new NetworkAdmin();

// Discover hosts
admin.discover('192.168.0.0/24');

// Scan ports
admin.scanPorts('192.168.0.141', '1-1000');

// Generate map
admin.generateMap();

// Health check
admin.healthCheck();

// Get summary
admin.summary();
```

### CLI Commands
```bash
# Network scanner
net-scan interfaces
net-scan discover -n 192.168.0.0/24
net-scan ports -t 192.168.0.141 -p 22,80,443
net-scan quick -n 192.168.0.0/24
net-scan map -n 192.168.0.0/24 -o map.json
```

## Security Notes

- **Telnet (port 23)** detected on 192.168.0.68 - Consider disabling
- **RDP (port 3389)** exposed on multiple hosts - Verify firewalls
- **SMB (port 445)** on workstations - Normal for Windows sharing
- All VPN traffic is encrypted (WireGuard/Tailscale)

---
*Updated: 2026-01-15 by INSA net-scan*
