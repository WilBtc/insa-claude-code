---
description: Backup data from iac1 to nsa1 or vice versa
---

Create a backup of data from one server to another.

Ask the user for:
1. What to backup (redis-db/postgresql-db/mysql-db/files/directory)
2. Direction (iac1→nsa1 or nsa1→iac1)
3. Backup location (defaults to /home/wil/backups/)
4. Include timestamp in filename (yes/no)

Then perform the backup:

**Redis Database:**
```bash
# Backup all Redis data
docker exec ai-soc-redis redis-cli -h 100.100.101.1 --rdb /tmp/dump.rdb
docker exec ai-soc-redis redis-cli -h 100.100.101.1 BGSAVE

# Or export specific keys
docker exec ai-soc-redis redis-cli -h 100.100.101.1 --scan > /tmp/redis_keys.txt
```

**PostgreSQL Database:**
```bash
# Full database backup
docker exec ai-soc-postgres pg_dump -h 100.100.101.1 -U <user> -d <database> | gzip > backup_$(date +%Y%m%d_%H%M%S).sql.gz

# Specific tables
docker exec ai-soc-postgres pg_dump -h 100.100.101.1 -U <user> -d <database> -t <table> > backup.sql
```

**MySQL Database:**
```bash
# Full database backup
docker run --rm mysql:8.0 mysqldump -h 100.100.101.1 -u <user> -p<password> <database> | gzip > backup_$(date +%Y%m%d_%H%M%S).sql.gz
```

**Files/Directories:**
```bash
# Using tar over SSH
ssh -i ~/.ssh/id_ed25519_iac1 wil@100.100.101.1 "tar czf - <directory>" > backup_$(date +%Y%m%d_%H%M%S).tar.gz

# Using rsync
rsync -avz -e "ssh -i ~/.ssh/id_ed25519_iac1" wil@100.100.101.1:<source> /home/wil/backups/
```

After backup, verify:
- Backup file created successfully
- File size
- Location
- How to restore
- Consider setting up automated backups with cron
