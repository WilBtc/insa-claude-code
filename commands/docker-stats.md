---
description: Get Docker container resource usage statistics
---

# Docker Resource Stats

Get real-time resource usage for Docker containers.

## Instructions

1. Get stats for all running containers:
```bash
node ~/.claude/skills/mcp-docker/docker-admin.cjs stats
```

Or for specific containers:
```bash
node ~/.claude/skills/mcp-docker/docker-admin.cjs stats container1 container2
```

2. Present as a formatted table:
   - Container name
   - CPU %
   - Memory usage/limit
   - Memory %
   - Network I/O
   - Block I/O

3. Highlight any containers with:
   - CPU > 80% (warning)
   - Memory > 80% (warning)

4. If high usage detected, suggest:
   - `recommend-limits` to get suggested limits
   - `set-memory <container> <limit>` to set memory limit
   - `set-cpus <container> <limit>` to set CPU limit
