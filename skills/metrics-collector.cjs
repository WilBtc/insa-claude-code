#!/usr/bin/env node

/**
 * Metrics Collector for MCP Skills
 *
 * Collects performance metrics from skills and exports to Grafana/Prometheus
 */

const fs = require('fs');
const path = require('path');

class MetricsCollector {
  constructor(options = {}) {
    this.metricsPath = options.metricsPath || path.join(process.env.HOME, '.claude', 'skills', 'metrics');
    this.metricsFile = path.join(this.metricsPath, 'skills-metrics.json');
    this.prometheusFile = path.join(this.metricsPath, 'skills-metrics.prom');

    // Create metrics directory if it doesn't exist
    if (!fs.existsSync(this.metricsPath)) {
      fs.mkdirSync(this.metricsPath, { recursive: true });
    }

    // Initialize metrics storage
    this.metrics = this.loadMetrics();
  }

  /**
   * Load existing metrics from disk
   */
  loadMetrics() {
    try {
      if (fs.existsSync(this.metricsFile)) {
        return JSON.parse(fs.readFileSync(this.metricsFile, 'utf8'));
      }
    } catch (error) {
      console.warn('[MetricsCollector] Error loading metrics:', error.message);
    }

    return {
      skills: {},
      sessions: [],
      contextBudget: {
        total: 200000,
        used: 0,
        remaining: 200000,
        alerts: []
      },
      aggregates: {
        totalCalls: 0,
        totalContextSaved: 0,
        totalCacheHits: 0,
        averageReduction: 0
      }
    };
  }

  /**
   * Save metrics to disk
   */
  saveMetrics() {
    try {
      fs.writeFileSync(this.metricsFile, JSON.stringify(this.metrics, null, 2));
      this.exportPrometheus();
    } catch (error) {
      console.error('[MetricsCollector] Error saving metrics:', error.message);
    }
  }

  /**
   * Record skill execution
   */
  recordExecution(skillName, operation, data) {
    const timestamp = new Date().toISOString();

    // Initialize skill metrics if needed
    if (!this.metrics.skills[skillName]) {
      this.metrics.skills[skillName] = {
        name: skillName,
        calls: 0,
        operations: {},
        contextStats: {
          totalBefore: 0,
          totalAfter: 0,
          totalSaved: 0,
          avgReduction: 0
        },
        cacheStats: {
          hits: 0,
          misses: 0,
          hitRate: 0
        },
        performance: {
          avgExecutionTime: 0,
          totalExecutionTime: 0
        },
        errors: 0,
        lastUsed: timestamp
      };
    }

    const skill = this.metrics.skills[skillName];

    // Initialize operation metrics if needed
    if (!skill.operations[operation]) {
      skill.operations[operation] = {
        calls: 0,
        contextBefore: 0,
        contextAfter: 0,
        avgReduction: 0,
        cacheHits: 0,
        errors: 0
      };
    }

    const op = skill.operations[operation];

    // Record the execution
    skill.calls++;
    op.calls++;
    skill.lastUsed = timestamp;

    // Record context usage
    if (data.contextBefore && data.contextAfter) {
      const saved = data.contextBefore - data.contextAfter;
      const reduction = (saved / data.contextBefore) * 100;

      skill.contextStats.totalBefore += data.contextBefore;
      skill.contextStats.totalAfter += data.contextAfter;
      skill.contextStats.totalSaved += saved;
      skill.contextStats.avgReduction =
        (skill.contextStats.totalSaved / skill.contextStats.totalBefore) * 100;

      op.contextBefore = data.contextBefore;
      op.contextAfter = data.contextAfter;
      op.avgReduction = reduction;

      // Update aggregates
      this.metrics.aggregates.totalContextSaved += saved;
    }

    // Record cache hits
    if (data.cached) {
      skill.cacheStats.hits++;
      op.cacheHits++;
      this.metrics.aggregates.totalCacheHits++;
    } else {
      skill.cacheStats.misses++;
    }

    skill.cacheStats.hitRate =
      (skill.cacheStats.hits / (skill.cacheStats.hits + skill.cacheStats.misses)) * 100;

    // Record execution time
    if (data.executionTime) {
      skill.performance.totalExecutionTime += data.executionTime;
      skill.performance.avgExecutionTime =
        skill.performance.totalExecutionTime / skill.calls;
    }

    // Record errors
    if (data.error) {
      skill.errors++;
      op.errors++;
    }

    // Update aggregates
    this.metrics.aggregates.totalCalls++;
    this.metrics.aggregates.averageReduction =
      (this.metrics.aggregates.totalContextSaved /
       Object.values(this.metrics.skills).reduce((sum, s) => sum + s.contextStats.totalBefore, 0)) * 100;

    // Save to disk
    this.saveMetrics();

    return {
      recorded: true,
      timestamp,
      contextSaved: data.contextBefore - data.contextAfter
    };
  }

  /**
   * Update context budget
   */
  updateContextBudget(used) {
    this.metrics.contextBudget.used = used;
    this.metrics.contextBudget.remaining = this.metrics.contextBudget.total - used;

    // Check for alerts
    const percentUsed = (used / this.metrics.contextBudget.total) * 100;

    if (percentUsed > 90) {
      this.addAlert('critical', `Context budget at ${percentUsed.toFixed(1)}% - approaching limit!`);
    } else if (percentUsed > 75) {
      this.addAlert('warning', `Context budget at ${percentUsed.toFixed(1)}%`);
    }

    this.saveMetrics();
  }

  /**
   * Add alert
   */
  addAlert(level, message) {
    const alert = {
      level,
      message,
      timestamp: new Date().toISOString()
    };

    this.metrics.contextBudget.alerts.push(alert);

    // Keep only last 100 alerts
    if (this.metrics.contextBudget.alerts.length > 100) {
      this.metrics.contextBudget.alerts = this.metrics.contextBudget.alerts.slice(-100);
    }
  }

  /**
   * Get dashboard data
   */
  getDashboardData() {
    return {
      overview: {
        totalSkills: Object.keys(this.metrics.skills).length,
        totalCalls: this.metrics.aggregates.totalCalls,
        avgReduction: this.metrics.aggregates.averageReduction.toFixed(2),
        totalContextSaved: this.metrics.aggregates.totalContextSaved,
        cacheHitRate: this.metrics.aggregates.totalCacheHits > 0
          ? ((this.metrics.aggregates.totalCacheHits / this.metrics.aggregates.totalCalls) * 100).toFixed(2)
          : 0
      },
      skills: Object.values(this.metrics.skills).map(skill => ({
        name: skill.name,
        calls: skill.calls,
        contextReduction: skill.contextStats.avgReduction.toFixed(2),
        cacheHitRate: skill.cacheStats.hitRate.toFixed(2),
        avgExecutionTime: skill.performance.avgExecutionTime.toFixed(2),
        errors: skill.errors,
        lastUsed: skill.lastUsed
      })),
      contextBudget: {
        total: this.metrics.contextBudget.total,
        used: this.metrics.contextBudget.used,
        remaining: this.metrics.contextBudget.remaining,
        percentUsed: ((this.metrics.contextBudget.used / this.metrics.contextBudget.total) * 100).toFixed(2),
        alerts: this.metrics.contextBudget.alerts.slice(-10) // Last 10 alerts
      },
      topOperations: this.getTopOperations(5)
    };
  }

  /**
   * Get top operations by context savings
   */
  getTopOperations(limit = 5) {
    const operations = [];

    for (const [skillName, skill] of Object.entries(this.metrics.skills)) {
      for (const [opName, op] of Object.entries(skill.operations)) {
        operations.push({
          skill: skillName,
          operation: opName,
          calls: op.calls,
          contextSaved: op.contextBefore - op.contextAfter,
          reduction: op.avgReduction
        });
      }
    }

    return operations
      .sort((a, b) => b.contextSaved - a.contextSaved)
      .slice(0, limit);
  }

  /**
   * Export metrics in Prometheus format
   */
  exportPrometheus() {
    const lines = [];

    // Skill-level metrics
    for (const [skillName, skill] of Object.entries(this.metrics.skills)) {
      const labels = `skill="${skillName}"`;

      lines.push(`# HELP mcp_skill_calls_total Total calls to skill`);
      lines.push(`# TYPE mcp_skill_calls_total counter`);
      lines.push(`mcp_skill_calls_total{${labels}} ${skill.calls}`);

      lines.push(`# HELP mcp_skill_context_reduction_percent Average context reduction`);
      lines.push(`# TYPE mcp_skill_context_reduction_percent gauge`);
      lines.push(`mcp_skill_context_reduction_percent{${labels}} ${skill.contextStats.avgReduction.toFixed(2)}`);

      lines.push(`# HELP mcp_skill_cache_hit_rate_percent Cache hit rate`);
      lines.push(`# TYPE mcp_skill_cache_hit_rate_percent gauge`);
      lines.push(`mcp_skill_cache_hit_rate_percent{${labels}} ${skill.cacheStats.hitRate.toFixed(2)}`);

      lines.push(`# HELP mcp_skill_errors_total Total errors`);
      lines.push(`# TYPE mcp_skill_errors_total counter`);
      lines.push(`mcp_skill_errors_total{${labels}} ${skill.errors}`);

      lines.push(`# HELP mcp_skill_avg_execution_ms Average execution time in milliseconds`);
      lines.push(`# TYPE mcp_skill_avg_execution_ms gauge`);
      lines.push(`mcp_skill_avg_execution_ms{${labels}} ${skill.performance.avgExecutionTime.toFixed(2)}`);
    }

    // Aggregate metrics
    lines.push(`# HELP mcp_total_context_saved_tokens Total context tokens saved`);
    lines.push(`# TYPE mcp_total_context_saved_tokens counter`);
    lines.push(`mcp_total_context_saved_tokens ${this.metrics.aggregates.totalContextSaved}`);

    lines.push(`# HELP mcp_context_budget_used_tokens Context budget used`);
    lines.push(`# TYPE mcp_context_budget_used_tokens gauge`);
    lines.push(`mcp_context_budget_used_tokens ${this.metrics.contextBudget.used}`);

    lines.push(`# HELP mcp_context_budget_remaining_tokens Context budget remaining`);
    lines.push(`# TYPE mcp_context_budget_remaining_tokens gauge`);
    lines.push(`mcp_context_budget_remaining_tokens ${this.metrics.contextBudget.remaining}`);

    fs.writeFileSync(this.prometheusFile, lines.join('\n') + '\n');
  }

  /**
   * Reset metrics
   */
  reset() {
    this.metrics = {
      skills: {},
      sessions: [],
      contextBudget: {
        total: 200000,
        used: 0,
        remaining: 200000,
        alerts: []
      },
      aggregates: {
        totalCalls: 0,
        totalContextSaved: 0,
        totalCacheHits: 0,
        averageReduction: 0
      }
    };

    this.saveMetrics();
  }
}

module.exports = MetricsCollector;

// CLI usage
if (require.main === module) {
  const collector = new MetricsCollector();

  console.log('=== MCP Skills Metrics Dashboard ===\n');

  const dashboard = collector.getDashboardData();

  console.log('Overview:');
  console.log(`  Total Skills: ${dashboard.overview.totalSkills}`);
  console.log(`  Total Calls: ${dashboard.overview.totalCalls}`);
  console.log(`  Avg Context Reduction: ${dashboard.overview.avgReduction}%`);
  console.log(`  Total Context Saved: ${dashboard.overview.totalContextSaved} tokens`);
  console.log(`  Cache Hit Rate: ${dashboard.overview.cacheHitRate}%`);

  console.log('\nContext Budget:');
  console.log(`  Total: ${dashboard.contextBudget.total} tokens`);
  console.log(`  Used: ${dashboard.contextBudget.used} tokens`);
  console.log(`  Remaining: ${dashboard.contextBudget.remaining} tokens`);
  console.log(`  Usage: ${dashboard.contextBudget.percentUsed}%`);

  if (dashboard.skills.length > 0) {
    console.log('\nSkill Performance:');
    for (const skill of dashboard.skills) {
      console.log(`\n  ${skill.name}:`);
      console.log(`    Calls: ${skill.calls}`);
      console.log(`    Context Reduction: ${skill.contextReduction}%`);
      console.log(`    Cache Hit Rate: ${skill.cacheHitRate}%`);
      console.log(`    Avg Execution: ${skill.avgExecutionTime}ms`);
      console.log(`    Errors: ${skill.errors}`);
    }
  }

  if (dashboard.topOperations.length > 0) {
    console.log('\nTop Operations by Context Savings:');
    for (const op of dashboard.topOperations) {
      console.log(`  ${op.skill}.${op.operation}: ${op.contextSaved} tokens saved (${op.reduction.toFixed(1)}%)`);
    }
  }

  if (dashboard.contextBudget.alerts.length > 0) {
    console.log('\nRecent Alerts:');
    for (const alert of dashboard.contextBudget.alerts) {
      console.log(`  [${alert.level.toUpperCase()}] ${alert.message}`);
    }
  }

  console.log('\n=== Metrics Files ===');
  console.log(`JSON: ${collector.metricsFile}`);
  console.log(`Prometheus: ${collector.prometheusFile}`);
}
