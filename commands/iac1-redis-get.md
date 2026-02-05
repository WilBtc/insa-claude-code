---
description: Retrieve data from Redis on iac1 server
---

Retrieve data from the Redis database running on iac1 server (100.100.101.1:6379).

Ask the user for:
1. Key name or pattern to search
2. Data type (string/hash/list/set) if known
3. Whether to save to file (optional)

Then retrieve the data using appropriate Redis command:

**Get specific key:**
```bash
docker exec ai-soc-redis redis-cli -h 100.100.101.1 GET <key>
```

**Search for keys:**
```bash
docker exec ai-soc-redis redis-cli -h 100.100.101.1 KEYS "<pattern>"
```

**Get hash:**
```bash
docker exec ai-soc-redis redis-cli -h 100.100.101.1 HGETALL <key>
```

**Get list:**
```bash
docker exec ai-soc-redis redis-cli -h 100.100.101.1 LRANGE <key> 0 -1
```

**Get key info:**
```bash
docker exec ai-soc-redis redis-cli -h 100.100.101.1 TYPE <key>
docker exec ai-soc-redis redis-cli -h 100.100.101.1 TTL <key>
```

Display the retrieved data and provide:
- Key name
- Data type
- Value (formatted nicely)
- TTL if applicable
- Option to save to file if data is large
