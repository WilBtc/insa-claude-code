---
description: View and set Docker container resource limits
---

# Docker Resource Limits

View and configure resource limits for Docker containers.

## Instructions

### Get current limits for a container:
```bash
node ~/.claude/skills/mcp-docker/docker-admin.cjs limits <container-name>
```

### Get recommended limits based on usage:
```bash
node ~/.claude/skills/mcp-docker/docker-admin.cjs recommend-limits
```
Or for specific containers:
```bash
node ~/.claude/skills/mcp-docker/docker-admin.cjs recommend-limits container1 container2
```

### Set memory limit:
```bash
node ~/.claude/skills/mcp-docker/docker-admin.cjs set-memory <container> <limit>
# Examples: 256m, 512m, 1g, 2g
```

### Set CPU limit:
```bash
node ~/.claude/skills/mcp-docker/docker-admin.cjs set-cpus <container> <limit>
# Examples: 0.5, 1, 2
```

### Set restart policy:
```bash
node ~/.claude/skills/mcp-docker/docker-admin.cjs set-restart <container> <policy>
# Policies: no, always, unless-stopped, on-failure:3
```

### Set multiple limits:
```bash
node ~/.claude/skills/mcp-docker/docker-admin.cjs set-limits <container> '{"memory":"512m","cpus":"0.5","restart":"unless-stopped"}'
```

### Set limits for entire stack:
```bash
node ~/.claude/skills/mcp-docker/docker-admin.cjs stack-limits <stack-name> '{"memory":"512m","cpus":"0.5"}'
```
