# Claude Code Skill Orchestration System

## Overview
Central orchestration layer for MCP-as-Code skills with context optimization, automatic skill selection, and intelligent routing.

## Purpose
This system provides:
- **Automatic skill selection** based on task analysis
- **Context budget management** (stay under 200k token limit)
- **Progressive disclosure** (summary → details → full data)
- **Skill chaining** for complex workflows
- **State persistence** across sessions

## Architecture

```
┌─────────────────────────────────────────────────┐
│         Claude Code (Sonnet 4.5)                │
│                                                 │
│  ┌───────────────────────────────────────────┐ │
│  │     Skill Orchestrator                    │ │
│  │  - Task analysis                          │ │
│  │  - Skill routing                          │ │
│  │  - Context budgeting                      │ │
│  └───────────────────────────────────────────┘ │
│                     │                           │
│         ┌───────────┼───────────┐              │
│         ▼           ▼           ▼              │
│  ┌─────────┐ ┌─────────┐ ┌─────────┐          │
│  │ Docker  │ │Security │ │ DevOps  │          │
│  │ Skill   │ │  Skill  │ │  Skill  │          │
│  └─────────┘ └─────────┘ └─────────┘          │
│         │           │           │              │
│         └───────────┼───────────┘              │
│                     ▼                           │
│         ┌───────────────────────┐              │
│         │    MCP Servers        │              │
│         │  - docker-local       │              │
│         │  - cybersecurity      │              │
│         │  - devops             │              │
│         └───────────────────────┘              │
└─────────────────────────────────────────────────┘
```

## Decision Matrix: Skill vs Direct MCP

### CREATE SKILL when:
✅ **Reusable across tasks** - Used 3+ times in different contexts
✅ **Large results** - Raw output >1000 tokens
✅ **Complex chaining** - Requires 3+ sequential MCP calls
✅ **Sensitive data** - Contains passwords, keys, PII
✅ **State needed** - Results persist across operations

### USE DIRECT MCP when:
✅ **One-off operation** - Single use, won't repeat
✅ **Small results** - Output <500 tokens
✅ **Simple operation** - Single MCP call, no transformation
✅ **No sensitive data** - Public or non-sensitive info
✅ **No state** - Immediate use, no persistence

## Available Skills

### Production Skills (Ready)

#### 1. mcp-docker
**When to use**: Container management, health checks, log analysis
**Context efficiency**: 90% reduction (500 containers → 50 summary)
**Primary tools**: list-containers, container-logs, container-stats

```typescript
// Use when:
- "Check docker container status"
- "Show me errors in container logs"
- "Which containers are using too much memory"
```

#### 2. azure-vm-monitor
**When to use**: Azure VM monitoring, metrics, alerts
**Context efficiency**: 85% reduction (full metrics → summaries)
**Primary tools**: vm-status, vm-metrics, vm-alerts

```typescript
// Use when:
- "Check Azure VM health"
- "Show VM resource usage"
- "List Azure alerts"
```

#### 3. bitrix24-calendar
**When to use**: CRM calendar operations, scheduling
**Context efficiency**: 95% reduction (full events → summaries)
**Primary tools**: list-events, create-event, check-conflicts

```typescript
// Use when:
- "Show today's meetings"
- "Schedule a meeting with [client]"
- "Check calendar conflicts"
```

#### 4. tailscale-admin
**When to use**: VPN management, device administration
**Context efficiency**: 80% reduction
**Primary tools**: list-devices, manage-acls, show-routes

```typescript
// Use when:
- "List Tailscale devices"
- "Update VPN ACLs"
- "Check VPN routes"
```

#### 5. github-ci-fixer
**When to use**: CI/CD troubleshooting, workflow fixes
**Context efficiency**: 90% reduction
**Primary tools**: check-workflows, analyze-failures, suggest-fixes

```typescript
// Use when:
- "Why is the CI failing?"
- "Fix GitHub Actions workflow"
- "Show recent CI failures"
```

### In Development

#### 6. mcp-security (cybersecurity MCP)
**Planned tools**: vulnerability-scan, compliance-check, security-audit
**Context efficiency target**: 95%
**ETA**: Week 1

#### 7. mcp-devops (devops-automation MCP)
**Planned tools**: deploy-service, rollback, health-check
**Context efficiency target**: 85%
**ETA**: Week 1

#### 8. mcp-industrial (industrial-security MCP)
**Planned tools**: ics-scan, scada-audit, ot-monitoring
**Context efficiency target**: 90%
**ETA**: Week 2

## Skill Selection Algorithm

```typescript
/**
 * Automatic skill selection based on task analysis
 */
function selectSkill(task: string): SkillRecommendation {
  // 1. Extract keywords and intent
  const intent = analyzeIntent(task);

  // 2. Match to skill patterns
  const matches = {
    'docker|container|compose': 'mcp-docker',
    'azure|vm|cloud': 'azure-vm-monitor',
    'calendar|meeting|schedule': 'bitrix24-calendar',
    'vpn|tailscale|network': 'tailscale-admin',
    'ci|github|workflow': 'github-ci-fixer',
    'security|vulnerability|scan': 'mcp-security',
    'deploy|devops|service': 'mcp-devops'
  };

  // 3. Check context budget
  const contextAvailable = getAvailableContext();

  // 4. Return recommendation
  return {
    skill: matches[intent.primaryKeyword],
    directMCP: contextAvailable > 100000, // Use direct if plenty of context
    reason: 'Best match for task intent'
  };
}
```

## Context Budget Management

### Token Budget: 200,000 tokens total

**Allocation**:
- System prompt: ~5,000 tokens
- Conversation history: ~20,000 tokens
- Tool results: **Maximum 100,000 tokens**
- Response generation: ~10,000 tokens
- Reserve: 65,000 tokens

### Progressive Disclosure Levels

#### Level 1: Summary Only (100-500 tokens)
```typescript
{
  summary: {
    itemCount: 47,
    preview: [item1, item2, item3],
    hasMore: true
  }
}
```

**Use when**: Initial exploration, high-level overview needed

#### Level 2: First Page (1,000-5,000 tokens)
```typescript
{
  data: [/* 10-20 items */],
  summary: { itemCount: 47, hasMore: true }
}
```

**Use when**: Need to analyze a subset, not all data

#### Level 3: Full Data (5,000-50,000 tokens)
```typescript
{
  data: [/* all items */],
  summary: { itemCount: 47, hasMore: false }
}
```

**Use when**: Explicit request for complete data, analysis requires all info

### Context Efficiency Checklist

Before returning results:
- [ ] Is itemCount < 10? → Return all
- [ ] Is itemCount 10-100? → Return first page + summary
- [ ] Is itemCount > 100? → Return summary only
- [ ] Contains sensitive data? → Filter first
- [ ] Results > 10k tokens? → Compress/summarize
- [ ] Repeated query? → Use cached state

## Skill Chaining Patterns

### Pattern 1: Health Check → Debug → Fix

```typescript
// 1. Quick health check (Level 1: Summary)
const docker = await loadTool('mcp-docker', 'list-containers');
const containers = await docker.execute({ all: true });

if (containers.summary.itemCount > 20) {
  // 2. Filter to problems only (Level 2: Filtered page)
  const logs = await loadTool('mcp-docker', 'container-logs');

  for (const container of containers.summary.preview) {
    if (container.state !== 'running') {
      // 3. Deep dive on specific issue (Level 3: Full data)
      const detailed = await logs.execute({
        containerId: container.id,
        tail: 200
      });

      // 4. Auto-fix if possible
      if (detailed.data.errorCount > 0) {
        const manage = await loadTool('mcp-docker', 'manage-container');
        await manage.execute({
          containerId: container.id,
          action: 'restart'
        });
      }
    }
  }
}
```

### Pattern 2: Monitor → Alert → Escalate

```typescript
// 1. Continuous monitoring (cached state)
const azure = await loadTool('azure-vm-monitor', 'vm-metrics');
const metrics = await azure.execute({ cached: true });

// 2. Alert on threshold
if (metrics.data.cpuPercent > 80) {
  // 3. Escalate to Bitrix24
  const calendar = await loadTool('bitrix24-calendar', 'create-event');
  await calendar.execute({
    title: 'URGENT: Azure VM high CPU',
    attendees: ['oncall@insa.com'],
    priority: 'high'
  });

  // 4. Auto-remediate
  const devops = await loadTool('mcp-devops', 'scale-service');
  await devops.execute({
    service: 'backend',
    replicas: 5
  });
}
```

### Pattern 3: Scan → Report → Remediate

```typescript
// 1. Security scan (summary first)
const security = await loadTool('mcp-security', 'vulnerability-scan');
const scan = await security.execute({ target: 'production' });

// 2. Generate report (context-efficient)
const report = {
  critical: scan.summary.preview.filter(v => v.severity === 'critical'),
  high: scan.data.filter(v => v.severity === 'high').length,
  totalIssues: scan.summary.itemCount
};

// 3. Auto-remediate critical issues
if (report.critical.length > 0) {
  const devops = await loadTool('mcp-devops', 'patch-service');

  for (const vuln of report.critical) {
    await devops.execute({
      service: vuln.affectedService,
      patch: vuln.recommendedFix
    });
  }
}
```

## State Persistence

### Caching Results

```typescript
import { cacheResult, getCachedResult } from '@claude/state';

// Cache large result
const result = await expensiveOperation();
await cacheResult('docker-containers-2025-11-22', result, {
  ttl: 60 * 5 // 5 minutes
});

// Retrieve cached
const cached = await getCachedResult('docker-containers-2025-11-22');
if (cached) {
  return cached; // Save context and time
}
```

### Session State

```typescript
// Save session state for continuity
await saveSessionState({
  currentTask: 'docker-health-check',
  results: {
    containers: containerList.summary,
    errors: errorContainers
  },
  nextStep: 'check-logs-for-errors'
});

// Resume in next session
const session = await loadSessionState();
console.log('Resuming:', session.nextStep);
```

## Best Practices

### DO ✅

1. **Use skills for repeated operations**
   ```typescript
   // Good: Reusable, context-efficient
   const docker = await loadTool('mcp-docker', 'list-containers');
   ```

2. **Start with summaries**
   ```typescript
   // Good: Check summary first
   if (result.summary.itemCount > 100) {
     // Too many, filter first
   } else {
     // Use full data
   }
   ```

3. **Chain skills for workflows**
   ```typescript
   // Good: Logical flow
   const health = await checkHealth();
   if (!health.ok) await diagnose();
   if (canAutoFix) await fix();
   ```

4. **Cache expensive operations**
   ```typescript
   // Good: Cache and reuse
   const cached = await getCached('key');
   if (!cached) {
     const fresh = await expensive();
     await cache('key', fresh, { ttl: 300 });
   }
   ```

### DON'T ❌

1. **Don't load all data by default**
   ```typescript
   // Bad: Loads everything
   const all = await getAllContainers({ limit: 1000 });

   // Good: Start small
   const some = await getAllContainers({ limit: 10 });
   ```

2. **Don't create skills for one-off tasks**
   ```typescript
   // Bad: Creating skill for single use
   await createSkill('one-time-migration');

   // Good: Use direct MCP or bash
   await mcpClient.call('direct-operation');
   ```

3. **Don't ignore context limits**
   ```typescript
   // Bad: No limit checking
   const logs = await getLogs({ tail: 10000 });

   // Good: Respect limits
   const logs = await getLogs({ tail: 100 });
   ```

4. **Don't skip error handling**
   ```typescript
   // Bad: No error handling
   const result = await operation();

   // Good: Handle errors
   try {
     const result = await operation();
     if (!result.success) {
       handleError(result.error);
     }
   } catch (error) {
     logError(error);
   }
   ```

## Monitoring & Debugging

### Skill Performance Metrics

Track these metrics for each skill:
- **Average execution time**
- **Context tokens used**
- **Success rate**
- **Cache hit rate**

```typescript
// Enable metrics
const metrics = await getSkillMetrics('mcp-docker');
console.log({
  avgExecutionTime: metrics.avgTime,
  contextEfficiency: metrics.tokenReduction,
  successRate: metrics.successRate,
  cacheHitRate: metrics.cacheHits / metrics.totalCalls
});
```

### Debug Mode

```typescript
// Enable debug logging
process.env.CLAUDE_SKILL_DEBUG = 'true';

// Logs will show:
// - Skill selection decisions
// - Context budget usage
// - Result transformation details
// - Cache hits/misses
```

## Migration Guide

### Converting Existing MCP to Skill

1. **Analyze current usage**
   ```bash
   # Check MCP call frequency
   grep -r "mcpClient.call('docker'" ~/. claude/logs/ | wc -l
   ```

2. **Create skill structure**
   ```bash
   mkdir -p ~/.claude/skills/mcp-[name]/{tools,docs}
   ```

3. **Implement top 3 operations first**
   - Most frequently used
   - Largest context consumers
   - Most complex workflows

4. **Test context efficiency**
   - Measure before: token count of raw MCP result
   - Measure after: token count of skill result
   - Target: >80% reduction

5. **Update configuration**
   ```json
   // .claude/settings.local.json
   {
     "skills": {
       "mcp-docker": {
         "enabled": true,
         "autoLoad": true,
         "priority": 1
       }
     }
   }
   ```

## Troubleshooting

### Skill Not Loading
```bash
# Check skill structure
ls -la ~/.claude/skills/mcp-[name]/

# Verify index.ts exists
cat ~/.claude/skills/mcp-[name]/index.ts

# Check TypeScript compilation
cd ~/.claude/skills/mcp-[name] && tsc --noEmit
```

### High Context Usage
```typescript
// Add more aggressive summarization
function transformForContext(data: any[]): any {
  if (data.length > 10) {
    return {
      total: data.length,
      preview: data.slice(0, 3), // Reduce from 5 to 3
      hasMore: true
    };
  }
  return data;
}
```

### Slow Performance
```typescript
// Enable caching
const cached = await getCachedResult(cacheKey);
if (cached && !forceRefresh) {
  return cached;
}

// Reduce timeout for faster failure
const result = await operation({ timeout: 5000 });
```

---

**Version**: 1.0.0
**Last Updated**: 2025-11-22
**Maintainer**: INSA Automation Corp
**Support**: Create issue in InsaAutomationCorp/ai-agents
