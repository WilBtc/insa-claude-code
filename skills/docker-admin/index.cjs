/**
 * Docker Administration Skill
 * Container lifecycle, image management, compose, swarm operations
 */

const { execSync, exec } = require('child_process');
const fs = require('fs');
const path = require('path');

class DockerAdminSkill {
  constructor(options = {}) {
    this.contextBudget = options.contextBudget || 5000;
    this.defaultLimit = options.defaultLimit || 10;
  }

  /**
   * List containers with context-efficient output
   */
  async listContainers({ all = false, limit = 10, format = 'summary' } = {}) {
    const allFlag = all ? '-a' : '';
    const formatStr = '{{.Names}}\t{{.Status}}\t{{.Image}}\t{{.Ports}}';

    try {
      const output = execSync(
        `docker ps ${allFlag} --format "table ${formatStr}" | head -${limit + 1}`,
        { encoding: 'utf8', timeout: 30000 }
      );

      const lines = output.trim().split('\n');
      const total = parseInt(execSync(`docker ps ${allFlag} -q | wc -l`, { encoding: 'utf8' }).trim());

      return {
        containers: lines.slice(1), // Skip header
        showing: Math.min(limit, lines.length - 1),
        total,
        hasMore: total > limit
      };
    } catch (error) {
      return { error: error.message };
    }
  }

  /**
   * Get container logs with intelligent filtering
   */
  async getLogs({ container, tail = 100, filter = null, errors_only = false } = {}) {
    try {
      let cmd = `docker logs --tail ${tail} ${container} 2>&1`;

      if (errors_only) {
        cmd += ' | grep -iE "(error|exception|fatal|critical|warn)" | head -50';
      } else if (filter) {
        cmd += ` | grep -iE "${filter}" | head -50`;
      }

      const output = execSync(cmd, { encoding: 'utf8', timeout: 30000 });
      return {
        logs: output.trim().split('\n').slice(0, 50),
        container,
        filtered: errors_only || !!filter
      };
    } catch (error) {
      return { error: error.message };
    }
  }

  /**
   * Get container stats snapshot
   */
  async getStats({ container = null, limit = 10 } = {}) {
    try {
      const target = container || '';
      const output = execSync(
        `docker stats --no-stream --format "table {{.Name}}\t{{.CPUPerc}}\t{{.MemUsage}}\t{{.NetIO}}\t{{.BlockIO}}" ${target} | head -${limit + 1}`,
        { encoding: 'utf8', timeout: 30000 }
      );

      return {
        stats: output.trim().split('\n'),
        timestamp: new Date().toISOString()
      };
    } catch (error) {
      return { error: error.message };
    }
  }

  /**
   * System resource usage
   */
  async systemDf() {
    try {
      const output = execSync('docker system df', { encoding: 'utf8', timeout: 30000 });
      return { usage: output.trim() };
    } catch (error) {
      return { error: error.message };
    }
  }

  /**
   * Health check for a container
   */
  async healthCheck({ container } = {}) {
    try {
      const inspect = execSync(
        `docker inspect --format '{{json .State}}' ${container}`,
        { encoding: 'utf8', timeout: 10000 }
      );

      const state = JSON.parse(inspect);
      return {
        container,
        status: state.Status,
        running: state.Running,
        health: state.Health?.Status || 'no healthcheck',
        startedAt: state.StartedAt,
        exitCode: state.ExitCode,
        oomKilled: state.OOMKilled
      };
    } catch (error) {
      return { error: error.message };
    }
  }

  /**
   * Generate Dockerfile from best practices
   */
  generateDockerfile({ baseImage, language, type = 'production' } = {}) {
    const templates = {
      'node-production': `# Build stage
FROM node:20-alpine AS builder
WORKDIR /app
COPY package*.json ./
RUN npm ci --only=production
COPY . .
RUN npm run build

# Production stage
FROM node:20-alpine AS production
WORKDIR /app
RUN addgroup -g 1001 -S nodejs && adduser -S appuser -u 1001
COPY --from=builder --chown=appuser:nodejs /app/dist ./dist
COPY --from=builder --chown=appuser:nodejs /app/node_modules ./node_modules
USER appuser
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \\
    CMD wget --no-verbose --tries=1 --spider http://localhost:3000/health || exit 1
CMD ["node", "dist/index.js"]`,

      'python-production': `# Build stage
FROM python:3.11-slim AS builder
WORKDIR /app
RUN pip install --no-cache-dir poetry
COPY pyproject.toml poetry.lock ./
RUN poetry export -f requirements.txt -o requirements.txt --without-hashes
COPY . .

# Production stage
FROM python:3.11-slim AS production
WORKDIR /app
RUN useradd -m -u 1001 appuser
COPY --from=builder /app/requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
COPY --chown=appuser:appuser . .
USER appuser
EXPOSE 8000
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \\
    CMD curl -f http://localhost:8000/health || exit 1
CMD ["python", "-m", "uvicorn", "main:app", "--host", "0.0.0.0", "--port", "8000"]`,

      'go-production': `# Build stage
FROM golang:1.21-alpine AS builder
WORKDIR /app
RUN apk add --no-cache git ca-certificates
COPY go.mod go.sum ./
RUN go mod download
COPY . .
RUN CGO_ENABLED=0 GOOS=linux go build -ldflags="-w -s" -o /app/server .

# Production stage
FROM scratch
COPY --from=builder /etc/ssl/certs/ca-certificates.crt /etc/ssl/certs/
COPY --from=builder /app/server /server
EXPOSE 8080
ENTRYPOINT ["/server"]`,

      'rust-production': `# Build stage
FROM rust:1.74-slim AS builder
WORKDIR /app
RUN apt-get update && apt-get install -y pkg-config libssl-dev && rm -rf /var/lib/apt/lists/*
COPY Cargo.toml Cargo.lock ./
RUN mkdir src && echo "fn main() {}" > src/main.rs
RUN cargo build --release
RUN rm -rf src
COPY . .
RUN touch src/main.rs && cargo build --release

# Production stage
FROM debian:bookworm-slim
RUN apt-get update && apt-get install -y ca-certificates && rm -rf /var/lib/apt/lists/*
RUN useradd -m -u 1001 appuser
COPY --from=builder /app/target/release/app /usr/local/bin/app
USER appuser
EXPOSE 8080
CMD ["app"]`
    };

    const key = `${language}-${type}`;
    return templates[key] || templates['node-production'];
  }

  /**
   * Generate docker-compose.yml
   */
  generateCompose({ services, includeTraefik = false, includeMonitoring = false } = {}) {
    let compose = {
      version: '3.9',
      services: {},
      networks: {
        frontend: {},
        backend: { internal: true }
      },
      volumes: {}
    };

    // Add services
    for (const svc of services) {
      compose.services[svc.name] = {
        image: svc.image,
        container_name: svc.name,
        restart: 'unless-stopped',
        networks: svc.internal ? ['backend'] : ['frontend', 'backend']
      };

      if (svc.ports) {
        compose.services[svc.name].ports = svc.ports;
      }
      if (svc.environment) {
        compose.services[svc.name].environment = svc.environment;
      }
      if (svc.volumes) {
        compose.services[svc.name].volumes = svc.volumes;
        svc.volumes.forEach(v => {
          const volName = v.split(':')[0];
          if (!volName.startsWith('/') && !volName.startsWith('.')) {
            compose.volumes[volName] = {};
          }
        });
      }
    }

    // Add Traefik
    if (includeTraefik) {
      compose.services.traefik = {
        image: 'traefik:v2.10',
        container_name: 'traefik',
        restart: 'unless-stopped',
        command: [
          '--api.dashboard=true',
          '--providers.docker=true',
          '--providers.docker.exposedbydefault=false',
          '--entrypoints.web.address=:80',
          '--entrypoints.websecure.address=:443'
        ],
        ports: ['80:80', '443:443'],
        volumes: [
          '/var/run/docker.sock:/var/run/docker.sock:ro',
          'traefik-certs:/letsencrypt'
        ],
        networks: ['frontend']
      };
      compose.volumes['traefik-certs'] = {};
    }

    // Add monitoring
    if (includeMonitoring) {
      compose.services.prometheus = {
        image: 'prom/prometheus:latest',
        container_name: 'prometheus',
        restart: 'unless-stopped',
        volumes: ['prometheus-data:/prometheus'],
        networks: ['backend']
      };
      compose.services.grafana = {
        image: 'grafana/grafana:latest',
        container_name: 'grafana',
        restart: 'unless-stopped',
        volumes: ['grafana-data:/var/lib/grafana'],
        networks: ['frontend', 'backend']
      };
      compose.volumes['prometheus-data'] = {};
      compose.volumes['grafana-data'] = {};
    }

    return this._toYaml(compose);
  }

  /**
   * Prune system resources
   */
  async prune({ images = false, volumes = false, all = false } = {}) {
    const results = [];

    try {
      // Always prune containers
      results.push({
        type: 'containers',
        output: execSync('docker container prune -f', { encoding: 'utf8' }).trim()
      });

      if (images || all) {
        results.push({
          type: 'images',
          output: execSync('docker image prune -a -f --filter "until=24h"', { encoding: 'utf8' }).trim()
        });
      }

      if (volumes || all) {
        results.push({
          type: 'volumes',
          output: execSync('docker volume prune -f', { encoding: 'utf8' }).trim()
        });
      }

      // Always prune networks
      results.push({
        type: 'networks',
        output: execSync('docker network prune -f', { encoding: 'utf8' }).trim()
      });

      return { results };
    } catch (error) {
      return { error: error.message, partialResults: results };
    }
  }

  /**
   * Backup volume
   */
  async backupVolume({ volume, outputPath } = {}) {
    try {
      const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
      const backupFile = `${outputPath}/${volume}-${timestamp}.tar.gz`;

      execSync(
        `docker run --rm -v ${volume}:/data -v ${outputPath}:/backup alpine tar czf /backup/${volume}-${timestamp}.tar.gz -C /data .`,
        { encoding: 'utf8', timeout: 300000 }
      );

      return { success: true, backupFile };
    } catch (error) {
      return { error: error.message };
    }
  }

  _toYaml(obj, indent = 0) {
    let yaml = '';
    const spaces = '  '.repeat(indent);

    for (const [key, value] of Object.entries(obj)) {
      if (value === null || value === undefined) continue;

      if (Array.isArray(value)) {
        yaml += `${spaces}${key}:\n`;
        value.forEach(item => {
          if (typeof item === 'object') {
            yaml += `${spaces}  -\n`;
            yaml += this._toYaml(item, indent + 2);
          } else {
            yaml += `${spaces}  - ${item}\n`;
          }
        });
      } else if (typeof value === 'object') {
        yaml += `${spaces}${key}:\n`;
        yaml += this._toYaml(value, indent + 1);
      } else {
        yaml += `${spaces}${key}: ${value}\n`;
      }
    }

    return yaml;
  }
}

module.exports = DockerAdminSkill;
