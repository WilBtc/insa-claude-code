/**
 * INSA Network Admin Skill for Claude Code
 * Memory-safe network administration using Rust tools
 */

const { execSync, spawn } = require('child_process');
const fs = require('fs');
const path = require('path');

const NET_SCAN_BIN = '/home/wil/rust-infra/target/release/net-scan';
const NETWORK_MAP_PATH = '/home/wil/.claude/skills/network-admin/network-map.json';

class NetworkAdmin {
    constructor() {
        this.scannerAvailable = fs.existsSync(NET_SCAN_BIN);
    }

    /**
     * Get network interfaces
     */
    interfaces() {
        if (this.scannerAvailable) {
            return execSync(`${NET_SCAN_BIN} interfaces`, { encoding: 'utf8' });
        }
        return execSync('ip -br addr show', { encoding: 'utf8' });
    }

    /**
     * Discover hosts on network
     * @param {string} network - CIDR notation (e.g., 192.168.0.0/24)
     * @param {string} format - 'text' or 'json'
     */
    discover(network = '192.168.0.0/24', format = 'json') {
        if (this.scannerAvailable) {
            const result = execSync(`${NET_SCAN_BIN} discover -n ${network} -f ${format}`, {
                encoding: 'utf8',
                timeout: 120000
            });
            return format === 'json' ? JSON.parse(result) : result;
        }
        // Fallback to nmap
        return execSync(`nmap -sn ${network} --min-rate 1000`, { encoding: 'utf8' });
    }

    /**
     * Scan ports on a host
     * @param {string} target - IP address
     * @param {string} ports - Port range (e.g., '1-1000' or '22,80,443')
     */
    scanPorts(target, ports = '1-1000') {
        if (this.scannerAvailable) {
            const result = execSync(`${NET_SCAN_BIN} ports -t ${target} -p ${ports} -f json`, {
                encoding: 'utf8',
                timeout: 300000
            });
            return JSON.parse(result);
        }
        return execSync(`nmap -p ${ports} ${target}`, { encoding: 'utf8' });
    }

    /**
     * Quick scan network with common ports
     * @param {string} network - CIDR notation
     */
    quickScan(network = '192.168.0.0/24') {
        if (this.scannerAvailable) {
            const result = execSync(`${NET_SCAN_BIN} quick -n ${network} -f json`, {
                encoding: 'utf8',
                timeout: 300000
            });
            return JSON.parse(result);
        }
        return execSync(`nmap -sV --top-ports 100 ${network}`, { encoding: 'utf8' });
    }

    /**
     * Generate and save network map
     * @param {string} network - CIDR notation
     */
    generateMap(network = '192.168.0.0/24') {
        if (this.scannerAvailable) {
            execSync(`${NET_SCAN_BIN} map -n ${network} -o ${NETWORK_MAP_PATH}`, {
                encoding: 'utf8',
                timeout: 600000
            });
            return JSON.parse(fs.readFileSync(NETWORK_MAP_PATH, 'utf8'));
        }
        return { error: 'Scanner not available' };
    }

    /**
     * Get cached network map
     */
    getMap() {
        if (fs.existsSync(NETWORK_MAP_PATH)) {
            return JSON.parse(fs.readFileSync(NETWORK_MAP_PATH, 'utf8'));
        }
        return null;
    }

    /**
     * List Docker networks
     */
    dockerNetworks() {
        const result = execSync('docker network ls --format "{{json .}}"', { encoding: 'utf8' });
        return result.trim().split('\n').map(line => JSON.parse(line));
    }

    /**
     * Inspect Docker network
     * @param {string} networkName - Network name or ID
     */
    inspectDockerNetwork(networkName) {
        const result = execSync(`docker network inspect ${networkName}`, { encoding: 'utf8' });
        return JSON.parse(result)[0];
    }

    /**
     * Get containers on a network
     * @param {string} networkName - Network name
     */
    containersOnNetwork(networkName) {
        const network = this.inspectDockerNetwork(networkName);
        const containers = network.Containers || {};
        return Object.entries(containers).map(([id, info]) => ({
            id: id.substring(0, 12),
            name: info.Name,
            ip: info.IPv4Address,
            mac: info.MacAddress
        }));
    }

    /**
     * Get VPN topology (Tailscale + PunchVPN)
     */
    vpnTopology() {
        const result = {
            tailscale: null,
            punchvpn: null
        };

        try {
            const tsStatus = execSync('tailscale status --json 2>/dev/null', { encoding: 'utf8' });
            result.tailscale = JSON.parse(tsStatus);
        } catch (e) {
            result.tailscale = { error: 'Tailscale not available' };
        }

        try {
            const pvStatus = execSync('punchvpn peers 2>/dev/null || echo "{}"', { encoding: 'utf8' });
            result.punchvpn = pvStatus.trim() || { peers: [] };
        } catch (e) {
            result.punchvpn = { error: 'PunchVPN not available' };
        }

        return result;
    }

    /**
     * Get routing table
     */
    routes() {
        const result = execSync('ip route', { encoding: 'utf8' });
        return result.trim().split('\n').map(line => {
            const parts = line.split(' ');
            return {
                destination: parts[0],
                via: parts.includes('via') ? parts[parts.indexOf('via') + 1] : null,
                dev: parts.includes('dev') ? parts[parts.indexOf('dev') + 1] : null,
                src: parts.includes('src') ? parts[parts.indexOf('src') + 1] : null
            };
        });
    }

    /**
     * Ping host with latency
     * @param {string} host - IP or hostname
     */
    ping(host, count = 3) {
        try {
            const result = execSync(`ping -c ${count} -W 2 ${host} 2>/dev/null`, { encoding: 'utf8' });
            const avgMatch = result.match(/avg[^=]*=\s*[\d.]+\/([\d.]+)/);
            return {
                host,
                reachable: true,
                latency_ms: avgMatch ? parseFloat(avgMatch[1]) : null
            };
        } catch (e) {
            return { host, reachable: false, latency_ms: null };
        }
    }

    /**
     * Check connectivity to critical hosts
     */
    healthCheck() {
        const criticalHosts = [
            { name: 'gateway', ip: '192.168.0.1' },
            { name: 'dev-server', ip: '192.168.0.141' },
            { name: 'tailscale-dev', ip: '100.64.0.4' },
            { name: 'dns-primary', ip: '8.8.8.8' },
            { name: 'dns-secondary', ip: '1.1.1.1' }
        ];

        return criticalHosts.map(h => ({
            ...h,
            ...this.ping(h.ip, 2)
        }));
    }

    /**
     * Get summary of network status
     */
    summary() {
        const interfaces = this.interfaces();
        const dockerNets = this.dockerNetworks();
        const health = this.healthCheck();
        const routes = this.routes();

        return {
            timestamp: new Date().toISOString(),
            interfaces_count: interfaces.split('\n').filter(l => l.includes(':')).length,
            docker_networks: dockerNets.length,
            routes_count: routes.length,
            health: health,
            critical_hosts_up: health.filter(h => h.reachable).length,
            critical_hosts_down: health.filter(h => !h.reachable).length
        };
    }
}

// CLI interface
if (require.main === module) {
    const admin = new NetworkAdmin();
    const cmd = process.argv[2];
    const arg = process.argv[3];

    switch (cmd) {
        case 'interfaces':
            console.log(admin.interfaces());
            break;
        case 'discover':
            console.log(JSON.stringify(admin.discover(arg || '192.168.0.0/24'), null, 2));
            break;
        case 'ports':
            console.log(JSON.stringify(admin.scanPorts(arg, process.argv[4]), null, 2));
            break;
        case 'quick':
            console.log(JSON.stringify(admin.quickScan(arg), null, 2));
            break;
        case 'map':
            console.log(JSON.stringify(admin.generateMap(arg), null, 2));
            break;
        case 'docker':
            console.log(JSON.stringify(admin.dockerNetworks(), null, 2));
            break;
        case 'vpn':
            console.log(JSON.stringify(admin.vpnTopology(), null, 2));
            break;
        case 'routes':
            console.log(JSON.stringify(admin.routes(), null, 2));
            break;
        case 'health':
            console.log(JSON.stringify(admin.healthCheck(), null, 2));
            break;
        case 'summary':
            console.log(JSON.stringify(admin.summary(), null, 2));
            break;
        default:
            console.log(`INSA Network Admin

Usage: node index.cjs <command> [args]

Commands:
  interfaces          Show network interfaces
  discover [network]  Discover hosts (default: 192.168.0.0/24)
  ports <ip> [range]  Scan ports on host
  quick [network]     Quick scan with common ports
  map [network]       Generate network map
  docker              List Docker networks
  vpn                 Show VPN topology
  routes              Show routing table
  health              Check critical host connectivity
  summary             Network status summary
`);
    }
}

module.exports = NetworkAdmin;
