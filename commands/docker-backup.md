---
description: Backup Docker volumes and stacks
---

# Docker Backup

Backup Docker volumes, containers, or entire compose stacks.

## Instructions

### List existing backups:
```bash
node ~/.claude/skills/mcp-docker/docker-admin.cjs backups
```

### Backup a volume:
```bash
node ~/.claude/skills/mcp-docker/docker-admin.cjs backup-volume <volume-name>
```

### Backup entire stack (all volumes + compose file):
```bash
node ~/.claude/skills/mcp-docker/docker-admin.cjs backup-stack <stack-name>
```

### Restore from backup:
```bash
node ~/.claude/skills/mcp-docker/docker-admin.cjs restore volume <backup-file> [new-name]
```

## Backup Location
All backups are stored in: `/home/wil/backups/docker/`

## Output
Report:
- Backup file location
- Size of backup
- Timestamp
- Type (volume/container/stack)
