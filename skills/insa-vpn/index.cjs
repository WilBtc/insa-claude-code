/**
 * INSA VPN Skill - Full Admin Control
 *
 * Provides comprehensive management of INSA VPN:
 * - Daemon lifecycle (start, stop, reload)
 * - Tunnel management (up, down, failover)
 * - Mesh operations (peers, exec, shell, file)
 * - Security administration (ACL, audit)
 * - Agent deployment
 *
 * @version 1.0.0
 * @author Claude Code AI
 */

const { execSync, spawn } = require('child_process');
const fs = require('fs');
const path = require('path');

// Binary and config paths
const INSA_VPN_BIN = '/usr/local/bin/insa-vpn';
const INSA_VPN_CONFIG = '/etc/insa-vpn/config.toml';

// Node definitions
const NODES = {
    nas1: { name: 'insa-server-2', ip: '10.200.0.3', wg_ip: '10.201.0.3' },
    admin: { name: 'admin-laptop', ip: '10.200.0.1', wg_ip: '10.201.0.1' },
    gateway: { name: 'insa-security-node', ip: '10.200.0.2', wg_ip: '10.201.0.2' },
    dev: { name: 'insa-dev-server', ip: '10.200.0.4', wg_ip: '10.201.0.4' },
};

class InsaVpnSkill {
    constructor(options = {}) {
        this.verbose = options.verbose || false;
        this.configPath = options.config || INSA_VPN_CONFIG;
    }

    // ═══════════════════════════════════════════════════════════════════════
    // DAEMON MANAGEMENT
    // ═══════════════════════════════════════════════════════════════════════

    /**
     * Start the INSA VPN daemon
     * @returns {Object} { success, message, output }
     */
    daemonStart() {
        return this._exec('daemon start', 'Starting INSA VPN daemon');
    }

    /**
     * Stop the INSA VPN daemon
     * @returns {Object} { success, message, output }
     */
    daemonStop() {
        return this._exec('daemon stop', 'Stopping INSA VPN daemon');
    }

    /**
     * Get daemon status
     * @returns {Object} { success, running, interface, mesh_port, peers }
     */
    daemonStatus() {
        const result = this._exec('daemon status', 'Checking daemon status');
        if (result.success) {
            return {
                ...result,
                running: !result.output.includes('not running'),
                interface: this._extractField(result.output, 'interface'),
                mesh_port: this._extractField(result.output, 'port'),
            };
        }
        return result;
    }

    /**
     * Reload daemon configuration
     * @returns {Object} { success, message, output }
     */
    daemonReload() {
        return this._exec('daemon reload', 'Reloading configuration');
    }

    // ═══════════════════════════════════════════════════════════════════════
    // TUNNEL MANAGEMENT
    // ═══════════════════════════════════════════════════════════════════════

    /**
     * Bring up tunnel interface
     * @returns {Object} { success, message, output }
     */
    tunnelUp() {
        return this._exec('tunnel up', 'Bringing up tunnel');
    }

    /**
     * Bring down tunnel interface
     * @returns {Object} { success, message, output }
     */
    tunnelDown() {
        return this._exec('tunnel down', 'Bringing down tunnel');
    }

    /**
     * Get tunnel status
     * @returns {Object} { success, state, interface, address, peers }
     */
    tunnelStatus() {
        const result = this._exec('tunnel status', 'Checking tunnel status');
        if (result.success) {
            return {
                ...result,
                state: this._extractField(result.output, 'State'),
                interface: this._extractField(result.output, 'Interface'),
                address: this._extractField(result.output, 'Address'),
            };
        }
        return result;
    }

    /**
     * Get routing table
     * @returns {Object} { success, routes }
     */
    tunnelRoutes() {
        const result = this._exec('tunnel routes', 'Getting routes');
        if (result.success) {
            return {
                ...result,
                routes: result.output.split('\n').filter(l => l.trim()),
            };
        }
        return result;
    }

    /**
     * Trigger failover to WireGuard backup
     * @returns {Object} { success, message, output }
     */
    tunnelFailover() {
        return this._exec('tunnel failover', 'Triggering failover');
    }

    /**
     * Restore to primary SecureTunnel
     * @returns {Object} { success, message, output }
     */
    tunnelRestore() {
        return this._exec('tunnel restore', 'Restoring to primary');
    }

    // ═══════════════════════════════════════════════════════════════════════
    // MESH OPERATIONS
    // ═══════════════════════════════════════════════════════════════════════

    /**
     * List mesh peers
     * @returns {Object} { success, peers: [{id, name, state, ip}] }
     */
    meshPeers() {
        const result = this._exec('mesh peers', 'Listing peers');
        if (result.success) {
            const peers = this._parsePeers(result.output);
            return { ...result, peers };
        }
        return result;
    }

    /**
     * Ping a peer
     * @param {string} peerId - Peer ID to ping
     * @returns {Object} { success, latency_ms, message }
     */
    meshPing(peerId) {
        const result = this._exec(`mesh ping ${peerId}`, `Pinging ${peerId}`);
        if (result.success) {
            const latency = this._extractField(result.output, 'latency');
            return { ...result, latency_ms: latency ? parseFloat(latency) : null };
        }
        return result;
    }

    /**
     * Get mesh status
     * @returns {Object} { success, transport, connections }
     */
    meshStatus() {
        return this._exec('mesh status', 'Getting mesh status');
    }

    /**
     * Get online peers only
     * @returns {Object} { success, peers }
     */
    onlinePeers() {
        const result = this.meshPeers();
        if (result.success) {
            return {
                ...result,
                peers: result.peers.filter(p => p.state === 'Connected'),
            };
        }
        return result;
    }

    // ═══════════════════════════════════════════════════════════════════════
    // REMOTE EXECUTION
    // ═══════════════════════════════════════════════════════════════════════

    /**
     * Execute command on peer
     * @param {string} peerId - Peer ID
     * @param {string} command - Command to execute
     * @returns {Object} { success, exit_code, stdout, stderr, duration_ms }
     */
    exec(peerId, command) {
        const result = this._exec(`exec ${peerId} "${command.replace(/"/g, '\\"')}"`, `Exec on ${peerId}`);
        if (result.success) {
            return {
                ...result,
                exit_code: 0,
                stdout: result.output,
                stderr: '',
            };
        }
        return result;
    }

    /**
     * Execute command on all peers
     * @param {string} command - Command to execute
     * @returns {Object} { success, results: {[peerId]: result} }
     */
    execAll(command) {
        const results = {};
        for (const peerId of Object.keys(NODES)) {
            results[peerId] = this.exec(peerId, command);
        }
        return { success: true, results };
    }

    /**
     * Execute command on multiple specific peers
     * @param {string[]} peerIds - Array of peer IDs
     * @param {string} command - Command to execute
     * @returns {Object} { success, results: {[peerId]: result} }
     */
    execMultiple(peerIds, command) {
        const results = {};
        for (const peerId of peerIds) {
            results[peerId] = this.exec(peerId, command);
        }
        return { success: true, results };
    }

    /**
     * Start interactive shell on peer (returns info for user to connect)
     * @param {string} peerId - Peer ID
     * @returns {Object} { success, message, command }
     */
    shell(peerId) {
        return {
            success: true,
            message: `To start shell on ${peerId}, run:`,
            command: `${INSA_VPN_BIN} shell ${peerId}`,
            peer: peerId,
            node: NODES[peerId] || null,
        };
    }

    // ═══════════════════════════════════════════════════════════════════════
    // FILE TRANSFER
    // ═══════════════════════════════════════════════════════════════════════

    /**
     * Push file to peer
     * @param {string} localPath - Local file path
     * @param {string} peerId - Peer ID
     * @param {string} remotePath - Remote file path
     * @returns {Object} { success, message, output }
     */
    filePush(localPath, peerId, remotePath) {
        return this._exec(
            `file push "${localPath}" ${peerId}:${remotePath}`,
            `Pushing ${localPath} to ${peerId}:${remotePath}`
        );
    }

    /**
     * Pull file from peer
     * @param {string} peerId - Peer ID
     * @param {string} remotePath - Remote file path
     * @param {string} localPath - Local file path
     * @returns {Object} { success, message, output }
     */
    filePull(peerId, remotePath, localPath) {
        return this._exec(
            `file pull ${peerId}:${remotePath} "${localPath}"`,
            `Pulling ${peerId}:${remotePath} to ${localPath}`
        );
    }

    /**
     * Sync files between local and peer
     * @param {string} peerId - Peer ID
     * @param {string} src - Source path
     * @param {string} dst - Destination path
     * @returns {Object} { success, message, output }
     */
    fileSync(peerId, src, dst) {
        return this._exec(
            `file sync ${peerId} "${src}" "${dst}"`,
            `Syncing ${src} with ${peerId}:${dst}`
        );
    }

    // ═══════════════════════════════════════════════════════════════════════
    // AGENT MANAGEMENT
    // ═══════════════════════════════════════════════════════════════════════

    /**
     * Start agent on peer
     * @param {string} agentName - Agent name (e.g., 'claude-code')
     * @param {string} peerId - Peer ID
     * @returns {Object} { success, agent_id, message }
     */
    agentStart(agentName, peerId) {
        const result = this._exec(
            `agent start ${agentName} --peer ${peerId}`,
            `Starting ${agentName} on ${peerId}`
        );
        if (result.success) {
            const agentId = this._extractField(result.output, 'agent_id') ||
                           this._extractField(result.output, 'id');
            return { ...result, agent_id: agentId };
        }
        return result;
    }

    /**
     * Stop running agent
     * @param {string} agentId - Agent ID
     * @returns {Object} { success, message }
     */
    agentStop(agentId) {
        return this._exec(`agent stop ${agentId}`, `Stopping agent ${agentId}`);
    }

    /**
     * List all agents
     * @returns {Object} { success, agents }
     */
    agentList() {
        const result = this._exec('agent list', 'Listing agents');
        if (result.success) {
            return { ...result, agents: this._parseAgents(result.output) };
        }
        return result;
    }

    /**
     * Get agent logs
     * @param {string} agentId - Agent ID
     * @param {number} lines - Number of lines (default 100)
     * @returns {Object} { success, logs }
     */
    agentLogs(agentId, lines = 100) {
        return this._exec(
            `agent logs ${agentId} --lines ${lines}`,
            `Getting logs for ${agentId}`
        );
    }

    /**
     * Check agent status
     * @returns {Object} { success, running_count, agents }
     */
    agentStatus() {
        const result = this.agentList();
        if (result.success) {
            const running = result.agents.filter(a => a.state === 'Running').length;
            return { ...result, running_count: running };
        }
        return result;
    }

    // ═══════════════════════════════════════════════════════════════════════
    // SECURITY ADMINISTRATION
    // ═══════════════════════════════════════════════════════════════════════

    /**
     * Get security posture summary
     * @returns {Object} { success, posture, message }
     */
    securityStatus() {
        return this._exec('security status', 'Getting security status');
    }

    /**
     * Run compliance audit
     * @returns {Object} { success, audit_results, message }
     */
    securityAudit() {
        return this._exec('security audit', 'Running security audit');
    }

    /**
     * Rotate cryptographic keys
     * @returns {Object} { success, message }
     */
    securityRotateKeys() {
        return this._exec('security rotate-keys', 'Rotating keys');
    }

    /**
     * Show ACL rules
     * @returns {Object} { success, rules }
     */
    aclShow() {
        const result = this._exec('security acl show', 'Getting ACL rules');
        if (result.success) {
            return { ...result, rules: this._parseAclRules(result.output) };
        }
        return result;
    }

    /**
     * Add ACL rule
     * @param {string} peer - Peer ID or pattern
     * @param {string} action - 'allow' or 'deny'
     * @param {string} operation - Operation (exec, shell, file, tunnel, agent, *)
     * @returns {Object} { success, message }
     */
    aclAdd(peer, action, operation) {
        const rule = `${peer}:${action}:${operation}`;
        return this._exec(`security acl add "${rule}"`, `Adding ACL rule: ${rule}`);
    }

    /**
     * Remove ACL rule
     * @param {string} ruleId - Rule ID
     * @returns {Object} { success, message }
     */
    aclRemove(ruleId) {
        return this._exec(`security acl remove ${ruleId}`, `Removing ACL rule ${ruleId}`);
    }

    // ═══════════════════════════════════════════════════════════════════════
    // ADMINISTRATION
    // ═══════════════════════════════════════════════════════════════════════

    /**
     * Generate new keypair
     * @param {string} outputDir - Output directory (default: /etc/insa-vpn)
     * @returns {Object} { success, public_key_path, private_key_path }
     */
    keygen(outputDir = '/etc/insa-vpn') {
        return this._exec(
            `admin keygen --output "${outputDir}"`,
            `Generating keypair in ${outputDir}`
        );
    }

    /**
     * Export configuration for peer distribution
     * @param {string} outputFile - Output file path
     * @returns {Object} { success, message }
     */
    exportConfig(outputFile) {
        return this._exec(
            `admin export-config "${outputFile}"`,
            `Exporting config to ${outputFile}`
        );
    }

    /**
     * Import peer configuration
     * @param {string} configFile - Configuration file path
     * @returns {Object} { success, message }
     */
    importPeer(configFile) {
        return this._exec(
            `admin import-peer "${configFile}"`,
            `Importing peer from ${configFile}`
        );
    }

    /**
     * Get Prometheus metrics
     * @returns {Object} { success, metrics }
     */
    metrics() {
        return this._exec('admin metrics', 'Getting metrics');
    }

    /**
     * Run health check
     * @returns {Object} { success, healthy, checks }
     */
    health() {
        const result = this._exec('admin health', 'Running health check');
        if (result.success) {
            return {
                ...result,
                healthy: !result.output.toLowerCase().includes('unhealthy') &&
                        !result.output.toLowerCase().includes('failed'),
            };
        }
        return result;
    }

    /**
     * Validate configuration file
     * @returns {Object} { success, valid, errors }
     */
    validateConfig() {
        const result = this._exec('admin validate-config', 'Validating config');
        return {
            ...result,
            valid: result.success && !result.output.includes('error'),
        };
    }

    // ═══════════════════════════════════════════════════════════════════════
    // COMPOSITE OPERATIONS
    // ═══════════════════════════════════════════════════════════════════════

    /**
     * Full health check across all components
     * @returns {Object} { success, components, issues, recommendations }
     */
    fullHealthCheck() {
        const components = {};
        const issues = [];
        const recommendations = [];

        // Check daemon
        const daemon = this.daemonStatus();
        components.daemon = daemon.running ? 'healthy' : 'unhealthy';
        if (!daemon.running) {
            issues.push('Daemon not running');
            recommendations.push('Start daemon: insa-vpn daemon start');
        }

        // Check tunnel
        const tunnel = this.tunnelStatus();
        components.tunnel = tunnel.state === 'Up' ? 'healthy' : 'unhealthy';
        if (tunnel.state !== 'Up') {
            issues.push(`Tunnel state: ${tunnel.state}`);
            recommendations.push('Bring up tunnel: insa-vpn tunnel up');
        }

        // Check mesh peers
        const peers = this.meshPeers();
        const connectedPeers = peers.peers?.filter(p => p.state === 'Connected').length || 0;
        const totalPeers = peers.peers?.length || 0;
        components.mesh = connectedPeers === totalPeers ? 'healthy' : 'degraded';
        if (connectedPeers < totalPeers) {
            issues.push(`${totalPeers - connectedPeers} peers disconnected`);
            recommendations.push('Check peer connectivity: insa-vpn mesh peers');
        }

        // Check admin health
        const health = this.health();
        components.admin = health.healthy ? 'healthy' : 'unhealthy';
        if (!health.healthy) {
            issues.push('Admin health check failed');
            recommendations.push('Review: insa-vpn admin health');
        }

        return {
            success: issues.length === 0,
            overall: issues.length === 0 ? 'healthy' : 'unhealthy',
            components,
            issues,
            recommendations,
            summary: {
                daemon_running: daemon.running,
                tunnel_state: tunnel.state,
                connected_peers: connectedPeers,
                total_peers: totalPeers,
            },
        };
    }

    /**
     * Deploy file to all peers
     * @param {string} localPath - Local file path
     * @param {string} remotePath - Remote destination path
     * @returns {Object} { success, results }
     */
    deployToAll(localPath, remotePath) {
        const results = {};
        for (const peerId of Object.keys(NODES)) {
            results[peerId] = this.filePush(localPath, peerId, remotePath);
        }
        return {
            success: Object.values(results).every(r => r.success),
            results,
        };
    }

    /**
     * Deploy VPN binary to a single peer
     * @param {string} peerId - Peer ID
     * @param {Object} options - { restart: true, backup: true }
     * @returns {Object} { success, steps, message }
     */
    deployVpnToPeer(peerId, options = { restart: true, backup: true }) {
        const steps = [];
        const binaryPath = INSA_VPN_BIN;
        const remoteTmp = '/tmp/insa-vpn-new';
        const remoteTarget = '/usr/local/bin/insa-vpn';

        // Step 1: Push binary
        const push = this.filePush(binaryPath, peerId, remoteTmp);
        steps.push({ step: 'push_binary', ...push });
        if (!push.success) {
            return { success: false, steps, message: `Failed to push binary to ${peerId}` };
        }

        // Step 2: Backup existing (optional)
        if (options.backup) {
            const backup = this.exec(peerId, `sudo cp ${remoteTarget} ${remoteTarget}.bak 2>/dev/null || true`);
            steps.push({ step: 'backup', ...backup });
        }

        // Step 3: Stop service
        if (options.restart) {
            const stop = this.exec(peerId, 'sudo systemctl stop insa-vpn.service 2>/dev/null || true');
            steps.push({ step: 'stop_service', ...stop });
        }

        // Step 4: Install binary
        const install = this.exec(peerId, `sudo mv ${remoteTmp} ${remoteTarget} && sudo chmod 755 ${remoteTarget}`);
        steps.push({ step: 'install', ...install });
        if (!install.success) {
            return { success: false, steps, message: `Failed to install binary on ${peerId}` };
        }

        // Step 5: Start service
        if (options.restart) {
            const start = this.exec(peerId, 'sudo systemctl start insa-vpn.service');
            steps.push({ step: 'start_service', ...start });
        }

        // Step 6: Verify
        const verify = this.exec(peerId, `${remoteTarget} --version`);
        steps.push({ step: 'verify', ...verify });

        return {
            success: verify.success,
            steps,
            message: verify.success ? `VPN deployed to ${peerId}: ${verify.stdout}` : `Deploy failed on ${peerId}`,
            version: verify.stdout?.trim() || 'unknown',
        };
    }

    /**
     * Deploy VPN binary to all connected peers
     * @param {Object} options - { restart: true, backup: true, parallel: false }
     * @returns {Object} { success, results, summary }
     */
    deployVpnToAllPeers(options = { restart: true, backup: true }) {
        const results = {};
        const peers = this.meshPeers();

        if (!peers.success) {
            return { success: false, message: 'Failed to get peer list', peers };
        }

        const connectedPeers = peers.peers.filter(p => p.state === 'connected' || p.state === 'Connected');

        for (const peer of connectedPeers) {
            console.log(`[DEPLOY] Deploying to ${peer.id}...`);
            results[peer.id] = this.deployVpnToPeer(peer.id, options);
        }

        const successful = Object.values(results).filter(r => r.success).length;
        const failed = Object.values(results).filter(r => !r.success).length;

        return {
            success: failed === 0,
            results,
            summary: {
                total: connectedPeers.length,
                successful,
                failed,
                peers: connectedPeers.map(p => p.id),
            },
        };
    }

    /**
     * Rollback VPN on peer to backup version
     * @param {string} peerId - Peer ID
     * @returns {Object} { success, message }
     */
    rollbackVpn(peerId) {
        const steps = [];
        const remoteTarget = '/usr/local/bin/insa-vpn';
        const backup = `${remoteTarget}.bak`;

        // Check backup exists
        const check = this.exec(peerId, `test -f ${backup} && echo "exists"`);
        if (!check.success || !check.stdout?.includes('exists')) {
            return { success: false, message: `No backup found on ${peerId}` };
        }

        // Stop, rollback, start
        const stop = this.exec(peerId, 'sudo systemctl stop insa-vpn.service');
        steps.push({ step: 'stop', ...stop });

        const restore = this.exec(peerId, `sudo mv ${backup} ${remoteTarget}`);
        steps.push({ step: 'restore', ...restore });

        const start = this.exec(peerId, 'sudo systemctl start insa-vpn.service');
        steps.push({ step: 'start', ...start });

        const verify = this.exec(peerId, `${remoteTarget} --version`);
        steps.push({ step: 'verify', ...verify });

        return {
            success: verify.success,
            steps,
            message: `Rolled back ${peerId} to: ${verify.stdout?.trim()}`,
        };
    }

    /**
     * Check VPN version on all peers
     * @returns {Object} { success, versions }
     */
    checkVersions() {
        const versions = {};
        const peers = this.meshPeers();

        if (!peers.success) {
            return { success: false, message: 'Failed to get peer list' };
        }

        // Local version
        try {
            const local = execSync(`${INSA_VPN_BIN} --version`, { encoding: 'utf8' }).trim();
            versions['local'] = local;
        } catch (e) {
            versions['local'] = 'error';
        }

        // Remote versions
        for (const peer of peers.peers) {
            const result = this.exec(peer.id, `${INSA_VPN_BIN} --version 2>/dev/null || echo "not installed"`);
            versions[peer.id] = result.success ? result.stdout?.trim() : 'unreachable';
        }

        return { success: true, versions };
    }

    /**
     * Quick network test across all peers
     * @returns {Object} { success, results }
     */
    quickNetworkTest() {
        const results = {};
        for (const peerId of Object.keys(NODES)) {
            const ping = this.meshPing(peerId);
            const exec = this.exec(peerId, 'hostname');
            results[peerId] = {
                reachable: ping.success,
                latency_ms: ping.latency_ms,
                exec_works: exec.success,
                hostname: exec.success ? exec.stdout.trim() : null,
            };
        }
        return {
            success: Object.values(results).every(r => r.reachable),
            results,
        };
    }

    /**
     * Get comprehensive status summary
     * @returns {Object} Full system status
     */
    summary() {
        return {
            daemon: this.daemonStatus(),
            tunnel: this.tunnelStatus(),
            mesh: this.meshPeers(),
            agents: this.agentList(),
            health: this.health(),
        };
    }

    // ═══════════════════════════════════════════════════════════════════════
    // UTILITY METHODS
    // ═══════════════════════════════════════════════════════════════════════

    /**
     * Get node info by ID
     * @param {string} nodeId - Node ID
     * @returns {Object|null} Node info
     */
    getNode(nodeId) {
        return NODES[nodeId] || null;
    }

    /**
     * List all known nodes
     * @returns {Object} All nodes
     */
    listNodes() {
        return { ...NODES };
    }

    // ═══════════════════════════════════════════════════════════════════════
    // INTERNAL HELPERS
    // ═══════════════════════════════════════════════════════════════════════

    _exec(cmd, description = '') {
        try {
            const fullCmd = `${INSA_VPN_BIN} -c "${this.configPath}" ${cmd}`;
            if (this.verbose) {
                console.log(`[INSA-VPN] ${description}: ${fullCmd}`);
            }
            const output = execSync(fullCmd, {
                encoding: 'utf8',
                timeout: 60000,
                maxBuffer: 10 * 1024 * 1024,
            });
            return { success: true, message: description, output: output.trim() };
        } catch (error) {
            return {
                success: false,
                message: `${description} failed`,
                error: error.message,
                output: error.stdout?.toString() || '',
                stderr: error.stderr?.toString() || '',
            };
        }
    }

    _extractField(text, field) {
        const regex = new RegExp(`${field}[:\\s]+([^\\n]+)`, 'i');
        const match = text.match(regex);
        return match ? match[1].trim() : null;
    }

    _parsePeers(output) {
        const peers = [];
        const lines = output.split('\n').filter(l => l.trim() && !l.startsWith('─'));
        for (const line of lines) {
            const parts = line.split(/\s{2,}/).filter(p => p.trim());
            if (parts.length >= 3 && !parts[0].toLowerCase().includes('id')) {
                peers.push({
                    id: parts[0],
                    name: parts[1] || parts[0],
                    state: parts[2] || 'Unknown',
                    ip: parts[3] || NODES[parts[0]]?.ip || null,
                });
            }
        }
        return peers;
    }

    _parseAgents(output) {
        const agents = [];
        const lines = output.split('\n').filter(l => l.trim() && !l.startsWith('─'));
        for (const line of lines) {
            const parts = line.split(/\s{2,}/).filter(p => p.trim());
            if (parts.length >= 3 && !parts[0].toLowerCase().includes('id')) {
                agents.push({
                    id: parts[0],
                    type: parts[1],
                    peer: parts[2],
                    state: parts[3] || 'Unknown',
                });
            }
        }
        return agents;
    }

    _parseAclRules(output) {
        const rules = [];
        const lines = output.split('\n').filter(l => l.trim() && !l.startsWith('─'));
        for (const line of lines) {
            const match = line.match(/(\S+)\s+(\S+)\s+(\S+)\s+(\S+)/);
            if (match && !match[1].toLowerCase().includes('peer')) {
                rules.push({
                    id: match[1],
                    peer: match[2],
                    action: match[3],
                    operation: match[4],
                });
            }
        }
        return rules;
    }
}

// Export for use in Claude Code skills
module.exports = InsaVpnSkill;

// CLI interface when run directly
if (require.main === module) {
    const args = process.argv.slice(2);
    const vpn = new InsaVpnSkill({ verbose: true });

    const commands = {
        'status': () => vpn.daemonStatus(),
        'health': () => vpn.fullHealthCheck(),
        'peers': () => vpn.meshPeers(),
        'ping': () => vpn.meshPing(args[1] || 'dev'),
        'exec': () => vpn.exec(args[1] || 'dev', args.slice(2).join(' ') || 'hostname'),
        'exec-all': () => vpn.execAll(args[1] || 'hostname'),
        'tunnel': () => vpn.tunnelStatus(),
        'failover': () => vpn.tunnelFailover(),
        'restore': () => vpn.tunnelRestore(),
        'agents': () => vpn.agentList(),
        'acl': () => vpn.aclShow(),
        'summary': () => vpn.summary(),
        'network-test': () => vpn.quickNetworkTest(),
        'nodes': () => vpn.listNodes(),
        'deploy': () => vpn.deployVpnToPeer(args[1] || 'dev'),
        'deploy-all': () => vpn.deployVpnToAllPeers(),
        'rollback': () => vpn.rollbackVpn(args[1] || 'dev'),
        'versions': () => vpn.checkVersions(),
        'help': () => ({
            success: true,
            commands: Object.keys(commands),
            usage: 'node index.cjs <command> [args...]',
            examples: [
                'node index.cjs status          - Check daemon status',
                'node index.cjs peers           - List mesh peers',
                'node index.cjs deploy dev      - Deploy VPN to dev peer',
                'node index.cjs deploy-all      - Deploy VPN to all peers',
                'node index.cjs versions        - Check versions on all peers',
                'node index.cjs rollback dev    - Rollback VPN on dev peer',
            ],
        }),
    };

    const cmd = args[0] || 'help';
    const handler = commands[cmd] || commands['help'];
    const result = handler();
    console.log(JSON.stringify(result, null, 2));
}
