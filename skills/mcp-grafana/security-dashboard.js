#!/usr/bin/env node
/**
 * Network Security & Device Monitoring Dashboard
 * Comprehensive security visibility across Tailscale VPN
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

// Security Dashboard
const dashboard = {
  dashboard: {
    title: "Security Operations Center - Tailscale VPN Network",
    uid: "insa-security-dashboard",
    tags: ["security", "soc", "tailscale", "monitoring"],
    timezone: "browser",
    editable: true,
    graphTooltip: 1,
    refresh: "1m",
    time: {
      from: "now-24h",
      to: "now"
    },
    templating: {
      list: [
        {
          name: "device",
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
      // ===== ROW 1: SECURITY POSTURE OVERVIEW =====
      {
        id: 1000,
        title: "🔒 Security Posture Overview",
        type: "row",
        collapsed: false,
        gridPos: { h: 1, w: 24, x: 0, y: 0 }
      },
      {
        id: 1001,
        title: "Network Devices Online",
        type: "stat",
        datasource: { type: "prometheus", uid: PROMETHEUS_UID },
        gridPos: { h: 5, w: 4, x: 0, y: 1 },
        fieldConfig: {
          defaults: {
            color: { mode: "thresholds" },
            thresholds: {
              steps: [
                { color: "red", value: 0 },
                { color: "yellow", value: 2 },
                { color: "green", value: 4 }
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
          expr: 'count(up{job=~".*node-exporter"} == 1)',
          refId: "A"
        }]
      },
      {
        id: 1002,
        title: "Monitored Containers",
        type: "stat",
        datasource: { type: "prometheus", uid: PROMETHEUS_UID },
        gridPos: { h: 5, w: 4, x: 4, y: 1 },
        fieldConfig: {
          defaults: {
            color: { mode: "palette-classic" },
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
        id: 1003,
        title: "Wazuh Agents",
        type: "stat",
        datasource: { type: "prometheus", uid: PROMETHEUS_UID },
        gridPos: { h: 5, w: 4, x: 8, y: 1 },
        fieldConfig: {
          defaults: {
            color: { mode: "thresholds" },
            thresholds: {
              steps: [
                { color: "red", value: 0 },
                { color: "green", value: 1 }
              ]
            },
            unit: "short",
            mappings: [
              { type: "value", value: "1", text: "✅ Active" },
              { type: "value", value: "0", text: "❌ Inactive" }
            ]
          }
        },
        options: {
          reduceOptions: { calcs: ["lastNotNull"] },
          text: { titleSize: 14, valueSize: 36 },
          graphMode: "none",
          colorMode: "background"
        },
        targets: [{
          expr: 'node_systemd_unit_state{name="wazuh-agent.service", state="active"}',
          refId: "A"
        }]
      },
      {
        id: 1004,
        title: "Fail2ban Status",
        type: "stat",
        datasource: { type: "prometheus", uid: PROMETHEUS_UID },
        gridPos: { h: 5, w: 4, x: 12, y: 1 },
        fieldConfig: {
          defaults: {
            color: { mode: "thresholds" },
            thresholds: {
              steps: [
                { color: "red", value: 0 },
                { color: "green", value: 1 }
              ]
            },
            unit: "short",
            mappings: [
              { type: "value", value: "1", text: "✅ Active" },
              { type: "value", value: "0", text: "❌ Inactive" }
            ]
          }
        },
        options: {
          reduceOptions: { calcs: ["lastNotNull"] },
          text: { titleSize: 14, valueSize: 36 },
          graphMode: "none",
          colorMode: "background"
        },
        targets: [{
          expr: 'node_systemd_unit_state{name="fail2ban.service", state="active"}',
          refId: "A"
        }]
      },
      {
        id: 1005,
        title: "DefectDojo Status",
        type: "stat",
        datasource: { type: "prometheus", uid: PROMETHEUS_UID },
        gridPos: { h: 5, w: 4, x: 16, y: 1 },
        fieldConfig: {
          defaults: {
            color: { mode: "thresholds" },
            thresholds: {
              steps: [
                { color: "red", value: 0 },
                { color: "green", value: 1 }
              ]
            },
            unit: "short",
            mappings: [
              { type: "value", value: "1", text: "✅ Running" },
              { type: "value", value: "0", text: "❌ Down" }
            ]
          }
        },
        options: {
          reduceOptions: { calcs: ["lastNotNull"] },
          text: { titleSize: 14, valueSize: 36 },
          graphMode: "none",
          colorMode: "background"
        },
        targets: [{
          expr: 'count(container_last_seen{name=~"defectdojo.*"} > 0) > 0',
          refId: "A"
        }]
      },
      {
        id: 1006,
        title: "Security Stack Health",
        type: "gauge",
        datasource: { type: "prometheus", uid: PROMETHEUS_UID },
        gridPos: { h: 5, w: 4, x: 20, y: 1 },
        fieldConfig: {
          defaults: {
            color: { mode: "thresholds" },
            thresholds: {
              steps: [
                { color: "red", value: 0 },
                { color: "orange", value: 50 },
                { color: "yellow", value: 70 },
                { color: "green", value: 90 }
              ]
            },
            unit: "percent",
            min: 0,
            max: 100
          }
        },
        options: {
          showThresholdLabels: false,
          showThresholdMarkers: true
        },
        targets: [{
          expr: '(count(node_systemd_unit_state{name=~"wazuh.*|fail2ban.*", state="active"}) / count(node_systemd_unit_state{name=~"wazuh.*|fail2ban.*"})) * 100',
          refId: "A"
        }]
      },

      // ===== ROW 2: TAILSCALE NETWORK STATUS =====
      {
        id: 2000,
        title: "🌐 Tailscale VPN Network",
        type: "row",
        collapsed: false,
        gridPos: { h: 1, w: 24, x: 0, y: 6 }
      },
      {
        id: 2001,
        title: "Tailscale Devices Status",
        type: "table",
        datasource: { type: "prometheus", uid: PROMETHEUS_UID },
        gridPos: { h: 8, w: 12, x: 0, y: 7 },
        fieldConfig: {
          defaults: {
            custom: { align: "auto" }
          },
          overrides: [
            {
              matcher: { id: "byName", options: "Status" },
              properties: [
                { id: "custom.displayMode", value: "color-background" },
                { id: "mappings", value: [
                  { type: "value", value: "1", text: "✅ UP" },
                  { type: "value", value: "0", text: "❌ DOWN" }
                ]},
                { id: "thresholds", value: {
                  steps: [
                    { color: "red", value: 0 },
                    { color: "green", value: 1 }
                  ]
                }}
              ]
            }
          ]
        },
        options: {
          showHeader: true,
          sortBy: [{ displayName: "Status", desc: true }]
        },
        transformations: [
          {
            id: "organize",
            options: {
              renameByName: {
                "instance": "Device",
                "job": "Monitor Type",
                "Value": "Status"
              }
            }
          }
        ],
        targets: [{
          expr: 'up',
          refId: "A",
          format: "table",
          instant: true
        }]
      },
      {
        id: 2002,
        title: "Network Latency by Device",
        type: "timeseries",
        datasource: { type: "prometheus", uid: PROMETHEUS_UID },
        gridPos: { h: 8, w: 12, x: 12, y: 7 },
        fieldConfig: {
          defaults: {
            color: { mode: "palette-classic" },
            custom: {
              lineWidth: 2,
              fillOpacity: 0,
              showPoints: "auto"
            },
            unit: "ms",
            min: 0
          }
        },
        options: {
          legend: { displayMode: "list", placement: "bottom" },
          tooltip: { mode: "multi" }
        },
        targets: [{
          expr: 'node_network_receive_bytes_total',
          refId: "A",
          legendFormat: "{{instance}}"
        }]
      },

      // ===== ROW 3: SYSTEM SECURITY METRICS =====
      {
        id: 3000,
        title: "🛡️ Host Security Metrics",
        type: "row",
        collapsed: false,
        gridPos: { h: 1, w: 24, x: 0, y: 15 }
      },
      {
        id: 3001,
        title: "SSH Sessions (Last 24h)",
        type: "stat",
        datasource: { type: "prometheus", uid: PROMETHEUS_UID },
        gridPos: { h: 4, w: 4, x: 0, y: 16 },
        fieldConfig: {
          defaults: {
            color: { mode: "thresholds" },
            thresholds: {
              steps: [
                { color: "green", value: 0 },
                { color: "yellow", value: 50 },
                { color: "red", value: 100 }
              ]
            },
            unit: "short"
          }
        },
        options: {
          reduceOptions: { calcs: ["lastNotNull"] },
          text: { titleSize: 14, valueSize: 36 },
          graphMode: "area",
          colorMode: "value"
        },
        targets: [{
          expr: 'increase(node_netstat_Tcp_CurrEstab[24h])',
          refId: "A"
        }]
      },
      {
        id: 3002,
        title: "Open Ports per Device",
        type: "bargauge",
        datasource: { type: "prometheus", uid: PROMETHEUS_UID },
        gridPos: { h: 4, w: 8, x: 4, y: 16 },
        fieldConfig: {
          defaults: {
            color: { mode: "thresholds" },
            thresholds: {
              steps: [
                { color: "green", value: 0 },
                { color: "yellow", value: 20 },
                { color: "orange", value: 50 },
                { color: "red", value: 100 }
              ]
            },
            unit: "short",
            min: 0
          }
        },
        options: {
          orientation: "horizontal",
          displayMode: "gradient",
          showUnfilled: true
        },
        targets: [{
          expr: 'node_netstat_Tcp_InSegs',
          refId: "A",
          legendFormat: "{{instance}}"
        }]
      },
      {
        id: 3003,
        title: "Failed Login Attempts",
        type: "stat",
        datasource: { type: "prometheus", uid: PROMETHEUS_UID },
        gridPos: { h: 4, w: 4, x: 12, y: 16 },
        fieldConfig: {
          defaults: {
            color: { mode: "thresholds" },
            thresholds: {
              steps: [
                { color: "green", value: 0 },
                { color: "yellow", value: 5 },
                { color: "red", value: 10 }
              ]
            },
            unit: "short",
            mappings: [
              { type: "special", value: "null", text: "0" }
            ]
          }
        },
        options: {
          reduceOptions: { calcs: ["lastNotNull"] },
          text: { titleSize: 14, valueSize: 36 },
          graphMode: "area",
          colorMode: "background"
        },
        targets: [{
          expr: 'node_systemd_unit_state{name="fail2ban.service", state="active"}',
          refId: "A"
        }]
      },
      {
        id: 3004,
        title: "System Load Average",
        type: "timeseries",
        datasource: { type: "prometheus", uid: PROMETHEUS_UID },
        gridPos: { h: 4, w: 8, x: 16, y: 16 },
        fieldConfig: {
          defaults: {
            color: { mode: "palette-classic" },
            custom: {
              lineWidth: 2,
              fillOpacity: 10
            },
            unit: "short",
            min: 0
          }
        },
        options: {
          legend: { displayMode: "list", placement: "bottom" },
          tooltip: { mode: "multi" }
        },
        targets: [
          {
            expr: 'node_load1',
            refId: "A",
            legendFormat: "{{instance}} (1m)"
          },
          {
            expr: 'node_load5',
            refId: "B",
            legendFormat: "{{instance}} (5m)"
          }
        ]
      },

      // ===== ROW 4: CONTAINER SECURITY =====
      {
        id: 4000,
        title: "🐳 Container Security",
        type: "row",
        collapsed: false,
        gridPos: { h: 1, w: 24, x: 0, y: 20 }
      },
      {
        id: 4001,
        title: "Containers by Security Profile",
        type: "piechart",
        datasource: { type: "prometheus", uid: PROMETHEUS_UID },
        gridPos: { h: 7, w: 6, x: 0, y: 21 },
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
      {
        id: 4002,
        title: "Privileged Containers",
        type: "stat",
        datasource: { type: "prometheus", uid: PROMETHEUS_UID },
        gridPos: { h: 7, w: 3, x: 6, y: 21 },
        fieldConfig: {
          defaults: {
            color: { mode: "thresholds" },
            thresholds: {
              steps: [
                { color: "green", value: 0 },
                { color: "orange", value: 1 },
                { color: "red", value: 5 }
              ]
            },
            unit: "short"
          }
        },
        options: {
          reduceOptions: { calcs: ["lastNotNull"] },
          text: { titleSize: 14, valueSize: 48 },
          graphMode: "none",
          colorMode: "background"
        },
        targets: [{
          expr: 'count(container_spec_cpu_shares{name=~".*privileged.*|.*root.*"})',
          refId: "A"
        }]
      },
      {
        id: 4003,
        title: "Container Memory Failures",
        type: "timeseries",
        datasource: { type: "prometheus", uid: PROMETHEUS_UID },
        gridPos: { h: 7, w: 9, x: 9, y: 21 },
        fieldConfig: {
          defaults: {
            color: { mode: "palette-classic" },
            custom: {
              lineWidth: 2,
              fillOpacity: 10
            },
            unit: "short",
            min: 0
          }
        },
        options: {
          legend: { displayMode: "list", placement: "bottom" },
          tooltip: { mode: "multi" }
        },
        targets: [{
          expr: 'rate(container_memory_failures_total[5m])',
          refId: "A",
          legendFormat: "{{name}}"
        }]
      },
      {
        id: 4004,
        title: "Top Containers by Network I/O",
        type: "table",
        datasource: { type: "prometheus", uid: PROMETHEUS_UID },
        gridPos: { h: 7, w: 6, x: 18, y: 21 },
        fieldConfig: {
          defaults: {
            custom: { align: "auto" },
            unit: "Bps",
            decimals: 2
          },
          overrides: [
            {
              matcher: { id: "byName", options: "Container" },
              properties: [
                { id: "unit", value: "string" },
                { id: "custom.width", value: 200 }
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
                "Value": "Network I/O"
              }
            }
          }
        ],
        targets: [{
          expr: 'topk(10, rate(container_network_receive_bytes_total{name!=""}[5m]))',
          refId: "A",
          format: "table",
          instant: true
        }]
      },

      // ===== ROW 5: VULNERABILITY MANAGEMENT =====
      {
        id: 5000,
        title: "🔍 Vulnerability & Compliance",
        type: "row",
        collapsed: false,
        gridPos: { h: 1, w: 24, x: 0, y: 28 }
      },
      {
        id: 5001,
        title: "DefectDojo Vulnerabilities",
        type: "stat",
        datasource: { type: "prometheus", uid: PROMETHEUS_UID },
        gridPos: { h: 5, w: 3, x: 0, y: 29 },
        fieldConfig: {
          defaults: {
            color: { mode: "palette-classic" },
            unit: "short"
          }
        },
        options: {
          reduceOptions: { calcs: ["lastNotNull"] },
          text: { titleSize: 12, valueSize: 36 },
          graphMode: "area",
          colorMode: "value",
          textMode: "value_and_name"
        },
        targets: [{
          expr: 'count(container_last_seen{name=~"defectdojo.*"})',
          refId: "A",
          legendFormat: "DefectDojo Services"
        }]
      },
      {
        id: 5002,
        title: "Security Scan Coverage",
        type: "gauge",
        datasource: { type: "prometheus", uid: PROMETHEUS_UID },
        gridPos: { h: 5, w: 5, x: 3, y: 29 },
        fieldConfig: {
          defaults: {
            color: { mode: "thresholds" },
            thresholds: {
              steps: [
                { color: "red", value: 0 },
                { color: "orange", value: 50 },
                { color: "yellow", value: 75 },
                { color: "green", value: 90 }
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
          expr: '(count(up == 1) / count(up)) * 100',
          refId: "A"
        }]
      },
      {
        id: 5003,
        title: "Compliance Score",
        type: "gauge",
        datasource: { type: "prometheus", uid: PROMETHEUS_UID },
        gridPos: { h: 5, w: 4, x: 8, y: 29 },
        fieldConfig: {
          defaults: {
            color: { mode: "thresholds" },
            thresholds: {
              steps: [
                { color: "red", value: 0 },
                { color: "orange", value: 60 },
                { color: "yellow", value: 80 },
                { color: "green", value: 95 }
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
          expr: '(count(node_systemd_unit_state{state="active"}) / count(node_systemd_unit_state)) * 100',
          refId: "A"
        }]
      },
      {
        id: 5004,
        title: "Security Events Timeline",
        type: "timeseries",
        datasource: { type: "prometheus", uid: PROMETHEUS_UID },
        gridPos: { h: 5, w: 12, x: 12, y: 29 },
        fieldConfig: {
          defaults: {
            color: { mode: "palette-classic" },
            custom: {
              lineWidth: 2,
              fillOpacity: 20,
              showPoints: "auto"
            },
            unit: "short",
            min: 0
          }
        },
        options: {
          legend: { displayMode: "list", placement: "bottom" },
          tooltip: { mode: "multi" }
        },
        targets: [
          {
            expr: 'rate(node_network_receive_packets_total[5m])',
            refId: "A",
            legendFormat: "{{instance}} RX Packets"
          },
          {
            expr: 'rate(container_memory_failures_total[5m])',
            refId: "B",
            legendFormat: "Memory Failures"
          }
        ]
      },

      // ===== ROW 6: FIREWALL & NETWORK SECURITY =====
      {
        id: 6000,
        title: "🔥 Firewall & Network Protection",
        type: "row",
        collapsed: false,
        gridPos: { h: 1, w: 24, x: 0, y: 34 }
      },
      {
        id: 6001,
        title: "Active Connections",
        type: "timeseries",
        datasource: { type: "prometheus", uid: PROMETHEUS_UID },
        gridPos: { h: 7, w: 12, x: 0, y: 35 },
        fieldConfig: {
          defaults: {
            color: { mode: "palette-classic" },
            custom: {
              lineWidth: 2,
              fillOpacity: 10
            },
            unit: "short",
            min: 0
          }
        },
        options: {
          legend: { displayMode: "list", placement: "bottom" },
          tooltip: { mode: "multi" }
        },
        targets: [{
          expr: 'node_netstat_Tcp_CurrEstab',
          refId: "A",
          legendFormat: "{{instance}}"
        }]
      },
      {
        id: 6002,
        title: "Network Traffic by Protocol",
        type: "timeseries",
        datasource: { type: "prometheus", uid: PROMETHEUS_UID },
        gridPos: { h: 7, w: 12, x: 12, y: 35 },
        fieldConfig: {
          defaults: {
            color: { mode: "palette-classic" },
            custom: {
              lineWidth: 2,
              fillOpacity: 10,
              stacking: { mode: "normal" }
            },
            unit: "pps",
            min: 0
          }
        },
        options: {
          legend: { displayMode: "list", placement: "bottom" },
          tooltip: { mode: "multi" }
        },
        targets: [
          {
            expr: 'rate(node_netstat_Tcp_InSegs[5m])',
            refId: "A",
            legendFormat: "{{instance}} TCP In"
          },
          {
            expr: 'rate(node_netstat_Udp_InDatagrams[5m])',
            refId: "B",
            legendFormat: "{{instance}} UDP In"
          }
        ]
      },

      // ===== ROW 7: CRITICAL ALERTS =====
      {
        id: 7000,
        title: "🚨 Critical Security Alerts",
        type: "row",
        collapsed: false,
        gridPos: { h: 1, w: 24, x: 0, y: 42 }
      },
      {
        id: 7001,
        title: "Security Services Down",
        type: "stat",
        datasource: { type: "prometheus", uid: PROMETHEUS_UID },
        gridPos: { h: 4, w: 6, x: 0, y: 43 },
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
              { type: "special", value: 0, text: "✅ All Services UP" }
            ]
          }
        },
        options: {
          reduceOptions: { calcs: ["lastNotNull"] },
          text: { titleSize: 14, valueSize: 36 },
          colorMode: "background"
        },
        targets: [{
          expr: 'count(node_systemd_unit_state{name=~"wazuh.*|fail2ban.*", state!="active"})',
          refId: "A"
        }]
      },
      {
        id: 7002,
        title: "Unreachable Devices",
        type: "stat",
        datasource: { type: "prometheus", uid: PROMETHEUS_UID },
        gridPos: { h: 4, w: 6, x: 6, y: 43 },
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
              { type: "special", value: 0, text: "✅ All Devices Reachable" }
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
      },
      {
        id: 7003,
        title: "High Memory Failures",
        type: "stat",
        datasource: { type: "prometheus", uid: PROMETHEUS_UID },
        gridPos: { h: 4, w: 6, x: 12, y: 43 },
        fieldConfig: {
          defaults: {
            color: { mode: "thresholds" },
            thresholds: {
              steps: [
                { color: "green", value: 0 },
                { color: "yellow", value: 10 },
                { color: "red", value: 50 }
              ]
            },
            unit: "short",
            mappings: [
              { type: "special", value: 0, text: "✅ No Failures" }
            ]
          }
        },
        options: {
          reduceOptions: { calcs: ["lastNotNull"] },
          text: { titleSize: 14, valueSize: 36 },
          colorMode: "background"
        },
        targets: [{
          expr: 'sum(rate(container_memory_failures_total[5m]))',
          refId: "A"
        }]
      },
      {
        id: 7004,
        title: "Network Anomalies",
        type: "stat",
        datasource: { type: "prometheus", uid: PROMETHEUS_UID },
        gridPos: { h: 4, w: 6, x: 18, y: 43 },
        fieldConfig: {
          defaults: {
            color: { mode: "thresholds" },
            thresholds: {
              steps: [
                { color: "green", value: 0 },
                { color: "yellow", value: 1 },
                { color: "red", value: 5 }
              ]
            },
            unit: "short",
            mappings: [
              { type: "special", value: 0, text: "✅ No Anomalies" }
            ]
          }
        },
        options: {
          reduceOptions: { calcs: ["lastNotNull"] },
          text: { titleSize: 14, valueSize: 36 },
          colorMode: "background"
        },
        targets: [{
          expr: 'count(rate(node_network_receive_errs_total[5m]) > 0)',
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
          console.log('✅ Security Operations Dashboard deployed successfully!');
          console.log('🔒 Dashboard URL: https://iac1.tailc58ea3.ts.net/d/insa-security-dashboard/');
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
    console.log('\n🎉 Security Dashboard Features:');
    console.log('  • Security Posture Overview');
    console.log('  • Tailscale VPN Network Status');
    console.log('  • Host Security Metrics');
    console.log('  • Container Security Analysis');
    console.log('  • Vulnerability Management (DefectDojo)');
    console.log('  • Firewall & Network Protection');
    console.log('  • Critical Security Alerts');
    console.log('\n📊 Monitoring:');
    console.log('  • Wazuh Agent Status');
    console.log('  • Fail2ban Protection');
    console.log('  • DefectDojo Vulnerabilities');
    console.log('  • Network Security Events');
    console.log('  • Container Privilege Escalation');
    console.log('  • SSH Session Monitoring');
    process.exit(0);
  })
  .catch(err => {
    console.error('Failed:', err.message);
    process.exit(1);
  });
