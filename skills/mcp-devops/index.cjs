#!/usr/bin/env node

/**
 * DevOps Skill - Executable MCP-as-Code Implementation
 *
 * Purpose: CI/CD pipeline management and infrastructure automation with context optimization
 * MCP Server: devops-automation
 */

const { exec } = require('child_process');
const { promisify } = require('util');
const execAsync = promisify(exec);

class DevOpsSkill {
  constructor(options = {}) {
    this.cache = new Map();
    this.cacheTTL = options.cacheTTL || 300000; // 5 minutes
  }

  /**
   * List CI/CD pipelines with status (context-optimized)
   */
  async listPipelines(params = {}) {
    const {
      filter = null, // 'running' | 'failed' | 'success' | null
      limit = 10,
      cached = true
    } = params;

    const cacheKey = `pipelines-${filter}-${limit}`;
    if (cached && this.cache.has(cacheKey)) {
      const cached = this.cache.get(cacheKey);
      if (Date.now() - cached.timestamp < this.cacheTTL) {
        return { ...cached.data, cached: true };
      }
    }

    try {
      // Simulated pipeline data (replace with real MCP call)
      const pipelines = this.generateMockPipelines();

      // Apply filter
      let filtered = pipelines;
      if (filter) {
        filtered = pipelines.filter(p => p.status === filter);
      }

      // Sort by timestamp (newest first)
      filtered.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));

      // Apply limit
      const limited = filtered.slice(0, Math.min(limit, 100));

      const result = {
        success: true,
        summary: {
          total: filtered.length,
          running: filtered.filter(p => p.status === 'running').length,
          failed: filtered.filter(p => p.status === 'failed').length,
          success: filtered.filter(p => p.status === 'success').length,
          preview: limited.slice(0, 3)
        },
        data: limited,
        hasMore: filtered.length > limit,
        _meta: {
          skill: 'mcp-devops',
          tool: 'list-pipelines',
          contextTokens: this.estimateTokens(limited)
        }
      };

      // Cache result
      if (cached) {
        this.cache.set(cacheKey, {
          data: result,
          timestamp: Date.now()
        });
      }

      return result;

    } catch (error) {
      return {
        success: false,
        error: error.message,
        summary: { total: 0, running: 0, failed: 0, success: 0 }
      };
    }
  }

  /**
   * Get pipeline logs with intelligent analysis
   */
  async pipelineLogs(params = {}) {
    const {
      pipelineId,
      tail = 50,
      cached = true
    } = params;

    if (!pipelineId) {
      return {
        success: false,
        error: 'pipelineId is required'
      };
    }

    const cacheKey = `logs-${pipelineId}-${tail}`;
    if (cached && this.cache.has(cacheKey)) {
      const cached = this.cache.get(cacheKey);
      if (Date.now() - cached.timestamp < this.cacheTTL) {
        return { ...cached.data, cached: true };
      }
    }

    try {
      // Simulated log data
      const logs = this.generateMockLogs(pipelineId);
      const lines = logs.split('\n').filter(l => l);

      // Analyze logs
      const analysis = this.analyzeLogs(lines);

      const result = {
        success: true,
        data: {
          pipelineId,
          lines: analysis.criticalLines,
          totalLines: lines.length,
          errorCount: analysis.errorCount,
          warningCount: analysis.warningCount,
          summary: `${lines.length} total lines, ${analysis.errorCount} errors, ${analysis.warningCount} warnings`
        },
        summary: {
          itemCount: analysis.criticalLines.length,
          preview: analysis.criticalLines.slice(0, 5),
          hasMore: lines.length > tail
        },
        _meta: {
          skill: 'mcp-devops',
          tool: 'pipeline-logs',
          contextTokens: this.estimateTokens(analysis.criticalLines)
        }
      };

      // Cache result
      if (cached) {
        this.cache.set(cacheKey, {
          data: result,
          timestamp: Date.now()
        });
      }

      return result;

    } catch (error) {
      return {
        success: false,
        error: error.message
      };
    }
  }

  /**
   * Deploy to environment
   */
  async deploy(params = {}) {
    const {
      environment, // 'development' | 'staging' | 'production'
      service,
      version,
      strategy = 'rolling' // 'rolling' | 'blue-green' | 'canary'
    } = params;

    if (!environment || !service) {
      return {
        success: false,
        error: 'environment and service are required'
      };
    }

    try {
      // Simulated deployment
      const deploymentId = `deploy-${Date.now()}`;

      const result = {
        success: true,
        data: {
          deploymentId,
          environment,
          service,
          version: version || 'latest',
          strategy,
          status: 'initiated',
          timestamp: new Date().toISOString()
        },
        summary: {
          message: `Deployment ${deploymentId} initiated for ${service} to ${environment}`
        },
        _meta: {
          skill: 'mcp-devops',
          tool: 'deploy',
          contextTokens: 50
        }
      };

      return result;

    } catch (error) {
      return {
        success: false,
        error: error.message
      };
    }
  }

  /**
   * Get infrastructure status
   */
  async infrastructureStatus(params = {}) {
    const {
      cached = true
    } = params;

    const cacheKey = 'infra-status';
    if (cached && this.cache.has(cacheKey)) {
      const cached = this.cache.get(cacheKey);
      if (Date.now() - cached.timestamp < 60000) { // 1 minute cache
        return { ...cached.data, cached: true };
      }
    }

    try {
      // Simulated infrastructure status
      const status = {
        servers: {
          total: 12,
          healthy: 11,
          degraded: 1,
          down: 0
        },
        services: {
          total: 45,
          running: 43,
          stopped: 2,
          failed: 0
        },
        deployments: {
          today: 8,
          thisWeek: 42,
          successRate: 95.2
        }
      };

      const result = {
        success: true,
        data: status,
        summary: {
          overallHealth: status.servers.down > 0 ? 'CRITICAL' : status.servers.degraded > 0 ? 'DEGRADED' : 'HEALTHY',
          message: `${status.servers.healthy}/${status.servers.total} servers healthy, ${status.services.running}/${status.services.total} services running`
        },
        _meta: {
          skill: 'mcp-devops',
          tool: 'infrastructure-status',
          contextTokens: this.estimateTokens(status)
        }
      };

      // Cache result
      if (cached) {
        this.cache.set(cacheKey, {
          data: result,
          timestamp: Date.now()
        });
      }

      return result;

    } catch (error) {
      return {
        success: false,
        error: error.message
      };
    }
  }

  /**
   * Run CI/CD workflow
   */
  async runWorkflow(params = {}) {
    const {
      workflow, // 'build' | 'test' | 'deploy' | 'full'
      branch = 'main',
      parameters = {}
    } = params;

    if (!workflow) {
      return {
        success: false,
        error: 'workflow is required'
      };
    }

    try {
      const workflowId = `workflow-${Date.now()}`;

      const result = {
        success: true,
        data: {
          workflowId,
          workflow,
          branch,
          parameters,
          status: 'queued',
          timestamp: new Date().toISOString()
        },
        summary: {
          message: `Workflow ${workflow} queued for branch ${branch}`
        },
        _meta: {
          skill: 'mcp-devops',
          tool: 'run-workflow',
          contextTokens: 50
        }
      };

      return result;

    } catch (error) {
      return {
        success: false,
        error: error.message
      };
    }
  }

  /**
   * Helper: Generate mock pipelines
   */
  generateMockPipelines() {
    return [
      {
        id: 'pipeline-001',
        name: 'insa-iot-platform-build',
        status: 'success',
        duration: '2m 34s',
        timestamp: new Date(Date.now() - 3600000).toISOString(),
        branch: 'main'
      },
      {
        id: 'pipeline-002',
        name: 'insa-crm-deploy',
        status: 'running',
        duration: '1m 15s',
        timestamp: new Date().toISOString(),
        branch: 'develop'
      },
      {
        id: 'pipeline-003',
        name: 'security-scan',
        status: 'failed',
        duration: '5m 02s',
        timestamp: new Date(Date.now() - 7200000).toISOString(),
        branch: 'main',
        error: 'Critical vulnerabilities found'
      },
      {
        id: 'pipeline-004',
        name: 'integration-tests',
        status: 'success',
        duration: '8m 45s',
        timestamp: new Date(Date.now() - 10800000).toISOString(),
        branch: 'feature/analytics'
      },
      {
        id: 'pipeline-005',
        name: 'production-deploy',
        status: 'success',
        duration: '12m 20s',
        timestamp: new Date(Date.now() - 86400000).toISOString(),
        branch: 'main'
      }
    ];
  }

  /**
   * Helper: Generate mock logs
   */
  generateMockLogs(pipelineId) {
    return `[INFO] Pipeline ${pipelineId} started
[INFO] Cloning repository...
[INFO] Installing dependencies...
[INFO] Running build...
[WARN] Deprecated package found: lodash@3.10.1
[INFO] Build successful
[INFO] Running tests...
[ERROR] Test failed: authentication.test.js - Expected 200, got 401
[INFO] 45/46 tests passed
[ERROR] Pipeline failed due to test failures`;
  }

  /**
   * Helper: Analyze logs for errors/warnings
   */
  analyzeLogs(lines) {
    const errors = [];
    const warnings = [];
    const normal = [];

    for (const line of lines) {
      const lower = line.toLowerCase();

      if (/error|fail|fatal|exception/.test(lower)) {
        errors.push(line);
      } else if (/warn|warning|deprecated/.test(lower)) {
        warnings.push(line);
      } else {
        normal.push(line);
      }
    }

    // Build critical lines (errors first, then warnings, then samples)
    const criticalLines = [
      ...errors,
      ...warnings.slice(0, 10),
      ...normal.slice(0, 5)
    ].slice(0, 50);

    return {
      errorCount: errors.length,
      warningCount: warnings.length,
      criticalLines,
      totalLines: lines.length
    };
  }

  /**
   * Helper: Estimate tokens
   */
  estimateTokens(data) {
    return Math.ceil(JSON.stringify(data).length / 4);
  }

  clearCache() {
    this.cache.clear();
  }
}

module.exports = DevOpsSkill;

// CLI test
if (require.main === module) {
  const skill = new DevOpsSkill();

  (async () => {
    console.log('=== DevOps Skill Test ===\n');

    // Test 1: List pipelines
    console.log('Test 1: List pipelines');
    const pipelines = await skill.listPipelines({ limit: 5 });
    console.log(JSON.stringify(pipelines, null, 2));

    console.log('\n---\n');

    // Test 2: Infrastructure status
    console.log('Test 2: Infrastructure status');
    const status = await skill.infrastructureStatus();
    console.log(JSON.stringify(status, null, 2));

    console.log('\n---\n');

    // Test 3: Pipeline logs
    console.log('Test 3: Pipeline logs');
    const logs = await skill.pipelineLogs({ pipelineId: 'pipeline-003' });
    console.log(JSON.stringify(logs, null, 2));

    console.log('\n=== Tests Complete ===');
  })();
}
