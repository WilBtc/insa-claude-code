/**
 * Server Cluster & VPN Management Skill
 * Tailscale VPN and multi-server infrastructure management
 *
 * @version 1.0.0
 * @author INSA Automation Corp
 */

const { execSync } = require('child_process');

class ClusterVPNSkill {
    constructor() {
        this.name = 'cluster-vpn';
        this.version = '1.0.0';
        this.cacheEnabled = true;
        this.cacheTTL = 60; // Short cache for real-time status
        this._cache = new Map();

        // INSA Server Configuration
        this.servers = {
            nsa1: {
                name: 'nsa1',
                tailscaleIP: '100.64.238.91',
                role: 'primary',
                services: ['docker', 'grafana', 'wazuh', 'iot-apps'],
                user: 'wil'
            },
            iac1: {
                name: 'iac1',
                tailscaleIP: '100.100.101.1',
                role: 'secondary',
                services: ['postgresql', 'redis', 'backups'],
                user: 'wil'
            }
        };
    }

    async initialize() {
        return { success: true, skill: this.name, version: this.version };
    }

    /**
     * Get Tailscale network status
     */
    async getTailscaleStatus({ detailed = false }) {
        try {
            const status = execSync('tailscale status --json', { encoding: 'utf-8' });
            const parsed = JSON.parse(status);

            const summary = {
                self: {
                    hostname: parsed.Self?.HostName,
                    tailscaleIP: parsed.Self?.TailscaleIPs?.[0],
                    online: parsed.Self?.Online,
                    os: parsed.Self?.OS
                },
                peers: [],
                networkStatus: 'HEALTHY'
            };

            // Process peers
            if (parsed.Peer) {
                for (const [id, peer] of Object.entries(parsed.Peer)) {
                    summary.peers.push({
                        hostname: peer.HostName,
                        tailscaleIP: peer.TailscaleIPs?.[0],
                        online: peer.Online,
                        lastSeen: peer.LastSeen,
                        os: peer.OS,
                        exitNode: peer.ExitNode || false,
                        exitNodeOption: peer.ExitNodeOption || false
                    });
                }
            }

            // Check INSA servers
            const insaStatus = this._checkINSAServers(summary.peers);
            summary.insaServers = insaStatus;

            if (insaStatus.some(s => !s.online)) {
                summary.networkStatus = 'DEGRADED';
            }

            if (detailed) {
                summary.raw = parsed;
            }

            return summary;
        } catch (error) {
            return {
                error: 'Failed to get Tailscale status',
                message: error.message,
                suggestion: 'Ensure Tailscale is installed and running'
            };
        }
    }

    /**
     * Check connectivity to a server
     */
    async pingServer({ server, count = 3 }) {
        const serverConfig = this.servers[server];
        if (!serverConfig) {
            return { error: `Unknown server: ${server}`, available: Object.keys(this.servers) };
        }

        try {
            const result = execSync(
                `tailscale ping -c ${count} ${serverConfig.tailscaleIP}`,
                { encoding: 'utf-8', timeout: 10000 }
            );

            const lines = result.trim().split('\n');
            const latencies = lines
                .filter(l => l.includes('pong from'))
                .map(l => {
                    const match = l.match(/in (\d+\.?\d*)\s*ms/);
                    return match ? parseFloat(match[1]) : null;
                })
                .filter(l => l !== null);

            return {
                server,
                tailscaleIP: serverConfig.tailscaleIP,
                reachable: latencies.length > 0,
                latency: {
                    min: Math.min(...latencies).toFixed(2) + 'ms',
                    max: Math.max(...latencies).toFixed(2) + 'ms',
                    avg: (latencies.reduce((a, b) => a + b, 0) / latencies.length).toFixed(2) + 'ms'
                },
                packetLoss: ((count - latencies.length) / count * 100).toFixed(0) + '%'
            };
        } catch (error) {
            return {
                server,
                tailscaleIP: serverConfig.tailscaleIP,
                reachable: false,
                error: error.message
            };
        }
    }

    /**
     * Check services on a remote server
     */
    async checkServices({ server, services = null }) {
        const serverConfig = this.servers[server];
        if (!serverConfig) {
            return { error: `Unknown server: ${server}` };
        }

        const servicesToCheck = services || serverConfig.services;
        const results = [];

        for (const service of servicesToCheck) {
            const status = await this._checkService(serverConfig, service);
            results.push(status);
        }

        const healthy = results.filter(r => r.status === 'running').length;
        const total = results.length;

        return {
            server,
            tailscaleIP: serverConfig.tailscaleIP,
            summary: {
                healthy,
                total,
                status: healthy === total ? 'HEALTHY' : healthy > 0 ? 'DEGRADED' : 'DOWN'
            },
            services: results
        };
    }

    /**
     * Get cluster overview
     */
    async getClusterOverview({ includeServices = true }) {
        const overview = {
            timestamp: new Date().toISOString(),
            servers: [],
            networkHealth: 'UNKNOWN',
            serviceHealth: 'UNKNOWN'
        };

        for (const [name, config] of Object.entries(this.servers)) {
            const ping = await this.pingServer({ server: name, count: 1 });
            const serverStatus = {
                name,
                ...config,
                reachable: ping.reachable,
                latency: ping.latency?.avg || 'N/A'
            };

            if (includeServices && ping.reachable) {
                const services = await this.checkServices({ server: name });
                serverStatus.serviceStatus = services.summary;
            }

            overview.servers.push(serverStatus);
        }

        // Calculate health
        const reachableCount = overview.servers.filter(s => s.reachable).length;
        overview.networkHealth = reachableCount === overview.servers.length ? 'HEALTHY' :
                                reachableCount > 0 ? 'DEGRADED' : 'DOWN';

        if (includeServices) {
            const healthyServices = overview.servers
                .filter(s => s.serviceStatus)
                .reduce((sum, s) => sum + s.serviceStatus.healthy, 0);
            const totalServices = overview.servers
                .filter(s => s.serviceStatus)
                .reduce((sum, s) => sum + s.serviceStatus.total, 0);

            overview.serviceHealth = healthyServices === totalServices ? 'HEALTHY' :
                                    healthyServices > 0 ? 'DEGRADED' : 'DOWN';
        }

        return overview;
    }

    /**
     * Execute command on remote server
     */
    async remoteExec({ server, command, timeout = 30000 }) {
        const serverConfig = this.servers[server];
        if (!serverConfig) {
            return { error: `Unknown server: ${server}` };
        }

        try {
            const sshCommand = `ssh -o ConnectTimeout=10 ${serverConfig.user}@${server} '${command}'`;
            const result = execSync(sshCommand, {
                encoding: 'utf-8',
                timeout,
                maxBuffer: 1024 * 1024
            });

            return {
                server,
                command,
                success: true,
                output: result.trim()
            };
        } catch (error) {
            return {
                server,
                command,
                success: false,
                error: error.message,
                stderr: error.stderr?.toString()
            };
        }
    }

    /**
     * Sync files between servers
     */
    async syncFiles({ source, destination, options = {} }) {
        const {
            server = 'iac1',
            delete: deleteExtra = false,
            dryRun = false,
            exclude = []
        } = options;

        const serverConfig = this.servers[server];
        if (!serverConfig) {
            return { error: `Unknown server: ${server}` };
        }

        let rsyncCmd = `rsync -avz --progress`;
        if (deleteExtra) rsyncCmd += ' --delete';
        if (dryRun) rsyncCmd += ' --dry-run';
        for (const ex of exclude) {
            rsyncCmd += ` --exclude='${ex}'`;
        }

        rsyncCmd += ` ${source} ${serverConfig.user}@${server}:${destination}`;

        try {
            const result = execSync(rsyncCmd, {
                encoding: 'utf-8',
                timeout: 300000, // 5 minutes
                maxBuffer: 10 * 1024 * 1024
            });

            // Parse rsync output
            const lines = result.split('\n');
            const stats = lines.find(l => l.includes('total size'));

            return {
                success: true,
                source,
                destination: `${server}:${destination}`,
                dryRun,
                stats: stats || 'Sync completed',
                filesTransferred: lines.filter(l => !l.startsWith(' ') && l.trim()).length - 3
            };
        } catch (error) {
            return {
                success: false,
                error: error.message
            };
        }
    }

    /**
     * Database operations across cluster
     */
    async databaseOperation({ operation, database, server = 'iac1', options = {} }) {
        const serverConfig = this.servers[server];
        if (!serverConfig) {
            return { error: `Unknown server: ${server}` };
        }

        const operations = {
            status: `ssh ${serverConfig.user}@${server} 'pg_isready -h localhost'`,
            backup: `pg_dump -h ${server} -U ${options.user || 'postgres'} ${database}`,
            listDbs: `ssh ${serverConfig.user}@${server} 'psql -U postgres -l'`,
            connections: `ssh ${serverConfig.user}@${server} 'psql -U postgres -c "SELECT count(*) FROM pg_stat_activity;"'`
        };

        const cmd = operations[operation];
        if (!cmd) {
            return { error: `Unknown operation: ${operation}`, available: Object.keys(operations) };
        }

        try {
            const result = execSync(cmd, { encoding: 'utf-8', timeout: 60000 });
            return {
                operation,
                server,
                success: true,
                result: result.trim()
            };
        } catch (error) {
            return {
                operation,
                server,
                success: false,
                error: error.message
            };
        }
    }

    /**
     * Redis operations across cluster
     */
    async redisOperation({ operation, server = 'iac1', key = null, value = null }) {
        const serverConfig = this.servers[server];
        if (!serverConfig) {
            return { error: `Unknown server: ${server}` };
        }

        let cmd;
        switch (operation) {
            case 'ping':
                cmd = `redis-cli -h ${server} PING`;
                break;
            case 'info':
                cmd = `redis-cli -h ${server} INFO server`;
                break;
            case 'get':
                cmd = `redis-cli -h ${server} GET "${key}"`;
                break;
            case 'set':
                cmd = `redis-cli -h ${server} SET "${key}" "${value}"`;
                break;
            case 'keys':
                cmd = `redis-cli -h ${server} KEYS "${key || '*'}" | head -20`;
                break;
            case 'dbsize':
                cmd = `redis-cli -h ${server} DBSIZE`;
                break;
            default:
                return { error: `Unknown operation: ${operation}` };
        }

        try {
            const result = execSync(cmd, { encoding: 'utf-8', timeout: 10000 });
            return {
                operation,
                server,
                success: true,
                result: result.trim()
            };
        } catch (error) {
            return {
                operation,
                server,
                success: false,
                error: error.message
            };
        }
    }

    /**
     * Configure Tailscale settings
     */
    async configureTailscale({ action, options = {} }) {
        const actions = {
            'advertise-routes': `tailscale up --advertise-routes=${options.routes}`,
            'accept-routes': 'tailscale up --accept-routes',
            'advertise-exit-node': 'tailscale up --advertise-exit-node',
            'use-exit-node': `tailscale up --exit-node=${options.exitNode}`,
            'reset': 'tailscale up --reset',
            'logout': 'tailscale logout'
        };

        const cmd = actions[action];
        if (!cmd) {
            return { error: `Unknown action: ${action}`, available: Object.keys(actions) };
        }

        // Safety check for destructive actions
        if (['logout', 'reset'].includes(action) && !options.confirm) {
            return {
                warning: `Action '${action}' requires confirmation`,
                confirm: 'Set options.confirm = true to proceed'
            };
        }

        try {
            const result = execSync(cmd, { encoding: 'utf-8', timeout: 30000 });
            return {
                action,
                success: true,
                result: result.trim() || 'Configuration applied'
            };
        } catch (error) {
            return {
                action,
                success: false,
                error: error.message
            };
        }
    }

    /**
     * Generate network diagram
     */
    async generateNetworkDiagram({ format = 'ascii' }) {
        const status = await this.getTailscaleStatus({ detailed: false });

        if (format === 'ascii') {
            let diagram = `
┌─────────────────────────────────────────────────────────────┐
│                    TAILSCALE NETWORK                         │
│                    (100.x.x.x/8)                            │
├─────────────────────────────────────────────────────────────┤
│                                                              │
`;
            for (const server of status.insaServers || []) {
                const statusIcon = server.online ? '●' : '○';
                diagram += `│  ${statusIcon} ${server.name.padEnd(8)} (${server.tailscaleIP.padEnd(14)}) - ${server.role.padEnd(10)} │\n`;
            }

            diagram += `│                                                              │
└─────────────────────────────────────────────────────────────┘

Legend: ● Online  ○ Offline
`;
            return { format, diagram };
        }

        return { format, data: status };
    }

    /**
     * Health check with alerts
     */
    async healthCheck({ alertThreshold = 'warning' }) {
        const overview = await this.getClusterOverview({ includeServices: true });
        const alerts = [];

        // Check server connectivity
        for (const server of overview.servers) {
            if (!server.reachable) {
                alerts.push({
                    level: 'critical',
                    server: server.name,
                    message: `Server ${server.name} is unreachable`
                });
            } else if (parseFloat(server.latency) > 100) {
                alerts.push({
                    level: 'warning',
                    server: server.name,
                    message: `High latency to ${server.name}: ${server.latency}`
                });
            }
        }

        // Check service health
        for (const server of overview.servers) {
            if (server.serviceStatus && server.serviceStatus.status !== 'HEALTHY') {
                alerts.push({
                    level: server.serviceStatus.status === 'DOWN' ? 'critical' : 'warning',
                    server: server.name,
                    message: `Service health degraded: ${server.serviceStatus.healthy}/${server.serviceStatus.total} healthy`
                });
            }
        }

        return {
            timestamp: overview.timestamp,
            overallHealth: alerts.some(a => a.level === 'critical') ? 'CRITICAL' :
                          alerts.some(a => a.level === 'warning') ? 'WARNING' : 'HEALTHY',
            networkHealth: overview.networkHealth,
            serviceHealth: overview.serviceHealth,
            alerts: alerts.filter(a => {
                if (alertThreshold === 'critical') return a.level === 'critical';
                return true;
            }),
            servers: overview.servers.map(s => ({
                name: s.name,
                reachable: s.reachable,
                latency: s.latency,
                services: s.serviceStatus
            }))
        };
    }

    // Private helper methods
    _checkINSAServers(peers) {
        const insaServers = [];
        for (const [name, config] of Object.entries(this.servers)) {
            const peer = peers.find(p =>
                p.hostname?.toLowerCase() === name.toLowerCase() ||
                p.tailscaleIP === config.tailscaleIP
            );

            insaServers.push({
                name,
                tailscaleIP: config.tailscaleIP,
                role: config.role,
                online: peer?.online || false,
                lastSeen: peer?.lastSeen
            });
        }
        return insaServers;
    }

    async _checkService(serverConfig, service) {
        const serviceChecks = {
            docker: "docker info > /dev/null 2>&1 && echo 'running' || echo 'stopped'",
            grafana: "systemctl is-active grafana-server 2>/dev/null || docker ps --filter name=grafana --format '{{.Status}}' | grep -q Up && echo 'running' || echo 'stopped'",
            wazuh: "systemctl is-active wazuh-manager 2>/dev/null || echo 'stopped'",
            postgresql: "pg_isready -h localhost > /dev/null 2>&1 && echo 'running' || echo 'stopped'",
            redis: "redis-cli ping > /dev/null 2>&1 && echo 'running' || echo 'stopped'",
            'iot-apps': "docker ps --filter name=iot --format '{{.Status}}' | grep -q Up && echo 'running' || echo 'stopped'",
            backups: "echo 'running'" // Placeholder
        };

        const check = serviceChecks[service] || `systemctl is-active ${service} 2>/dev/null || echo 'stopped'`;

        try {
            const result = execSync(
                `ssh -o ConnectTimeout=5 ${serverConfig.user}@${serverConfig.name} '${check}'`,
                { encoding: 'utf-8', timeout: 10000 }
            );

            const status = result.trim().includes('running') ? 'running' : 'stopped';
            return { service, status };
        } catch (error) {
            return { service, status: 'unknown', error: error.message };
        }
    }
}

module.exports = ClusterVPNSkill;
