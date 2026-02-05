#!/usr/bin/env node
/**
 * INSA VPN Hooks
 *
 * Automatic hooks that run in response to Claude Code events.
 * These provide automatic monitoring and response capabilities.
 *
 * Hook Types:
 * - pre-exec: Run before command execution
 * - post-exec: Run after command execution
 * - on-error: Run when errors occur
 * - periodic: Run at intervals
 *
 * @version 1.0.0
 * @author Claude Code AI
 */

const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const INSA_VPN_BIN = '/usr/local/bin/insa-vpn';
const LOG_FILE = '/var/log/insa-vpn/hooks.log';

// ═══════════════════════════════════════════════════════════════════════════
// LOGGING
// ═══════════════════════════════════════════════════════════════════════════

function log(level, message, data = {}) {
    const timestamp = new Date().toISOString();
    const entry = JSON.stringify({
        timestamp,
        level,
        message,
        ...data,
    });
    console.log(`[${timestamp}] [${level}] ${message}`);
    try {
        fs.appendFileSync(LOG_FILE, entry + '\n');
    } catch (e) {
        // Log directory may not exist
    }
}

// ═══════════════════════════════════════════════════════════════════════════
// HOOK: PRE-EXEC VALIDATION
// ═══════════════════════════════════════════════════════════════════════════

/**
 * Validate exec command before execution
 * - Check if peer exists
 * - Check ACL permissions
 * - Sanitize dangerous commands
 */
function preExecValidation(peerId, command) {
    const result = { allowed: true, warnings: [], blockedReasons: [] };

    // Known peers
    const knownPeers = ['nas1', 'admin', 'gateway', 'dev'];
    if (!knownPeers.includes(peerId)) {
        result.warnings.push(`Unknown peer: ${peerId}`);
    }

    // Dangerous command patterns
    const dangerousPatterns = [
        /rm\s+-rf\s+\/(?!\w)/,           // rm -rf / (but allow /tmp, etc.)
        /mkfs\./,                         // Format filesystems
        /dd\s+.*of=\/dev\//,             // Direct disk writes
        />\s*\/dev\/sd[a-z]/,            // Redirect to disks
        /shutdown|reboot|halt|poweroff/, // System shutdown (warn only)
        /iptables\s+-F/,                  // Flush firewall
        /systemctl\s+stop\s+insa-vpn/,   // Stop VPN service
    ];

    for (const pattern of dangerousPatterns) {
        if (pattern.test(command)) {
            if (/shutdown|reboot|halt|poweroff/.test(command)) {
                result.warnings.push(`System command detected: ${command}`);
            } else {
                result.blockedReasons.push(`Dangerous command blocked: ${command}`);
                result.allowed = false;
            }
        }
    }

    return result;
}

// ═══════════════════════════════════════════════════════════════════════════
// HOOK: POST-EXEC AUDIT
// ═══════════════════════════════════════════════════════════════════════════

/**
 * Audit command execution after completion
 * - Log to audit trail
 * - Track execution patterns
 * - Alert on anomalies
 */
function postExecAudit(peerId, command, result) {
    const audit = {
        event: 'command_execution',
        peer_id: peerId,
        command: command.substring(0, 200), // Truncate long commands
        success: result.success,
        exit_code: result.exit_code || 0,
        timestamp: new Date().toISOString(),
    };

    log('INFO', `Exec completed on ${peerId}`, audit);

    // Alert on failures
    if (!result.success || (result.exit_code && result.exit_code !== 0)) {
        log('WARN', `Command failed on ${peerId}`, {
            command,
            exit_code: result.exit_code,
            stderr: result.stderr?.substring(0, 500),
        });
    }

    return audit;
}

// ═══════════════════════════════════════════════════════════════════════════
// HOOK: CONNECTIVITY MONITOR
// ═══════════════════════════════════════════════════════════════════════════

/**
 * Monitor peer connectivity and trigger alerts
 */
function connectivityMonitor() {
    const alerts = [];

    try {
        const output = execSync(`${INSA_VPN_BIN} mesh peers`, {
            encoding: 'utf8',
            timeout: 30000,
        });

        // Check for disconnected peers
        const lines = output.split('\n');
        for (const line of lines) {
            if (line.includes('Disconnected') || line.includes('Failed')) {
                const parts = line.split(/\s+/);
                const peerId = parts[0];
                alerts.push({
                    level: 'WARNING',
                    message: `Peer ${peerId} is disconnected`,
                    peer_id: peerId,
                });
            }
        }
    } catch (error) {
        alerts.push({
            level: 'ERROR',
            message: 'Failed to check peer connectivity',
            error: error.message,
        });
    }

    return alerts;
}

// ═══════════════════════════════════════════════════════════════════════════
// HOOK: FAILOVER MONITOR
// ═══════════════════════════════════════════════════════════════════════════

/**
 * Monitor VPN failover status
 */
function failoverMonitor() {
    const status = { primary: false, backup: false, current: null };

    try {
        // Check primary tunnel
        const tunnelOutput = execSync(`${INSA_VPN_BIN} tunnel status`, {
            encoding: 'utf8',
            timeout: 10000,
        });
        status.primary = tunnelOutput.includes('Up');

        // Check WireGuard backup
        try {
            const wgOutput = execSync('wg show wg-fallback', {
                encoding: 'utf8',
                timeout: 5000,
            });
            status.backup = wgOutput.includes('peer');
        } catch (e) {
            status.backup = false;
        }

        // Determine current active
        if (status.primary) {
            status.current = 'primary';
        } else if (status.backup) {
            status.current = 'backup';
        } else {
            status.current = 'none';
        }
    } catch (error) {
        log('ERROR', 'Failover monitor failed', { error: error.message });
    }

    return status;
}

// ═══════════════════════════════════════════════════════════════════════════
// HOOK: SECURITY MONITOR
// ═══════════════════════════════════════════════════════════════════════════

/**
 * Monitor security events and ACL violations
 */
function securityMonitor() {
    const alerts = [];

    try {
        // Check for ACL violations in recent logs
        const logPath = '/var/log/insa-vpn/audit.log';
        if (fs.existsSync(logPath)) {
            const content = execSync(`tail -100 "${logPath}"`, {
                encoding: 'utf8',
                timeout: 5000,
            });

            const violations = content.split('\n').filter(line =>
                line.includes('acl_violation') || line.includes('denied')
            );

            if (violations.length > 0) {
                alerts.push({
                    level: 'SECURITY',
                    message: `${violations.length} ACL violations detected`,
                    count: violations.length,
                });
            }
        }

        // Check for authentication failures
        const authFailures = execSync(
            `journalctl -u insa-vpn --since "1 hour ago" --no-pager 2>/dev/null | grep -i "auth.*fail" | wc -l`,
            { encoding: 'utf8', timeout: 10000 }
        ).trim();

        if (parseInt(authFailures) > 5) {
            alerts.push({
                level: 'SECURITY',
                message: `${authFailures} authentication failures in last hour`,
                count: parseInt(authFailures),
            });
        }
    } catch (error) {
        // Silently fail - monitoring is best-effort
    }

    return alerts;
}

// ═══════════════════════════════════════════════════════════════════════════
// HOOK: HEALTH CHECK
// ═══════════════════════════════════════════════════════════════════════════

/**
 * Comprehensive health check hook
 */
function healthCheck() {
    const health = {
        timestamp: new Date().toISOString(),
        overall: 'healthy',
        components: {},
        alerts: [],
    };

    // Check daemon
    try {
        const daemonStatus = execSync(`${INSA_VPN_BIN} daemon status`, {
            encoding: 'utf8',
            timeout: 10000,
        });
        health.components.daemon = daemonStatus.includes('running') ? 'healthy' : 'unhealthy';
    } catch (e) {
        health.components.daemon = 'error';
        health.alerts.push({ level: 'ERROR', message: 'Daemon check failed' });
    }

    // Check tunnel
    try {
        const tunnelStatus = execSync(`${INSA_VPN_BIN} tunnel status`, {
            encoding: 'utf8',
            timeout: 10000,
        });
        health.components.tunnel = tunnelStatus.includes('Up') ? 'healthy' : 'unhealthy';
    } catch (e) {
        health.components.tunnel = 'error';
        health.alerts.push({ level: 'ERROR', message: 'Tunnel check failed' });
    }

    // Check mesh connectivity
    const connectivityAlerts = connectivityMonitor();
    health.components.mesh = connectivityAlerts.length === 0 ? 'healthy' : 'degraded';
    health.alerts.push(...connectivityAlerts);

    // Check failover
    const failover = failoverMonitor();
    health.components.failover = failover.current === 'primary' ? 'healthy' :
                                 failover.current === 'backup' ? 'degraded' : 'unhealthy';
    if (failover.current !== 'primary') {
        health.alerts.push({
            level: 'WARNING',
            message: `VPN using ${failover.current || 'no'} connection`,
        });
    }

    // Check security
    const securityAlerts = securityMonitor();
    health.components.security = securityAlerts.length === 0 ? 'healthy' : 'alert';
    health.alerts.push(...securityAlerts);

    // Determine overall health
    const statuses = Object.values(health.components);
    if (statuses.includes('error') || statuses.includes('unhealthy')) {
        health.overall = 'unhealthy';
    } else if (statuses.includes('degraded') || statuses.includes('alert')) {
        health.overall = 'degraded';
    }

    return health;
}

// ═══════════════════════════════════════════════════════════════════════════
// HOOK: AUTO-HEAL
// ═══════════════════════════════════════════════════════════════════════════

/**
 * Attempt to automatically fix common issues
 */
function autoHeal(options = { dryRun: true }) {
    const actions = [];

    const health = healthCheck();

    // Fix daemon not running
    if (health.components.daemon !== 'healthy') {
        const action = {
            issue: 'Daemon not running',
            fix: 'sudo systemctl start insa-vpn',
        };
        if (!options.dryRun) {
            try {
                execSync('sudo systemctl start insa-vpn', { timeout: 30000 });
                action.result = 'success';
            } catch (e) {
                action.result = 'failed';
                action.error = e.message;
            }
        }
        actions.push(action);
    }

    // Fix tunnel down
    if (health.components.tunnel !== 'healthy' && health.components.daemon === 'healthy') {
        const action = {
            issue: 'Tunnel not up',
            fix: `${INSA_VPN_BIN} tunnel up`,
        };
        if (!options.dryRun) {
            try {
                execSync(`${INSA_VPN_BIN} tunnel up`, { timeout: 30000 });
                action.result = 'success';
            } catch (e) {
                action.result = 'failed';
                action.error = e.message;
            }
        }
        actions.push(action);
    }

    // Fix using backup VPN
    if (health.components.failover === 'degraded') {
        const action = {
            issue: 'Using backup VPN',
            fix: `${INSA_VPN_BIN} tunnel restore`,
        };
        if (!options.dryRun) {
            try {
                execSync(`${INSA_VPN_BIN} tunnel restore`, { timeout: 30000 });
                action.result = 'success';
            } catch (e) {
                action.result = 'failed';
                action.error = e.message;
            }
        }
        actions.push(action);
    }

    return {
        dry_run: options.dryRun,
        actions,
        health_before: health.overall,
    };
}

// ═══════════════════════════════════════════════════════════════════════════
// EXPORTED HOOKS
// ═══════════════════════════════════════════════════════════════════════════

module.exports = {
    // Validation hooks
    preExecValidation,

    // Audit hooks
    postExecAudit,

    // Monitoring hooks
    connectivityMonitor,
    failoverMonitor,
    securityMonitor,
    healthCheck,

    // Auto-healing
    autoHeal,

    // Utility
    log,
};

// ═══════════════════════════════════════════════════════════════════════════
// CLI INTERFACE
// ═══════════════════════════════════════════════════════════════════════════

if (require.main === module) {
    const args = process.argv.slice(2);
    const cmd = args[0] || 'health';

    const handlers = {
        'health': () => healthCheck(),
        'connectivity': () => connectivityMonitor(),
        'failover': () => failoverMonitor(),
        'security': () => securityMonitor(),
        'heal': () => autoHeal({ dryRun: false }),
        'heal-dry': () => autoHeal({ dryRun: true }),
        'validate': () => {
            const peer = args[1] || 'dev';
            const command = args.slice(2).join(' ') || 'hostname';
            return preExecValidation(peer, command);
        },
        'help': () => ({
            commands: ['health', 'connectivity', 'failover', 'security', 'heal', 'heal-dry', 'validate'],
            usage: 'node hooks.cjs <command>',
        }),
    };

    const handler = handlers[cmd] || handlers['help'];
    const result = handler();
    console.log(JSON.stringify(result, null, 2));
}
