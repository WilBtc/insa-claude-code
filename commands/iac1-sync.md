---
description: Sync data/files between nsa1 and iac1 servers
---

Synchronize data or files between nsa1 and iac1 servers.

Ask the user for:
1. What to sync (directory/file/database/redis-keys)
2. Direction (nsa1→iac1 or iac1→nsa1 or bidirectional)
3. Sync method (rsync/redis/http)
4. Whether to do a dry-run first

Then perform the synchronization:

**Directory Sync with rsync (requires SSH):**
```bash
# Dry run first
rsync -avzn -e "ssh -i ~/.ssh/id_ed25519_iac1" <source>/ wil@100.100.101.1:<destination>/

# Actual sync
rsync -avz -e "ssh -i ~/.ssh/id_ed25519_iac1" <source>/ wil@100.100.101.1:<destination>/
```

**Redis Key Pattern Sync:**
```bash
# Export from source
docker exec ai-soc-redis redis-cli -h <source-host> --scan --pattern "<pattern>" | while read key; do
  docker exec ai-soc-redis redis-cli -h <source-host> DUMP "$key" > /tmp/"$key".dump
  docker exec ai-soc-redis redis-cli -h <dest-host> RESTORE "$key" 0 "$(cat /tmp/"$key".dump)"
done
```

**Database Backup and Restore:**
```bash
# PostgreSQL
docker exec ai-soc-postgres pg_dump -h 100.100.101.1 -U <user> <db> > /tmp/backup.sql
docker exec -i ai-soc-postgres psql -h <target> -U <user> <db> < /tmp/backup.sql
```

**HTTP-based Sync:**
```bash
# Start server on source
python3 -m http.server 8888 --directory <source_dir>

# Download on target
wget -r -np -nH --cut-dirs=0 http://<source_ip>:8888/
```

Show sync progress and summary:
- Files/keys synced
- Total size transferred
- Time taken
- Any errors or conflicts
