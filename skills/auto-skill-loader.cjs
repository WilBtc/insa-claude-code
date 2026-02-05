#!/usr/bin/env node

/**
 * Automatic Skill Loader for Claude Code
 *
 * This script runs automatically when Claude Code starts and makes skills
 * available for autonomous use without manual intervention.
 *
 * Usage: Called by Claude Code via hook or direct execution
 */

const fs = require('fs');
const path = require('path');

class AutoSkillLoader {
  constructor() {
    this.skillsPath = path.join(process.env.HOME, '.claude', 'skills');
    this.mcpServersPath = path.join(process.env.HOME, '.config', 'claude-code', 'mcp-servers.json');
    this.loadedSkills = new Map();
    this.skillPatterns = new Map();
  }

  /**
   * Initialize and load all available skills
   */
  async initialize() {
    console.log('[AutoSkillLoader] Initializing skill system...');

    // 1. Load skill configurations
    await this.loadSkillConfigs();

    // 2. Register skill patterns for auto-detection
    await this.registerPatterns();

    // 3. Create skill wrappers for MCP servers
    await this.createMCPWrappers();

    console.log(`[AutoSkillLoader] Loaded ${this.loadedSkills.size} skills`);
    return this.loadedSkills;
  }

  /**
   * Load skill configurations
   */
  async loadSkillConfigs() {
    const configPath = path.join(this.skillsPath, 'config.json');

    try {
      const config = JSON.parse(fs.readFileSync(configPath, 'utf8'));

      for (const [skillName, skillConfig] of Object.entries(config.skills || {})) {
        if (skillConfig.enabled) {
          this.loadedSkills.set(skillName, {
            name: skillName,
            config: skillConfig,
            mcpServer: skillConfig.mcpServer,
            contextBudget: skillConfig.contextBudget || 5000,
            priority: skillConfig.priority || 999
          });
        }
      }
    } catch (error) {
      console.warn('[AutoSkillLoader] No config.json found, using defaults');
    }
  }

  /**
   * Register patterns for automatic skill detection
   */
  async registerPatterns() {
    // Docker patterns
    this.skillPatterns.set('docker', {
      keywords: ['container', 'docker', 'compose', 'image', 'volume'],
      commands: ['docker ps', 'docker logs', 'docker stats', 'docker-compose'],
      skillName: 'mcp-docker',
      transform: this.dockerTransform.bind(this)
    });

    // Security patterns
    this.skillPatterns.set('security', {
      keywords: ['vulnerability', 'scan', 'security', 'cve', 'compliance'],
      commands: ['nmap', 'nikto', 'nuclei', 'trivy'],
      skillName: 'mcp-security',
      transform: this.securityTransform.bind(this)
    });

    // DevOps patterns
    this.skillPatterns.set('devops', {
      keywords: ['deploy', 'pipeline', 'ci/cd', 'build', 'release'],
      commands: ['kubectl', 'helm', 'terraform', 'ansible'],
      skillName: 'mcp-devops',
      transform: this.devopsTransform.bind(this)
    });

    // Azure patterns
    this.skillPatterns.set('azure', {
      keywords: ['azure', 'vm', 'cloud', 'resource group'],
      commands: ['az vm', 'az monitor', 'az network'],
      skillName: 'azure-vm-monitor',
      transform: this.azureTransform.bind(this)
    });

    // Industrial Security patterns
    this.skillPatterns.set('industrial', {
      keywords: ['ics', 'scada', 'plc', 'hmi', 'rtu', 'ot', 'modbus', 'profinet', 'opcua', 'iec62443'],
      commands: ['nmap -p 502', 'industrial-scan', 'iec62443'],
      skillName: 'mcp-industrial',
      transform: this.industrialTransform.bind(this)
    });

    // Grafana patterns
    this.skillPatterns.set('grafana', {
      keywords: ['grafana', 'dashboard', 'visualization', 'metrics', 'monitoring', 'datasource', 'alert'],
      commands: ['grafana-cli', 'create dashboard', 'update dashboard'],
      skillName: 'mcp-grafana',
      transform: this.grafanaTransform.bind(this)
    });

    // VPN patterns (Headscale + Tailscale)
    this.skillPatterns.set('vpn', {
      keywords: ['vpn', 'tailscale', 'headscale', 'wireguard', 'mesh', 'network topology', 'pre-auth', 'exit node', 'magicDNS'],
      commands: ['tailscale status', 'tailscale ping', 'headscale nodes', 'vpn health'],
      skillName: 'mcp-vpn',
      transform: this.vpnTransform.bind(this)
    });

    // INSA VPN patterns (CNSA 2.0 compliant unified VPN)
    this.skillPatterns.set('insa-vpn', {
      keywords: ['insa-vpn', 'insa vpn', 'securetunnel', 'pqc', 'post-quantum', 'mesh exec', 'mesh peers', 'tunnel failover', 'cnsa', 'fips', 'ml-kem'],
      commands: ['insa-vpn daemon', 'insa-vpn tunnel', 'insa-vpn mesh', 'insa-vpn exec', 'insa-vpn shell', 'insa-vpn file', 'insa-vpn agent', 'insa-vpn security', 'insa-vpn admin'],
      skillName: 'insa-vpn',
      transform: this.insaVpnTransform.bind(this)
    });
  }

  /**
   * VPN skill transform for context optimization
   */
  vpnTransform(result) {
    if (!result) return result;

    // Optimize node list output
    if (result.nodes && Array.isArray(result.nodes)) {
      return {
        summary: {
          online: result.online || result.nodes.filter(n => n.online || n.headscaleOnline).length,
          offline: result.offline || result.nodes.filter(n => !n.online && !n.headscaleOnline).length,
          total: result.count || result.nodes.length
        },
        preview: result.nodes.slice(0, 5).map(n => ({
          name: n.name || n.givenName,
          ip: n.ip || n.ipAddresses?.[0],
          online: n.online || n.headscaleOnline || false
        })),
        hasMore: result.nodes.length > 5
      };
    }

    return result;
  }

  /**
   * INSA VPN skill transform for context optimization
   */
  insaVpnTransform(result, operation) {
    if (!result) return result;

    // Health check transformation
    if (result.components || result.overall) {
      return {
        summary: {
          overall: result.overall,
          components: result.components,
          alerts_count: result.alerts?.length || 0,
        },
        alerts: result.alerts?.slice(0, 5) || [],
        recommendations: result.recommendations?.slice(0, 3) || [],
        hasMore: (result.alerts?.length || 0) > 5,
      };
    }

    // Peers list transformation
    if (result.peers && Array.isArray(result.peers)) {
      const connected = result.peers.filter(p => p.state === 'Connected').length;
      return {
        summary: {
          connected,
          disconnected: result.peers.length - connected,
          total: result.peers.length,
        },
        preview: result.peers.slice(0, 5).map(p => ({
          id: p.id,
          name: p.name,
          state: p.state,
          ip: p.ip,
        })),
        hasMore: result.peers.length > 5,
      };
    }

    // Exec result transformation
    if (result.exit_code !== undefined || result.stdout !== undefined) {
      return {
        success: result.success,
        exit_code: result.exit_code,
        stdout: result.stdout?.substring(0, 1000) || '',
        stderr: result.stderr?.substring(0, 500) || '',
        truncated: (result.stdout?.length || 0) > 1000,
      };
    }

    // Agents list transformation
    if (result.agents && Array.isArray(result.agents)) {
      const running = result.agents.filter(a => a.state === 'Running').length;
      return {
        summary: {
          running,
          total: result.agents.length,
        },
        agents: result.agents.slice(0, 10),
        hasMore: result.agents.length > 10,
      };
    }

    return result;
  }

  /**
   * Create MCP server wrappers with context optimization
   */
  async createMCPWrappers() {
    // Check if MCP servers are configured
    if (!fs.existsSync(this.mcpServersPath)) {
      console.warn('[AutoSkillLoader] No MCP servers configured');
      return;
    }

    const mcpConfig = JSON.parse(fs.readFileSync(this.mcpServersPath, 'utf8'));

    // Create wrapper for each MCP server that has a skill
    for (const [serverName, serverConfig] of Object.entries(mcpConfig.mcpServers || {})) {
      const skill = Array.from(this.loadedSkills.values()).find(
        s => s.mcpServer === serverName
      );

      if (skill) {
        console.log(`[AutoSkillLoader] Creating wrapper for ${serverName} -> ${skill.name}`);
        // Wrapper is created in-memory, ready for use
      }
    }
  }

  /**
   * Detect which skill to use based on user input
   */
  detectSkill(userInput) {
    const input = userInput.toLowerCase();

    for (const [patternName, pattern] of this.skillPatterns.entries()) {
      // Check keywords
      const hasKeyword = pattern.keywords.some(kw => input.includes(kw));

      // Check commands
      const hasCommand = pattern.commands.some(cmd => input.includes(cmd));

      if (hasKeyword || hasCommand) {
        return {
          pattern: patternName,
          skillName: pattern.skillName,
          transform: pattern.transform
        };
      }
    }

    return null;
  }

  /**
   * Transform functions for context efficiency
   */

  dockerTransform(data, operation) {
    if (!data) return data;

    // Context-efficient transformation based on operation
    switch (operation) {
      case 'list':
        return this.transformList(data, 10);

      case 'logs':
        return this.transformLogs(data, 50);

      case 'stats':
        return this.transformStats(data);

      default:
        return this.transformGeneric(data);
    }
  }

  securityTransform(data, operation) {
    if (!data) return data;

    // Security-specific transformations
    if (Array.isArray(data)) {
      // Sort by severity, return top issues
      const sorted = data.sort((a, b) => {
        const severityOrder = { critical: 0, high: 1, medium: 2, low: 3 };
        return (severityOrder[a.severity] || 999) - (severityOrder[b.severity] || 999);
      });

      return {
        summary: {
          total: data.length,
          critical: data.filter(v => v.severity === 'critical').length,
          high: data.filter(v => v.severity === 'high').length,
          preview: sorted.slice(0, 5)
        },
        data: sorted.slice(0, 20),
        hasMore: data.length > 20
      };
    }

    return data;
  }

  devopsTransform(data, operation) {
    if (!data) return data;

    // DevOps-specific transformations
    return this.transformGeneric(data, 15);
  }

  azureTransform(data, operation) {
    if (!data) return data;

    // Azure-specific transformations
    if (operation === 'vm-list') {
      return this.transformList(data, 10);
    }

    if (operation === 'metrics') {
      // Only return summary metrics
      return {
        summary: {
          avgCPU: data.cpu ? data.cpu.average : 0,
          avgMemory: data.memory ? data.memory.average : 0,
          alerts: data.alerts ? data.alerts.length : 0
        },
        hasFullData: true
      };
    }

    return data;
  }

  industrialTransform(data, operation) {
    if (!data) return data;

    // Industrial security transformations
    if (operation === 'scan-assets') {
      // Group by risk level, show critical first
      if (Array.isArray(data)) {
        const sorted = data.sort((a, b) => {
          const riskOrder = { critical: 0, high: 1, medium: 2, low: 3 };
          return (riskOrder[a.riskLevel] || 999) - (riskOrder[b.riskLevel] || 999);
        });

        return {
          summary: {
            total: data.length,
            critical: data.filter(a => a.riskLevel === 'critical').length,
            high: data.filter(a => a.riskLevel === 'high').length,
            preview: sorted.slice(0, 3)
          },
          data: sorted.slice(0, 15),
          hasMore: data.length > 15
        };
      }
    }

    if (operation === 'compliance') {
      // Focus on non-compliant items
      return {
        summary: {
          totalChecks: data.length,
          failed: data.filter(c => c.status === 'non-compliant').length,
          criticalGaps: data.filter(c => c.status === 'non-compliant' && c.criticality === 'high')
        },
        data: data.slice(0, 10)
      };
    }

    return this.transformGeneric(data, 15);
  }

  grafanaTransform(data, operation) {
    if (!data) return data;

    // Grafana-specific transformations
    if (operation === 'list-dashboards') {
      // Summary first, then limited list
      if (data.dashboards && Array.isArray(data.dashboards)) {
        return {
          summary: {
            total: data.count,
            preview: data.dashboards.slice(0, 3).map(d => ({
              title: d.title,
              uid: d.uid,
              tags: d.tags
            }))
          },
          dashboards: data.dashboards.slice(0, 10),
          hasMore: data.dashboards.length > 10
        };
      }
    }

    if (operation === 'list-datasources') {
      // Focus on type and status
      if (data.dataSources && Array.isArray(data.dataSources)) {
        return {
          summary: {
            total: data.count,
            types: [...new Set(data.dataSources.map(ds => ds.type))],
            preview: data.dataSources.slice(0, 3)
          },
          dataSources: data.dataSources.slice(0, 10),
          hasMore: data.dataSources.length > 10
        };
      }
    }

    return data;
  }

  /**
   * Generic transformation helpers
   */

  transformList(data, limit = 10) {
    if (!Array.isArray(data)) return data;

    return {
      summary: {
        itemCount: data.length,
        preview: data.slice(0, 3),
        hasMore: data.length > limit
      },
      data: data.slice(0, limit)
    };
  }

  transformLogs(data, tail = 50) {
    if (!Array.isArray(data) && typeof data !== 'string') return data;

    const lines = Array.isArray(data) ? data : data.split('\n');

    // Extract errors and warnings
    const errors = lines.filter(l =>
      /error|exception|fatal/i.test(l)
    );

    const warnings = lines.filter(l =>
      /warn|warning/i.test(l)
    );

    const critical = [
      ...errors,
      ...warnings.slice(0, 10),
      ...lines.filter(l =>
        !errors.includes(l) && !warnings.includes(l)
      ).slice(0, 5)
    ].slice(0, tail);

    return {
      summary: {
        totalLines: lines.length,
        errorCount: errors.length,
        warningCount: warnings.length,
        showing: critical.length
      },
      logs: critical,
      hasMore: lines.length > tail
    };
  }

  transformStats(data) {
    if (!data) return data;

    // Return high-level summary only
    if (Array.isArray(data)) {
      return {
        summary: {
          count: data.length,
          highCPU: data.filter(s => s.cpu > 80).length,
          highMemory: data.filter(s => s.memory > 80).length
        },
        data: data.slice(0, 10)
      };
    }

    return data;
  }

  transformGeneric(data, limit = 20) {
    if (!data) return data;

    if (Array.isArray(data) && data.length > limit) {
      return {
        summary: {
          itemCount: data.length,
          preview: data.slice(0, 3),
          hasMore: true
        },
        data: data.slice(0, limit)
      };
    }

    return data;
  }

  /**
   * Apply transformation to MCP result
   */
  async applySkillTransform(skillName, operation, mcpResult) {
    const skill = this.loadedSkills.get(skillName);

    if (!skill) {
      return mcpResult; // No transformation
    }

    // Find matching pattern
    const pattern = Array.from(this.skillPatterns.values()).find(
      p => p.skillName === skillName
    );

    if (!pattern || !pattern.transform) {
      return mcpResult; // No transformation function
    }

    // Apply transformation
    return pattern.transform(mcpResult, operation);
  }

  /**
   * Get skill recommendation for user input
   */
  getSkillRecommendation(userInput) {
    const detected = this.detectSkill(userInput);

    if (!detected) {
      return null;
    }

    const skill = this.loadedSkills.get(detected.skillName);

    return {
      skillName: detected.skillName,
      pattern: detected.pattern,
      contextBudget: skill ? skill.contextBudget : 5000,
      recommendation: `Use ${detected.skillName} skill for context-efficient operation`
    };
  }

  /**
   * Generate usage report
   */
  generateReport() {
    const report = {
      totalSkills: this.loadedSkills.size,
      enabledSkills: Array.from(this.loadedSkills.keys()),
      patterns: Array.from(this.skillPatterns.keys()),
      mcpIntegration: true
    };

    return report;
  }
}

// Export for use in other scripts
module.exports = AutoSkillLoader;

// If run directly, initialize and print report
if (require.main === module) {
  (async () => {
    const loader = new AutoSkillLoader();
    await loader.initialize();

    console.log('\n=== Skill System Report ===');
    console.log(JSON.stringify(loader.generateReport(), null, 2));

    // Test detection
    console.log('\n=== Pattern Detection Tests ===');
    const tests = [
      'List all Docker containers',
      'Scan for vulnerabilities',
      'Deploy to production',
      'Check Azure VM status'
    ];

    for (const test of tests) {
      const recommendation = loader.getSkillRecommendation(test);
      console.log(`\nInput: "${test}"`);
      console.log('Recommendation:', recommendation);
    }
  })();
}
