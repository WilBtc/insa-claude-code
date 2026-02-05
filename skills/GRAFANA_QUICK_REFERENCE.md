# Grafana Skill - Quick Reference

## Overview

The MCP Grafana skill provides full control over Grafana monitoring platform.

**Location**: `~/.claude/skills/mcp-grafana/`
**Auto-detects**: grafana, dashboard, visualization, metrics, monitoring
**Grafana URL**: http://localhost:3002 (grafana-analytics)

## Current Setup

- **Status**: ✅ Healthy (Grafana 12.2.1)
- **HTTPS URL**: 🔐 https://iac1.tailc58ea3.ts.net/
- **Master Dashboard**: https://iac1.tailc58ea3.ts.net/d/insa-master-dashboard/
- **Dashboards**: 8 total (including INSA Master Dashboard)
- **Data Sources**: 7 configured
- **Monitoring**: 46 Docker containers, 11 Tailscale devices

## Quick Commands

### Slash Commands

```bash
/grafana-list-dashboards      # List all dashboards
/grafana-create-datasource    # Create new data source
/grafana-update-master        # Update master dashboard
```

### CLI Usage

```bash
# List dashboards
node ~/.claude/skills/mcp-grafana/index.cjs list-dashboards

# List data sources
node ~/.claude/skills/mcp-grafana/index.cjs list-datasources

# Check status
node ~/.claude/skills/mcp-grafana/index.cjs status

# Health check
node ~/.claude/skills/mcp-grafana/index.cjs health

# Update master dashboard
~/.claude/skills/mcp-grafana/create-master-dashboard.sh
```

## Master Dashboard

**UID**: `insa-master-dashboard`
**HTTPS URL**: 🔐 https://iac1.tailc58ea3.ts.net/d/insa-master-dashboard/
**Local URL**: http://localhost:3002/d/insa-master-dashboard/insa-master-dashboard-infrastructure-overview

### Features

1. **Infrastructure Overview**
   - Total Docker containers
   - Network devices (Tailscale)
   - CPU/Memory gauges

2. **Docker Container Details**
   - CPU usage per container
   - Memory usage per container
   - Network I/O

3. **System Resources**
   - Disk usage
   - Network throughput
   - System load (1m, 5m, 15m)

4. **Auto-refresh**: 30 seconds
5. **Time range**: Last 6 hours (configurable)

## Programmatic Usage

### From Node.js

```javascript
const GrafanaSkill = require('~/.claude/skills/mcp-grafana/index.cjs');
const grafana = new GrafanaSkill();

// List dashboards
const dashboards = await grafana.listDashboards({ limit: 100 });
console.log(`Found ${dashboards.count} dashboards`);

// Get specific dashboard
const dashboard = await grafana.getDashboard('insa-master-dashboard');

// Create new dashboard
await grafana.createDashboard({
  title: 'My Custom Dashboard',
  panels: [...]
});

// List data sources
const dataSources = await grafana.listDataSources();

// Create Prometheus data source
await grafana.provisionPrometheusDataSource(
  'prometheus-local',
  'http://localhost:9090'
);

// Create Loki data source
await grafana.provisionLokiDataSource(
  'loki-local',
  'http://localhost:3100'
);

// Create PostgreSQL/TimescaleDB data source
await grafana.provisionPostgresDataSource(
  'timescaledb',
  'localhost:5432',
  'iot_platform',
  { user: 'postgres', password: 'secret', timescaledb: true }
);
```

### From Claude Code

When you mention "grafana" or "dashboard" in conversation, the skill auto-loads:

```
User: "Show me all Grafana dashboards"
Claude: *Uses mcp-grafana skill to list dashboards*

User: "Create a dashboard for monitoring Redis"
Claude: *Uses mcp-grafana skill to create dashboard*

User: "Update the master dashboard"
Claude: *Runs create-master-dashboard.sh*
```

## API Reference

### Dashboard Management

- `listDashboards(options)` - List all dashboards
  - Options: `{ limit, query, tag, type }`
- `getDashboard(uid)` - Get dashboard by UID
- `createDashboard(dashboard, options)` - Create new dashboard
- `updateDashboard(uid, updates, message)` - Update dashboard
- `deleteDashboard(uid)` - Delete dashboard

### Data Source Management

- `listDataSources()` - List all data sources
- `getDataSource(id)` - Get data source by ID
- `createDataSource(config)` - Create data source
- `updateDataSource(id, config)` - Update data source
- `deleteDataSource(id)` - Delete data source

### Provisioning Helpers

- `provisionPrometheusDataSource(name, url, options)`
- `provisionLokiDataSource(name, url, options)`
- `provisionPostgresDataSource(name, host, database, options)`

### Alert Management

- `listAlerts(options)` - List alerts
- `pauseAlert(alertId, paused)` - Pause/resume alert

### Folder Management

- `listFolders()` - List folders
- `createFolder(title, uid)` - Create folder
- `deleteFolder(uid)` - Delete folder

### Health & Status

- `getHealth()` - Check Grafana health
- `getStatus()` - Get complete status

## Configuration

### Environment Variables

```bash
export GRAFANA_URL=http://localhost:3002  # Override default URL
```

### Authentication

Token loaded from `~/.grafana_token`:

```bash
export GRAFANA_SERVICE_ACCOUNT_TOKEN="glsa_..."
```

## Common Tasks

### Add Prometheus Monitoring

```javascript
const grafana = new GrafanaSkill();

// 1. Add Prometheus data source
await grafana.provisionPrometheusDataSource(
  'prometheus-docker',
  'http://prometheus:9090',
  { isDefault: true }
);

// 2. Create dashboard
await grafana.createDashboard({
  title: 'Docker Monitoring',
  panels: [
    {
      title: 'Container CPU',
      targets: [{
        expr: 'rate(container_cpu_usage_seconds_total[5m])'
      }]
    }
  ]
});
```

### Add Loki Logs

```javascript
// Add Loki data source
await grafana.provisionLokiDataSource(
  'loki-logs',
  'http://loki-server:3100'
);

// Create logs dashboard
await grafana.createDashboard({
  title: 'Application Logs',
  panels: [
    {
      type: 'logs',
      targets: [{ expr: '{job="app"}' }]
    }
  ]
});
```

### Update Master Dashboard

```bash
# Quick update with latest infrastructure data
~/.claude/skills/mcp-grafana/create-master-dashboard.sh
```

## Troubleshooting

### Connection Issues

```bash
# Check Grafana is running
docker ps | grep grafana

# Test API
source ~/.grafana_token
curl -H "Authorization: Bearer ${GRAFANA_SERVICE_ACCOUNT_TOKEN}" \
  http://localhost:3002/api/health
```

### Token Issues

```bash
# Verify token is loaded
source ~/.grafana_token
echo $GRAFANA_SERVICE_ACCOUNT_TOKEN
```

### Dashboard Not Showing

```bash
# List all dashboards
node ~/.claude/skills/mcp-grafana/index.cjs list-dashboards | grep -i "title"
```

## Integration with Other Skills

The Grafana skill integrates with:

- **mcp-docker**: Docker container metrics
- **mcp-security**: Security scan results
- **mcp-industrial**: OT/ICS metrics
- **azure-vm-monitor**: Cloud metrics

## Version History

- **1.0.0** (2025-11-23): Initial release with full Grafana API coverage
  - Dashboard management
  - Data source provisioning
  - Master dashboard generator
  - Slash commands
  - Auto-detection

## Next Steps

1. Add more data sources (PostgreSQL, TimescaleDB, Redis)
2. Create specialized dashboards (Security, Industrial, Cloud)
3. Set up alerting rules
4. Configure dashboard annotations
5. Add user/team management

## Support

For issues or questions:
- Check `~/.claude/skills/mcp-grafana/README.md`
- Review examples in the skill directory
- Test with CLI commands first
