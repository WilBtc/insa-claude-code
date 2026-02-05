---
description: Check connectivity status to iac1 server (100.100.101.1)
---

Check the connectivity status and available services on the iac1 server via Tailscale VPN.

Please perform the following checks:

1. Tailscale connection status
2. Network connectivity (ping test)
3. Available database ports (Redis, PostgreSQL, MySQL)
4. Web services availability
5. Current latency metrics

Display results in a concise summary format showing:
- Connection status (UP/DOWN)
- Latency (ms)
- Available services (databases, web interfaces)
- Any connectivity issues

Use these commands:
```bash
tailscale status | grep iac1
ping -c 3 100.100.101.1
nc -zv 100.100.101.1 6379 3306 5432 80 443
```

Format the output as a clean status report.
