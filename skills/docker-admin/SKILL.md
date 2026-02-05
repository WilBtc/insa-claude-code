# Docker Administration Skill

**Version**: 1.0.0
**Purpose**: Docker container management, orchestration, and optimization
**Target**: Docker Engine, Docker Compose, Docker Swarm

## Overview

This skill provides Docker administration expertise for container lifecycle management, image optimization, networking, volumes, and production deployments.

## Capabilities

### Container Management
- **Lifecycle**: Create, start, stop, restart, remove containers
- **Inspection**: Stats, logs, processes, resource usage
- **Exec**: Run commands inside containers
- **Health Checks**: Container health monitoring

### Image Management
- **Build**: Dockerfile best practices, multi-stage builds
- **Optimization**: Layer caching, size reduction
- **Registry**: Push, pull, tag management
- **Security**: Image scanning, vulnerability assessment

### Docker Compose
- **Services**: Multi-container orchestration
- **Networks**: Service discovery, load balancing
- **Volumes**: Data persistence patterns
- **Profiles**: Environment-specific configurations

### Docker Swarm
- **Cluster**: Node management, join tokens
- **Services**: Replicated and global services
- **Secrets**: Secure configuration management
- **Configs**: Non-sensitive configuration

### Networking
- **Drivers**: Bridge, host, overlay, macvlan
- **DNS**: Container DNS resolution
- **Ports**: Port mapping and exposure
- **Security**: Network isolation

## Quick Reference

### Container Commands
```bash
# List containers (context-efficient)
docker ps --format "table {{.Names}}\t{{.Status}}\t{{.Ports}}" | head -15

# Container stats (snapshot)
docker stats --no-stream --format "table {{.Name}}\t{{.CPUPerc}}\t{{.MemUsage}}"

# Logs with filtering
docker logs --tail 100 <container> 2>&1 | grep -E "(error|warn|exception)" | head -20

# Resource usage
docker system df

# Inspect container
docker inspect --format '{{json .State}}' <container> | jq

# Execute in container
docker exec -it <container> /bin/sh

# Copy files
docker cp <container>:/path/file ./local/
docker cp ./local/file <container>:/path/
```

### Image Commands
```bash
# List images (sorted by size)
docker images --format "table {{.Repository}}\t{{.Tag}}\t{{.Size}}" | sort -k3 -h

# Build with cache
docker build --cache-from <image>:latest -t <image>:new .

# Multi-stage build
docker build --target production -t <image>:prod .

# Prune unused images
docker image prune -a --filter "until=24h"

# Image history
docker history --no-trunc <image>

# Save/Load images
docker save <image> | gzip > image.tar.gz
docker load < image.tar.gz
```

### Compose Commands
```bash
# Start services
docker compose up -d

# With specific profile
docker compose --profile dev up -d

# Scale service
docker compose up -d --scale web=3

# View logs
docker compose logs -f --tail 50 <service>

# Restart service
docker compose restart <service>

# Down with cleanup
docker compose down -v --remove-orphans
```

### Network Commands
```bash
# List networks
docker network ls

# Create network
docker network create --driver bridge my-network

# Connect container
docker network connect my-network <container>

# Inspect network
docker network inspect my-network

# Prune unused networks
docker network prune
```

### Volume Commands
```bash
# List volumes
docker volume ls

# Create volume
docker volume create my-volume

# Inspect volume
docker volume inspect my-volume

# Backup volume
docker run --rm -v my-volume:/data -v $(pwd):/backup alpine tar czf /backup/volume.tar.gz /data

# Prune unused volumes
docker volume prune
```

### Swarm Commands
```bash
# Initialize swarm
docker swarm init --advertise-addr <ip>

# Join tokens
docker swarm join-token worker
docker swarm join-token manager

# List nodes
docker node ls

# Create service
docker service create --name web --replicas 3 -p 80:80 nginx

# Scale service
docker service scale web=5

# Update service
docker service update --image nginx:latest web

# Service logs
docker service logs -f web
```

## Dockerfile Best Practices

### Multi-stage Build
```dockerfile
# Build stage
FROM node:20-alpine AS builder
WORKDIR /app
COPY package*.json ./
RUN npm ci --only=production
COPY . .
RUN npm run build

# Production stage
FROM node:20-alpine AS production
WORKDIR /app
RUN addgroup -g 1001 -S nodejs && adduser -S nextjs -u 1001
COPY --from=builder --chown=nextjs:nodejs /app/dist ./dist
COPY --from=builder --chown=nextjs:nodejs /app/node_modules ./node_modules
USER nextjs
EXPOSE 3000
CMD ["node", "dist/index.js"]
```

### Security Hardening
```dockerfile
FROM alpine:3.19

# Don't run as root
RUN addgroup -S appgroup && adduser -S appuser -G appgroup

# Minimize attack surface
RUN apk add --no-cache \
    ca-certificates \
    && rm -rf /var/cache/apk/*

# Use COPY instead of ADD
COPY --chown=appuser:appgroup ./app /app

# Set proper permissions
RUN chmod -R 550 /app

USER appuser
WORKDIR /app

# Health check
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
    CMD wget --no-verbose --tries=1 --spider http://localhost:8080/health || exit 1

ENTRYPOINT ["/app/entrypoint.sh"]
```

## Docker Compose Patterns

### Production Stack
```yaml
version: "3.9"

services:
  app:
    image: myapp:${VERSION:-latest}
    deploy:
      replicas: 2
      resources:
        limits:
          cpus: "0.5"
          memory: 512M
        reservations:
          cpus: "0.25"
          memory: 256M
      restart_policy:
        condition: on-failure
        delay: 5s
        max_attempts: 3
    healthcheck:
      test: ["CMD", "curl", "-f", "http://localhost:8080/health"]
      interval: 30s
      timeout: 10s
      retries: 3
      start_period: 40s
    logging:
      driver: "json-file"
      options:
        max-size: "10m"
        max-file: "3"
    networks:
      - frontend
      - backend
    secrets:
      - db_password

  db:
    image: postgres:15-alpine
    volumes:
      - db_data:/var/lib/postgresql/data
    environment:
      POSTGRES_PASSWORD_FILE: /run/secrets/db_password
    networks:
      - backend
    secrets:
      - db_password

networks:
  frontend:
  backend:
    internal: true

volumes:
  db_data:

secrets:
  db_password:
    external: true
```

## Troubleshooting

### Container Issues
```bash
# Check container events
docker events --filter container=<name> --since 1h

# Check OOM kills
docker inspect <container> | jq '.[0].State.OOMKilled'

# Check exit code
docker inspect <container> | jq '.[0].State.ExitCode'

# Debug with shell
docker run -it --rm --entrypoint /bin/sh <image>
```

### Network Issues
```bash
# Test DNS resolution
docker run --rm --network <network> alpine nslookup <service>

# Test connectivity
docker run --rm --network <network> alpine ping -c 3 <service>

# Check iptables rules
sudo iptables -L -n | grep -i docker
```

### Performance Issues
```bash
# Check I/O
docker stats --no-stream --format "{{.Name}}: {{.BlockIO}}"

# Check network
docker stats --no-stream --format "{{.Name}}: {{.NetIO}}"

# System info
docker system info
```

---

**Maintained by**: INSA Automation Corp
