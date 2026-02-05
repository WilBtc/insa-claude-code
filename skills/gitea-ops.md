# Gitea Operations Skill

## Overview
Use INSA's self-hosted Gitea instance for all git operations by default.

## Configuration
```
Server: http://100.64.0.3:3005
SSH: git@100.64.0.3:2222
User: wil
API: http://100.64.0.3:3005/api/v1
```

## Default Remote Setup
When working with git repositories, add Gitea as the primary remote:

```bash
# Add gitea remote
git remote add gitea http://wil:110811081108insa@100.64.0.3:3005/wil/REPO_NAME.git

# Or set as origin
git remote set-url origin http://100.64.0.3:3005/wil/REPO_NAME.git
```

## API Operations

### List Repos
```bash
curl -s "http://wil:110811081108insa@100.64.0.3:3005/api/v1/user/repos" | jq '.[].name'
```

### Create Repo
```bash
curl -X POST "http://wil:110811081108insa@100.64.0.3:3005/api/v1/user/repos" \
  -H "Content-Type: application/json" \
  -d '{"name":"repo-name","description":"Description","private":false}'
```

### Delete Repo
```bash
curl -X DELETE "http://wil:110811081108insa@100.64.0.3:3005/api/v1/repos/wil/repo-name"
```

### Search Repos
```bash
curl -s "http://wil:110811081108insa@100.64.0.3:3005/api/v1/repos/search?q=keyword"
```

## Push Workflow
```bash
# Commit changes
git add -A
git commit -m "message"

# Push to Gitea (primary)
git push gitea main

# Also push to local backup
git push origin main
```

## Best Practices
1. Always push to Gitea first (primary storage)
2. Keep local bare repo as backup (origin)
3. Use API for repo management operations
4. Gitea web UI: http://100.64.0.3:3005
