#!/usr/bin/env node
/**
 * Master Dashboard Generator
 * Creates comprehensive dashboard for all servers and network devices
 */

const GrafanaSkill = require('./index.cjs');
const { exec } = require('child_process');
const util = require('util');
const execPromise = util.promisify(exec);

class MasterDashboardGenerator {
  constructor() {
    this.grafana = new GrafanaSkill();
  }

  async collectInfrastructureData() {
    console.log('Collecting infrastructure data...');

    // Get Docker containers
    const { stdout: dockerOutput } = await execPromise(
      'docker ps --format "{{.Names}}|{{.Status}}|{{.Ports}}" 2>/dev/null || echo ""'
    );
    const containers = dockerOutput.trim().split('\n')
      .filter(line => line)
      .map(line => {
        const [name, status, ports] = line.split('|');
        return { name, status, ports };
      });

    // Get Tailscale devices
    let devices = [];
    try {
      const { stdout: tailscaleOutput } = await execPromise(
        'tailscale status 2>/dev/null | tail -n +2 | awk \'{print $2 "|" $1}\' || echo ""'
      );
      devices = tailscaleOutput.trim().split('\n')
        .filter(line => line && line.includes('|'))
        .map(line => {
          const [ip, hostname] = line.split('|');
          return { hostname: hostname.trim(), ip: ip.trim() };
        });
    } catch (error) {
      console.log('   Warning: Could not fetch Tailscale devices');
    }

    // Get system info
    const { stdout: cpuInfo } = await execPromise('nproc 2>/dev/null || echo "unknown"');
    const { stdout: memInfo } = await execPromise('free -g | awk \'/Mem:/ {print $2}\' 2>/dev/null || echo "unknown"');
    const { stdout: diskInfo } = await execPromise('df -h / | awk \'NR==2 {print $2}\' 2>/dev/null || echo "unknown"');

    return {
      containers,
      devices,
      system: {
        cpuCores: cpuInfo.trim(),
        memoryGB: memInfo.trim(),
        diskSize: diskInfo.trim(),
      },
    };
  }

  generateDashboard(infraData) {
    const { containers, devices, system } = infraData;

    let panelId = 1;
    let yPos = 0;

    const panels = [];

    // ==================== HEADER ROW ====================
    panels.push({
      id: panelId++,
      title: 'INSA Infrastructure Overview',
      type: 'row',
      gridPos: { x: 0, y: yPos++, w: 24, h: 1 },
      collapsed: false,
    });

    // ==================== SYSTEM STATS ====================
    panels.push({
      id: panelId++,
      title: 'Total Containers',
      type: 'stat',
      gridPos: { x: 0, y: yPos, w: 6, h: 4 },
      targets: [{
        datasource: { type: 'prometheus', uid: 'prometheus' },
        expr: 'count(container_last_seen{name!=""})',
        refId: 'A',
      }],
      options: {
        reduceOptions: { values: false, calcs: ['lastNotNull'] },
        text: { titleSize: 14, valueSize: 48 },
      },
      fieldConfig: {
        defaults: {
          color: { mode: 'thresholds' },
          thresholds: {
            mode: 'absolute',
            steps: [
              { value: 0, color: 'red' },
              { value: 10, color: 'yellow' },
              { value: 20, color: 'green' },
            ],
          },
        },
      },
    });

    panels.push({
      id: panelId++,
      title: 'Network Devices',
      type: 'stat',
      gridPos: { x: 6, y: yPos, w: 6, h: 4 },
      options: {
        reduceOptions: { values: false, calcs: ['lastNotNull'] },
        text: { titleSize: 14, valueSize: 48 },
      },
      fieldConfig: {
        defaults: {
          color: { mode: 'fixed', fixedColor: 'blue' },
          unit: 'short',
        },
        overrides: [],
      },
      targets: [{
        datasource: { type: 'prometheus', uid: 'prometheus' },
        expr: `vector(${devices.length})`,
        refId: 'A',
      }],
    });

    panels.push({
      id: panelId++,
      title: 'CPU Cores',
      type: 'stat',
      gridPos: { x: 12, y: yPos, w: 6, h: 4 },
      options: {
        reduceOptions: { values: false, calcs: ['lastNotNull'] },
        text: { titleSize: 14, valueSize: 48 },
      },
      fieldConfig: {
        defaults: {
          color: { mode: 'fixed', fixedColor: 'purple' },
          unit: 'short',
        },
      },
      targets: [{
        datasource: { type: 'prometheus', uid: 'prometheus' },
        expr: 'count(node_cpu_seconds_total{mode="idle"})',
        refId: 'A',
      }],
    });

    panels.push({
      id: panelId++,
      title: 'Memory Available',
      type: 'stat',
      gridPos: { x: 18, y: yPos, w: 6, h: 4 },
      options: {
        reduceOptions: { values: false, calcs: ['lastNotNull'] },
        text: { titleSize: 14, valueSize: 48 },
      },
      fieldConfig: {
        defaults: {
          color: { mode: 'thresholds' },
          thresholds: {
            mode: 'percentage',
            steps: [
              { value: 0, color: 'red' },
              { value: 20, color: 'yellow' },
              { value: 50, color: 'green' },
            ],
          },
          unit: 'bytes',
        },
      },
      targets: [{
        datasource: { type: 'prometheus', uid: 'prometheus' },
        expr: 'node_memory_MemAvailable_bytes',
        refId: 'A',
      }],
    });

    yPos += 4;

    // ==================== DOCKER CONTAINERS ROW ====================
    panels.push({
      id: panelId++,
      title: 'Docker Containers',
      type: 'row',
      gridPos: { x: 0, y: yPos++, w: 24, h: 1 },
      collapsed: false,
    });

    // Container status table
    panels.push({
      id: panelId++,
      title: 'Container Status',
      type: 'table',
      gridPos: { x: 0, y: yPos, w: 12, h: 8 },
      targets: [{
        datasource: { type: 'prometheus', uid: 'prometheus' },
        expr: 'container_last_seen{name!=""}',
        refId: 'A',
        format: 'table',
      }],
      transformations: [
        {
          id: 'organize',
          options: {
            excludeByName: { Time: true, __name__: true },
            indexByName: {},
            renameByName: {
              name: 'Container',
              image: 'Image',
              Value: 'Last Seen',
            },
          },
        },
      ],
      options: {
        showHeader: true,
        sortBy: [{ displayName: 'Container', desc: false }],
      },
    });

    // Container CPU usage
    panels.push({
      id: panelId++,
      title: 'Container CPU Usage',
      type: 'timeseries',
      gridPos: { x: 12, y: yPos, w: 12, h: 8 },
      targets: [{
        datasource: { type: 'prometheus', uid: 'prometheus' },
        expr: 'rate(container_cpu_usage_seconds_total{name!=""}[5m]) * 100',
        refId: 'A',
        legendFormat: '{{name}}',
      }],
      options: {
        legend: { displayMode: 'list', placement: 'bottom' },
        tooltip: { mode: 'multi', sort: 'desc' },
      },
      fieldConfig: {
        defaults: {
          color: { mode: 'palette-classic' },
          unit: 'percent',
          custom: {
            lineWidth: 1,
            fillOpacity: 10,
            spanNulls: false,
          },
        },
      },
    });

    yPos += 8;

    // Container memory usage
    panels.push({
      id: panelId++,
      title: 'Container Memory Usage',
      type: 'timeseries',
      gridPos: { x: 0, y: yPos, w: 12, h: 8 },
      targets: [{
        datasource: { type: 'prometheus', uid: 'prometheus' },
        expr: 'container_memory_usage_bytes{name!=""}',
        refId: 'A',
        legendFormat: '{{name}}',
      }],
      options: {
        legend: { displayMode: 'list', placement: 'bottom' },
        tooltip: { mode: 'multi', sort: 'desc' },
      },
      fieldConfig: {
        defaults: {
          color: { mode: 'palette-classic' },
          unit: 'bytes',
          custom: {
            lineWidth: 1,
            fillOpacity: 10,
          },
        },
      },
    });

    // Container network I/O
    panels.push({
      id: panelId++,
      title: 'Container Network I/O',
      type: 'timeseries',
      gridPos: { x: 12, y: yPos, w: 12, h: 8 },
      targets: [
        {
          datasource: { type: 'prometheus', uid: 'prometheus' },
          expr: 'rate(container_network_receive_bytes_total{name!=""}[5m])',
          refId: 'A',
          legendFormat: '{{name}} RX',
        },
        {
          datasource: { type: 'prometheus', uid: 'prometheus' },
          expr: 'rate(container_network_transmit_bytes_total{name!=""}[5m])',
          refId: 'B',
          legendFormat: '{{name}} TX',
        },
      ],
      options: {
        legend: { displayMode: 'list', placement: 'bottom' },
        tooltip: { mode: 'multi', sort: 'desc' },
      },
      fieldConfig: {
        defaults: {
          color: { mode: 'palette-classic' },
          unit: 'Bps',
          custom: {
            lineWidth: 1,
            fillOpacity: 10,
          },
        },
      },
    });

    yPos += 8;

    // ==================== NETWORK DEVICES ROW ====================
    panels.push({
      id: panelId++,
      title: 'Network Devices (Tailscale)',
      type: 'row',
      gridPos: { x: 0, y: yPos++, w: 24, h: 1 },
      collapsed: false,
    });

    // Device list table
    const deviceTableData = devices.map(d => `${d.hostname} (${d.ip})`).join(', ');
    panels.push({
      id: panelId++,
      title: 'Tailscale Network Devices',
      type: 'table',
      gridPos: { x: 0, y: yPos, w: 12, h: 6 },
      options: {
        showHeader: true,
      },
      fieldConfig: {
        defaults: {},
        overrides: [],
      },
      targets: [{
        datasource: { type: 'prometheus', uid: 'prometheus' },
        expr: 'tailscale_device_info',
        refId: 'A',
        format: 'table',
      }],
    });

    // Network throughput
    panels.push({
      id: panelId++,
      title: 'Network Throughput',
      type: 'timeseries',
      gridPos: { x: 12, y: yPos, w: 12, h: 6 },
      targets: [
        {
          datasource: { type: 'prometheus', uid: 'prometheus' },
          expr: 'rate(node_network_receive_bytes_total{device!~"lo|veth.*"}[5m])',
          refId: 'A',
          legendFormat: '{{device}} RX',
        },
        {
          datasource: { type: 'prometheus', uid: 'prometheus' },
          expr: 'rate(node_network_transmit_bytes_total{device!~"lo|veth.*"}[5m])',
          refId: 'B',
          legendFormat: '{{device}} TX',
        },
      ],
      fieldConfig: {
        defaults: {
          color: { mode: 'palette-classic' },
          unit: 'Bps',
          custom: {
            lineWidth: 1,
            fillOpacity: 10,
          },
        },
      },
    });

    yPos += 6;

    // ==================== SYSTEM HEALTH ROW ====================
    panels.push({
      id: panelId++,
      title: 'System Health',
      type: 'row',
      gridPos: { x: 0, y: yPos++, w: 24, h: 1 },
      collapsed: false,
    });

    // Disk usage
    panels.push({
      id: panelId++,
      title: 'Disk Usage',
      type: 'timeseries',
      gridPos: { x: 0, y: yPos, w: 8, h: 6 },
      targets: [{
        datasource: { type: 'prometheus', uid: 'prometheus' },
        expr: '(node_filesystem_size_bytes{fstype!~"tmpfs|fuse.*"} - node_filesystem_avail_bytes{fstype!~"tmpfs|fuse.*"}) / node_filesystem_size_bytes{fstype!~"tmpfs|fuse.*"} * 100',
        refId: 'A',
        legendFormat: '{{mountpoint}}',
      }],
      fieldConfig: {
        defaults: {
          color: { mode: 'thresholds' },
          thresholds: {
            mode: 'percentage',
            steps: [
              { value: 0, color: 'green' },
              { value: 70, color: 'yellow' },
              { value: 90, color: 'red' },
            ],
          },
          unit: 'percent',
          max: 100,
          min: 0,
        },
      },
    });

    // CPU usage
    panels.push({
      id: panelId++,
      title: 'CPU Usage',
      type: 'timeseries',
      gridPos: { x: 8, y: yPos, w: 8, h: 6 },
      targets: [{
        datasource: { type: 'prometheus', uid: 'prometheus' },
        expr: '100 - (avg by (instance) (irate(node_cpu_seconds_total{mode="idle"}[5m])) * 100)',
        refId: 'A',
      }],
      fieldConfig: {
        defaults: {
          color: { mode: 'thresholds' },
          thresholds: {
            mode: 'percentage',
            steps: [
              { value: 0, color: 'green' },
              { value: 70, color: 'yellow' },
              { value: 90, color: 'red' },
            ],
          },
          unit: 'percent',
          max: 100,
          min: 0,
        },
      },
    });

    // Memory usage
    panels.push({
      id: panelId++,
      title: 'Memory Usage',
      type: 'timeseries',
      gridPos: { x: 16, y: yPos, w: 8, h: 6 },
      targets: [{
        datasource: { type: 'prometheus', uid: 'prometheus' },
        expr: '(1 - (node_memory_MemAvailable_bytes / node_memory_MemTotal_bytes)) * 100',
        refId: 'A',
      }],
      fieldConfig: {
        defaults: {
          color: { mode: 'thresholds' },
          thresholds: {
            mode: 'percentage',
            steps: [
              { value: 0, color: 'green' },
              { value: 70, color: 'yellow' },
              { value: 90, color: 'red' },
            ],
          },
          unit: 'percent',
          max: 100,
          min: 0,
        },
      },
    });

    yPos += 6;

    // ==================== LOGS ROW ====================
    panels.push({
      id: panelId++,
      title: 'Logs & Alerts',
      type: 'row',
      gridPos: { x: 0, y: yPos++, w: 24, h: 1 },
      collapsed: false,
    });

    // Recent logs
    panels.push({
      id: panelId++,
      title: 'Recent Logs (Loki)',
      type: 'logs',
      gridPos: { x: 0, y: yPos, w: 24, h: 8 },
      targets: [{
        datasource: { type: 'loki', uid: 'loki' },
        expr: '{job=~".+"}',
        refId: 'A',
      }],
      options: {
        showTime: true,
        showLabels: false,
        showCommonLabels: false,
        wrapLogMessage: true,
        dedupStrategy: 'none',
      },
    });

    return {
      title: 'INSA Master Dashboard - Infrastructure Overview',
      uid: 'insa-master-dashboard',
      tags: ['master', 'overview', 'infrastructure', 'monitoring'],
      timezone: 'browser',
      schemaVersion: 36,
      version: 0,
      refresh: '30s',
      time: {
        from: 'now-6h',
        to: 'now',
      },
      timepicker: {
        refresh_intervals: ['10s', '30s', '1m', '5m', '15m', '30m', '1h'],
      },
      panels,
      editable: true,
      graphTooltip: 1,
    };
  }

  async create() {
    try {
      console.log('🚀 Creating INSA Master Dashboard...\n');

      // Collect infrastructure data
      const infraData = await this.collectInfrastructureData();

      console.log(`📊 Found:`);
      console.log(`   - ${infraData.containers.length} Docker containers`);
      console.log(`   - ${infraData.devices.length} Tailscale devices`);
      console.log(`   - System: ${infraData.system.cpuCores} CPU cores, ${infraData.system.memoryGB}GB RAM, ${infraData.system.diskSize} disk\n`);

      // Generate dashboard
      const dashboard = this.generateDashboard(infraData);

      // Create in Grafana
      const result = await this.grafana.createDashboard(dashboard, {
        overwrite: true,
        message: 'Master dashboard created/updated via MCP Grafana Skill',
      });

      console.log('✅ Master Dashboard Created Successfully!\n');
      console.log(`   Dashboard UID: ${result.uid}`);
      console.log(`   Dashboard URL: ${result.url}`);
      console.log(`   Dashboard ID: ${result.id}`);
      console.log(`\n   Access at: http://localhost:3000${result.url}`);

      return result;
    } catch (error) {
      console.error('❌ Error creating master dashboard:', error.message);
      throw error;
    }
  }
}

// Run if called directly
if (require.main === module) {
  const generator = new MasterDashboardGenerator();
  generator.create()
    .then(() => process.exit(0))
    .catch(err => {
      console.error(err);
      process.exit(1);
    });
}

module.exports = MasterDashboardGenerator;
