# Podman Administration Skill

**Version**: 1.0.0
**Purpose**: Podman container and pod management, rootless containers
**Target**: Podman, Buildah, Skopeo, Podman Compose

## Overview

This skill provides Podman administration expertise for rootless container management, pod orchestration, and Kubernetes-compatible deployments.

## Capabilities

### Container Management
- **Rootless**: Secure unprivileged containers
- **Pods**: Kubernetes-style pod management
- **Systemd**: Container as systemd services
- **Auto-update**: Automatic container updates

### Image Management
- **Buildah**: OCI-compliant image building
- **Skopeo**: Image inspection and copying
- **Registries**: Multi-registry support
- **Signing**: Image signature verification

### Pod Management
- **Create**: Multi-container pods
- **Networking**: Pod-level networking
- **Kubernetes**: Generate K8s YAML from pods
- **Import**: Run K8s YAML with Podman

## Quick Reference

### Container Commands
```bash
# List containers
podman ps -a --format "table {{.Names}}\t{{.Status}}\t{{.Ports}}"

# Run rootless container
podman run -d --name web -p 8080:80 nginx

# Container stats
podman stats --no-stream

# Logs
podman logs --tail 100 <container>

# Exec
podman exec -it <container> /bin/sh

# Inspect
podman inspect <container> | jq '.[0].State'
```

### Pod Commands
```bash
# Create pod
podman pod create --name mypod -p 8080:80 -p 5432:5432

# Add container to pod
podman run -d --pod mypod --name web nginx
podman run -d --pod mypod --name db postgres:15

# List pods
podman pod ps

# Pod stats
podman pod stats mypod --no-stream

# Stop/Start pod
podman pod stop mypod
podman pod start mypod

# Remove pod
podman pod rm -f mypod
```

### Generate Kubernetes YAML
```bash
# From container
podman generate kube <container> > container.yaml

# From pod
podman generate kube mypod > pod.yaml

# Run from K8s YAML
podman play kube pod.yaml

# Tear down
podman play kube --down pod.yaml
```

### Systemd Integration
```bash
# Generate systemd unit
podman generate systemd --new --name <container> > ~/.config/systemd/user/container-<name>.service

# Enable and start
systemctl --user daemon-reload
systemctl --user enable --now container-<name>.service

# Auto-update enabled containers
podman auto-update

# Generate with auto-update
podman generate systemd --new --name <container> \
  --container-prefix="" \
  --pod-prefix="" \
  --separator="" \
  > ~/.config/systemd/user/<name>.service
```

### Buildah Commands
```bash
# Create container from scratch
buildah from scratch
buildah from alpine

# Mount and modify
container=$(buildah from alpine)
buildah run $container -- apk add --no-cache nodejs
buildah copy $container ./app /app
buildah config --cmd "/app/start.sh" $container

# Commit image
buildah commit $container myimage:latest

# Build from Dockerfile
buildah bud -t myimage:latest .
```

### Skopeo Commands
```bash
# Inspect remote image
skopeo inspect docker://docker.io/library/nginx:latest

# Copy between registries
skopeo copy docker://source.io/image:tag docker://dest.io/image:tag

# Copy to local
skopeo copy docker://nginx:latest dir:./nginx-image

# Sync repository
skopeo sync --src docker --dest dir docker.io/library/nginx ./images
```

### Network Commands
```bash
# List networks
podman network ls

# Create network
podman network create mynet

# Run with network
podman run -d --network mynet --name web nginx

# Connect container
podman network connect mynet <container>

# DNS resolution (containers can use names)
podman run --rm --network mynet alpine ping web
```

### Volume Commands
```bash
# List volumes
podman volume ls

# Create volume
podman volume create mydata

# Use volume
podman run -d -v mydata:/data alpine

# Backup volume
podman run --rm -v mydata:/data -v ./backup:/backup alpine tar czf /backup/data.tar.gz /data

# Named volume with options
podman volume create --opt type=tmpfs --opt device=tmpfs --opt o=size=100m mytmpfs
```

## Rootless Configuration

### User Namespaces
```bash
# Check subuid/subgid
cat /etc/subuid
cat /etc/subgid

# Add mappings (as root)
usermod --add-subuids 100000-165535 --add-subgids 100000-165535 <user>

# Verify
podman unshare cat /proc/self/uid_map
```

### Storage Configuration
```bash
# ~/.config/containers/storage.conf
[storage]
driver = "overlay"
graphroot = "/home/user/.local/share/containers/storage"
runroot = "/run/user/1000/containers"

[storage.options.overlay]
mount_program = "/usr/bin/fuse-overlayfs"
```

### Registries Configuration
```bash
# ~/.config/containers/registries.conf
unqualified-search-registries = ["docker.io", "quay.io", "ghcr.io"]

[[registry]]
location = "docker.io"

[[registry.mirror]]
location = "mirror.gcr.io"
```

## Podman Compose

### Basic Usage
```bash
# Using podman-compose
podman-compose up -d
podman-compose down

# Using docker-compose with podman socket
systemctl --user start podman.socket
export DOCKER_HOST=unix:///run/user/$(id -u)/podman/podman.sock
docker-compose up -d
```

### Quadlet (Podman 4.4+)
```ini
# ~/.config/containers/systemd/myapp.container
[Unit]
Description=My Application

[Container]
Image=docker.io/library/nginx:latest
PublishPort=8080:80
Volume=mydata:/usr/share/nginx/html

[Service]
Restart=always

[Install]
WantedBy=default.target
```

```bash
# Reload and start
systemctl --user daemon-reload
systemctl --user start myapp
```

## Migration from Docker

### Command Equivalents
| Docker | Podman |
|--------|--------|
| docker run | podman run |
| docker-compose | podman-compose / podman compose |
| docker build | podman build / buildah bud |
| docker push | podman push / skopeo copy |
| docker login | podman login |

### Socket Compatibility
```bash
# Enable podman socket
systemctl --user enable --now podman.socket

# Use with Docker CLI
export DOCKER_HOST=unix:///run/user/$(id -u)/podman/podman.sock
docker ps  # Works with podman backend
```

---

**Maintained by**: INSA Automation Corp
