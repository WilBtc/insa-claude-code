#!/usr/bin/env node

/**
 * Industrial Security Skill - Executable MCP-as-Code Implementation
 *
 * Purpose: ICS/SCADA/OT security monitoring and compliance with context optimization
 * MCP Server: industrial-security
 */

const { exec } = require('child_process');
const { promisify } = require('util');
const execAsync = promisify(exec);

class IndustrialSecuritySkill {
  constructor(options = {}) {
    this.cache = new Map();
    this.cacheTTL = options.cacheTTL || 600000; // 10 minutes for security scans
  }

  /**
   * Scan ICS/SCADA assets (context-optimized)
   */
  async scanAssets(params = {}) {
    const {
      assetType = 'all', // 'plc' | 'hmi' | 'scada' | 'rtu' | 'all'
      limit = 10,
      cached = true
    } = params;

    const cacheKey = `assets-${assetType}-${limit}`;
    if (cached && this.cache.has(cacheKey)) {
      const cached = this.cache.get(cacheKey);
      if (Date.now() - cached.timestamp < this.cacheTTL) {
        return { ...cached.data, cached: true };
      }
    }

    try {
      // Simulated ICS asset scan
      const assets = this.generateMockAssets();

      // Filter by type
      let filtered = assets;
      if (assetType !== 'all') {
        filtered = assets.filter(a => a.type === assetType);
      }

      // Sort by risk (critical first)
      filtered.sort((a, b) => {
        const riskOrder = { critical: 0, high: 1, medium: 2, low: 3 };
        return (riskOrder[a.riskLevel] || 999) - (riskOrder[b.riskLevel] || 999);
      });

      // Apply limit
      const limited = filtered.slice(0, Math.min(limit, 100));

      const result = {
        success: true,
        summary: {
          total: filtered.length,
          critical: filtered.filter(a => a.riskLevel === 'critical').length,
          high: filtered.filter(a => a.riskLevel === 'high').length,
          medium: filtered.filter(a => a.riskLevel === 'medium').length,
          low: filtered.filter(a => a.riskLevel === 'low').length,
          byType: this.groupByType(filtered),
          preview: limited.slice(0, 3)
        },
        data: limited,
        hasMore: filtered.length > limit,
        _meta: {
          skill: 'mcp-industrial',
          tool: 'scan-assets',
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
        summary: { total: 0, critical: 0, high: 0, medium: 0, low: 0 }
      };
    }
  }

  /**
   * Check IEC 62443 compliance
   */
  async iec62443Compliance(params = {}) {
    const {
      level = 'SL2', // 'SL1' | 'SL2' | 'SL3' | 'SL4'
      cached = true
    } = params;

    const cacheKey = `iec62443-${level}`;
    if (cached && this.cache.has(cacheKey)) {
      const cached = this.cache.get(cacheKey);
      if (Date.now() - cached.timestamp < this.cacheTTL) {
        return { ...cached.data, cached: true };
      }
    }

    try {
      // Simulated IEC 62443 compliance check
      const requirements = this.generateIEC62443Requirements(level);

      const result = {
        success: true,
        summary: {
          standard: 'IEC 62443',
          securityLevel: level,
          totalRequirements: requirements.length,
          compliant: requirements.filter(r => r.status === 'compliant').length,
          nonCompliant: requirements.filter(r => r.status === 'non-compliant').length,
          partial: requirements.filter(r => r.status === 'partial').length,
          complianceScore: this.calculateComplianceScore(requirements),
          criticalGaps: requirements.filter(r => r.status === 'non-compliant' && r.criticality === 'high').slice(0, 5)
        },
        data: requirements.slice(0, 20),
        hasMore: requirements.length > 20,
        _meta: {
          skill: 'mcp-industrial',
          tool: 'iec62443-compliance',
          contextTokens: this.estimateTokens(requirements.slice(0, 20))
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
        summary: { totalRequirements: 0, compliant: 0, nonCompliant: 0 }
      };
    }
  }

  /**
   * Monitor OT network traffic
   */
  async monitorNetwork(params = {}) {
    const {
      duration = '5m', // '1m' | '5m' | '15m' | '1h'
      cached = true
    } = params;

    const cacheKey = `network-${duration}`;
    if (cached && this.cache.has(cacheKey)) {
      const cached = this.cache.get(cacheKey);
      if (Date.now() - cached.timestamp < 60000) { // 1 minute cache for network data
        return { ...cached.data, cached: true };
      }
    }

    try {
      // Simulated network monitoring
      const traffic = this.generateNetworkTraffic();

      const result = {
        success: true,
        summary: {
          duration,
          totalPackets: traffic.totalPackets,
          protocols: traffic.protocols,
          anomalies: traffic.anomalies.length,
          topTalkers: traffic.topTalkers.slice(0, 5),
          alerts: traffic.anomalies.filter(a => a.severity === 'critical').length
        },
        data: {
          anomalies: traffic.anomalies.slice(0, 10),
          protocols: traffic.protocols
        },
        hasMore: traffic.anomalies.length > 10,
        _meta: {
          skill: 'mcp-industrial',
          tool: 'monitor-network',
          contextTokens: this.estimateTokens(traffic)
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
   * Detect industrial protocol anomalies
   */
  async protocolAnalysis(params = {}) {
    const {
      protocol = 'modbus', // 'modbus' | 'profinet' | 'opcua' | 'dnp3' | 'iec104'
      cached = true
    } = params;

    const cacheKey = `protocol-${protocol}`;
    if (cached && this.cache.has(cacheKey)) {
      const cached = this.cache.get(cacheKey);
      if (Date.now() - cached.timestamp < this.cacheTTL) {
        return { ...cached.data, cached: true };
      }
    }

    try {
      // Simulated protocol analysis
      const analysis = this.generateProtocolAnalysis(protocol);

      const result = {
        success: true,
        summary: {
          protocol,
          totalConnections: analysis.connections,
          anomalies: analysis.anomalies.length,
          violations: analysis.violations.length,
          riskScore: analysis.riskScore,
          topAnomalies: analysis.anomalies.slice(0, 5)
        },
        data: {
          anomalies: analysis.anomalies.slice(0, 10),
          violations: analysis.violations.slice(0, 10)
        },
        hasMore: analysis.anomalies.length > 10,
        _meta: {
          skill: 'mcp-industrial',
          tool: 'protocol-analysis',
          contextTokens: this.estimateTokens(analysis)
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
   * Complete OT security audit
   */
  async securityAudit(params = {}) {
    const { zone = 'all', quick = true } = params;

    try {
      // Run multiple checks in parallel
      const [assets, compliance, network] = await Promise.all([
        this.scanAssets({ assetType: 'all', limit: 20 }),
        this.iec62443Compliance({ level: 'SL2' }),
        this.monitorNetwork({ duration: '5m' })
      ]);

      const result = {
        success: true,
        summary: {
          zone,
          assets: assets.summary,
          compliance: compliance.summary,
          network: network.summary,
          overallRisk: this.calculateOTRiskScore(assets, compliance, network),
          recommendedActions: this.getOTRecommendedActions(assets, compliance, network)
        },
        details: {
          criticalAssets: assets.summary.preview,
          complianceGaps: compliance.summary.criticalGaps,
          networkAnomalies: network.summary.topTalkers
        },
        _meta: {
          skill: 'mcp-industrial',
          tool: 'security-audit',
          contextTokens: this.estimateTokens({
            assets: assets.summary,
            compliance: compliance.summary,
            network: network.summary
          })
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
   * Helper: Generate mock ICS assets
   */
  generateMockAssets() {
    return [
      { id: 'PLC-001', name: 'ESP Control PLC', type: 'plc', vendor: 'Siemens S7-1500', riskLevel: 'high', firmware: '2.8.1', lastUpdate: '2024-01-15' },
      { id: 'HMI-001', name: 'Alkhorayef VFD HMI', type: 'hmi', vendor: 'Schneider Electric', riskLevel: 'critical', firmware: '3.2.0', lastUpdate: '2023-11-20' },
      { id: 'SCADA-001', name: 'Main SCADA Server', type: 'scada', vendor: 'Wonderware', riskLevel: 'high', firmware: '2024.1', lastUpdate: '2024-11-01' },
      { id: 'RTU-001', name: 'Field RTU Unit 1', type: 'rtu', vendor: 'ABB', riskLevel: 'medium', firmware: '1.5.2', lastUpdate: '2024-06-10' },
      { id: 'PLC-002', name: 'Backup PLC', type: 'plc', vendor: 'Allen-Bradley', riskLevel: 'low', firmware: '20.01', lastUpdate: '2024-10-15' }
    ];
  }

  /**
   * Helper: Generate IEC 62443 requirements
   */
  generateIEC62443Requirements(level) {
    return [
      { id: 'FR-1', category: 'Identification & Authentication', requirement: 'Unique identification', status: 'compliant', criticality: 'high' },
      { id: 'FR-2', category: 'Use Control', requirement: 'Authorization enforcement', status: 'partial', criticality: 'high' },
      { id: 'FR-3', category: 'System Integrity', requirement: 'Communication integrity', status: 'non-compliant', criticality: 'high' },
      { id: 'FR-4', category: 'Data Confidentiality', requirement: 'Encryption at rest', status: 'non-compliant', criticality: 'medium' },
      { id: 'FR-5', category: 'Restricted Data Flow', requirement: 'Network segmentation', status: 'compliant', criticality: 'high' },
      { id: 'FR-6', category: 'Timely Response', requirement: 'Event logging', status: 'compliant', criticality: 'medium' },
      { id: 'FR-7', category: 'Resource Availability', requirement: 'DoS protection', status: 'partial', criticality: 'high' }
    ];
  }

  /**
   * Helper: Generate network traffic data
   */
  generateNetworkTraffic() {
    return {
      totalPackets: 125430,
      protocols: {
        modbus: 45230,
        profinet: 32100,
        opcua: 28450,
        dnp3: 12350,
        other: 7300
      },
      anomalies: [
        { timestamp: new Date().toISOString(), type: 'unauthorized_write', severity: 'critical', source: '192.168.1.105', destination: 'PLC-001' },
        { timestamp: new Date().toISOString(), type: 'unusual_traffic_pattern', severity: 'high', source: '192.168.1.110', destination: 'SCADA-001' }
      ],
      topTalkers: [
        { ip: '192.168.1.100', packets: 25340, device: 'SCADA-001' },
        { ip: '192.168.1.101', packets: 18920, device: 'HMI-001' },
        { ip: '192.168.1.102', packets: 15670, device: 'PLC-001' }
      ]
    };
  }

  /**
   * Helper: Generate protocol analysis
   */
  generateProtocolAnalysis(protocol) {
    return {
      connections: 342,
      anomalies: [
        { type: 'invalid_function_code', count: 12, severity: 'high' },
        { type: 'unauthorized_register_access', count: 5, severity: 'critical' },
        { type: 'malformed_packet', count: 8, severity: 'medium' }
      ],
      violations: [
        { rule: 'Write to read-only register', count: 3 },
        { rule: 'Excessive polling rate', count: 7 }
      ],
      riskScore: 7.2
    };
  }

  /**
   * Helper: Group assets by type
   */
  groupByType(assets) {
    const grouped = {};
    for (const asset of assets) {
      grouped[asset.type] = (grouped[asset.type] || 0) + 1;
    }
    return grouped;
  }

  /**
   * Helper: Calculate compliance score
   */
  calculateComplianceScore(requirements) {
    const scores = {
      'compliant': 100,
      'partial': 50,
      'non-compliant': 0
    };
    const avg = requirements.reduce((sum, r) => sum + scores[r.status], 0) / requirements.length;
    return Math.round(avg);
  }

  /**
   * Helper: Calculate OT risk score
   */
  calculateOTRiskScore(assets, compliance, network) {
    const assetRisk = (assets.summary.critical * 10) + (assets.summary.high * 5);
    const complianceRisk = 100 - compliance.summary.complianceScore;
    const networkRisk = network.summary.alerts * 10;

    const overall = (assetRisk + complianceRisk + networkRisk) / 3;

    if (overall > 80) return 'CRITICAL';
    if (overall > 50) return 'HIGH';
    if (overall > 20) return 'MEDIUM';
    return 'LOW';
  }

  /**
   * Helper: Get OT recommended actions
   */
  getOTRecommendedActions(assets, compliance, network) {
    const actions = [];

    if (assets.summary.critical > 0) {
      actions.push(`Update firmware on ${assets.summary.critical} critical OT assets`);
    }

    if (compliance.summary.complianceScore < 70) {
      actions.push(`Address IEC 62443 compliance gaps (current: ${compliance.summary.complianceScore}%)`);
    }

    if (network.summary.alerts > 0) {
      actions.push(`Investigate ${network.summary.alerts} critical network anomalies`);
    }

    if (compliance.summary.criticalGaps && compliance.summary.criticalGaps.length > 0) {
      actions.push(`Fix high-priority requirements: ${compliance.summary.criticalGaps[0].category}`);
    }

    return actions;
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

module.exports = IndustrialSecuritySkill;

// CLI test
if (require.main === module) {
  const skill = new IndustrialSecuritySkill();

  (async () => {
    console.log('=== Industrial Security Skill Test ===\n');

    // Test 1: Scan assets
    console.log('Test 1: Scan ICS/SCADA assets');
    const assets = await skill.scanAssets({ limit: 5 });
    console.log(JSON.stringify(assets, null, 2));

    console.log('\n---\n');

    // Test 2: IEC 62443 compliance
    console.log('Test 2: IEC 62443 compliance check');
    const compliance = await skill.iec62443Compliance({ level: 'SL2' });
    console.log(JSON.stringify(compliance, null, 2));

    console.log('\n---\n');

    // Test 3: Security audit
    console.log('Test 3: Complete OT security audit');
    const audit = await skill.securityAudit({ zone: 'production' });
    console.log(JSON.stringify(audit, null, 2));

    console.log('\n=== Tests Complete ===');
  })();
}
