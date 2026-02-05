---
description: Store data in Redis on iac1 server
---

Store data in the Redis database running on iac1 server (100.100.101.1:6379).

Ask the user for:
1. Key name
2. Value (or read from file)
3. Data type (string/hash/list/set) - defaults to string
4. Expiration time in seconds (optional)

Then store the data using appropriate Redis command:

**String:**
```bash
docker exec ai-soc-redis redis-cli -h 100.100.101.1 SET <key> "<value>"
# With expiration:
docker exec ai-soc-redis redis-cli -h 100.100.101.1 SETEX <key> <seconds> "<value>"
```

**Hash:**
```bash
docker exec ai-soc-redis redis-cli -h 100.100.101.1 HSET <key> <field1> "<value1>" <field2> "<value2>"
```

**List:**
```bash
docker exec ai-soc-redis redis-cli -h 100.100.101.1 RPUSH <key> "<value1>" "<value2>"
```

**From File:**
```bash
cat <file> | docker exec -i ai-soc-redis redis-cli -h 100.100.101.1 -x SET <key>
```

After storing, confirm:
- Key stored successfully
- Data type used
- Expiration (if set)
- How to retrieve it (show the GET command)
