#!/usr/bin/env node
/**
 * INSA VPN Health Monitor Hook
 *
 * Monitors INSA VPN health and triggers alerts/auto-healing.
 * Integrates with the insa-vpn skill system.
 *
 * Usage:
 *   node ~/.claude/hooks/insa-vpn-monitor.cjs [command]
 *
 * Commands:
 *   health     - Full health check (default)
 *   quick      - Quick status check
 *   heal       - Auto-heal issues
 *   heal-dry   - Preview auto-heal
 *   alert      - Check for alerts only
 *   watch      - Continuous monitoring
 *
 * @version 1.0.0
 * @author Claude Code AI
 */

const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

// Import INSA VPN skill and hooks
const InsaVpnSkill = require('../skills/insa-vpn/index.cjs');
const InsaVpnHooks = require('../skills/insa-vpn/hooks.cjs');

// Configuration
const LOG_DIR = path.join(process.env.HOME, '.claude', 'logs');
const CACHE_DIR = path.join(process.env.HOME, '.claude', 'cache');
const ALERTS_FILE = path.join(LOG_DIR, 'insa-vpn-alerts.jsonl');
const HEALTH_LOG = path.join(LOG_DIR, 'insa-vpn-health.jsonl');
const LAST_CHECK_FILE = path.join(CACHE_DIR, 'insa-vpn-last-check.json');

// Ensure directories exist
[LOG_DIR, CACHE_DIR].forEach(dir => {
    if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
    }
});

class InsaVpnMonitor {
    constructor() {
        this.vpn = new InsaVpnSkill();
    }

    /**
     * Full health check with logging
     */
    async health() {
        console.log('[INSA VPN Monitor] Running full health check...');

        const health = InsaVpnHooks.healthCheck();

        // Log health status
        this.logHealth(health);

        // Save last check
        this.saveLastCheck(health);

        // Handle alerts
        if (health.alerts && health.alerts.length > 0) {
            this.handleAlerts(health.alerts);
        }

        // Print summary
        this.printSummary(health);

        return health;
    }

    /**
     * Quick status check (minimal output)
     */
    async quick() {
        const daemon = this.vpn.daemonStatus();
        const tunnel = this.vpn.tunnelStatus();
        const peers = this.vpn.meshPeers();

        const online = peers.peers?.filter(p => p.state === 'Connected').length || 0;
        const total = peers.peers?.length || 0;

        const status = {
            daemon: daemon.running ? 'up' : 'down',
            tunnel: tunnel.state || 'unknown',
            peers: `${online}/${total}`,
            healthy: daemon.running && tunnel.state === 'Up' && online === total,
        };

        console.log(`Daemon: ${status.daemon} | Tunnel: ${status.tunnel} | Peers: ${status.peers}`);

        return status;
    }

    /**
     * Auto-heal with execution
     */
    async heal(dryRun = false) {
        console.log(`[INSA VPN Monitor] ${dryRun ? 'Preview' : 'Running'} auto-heal...`);

        const result = InsaVpnHooks.autoHeal({ dryRun });

        if (result.actions.length === 0) {
            console.log('No issues to fix.');
        } else {
            for (const action of result.actions) {
                const status = dryRun ? 'WOULD FIX' : (action.result || 'PENDING');
                console.log(`[${status}] ${action.issue}`);
                console.log(`  Fix: ${action.fix}`);
                if (action.error) {
                    console.log(`  Error: ${action.error}`);
                }
            }
        }

        // Log healing attempt
        this.logAlert({
            level: 'INFO',
            type: 'auto_heal',
            dry_run: dryRun,
            actions: result.actions.length,
            health_before: result.health_before,
        });

        return result;
    }

    /**
     * Check for alerts only
     */
    async alert() {
        const connectivity = InsaVpnHooks.connectivityMonitor();
        const security = InsaVpnHooks.securityMonitor();
        const failover = InsaVpnHooks.failoverMonitor();

        const alerts = [...connectivity, ...security];

        if (failover.current !== 'primary') {
            alerts.push({
                level: 'WARNING',
                message: `VPN using ${failover.current} connection`,
            });
        }

        if (alerts.length === 0) {
            console.log('No alerts.');
        } else {
            for (const alert of alerts) {
                const icon = alert.level === 'SECURITY' ? '[!]' :
                           alert.level === 'WARNING' ? '[~]' :
                           alert.level === 'ERROR' ? '[X]' : '[i]';
                console.log(`${icon} ${alert.level}: ${alert.message}`);
            }
            this.handleAlerts(alerts);
        }

        return alerts;
    }

    /**
     * Continuous monitoring (watch mode)
     */
    async watch(interval = 60) {
        console.log(`[INSA VPN Monitor] Starting watch mode (interval: ${interval}s)`);
        console.log('Press Ctrl+C to stop.\n');

        const check = async () => {
            const timestamp = new Date().toISOString();
            console.log(`\n[${timestamp}] Checking...`);
            await this.quick();
            const alerts = await this.alert();
            if (alerts.length > 0) {
                console.log(`  ${alerts.length} alert(s) detected`);
            }
        };

        // Initial check
        await check();

        // Periodic checks
        setInterval(check, interval * 1000);
    }

    /**
     * Get changes since last check
     */
    async changes() {
        try {
            const lastCheck = JSON.parse(fs.readFileSync(LAST_CHECK_FILE, 'utf8'));
            const current = InsaVpnHooks.healthCheck();

            const changes = [];

            // Compare component states
            for (const [component, state] of Object.entries(current.components)) {
                const lastState = lastCheck.components?.[component];
                if (lastState && lastState !== state) {
                    changes.push({
                        component,
                        from: lastState,
                        to: state,
                        timestamp: new Date().toISOString(),
                    });
                }
            }

            return {
                lastCheck: lastCheck.timestamp,
                currentHealth: current.overall,
                changes,
            };
        } catch {
            return { changes: [], error: 'No previous check data' };
        }
    }

    // ═══════════════════════════════════════════════════════════════════════
    // HELPERS
    // ═══════════════════════════════════════════════════════════════════════

    logHealth(health) {
        const entry = {
            timestamp: new Date().toISOString(),
            overall: health.overall,
            components: health.components,
            alerts_count: health.alerts?.length || 0,
        };

        fs.appendFileSync(HEALTH_LOG, JSON.stringify(entry) + '\n');
    }

    saveLastCheck(health) {
        fs.writeFileSync(LAST_CHECK_FILE, JSON.stringify({
            timestamp: new Date().toISOString(),
            ...health,
        }, null, 2));
    }

    handleAlerts(alerts) {
        for (const alert of alerts) {
            this.logAlert(alert);
        }
    }

    logAlert(alert) {
        const entry = {
            timestamp: new Date().toISOString(),
            ...alert,
        };

        fs.appendFileSync(ALERTS_FILE, JSON.stringify(entry) + '\n');
    }

    printSummary(health) {
        console.log('\n╔════════════════════════════════════════════╗');
        console.log('║         INSA VPN HEALTH SUMMARY           ║');
        console.log('╠════════════════════════════════════════════╣');

        const overallIcon = health.overall === 'healthy' ? '●' :
                          health.overall === 'degraded' ? '◐' : '○';
        console.log(`║ Overall: ${overallIcon} ${health.overall.toUpperCase().padEnd(30)}║`);

        console.log('╠════════════════════════════════════════════╣');
        console.log('║ Components:                                ║');

        for (const [comp, state] of Object.entries(health.components)) {
            const icon = state === 'healthy' ? '●' :
                        state === 'degraded' ? '◐' :
                        state === 'alert' ? '!' : '○';
            console.log(`║   ${icon} ${comp.padEnd(15)} ${state.padEnd(20)}║`);
        }

        if (health.alerts?.length > 0) {
            console.log('╠════════════════════════════════════════════╣');
            console.log(`║ Alerts (${health.alerts.length}):                              ║`);
            for (const alert of health.alerts.slice(0, 5)) {
                const msg = alert.message.substring(0, 38);
                console.log(`║   - ${msg.padEnd(37)}║`);
            }
            if (health.alerts.length > 5) {
                console.log(`║   ... and ${health.alerts.length - 5} more                        ║`);
            }
        }

        if (health.recommendations?.length > 0) {
            console.log('╠════════════════════════════════════════════╣');
            console.log('║ Recommendations:                           ║');
            for (const rec of health.recommendations.slice(0, 3)) {
                console.log(`║   → ${rec.substring(0, 37).padEnd(37)}║`);
            }
        }

        console.log('╚════════════════════════════════════════════╝');
    }
}

// ═══════════════════════════════════════════════════════════════════════════
// CLI INTERFACE
// ═══════════════════════════════════════════════════════════════════════════

if (require.main === module) {
    const args = process.argv.slice(2);
    const cmd = args[0] || 'health';

    const monitor = new InsaVpnMonitor();

    const commands = {
        'health': () => monitor.health(),
        'quick': () => monitor.quick(),
        'heal': () => monitor.heal(false),
        'heal-dry': () => monitor.heal(true),
        'alert': () => monitor.alert(),
        'watch': () => monitor.watch(parseInt(args[1]) || 60),
        'changes': () => monitor.changes().then(r => console.log(JSON.stringify(r, null, 2))),
        'help': () => {
            console.log('INSA VPN Monitor - Health monitoring for INSA VPN');
            console.log('\nCommands:');
            console.log('  health     Full health check (default)');
            console.log('  quick      Quick status check');
            console.log('  heal       Auto-heal issues');
            console.log('  heal-dry   Preview auto-heal');
            console.log('  alert      Check for alerts only');
            console.log('  watch [s]  Continuous monitoring (default: 60s interval)');
            console.log('  changes    Show changes since last check');
            console.log('  help       Show this help');
        },
    };

    const handler = commands[cmd];
    if (handler) {
        handler();
    } else {
        console.error(`Unknown command: ${cmd}`);
        commands.help();
        process.exit(1);
    }
}

module.exports = InsaVpnMonitor;
