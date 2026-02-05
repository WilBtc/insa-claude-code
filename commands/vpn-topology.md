# VPN Network Topology

Display the INSA VPN network topology.

## Architecture

```
┌─────────────────────────────────────────────────────────────────────┐
│                         INSA VPN SYSTEM                              │
├─────────────────────────────────────────────────────────────────────┤
│                                                                      │
│  PRIMARY: SecureTunnel (PQC-encrypted)     BACKUP: WireGuard        │
│  Network: 10.200.0.0/24                    Network: 10.201.0.0/24   │
│                                                                      │
│        ┌─────────────┐                         ┌─────────────┐      │
│        │   nas1      │                         │   nas1      │      │
│        │ 10.200.0.3  │◄── Failover Monitor ──►│ 10.201.0.3  │      │
│        └──────┬──────┘                         └──────┬──────┘      │
│               │                                       │              │
│    ┌──────────┼──────────┐              ┌─────────────┼──────────┐  │
│    ▼          ▼          ▼              ▼             ▼          ▼  │
│ ┌──────┐  ┌──────┐  ┌──────┐      ┌──────┐     ┌──────┐    ┌──────┐│
│ │admin │  │ gate │  │ dev  │      │admin │     │ dev  │    │ gate ││
│ │ .0.1 │  │ .0.2 │  │ .0.4 │      │ .0.1 │     │ .0.4 │    │ .0.2 ││
│ └──────┘  └──────┘  └──────┘      └──────┘     └──────┘    └──────┘│
│                                                                      │
└─────────────────────────────────────────────────────────────────────┘
```

## Ports

| Port | Service |
|------|---------|
| 9050 | Mesh Transport |
| 9002 | Exec Server |
| 9003 | File Transfer |
| 9100 | Admin API |
| 9101 | Prometheus Metrics |
| 51825 | SecureTunnel |
| 51823 | WireGuard Backup |

## Failover

- **Primary**: SecureTunnel (PQC-encrypted, CNSA 2.0)
- **Backup**: WireGuard (automatic failover)
- **Check interval**: 10 seconds
- **Fail threshold**: 3 consecutive failures
