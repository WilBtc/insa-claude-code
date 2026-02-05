#!/usr/bin/env node

/**
 * Docker Skill - Executable MCP-as-Code Implementation
 *
 * Purpose: Context-efficient Docker operations with 90% token reduction
 * MCP Server: docker-local
 */

const { exec } = require('child_process');
const { promisify } = require('util');
const execAsync = promisify(exec);

class DockerSkill {
  constructor(options = {}) {
    this.host = options.host || 'local';
    this.cache = new Map();
    this.cacheTTL = options.cacheTTL || 300000; // 5 minutes
  }

  /**
   * List containers with context optimization
   */
  async listContainers(params = {}) {
    const {
      all = false,
      limit = 10,
      filter = null,
      cached = true
    } = params;

    // Check cache
    const cacheKey = `list-${all}-${limit}-${filter}`;
    if (cached && this.cache.has(cacheKey)) {
      const cached = this.cache.get(cacheKey);
      if (Date.now() - cached.timestamp < this.cacheTTL) {
        return { ...cached.data, cached: true };
      }
    }

    try {
      // Build command
      let cmd = 'docker ps';
      if (all) cmd += ' -a';
      cmd += ' --format "{{.ID}}|{{.Names}}|{{.Image}}|{{.Status}}|{{.State}}|{{.Ports}}"';

      if (filter) {
        cmd += ` | grep "${filter}"`;
      }

      // Execute
      const { stdout } = await execAsync(cmd);
      const lines = stdout.trim().split('\n').filter(l => l);

      // Parse
      const containers = lines.map(line => {
        const [id, name, image, status, state, ports] = line.split('|');
        return {
          id: id.trim(),
          name: name.trim(),
          image: image.trim(),
          status: status.trim(),
          state: state.trim().toLowerCase(),
          ports: ports ? ports.split(',').map(p => p.trim()) : []
        };
      });

      // Apply limit and transform
      const limited = containers.slice(0, Math.min(limit, 100));

      const result = {
        success: true,
        summary: {
          itemCount: containers.length,
          preview: containers.slice(0, 3),
          hasMore: containers.length > limit
        },
        data: limited,
        _meta: {
          skill: 'mcp-docker',
          tool: 'list-containers',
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
        summary: { itemCount: 0, preview: [] }
      };
    }
  }

  /**
   * Get container logs with intelligent analysis
   */
  async containerLogs(params = {}) {
    const {
      containerId,
      tail = 50,
      since = null,
      timestamps = false,
      cached = true
    } = params;

    if (!containerId) {
      return {
        success: false,
        error: 'containerId is required',
        summary: { itemCount: 0, preview: [] }
      };
    }

    // Check cache
    const cacheKey = `logs-${containerId}-${tail}`;
    if (cached && this.cache.has(cacheKey)) {
      const cached = this.cache.get(cacheKey);
      if (Date.now() - cached.timestamp < this.cacheTTL) {
        return { ...cached.data, cached: true };
      }
    }

    try {
      // Build command
      let cmd = `docker logs ${containerId} --tail ${Math.min(tail, 500)}`;
      if (timestamps) cmd += ' --timestamps';
      if (since) cmd += ` --since ${since}`;
      cmd += ' 2>&1'; // Capture stderr too

      // Execute
      const { stdout } = await execAsync(cmd);
      const lines = stdout.split('\n').filter(l => l);

      // Analyze logs
      const analysis = this.analyzeLogs(lines);

      const result = {
        success: true,
        data: {
          containerId,
          containerName: containerId, // Would query docker for actual name
          lines: analysis.criticalLines,
          totalLines: lines.length,
          truncated: lines.length > tail,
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
          skill: 'mcp-docker',
          tool: 'container-logs',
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
        error: error.message,
        summary: { itemCount: 0, preview: [] }
      };
    }
  }

  /**
   * Get container resource stats
   */
  async containerStats(params = {}) {
    const {
      containerIds = [],
      noStream = true,
      cached = true
    } = params;

    if (!containerIds.length) {
      return {
        success: false,
        error: 'containerIds array is required',
        summary: { itemCount: 0, preview: [] }
      };
    }

    // Check cache
    const cacheKey = `stats-${containerIds.join(',')}`;
    if (cached && this.cache.has(cacheKey)) {
      const cached = this.cache.get(cacheKey);
      if (Date.now() - cached.timestamp < 60000) { // 1 minute cache for stats
        return { ...cached.data, cached: true };
      }
    }

    try {
      const cmd = `docker stats --no-stream --format "{{.Container}}|{{.Name}}|{{.CPUPerc}}|{{.MemUsage}}|{{.MemPerc}}|{{.NetIO}}|{{.BlockIO}}" ${containerIds.join(' ')}`;

      const { stdout } = await execAsync(cmd);
      const lines = stdout.trim().split('\n');

      const stats = lines.map(line => {
        const [id, name, cpu, memUsage, memPerc, netIO, blockIO] = line.split('|');
        return {
          id,
          name,
          cpu_percent: parseFloat(cpu),
          memory_usage: memUsage,
          memory_percent: parseFloat(memPerc),
          network_io: this.parseIO(netIO),
          block_io: this.parseIO(blockIO)
        };
      });

      const result = {
        success: true,
        data: stats,
        summary: {
          itemCount: stats.length,
          preview: stats.slice(0, 3),
          highCPU: stats.filter(s => s.cpu_percent > 80).length,
          highMemory: stats.filter(s => s.memory_percent > 80).length
        },
        _meta: {
          skill: 'mcp-docker',
          tool: 'container-stats',
          contextTokens: this.estimateTokens(stats)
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
        summary: { itemCount: 0, preview: [] }
      };
    }
  }

  /**
   * Manage container (start/stop/restart)
   */
  async manageContainer(params = {}) {
    const {
      containerId,
      action, // 'start' | 'stop' | 'restart' | 'remove'
      force = false
    } = params;

    if (!containerId || !action) {
      return {
        success: false,
        error: 'containerId and action are required'
      };
    }

    const validActions = ['start', 'stop', 'restart', 'remove'];
    if (!validActions.includes(action)) {
      return {
        success: false,
        error: `Invalid action. Must be one of: ${validActions.join(', ')}`
      };
    }

    try {
      let cmd = `docker ${action} ${containerId}`;
      if (force && action === 'remove') {
        cmd += ' -f';
      }

      await execAsync(cmd);

      // Clear cache for this container
      this.clearCacheForContainer(containerId);

      return {
        success: true,
        data: {
          containerId,
          action,
          timestamp: new Date().toISOString()
        },
        summary: {
          message: `Container ${action} successful`
        }
      };

    } catch (error) {
      return {
        success: false,
        error: error.message
      };
    }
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

      if (/error|exception|fatal/.test(lower)) {
        errors.push(line);
      } else if (/warn|warning/.test(lower)) {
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
   * Helper: Parse IO strings
   */
  parseIO(ioString) {
    const parts = ioString.split('/').map(s => s.trim());
    return {
      rx: parts[0] || '0B',
      tx: parts[1] || '0B'
    };
  }

  /**
   * Helper: Estimate token count
   */
  estimateTokens(data) {
    const json = JSON.stringify(data);
    return Math.ceil(json.length / 4); // Rough estimate: 4 chars = 1 token
  }

  /**
   * Helper: Clear cache for container
   */
  clearCacheForContainer(containerId) {
    for (const [key] of this.cache.entries()) {
      if (key.includes(containerId)) {
        this.cache.delete(key);
      }
    }
  }

  /**
   * Clear all cache
   */
  clearCache() {
    this.cache.clear();
  }
}

// Export for use
module.exports = DockerSkill;

// CLI usage
if (require.main === module) {
  const skill = new DockerSkill();

  (async () => {
    console.log('=== Docker Skill Test ===\n');

    // Test 1: List containers
    console.log('Test 1: List containers');
    const containers = await skill.listContainers({ all: true, limit: 5 });
    console.log(JSON.stringify(containers, null, 2));

    console.log('\n---\n');

    // Test 2: Get logs
    if (containers.data && containers.data.length > 0) {
      console.log('Test 2: Container logs');
      const logs = await skill.containerLogs({
        containerId: containers.data[0].name,
        tail: 20
      });
      console.log(JSON.stringify(logs, null, 2));
    }

    console.log('\n=== Tests Complete ===');
  })();
}
