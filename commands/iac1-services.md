---
description: List and check all available services on iac1 server
---

Display all available services and their status on iac1 server (100.100.101.1).

Perform comprehensive service discovery:

1. **Web Services Check:**
```bash
curl -s http://100.100.101.1 | head -30
curl -I http://100.100.101.1/grafana/
```

2. **Database Services:**
```bash
nc -zv 100.100.101.1 3306 5432 6379 27017 7687
docker exec ai-soc-redis redis-cli -h 100.100.101.1 INFO server
```

3. **API Endpoints:**
```bash
for port in 8000 8001 8002 8003 8004 8081 8082 8084 8085 8090; do
  echo -n "Port $port: "
  curl -s -o /dev/null -w "%{http_code}" --connect-timeout 2 http://100.100.101.1:$port
  echo
done
```

4. **Port Scan:**
```bash
nmap -p 22,80,443,3306,5432,6379,8000-8100 100.100.101.1
```

Display the results in a structured format showing:
- Service name
- Port number
- Status (up/down)
- Response time
- Access URL
- Description

Provide quick access examples for each available service.
