#!/usr/bin/env node
/**
 * Network Admin Master Dashboard Generator
 * Enhanced for real network admin insights
 * Date: November 24, 2025
 */

const fs = require('fs');
const path = require('path');

// Read Grafana credentials
const credsPath = path.join(process.env.HOME, '.grafana_credentials');
const credsContent = fs.readFileSync(credsPath, 'utf8');
const usernameMatch = credsContent.match(/GRAFANA_USERNAME="(.+)"/);
const passwordMatch = credsContent.match(/GRAFANA_PASSWORD="(.+)"/);
const username = usernameMatch ? usernameMatch[1] : 'admin';
const password = passwordMatch ? passwordMatch[1] : 'GrafanaINSA2025';

const GRAFANA_URL = 'http://localhost:3002';
const PROMETHEUS_UID = 'df519k4obc8aod';

// Enhanced Network Admin Dashboard
const dashboard = {
  dashboard: {
    title: "Network Admin - Infrastructure Command Center",
    uid: "insa-master-dashboard",
    tags: ["master", "network", "admin", "overview"],
    timezone: "browser",
    editable: true,
    graphTooltip: 1,
    refresh: "30s",
    time: {
      from: "now-6h",
      to: "now"
    },
    templating: {
      list: [
        {
          name: "server",
          type: "query",
          datasource: { type: "prometheus", uid: PROMETHEUS_UID },
          query: "label_values(up, instance)",
          current: { text: "All", value: "$__all" },
          includeAll: true,
          multi: true,
          refresh: 1,
          sort: 1
        }
      ]
    },
    panels: [
      // ===== ROW 1: FLEET OVERVIEW =====
      {
        id: 100,
        title: "🌐 Fleet Overview",
        type: "row",
        collapsed: false,
        gridPos: { h: 1, w: 24, x: 0, y: 0 }
      },
      {
        id: 101,
        title: "Servers Online",
        type: "stat",
        datasource: { type: "prometheus", uid: PROMETHEUS_UID },
        gridPos: { h: 4, w: 3, x: 0, y: 1 },
        fieldConfig: {
          defaults: {
            color: { mode: "thresholds" },
            thresholds: {
              steps: [
                { color: "red", value: 0 },
                { color: "yellow", value: 1 },
                { color: "green", value: 2 }
              ]
            },
            unit: "short",
            mappings: []
          }
        },
        options: {
          reduceOptions: { calcs: ["lastNotNull"] },
          text: { titleSize: 14, valueSize: 48 },
          graphMode: "none",
          colorMode: "value"
        },
        targets: [{
          expr: 'count(up{job=~".*node-exporter"} == 1)',
          refId: "A"
        }]
      },
      {
        id: 102,
        title: "Total Containers",
        type: "stat",
        datasource: { type: "prometheus", uid: PROMETHEUS_UID },
        gridPos: { h: 4, w: 3, x: 3, y: 1 },
        fieldConfig: {
          defaults: {
            color: { mode: "thresholds" },
            thresholds: {
              steps: [
                { color: "red", value: 0 },
                { color: "yellow", value: 10 },
                { color: "green", value: 20 }
              ]
            },
            unit: "short"
          }
        },
        options: {
          reduceOptions: { calcs: ["lastNotNull"] },
          text: { titleSize: 14, valueSize: 48 },
          graphMode: "area",
          colorMode: "value"
        },
        targets: [{
          expr: 'count(container_last_seen{name!=""})',
          refId: "A"
        }]
      },
      {
        id: 103,
        title: "Fleet CPU Usage",
        type: "gauge",
        datasource: { type: "prometheus", uid: PROMETHEUS_UID },
        gridPos: { h: 4, w: 4, x: 6, y: 1 },
        fieldConfig: {
          defaults: {
            color: { mode: "thresholds" },
            thresholds: {
              steps: [
                { color: "green", value: 0 },
                { color: "yellow", value: 60 },
                { color: "orange", value: 75 },
                { color: "red", value: 85 }
              ]
            },
            unit: "percent",
            min: 0,
            max: 100
          }
        },
        options: {
          showThresholdLabels: true,
          showThresholdMarkers: true
        },
        targets: [{
          expr: '100 - (avg(irate(node_cpu_seconds_total{mode="idle"}[5m])) * 100)',
          refId: "A",
          legendFormat: "CPU %"
        }]
      },
      {
        id: 104,
        title: "Fleet Memory Usage",
        type: "gauge",
        datasource: { type: "prometheus", uid: PROMETHEUS_UID },
        gridPos: { h: 4, w: 4, x: 10, y: 1 },
        fieldConfig: {
          defaults: {
            color: { mode: "thresholds" },
            thresholds: {
              steps: [
                { color: "green", value: 0 },
                { color: "yellow", value: 70 },
                { color: "orange", value: 85 },
                { color: "red", value: 95 }
              ]
            },
            unit: "percent",
            min: 0,
            max: 100
          }
        },
        targets: [{
          expr: '(1 - (sum(node_memory_MemAvailable_bytes) / sum(node_memory_MemTotal_bytes))) * 100',
          refId: "A"
        }]
      },
      {
        id: 105,
        title: "Fleet Disk Usage",
        type: "gauge",
        datasource: { type: "prometheus", uid: PROMETHEUS_UID },
        gridPos: { h: 4, w: 4, x: 14, y: 1 },
        fieldConfig: {
          defaults: {
            color: { mode: "thresholds" },
            thresholds: {
              steps: [
                { color: "green", value: 0 },
                { color: "yellow", value: 70 },
                { color: "orange", value: 85 },
                { color: "red", value: 95 }
              ]
            },
            unit: "percent",
            min: 0,
            max: 100
          }
        },
        targets: [{
          expr: '(1 - (sum(node_filesystem_avail_bytes{fstype!="tmpfs",fstype!="overlay"}) / sum(node_filesystem_size_bytes{fstype!="tmpfs",fstype!="overlay"}))) * 100',
          refId: "A"
        }]
      },
      {
        id: 106,
        title: "Network Traffic",
        type: "stat",
        datasource: { type: "prometheus", uid: PROMETHEUS_UID },
        gridPos: { h: 4, w: 6, x: 18, y: 1 },
        fieldConfig: {
          defaults: {
            color: { mode: "palette-classic" },
            unit: "Bps",
            decimals: 2
          },
          overrides: []
        },
        options: {
          reduceOptions: { calcs: ["lastNotNull"] },
          text: { titleSize: 14, valueSize: 24 },
          graphMode: "area",
          colorMode: "value",
          orientation: "horizontal"
        },
        targets: [
          {
            expr: 'sum(rate(node_network_receive_bytes_total{device!~"lo|veth.*|docker.*"}[5m]))',
            refId: "A",
            legendFormat: "RX"
          },
          {
            expr: 'sum(rate(node_network_transmit_bytes_total{device!~"lo|veth.*|docker.*"}[5m]))',
            refId: "B",
            legendFormat: "TX"
          }
        ]
      },

      // ===== ROW 2: SERVER COMPARISON =====
      {
        id: 200,
        title: "📊 Server-by-Server Comparison",
        type: "row",
        collapsed: false,
        gridPos: { h: 1, w: 24, x: 0, y: 5 }
      },
      {
        id: 201,
        title: "Server Status",
        type: "table",
        datasource: { type: "prometheus", uid: PROMETHEUS_UID },
        gridPos: { h: 6, w: 12, x: 0, y: 6 },
        fieldConfig: {
          defaults: {
            custom: {
              align: "auto",
              displayMode: "auto"
            },
            mappings: [
              { type: "value", value: "1", text: "✅ UP" },
              { type: "value", value: "0", text: "❌ DOWN" }
            ],
            thresholds: {
              steps: [
                { color: "red", value: 0 },
                { color: "green", value: 1 }
              ]
            }
          },
          overrides: [
            {
              matcher: { id: "byName", options: "Status" },
              properties: [
                { id: "custom.displayMode", value: "color-background" }
              ]
            }
          ]
        },
        options: {
          showHeader: true,
          sortBy: []
        },
        transformations: [
          {
            id: "organize",
            options: {
              excludeByName: {},
              indexByName: {},
              renameByName: {
                "instance": "Server",
                "Value": "Status",
                "job": "Service"
              }
            }
          }
        ],
        targets: [{
          expr: 'up{job=~".*node-exporter|.*cadvisor"}',
          refId: "A",
          format: "table",
          instant: true
        }]
      },
      {
        id: 202,
        title: "CPU Usage by Server",
        type: "bargauge",
        datasource: { type: "prometheus", uid: PROMETHEUS_UID },
        gridPos: { h: 6, w: 6, x: 12, y: 6 },
        fieldConfig: {
          defaults: {
            color: { mode: "thresholds" },
            thresholds: {
              steps: [
                { color: "green", value: 0 },
                { color: "yellow", value: 60 },
                { color: "orange", value: 75 },
                { color: "red", value: 85 }
              ]
            },
            unit: "percent",
            min: 0,
            max: 100,
            decimals: 1
          }
        },
        options: {
          orientation: "horizontal",
          displayMode: "gradient",
          showUnfilled: true
        },
        targets: [{
          expr: '100 - (avg by(instance) (irate(node_cpu_seconds_total{mode="idle"}[5m])) * 100)',
          refId: "A",
          legendFormat: "{{instance}}"
        }]
      },
      {
        id: 203,
        title: "Memory Usage by Server",
        type: "bargauge",
        datasource: { type: "prometheus", uid: PROMETHEUS_UID },
        gridPos: { h: 6, w: 6, x: 18, y: 6 },
        fieldConfig: {
          defaults: {
            color: { mode: "thresholds" },
            thresholds: {
              steps: [
                { color: "green", value: 0 },
                { color: "yellow", value: 70 },
                { color: "orange", value: 85 },
                { color: "red", value: 95 }
              ]
            },
            unit: "percent",
            min: 0,
            max: 100,
            decimals: 1
          }
        },
        options: {
          orientation: "horizontal",
          displayMode: "gradient",
          showUnfilled: true
        },
        targets: [{
          expr: '(1 - (node_memory_MemAvailable_bytes / node_memory_MemTotal_bytes)) * 100',
          refId: "A",
          legendFormat: "{{instance}}"
        }]
      },

      // ===== ROW 3: RESOURCE CAPACITY =====
      {
        id: 300,
        title: "💾 Resource Capacity Planning",
        type: "row",
        collapsed: false,
        gridPos: { h: 1, w: 24, x: 0, y: 12 }
      },
      {
        id: 301,
        title: "Total Fleet Resources",
        type: "stat",
        datasource: { type: "prometheus", uid: PROMETHEUS_UID },
        gridPos: { h: 5, w: 8, x: 0, y: 13 },
        fieldConfig: {
          defaults: {
            color: { mode: "palette-classic" },
            unit: "bytes",
            decimals: 1
          }
        },
        options: {
          reduceOptions: { calcs: ["lastNotNull"] },
          text: { titleSize: 14, valueSize: 32 },
          graphMode: "none",
          colorMode: "value",
          orientation: "vertical"
        },
        targets: [
          {
            expr: 'sum(node_memory_MemTotal_bytes)',
            refId: "A",
            legendFormat: "Total RAM"
          },
          {
            expr: 'sum(node_filesystem_size_bytes{fstype!="tmpfs",fstype!="overlay"})',
            refId: "B",
            legendFormat: "Total Disk"
          }
        ]
      },
      {
        id: 302,
        title: "Memory per Server",
        type: "piechart",
        datasource: { type: "prometheus", uid: PROMETHEUS_UID },
        gridPos: { h: 5, w: 8, x: 8, y: 13 },
        fieldConfig: {
          defaults: {
            unit: "bytes",
            decimals: 1
          }
        },
        options: {
          legend: {
            displayMode: "table",
            placement: "right",
            values: ["value", "percent"]
          },
          pieType: "donut",
          displayLabels: ["percent"]
        },
        targets: [{
          expr: 'node_memory_MemTotal_bytes',
          refId: "A",
          legendFormat: "{{instance}}"
        }]
      },
      {
        id: 303,
        title: "Container Distribution",
        type: "piechart",
        datasource: { type: "prometheus", uid: PROMETHEUS_UID },
        gridPos: { h: 5, w: 8, x: 16, y: 13 },
        options: {
          legend: {
            displayMode: "table",
            placement: "right",
            values: ["value", "percent"]
          },
          pieType: "donut",
          displayLabels: ["percent"]
        },
        targets: [{
          expr: 'count by(instance) (container_last_seen{name!=""})',
          refId: "A",
          legendFormat: "{{instance}}"
        }]
      },

      // ===== ROW 4: PERFORMANCE TRENDS =====
      {
        id: 400,
        title: "📈 Performance Trends (6 Hours)",
        type: "row",
        collapsed: false,
        gridPos: { h: 1, w: 24, x: 0, y: 18 }
      },
      {
        id: 401,
        title: "CPU Utilization Trends",
        type: "timeseries",
        datasource: { type: "prometheus", uid: PROMETHEUS_UID },
        gridPos: { h: 7, w: 12, x: 0, y: 19 },
        fieldConfig: {
          defaults: {
            color: { mode: "palette-classic" },
            custom: {
              lineWidth: 2,
              fillOpacity: 10,
              drawStyle: "line",
              showPoints: "never"
            },
            unit: "percent",
            min: 0,
            max: 100,
            thresholds: {
              steps: [
                { color: "green", value: 0 },
                { color: "yellow", value: 60 },
                { color: "red", value: 85 }
              ]
            }
          }
        },
        options: {
          legend: { displayMode: "list", placement: "bottom" },
          tooltip: { mode: "multi" }
        },
        targets: [{
          expr: '100 - (avg by(instance) (irate(node_cpu_seconds_total{mode="idle"}[5m])) * 100)',
          refId: "A",
          legendFormat: "{{instance}}"
        }]
      },
      {
        id: 402,
        title: "Memory Utilization Trends",
        type: "timeseries",
        datasource: { type: "prometheus", uid: PROMETHEUS_UID },
        gridPos: { h: 7, w: 12, x: 12, y: 19 },
        fieldConfig: {
          defaults: {
            color: { mode: "palette-classic" },
            custom: {
              lineWidth: 2,
              fillOpacity: 10,
              drawStyle: "line",
              showPoints: "never"
            },
            unit: "percent",
            min: 0,
            max: 100,
            thresholds: {
              steps: [
                { color: "green", value: 0 },
                { color: "yellow", value: 70 },
                { color: "red", value: 90 }
              ]
            }
          }
        },
        options: {
          legend: { displayMode: "list", placement: "bottom" },
          tooltip: { mode: "multi" }
        },
        targets: [{
          expr: '(1 - (node_memory_MemAvailable_bytes / node_memory_MemTotal_bytes)) * 100',
          refId: "A",
          legendFormat: "{{instance}}"
        }]
      },

      // ===== ROW 5: TOP CONSUMERS =====
      {
        id: 500,
        title: "🔝 Top Resource Consumers",
        type: "row",
        collapsed: false,
        gridPos: { h: 1, w: 24, x: 0, y: 26 }
      },
      {
        id: 501,
        title: "Top 10 Containers by CPU",
        type: "table",
        datasource: { type: "prometheus", uid: PROMETHEUS_UID },
        gridPos: { h: 8, w: 12, x: 0, y: 27 },
        fieldConfig: {
          defaults: {
            custom: { align: "auto" },
            unit: "percent",
            decimals: 2
          },
          overrides: [
            {
              matcher: { id: "byName", options: "Container" },
              properties: [
                { id: "unit", value: "string" },
                { id: "custom.width", value: 200 }
              ]
            },
            {
              matcher: { id: "byName", options: "Server" },
              properties: [
                { id: "unit", value: "string" },
                { id: "custom.width", value: 100 }
              ]
            },
            {
              matcher: { id: "byName", options: "CPU %" },
              properties: [
                { id: "custom.displayMode", value: "gradient-gauge" },
                { id: "thresholds", value: {
                  steps: [
                    { color: "green", value: 0 },
                    { color: "yellow", value: 50 },
                    { color: "red", value: 80 }
                  ]
                }}
              ]
            }
          ]
        },
        transformations: [
          {
            id: "organize",
            options: {
              renameByName: {
                "name": "Container",
                "instance": "Server",
                "Value": "CPU %"
              }
            }
          }
        ],
        targets: [{
          expr: 'topk(10, rate(container_cpu_usage_seconds_total{name!=""}[5m]) * 100)',
          refId: "A",
          format: "table",
          instant: true
        }]
      },
      {
        id: 502,
        title: "Top 10 Containers by Memory",
        type: "table",
        datasource: { type: "prometheus", uid: PROMETHEUS_UID },
        gridPos: { h: 8, w: 12, x: 12, y: 27 },
        fieldConfig: {
          defaults: {
            custom: { align: "auto" },
            unit: "bytes",
            decimals: 1
          },
          overrides: [
            {
              matcher: { id: "byName", options: "Container" },
              properties: [
                { id: "unit", value: "string" },
                { id: "custom.width", value: 200 }
              ]
            },
            {
              matcher: { id: "byName", options: "Server" },
              properties: [
                { id: "unit", value: "string" },
                { id: "custom.width", value: 100 }
              ]
            },
            {
              matcher: { id: "byName", options: "Memory" },
              properties: [
                { id: "custom.displayMode", value: "gradient-gauge" }
              ]
            }
          ]
        },
        transformations: [
          {
            id: "organize",
            options: {
              renameByName: {
                "name": "Container",
                "instance": "Server",
                "Value": "Memory"
              }
            }
          }
        ],
        targets: [{
          expr: 'topk(10, container_memory_usage_bytes{name!=""})',
          refId: "A",
          format: "table",
          instant: true
        }]
      },

      // ===== ROW 6: NETWORK HEALTH =====
      {
        id: 600,
        title: "🌐 Network & I/O Health",
        type: "row",
        collapsed: false,
        gridPos: { h: 1, w: 24, x: 0, y: 35 }
      },
      {
        id: 601,
        title: "Network Traffic by Server",
        type: "timeseries",
        datasource: { type: "prometheus", uid: PROMETHEUS_UID },
        gridPos: { h: 7, w: 12, x: 0, y: 36 },
        fieldConfig: {
          defaults: {
            color: { mode: "palette-classic" },
            custom: {
              lineWidth: 2,
              fillOpacity: 0,
              axisPlacement: "auto"
            },
            unit: "Bps"
          }
        },
        options: {
          legend: { displayMode: "list", placement: "bottom" },
          tooltip: { mode: "multi" }
        },
        targets: [
          {
            expr: 'rate(node_network_receive_bytes_total{device!~"lo|veth.*|docker.*"}[5m])',
            refId: "A",
            legendFormat: "{{instance}} RX"
          },
          {
            expr: 'rate(node_network_transmit_bytes_total{device!~"lo|veth.*|docker.*"}[5m])',
            refId: "B",
            legendFormat: "{{instance}} TX"
          }
        ]
      },
      {
        id: 602,
        title: "Disk I/O by Server",
        type: "timeseries",
        datasource: { type: "prometheus", uid: PROMETHEUS_UID },
        gridPos: { h: 7, w: 12, x: 12, y: 36 },
        fieldConfig: {
          defaults: {
            color: { mode: "palette-classic" },
            custom: {
              lineWidth: 2,
              fillOpacity: 0
            },
            unit: "Bps"
          }
        },
        options: {
          legend: { displayMode: "list", placement: "bottom" },
          tooltip: { mode: "multi" }
        },
        targets: [
          {
            expr: 'rate(node_disk_read_bytes_total[5m])',
            refId: "A",
            legendFormat: "{{instance}} Read"
          },
          {
            expr: 'rate(node_disk_written_bytes_total[5m])',
            refId: "B",
            legendFormat: "{{instance}} Write"
          }
        ]
      },

      // ===== ROW 7: ALERTS & ISSUES =====
      {
        id: 700,
        title: "⚠️ Active Issues & Warnings",
        type: "row",
        collapsed: false,
        gridPos: { h: 1, w: 24, x: 0, y: 43 }
      },
      {
        id: 701,
        title: "High CPU Alerts",
        type: "stat",
        datasource: { type: "prometheus", uid: PROMETHEUS_UID },
        gridPos: { h: 4, w: 6, x: 0, y: 44 },
        fieldConfig: {
          defaults: {
            color: { mode: "thresholds" },
            thresholds: {
              steps: [
                { color: "green", value: 0 },
                { color: "red", value: 1 }
              ]
            },
            unit: "short",
            mappings: [
              { type: "special", value: 0, text: "✅ None" }
            ]
          }
        },
        options: {
          reduceOptions: { calcs: ["lastNotNull"] },
          text: { titleSize: 14, valueSize: 36 },
          colorMode: "background"
        },
        targets: [{
          expr: 'count((100 - (avg by(instance) (irate(node_cpu_seconds_total{mode="idle"}[5m])) * 100)) > 85)',
          refId: "A"
        }]
      },
      {
        id: 702,
        title: "High Memory Alerts",
        type: "stat",
        datasource: { type: "prometheus", uid: PROMETHEUS_UID },
        gridPos: { h: 4, w: 6, x: 6, y: 44 },
        fieldConfig: {
          defaults: {
            color: { mode: "thresholds" },
            thresholds: {
              steps: [
                { color: "green", value: 0 },
                { color: "red", value: 1 }
              ]
            },
            unit: "short",
            mappings: [
              { type: "special", value: 0, text: "✅ None" }
            ]
          }
        },
        options: {
          reduceOptions: { calcs: ["lastNotNull"] },
          text: { titleSize: 14, valueSize: 36 },
          colorMode: "background"
        },
        targets: [{
          expr: 'count(((1 - (node_memory_MemAvailable_bytes / node_memory_MemTotal_bytes)) * 100) > 90)',
          refId: "A"
        }]
      },
      {
        id: 703,
        title: "High Disk Usage Alerts",
        type: "stat",
        datasource: { type: "prometheus", uid: PROMETHEUS_UID },
        gridPos: { h: 4, w: 6, x: 12, y: 44 },
        fieldConfig: {
          defaults: {
            color: { mode: "thresholds" },
            thresholds: {
              steps: [
                { color: "green", value: 0 },
                { color: "red", value: 1 }
              ]
            },
            unit: "short",
            mappings: [
              { type: "special", value: 0, text: "✅ None" }
            ]
          }
        },
        options: {
          reduceOptions: { calcs: ["lastNotNull"] },
          text: { titleSize: 14, valueSize: 36 },
          colorMode: "background"
        },
        targets: [{
          expr: 'count(((1 - (node_filesystem_avail_bytes{fstype!="tmpfs",fstype!="overlay"} / node_filesystem_size_bytes{fstype!="tmpfs",fstype!="overlay"})) * 100) > 90)',
          refId: "A"
        }]
      },
      {
        id: 704,
        title: "Unreachable Targets",
        type: "stat",
        datasource: { type: "prometheus", uid: PROMETHEUS_UID },
        gridPos: { h: 4, w: 6, x: 18, y: 44 },
        fieldConfig: {
          defaults: {
            color: { mode: "thresholds" },
            thresholds: {
              steps: [
                { color: "green", value: 0 },
                { color: "red", value: 1 }
              ]
            },
            unit: "short",
            mappings: [
              { type: "special", value: 0, text: "✅ All UP" }
            ]
          }
        },
        options: {
          reduceOptions: { calcs: ["lastNotNull"] },
          text: { titleSize: 14, valueSize: 36 },
          colorMode: "background"
        },
        targets: [{
          expr: 'count(up == 0)',
          refId: "A"
        }]
      }
    ]
  },
  overwrite: true
};

// Deploy dashboard
async function deployDashboard() {
  const https = require('http');

  const auth = Buffer.from(`${username}:${password}`).toString('base64');

  const options = {
    hostname: 'localhost',
    port: 3002,
    path: '/api/dashboards/db',
    method: 'POST',
    headers: {
      'Authorization': `Basic ${auth}`,
      'Content-Type': 'application/json'
    }
  };

  return new Promise((resolve, reject) => {
    const req = https.request(options, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        if (res.statusCode === 200) {
          console.log('✅ Enhanced Network Admin Dashboard deployed successfully!');
          console.log('📊 Dashboard URL: https://iac1.tailc58ea3.ts.net/d/insa-master-dashboard/');
          resolve(JSON.parse(data));
        } else {
          console.error('❌ Deployment failed:', res.statusCode, data);
          reject(new Error(data));
        }
      });
    });

    req.on('error', reject);
    req.write(JSON.stringify(dashboard));
    req.end();
  });
}

// Run deployment
deployDashboard()
  .then(() => {
    console.log('\n🎉 Dashboard Features:');
    console.log('  • Fleet Overview with 6 key metrics');
    console.log('  • Server-by-Server Comparison');
    console.log('  • Resource Capacity Planning');
    console.log('  • Performance Trends (6 hours)');
    console.log('  • Top Resource Consumers');
    console.log('  • Network & I/O Health');
    console.log('  • Active Issues & Warnings');
    process.exit(0);
  })
  .catch(err => {
    console.error('Failed:', err.message);
    process.exit(1);
  });
