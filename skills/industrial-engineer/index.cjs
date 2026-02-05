/**
 * Industrial Engineer Skill
 * OT/ICS, process optimization, and industrial security
 *
 * @version 1.0.0
 * @author INSA Automation Corp
 */

class IndustrialEngineerSkill {
    constructor() {
        this.name = 'industrial-engineer';
        this.version = '1.0.0';
        this.cacheEnabled = true;
        this.cacheTTL = 600;
    }

    async initialize() {
        return { success: true, skill: this.name, version: this.version };
    }

    /**
     * IEC 62443 Compliance Assessment
     */
    async iec62443Assessment({ targetLevel = 'SL2', currentControls = [] }) {
        const requirements = this._getIEC62443Requirements(targetLevel);
        const results = [];

        for (const req of requirements) {
            const implemented = currentControls.some(c =>
                c.id === req.id || c.category === req.category
            );
            results.push({
                ...req,
                status: implemented ? 'IMPLEMENTED' : 'GAP',
                priority: req.priority || 'medium'
            });
        }

        const gaps = results.filter(r => r.status === 'GAP');
        const compliance = ((results.length - gaps.length) / results.length) * 100;

        return {
            targetLevel,
            totalRequirements: results.length,
            implemented: results.length - gaps.length,
            gaps: gaps.length,
            compliancePercentage: compliance.toFixed(1),
            status: compliance >= 90 ? 'COMPLIANT' : compliance >= 70 ? 'PARTIAL' : 'NON_COMPLIANT',
            requirements: results,
            remediationPlan: this._generateRemediationPlan(gaps)
        };
    }

    /**
     * Zone and Conduit Model Design
     */
    async designZoneConduit({ assets = [], dataFlows = [] }) {
        const zones = this._identifyZones(assets);
        const conduits = this._identifyConduits(dataFlows, zones);

        return {
            zones: zones.map(z => ({
                name: z.name,
                securityLevel: z.securityLevel,
                assets: z.assets,
                description: z.description
            })),
            conduits: conduits.map(c => ({
                name: c.name,
                sourceZone: c.source,
                destZone: c.dest,
                protocols: c.protocols,
                securityControls: c.controls
            })),
            networkDiagram: this._generateNetworkDiagram(zones, conduits),
            recommendations: this._zoneRecommendations(zones, conduits)
        };
    }

    /**
     * PID Tuning Helper
     */
    async pidTuning({ processData = {}, method = 'ziegler-nichols' }) {
        const { Ku, Tu, tau, delay, gain } = processData;

        let params;
        if (method === 'ziegler-nichols' && Ku && Tu) {
            params = this._zieglerNicholsTuning(Ku, Tu);
        } else if (method === 'cohen-coon' && tau && delay && gain) {
            params = this._cohenCoonTuning(tau, delay, gain);
        } else if (method === 'lambda' && tau && delay) {
            params = this._lambdaTuning(tau, delay);
        } else {
            params = this._defaultPID();
        }

        return {
            method,
            processData,
            pidParameters: params,
            implementationCode: {
                structuredText: this._generateSTCode(params),
                python: this._generatePythonPID(params)
            },
            tuningTips: this._getTuningTips(method)
        };
    }

    /**
     * OEE Calculator
     */
    async calculateOEE({ plannedTime, runTime, idealCycleTime, totalCount, goodCount }) {
        const availability = runTime / plannedTime;
        const performance = (idealCycleTime * totalCount) / runTime;
        const quality = goodCount / totalCount;
        const oee = availability * performance * quality;

        const worldClass = {
            availability: 0.90,
            performance: 0.95,
            quality: 0.99,
            oee: 0.85
        };

        return {
            metrics: {
                availability: {
                    value: (availability * 100).toFixed(1) + '%',
                    worldClass: '90%',
                    gap: ((worldClass.availability - availability) * 100).toFixed(1) + '%'
                },
                performance: {
                    value: (performance * 100).toFixed(1) + '%',
                    worldClass: '95%',
                    gap: ((worldClass.performance - performance) * 100).toFixed(1) + '%'
                },
                quality: {
                    value: (quality * 100).toFixed(1) + '%',
                    worldClass: '99%',
                    gap: ((worldClass.quality - quality) * 100).toFixed(1) + '%'
                },
                oee: {
                    value: (oee * 100).toFixed(1) + '%',
                    worldClass: '85%',
                    gap: ((worldClass.oee - oee) * 100).toFixed(1) + '%'
                }
            },
            rating: oee >= 0.85 ? 'WORLD_CLASS' : oee >= 0.65 ? 'GOOD' : oee >= 0.40 ? 'TYPICAL' : 'LOW',
            losses: this._calculateLosses(plannedTime, runTime, idealCycleTime, totalCount, goodCount),
            improvements: this._suggestOEEImprovements(availability, performance, quality)
        };
    }

    /**
     * Asset Inventory for OT
     */
    async assetInventory({ assets = [], limit = 50 }) {
        const categorized = {
            level0: [], // Physical process
            level1: [], // Basic control (PLCs, RTUs)
            level2: [], // Area supervisory (HMI, SCADA)
            level3: [], // Site operations (Historians, MES)
            level4: [], // Enterprise (ERP, Business)
            level5: []  // DMZ/Enterprise network
        };

        for (const asset of assets) {
            const level = this._determineLevel(asset);
            categorized[`level${level}`].push({
                ...asset,
                purdueLevel: level,
                criticality: this._assessCriticality(asset),
                vulnerabilityScore: this._assessVulnerability(asset)
            });
        }

        const summary = {
            total: assets.length,
            byLevel: Object.entries(categorized).map(([level, items]) => ({
                level,
                count: items.length
            })),
            criticalAssets: assets.filter(a => this._assessCriticality(a) === 'CRITICAL').length,
            highRiskAssets: assets.filter(a => this._assessVulnerability(a) > 7).length
        };

        return {
            summary,
            inventory: categorized,
            recommendations: this._assetRecommendations(categorized)
        };
    }

    /**
     * Modbus Register Map Generator
     */
    async generateModbusMap({ variables = [] }) {
        let address = 0;
        const registerMap = [];

        for (const v of variables) {
            const size = this._getModbusSize(v.type);
            registerMap.push({
                name: v.name,
                address,
                size,
                type: v.type,
                access: v.access || 'RO',
                unit: v.unit || '',
                scale: v.scale || 1,
                description: v.description || ''
            });
            address += size;
        }

        return {
            totalRegisters: address,
            map: registerMap,
            documentation: this._generateModbusDoc(registerMap),
            pythonClient: this._generatePyModbusClient(registerMap)
        };
    }

    /**
     * FMEA Analysis
     */
    async fmeaAnalysis({ components = [] }) {
        const analysis = [];

        for (const component of components) {
            const failureModes = this._identifyFailureModes(component);
            for (const mode of failureModes) {
                const rpn = mode.severity * mode.occurrence * mode.detection;
                analysis.push({
                    component: component.name,
                    failureMode: mode.mode,
                    effect: mode.effect,
                    cause: mode.cause,
                    severity: mode.severity,
                    occurrence: mode.occurrence,
                    detection: mode.detection,
                    rpn,
                    riskLevel: rpn > 200 ? 'HIGH' : rpn > 100 ? 'MEDIUM' : 'LOW',
                    recommendedAction: mode.action
                });
            }
        }

        // Sort by RPN
        analysis.sort((a, b) => b.rpn - a.rpn);

        return {
            totalComponents: components.length,
            totalFailureModes: analysis.length,
            highRisk: analysis.filter(a => a.riskLevel === 'HIGH').length,
            analysis: analysis.slice(0, 20), // Top 20 by RPN
            summary: this._fmeaSummary(analysis)
        };
    }

    // Private helper methods
    _getIEC62443Requirements(level) {
        const baseReqs = [
            { id: 'FR1', category: 'IAC', name: 'Identification and Authentication Control', priority: 'critical' },
            { id: 'FR2', category: 'UC', name: 'Use Control', priority: 'high' },
            { id: 'FR3', category: 'SI', name: 'System Integrity', priority: 'high' },
            { id: 'FR4', category: 'DC', name: 'Data Confidentiality', priority: 'high' },
            { id: 'FR5', category: 'RDF', name: 'Restricted Data Flow', priority: 'critical' },
            { id: 'FR6', category: 'TRE', name: 'Timely Response to Events', priority: 'high' },
            { id: 'FR7', category: 'RA', name: 'Resource Availability', priority: 'high' }
        ];

        if (level === 'SL3' || level === 'SL4') {
            baseReqs.push(
                { id: 'FR1-E', category: 'IAC', name: 'Multi-factor Authentication', priority: 'critical' },
                { id: 'FR4-E', category: 'DC', name: 'Encryption at Rest', priority: 'critical' }
            );
        }

        return baseReqs;
    }

    _generateRemediationPlan(gaps) {
        return gaps.map(g => ({
            requirement: g.id,
            action: `Implement ${g.name}`,
            priority: g.priority,
            estimatedEffort: g.priority === 'critical' ? 'HIGH' : 'MEDIUM'
        }));
    }

    _identifyZones(assets) {
        const zones = [
            { name: 'Enterprise', securityLevel: 'SL1', assets: [], description: 'Business systems' },
            { name: 'DMZ', securityLevel: 'SL2', assets: [], description: 'Data exchange zone' },
            { name: 'Operations', securityLevel: 'SL2', assets: [], description: 'SCADA/HMI systems' },
            { name: 'Control', securityLevel: 'SL3', assets: [], description: 'PLCs and controllers' },
            { name: 'Field', securityLevel: 'SL3', assets: [], description: 'Sensors and actuators' }
        ];

        for (const asset of assets) {
            const zone = this._determineZone(asset);
            const zoneObj = zones.find(z => z.name === zone);
            if (zoneObj) zoneObj.assets.push(asset.name);
        }

        return zones;
    }

    _determineZone(asset) {
        const type = (asset.type || '').toLowerCase();
        if (type.includes('erp') || type.includes('email')) return 'Enterprise';
        if (type.includes('historian') || type.includes('jump')) return 'DMZ';
        if (type.includes('scada') || type.includes('hmi')) return 'Operations';
        if (type.includes('plc') || type.includes('rtu')) return 'Control';
        return 'Field';
    }

    _identifyConduits(dataFlows, zones) {
        return dataFlows.map(flow => ({
            name: `${flow.source}-to-${flow.dest}`,
            source: flow.source,
            dest: flow.dest,
            protocols: flow.protocols || ['TCP/IP'],
            controls: ['Firewall', 'IDS/IPS']
        }));
    }

    _generateNetworkDiagram(zones, conduits) {
        let diagram = 'Network Architecture (Purdue Model):\n\n';
        diagram += '┌─────────────────────────────────────┐\n';
        diagram += '│         ENTERPRISE ZONE             │\n';
        diagram += '│    (ERP, Email, Business Apps)      │\n';
        diagram += '└─────────────┬───────────────────────┘\n';
        diagram += '              │ Firewall\n';
        diagram += '┌─────────────┴───────────────────────┐\n';
        diagram += '│              DMZ                     │\n';
        diagram += '│    (Historian, Jump Server)         │\n';
        diagram += '└─────────────┬───────────────────────┘\n';
        diagram += '              │ Firewall\n';
        diagram += '┌─────────────┴───────────────────────┐\n';
        diagram += '│         OPERATIONS ZONE             │\n';
        diagram += '│       (SCADA, HMI, Eng WS)          │\n';
        diagram += '└─────────────┬───────────────────────┘\n';
        diagram += '              │ Firewall\n';
        diagram += '┌─────────────┴───────────────────────┐\n';
        diagram += '│          CONTROL ZONE               │\n';
        diagram += '│        (PLCs, RTUs, DCS)            │\n';
        diagram += '└─────────────┬───────────────────────┘\n';
        diagram += '              │\n';
        diagram += '┌─────────────┴───────────────────────┐\n';
        diagram += '│           FIELD ZONE                │\n';
        diagram += '│    (Sensors, Actuators, I/O)        │\n';
        diagram += '└─────────────────────────────────────┘\n';
        return diagram;
    }

    _zoneRecommendations(zones, conduits) {
        return [
            'Implement firewalls between all zones',
            'Deploy IDS/IPS at zone boundaries',
            'Use data diodes for critical flows',
            'Enable logging on all conduits',
            'Regular vulnerability assessments'
        ];
    }

    _zieglerNicholsTuning(Ku, Tu) {
        return {
            P: { Kp: 0.5 * Ku, Ki: 0, Kd: 0 },
            PI: { Kp: 0.45 * Ku, Ki: (0.54 * Ku) / Tu, Kd: 0 },
            PID: { Kp: 0.6 * Ku, Ki: (1.2 * Ku) / Tu, Kd: (0.075 * Ku * Tu) }
        };
    }

    _cohenCoonTuning(tau, delay, gain) {
        const ratio = delay / tau;
        return {
            PID: {
                Kp: (1.35 / gain) * (tau / delay + 0.185),
                Ki: (2.5 - 2 * ratio) * delay,
                Kd: (0.37 * delay) / (1 - 0.81 * ratio)
            }
        };
    }

    _lambdaTuning(tau, delay, lambda = null) {
        lambda = lambda || Math.max(0.25 * tau, 0.2);
        return {
            PID: {
                Kp: tau / lambda,
                Ki: tau,
                Kd: 0
            }
        };
    }

    _defaultPID() {
        return { PID: { Kp: 1.0, Ki: 0.1, Kd: 0.05 } };
    }

    _generateSTCode(params) {
        const pid = params.PID || params;
        return `// Structured Text PID Controller
VAR
    PV : REAL;           // Process Variable
    SP : REAL;           // Setpoint
    CV : REAL;           // Control Variable
    Error : REAL;
    Integral : REAL;
    Derivative : REAL;
    LastError : REAL;
    Kp : REAL := ${pid.Kp.toFixed(4)};
    Ki : REAL := ${pid.Ki.toFixed(4)};
    Kd : REAL := ${pid.Kd.toFixed(4)};
    dt : REAL := 0.1;    // Sample time
END_VAR

Error := SP - PV;
Integral := Integral + (Error * dt);
Derivative := (Error - LastError) / dt;
CV := (Kp * Error) + (Ki * Integral) + (Kd * Derivative);
LastError := Error;

// Output limiting
IF CV > 100.0 THEN CV := 100.0; END_IF;
IF CV < 0.0 THEN CV := 0.0; END_IF;`;
    }

    _generatePythonPID(params) {
        const pid = params.PID || params;
        return `class PIDController:
    def __init__(self):
        self.Kp = ${pid.Kp.toFixed(4)}
        self.Ki = ${pid.Ki.toFixed(4)}
        self.Kd = ${pid.Kd.toFixed(4)}
        self.integral = 0
        self.last_error = 0

    def compute(self, setpoint, process_variable, dt=0.1):
        error = setpoint - process_variable
        self.integral += error * dt
        derivative = (error - self.last_error) / dt
        output = (self.Kp * error) + (self.Ki * self.integral) + (self.Kd * derivative)
        self.last_error = error
        return max(0, min(100, output))  # Clamp output`;
    }

    _getTuningTips(method) {
        return [
            'Start with conservative gains and increase gradually',
            'Test with small setpoint changes first',
            'Monitor for oscillation and overshoot',
            'Consider anti-windup for integral term',
            `${method} method works best for first-order plus dead time processes`
        ];
    }

    _calculateLosses(plannedTime, runTime, idealCycleTime, totalCount, goodCount) {
        const downtime = plannedTime - runTime;
        const speedLoss = runTime - (idealCycleTime * totalCount);
        const qualityLoss = totalCount - goodCount;
        return {
            availability: { type: 'Downtime', value: downtime, unit: 'minutes' },
            performance: { type: 'Speed Loss', value: speedLoss, unit: 'minutes' },
            quality: { type: 'Defects', value: qualityLoss, unit: 'units' }
        };
    }

    _suggestOEEImprovements(availability, performance, quality) {
        const improvements = [];
        if (availability < 0.90) {
            improvements.push('Reduce unplanned downtime with predictive maintenance');
            improvements.push('Optimize changeover times (SMED)');
        }
        if (performance < 0.95) {
            improvements.push('Identify and eliminate minor stoppages');
            improvements.push('Optimize cycle times');
        }
        if (quality < 0.99) {
            improvements.push('Implement SPC for real-time quality monitoring');
            improvements.push('Root cause analysis for defects');
        }
        return improvements;
    }

    _determineLevel(asset) {
        const type = (asset.type || '').toLowerCase();
        if (type.includes('sensor') || type.includes('actuator')) return 0;
        if (type.includes('plc') || type.includes('rtu')) return 1;
        if (type.includes('scada') || type.includes('hmi')) return 2;
        if (type.includes('historian') || type.includes('mes')) return 3;
        if (type.includes('erp') || type.includes('business')) return 4;
        return 5;
    }

    _assessCriticality(asset) {
        if (asset.safety || asset.critical) return 'CRITICAL';
        if (asset.type?.includes('plc') || asset.type?.includes('safety')) return 'CRITICAL';
        return 'STANDARD';
    }

    _assessVulnerability(asset) {
        let score = 5;
        if (!asset.patched) score += 2;
        if (asset.age > 10) score += 2;
        if (asset.internetExposed) score += 3;
        return Math.min(10, score);
    }

    _assetRecommendations(categorized) {
        return [
            'Prioritize patching for Level 2-3 assets',
            'Implement network segmentation between levels',
            'Deploy monitoring at all zone boundaries',
            'Regular vulnerability scanning of IT/OT assets'
        ];
    }

    _getModbusSize(type) {
        const sizes = { 'INT16': 1, 'UINT16': 1, 'INT32': 2, 'UINT32': 2, 'FLOAT': 2, 'BOOL': 1 };
        return sizes[type] || 1;
    }

    _generateModbusDoc(map) {
        let doc = '# Modbus Register Map\n\n| Address | Name | Type | Access | Unit | Description |\n|---------|------|------|--------|------|-------------|\n';
        for (const r of map) {
            doc += `| ${r.address} | ${r.name} | ${r.type} | ${r.access} | ${r.unit} | ${r.description} |\n`;
        }
        return doc;
    }

    _generatePyModbusClient(map) {
        return `from pymodbus.client import ModbusTcpClient

client = ModbusTcpClient('192.168.1.100', port=502)
client.connect()

# Read registers
${map.slice(0, 5).map(r => `# ${r.name}\nresult = client.read_holding_registers(${r.address}, ${r.size})`).join('\n')}

client.close()`;
    }

    _identifyFailureModes(component) {
        const defaultModes = [
            { mode: 'Complete failure', severity: 8, occurrence: 3, detection: 5, effect: 'System shutdown', cause: 'Wear/fatigue', action: 'Preventive maintenance' },
            { mode: 'Degraded performance', severity: 5, occurrence: 5, detection: 4, effect: 'Reduced output', cause: 'Contamination', action: 'Regular inspection' },
            { mode: 'Intermittent operation', severity: 6, occurrence: 4, detection: 6, effect: 'Unreliable output', cause: 'Loose connection', action: 'Connection check' }
        ];
        return component.failureModes || defaultModes;
    }

    _fmeaSummary(analysis) {
        return {
            averageRPN: (analysis.reduce((sum, a) => sum + a.rpn, 0) / analysis.length).toFixed(0),
            topRisks: analysis.slice(0, 3).map(a => a.component + ': ' + a.failureMode)
        };
    }
}

module.exports = IndustrialEngineerSkill;
