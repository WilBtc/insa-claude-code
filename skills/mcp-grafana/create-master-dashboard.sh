#!/bin/bash
# Quick Master Dashboard Creator for Grafana
# Uses direct curl to create comprehensive infrastructure dashboard

set -e

# Load Grafana token
source ~/.grafana_token

# Configuration
GRAFANA_URL="http://localhost:3002"  # grafana-analytics instance
TOKEN="${GRAFANA_SERVICE_ACCOUNT_TOKEN}"

echo "🚀 Creating INSA Master Dashboard..."
echo

# Collect infrastructure data
echo "📊 Collecting infrastructure data..."
CONTAINER_COUNT=$(docker ps | tail -n +2 | wc -l)
DEVICE_COUNT=$(tailscale status 2>/dev/null | tail -n +2 | wc -l || echo "0")
CPU_CORES=$(nproc)
MEM_GB=$(free -g | awk '/Mem:/ {print $2}')
DISK_SIZE=$(df -h / | awk 'NR==2 {print $2}')

echo "   - $CONTAINER_COUNT Docker containers"
echo "   - $DEVICE_COUNT Tailscale devices"
echo "   - System: $CPU_CORES CPU cores, ${MEM_GB}GB RAM, $DISK_SIZE disk"
echo

# Create the dashboard JSON
cat > /tmp/master-dashboard.json <<'EOF'
{
  "dashboard": {
    "title": "INSA Master Dashboard - Infrastructure Overview",
    "uid": "insa-master-dashboard",
    "tags": ["master", "overview", "infrastructure"],
    "timezone": "browser",
    "schemaVersion": 36,
    "version": 0,
    "refresh": "30s",
    "time": {
      "from": "now-6h",
      "to": "now"
    },
    "panels": [
      {
        "id": 1,
        "title": "Infrastructure Overview",
        "type": "row",
        "gridPos": {"x": 0, "y": 0, "w": 24, "h": 1},
        "collapsed": false
      },
      {
        "id": 2,
        "title": "Docker Containers",
        "type": "stat",
        "gridPos": {"x": 0, "y": 1, "w": 6, "h": 4},
        "options": {
          "reduceOptions": {"values": false, "calcs": ["lastNotNull"]},
          "text": {"titleSize": 14, "valueSize": 48}
        },
        "fieldConfig": {
          "defaults": {
            "color": {"mode": "thresholds"},
            "thresholds": {
              "mode": "absolute",
              "steps": [
                {"value": 0, "color": "red"},
                {"value": 10, "color": "yellow"},
                {"value": 20, "color": "green"}
              ]
            }
          }
        },
        "targets": [{
          "expr": "count(container_last_seen{name!=\"\"})",
          "refId": "A"
        }]
      },
      {
        "id": 3,
        "title": "Network Devices",
        "type": "stat",
        "gridPos": {"x": 6, "y": 1, "w": 6, "h": 4},
        "options": {
          "reduceOptions": {"values": false, "calcs": ["lastNotNull"]},
          "text": {"titleSize": 14, "valueSize": 48}
        },
        "fieldConfig": {
          "defaults": {
            "color": {"mode": "fixed", "fixedColor": "blue"}
          }
        },
        "targets": [{
          "expr": "vector(DEVICE_COUNT_PLACEHOLDER)",
          "refId": "A"
        }]
      },
      {
        "id": 4,
        "title": "CPU Usage",
        "type": "gauge",
        "gridPos": {"x": 12, "y": 1, "w": 6, "h": 4},
        "options": {
          "showThresholdLabels": false,
          "showThresholdMarkers": true
        },
        "fieldConfig": {
          "defaults": {
            "color": {"mode": "thresholds"},
            "thresholds": {
              "mode": "percentage",
              "steps": [
                {"value": 0, "color": "green"},
                {"value": 70, "color": "yellow"},
                {"value": 90, "color": "red"}
              ]
            },
            "unit": "percent",
            "max": 100,
            "min": 0
          }
        },
        "targets": [{
          "expr": "100 - (avg(irate(node_cpu_seconds_total{mode=\"idle\"}[5m])) * 100)",
          "refId": "A"
        }]
      },
      {
        "id": 5,
        "title": "Memory Usage",
        "type": "gauge",
        "gridPos": {"x": 18, "y": 1, "w": 6, "h": 4},
        "options": {
          "showThresholdLabels": false,
          "showThresholdMarkers": true
        },
        "fieldConfig": {
          "defaults": {
            "color": {"mode": "thresholds"},
            "thresholds": {
              "mode": "percentage",
              "steps": [
                {"value": 0, "color": "green"},
                {"value": 70, "color": "yellow"},
                {"value": 90, "color": "red"}
              ]
            },
            "unit": "percent",
            "max": 100,
            "min": 0
          }
        },
        "targets": [{
          "expr": "(1 - (node_memory_MemAvailable_bytes / node_memory_MemTotal_bytes)) * 100",
          "refId": "A"
        }]
      },
      {
        "id": 6,
        "title": "Docker Container Details",
        "type": "row",
        "gridPos": {"x": 0, "y": 5, "w": 24, "h": 1},
        "collapsed": false
      },
      {
        "id": 7,
        "title": "Container CPU Usage",
        "type": "timeseries",
        "gridPos": {"x": 0, "y": 6, "w": 12, "h": 8},
        "options": {
          "legend": {"displayMode": "list", "placement": "bottom"},
          "tooltip": {"mode": "multi", "sort": "desc"}
        },
        "fieldConfig": {
          "defaults": {
            "color": {"mode": "palette-classic"},
            "unit": "percent",
            "custom": {
              "lineWidth": 1,
              "fillOpacity": 10
            }
          }
        },
        "targets": [{
          "expr": "rate(container_cpu_usage_seconds_total{name!=\"\"}[5m]) * 100",
          "refId": "A",
          "legendFormat": "{{name}}"
        }]
      },
      {
        "id": 8,
        "title": "Container Memory Usage",
        "type": "timeseries",
        "gridPos": {"x": 12, "y": 6, "w": 12, "h": 8},
        "options": {
          "legend": {"displayMode": "list", "placement": "bottom"},
          "tooltip": {"mode": "multi", "sort": "desc"}
        },
        "fieldConfig": {
          "defaults": {
            "color": {"mode": "palette-classic"},
            "unit": "bytes",
            "custom": {
              "lineWidth": 1,
              "fillOpacity": 10
            }
          }
        },
        "targets": [{
          "expr": "container_memory_usage_bytes{name!=\"\"}",
          "refId": "A",
          "legendFormat": "{{name}}"
        }]
      },
      {
        "id": 9,
        "title": "System Resources",
        "type": "row",
        "gridPos": {"x": 0, "y": 14, "w": 24, "h": 1},
        "collapsed": false
      },
      {
        "id": 10,
        "title": "Disk Usage",
        "type": "timeseries",
        "gridPos": {"x": 0, "y": 15, "w": 8, "h": 6},
        "fieldConfig": {
          "defaults": {
            "color": {"mode": "thresholds"},
            "thresholds": {
              "mode": "percentage",
              "steps": [
                {"value": 0, "color": "green"},
                {"value": 70, "color": "yellow"},
                {"value": 90, "color": "red"}
              ]
            },
            "unit": "percent",
            "max": 100,
            "min": 0
          }
        },
        "targets": [{
          "expr": "(node_filesystem_size_bytes{fstype!~\"tmpfs|fuse.*\"} - node_filesystem_avail_bytes{fstype!~\"tmpfs|fuse.*\"}) / node_filesystem_size_bytes{fstype!~\"tmpfs|fuse.*\"} * 100",
          "refId": "A",
          "legendFormat": "{{mountpoint}}"
        }]
      },
      {
        "id": 11,
        "title": "Network Traffic",
        "type": "timeseries",
        "gridPos": {"x": 8, "y": 15, "w": 8, "h": 6},
        "fieldConfig": {
          "defaults": {
            "color": {"mode": "palette-classic"},
            "unit": "Bps",
            "custom": {
              "lineWidth": 1,
              "fillOpacity": 10
            }
          }
        },
        "targets": [
          {
            "expr": "rate(node_network_receive_bytes_total{device!~\"lo|veth.*\"}[5m])",
            "refId": "A",
            "legendFormat": "{{device}} RX"
          },
          {
            "expr": "rate(node_network_transmit_bytes_total{device!~\"lo|veth.*\"}[5m])",
            "refId": "B",
            "legendFormat": "{{device}} TX"
          }
        ]
      },
      {
        "id": 12,
        "title": "System Load",
        "type": "timeseries",
        "gridPos": {"x": 16, "y": 15, "w": 8, "h": 6},
        "fieldConfig": {
          "defaults": {
            "color": {"mode": "palette-classic"},
            "unit": "short",
            "custom": {
              "lineWidth": 1,
              "fillOpacity": 10
            }
          }
        },
        "targets": [{
          "expr": "node_load1",
          "refId": "A",
          "legendFormat": "1m load"
        }, {
          "expr": "node_load5",
          "refId": "B",
          "legendFormat": "5m load"
        }, {
          "expr": "node_load15",
          "refId": "C",
          "legendFormat": "15m load"
        }]
      }
    ],
    "editable": true,
    "graphTooltip": 1
  },
  "folderId": 0,
  "overwrite": true,
  "message": "Master dashboard created/updated via script"
}
EOF

# Replace device count placeholder
sed -i "s/DEVICE_COUNT_PLACEHOLDER/$DEVICE_COUNT/g" /tmp/master-dashboard.json

echo "📝 Creating dashboard in Grafana..."

# Create the dashboard
RESPONSE=$(curl -s -X POST \
  -H "Authorization: Bearer ${TOKEN}" \
  -H "Content-Type: application/json" \
  -d @/tmp/master-dashboard.json \
  "${GRAFANA_URL}/api/dashboards/db")

# Check if successful
if echo "$RESPONSE" | grep -q '"status":"success"'; then
  DASHBOARD_UID=$(echo "$RESPONSE" | python3 -c "import json,sys; print(json.load(sys.stdin)['uid'])" 2>/dev/null || echo "insa-master-dashboard")
  DASHBOARD_URL=$(echo "$RESPONSE" | python3 -c "import json,sys; print(json.load(sys.stdin)['url'])" 2>/dev/null || echo "/d/${DASHBOARD_UID}")

  echo
  echo "✅ Master Dashboard Created Successfully!"
  echo
  echo "   Dashboard UID: ${DASHBOARD_UID}"
  echo "   Dashboard URL: ${DASHBOARD_URL}"
  echo
  echo "   Access at: ${GRAFANA_URL}${DASHBOARD_URL}"
  echo
else
  echo "❌ Error creating dashboard:"
  echo "$RESPONSE" | python3 -m json.tool 2>/dev/null || echo "$RESPONSE"
  exit 1
fi

# Cleanup
rm -f /tmp/master-dashboard.json

echo "🎉 Done!"
