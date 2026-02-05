#!/usr/bin/env node

/**
 * Context Budget Monitor
 *
 * Monitors Claude Code context budget and provides alerts and recommendations
 */

const MetricsCollector = require('./metrics-collector.cjs');

class ContextBudgetMonitor {
  constructor(options = {}) {
    this.totalBudget = options.totalBudget || 200000;
    this.metrics = new MetricsCollector();

    // Alert thresholds
    this.thresholds = {
      warning: options.warningThreshold || 0.75,  // 75%
      critical: options.criticalThreshold || 0.90  // 90%
    };

    // Current session tracking
    this.currentSession = {
      startTime: new Date(),
      tokensUsed: 0,
      operations: []
    };
  }

  /**
   * Update current context usage
   */
  updateUsage(tokensUsed) {
    this.currentSession.tokensUsed = tokensUsed;
    const percentUsed = tokensUsed / this.totalBudget;

    // Update metrics
    this.metrics.updateContextBudget(tokensUsed);

    // Check thresholds
    const alerts = [];

    if (percentUsed >= this.thresholds.critical) {
      alerts.push({
        level: 'CRITICAL',
        message: `Context budget at ${(percentUsed * 100).toFixed(1)}% - approaching limit!`,
        recommendation: this.getCriticalRecommendations()
      });
    } else if (percentUsed >= this.thresholds.warning) {
      alerts.push({
        level: 'WARNING',
        message: `Context budget at ${(percentUsed * 100).toFixed(1)}%`,
        recommendation: this.getWarningRecommendations()
      });
    }

    return {
      tokensUsed,
      totalBudget: this.totalBudget,
      remaining: this.totalBudget - tokensUsed,
      percentUsed: (percentUsed * 100).toFixed(2),
      alerts,
      status: this.getStatus(percentUsed)
    };
  }

  /**
   * Get status based on usage
   */
  getStatus(percentUsed) {
    if (percentUsed >= this.thresholds.critical) return 'CRITICAL';
    if (percentUsed >= this.thresholds.warning) return 'WARNING';
    if (percentUsed >= 0.50) return 'MODERATE';
    return 'OK';
  }

  /**
   * Get critical recommendations
   */
  getCriticalRecommendations() {
    return [
      '🚨 IMMEDIATE ACTION REQUIRED:',
      '1. Use progressive disclosure - request only summary/preview first',
      '2. Enable caching for all skill operations (cached: true)',
      '3. Reduce result limits (limit: 5-10 instead of 20+)',
      '4. Avoid reading full logs - use tail: 20 maximum',
      '5. Consider starting a new conversation if approaching 95%',
      '',
      'Example optimization:',
      '  docker.listContainers({ limit: 5, cached: true })  // Instead of limit: 50'
    ];
  }

  /**
   * Get warning recommendations
   */
  getWarningRecommendations() {
    return [
      '⚠️  Context budget getting high - optimize usage:',
      '1. Enable caching for repeated operations',
      '2. Use limit parameter to reduce result sizes',
      '3. Request summaries before full data',
      '4. Clear unnecessary conversation history if possible',
      '',
      'Most efficient patterns:',
      '  - Summary first (100-500 tokens)',
      '  - Then first page if needed (1k-5k tokens)',
      '  - Full data only when explicitly needed'
    ];
  }

  /**
   * Predict when budget will be exhausted
   */
  predictExhaustion() {
    const operations = this.currentSession.operations;

    if (operations.length < 2) {
      return null; // Not enough data
    }

    // Calculate average token usage per operation
    const avgTokensPerOp = operations.reduce((sum, op) => sum + op.tokens, 0) / operations.length;

    // Calculate remaining operations possible
    const remainingTokens = this.totalBudget - this.currentSession.tokensUsed;
    const remainingOps = Math.floor(remainingTokens / avgTokensPerOp);

    // Estimate time based on operation frequency
    const timeDiff = new Date() - this.currentSession.startTime;
    const avgTimePerOp = timeDiff / operations.length;
    const estimatedTime = remainingOps * avgTimePerOp;

    return {
      remainingOperations: remainingOps,
      estimatedMinutes: Math.round(estimatedTime / 60000),
      avgTokensPerOperation: Math.round(avgTokensPerOp),
      recommendation: remainingOps < 10 ? 'Consider starting new session soon' : 'Sufficient budget remaining'
    };
  }

  /**
   * Record operation
   */
  recordOperation(operation, tokensUsed) {
    this.currentSession.operations.push({
      operation,
      tokens: tokensUsed,
      timestamp: new Date()
    });

    // Keep only last 50 operations
    if (this.currentSession.operations.length > 50) {
      this.currentSession.operations = this.currentSession.operations.slice(-50);
    }
  }

  /**
   * Get optimization suggestions based on usage patterns
   */
  getOptimizationSuggestions() {
    const dashboard = this.metrics.getDashboardData();
    const suggestions = [];

    // Check cache hit rate
    if (dashboard.overview.cacheHitRate < 50) {
      suggestions.push({
        priority: 'HIGH',
        category: 'Caching',
        issue: `Cache hit rate is only ${dashboard.overview.cacheHitRate}%`,
        solution: 'Enable caching for all read operations: { cached: true }',
        impact: 'Could improve performance by 100-1000x'
      });
    }

    // Check if any skill has low context reduction
    for (const skill of dashboard.skills) {
      if (parseFloat(skill.contextReduction) < 80) {
        suggestions.push({
          priority: 'MEDIUM',
          category: 'Context Efficiency',
          issue: `${skill.name} only achieving ${skill.contextReduction}% reduction`,
          solution: `Use smaller limits or progressive disclosure for ${skill.name}`,
          impact: 'Could save 10-20% more context'
        });
      }
    }

    // Check for high-usage operations
    const prediction = this.predictExhaustion();
    if (prediction && prediction.remainingOperations < 20) {
      suggestions.push({
        priority: 'HIGH',
        category: 'Budget Management',
        issue: `Only ~${prediction.remainingOperations} operations remaining`,
        solution: 'Consider summarizing results or starting new session',
        impact: 'Prevent hitting context limit mid-task'
      });
    }

    return suggestions;
  }

  /**
   * Generate budget report
   */
  generateReport() {
    const usage = this.updateUsage(this.currentSession.tokensUsed);
    const prediction = this.predictExhaustion();
    const suggestions = this.getOptimizationSuggestions();

    return {
      summary: {
        status: usage.status,
        percentUsed: usage.percentUsed,
        tokensUsed: usage.tokensUsed,
        remaining: usage.remaining
      },
      prediction,
      alerts: usage.alerts,
      suggestions,
      sessionStats: {
        startTime: this.currentSession.startTime,
        duration: Math.round((new Date() - this.currentSession.startTime) / 60000), // minutes
        operationsCount: this.currentSession.operations.length
      }
    };
  }

  /**
   * Get quick status
   */
  getQuickStatus() {
    const percentUsed = (this.currentSession.tokensUsed / this.totalBudget) * 100;
    const status = this.getStatus(percentUsed / 100);

    const statusEmoji = {
      'OK': '✅',
      'MODERATE': '⚠️',
      'WARNING': '🟡',
      'CRITICAL': '🚨'
    };

    return `${statusEmoji[status]} Context: ${percentUsed.toFixed(1)}% (${this.currentSession.tokensUsed.toLocaleString()}/${this.totalBudget.toLocaleString()} tokens)`;
  }
}

module.exports = ContextBudgetMonitor;

// CLI usage
if (require.main === module) {
  const monitor = new ContextBudgetMonitor();

  console.log('=== Context Budget Monitor ===\n');

  // Simulate some usage
  monitor.updateUsage(50000);
  monitor.recordOperation('docker.listContainers', 500);
  monitor.recordOperation('security.vulnerabilityScan', 2000);
  monitor.recordOperation('devops.listPipelines', 1500);

  const report = monitor.generateReport();

  console.log('Quick Status:', monitor.getQuickStatus());
  console.log('\nDetailed Report:');
  console.log(JSON.stringify(report, null, 2));

  // Simulate high usage
  console.log('\n--- Simulating High Usage ---\n');
  monitor.updateUsage(185000);
  const criticalReport = monitor.generateReport();

  console.log('Quick Status:', monitor.getQuickStatus());
  if (criticalReport.alerts.length > 0) {
    console.log('\nAlerts:');
    for (const alert of criticalReport.alerts) {
      console.log(`\n[${alert.level}] ${alert.message}`);
      console.log('\nRecommendations:');
      for (const rec of alert.recommendation) {
        console.log(`  ${rec}`);
      }
    }
  }
}
