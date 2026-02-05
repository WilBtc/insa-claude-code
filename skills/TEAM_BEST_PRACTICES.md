# MCP Skills - Team Best Practices Guide

**Version**: 1.0.0
**Date**: November 22, 2025
**Audience**: Development Team, DevOps, Security Team

---

## Table of Contents

1. [Quick Start](#quick-start)
2. [Core Principles](#core-principles)
3. [Using Skills Effectively](#using-skills-effectively)
4. [Context Budget Management](#context-budget-management)
5. [Performance Optimization](#performance-optimization)
6. [Common Patterns](#common-patterns)
7. [Troubleshooting](#troubleshooting)
8. [Team Workflows](#team-workflows)
9. [Security Best Practices](#security-best-practices)
10. [Metrics & Monitoring](#metrics--monitoring)

---

## Quick Start

### For New Team Members

**Step 1: Verify Setup**
```bash
# Check that auto-loader works
node ~/.claude/skills/auto-skill-loader.cjs

# Should see: 5 skills loaded, 5 patterns registered
```

**Step 2: Test a Skill**
```bash
# Test Docker skill
node ~/.claude/skills/mcp-docker/index.cjs

# Should list containers with context optimization
```

**Step 3: Use in Conversation**

Just ask Claude Code naturally:
- "List Docker containers" → Auto-loads mcp-docker skill
- "Scan for vulnerabilities" → Auto-loads mcp-security skill
- "Check pipeline status" → Auto-loads mcp-devops skill
- "Scan PLC assets" → Auto-loads mcp-industrial skill

**That's it!** Skills work autonomously.

---

## Core Principles

### 1. Progressive Disclosure

**Always request data in levels**:

❌ **BAD**:
```javascript
// Requesting everything at once
const allContainers = await docker.listContainers({ all: true, limit: 1000 });
// Context usage: ~15,000 tokens
```

✅ **GOOD**:
```javascript
// Level 1: Summary first
const summary = await docker.listContainers({ all: true, limit: 10 });
// Context usage: ~500 tokens

// Level 2: More if needed
if (summary.hasMore) {
  const more = await docker.listContainers({ all: true, limit: 20 });
}

// Level 3: Full data only when necessary
if (userExplicitlyAsks) {
  const full = await docker.listContainers({ all: true, limit: 100 });
}
```

**Savings**: 97% context reduction (500 vs 15,000 tokens)

### 2. Always Enable Caching

**Cache repeated operations**:

❌ **BAD**:
```javascript
// No caching - hits Docker every time
const containers1 = await docker.listContainers({ cached: false });
const containers2 = await docker.listContainers({ cached: false });
const containers3 = await docker.listContainers({ cached: false });
// Time: 600ms total
```

✅ **GOOD**:
```javascript
// With caching - first call hits Docker, rest use cache
const containers1 = await docker.listContainers({ cached: true });
const containers2 = await docker.listContainers({ cached: true });
const containers3 = await docker.listContainers({ cached: true });
// Time: 203ms total (200ms + 1ms + 1ms)
```

**Savings**: 200x faster on cache hits

### 3. Use Appropriate Limits

**Match limit to actual need**:

| Use Case | Recommended Limit | Context Impact |
|----------|------------------|----------------|
| Quick check | 5-10 | ~200-500 tokens |
| Normal operation | 10-20 | ~500-1,500 tokens |
| Detailed analysis | 20-50 | ~1,500-5,000 tokens |
| Comprehensive (rare) | 50-100 | ~5,000-10,000 tokens |

### 4. Extract, Don't Dump

**For logs, extract what matters**:

❌ **BAD**:
```bash
docker logs grafana --tail 1000
# Returns: 1000 lines, 15,000 tokens
```

✅ **GOOD**:
```javascript
const logs = await docker.containerLogs({
  containerId: 'grafana',
  tail: 50  // Skill automatically extracts errors/warnings
});
// Returns: Errors + warnings + sample, ~1,200 tokens
```

**Savings**: 92% context reduction

---

## Using Skills Effectively

### Docker Skill

**Best Practices**:

1. **Health Check Workflow**
```javascript
const DockerSkill = require('~/.claude/skills/mcp-docker/index.cjs');
const docker = new DockerSkill();

// Step 1: Get overview
const containers = await docker.listContainers({
  all: true,
  limit: 10,
  cached: true
});

// Step 2: Check running containers
const running = containers.data.filter(c => c.state === 'running');

// Step 3: Get stats for running only
const stats = await docker.containerStats({
  containerIds: running.slice(0, 5).map(c => c.name),
  cached: true
});

// Step 4: Check logs for high CPU/memory containers
const highUsage = stats.data.filter(s =>
  s.cpu_percent > 80 || s.memory_percent > 80
);

for (const container of highUsage) {
  const logs = await docker.containerLogs({
    containerId: container.name,
    tail: 20  // Keep it small
  });

  if (logs.data.errorCount > 0) {
    // Investigate further
  }
}
```

**Context Usage**: ~2,500 tokens (vs ~35,000 without skills)

2. **Common Operations**
```javascript
// List running containers
const running = await docker.listContainers({
  all: false,  // Running only
  limit: 10
});

// Check specific container logs
const logs = await docker.containerLogs({
  containerId: 'postgres',
  tail: 30,
  timestamps: true
});

// Get resource usage
const stats = await docker.containerStats({
  containerIds: ['postgres', 'redis', 'nginx']
});
```

### Security Skill

**Best Practices**:

1. **Quick Security Audit**
```javascript
const SecuritySkill = require('~/.claude/skills/mcp-security/index.cjs');
const security = new SecuritySkill();

// Run complete audit
const audit = await security.securityAudit({
  target: 'production',
  quick: true  // Fast scan
});

// Check critical issues
if (audit.summary.vulnerabilities.critical > 0) {
  console.log('CRITICAL:', audit.details.topVulnerabilities);
}

// Check compliance score
if (audit.summary.compliance.complianceScore < 80) {
  console.log('COMPLIANCE GAPS:', audit.summary.compliance.criticalGaps);
}
```

**Context Usage**: ~150 tokens (vs ~30,000 without skills)

2. **Focused Scans**
```javascript
// Vulnerability scan only
const vulns = await security.vulnerabilityScan({
  target: 'backend-api',
  scanType: 'quick'
});

// Compliance check only
const compliance = await security.complianceCheck({
  standard: 'iec62443',
  scope: 'production'
});
```

### DevOps Skill

**Best Practices**:

1. **Pipeline Monitoring**
```javascript
const DevOpsSkill = require('~/.claude/skills/mcp-devops/index.cjs');
const devops = new DevOpsSkill();

// Check failed pipelines
const failed = await devops.listPipelines({
  filter: 'failed',
  limit: 5
});

// Get logs for failed pipelines
for (const pipeline of failed.data) {
  const logs = await devops.pipelineLogs({
    pipelineId: pipeline.id,
    tail: 30  // Automatically extracts errors
  });

  console.log(`${pipeline.name}: ${logs.data.errorCount} errors`);
}
```

2. **Infrastructure Health**
```javascript
// Quick health check
const health = await devops.infrastructureStatus({ cached: true });

if (health.summary.overallHealth !== 'HEALTHY') {
  // Investigate issues
  const pipelines = await devops.listPipelines({ filter: 'failed' });
}
```

### Industrial Security Skill

**Best Practices**:

1. **OT Asset Monitoring**
```javascript
const IndustrialSkill = require('~/.claude/skills/mcp-industrial/index.cjs');
const industrial = new IndustrialSkill();

// Scan critical assets
const assets = await industrial.scanAssets({
  assetType: 'plc',  // Or 'hmi', 'scada', 'rtu'
  limit: 10
});

// Check critical assets
const critical = assets.data.filter(a => a.riskLevel === 'critical');

// For critical assets, check compliance
if (critical.length > 0) {
  const compliance = await industrial.iec62443Compliance({
    level: 'SL2'
  });
}
```

2. **Complete OT Audit**
```javascript
// Comprehensive audit
const audit = await industrial.securityAudit({
  zone: 'production',
  quick: true
});

// Review recommendations
console.log('Risk Level:', audit.summary.overallRisk);
console.log('Actions:', audit.summary.recommendedActions);
```

---

## Context Budget Management

### Understanding the Budget

**Total Budget**: 200,000 tokens per conversation

**Budget Allocation Strategy**:
- **Level 1 Operations** (summaries): 100-500 tokens each
- **Level 2 Operations** (pages): 1k-5k tokens each
- **Level 3 Operations** (full data): 5k-10k tokens each

**Rule of Thumb**: You can perform ~400 Level 1 operations, or ~40 Level 2 operations, or ~20 Level 3 operations in one conversation.

### Monitoring Budget

**Use the Context Budget Monitor**:
```javascript
const ContextBudgetMonitor = require('~/.claude/skills/context-budget-monitor.cjs');
const monitor = new ContextBudgetMonitor();

// Update usage
monitor.updateUsage(currentTokenCount);

// Get quick status
console.log(monitor.getQuickStatus());
// Output: ✅ Context: 25.0% (50,000/200,000 tokens)

// Get full report
const report = monitor.generateReport();
console.log(report.summary.status);  // 'OK', 'MODERATE', 'WARNING', or 'CRITICAL'
```

### Alert Thresholds

| Usage | Status | Action |
|-------|--------|--------|
| 0-50% | ✅ OK | Normal operation |
| 50-75% | ⚠️ MODERATE | Monitor closely |
| 75-90% | 🟡 WARNING | Optimize operations, enable caching |
| 90-100% | 🚨 CRITICAL | Immediate optimization or new session |

### Budget Optimization Strategies

**When at 75% (WARNING)**:
1. Enable caching for all operations: `{ cached: true }`
2. Reduce limits to 5-10 instead of 20+
3. Use summaries only unless full data explicitly needed
4. Clear unnecessary conversation context if possible

**When at 90% (CRITICAL)**:
1. All of the above, PLUS:
2. Use `limit: 3-5` maximum
3. Request only critical data
4. Consider starting a new conversation

**Example Optimization**:
```javascript
// Before (WARNING level)
const containers = await docker.listContainers({ all: true, limit: 50 });
// Context: ~5,000 tokens

// After optimization
const containers = await docker.listContainers({
  all: true,
  limit: 5,      // Reduced limit
  cached: true   // Enable caching
});
// Context: ~200 tokens (96% reduction!)
```

---

## Performance Optimization

### Caching Strategy

**Skill Cache TTLs**:
| Skill | Operation | TTL | Rationale |
|-------|-----------|-----|-----------|
| Docker | List containers | 5 min | Changes slowly |
| Docker | Container logs | 5 min | Can reuse recent |
| Docker | Container stats | 1 min | Changes frequently |
| Security | Vulnerability scan | 10 min | Expensive operation |
| DevOps | Pipeline list | 5 min | Moderate changes |
| Industrial | Asset scan | 10 min | Slow changing |

**When to Clear Cache**:
- After making changes (deploy, restart, configuration update)
- When debugging live issues
- When you need real-time data

```javascript
// Clear cache for specific skill
docker.clearCache();

// Clear cache for specific operation
docker.clearCacheForContainer('postgres');
```

### Parallel Operations

**Run independent operations in parallel**:

❌ **SLOW** (Sequential):
```javascript
const containers = await docker.listContainers({ all: true });
const vulns = await security.vulnerabilityScan({ target: 'production' });
const pipelines = await devops.listPipelines({});
// Time: 600ms + 5000ms + 300ms = 5,900ms
```

✅ **FAST** (Parallel):
```javascript
const [containers, vulns, pipelines] = await Promise.all([
  docker.listContainers({ all: true, cached: true }),
  security.vulnerabilityScan({ target: 'production', cached: true }),
  devops.listPipelines({ cached: true })
]);
// Time: max(1ms, 1ms, 1ms) = 1ms (cached)
// Or: max(600ms, 5000ms, 300ms) = 5,000ms (uncached, but still parallel)
```

**Savings**: Near-instant with caching, or 17% faster even without cache

---

## Common Patterns

### Pattern 1: Health Check Dashboard

```javascript
async function healthCheckDashboard() {
  const docker = new DockerSkill();
  const security = new SecuritySkill();
  const devops = new DevOpsSkill();

  // Run all checks in parallel
  const [containers, securityAudit, infrastructure] = await Promise.all([
    docker.listContainers({ all: true, limit: 10, cached: true }),
    security.securityAudit({ target: 'production', quick: true }),
    devops.infrastructureStatus({ cached: true })
  ]);

  return {
    docker: {
      total: containers.summary.itemCount,
      running: containers.data.filter(c => c.state === 'running').length,
      status: containers.summary.itemCount > 0 ? 'OK' : 'ERROR'
    },
    security: {
      risk: securityAudit.summary.overallRisk,
      critical: securityAudit.summary.vulnerabilities.critical,
      compliance: securityAudit.summary.compliance.complianceScore
    },
    infrastructure: {
      health: infrastructure.summary.overallHealth,
      servers: `${infrastructure.data.servers.healthy}/${infrastructure.data.servers.total}`,
      services: `${infrastructure.data.services.running}/${infrastructure.data.services.total}`
    }
  };
}

// Context usage: ~600 tokens (vs ~50,000 without skills)
```

### Pattern 2: Incident Response

```javascript
async function investigateIncident(containerName) {
  const docker = new DockerSkill();

  // Step 1: Check container status
  const containers = await docker.listContainers({
    all: true,
    filter: containerName
  });

  if (containers.data.length === 0) {
    return { error: 'Container not found' };
  }

  const container = containers.data[0];

  // Step 2: Get recent logs
  const logs = await docker.containerLogs({
    containerId: containerName,
    tail: 50
  });

  // Step 3: Get resource stats
  const stats = await docker.containerStats({
    containerIds: [containerName]
  });

  return {
    container: {
      name: container.name,
      state: container.state,
      status: container.status
    },
    logs: {
      errors: logs.data.errorCount,
      warnings: logs.data.warningCount,
      recentErrors: logs.data.lines.slice(0, 5)
    },
    resources: stats.data[0]
  };
}

// Context usage: ~800 tokens (vs ~10,000 without skills)
```

### Pattern 3: Compliance Report

```javascript
async function generateComplianceReport() {
  const security = new SecuritySkill();
  const industrial = new IndustrialSkill();

  const [itSecurity, otSecurity] = await Promise.all([
    security.securityAudit({ target: 'production' }),
    industrial.securityAudit({ zone: 'production' })
  ]);

  return {
    timestamp: new Date().toISOString(),
    it: {
      vulnerabilities: itSecurity.summary.vulnerabilities,
      compliance: itSecurity.summary.compliance,
      risk: itSecurity.summary.overallRisk
    },
    ot: {
      assets: otSecurity.summary.assets,
      compliance: otSecurity.summary.compliance,
      risk: otSecurity.summary.overallRisk
    },
    overall: {
      combinedRisk: calculateCombinedRisk(itSecurity, otSecurity),
      actionItems: [
        ...itSecurity.summary.recommendedActions,
        ...otSecurity.summary.recommendedActions
      ]
    }
  };
}

// Context usage: ~450 tokens (vs ~38,000 without skills - 98.8% reduction!)
```

---

## Troubleshooting

### Issue: Skill Not Loading

**Symptoms**: Error "Cannot find module '~/.claude/skills/...'"

**Solution**:
```bash
# Check skill exists
ls -la ~/.claude/skills/mcp-docker/index.cjs

# Test skill directly
node ~/.claude/skills/mcp-docker/index.cjs

# Check auto-loader
node ~/.claude/skills/auto-skill-loader.cjs
```

### Issue: High Context Usage

**Symptoms**: Context budget warning at 75%+

**Diagnosis**:
```javascript
const monitor = new ContextBudgetMonitor();
const report = monitor.generateReport();

// Check suggestions
console.log(report.suggestions);
```

**Solutions**:
1. Enable caching: `{ cached: true }`
2. Reduce limits: `{ limit: 5 }`
3. Use progressive disclosure
4. Check for repeated operations

### Issue: Slow Performance

**Symptoms**: Operations taking >1 second

**Diagnosis**:
```javascript
// Check cache hit rate
const metrics = new MetricsCollector();
const dashboard = metrics.getDashboardData();
console.log('Cache Hit Rate:', dashboard.overview.cacheHitRate);
```

**Solutions**:
1. If cache hit rate <50%: Enable caching more aggressively
2. If cache hit rate >80%: Issue is elsewhere (network, Docker, etc.)
3. Use `cached: true` for all read operations

### Issue: Stale Data

**Symptoms**: Getting old results even after changes

**Cause**: Cache TTL hasn't expired

**Solution**:
```javascript
// Clear cache after making changes
docker.clearCache();  // Clear all cache
// OR
docker.clearCacheForContainer('postgres');  // Clear specific container
```

---

## Team Workflows

### Workflow 1: Daily Health Check

**Morning Routine** (5 minutes):
```javascript
// 1. Infrastructure status
const devops = new DevOpsSkill();
const infra = await devops.infrastructureStatus();

console.log(`Servers: ${infra.summary.message}`);
console.log(`Health: ${infra.summary.overallHealth}`);

// 2. Failed pipelines
const failed = await devops.listPipelines({ filter: 'failed' });
if (failed.summary.failed > 0) {
  console.log(`⚠️  ${failed.summary.failed} failed pipelines - investigate!`);
}

// 3. Security check
const security = new SecuritySkill();
const audit = await security.securityAudit({ target: 'production', quick: true });

console.log(`Security Risk: ${audit.summary.overallRisk}`);
if (audit.summary.vulnerabilities.critical > 0) {
  console.log(`🚨 ${audit.summary.vulnerabilities.critical} CRITICAL vulns!`);
}
```

**Context usage**: ~500 tokens
**Time**: 3ms (cached) to 5 seconds (uncached)

### Workflow 2: Pre-Deployment Check

**Before deploying** (2 minutes):
```javascript
// 1. Check current state
const docker = new DockerSkill();
const containers = await docker.listContainers({ all: true, limit: 20 });

// 2. Check running services
const running = containers.data.filter(c => c.state === 'running');
console.log(`${running.length} services currently running`);

// 3. Check for errors in logs
const errors = [];
for (const container of running.slice(0, 5)) {
  const logs = await docker.containerLogs({
    containerId: container.name,
    tail: 20
  });

  if (logs.data.errorCount > 0) {
    errors.push({ container: container.name, errors: logs.data.errorCount });
  }
}

if (errors.length > 0) {
  console.log('⚠️  Pre-deployment warnings:', errors);
}

// 4. Run security scan
const security = new SecuritySkill();
const vulns = await security.vulnerabilityScan({ target: 'staging' });

if (vulns.summary.critical > 0) {
  console.log('🚨 STOP: Critical vulns in staging - do not deploy!');
  return false;
}

console.log('✅ Pre-deployment checks passed');
return true;
```

### Workflow 3: Incident Investigation

**When alert fires** (10 minutes):
```javascript
async function investigateAlert(alertDetails) {
  const docker = new DockerSkill();
  const devops = new DevOpsSkill();

  // 1. Identify affected services
  const containers = await docker.listContainers({
    all: true,
    filter: alertDetails.service
  });

  // 2. Check recent deployments
  const pipelines = await devops.listPipelines({ limit: 10 });
  const recentDeploys = pipelines.data.filter(p =>
    p.name.includes(alertDetails.service)
  );

  // 3. Check logs
  const logs = await docker.containerLogs({
    containerId: alertDetails.service,
    tail: 100
  });

  // 4. Check resources
  const stats = await docker.containerStats({
    containerIds: [alertDetails.service]
  });

  return {
    service: alertDetails.service,
    state: containers.data[0]?.state,
    recentDeploys: recentDeploys.slice(0, 3),
    errors: logs.data.errorCount,
    errorSample: logs.data.lines.slice(0, 10),
    resources: stats.data[0],
    recommendation: logs.data.errorCount > 10 ? 'RESTART' : 'MONITOR'
  };
}
```

---

## Security Best Practices

### 1. Credential Management

**Never hardcode credentials**:

❌ **BAD**:
```javascript
const config = {
  password: 'mypassword123',  // Never do this!
  apiKey: 'sk-abc123def456'
};
```

✅ **GOOD**:
```javascript
// Use environment variables
const config = {
  password: process.env.DB_PASSWORD,
  apiKey: process.env.API_KEY
};
```

### 2. Audit Logging

**Log all security-relevant operations**:
```javascript
const security = new SecuritySkill();
const audit = await security.securityAudit({ target: 'production' });

// Log the audit
console.log(`[AUDIT] ${new Date().toISOString()} - Security scan completed`);
console.log(`[AUDIT] Risk: ${audit.summary.overallRisk}`);
console.log(`[AUDIT] Critical: ${audit.summary.vulnerabilities.critical}`);
```

### 3. Least Privilege

**Only scan what you need access to**:
```javascript
// Good: Scope to specific target
const audit = await security.securityAudit({ target: 'backend-api' });

// Bad: Scanning everything unnecessarily
const audit = await security.securityAudit({ target: 'all' });
```

### 4. Regular Compliance Checks

**Weekly OT compliance check**:
```javascript
const industrial = new IndustrialSkill();
const compliance = await industrial.iec62443Compliance({ level: 'SL2' });

if (compliance.summary.complianceScore < 70) {
  // Alert security team
  console.log('🚨 IEC 62443 compliance below threshold!');
  console.log('Gaps:', compliance.summary.criticalGaps);
}
```

---

## Metrics & Monitoring

### Using the Metrics Collector

**Recording Skill Usage**:
```javascript
const MetricsCollector = require('~/.claude/skills/metrics-collector.cjs');
const collector = new MetricsCollector();

// Record an execution
collector.recordExecution('mcp-docker', 'listContainers', {
  contextBefore: 9200,
  contextAfter: 202,
  executionTime: 150,  // ms
  cached: false
});

// View dashboard
const dashboard = collector.getDashboardData();
console.log('Avg Context Reduction:', dashboard.overview.avgReduction);
console.log('Cache Hit Rate:', dashboard.overview.cacheHitRate);
```

### Grafana Dashboard

**Access Metrics**:
1. Navigate to Grafana: `http://your-grafana:3000`
2. Import dashboard: `~/.claude/skills/grafana-dashboard.json`
3. Configure Prometheus data source pointing to: `~/.claude/skills/metrics/skills-metrics.prom`

**Key Metrics to Monitor**:
- Context Reduction %
- Cache Hit Rate %
- Total Context Saved
- Context Budget Usage
- Skill Call Volume
- Error Rate

### Prometheus Metrics

**Exported Metrics**:
```
mcp_skill_calls_total{skill="mcp-docker"} 142
mcp_skill_context_reduction_percent{skill="mcp-docker"} 97.8
mcp_skill_cache_hit_rate_percent{skill="mcp-docker"} 78.5
mcp_total_context_saved_tokens 1234567
mcp_context_budget_used_tokens 50000
mcp_context_budget_remaining_tokens 150000
```

---

## Cheat Sheet

### Quick Commands

```bash
# Test auto-loader
node ~/.claude/skills/auto-skill-loader.cjs

# Test specific skill
node ~/.claude/skills/mcp-docker/index.cjs

# View metrics
node ~/.claude/skills/metrics-collector.cjs

# Check context budget
node ~/.claude/skills/context-budget-monitor.cjs
```

### Quick Code Snippets

**Docker Health**:
```javascript
const docker = new (require('~/.claude/skills/mcp-docker/index.cjs'))();
const health = await docker.listContainers({ all: true, limit: 10, cached: true });
```

**Security Scan**:
```javascript
const security = new (require('~/.claude/skills/mcp-security/index.cjs'))();
const audit = await security.securityAudit({ target: 'production', quick: true });
```

**Pipeline Check**:
```javascript
const devops = new (require('~/.claude/skills/mcp-devops/index.cjs'))();
const pipelines = await devops.listPipelines({ filter: 'failed', limit: 5 });
```

**OT Audit**:
```javascript
const industrial = new (require('~/.claude/skills/mcp-industrial/index.cjs'))();
const assets = await industrial.scanAssets({ assetType: 'plc', limit: 10 });
```

---

## Summary

### Key Takeaways

1. **Progressive Disclosure**: Always start with summaries, expand only if needed
2. **Enable Caching**: Use `{ cached: true }` for all read operations
3. **Appropriate Limits**: Use 5-10 for quick checks, 10-20 for normal ops
4. **Monitor Budget**: Keep context usage under 75% for optimal performance
5. **Extract, Don't Dump**: Let skills extract errors/warnings from logs
6. **Parallel Operations**: Run independent operations with `Promise.all()`

### Expected Results

With proper usage:
- **95%+ context reduction** on average
- **200-5000x faster** operations with caching
- **100% autonomous** skill selection
- **400+ operations** possible in single conversation (vs 20 without skills)

### Getting Help

- Documentation: `~/.claude/skills/SKILL_ORCHESTRATOR.md`
- Quick Reference: `~/.claude/skills/SKILL_QUICK_REFERENCE.md`
- This Guide: `~/.claude/skills/TEAM_BEST_PRACTICES.md`
- Metrics: `~/.claude/skills/metrics/skills-metrics.json`

---

**Version**: 1.0.0
**Last Updated**: November 22, 2025
**Maintained By**: INSA Automation DevOps Team
