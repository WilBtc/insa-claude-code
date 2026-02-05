#!/usr/bin/env node
/**
 * MCP Grafana Skill - Full Control Over Grafana
 *
 * Capabilities:
 * - Dashboard management (create, update, delete, list)
 * - Data source management (Prometheus, Loki, TimescaleDB, PostgreSQL, etc.)
 * - Alert management
 * - User/team management
 * - Annotation management
 * - Folder organization
 * - Provisioning automation
 *
 * Auto-detects keywords: grafana, dashboard, visualization, metrics, monitoring
 */

const fs = require('fs');
const path = require('path');
const { exec } = require('child_process');
const util = require('util');
const execPromise = util.promisify(exec);

class GrafanaSkill {
  constructor() {
    this.name = 'mcp-grafana';
    this.version = '1.0.0';
    this.baseUrl = process.env.GRAFANA_URL || 'http://localhost:3002';  // grafana-analytics instance
    this.token = null;
    this.initialized = false;
  }

  async initialize() {
    if (this.initialized) return;

    // Load Grafana token
    try {
      const tokenFile = path.join(process.env.HOME, '.grafana_token');
      const tokenContent = fs.readFileSync(tokenFile, 'utf8');
      const match = tokenContent.match(/GRAFANA_SERVICE_ACCOUNT_TOKEN="([^"]+)"/);
      if (match) {
        this.token = match[1];
        this.initialized = true;
      }
    } catch (error) {
      throw new Error(`Failed to load Grafana token: ${error.message}`);
    }
  }

  async apiCall(endpoint, options = {}) {
    await this.initialize();

    const method = options.method || 'GET';
    const headers = {
      'Authorization': `Bearer ${this.token}`,
      'Content-Type': 'application/json',
    };

    let curlCmd = `curl -s -X ${method} -H 'Authorization: Bearer ${this.token}' -H 'Content-Type: application/json'`;

    if (options.data) {
      const dataStr = JSON.stringify(options.data).replace(/'/g, "'\\''");
      curlCmd += ` -d '${dataStr}'`;
    }

    curlCmd += ` "${this.baseUrl}${endpoint}"`;

    try {
      const { stdout, stderr } = await execPromise(curlCmd);
      if (stderr && !stdout) throw new Error(stderr);
      return JSON.parse(stdout || '{}');
    } catch (error) {
      throw new Error(`Grafana API call failed: ${error.message}`);
    }
  }

  // ==================== DASHBOARD MANAGEMENT ====================

  async listDashboards(options = {}) {
    const { limit = 100, query = '', tag = '', type = 'dash-db' } = options;

    let endpoint = `/api/search?type=${type}&limit=${limit}`;
    if (query) endpoint += `&query=${encodeURIComponent(query)}`;
    if (tag) endpoint += `&tag=${encodeURIComponent(tag)}`;

    const dashboards = await this.apiCall(endpoint);

    return {
      count: dashboards.length,
      dashboards: dashboards.map(d => ({
        uid: d.uid,
        title: d.title,
        url: d.url,
        type: d.type,
        tags: d.tags,
        uri: d.uri,
        folderTitle: d.folderTitle,
      })),
    };
  }

  async getDashboard(uid) {
    const result = await this.apiCall(`/api/dashboards/uid/${uid}`);
    return result.dashboard;
  }

  async createDashboard(dashboard, options = {}) {
    const { folderId = 0, overwrite = false, message = 'Created via MCP Grafana Skill' } = options;

    const payload = {
      dashboard: {
        ...dashboard,
        id: null, // Let Grafana assign ID
      },
      folderId,
      overwrite,
      message,
    };

    return await this.apiCall('/api/dashboards/db', {
      method: 'POST',
      data: payload,
    });
  }

  async updateDashboard(uid, updates, message = 'Updated via MCP Grafana Skill') {
    const existing = await this.getDashboard(uid);
    const updated = { ...existing, ...updates };

    return await this.createDashboard(updated, { overwrite: true, message });
  }

  async deleteDashboard(uid) {
    return await this.apiCall(`/api/dashboards/uid/${uid}`, { method: 'DELETE' });
  }

  // ==================== DATA SOURCE MANAGEMENT ====================

  async listDataSources() {
    const dataSources = await this.apiCall('/api/datasources');

    return {
      count: dataSources.length,
      dataSources: dataSources.map(ds => ({
        id: ds.id,
        uid: ds.uid,
        name: ds.name,
        type: ds.type,
        url: ds.url,
        isDefault: ds.isDefault,
        jsonData: ds.jsonData,
      })),
    };
  }

  async getDataSource(id) {
    return await this.apiCall(`/api/datasources/${id}`);
  }

  async createDataSource(config) {
    return await this.apiCall('/api/datasources', {
      method: 'POST',
      data: config,
    });
  }

  async updateDataSource(id, config) {
    return await this.apiCall(`/api/datasources/${id}`, {
      method: 'PUT',
      data: config,
    });
  }

  async deleteDataSource(id) {
    return await this.apiCall(`/api/datasources/${id}`, { method: 'DELETE' });
  }

  // ==================== ALERT MANAGEMENT ====================

  async listAlerts(options = {}) {
    const { dashboardId, panelId, state, limit = 100 } = options;

    let endpoint = `/api/alerts?limit=${limit}`;
    if (dashboardId) endpoint += `&dashboardId=${dashboardId}`;
    if (panelId) endpoint += `&panelId=${panelId}`;
    if (state) endpoint += `&state=${state}`;

    return await this.apiCall(endpoint);
  }

  async pauseAlert(alertId, paused = true) {
    return await this.apiCall(`/api/alerts/${alertId}/pause`, {
      method: 'POST',
      data: { paused },
    });
  }

  // ==================== ANNOTATION MANAGEMENT ====================

  async createAnnotation(annotation) {
    return await this.apiCall('/api/annotations', {
      method: 'POST',
      data: annotation,
    });
  }

  async listAnnotations(options = {}) {
    const { from, to, limit = 100, tags, type } = options;

    let endpoint = `/api/annotations?limit=${limit}`;
    if (from) endpoint += `&from=${from}`;
    if (to) endpoint += `&to=${to}`;
    if (tags) endpoint += `&tags=${tags.join(',')}`;
    if (type) endpoint += `&type=${type}`;

    return await this.apiCall(endpoint);
  }

  // ==================== FOLDER MANAGEMENT ====================

  async listFolders() {
    return await this.apiCall('/api/folders');
  }

  async createFolder(title, uid = null) {
    return await this.apiCall('/api/folders', {
      method: 'POST',
      data: { title, uid },
    });
  }

  async deleteFolder(uid) {
    return await this.apiCall(`/api/folders/${uid}`, { method: 'DELETE' });
  }

  // ==================== HEALTH & STATUS ====================

  async getHealth() {
    try {
      const health = await this.apiCall('/api/health');
      return { status: 'ok', ...health };
    } catch (error) {
      return { status: 'error', error: error.message };
    }
  }

  async getStatus() {
    const [health, datasources, dashboards] = await Promise.all([
      this.getHealth(),
      this.listDataSources(),
      this.listDashboards({ limit: 1000 }),
    ]);

    return {
      health,
      datasourceCount: datasources.count,
      dashboardCount: dashboards.count,
      baseUrl: this.baseUrl,
    };
  }

  // ==================== PROVISIONING HELPERS ====================

  async provisionPrometheusDataSource(name, url, options = {}) {
    return await this.createDataSource({
      name,
      type: 'prometheus',
      url,
      access: 'proxy',
      isDefault: options.isDefault || false,
      jsonData: {
        httpMethod: 'POST',
        timeInterval: options.scrapeInterval || '15s',
        ...options.jsonData,
      },
    });
  }

  async provisionLokiDataSource(name, url, options = {}) {
    return await this.createDataSource({
      name,
      type: 'loki',
      url,
      access: 'proxy',
      isDefault: options.isDefault || false,
      jsonData: {
        maxLines: options.maxLines || 1000,
        ...options.jsonData,
      },
    });
  }

  async provisionPostgresDataSource(name, host, database, options = {}) {
    return await this.createDataSource({
      name,
      type: 'postgres',
      url: host,
      database,
      user: options.user || 'grafana',
      secureJsonData: {
        password: options.password || '',
      },
      jsonData: {
        sslmode: options.sslmode || 'disable',
        postgresVersion: options.version || 1400,
        timescaledb: options.timescaledb || false,
        ...options.jsonData,
      },
    });
  }

  // ==================== MASTER DASHBOARD CREATION ====================

  async createMasterDashboard(options = {}) {
    const { title = 'INSA Master Dashboard', tags = ['master', 'overview'] } = options;

    const dashboard = {
      title,
      tags,
      timezone: 'browser',
      schemaVersion: 36,
      version: 0,
      refresh: '30s',
      time: {
        from: 'now-6h',
        to: 'now',
      },
      panels: await this.generateMasterPanels(),
    };

    return await this.createDashboard(dashboard, { overwrite: true });
  }

  async generateMasterPanels() {
    // This will be populated with server and device panels
    return [
      {
        id: 1,
        title: 'System Overview',
        type: 'row',
        gridPos: { x: 0, y: 0, w: 24, h: 1 },
      },
      {
        id: 2,
        title: 'Docker Container Status',
        type: 'stat',
        gridPos: { x: 0, y: 1, w: 8, h: 4 },
        targets: [
          {
            expr: 'count(container_last_seen)',
            refId: 'A',
          },
        ],
      },
      {
        id: 3,
        title: 'Network Devices (Tailscale)',
        type: 'stat',
        gridPos: { x: 8, y: 1, w: 8, h: 4 },
        targets: [
          {
            expr: 'count(tailscale_device_info)',
            refId: 'A',
          },
        ],
      },
      {
        id: 4,
        title: 'Active Alerts',
        type: 'stat',
        gridPos: { x: 16, y: 1, w: 8, h: 4 },
        targets: [
          {
            expr: 'count(ALERTS{alertstate="firing"})',
            refId: 'A',
          },
        ],
      },
    ];
  }
}

// Export for MCP use
module.exports = GrafanaSkill;

// CLI support
if (require.main === module) {
  const skill = new GrafanaSkill();
  const command = process.argv[2];
  const args = process.argv.slice(3);

  (async () => {
    try {
      switch (command) {
        case 'list-dashboards':
          console.log(JSON.stringify(await skill.listDashboards(), null, 2));
          break;
        case 'list-datasources':
          console.log(JSON.stringify(await skill.listDataSources(), null, 2));
          break;
        case 'status':
          console.log(JSON.stringify(await skill.getStatus(), null, 2));
          break;
        case 'health':
          console.log(JSON.stringify(await skill.getHealth(), null, 2));
          break;
        default:
          console.log('Usage: node index.cjs <command>');
          console.log('Commands: list-dashboards, list-datasources, status, health');
      }
    } catch (error) {
      console.error('Error:', error.message);
      process.exit(1);
    }
  })();
}
