# Docker Management Skill

## Overview
Context-efficient Docker container management for INSA Automation infrastructure. This skill wraps Docker MCP operations with intelligent result transformation to prevent context bloat while maintaining full operational capability.

## Purpose
Provides comprehensive container management by wrapping Docker MCP server as executable code with:
- **Automatic result truncation** (prevents context overload)
- **Intelligent log analysis** (errors/warnings surfaced first)
- **Summary-first responses** (full data on-demand only)
- **Privacy filtering** (sensitive env vars filtered)

## Available Tools

### list-containers
**Description**: List Docker containers with automatic summarization

**Parameters**:
- `all` (boolean, optional): Include stopped containers (default: false)
- `limit` (number, optional): Max containers to return (default: 10, max: 100)
- `filter` (string, optional): Filter by name or status
- `host` (string, optional): Docker host (default: local)

**Returns**: Container list with summary

**Example**:
```typescript
const result = await tools['list-containers'].execute({
  all: true,
  limit: 20,
  filter: 'grafana'
});

// Result includes:
// - summary.itemCount: total containers
// - summary.preview: first 3 containers
// - data: up to 20 containers
```

### container-logs
**Description**: Get container logs with intelligent error/warning extraction

**Parameters**:
- `containerId` (string, required): Container ID or name
- `tail` (number, optional): Number of lines (default: 50, max: 500)
- `since` (string, optional): Show logs since timestamp
- `until` (string, optional): Show logs until timestamp
- `timestamps` (boolean, optional): Include timestamps

**Returns**: Analyzed logs with error/warning counts

**Example**:
```typescript
const result = await tools['container-logs'].execute({
  containerId: 'grafana',
  tail: 100,
  timestamps: true
});

// Result includes:
// - errorCount: number of errors found
// - warningCount: number of warnings
// - criticalLines: errors + first warnings + sample normal lines
// - summary: "150 total lines, 3 errors, 12 warnings"
```

### container-stats
**Description**: Get real-time resource usage statistics

**Parameters**:
- `containerIds` (string[], required): Container IDs to monitor
- `live` (boolean, optional): Continuous monitoring

**Returns**: CPU, memory, network, disk I/O stats

**Example**:
```typescript
const result = await tools['container-stats'].execute({
  containerIds: ['postgres', 'redis', 'nginx']
});

// Returns summary:
// - Highest CPU usage
// - Memory warnings (>80%)
// - Network throughput
```

### manage-container
**Description**: Start, stop, restart, or remove containers

**Parameters**:
- `containerId` (string, required): Container to manage
- `action` (string, required): 'start' | 'stop' | 'restart' | 'remove'
- `force` (boolean, optional): Force operation

**Returns**: Operation result and new container state

**Example**:
```typescript
const result = await tools['manage-container'].execute({
  containerId: 'app-backend',
  action: 'restart'
});
```

### compose-status
**Description**: Docker Compose stack status and health

**Parameters**:
- `projectPath` (string, required): Path to docker-compose.yml
- `project` (string, optional): Project name

**Returns**: Service status, health checks, network/volume info

**Example**:
```typescript
const result = await tools['compose-status'].execute({
  projectPath: '/home/wil/insa-iot-platform',
  project: 'insa-iot'
});

// Returns:
// - Service health status
// - Unhealthy services highlighted
// - Quick fix suggestions
```

## Usage Patterns

### Basic Usage
```typescript
// Import the skill
import { loadTool, manifest } from './.claude/skills/mcp-docker';

// Load a specific tool
const listTool = await loadTool('list-containers');

// Execute
const containers = await listTool.execute({ all: true, limit: 10 });

console.log(`Found ${containers.summary.itemCount} containers`);
console.log('Preview:', containers.summary.preview);
```

### Advanced Usage: Health Check Workflow
```typescript
// 1. Get all containers
const list = await loadTool('list-containers');
const containers = await list.execute({ all: true });

// 2. Check logs for errors
const logs = await loadTool('container-logs');
for (const container of containers.summary.preview) {
  if (container.state === 'running') {
    const log = await logs.execute({
      containerId: container.id,
      tail: 100
    });

    if (log.data.errorCount > 0) {
      console.log(`⚠️  ${container.name} has ${log.data.errorCount} errors`);
    }
  }
}

// 3. Get resource stats
const stats = await loadTool('container-stats');
const usage = await stats.execute({
  containerIds: containers.data.map(c => c.id).slice(0, 5)
});
```

### Pattern: Compose Stack Health
```typescript
const compose = await loadTool('compose-status');
const status = await compose.execute({
  projectPath: '/home/wil/insa-iot-platform'
});

// Check for unhealthy services
const unhealthy = status.data.services.filter(s =>
  s.health && s.health !== 'healthy'
);

if (unhealthy.length > 0) {
  console.log('Unhealthy services:', unhealthy);

  // Get logs for each unhealthy service
  const logs = await loadTool('container-logs');
  for (const service of unhealthy) {
    const log = await logs.execute({
      containerId: service.name,
      tail: 50
    });
    console.log(`${service.name} errors:`, log.data.summary);
  }
}
```

## Context Efficiency Features

### Progressive Disclosure
- **Level 1**: Summary only (itemCount, preview of 3 items)
- **Level 2**: First page of results (10-20 items)
- **Level 3**: Full data on explicit request

### Result Transformation
- **Container lists**: Limited to 10 by default (max 100)
- **Logs**: Max 500 lines, errors surfaced first
- **Stats**: Aggregated summaries, not raw metrics

### Privacy Preservation
- Environment variables automatically filtered
- Secrets never included in results
- Sensitive ports/IPs redacted in summaries

### State Persistence
Results can be saved to `.claude/state/` for later reference without re-querying:

```typescript
// Save large result
import { saveState } from '@claude/state';
await saveState('docker-containers-2025-11-22', containers);

// Load later
import { loadState } from '@claude/state';
const cached = await loadState('docker-containers-2025-11-22');
```

## Privacy & Security Notes

### Filtered Data
- **Environment variables**: All `*_PASSWORD`, `*_KEY`, `*_SECRET` removed
- **Mount points**: Host paths summarized, not fully exposed
- **Network details**: Internal IPs masked

### Safe Operations
- **No destructive ops without confirmation**: `remove`, `prune` require explicit `force: true`
- **Read-only by default**: Write operations clearly marked
- **Audit logging**: All management operations logged

## Common Patterns

### Pattern 1: Quick Health Check
```typescript
// Get overview of system
const list = await loadTool('list-containers');
const all = await list.execute({ all: true });

console.log(`${all.summary.itemCount} containers total`);
console.log(`Running: ${all.data.filter(c => c.state === 'running').length}`);

// Check for crashes
const stopped = all.data.filter(c =>
  c.state === 'stopped' && c.status.includes('Exited (1)')
);

if (stopped.length > 0) {
  console.log('⚠️  Crashed containers:', stopped.map(c => c.name));
}
```

### Pattern 2: Resource Monitoring
```typescript
// Monitor high-usage containers
const stats = await loadTool('container-stats');
const usage = await stats.execute({
  containerIds: ['postgres', 'timescaledb', 'grafana']
});

// Alert on high memory
usage.data.forEach(stat => {
  if (stat.memory_percent > 80) {
    console.log(`⚠️  ${stat.name} using ${stat.memory_percent}% memory`);
  }
});
```

### Pattern 3: Troubleshooting Workflow
```typescript
// 1. Identify problem container
const list = await loadTool('list-containers');
const containers = await list.execute({ filter: 'backend' });

// 2. Get recent logs
const logs = await loadTool('container-logs');
const recentLogs = await logs.execute({
  containerId: containers.data[0].id,
  tail: 200,
  since: '10m'
});

// 3. Check resource usage
const stats = await loadTool('container-stats');
const resourceUsage = await stats.execute({
  containerIds: [containers.data[0].id]
});

// 4. Restart if needed
if (recentLogs.data.errorCount > 10) {
  const manage = await loadTool('manage-container');
  await manage.execute({
    containerId: containers.data[0].id,
    action: 'restart'
  });
}
```

## Error Handling

All tools return consistent error structure:
```typescript
{
  success: false,
  error: "Detailed error message",
  summary: { itemCount: 0, preview: [] }
}
```

**Common errors**:
- `DOCKER_NOT_RUNNING`: Docker daemon not accessible
- `CONTAINER_NOT_FOUND`: Invalid container ID/name
- `PERMISSION_DENIED`: User lacks docker group membership
- `CONTEXT_LIMIT_EXCEEDED`: Requested data too large (reduce limit)

## Performance Considerations

- **Tools lazy-load**: Only loaded when called (~50ms first call)
- **Results auto-truncated**: Max 100 containers, 500 log lines
- **Batch operations limited**: Max 5-10 containers at once
- **Use summaries first**: Check `summary` before accessing full `data`
- **Cache when possible**: Results valid for 30s - 1min

## Integration with MCP Server

This skill integrates with the Docker MCP server configured in `~/.config/claude-code/mcp-servers.json`:

```json
{
  "docker-local": {
    "command": "node",
    "args": ["/home/wil/mcp-servers/docker-local/index.js"],
    "description": "Docker container management on localhost (iac1)",
    "timeout": 30000
  }
}
```

The skill provides:
1. **Context efficiency** on top of raw MCP calls
2. **Type safety** with TypeScript interfaces
3. **Error handling** and retry logic
4. **Result caching** for repeated queries

## Future Enhancements

- [ ] Image management tools (pull, build, push)
- [ ] Volume and network management
- [ ] Docker Compose operations (up, down, scale)
- [ ] Container exec integration
- [ ] Real-time log streaming
- [ ] Health check automation
- [ ] Resource alerts and recommendations
- [ ] Multi-host orchestration

---
**Created**: 2025-11-22
**Last Updated**: 2025-11-22
**Version**: 1.0.0
**Maintainer**: INSA Automation Corp
