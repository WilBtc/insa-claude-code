# Database Administration Skill

**Version**: 1.0.0
**Purpose**: Database administration, optimization, and management
**Target**: PostgreSQL, MySQL, Redis, MongoDB, TimescaleDB

## Overview

This skill provides Claude with database administration expertise for designing schemas, optimizing queries, managing backups, and troubleshooting performance issues.

## Capabilities

### PostgreSQL / TimescaleDB
- **Schema Design**: Tables, indexes, constraints, partitioning
- **Query Optimization**: EXPLAIN ANALYZE, index tuning, query rewriting
- **Administration**: Users, roles, permissions, pg_hba.conf
- **Replication**: Streaming replication, logical replication
- **TimescaleDB**: Hypertables, continuous aggregates, compression
- **Backup/Recovery**: pg_dump, pg_basebackup, PITR

### MySQL / MariaDB
- **Schema Design**: Tables, indexes, foreign keys
- **Query Optimization**: EXPLAIN, slow query log, index hints
- **Administration**: Users, grants, my.cnf tuning
- **Replication**: Master-slave, Group Replication
- **Backup**: mysqldump, xtrabackup

### Redis
- **Data Structures**: Strings, hashes, lists, sets, sorted sets
- **Caching Patterns**: Cache-aside, write-through, TTL strategies
- **Persistence**: RDB, AOF, hybrid
- **Clustering**: Redis Cluster, Sentinel
- **Memory Optimization**: Key expiration, eviction policies

### MongoDB
- **Schema Design**: Document modeling, embedding vs referencing
- **Indexes**: Single, compound, text, geospatial
- **Aggregation**: Pipeline stages, $lookup, $facet
- **Replication**: Replica sets, read preferences
- **Sharding**: Shard keys, chunk distribution

## Quick Reference

### PostgreSQL Commands
```sql
-- Connection info
SELECT current_database(), current_user, version();

-- Database size
SELECT pg_size_pretty(pg_database_size(current_database()));

-- Table sizes
SELECT tablename, pg_size_pretty(pg_total_relation_size(schemaname || '.' || tablename))
FROM pg_tables WHERE schemaname = 'public' ORDER BY pg_total_relation_size(schemaname || '.' || tablename) DESC;

-- Active connections
SELECT pid, usename, application_name, client_addr, state, query
FROM pg_stat_activity WHERE state != 'idle';

-- Long running queries
SELECT pid, now() - pg_stat_activity.query_start AS duration, query, state
FROM pg_stat_activity
WHERE (now() - pg_stat_activity.query_start) > interval '5 minutes';

-- Index usage
SELECT schemaname, tablename, indexname, idx_scan, idx_tup_read, idx_tup_fetch
FROM pg_stat_user_indexes ORDER BY idx_scan DESC;

-- Unused indexes
SELECT schemaname, tablename, indexname, idx_scan
FROM pg_stat_user_indexes WHERE idx_scan = 0;

-- Table bloat estimate
SELECT schemaname, tablename,
       pg_size_pretty(pg_total_relation_size(schemaname || '.' || tablename)) as total_size,
       n_live_tup, n_dead_tup,
       round(n_dead_tup::numeric / nullif(n_live_tup + n_dead_tup, 0) * 100, 2) as dead_pct
FROM pg_stat_user_tables ORDER BY n_dead_tup DESC;

-- VACUUM status
SELECT schemaname, relname, last_vacuum, last_autovacuum, vacuum_count, autovacuum_count
FROM pg_stat_user_tables;
```

### TimescaleDB Commands
```sql
-- Create hypertable
SELECT create_hypertable('metrics', 'time', chunk_time_interval => INTERVAL '1 day');

-- Hypertable info
SELECT hypertable_name, num_chunks, compression_enabled
FROM timescaledb_information.hypertables;

-- Chunk info
SELECT chunk_name, range_start, range_end, is_compressed
FROM timescaledb_information.chunks WHERE hypertable_name = 'metrics';

-- Continuous aggregate
CREATE MATERIALIZED VIEW metrics_hourly
WITH (timescaledb.continuous) AS
SELECT time_bucket('1 hour', time) AS bucket,
       device_id,
       avg(value) as avg_value,
       max(value) as max_value
FROM metrics
GROUP BY bucket, device_id;

-- Refresh policy
SELECT add_continuous_aggregate_policy('metrics_hourly',
    start_offset => INTERVAL '3 days',
    end_offset => INTERVAL '1 hour',
    schedule_interval => INTERVAL '1 hour');

-- Compression policy
ALTER TABLE metrics SET (timescaledb.compress);
SELECT add_compression_policy('metrics', INTERVAL '7 days');

-- Retention policy
SELECT add_retention_policy('metrics', INTERVAL '90 days');
```

### MySQL Commands
```sql
-- Status
SHOW GLOBAL STATUS;
SHOW PROCESSLIST;

-- Table sizes
SELECT table_name,
       round(((data_length + index_length) / 1024 / 1024), 2) AS size_mb
FROM information_schema.tables
WHERE table_schema = DATABASE()
ORDER BY (data_length + index_length) DESC;

-- Slow queries
SET GLOBAL slow_query_log = 'ON';
SET GLOBAL long_query_time = 2;

-- Index stats
SHOW INDEX FROM tablename;

-- Query cache
SHOW VARIABLES LIKE 'query_cache%';
```

### Redis Commands
```bash
# Info
redis-cli INFO

# Memory usage
redis-cli INFO memory

# Key count by pattern
redis-cli KEYS "user:*" | wc -l

# Big keys
redis-cli --bigkeys

# Memory analysis
redis-cli MEMORY DOCTOR

# Slow log
redis-cli SLOWLOG GET 10

# Client list
redis-cli CLIENT LIST

# Persistence status
redis-cli LASTSAVE
redis-cli BGREWRITEAOF
```

### MongoDB Commands
```javascript
// Database stats
db.stats()

// Collection stats
db.collection.stats()

// Indexes
db.collection.getIndexes()

// Explain query
db.collection.find({field: value}).explain("executionStats")

// Profiler
db.setProfilingLevel(1, { slowms: 100 })
db.system.profile.find().limit(10).sort({ts: -1})

// Replication status
rs.status()

// Current operations
db.currentOp()
```

## Performance Tuning

### PostgreSQL postgresql.conf
```ini
# Memory
shared_buffers = 25% of RAM (max ~8GB)
effective_cache_size = 75% of RAM
work_mem = 64MB (adjust based on concurrent queries)
maintenance_work_mem = 512MB

# WAL
wal_buffers = 64MB
checkpoint_completion_target = 0.9
max_wal_size = 2GB

# Query Planner
random_page_cost = 1.1 (SSD) or 4.0 (HDD)
effective_io_concurrency = 200 (SSD)

# Connections
max_connections = 200
```

### MySQL my.cnf
```ini
[mysqld]
# InnoDB
innodb_buffer_pool_size = 70% of RAM
innodb_log_file_size = 256M
innodb_flush_log_at_trx_commit = 2
innodb_flush_method = O_DIRECT

# Query Cache (deprecated in 8.0)
query_cache_type = 0

# Connections
max_connections = 200
thread_cache_size = 16

# Logging
slow_query_log = 1
long_query_time = 2
```

### Redis redis.conf
```ini
# Memory
maxmemory 2gb
maxmemory-policy allkeys-lru

# Persistence
save 900 1
save 300 10
save 60 10000
appendonly yes
appendfsync everysec

# Connections
maxclients 10000
timeout 0
```

## Backup Strategies

### PostgreSQL
```bash
# Logical backup (single database)
pg_dump -Fc -d mydb > mydb.dump

# Logical backup (all databases)
pg_dumpall > all_databases.sql

# Physical backup
pg_basebackup -D /backup -Ft -z -P

# Restore
pg_restore -d mydb mydb.dump
```

### MySQL
```bash
# Logical backup
mysqldump --single-transaction --routines --triggers mydb > mydb.sql

# All databases
mysqldump --all-databases > all.sql

# Restore
mysql mydb < mydb.sql
```

### Redis
```bash
# Manual RDB snapshot
redis-cli BGSAVE

# Copy RDB file
cp /var/lib/redis/dump.rdb /backup/

# AOF rewrite
redis-cli BGREWRITEAOF
```

## Integration Points

- Works with `cluster-vpn` for remote database access
- Integrates with `scientific-iot` for TimescaleDB analytics
- Supports `fullstack-dev` for schema migrations

---

**Maintained by**: INSA Automation Corp
