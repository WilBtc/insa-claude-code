# MCP Grafana Skill

Full control over Grafana via Claude Code skills system.

## Features

- **Dashboard Management**: Create, update, delete, list dashboards
- **Data Source Management**: Prometheus, Loki, PostgreSQL, TimescaleDB, etc.
- **Alert Management**: List, pause, resume alerts
- **Annotation Management**: Create deployment markers, incidents
- **Folder Organization**: Organize dashboards into folders
- **Provisioning Automation**: Automated setup of data sources and dashboards

## Usage

### From Claude Code

The skill auto-loads when you mention:
- "grafana"
- "dashboard"
- "visualization"
- "metrics"
- "monitoring"

### Direct CLI Usage

```bash
# Check Grafana status
node ~/.claude/skills/mcp-grafana/index.cjs status

# List all dashboards
node ~/.claude/skills/mcp-grafana/index.cjs list-dashboards

# List all data sources
node ~/.claude/skills/mcp-grafana/index.cjs list-datasources

# Health check
node ~/.claude/skills/mcp-grafana/index.cjs health
```

### Programmatic Usage

```javascript
const GrafanaSkill = require('~/.claude/skills/mcp-grafana/index.cjs');
const grafana = new GrafanaSkill();

// List dashboards
const dashboards = await grafana.listDashboards({ limit: 10 });

// Create dashboard
const result = await grafana.createDashboard({
  title: 'My Dashboard',
  panels: [...]
});

// Add data source
await grafana.provisionPrometheusDataSource(
  'prometheus-local',
  'http://localhost:9090'
);

// Create master dashboard
await grafana.createMasterDashboard({
  title: 'INSA Master Dashboard',
  tags: ['master', 'overview']
});
```

## API Reference

### Dashboard Management

- `listDashboards(options)` - List all dashboards
- `getDashboard(uid)` - Get dashboard by UID
- `createDashboard(dashboard, options)` - Create new dashboard
- `updateDashboard(uid, updates, message)` - Update existing dashboard
- `deleteDashboard(uid)` - Delete dashboard

### Data Source Management

- `listDataSources()` - List all data sources
- `getDataSource(id)` - Get data source by ID
- `createDataSource(config)` - Create new data source
- `updateDataSource(id, config)` - Update data source
- `deleteDataSource(id)` - Delete data source

### Provisioning Helpers

- `provisionPrometheusDataSource(name, url, options)`
- `provisionLokiDataSource(name, url, options)`
- `provisionPostgresDataSource(name, host, database, options)`

### Alert Management

- `listAlerts(options)` - List alerts
- `pauseAlert(alertId, paused)` - Pause/resume alert

### Annotation Management

- `createAnnotation(annotation)` - Create annotation
- `listAnnotations(options)` - List annotations

### Folder Management

- `listFolders()` - List all folders
- `createFolder(title, uid)` - Create folder
- `deleteFolder(uid)` - Delete folder

### Health & Status

- `getHealth()` - Check Grafana health
- `getStatus()` - Get complete status (health, datasources, dashboards)

## Configuration

The skill automatically loads credentials from `~/.grafana_token`.

Default Grafana URL: `http://localhost:3000`

Override with environment variable:
```bash
export GRAFANA_URL=http://custom-grafana:3000
```

## Master Dashboard

The skill can automatically create a master dashboard showing:
- All servers
- All network devices (Tailscale)
- All Docker containers
- System health metrics
- Active alerts

```javascript
await grafana.createMasterDashboard({
  title: 'INSA Master Dashboard',
  tags: ['master', 'overview', 'infrastructure']
});
```

## Auto-Detection

The skill loader automatically activates this skill when it detects keywords in your Claude Code conversations:

- "grafana" → Full Grafana control
- "dashboard" → Dashboard operations
- "visualization" → Panel and visualization management
- "metrics" → Metrics and data source operations
- "monitoring" → Overall monitoring setup

## Version

1.0.0 - Initial release with full Grafana API coverage
