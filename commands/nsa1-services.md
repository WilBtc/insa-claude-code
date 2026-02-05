---
description: List and check all available services on nsa1 server
---

Display all available services and their status on nsa1 server (100.64.238.91).

Perform comprehensive service discovery:

1. **AI-SOC Platform Services:**
```bash
curl -s http://100.64.238.91:8080/health
curl -s http://100.64.238.91:5601 | head -30
```

2. **Database Services:**
```bash
nc -zv 100.64.238.91 5432 6379 27017 7687 9200
redis-cli -h 100.64.238.91 PING
```

3. **AI/ML Services:**
```bash
curl -s http://100.64.238.91:11434/api/tags
curl -s http://100.64.238.91:5000
curl -s http://100.64.238.91:8000
```

4. **NetGoat Platform:**
```bash
curl -I http://100.64.238.91:80
curl -s http://100.64.238.91:3000/api/health
```

5. **API Endpoints:**
```bash
for port in 8080 8081 8082 8083 8084 8085; do
  echo -n "Port $port: "
  curl -s -o /dev/null -w "%{http_code}" --connect-timeout 2 http://100.64.238.91:$port
  echo
done
```

Display the results showing:
- Service name and category
- Port number
- Status (up/down)
- Access URL
- Quick access examples

Provide a summary of the complete AI-SOC stack availability.
