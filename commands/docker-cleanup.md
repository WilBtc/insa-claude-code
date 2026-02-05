---
description: Clean up Docker system (unused images, containers, volumes)
---

# Docker System Cleanup

Clean up unused Docker resources to free disk space.

## Instructions

### Check disk usage first:
```bash
node ~/.claude/skills/mcp-docker/docker-admin.cjs df
```

### Basic prune (dangling images, stopped containers):
```bash
node ~/.claude/skills/mcp-docker/docker-admin.cjs prune
```

### Full prune (all unused images):
```bash
node ~/.claude/skills/mcp-docker/docker-admin.cjs prune -a
```

### Full prune including volumes (CAUTION):
```bash
node ~/.claude/skills/mcp-docker/docker-admin.cjs prune -a --volumes
```

### Prune specific resources:
```bash
node ~/.claude/skills/mcp-docker/docker-admin.cjs image-prune     # Unused images
node ~/.claude/skills/mcp-docker/docker-admin.cjs volume-prune    # Unused volumes
node ~/.claude/skills/mcp-docker/docker-admin.cjs network-prune   # Unused networks
```

## Output
Show before/after disk usage and what was removed.

## Warning
Always show disk usage before and warn about volume pruning as it's destructive.
