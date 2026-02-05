---
description: List and manage Docker Compose stacks
---

# Docker Stacks Management

Discover and manage all Docker Compose stacks on the system.

## Instructions

1. Discover all stacks:
```bash
node ~/.claude/skills/mcp-docker/docker-admin.cjs stacks
```

2. Present as a table showing:
   - Stack name
   - Compose file location
   - Status (running/stopped/partial)

3. Common operations available:
   - `stack-up <name>` - Start a stack
   - `stack-down <name>` - Stop a stack
   - `stack-restart <name>` - Restart a stack
   - `stack-pull <name>` - Pull latest images
   - `backup-stack <name>` - Backup stack volumes

4. If user specifies an action, execute:
```bash
node ~/.claude/skills/mcp-docker/docker-admin.cjs stack-<action> <name>
```
