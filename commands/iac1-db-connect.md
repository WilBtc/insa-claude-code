---
description: Connect to databases on iac1 server (PostgreSQL, MySQL, Redis)
---

Establish a connection to a database running on iac1 server.

Ask the user for:
1. Database type (redis/postgresql/mysql)
2. Database name (for PostgreSQL/MySQL)
3. Username (for PostgreSQL/MySQL)
4. Password (for PostgreSQL/MySQL) - will prompt securely
5. What operation to perform (query/interactive/test connection)

Then connect using the appropriate client:

**Redis:**
```bash
# Interactive
docker exec -it ai-soc-redis redis-cli -h 100.100.101.1

# Single command
docker exec ai-soc-redis redis-cli -h 100.100.101.1 <command>
```

**PostgreSQL:**
```bash
# Test connection
docker exec ai-soc-postgres psql -h 100.100.101.1 -p 5432 -U <user> -d <database> -c "SELECT version();"

# Interactive
docker exec -it ai-soc-postgres psql -h 100.100.101.1 -p 5432 -U <user> -d <database>

# Run query
docker exec ai-soc-postgres psql -h 100.100.101.1 -p 5432 -U <user> -d <database> -c "<query>"
```

**MySQL:**
```bash
# Test connection
docker run --rm mysql:8.0 mysql -h 100.100.101.1 -P 3306 -u <user> -p<password> -e "SELECT VERSION();"

# Interactive
docker run --rm -it mysql:8.0 mysql -h 100.100.101.1 -P 3306 -u <user> -p<password> <database>
```

Provide connection status and any results from the test query.
