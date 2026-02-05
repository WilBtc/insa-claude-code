#!/usr/bin/env node

/**
 * VPN Health Monitor Hook
 *
 * Runs periodically to check VPN health and alert on issues.
 * Can be triggered by Claude Code or run as a cron job.
 *
 * Usage:
 *   node ~/.claude/hooks/vpn-health-monitor.cjs [--alert-only]
 */

const VPNSkill = require('../skills/mcp-vpn/index.cjs');
const fs = require('fs');
const path = require('path');

class VPNHealthMonitor {
    constructor() {
        this.vpn = new VPNSkill();
        this.alertsFile = path.join(process.env.HOME, '.claude', 'logs', 'vpn-alerts.jsonl');
        this.lastCheckFile = path.join(process.env.HOME, '.claude', 'cache', 'vpn-last-check.json');
    }

    async run(options = {}) {
        const { alertOnly = false } = options;

        console.log('[VPN Monitor] Running health check...');

        try {
            const health = await this.vpn.healthCheck({ includeLatency: true });

            // Log result
            this.logHealth(health);

            // Check for alerts
            if (health.alerts && health.alerts.length > 0) {
                this.handleAlerts(health.alerts);
            }

            // Save last check
            this.saveLastCheck(health);

            if (!alertOnly) {
                this.printSummary(health);
            }

            return health;
        } catch (error) {
            console.error('[VPN Monitor] Error:', error.message);
            this.logAlert({
                level: 'critical',
                node: 'monitor',
                message: `Health check failed: ${error.message}`
            });
            return { success: false, error: error.message };
        }
    }

    logHealth(health) {
        const logDir = path.dirname(this.alertsFile);
        if (!fs.existsSync(logDir)) {
            fs.mkdirSync(logDir, { recursive: true });
        }

        const entry = {
            timestamp: new Date().toISOString(),
            health: health.health,
            online: health.summary?.online,
            offline: health.summary?.offline,
            alerts: health.alerts?.length || 0
        };

        fs.appendFileSync(
            path.join(logDir, 'vpn-health.jsonl'),
            JSON.stringify(entry) + '\n'
        );
    }

    handleAlerts(alerts) {
        for (const alert of alerts) {
            this.logAlert(alert);

            // Print to console
            const icon = alert.level === 'critical' ? '[!]' : '[~]';
            console.log(`${icon} ${alert.level.toUpperCase()}: ${alert.message}`);
        }
    }

    logAlert(alert) {
        const logDir = path.dirname(this.alertsFile);
        if (!fs.existsSync(logDir)) {
            fs.mkdirSync(logDir, { recursive: true });
        }

        const entry = {
            timestamp: new Date().toISOString(),
            ...alert
        };

        fs.appendFileSync(this.alertsFile, JSON.stringify(entry) + '\n');
    }

    saveLastCheck(health) {
        const cacheDir = path.dirname(this.lastCheckFile);
        if (!fs.existsSync(cacheDir)) {
            fs.mkdirSync(cacheDir, { recursive: true });
        }

        fs.writeFileSync(this.lastCheckFile, JSON.stringify({
            timestamp: new Date().toISOString(),
            health: health.health,
            summary: health.summary,
            nodes: health.nodes?.map(n => ({
                name: n.name,
                online: n.headscaleOnline || n.tailscaleOnline
            }))
        }, null, 2));
    }

    printSummary(health) {
        console.log('\n=== VPN Health Summary ===');
        console.log(`Status: ${health.health}`);
        console.log(`Online: ${health.summary?.online}/${health.summary?.total}`);
        console.log('\nNodes:');

        for (const node of health.nodes || []) {
            const status = (node.headscaleOnline || node.tailscaleOnline) ? '[*]' : '[ ]';
            const latency = node.latency || 'N/A';
            console.log(`  ${status} ${node.name.padEnd(20)} ${latency}`);
        }

        if (health.alerts?.length) {
            console.log(`\nAlerts: ${health.alerts.length}`);
        }
    }

    /**
     * Get status since last check
     */
    async getChanges() {
        try {
            const lastCheck = JSON.parse(fs.readFileSync(this.lastCheckFile, 'utf8'));
            const current = await this.vpn.healthCheck({ includeLatency: false });

            const changes = [];

            // Compare node states
            for (const node of current.nodes || []) {
                const lastNode = lastCheck.nodes?.find(n => n.name === node.name);
                const currentOnline = node.headscaleOnline || node.tailscaleOnline;
                const lastOnline = lastNode?.online;

                if (lastOnline !== undefined && lastOnline !== currentOnline) {
                    changes.push({
                        node: node.name,
                        change: currentOnline ? 'came_online' : 'went_offline',
                        timestamp: new Date().toISOString()
                    });
                }
            }

            return {
                lastCheck: lastCheck.timestamp,
                currentHealth: current.health,
                changes
            };
        } catch {
            return { changes: [], error: 'No previous check data' };
        }
    }
}

// CLI execution
if (require.main === module) {
    const args = process.argv.slice(2);
    const alertOnly = args.includes('--alert-only');

    const monitor = new VPNHealthMonitor();

    if (args.includes('--changes')) {
        monitor.getChanges().then(r => console.log(JSON.stringify(r, null, 2)));
    } else {
        monitor.run({ alertOnly });
    }
}

module.exports = VPNHealthMonitor;
