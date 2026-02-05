---
description: Auto-heal Docker containers with issues (restart restarting/unhealthy)
---

# Docker Auto-Heal

Automatically fix containers that are stuck restarting or unhealthy.

## Instructions

1. First do a dry run to see what would be fixed:
```bash
node ~/.claude/skills/mcp-docker/docker-admin.cjs heal --dry-run
```

2. Show the user what actions would be taken.

3. If user confirms, run the actual heal:
```bash
node ~/.claude/skills/mcp-docker/docker-admin.cjs heal
```

4. Report results:
   - How many containers were restarted
   - Which containers and why
   - Any failures

5. After healing, run health check to verify:
```bash
node ~/.claude/skills/mcp-docker/docker-admin.cjs health
```
