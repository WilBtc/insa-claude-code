/**
 * INSA Mesh VPN Skill for Claude Code
 * Full control over Punchhole P2P Mesh VPN
 *
 * Features:
 * - Peer management
 * - Remote execution
 * - File transfers
 * - AI agent orchestration
 * - Security monitoring
 */

const { execSync, spawn } = require('child_process');
const fs = require('fs');
const path = require('path');

const MESH_BIN = '/usr/local/bin/punchhole-mesh';
const PUNCHVPN_BIN = '/usr/local/bin/punchvpn';
const CONFIG_PATH = path.join(process.env.HOME, '.config/punchhole-mesh/config.toml');

class MeshVPN {
    constructor() {
        this.meshAvailable = fs.existsSync(MESH_BIN);
        this.vpnAvailable = fs.existsSync(PUNCHVPN_BIN);
    }

    /**
     * Execute mesh command with error handling
     */
    _exec(cmd, timeout = 30000) {
        try {
            return execSync(`${MESH_BIN} ${cmd}`, {
                encoding: 'utf8',
                timeout,
                maxBuffer: 10 * 1024 * 1024
            }).trim();
        } catch (e) {
            return { error: e.message, stderr: e.stderr };
        }
    }

    // =========================================================================
    // MESH STATUS & PEERS
    // =========================================================================

    /**
     * Get mesh daemon status
     */
    status() {
        return this._exec('status');
    }

    /**
     * List all peers with connection status
     */
    peers() {
        const output = this._exec('peers');
        if (typeof output === 'string') {
            const lines = output.split('\n').filter(l => l.includes('100.64'));
            return lines.map(line => {
                const match = line.match(/([●○])\s+(\w+)\s+([\d.:]+)\s+\[(\w+)\]/);
                if (match) {
                    return {
                        online: match[1] === '●',
                        nodeId: match[2],
                        address: match[3],
                        status: match[4]
                    };
                }
                return null;
            }).filter(Boolean);
        }
        return output;
    }

    /**
     * Get list of online peers
     */
    onlinePeers() {
        const peers = this.peers();
        if (Array.isArray(peers)) {
            return peers.filter(p => p.online);
        }
        return [];
    }

    /**
     * Check if specific peer is online
     */
    isPeerOnline(nodeId) {
        const peers = this.peers();
        if (Array.isArray(peers)) {
            const peer = peers.find(p => p.nodeId === nodeId);
            return peer ? peer.online : false;
        }
        return false;
    }

    // =========================================================================
    // REMOTE EXECUTION
    // =========================================================================

    /**
     * Execute command on remote peer
     * @param {string} nodeId - Target peer (nas1, dev, gateway)
     * @param {string} command - Command to execute
     */
    exec(nodeId, command) {
        return this._exec(`exec ${nodeId} "${command}"`, 60000);
    }

    /**
     * Run script on remote peer
     * @param {string} nodeId - Target peer
     * @param {string} scriptPath - Path to script
     */
    run(nodeId, scriptPath) {
        return this._exec(`run ${nodeId} "${scriptPath}"`, 120000);
    }

    /**
     * Open interactive shell to peer (returns command string)
     * @param {string} nodeId - Target peer
     */
    shellCommand(nodeId) {
        return `${MESH_BIN} shell ${nodeId}`;
    }

    /**
     * Execute on all online peers
     * @param {string} command - Command to execute
     */
    execAll(command) {
        const peers = this.onlinePeers();
        const results = {};
        for (const peer of peers) {
            results[peer.nodeId] = this.exec(peer.nodeId, command);
        }
        return results;
    }

    // =========================================================================
    // FILE TRANSFER
    // =========================================================================

    /**
     * Push file to remote peer
     * @param {string} localPath - Local file path
     * @param {string} remotePath - Remote path (format: nodeId:/path)
     */
    push(localPath, remotePath) {
        return this._exec(`file push "${localPath}" "${remotePath}"`, 300000);
    }

    /**
     * Pull file from remote peer
     * @param {string} remotePath - Remote path (format: nodeId:/path)
     * @param {string} localPath - Local destination
     */
    pull(remotePath, localPath) {
        return this._exec(`file pull "${remotePath}" "${localPath}"`, 300000);
    }

    /**
     * Sync directory with remote peer
     * @param {string} localDir - Local directory
     * @param {string} remoteDir - Remote directory (format: nodeId:/path)
     */
    sync(localDir, remoteDir) {
        return this._exec(`file sync "${localDir}" "${remoteDir}"`, 600000);
    }

    // =========================================================================
    // AI AGENT MANAGEMENT
    // =========================================================================

    /**
     * Start AI agent on peer
     * @param {string} agentType - Agent type (claude-code, ollama, custom)
     * @param {string} nodeId - Target peer
     */
    agentStart(agentType, nodeId) {
        return this._exec(`agent start ${agentType} --peer ${nodeId}`, 60000);
    }

    /**
     * Stop AI agent on peer
     * @param {string} agentType - Agent type
     * @param {string} nodeId - Target peer
     */
    agentStop(agentType, nodeId) {
        return this._exec(`agent stop ${agentType} --peer ${nodeId}`);
    }

    /**
     * Get agent status
     * @param {string} agentType - Agent type (optional)
     * @param {boolean} all - Check all peers
     */
    agentStatus(agentType = '', all = true) {
        const allFlag = all ? '--all' : '';
        return this._exec(`agent status ${agentType} ${allFlag}`);
    }

    /**
     * List running agents on all peers
     */
    agentList() {
        return this._exec('agent list');
    }

    /**
     * Send task to AI agent
     * @param {string} agentType - Agent type
     * @param {string} nodeId - Target peer
     * @param {string} task - Task description
     */
    agentTask(agentType, nodeId, task) {
        return this._exec(`agent task ${agentType} --peer ${nodeId} "${task}"`, 120000);
    }

    // =========================================================================
    // SECURITY
    // =========================================================================

    /**
     * Get security status
     */
    security() {
        return this._exec('security');
    }

    /**
     * Manage secrets vault
     * @param {string} action - list, get, set, delete
     * @param {string} key - Secret key
     * @param {string} value - Secret value (for set)
     */
    secrets(action, key = '', value = '') {
        switch (action) {
            case 'list':
                return this._exec('secrets list');
            case 'get':
                return this._exec(`secrets get ${key}`);
            case 'set':
                return this._exec(`secrets set ${key} "${value}"`);
            case 'delete':
                return this._exec(`secrets delete ${key}`);
            default:
                return { error: 'Invalid action' };
        }
    }

    // =========================================================================
    // DEPLOYMENT
    // =========================================================================

    /**
     * Deploy configuration to peer
     * @param {string} nodeId - Target peer
     * @param {string} configPath - Config file path
     */
    deploy(nodeId, configPath) {
        return this._exec(`deploy ${configPath} --peer ${nodeId}`, 120000);
    }

    /**
     * Deploy to all online peers
     * @param {string} configPath - Config file path
     */
    deployAll(configPath) {
        return this._exec(`deploy ${configPath} --all`, 300000);
    }

    // =========================================================================
    // DAEMON CONTROL
    // =========================================================================

    /**
     * Start mesh daemon
     * @param {boolean} foreground - Run in foreground
     */
    start(foreground = false) {
        const fg = foreground ? '--foreground' : '';
        return this._exec(`start ${fg}`, 10000);
    }

    /**
     * Stop mesh daemon
     */
    stop() {
        return this._exec('stop');
    }

    /**
     * Validate configuration
     */
    validate() {
        return this._exec('validate');
    }

    // =========================================================================
    // UTILITY
    // =========================================================================

    /**
     * Get mesh configuration
     */
    getConfig() {
        if (fs.existsSync(CONFIG_PATH)) {
            return fs.readFileSync(CONFIG_PATH, 'utf8');
        }
        return { error: 'Config not found' };
    }

    /**
     * Get comprehensive mesh summary
     */
    summary() {
        const peers = this.peers();
        const onlinePeers = Array.isArray(peers) ? peers.filter(p => p.online) : [];
        const offlinePeers = Array.isArray(peers) ? peers.filter(p => !p.online) : [];

        return {
            timestamp: new Date().toISOString(),
            daemon: 'running',
            totalPeers: Array.isArray(peers) ? peers.length : 0,
            onlinePeers: onlinePeers.length,
            offlinePeers: offlinePeers.length,
            peers: peers,
            nodeId: 'nas1',
            listenAddr: '0.0.0.0:9010',
            meshId: 'insa-mesh'
        };
    }

    /**
     * Health check - verify connectivity to all peers
     */
    healthCheck() {
        const peers = this.peers();
        if (!Array.isArray(peers)) return { error: 'Could not get peers' };

        const results = peers.map(peer => {
            if (peer.online) {
                const pingResult = this.exec(peer.nodeId, 'echo pong');
                return {
                    ...peer,
                    responsive: pingResult === 'pong' || pingResult.includes('pong')
                };
            }
            return { ...peer, responsive: false };
        });

        return {
            timestamp: new Date().toISOString(),
            peers: results,
            healthy: results.filter(p => p.responsive).length,
            unhealthy: results.filter(p => !p.responsive).length
        };
    }
}

// CLI interface
if (require.main === module) {
    const mesh = new MeshVPN();
    const cmd = process.argv[2];
    const arg1 = process.argv[3];
    const arg2 = process.argv[4];
    const arg3 = process.argv[5];

    switch (cmd) {
        case 'status':
            console.log(mesh.status());
            break;
        case 'peers':
            console.log(JSON.stringify(mesh.peers(), null, 2));
            break;
        case 'online':
            console.log(JSON.stringify(mesh.onlinePeers(), null, 2));
            break;
        case 'exec':
            if (!arg1 || !arg2) {
                console.log('Usage: mesh-vpn exec <nodeId> "<command>"');
            } else {
                console.log(mesh.exec(arg1, arg2));
            }
            break;
        case 'exec-all':
            console.log(JSON.stringify(mesh.execAll(arg1), null, 2));
            break;
        case 'push':
            console.log(mesh.push(arg1, arg2));
            break;
        case 'pull':
            console.log(mesh.pull(arg1, arg2));
            break;
        case 'agent-start':
            console.log(mesh.agentStart(arg1, arg2));
            break;
        case 'agent-stop':
            console.log(mesh.agentStop(arg1, arg2));
            break;
        case 'agent-status':
            console.log(mesh.agentStatus(arg1));
            break;
        case 'agent-list':
            console.log(mesh.agentList());
            break;
        case 'security':
            console.log(mesh.security());
            break;
        case 'summary':
            console.log(JSON.stringify(mesh.summary(), null, 2));
            break;
        case 'health':
            console.log(JSON.stringify(mesh.healthCheck(), null, 2));
            break;
        default:
            console.log(`INSA Mesh VPN Skill

Usage: node index.cjs <command> [args]

PEER MANAGEMENT:
  status              Show mesh daemon status
  peers               List all peers (JSON)
  online              List online peers only
  health              Health check all peers

REMOTE EXECUTION:
  exec <node> <cmd>   Execute command on peer
  exec-all <cmd>      Execute on all online peers

FILE TRANSFER:
  push <local> <remote>   Push file (remote: node:/path)
  pull <remote> <local>   Pull file from peer

AI AGENTS:
  agent-start <type> <node>   Start agent (claude-code, ollama)
  agent-stop <type> <node>    Stop agent
  agent-status [type]         Check agent status
  agent-list                  List running agents

SECURITY:
  security            Show security status
  summary             Full mesh summary

NODES:
  nas1     → 100.64.0.3:9010  (this server)
  dev      → 100.64.0.4:9000  (dev server)
  gateway  → 100.64.0.5:9000  (security node)
  pixel9   → 100.64.0.8:9000  (mobile admin)
`);
    }
}

module.exports = MeshVPN;
