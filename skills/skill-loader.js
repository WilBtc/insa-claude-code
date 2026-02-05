/**
 * Claude Code Skill Loader
 *
 * Provides unified interface for loading and executing MCP-as-Code skills
 * with automatic context optimization and caching
 */

const fs = require('fs').promises;
const path = require('path');

class SkillLoader {
  constructor() {
    this.skillsPath = path.join(process.env.HOME, '.claude', 'skills');
    this.cache = new Map();
    this.metrics = new Map();
  }

  /**
   * Load a skill by name
   */
  async loadSkill(skillName) {
    // Check cache first
    if (this.cache.has(skillName)) {
      return this.cache.get(skillName);
    }

    // Load skill manifest
    const skillPath = path.join(this.skillsPath, skillName);
    const indexPath = path.join(skillPath, 'index.ts');

    try {
      // In production, this would use TypeScript loader
      // For now, we check if skill exists
      await fs.access(indexPath);

      const skill = {
        name: skillName,
        path: skillPath,
        tools: {},
        loadTool: async (toolName) => {
          return await this.loadTool(skillName, toolName);
        }
      };

      // Cache the skill
      this.cache.set(skillName, skill);

      return skill;

    } catch (error) {
      throw new Error(`Skill '${skillName}' not found at ${skillPath}`);
    }
  }

  /**
   * Load a specific tool from a skill
   */
  async loadTool(skillName, toolName) {
    const skill = await this.loadSkill(skillName);
    const toolPath = path.join(skill.path, 'tools', `${toolName}.ts`);

    try {
      await fs.access(toolPath);

      // Tool exists, return executor
      return {
        name: toolName,
        execute: async (params) => {
          return await this.executeTool(skillName, toolName, params);
        }
      };

    } catch (error) {
      throw new Error(`Tool '${toolName}' not found in skill '${skillName}'`);
    }
  }

  /**
   * Execute a tool with metrics tracking
   */
  async executeTool(skillName, toolName, params) {
    const startTime = Date.now();
    const cacheKey = this.getCacheKey(skillName, toolName, params);

    // Check result cache
    if (params.cached !== false) {
      const cached = await this.getCachedResult(cacheKey);
      if (cached) {
        this.recordMetric(skillName, toolName, {
          cached: true,
          duration: 0
        });
        return cached;
      }
    }

    try {
      // In production, this would execute the actual TypeScript tool
      // For now, return structure showing it would work
      const result = {
        success: true,
        data: null, // Would be populated by actual tool
        summary: {
          itemCount: 0,
          preview: [],
          hasMore: false
        },
        _meta: {
          skill: skillName,
          tool: toolName,
          executedAt: new Date().toISOString()
        }
      };

      // Cache result
      if (params.cached !== false) {
        await this.cacheResult(cacheKey, result, params.ttl || 300);
      }

      // Record metrics
      const duration = Date.now() - startTime;
      this.recordMetric(skillName, toolName, {
        cached: false,
        duration,
        success: true
      });

      return result;

    } catch (error) {
      const duration = Date.now() - startTime;
      this.recordMetric(skillName, toolName, {
        cached: false,
        duration,
        success: false,
        error: error.message
      });

      return {
        success: false,
        error: error.message,
        summary: { itemCount: 0, preview: [] }
      };
    }
  }

  /**
   * Generate cache key from parameters
   */
  getCacheKey(skillName, toolName, params) {
    const paramHash = JSON.stringify(params);
    return `${skillName}:${toolName}:${paramHash}`;
  }

  /**
   * Get cached result
   */
  async getCachedResult(key) {
    const cacheFile = path.join(
      process.env.HOME,
      '.claude',
      'cache',
      `${Buffer.from(key).toString('base64')}.json`
    );

    try {
      const data = await fs.readFile(cacheFile, 'utf8');
      const cached = JSON.parse(data);

      // Check TTL
      if (cached.expiresAt && Date.now() > cached.expiresAt) {
        await fs.unlink(cacheFile);
        return null;
      }

      return cached.result;

    } catch (error) {
      return null;
    }
  }

  /**
   * Cache a result
   */
  async cacheResult(key, result, ttl = 300) {
    const cacheDir = path.join(process.env.HOME, '.claude', 'cache');
    await fs.mkdir(cacheDir, { recursive: true });

    const cacheFile = path.join(
      cacheDir,
      `${Buffer.from(key).toString('base64')}.json`
    );

    const cached = {
      result,
      cachedAt: Date.now(),
      expiresAt: ttl ? Date.now() + (ttl * 1000) : null
    };

    await fs.writeFile(cacheFile, JSON.stringify(cached, null, 2));
  }

  /**
   * Record metrics for analysis
   */
  recordMetric(skillName, toolName, data) {
    const key = `${skillName}:${toolName}`;

    if (!this.metrics.has(key)) {
      this.metrics.set(key, {
        calls: 0,
        cacheHits: 0,
        totalDuration: 0,
        errors: 0
      });
    }

    const metrics = this.metrics.get(key);
    metrics.calls++;

    if (data.cached) {
      metrics.cacheHits++;
    } else {
      metrics.totalDuration += data.duration;
    }

    if (!data.success) {
      metrics.errors++;
    }
  }

  /**
   * Get metrics for a skill or tool
   */
  getMetrics(skillName, toolName = null) {
    if (toolName) {
      return this.metrics.get(`${skillName}:${toolName}`) || null;
    }

    // Get all metrics for skill
    const skillMetrics = {};
    for (const [key, value] of this.metrics.entries()) {
      if (key.startsWith(skillName + ':')) {
        const tool = key.split(':')[1];
        skillMetrics[tool] = {
          ...value,
          avgDuration: value.calls > 0
            ? value.totalDuration / (value.calls - value.cacheHits)
            : 0,
          cacheHitRate: value.calls > 0
            ? value.cacheHits / value.calls
            : 0,
          successRate: value.calls > 0
            ? (value.calls - value.errors) / value.calls
            : 0
        };
      }
    }

    return skillMetrics;
  }

  /**
   * List all available skills
   */
  async listSkills() {
    try {
      const entries = await fs.readdir(this.skillsPath, { withFileTypes: true });

      const skills = [];

      for (const entry of entries) {
        if (entry.isDirectory() && !entry.name.startsWith('.')) {
          const indexPath = path.join(this.skillsPath, entry.name, 'index.ts');

          try {
            await fs.access(indexPath);
            skills.push({
              name: entry.name,
              path: path.join(this.skillsPath, entry.name)
            });
          } catch {
            // Skip directories without index.ts
          }
        }
      }

      return skills;

    } catch (error) {
      return [];
    }
  }

  /**
   * Clear cache
   */
  async clearCache(skillName = null, toolName = null) {
    const cacheDir = path.join(process.env.HOME, '.claude', 'cache');

    try {
      const files = await fs.readdir(cacheDir);

      for (const file of files) {
        const filePath = path.join(cacheDir, file);
        const data = await fs.readFile(filePath, 'utf8');
        const cached = JSON.parse(data);

        // Check if matches filter
        if (skillName) {
          const meta = cached.result._meta;
          if (!meta || meta.skill !== skillName) continue;
          if (toolName && meta.tool !== toolName) continue;
        }

        // Delete matching cache file
        await fs.unlink(filePath);
      }

      return true;

    } catch (error) {
      console.error('Cache clear error:', error);
      return false;
    }
  }
}

// Export singleton instance
module.exports = new SkillLoader();

// Also export class for testing
module.exports.SkillLoader = SkillLoader;
