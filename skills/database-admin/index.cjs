/**
 * Database Administration Skill
 * PostgreSQL, MySQL, Redis, MongoDB, TimescaleDB management
 *
 * @version 1.0.0
 * @author INSA Automation Corp
 */

const { execSync } = require('child_process');

class DatabaseAdminSkill {
    constructor() {
        this.name = 'database-admin';
        this.version = '1.0.0';
        this.cacheEnabled = true;
        this.cacheTTL = 60;
        this._cache = new Map();
    }

    async initialize() {
        return { success: true, skill: this.name, version: this.version };
    }

    /**
     * Analyze query performance
     */
    async analyzeQuery({ query, database = 'postgresql', options = {} }) {
        const analysis = {
            query,
            database,
            timestamp: new Date().toISOString(),
            issues: [],
            suggestions: [],
            score: 100
        };

        // Common anti-patterns
        const queryUpper = query.toUpperCase();

        // SELECT * detection
        if (queryUpper.includes('SELECT *')) {
            analysis.issues.push({
                type: 'SELECT_STAR',
                severity: 'medium',
                message: 'Avoid SELECT * - specify only needed columns',
                impact: 'Transfers unnecessary data, prevents covering indexes'
            });
            analysis.score -= 10;
        }

        // Missing WHERE clause
        if ((queryUpper.includes('UPDATE') || queryUpper.includes('DELETE')) &&
            !queryUpper.includes('WHERE')) {
            analysis.issues.push({
                type: 'MISSING_WHERE',
                severity: 'critical',
                message: 'UPDATE/DELETE without WHERE clause affects all rows',
                impact: 'Potential data loss or corruption'
            });
            analysis.score -= 40;
        }

        // LIKE with leading wildcard
        if (queryUpper.includes("LIKE '%") || queryUpper.includes("LIKE \"%")) {
            analysis.issues.push({
                type: 'LEADING_WILDCARD',
                severity: 'high',
                message: 'LIKE with leading wildcard cannot use indexes',
                impact: 'Full table scan required'
            });
            analysis.score -= 20;
        }

        // OR conditions
        if (queryUpper.includes(' OR ')) {
            analysis.suggestions.push({
                type: 'OR_CLAUSE',
                message: 'Consider using UNION instead of OR for better index usage'
            });
            analysis.score -= 5;
        }

        // NOT IN with subquery
        if (queryUpper.includes('NOT IN') && queryUpper.includes('SELECT')) {
            analysis.issues.push({
                type: 'NOT_IN_SUBQUERY',
                severity: 'medium',
                message: 'NOT IN with subquery can be slow - consider NOT EXISTS or LEFT JOIN',
                impact: 'Subquery executed for each row'
            });
            analysis.score -= 15;
        }

        // Functions on indexed columns
        const functionPatterns = ['UPPER(', 'LOWER(', 'DATE(', 'YEAR(', 'MONTH('];
        for (const pattern of functionPatterns) {
            if (queryUpper.includes(pattern)) {
                analysis.suggestions.push({
                    type: 'FUNCTION_ON_COLUMN',
                    message: `Function ${pattern.replace('(', '')} on column may prevent index usage`,
                    suggestion: 'Consider functional indexes or rewriting the query'
                });
                analysis.score -= 5;
            }
        }

        // ORDER BY without LIMIT
        if (queryUpper.includes('ORDER BY') && !queryUpper.includes('LIMIT')) {
            analysis.suggestions.push({
                type: 'ORDER_NO_LIMIT',
                message: 'ORDER BY without LIMIT sorts entire result set',
                suggestion: 'Add LIMIT if only top N rows needed'
            });
        }

        // Cartesian product detection
        if (queryUpper.includes(' JOIN ') && !queryUpper.includes(' ON ')) {
            analysis.issues.push({
                type: 'CARTESIAN_PRODUCT',
                severity: 'critical',
                message: 'JOIN without ON clause creates cartesian product',
                impact: 'Exponential row multiplication'
            });
            analysis.score -= 30;
        }

        analysis.rating = analysis.score >= 80 ? 'GOOD' :
                         analysis.score >= 60 ? 'FAIR' :
                         analysis.score >= 40 ? 'POOR' : 'CRITICAL';

        return analysis;
    }

    /**
     * Generate schema DDL
     */
    async generateSchema({ tables, database = 'postgresql', options = {} }) {
        if (database === 'postgresql') {
            return this._generatePostgresSchema(tables, options);
        } else if (database === 'mysql') {
            return this._generateMySQLSchema(tables, options);
        } else if (database === 'mongodb') {
            return this._generateMongoSchema(tables, options);
        }
        return { error: `Unknown database: ${database}` };
    }

    /**
     * Generate index recommendations
     */
    async recommendIndexes({ table, queries = [], currentIndexes = [] }) {
        const recommendations = [];
        const columnUsage = {};

        // Analyze query patterns
        for (const query of queries) {
            const columns = this._extractColumns(query);
            for (const col of columns.where) {
                columnUsage[col] = (columnUsage[col] || 0) + 1;
            }
        }

        // Check for frequently used columns without indexes
        for (const [column, count] of Object.entries(columnUsage)) {
            const hasIndex = currentIndexes.some(idx =>
                idx.columns?.includes(column)
            );

            if (!hasIndex && count >= 2) {
                recommendations.push({
                    type: 'MISSING_INDEX',
                    column,
                    queryCount: count,
                    ddl: `CREATE INDEX idx_${table}_${column} ON ${table}(${column});`,
                    reason: `Column ${column} used in ${count} queries without index`
                });
            }
        }

        // Check for composite index opportunities
        const composites = this._findCompositeOpportunities(queries);
        for (const comp of composites) {
            recommendations.push({
                type: 'COMPOSITE_INDEX',
                columns: comp.columns,
                ddl: `CREATE INDEX idx_${table}_${comp.columns.join('_')} ON ${table}(${comp.columns.join(', ')});`,
                reason: comp.reason
            });
        }

        return {
            table,
            currentIndexes: currentIndexes.length,
            recommendations,
            summary: {
                newIndexes: recommendations.filter(r => r.type === 'MISSING_INDEX').length,
                compositeIndexes: recommendations.filter(r => r.type === 'COMPOSITE_INDEX').length
            }
        };
    }

    /**
     * Database health check
     */
    async healthCheck({ database = 'postgresql', connectionString = null, checks = [] }) {
        const defaultChecks = {
            postgresql: ['connections', 'locks', 'replication', 'bloat', 'cache'],
            mysql: ['connections', 'threads', 'queries', 'innodb'],
            redis: ['memory', 'clients', 'persistence', 'replication'],
            mongodb: ['connections', 'operations', 'replication', 'storage']
        };

        const checksToRun = checks.length > 0 ? checks : (defaultChecks[database] || []);
        const results = {};

        for (const check of checksToRun) {
            results[check] = await this._runHealthCheck(database, check);
        }

        // Calculate overall health
        const scores = Object.values(results).map(r => r.score || 50);
        const avgScore = scores.reduce((a, b) => a + b, 0) / scores.length;

        return {
            database,
            timestamp: new Date().toISOString(),
            overallHealth: avgScore >= 80 ? 'HEALTHY' :
                          avgScore >= 60 ? 'WARNING' : 'CRITICAL',
            overallScore: avgScore.toFixed(0),
            checks: results,
            recommendations: this._generateHealthRecommendations(results)
        };
    }

    /**
     * Generate backup script
     */
    async generateBackupScript({ database, options = {} }) {
        const {
            dbName = 'mydb',
            backupDir = '/backup',
            retention = 7,
            compression = true,
            parallel = 4
        } = options;

        const scripts = {
            postgresql: this._postgresBackupScript(dbName, backupDir, retention, compression, parallel),
            mysql: this._mysqlBackupScript(dbName, backupDir, retention, compression),
            mongodb: this._mongoBackupScript(dbName, backupDir, retention, compression),
            redis: this._redisBackupScript(backupDir, retention)
        };

        return {
            database,
            script: scripts[database] || '# Unknown database',
            crontab: `0 2 * * * ${backupDir}/backup_${database}.sh >> ${backupDir}/backup.log 2>&1`,
            instructions: this._getBackupInstructions(database)
        };
    }

    /**
     * Migration helper
     */
    async generateMigration({ operation, table, columns = [], options = {} }) {
        const migrations = {
            up: '',
            down: ''
        };

        switch (operation) {
            case 'create_table':
                migrations.up = this._createTableMigration(table, columns, options);
                migrations.down = `DROP TABLE IF EXISTS ${table};`;
                break;

            case 'add_column':
                for (const col of columns) {
                    migrations.up += `ALTER TABLE ${table} ADD COLUMN ${col.name} ${col.type}${col.nullable ? '' : ' NOT NULL'}${col.default ? ` DEFAULT ${col.default}` : ''};\n`;
                    migrations.down += `ALTER TABLE ${table} DROP COLUMN IF EXISTS ${col.name};\n`;
                }
                break;

            case 'add_index':
                for (const col of columns) {
                    const indexName = `idx_${table}_${col.name}`;
                    migrations.up += `CREATE INDEX ${col.unique ? 'UNIQUE ' : ''}${indexName} ON ${table}(${col.name});\n`;
                    migrations.down += `DROP INDEX IF EXISTS ${indexName};\n`;
                }
                break;

            case 'rename_column':
                migrations.up = `ALTER TABLE ${table} RENAME COLUMN ${options.from} TO ${options.to};`;
                migrations.down = `ALTER TABLE ${table} RENAME COLUMN ${options.to} TO ${options.from};`;
                break;

            default:
                return { error: `Unknown operation: ${operation}` };
        }

        return {
            operation,
            table,
            migrations,
            filename: `${Date.now()}_${operation}_${table}.sql`
        };
    }

    /**
     * Generate connection pool configuration
     */
    async generatePoolConfig({ database, options = {} }) {
        const {
            maxConnections = 20,
            minConnections = 5,
            maxIdleTime = 30000,
            connectionTimeout = 10000,
            environment = 'production'
        } = options;

        const configs = {
            postgresql: {
                node: `const { Pool } = require('pg');

const pool = new Pool({
  host: process.env.DB_HOST,
  port: process.env.DB_PORT || 5432,
  database: process.env.DB_NAME,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  max: ${maxConnections},
  min: ${minConnections},
  idleTimeoutMillis: ${maxIdleTime},
  connectionTimeoutMillis: ${connectionTimeout},
  // SSL for production
  ssl: ${environment === 'production' ? "{ rejectUnauthorized: false }" : 'false'}
});

pool.on('error', (err) => {
  console.error('Unexpected error on idle client', err);
});

module.exports = pool;`,
                python: `import os
from sqlalchemy import create_engine
from sqlalchemy.pool import QueuePool

engine = create_engine(
    os.getenv('DATABASE_URL'),
    poolclass=QueuePool,
    pool_size=${minConnections},
    max_overflow=${maxConnections - minConnections},
    pool_timeout=${connectionTimeout / 1000},
    pool_recycle=3600,
    pool_pre_ping=True
)`
            },
            mysql: {
                node: `const mysql = require('mysql2/promise');

const pool = mysql.createPool({
  host: process.env.DB_HOST,
  port: process.env.DB_PORT || 3306,
  database: process.env.DB_NAME,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  waitForConnections: true,
  connectionLimit: ${maxConnections},
  queueLimit: 0,
  enableKeepAlive: true,
  keepAliveInitialDelay: 0
});

module.exports = pool;`
            },
            redis: {
                node: `const Redis = require('ioredis');

const redis = new Redis({
  host: process.env.REDIS_HOST,
  port: process.env.REDIS_PORT || 6379,
  password: process.env.REDIS_PASSWORD,
  db: 0,
  maxRetriesPerRequest: 3,
  retryStrategy: (times) => Math.min(times * 50, 2000),
  enableReadyCheck: true,
  lazyConnect: true
});

redis.on('error', (err) => console.error('Redis error:', err));

module.exports = redis;`
            }
        };

        return {
            database,
            configs: configs[database] || {},
            recommendations: [
                `Set max connections to ~${maxConnections} for ${environment}`,
                'Enable connection pooling to reduce connection overhead',
                'Monitor pool metrics in production'
            ]
        };
    }

    /**
     * TimescaleDB specific helpers
     */
    async timescaleHelper({ operation, table, options = {} }) {
        const operations = {
            create_hypertable: `SELECT create_hypertable('${table}', '${options.timeColumn || 'time'}',
  chunk_time_interval => INTERVAL '${options.chunkInterval || '1 day'}',
  if_not_exists => TRUE
);`,

            add_compression: `ALTER TABLE ${table} SET (
  timescaledb.compress,
  timescaledb.compress_segmentby = '${options.segmentBy || 'device_id'}'
);

SELECT add_compression_policy('${table}', INTERVAL '${options.compressAfter || '7 days'}');`,

            add_retention: `SELECT add_retention_policy('${table}', INTERVAL '${options.retentionPeriod || '90 days'}');`,

            create_continuous_aggregate: `CREATE MATERIALIZED VIEW ${table}_${options.bucket || 'hourly'}
WITH (timescaledb.continuous) AS
SELECT
  time_bucket('${options.bucketInterval || '1 hour'}', ${options.timeColumn || 'time'}) AS bucket,
  ${options.groupBy || 'device_id'},
  ${options.aggregations || 'avg(value) as avg_value, max(value) as max_value, count(*) as count'}
FROM ${table}
GROUP BY bucket, ${options.groupBy || 'device_id'}
WITH NO DATA;

SELECT add_continuous_aggregate_policy('${table}_${options.bucket || 'hourly'}',
  start_offset => INTERVAL '${options.startOffset || '3 days'}',
  end_offset => INTERVAL '${options.endOffset || '1 hour'}',
  schedule_interval => INTERVAL '${options.scheduleInterval || '1 hour'}'
);`,

            chunk_info: `SELECT chunk_name, range_start, range_end, is_compressed,
       pg_size_pretty(before_compression_total_bytes) as before_size,
       pg_size_pretty(after_compression_total_bytes) as after_size
FROM timescaledb_information.chunks
WHERE hypertable_name = '${table}'
ORDER BY range_end DESC;`
        };

        return {
            operation,
            table,
            sql: operations[operation] || `-- Unknown operation: ${operation}`,
            documentation: this._getTimescaleDocLink(operation)
        };
    }

    // Private helper methods
    _generatePostgresSchema(tables, options) {
        let ddl = '';
        for (const table of tables) {
            ddl += `CREATE TABLE ${table.name} (\n`;
            const columnDefs = [];

            for (const col of table.columns || []) {
                let colDef = `  ${col.name} ${this._pgType(col.type)}`;
                if (col.primaryKey) colDef += ' PRIMARY KEY';
                if (!col.nullable && !col.primaryKey) colDef += ' NOT NULL';
                if (col.default) colDef += ` DEFAULT ${col.default}`;
                if (col.unique) colDef += ' UNIQUE';
                if (col.references) colDef += ` REFERENCES ${col.references}`;
                columnDefs.push(colDef);
            }

            // Add timestamps
            if (options.timestamps !== false) {
                columnDefs.push('  created_at TIMESTAMPTZ DEFAULT NOW()');
                columnDefs.push('  updated_at TIMESTAMPTZ DEFAULT NOW()');
            }

            ddl += columnDefs.join(',\n');
            ddl += '\n);\n\n';

            // Add indexes
            for (const col of table.columns || []) {
                if (col.index) {
                    ddl += `CREATE INDEX idx_${table.name}_${col.name} ON ${table.name}(${col.name});\n`;
                }
            }
            ddl += '\n';
        }
        return { ddl, database: 'postgresql' };
    }

    _generateMySQLSchema(tables, options) {
        let ddl = '';
        for (const table of tables) {
            ddl += `CREATE TABLE ${table.name} (\n`;
            const columnDefs = [];

            for (const col of table.columns || []) {
                let colDef = `  ${col.name} ${this._mysqlType(col.type)}`;
                if (col.primaryKey) colDef += ' PRIMARY KEY AUTO_INCREMENT';
                if (!col.nullable && !col.primaryKey) colDef += ' NOT NULL';
                if (col.default) colDef += ` DEFAULT ${col.default}`;
                if (col.unique) colDef += ' UNIQUE';
                columnDefs.push(colDef);
            }

            if (options.timestamps !== false) {
                columnDefs.push('  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP');
                columnDefs.push('  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP');
            }

            ddl += columnDefs.join(',\n');
            ddl += '\n) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;\n\n';
        }
        return { ddl, database: 'mysql' };
    }

    _generateMongoSchema(tables, options) {
        const schemas = [];
        for (const table of tables) {
            const schema = {
                collection: table.name,
                validator: {
                    $jsonSchema: {
                        bsonType: 'object',
                        required: table.columns?.filter(c => !c.nullable).map(c => c.name) || [],
                        properties: {}
                    }
                },
                indexes: []
            };

            for (const col of table.columns || []) {
                schema.validator.$jsonSchema.properties[col.name] = {
                    bsonType: this._mongoType(col.type),
                    description: col.description || `${col.name} field`
                };
                if (col.index || col.unique) {
                    schema.indexes.push({
                        key: { [col.name]: 1 },
                        unique: col.unique || false
                    });
                }
            }

            schemas.push(schema);
        }
        return { schemas, database: 'mongodb' };
    }

    _pgType(type) {
        const types = {
            'int': 'INTEGER',
            'bigint': 'BIGINT',
            'string': 'VARCHAR(255)',
            'text': 'TEXT',
            'boolean': 'BOOLEAN',
            'datetime': 'TIMESTAMPTZ',
            'date': 'DATE',
            'json': 'JSONB',
            'uuid': 'UUID',
            'decimal': 'DECIMAL(10,2)',
            'float': 'DOUBLE PRECISION'
        };
        return types[type] || 'TEXT';
    }

    _mysqlType(type) {
        const types = {
            'int': 'INT',
            'bigint': 'BIGINT',
            'string': 'VARCHAR(255)',
            'text': 'TEXT',
            'boolean': 'TINYINT(1)',
            'datetime': 'DATETIME',
            'date': 'DATE',
            'json': 'JSON',
            'uuid': 'CHAR(36)',
            'decimal': 'DECIMAL(10,2)',
            'float': 'DOUBLE'
        };
        return types[type] || 'TEXT';
    }

    _mongoType(type) {
        const types = {
            'int': 'int',
            'bigint': 'long',
            'string': 'string',
            'text': 'string',
            'boolean': 'bool',
            'datetime': 'date',
            'date': 'date',
            'json': 'object',
            'uuid': 'string',
            'decimal': 'decimal',
            'float': 'double'
        };
        return types[type] || 'string';
    }

    _extractColumns(query) {
        const result = { where: [], orderBy: [], groupBy: [] };
        const queryUpper = query.toUpperCase();

        // Simple extraction - would need proper SQL parser for accuracy
        const whereMatch = query.match(/WHERE\s+(.+?)(?:ORDER|GROUP|LIMIT|$)/i);
        if (whereMatch) {
            const conditions = whereMatch[1].match(/(\w+)\s*[=<>]/g) || [];
            result.where = conditions.map(c => c.replace(/\s*[=<>]/g, '').trim());
        }

        return result;
    }

    _findCompositeOpportunities(queries) {
        // Simplified - look for queries with multiple WHERE conditions
        const opportunities = [];
        for (const query of queries) {
            const whereMatch = query.match(/WHERE\s+(.+?)(?:ORDER|GROUP|LIMIT|$)/i);
            if (whereMatch && whereMatch[1].includes('AND')) {
                const columns = whereMatch[1].match(/(\w+)\s*=/g)?.map(c => c.replace(/\s*=/g, '')) || [];
                if (columns.length >= 2) {
                    opportunities.push({
                        columns: columns.slice(0, 3),
                        reason: 'Multiple AND conditions in WHERE clause'
                    });
                }
            }
        }
        return opportunities;
    }

    async _runHealthCheck(database, check) {
        // Simulated health checks - in production would execute actual queries
        const checks = {
            connections: { score: 85, status: 'OK', current: 45, max: 200 },
            locks: { score: 95, status: 'OK', blocking: 0 },
            replication: { score: 100, status: 'OK', lag: '0 bytes' },
            bloat: { score: 75, status: 'WARNING', tables: ['orders', 'logs'] },
            cache: { score: 90, status: 'OK', hitRatio: '95%' },
            memory: { score: 80, status: 'OK', used: '1.5GB', max: '2GB' },
            clients: { score: 90, status: 'OK', connected: 25 },
            persistence: { score: 100, status: 'OK', lastSave: '5 min ago' }
        };

        return checks[check] || { score: 50, status: 'UNKNOWN' };
    }

    _generateHealthRecommendations(results) {
        const recommendations = [];

        for (const [check, result] of Object.entries(results)) {
            if (result.score < 80) {
                switch (check) {
                    case 'bloat':
                        recommendations.push('Run VACUUM ANALYZE on bloated tables');
                        break;
                    case 'connections':
                        recommendations.push('Consider connection pooling (PgBouncer)');
                        break;
                    case 'cache':
                        recommendations.push('Increase shared_buffers');
                        break;
                    case 'memory':
                        recommendations.push('Review memory allocation settings');
                        break;
                }
            }
        }

        return recommendations.length > 0 ? recommendations : ['Database health is good'];
    }

    _postgresBackupScript(dbName, backupDir, retention, compression, parallel) {
        return `#!/bin/bash
# PostgreSQL Backup Script
# Generated by database-admin skill

set -e

DB_NAME="${dbName}"
BACKUP_DIR="${backupDir}"
RETENTION_DAYS=${retention}
DATE=$(date +%Y%m%d_%H%M%S)
BACKUP_FILE="$BACKUP_DIR/${dbName}_$DATE.dump"

echo "Starting backup of $DB_NAME..."

# Create backup directory if not exists
mkdir -p $BACKUP_DIR

# Perform backup
pg_dump -Fc ${compression ? '-Z 9' : ''} ${parallel > 1 ? `-j ${parallel}` : ''} \\
  -d $DB_NAME \\
  -f $BACKUP_FILE

# Verify backup
if [ -f "$BACKUP_FILE" ]; then
  SIZE=$(du -h $BACKUP_FILE | cut -f1)
  echo "Backup completed: $BACKUP_FILE ($SIZE)"
else
  echo "Backup failed!"
  exit 1
fi

# Remove old backups
find $BACKUP_DIR -name "${dbName}_*.dump" -mtime +$RETENTION_DAYS -delete
echo "Removed backups older than $RETENTION_DAYS days"

# List current backups
echo "Current backups:"
ls -lh $BACKUP_DIR/${dbName}_*.dump 2>/dev/null || echo "No backups found"
`;
    }

    _mysqlBackupScript(dbName, backupDir, retention, compression) {
        return `#!/bin/bash
# MySQL Backup Script

set -e

DB_NAME="${dbName}"
BACKUP_DIR="${backupDir}"
RETENTION_DAYS=${retention}
DATE=$(date +%Y%m%d_%H%M%S)
BACKUP_FILE="$BACKUP_DIR/${dbName}_$DATE.sql${compression ? '.gz' : ''}"

echo "Starting backup of $DB_NAME..."

mkdir -p $BACKUP_DIR

mysqldump --single-transaction --routines --triggers \\
  $DB_NAME ${compression ? '| gzip' : ''} > $BACKUP_FILE

if [ -f "$BACKUP_FILE" ]; then
  SIZE=$(du -h $BACKUP_FILE | cut -f1)
  echo "Backup completed: $BACKUP_FILE ($SIZE)"
fi

find $BACKUP_DIR -name "${dbName}_*.sql*" -mtime +$RETENTION_DAYS -delete
`;
    }

    _mongoBackupScript(dbName, backupDir, retention, compression) {
        return `#!/bin/bash
# MongoDB Backup Script

set -e

DB_NAME="${dbName}"
BACKUP_DIR="${backupDir}"
RETENTION_DAYS=${retention}
DATE=$(date +%Y%m%d_%H%M%S)

echo "Starting backup of $DB_NAME..."

mkdir -p $BACKUP_DIR

mongodump --db=$DB_NAME --out=$BACKUP_DIR/$DATE ${compression ? '--gzip' : ''}

if [ -d "$BACKUP_DIR/$DATE" ]; then
  echo "Backup completed: $BACKUP_DIR/$DATE"
fi

find $BACKUP_DIR -maxdepth 1 -type d -mtime +$RETENTION_DAYS -exec rm -rf {} \\;
`;
    }

    _redisBackupScript(backupDir, retention) {
        return `#!/bin/bash
# Redis Backup Script

set -e

BACKUP_DIR="${backupDir}"
RETENTION_DAYS=${retention}
DATE=$(date +%Y%m%d_%H%M%S)
RDB_FILE="/var/lib/redis/dump.rdb"

echo "Starting Redis backup..."

mkdir -p $BACKUP_DIR

# Trigger background save
redis-cli BGSAVE
sleep 5

# Wait for save to complete
while [ "$(redis-cli LASTSAVE)" == "$(redis-cli LASTSAVE)" ]; do
  sleep 1
done

# Copy RDB file
cp $RDB_FILE $BACKUP_DIR/redis_$DATE.rdb

echo "Backup completed: $BACKUP_DIR/redis_$DATE.rdb"

find $BACKUP_DIR -name "redis_*.rdb" -mtime +$RETENTION_DAYS -delete
`;
    }

    _getBackupInstructions(database) {
        return [
            `Save script as backup_${database}.sh`,
            'chmod +x backup_${database}.sh',
            'Test manually before adding to cron',
            'Set up monitoring for backup failures',
            'Store backups off-site for disaster recovery'
        ];
    }

    _createTableMigration(table, columns, options) {
        let sql = `CREATE TABLE ${table} (\n`;
        const colDefs = [];

        for (const col of columns) {
            let def = `  ${col.name} ${this._pgType(col.type)}`;
            if (col.primaryKey) def += ' PRIMARY KEY';
            if (!col.nullable) def += ' NOT NULL';
            if (col.default) def += ` DEFAULT ${col.default}`;
            colDefs.push(def);
        }

        if (options.timestamps !== false) {
            colDefs.push('  created_at TIMESTAMPTZ DEFAULT NOW()');
            colDefs.push('  updated_at TIMESTAMPTZ DEFAULT NOW()');
        }

        sql += colDefs.join(',\n');
        sql += '\n);';
        return sql;
    }

    _getTimescaleDocLink(operation) {
        const docs = {
            create_hypertable: 'https://docs.timescale.com/api/latest/hypertable/create_hypertable/',
            add_compression: 'https://docs.timescale.com/api/latest/compression/',
            add_retention: 'https://docs.timescale.com/api/latest/data-retention/',
            create_continuous_aggregate: 'https://docs.timescale.com/api/latest/continuous-aggregates/'
        };
        return docs[operation] || 'https://docs.timescale.com/';
    }
}

module.exports = DatabaseAdminSkill;
