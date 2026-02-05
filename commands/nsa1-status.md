---
description: Check connectivity status to nsa1 server from iac1 (100.64.238.91)
---

Check the connectivity status and available services on the nsa1 server via Tailscale VPN.

Please perform the following checks:

1. Tailscale connection status
2. Network connectivity (ping test)
3. Available database ports (Redis, PostgreSQL, MongoDB, Neo4j)
4. Web services availability (AI-SOC, NetGoat, CAI Framework, Ollama)
5. Current latency metrics

Display results in a concise summary format showing:
- Connection status (UP/DOWN)
- Latency (ms)
- Available services (databases, web interfaces, APIs)
- Any connectivity issues

Use these commands:
```bash
tailscale status | grep nsa1
ping -c 3 100.64.238.91
nc -zv 100.64.238.91 6379 5432 27017 7687 8080 8081 8082 8083 8084 8085 5601
```

Format the output as a clean status report with access URLs for each service.
