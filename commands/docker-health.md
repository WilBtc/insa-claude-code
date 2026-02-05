---
description: Full Docker health check with issues and recommendations
---

# Docker Health Check

Run a comprehensive health check on all Docker containers and report issues.

## Instructions

1. Execute the docker-admin health command:
```bash
node ~/.claude/skills/mcp-docker/docker-admin.cjs health
```

2. Parse the JSON output and present:
   - Summary: running/stopped/restarting/unhealthy counts
   - Issues found with severity and recommendations
   - Affected containers for each issue

3. If issues are found, ask user if they want to:
   - View logs for problematic containers
   - Auto-heal (restart restarting/unhealthy containers)
   - Set resource limits on high-usage containers

4. Format output as a clear status table.
