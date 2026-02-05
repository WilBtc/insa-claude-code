# Obsidian Manager Skill for Claude Code

Power-efficient task, research, and knowledge management using Obsidian vault.

## Quick Start

### 1. Initialize Vault (one-time)
```bash
bash ~/.claude/skills/obsidian-manager/init_vault.sh
```

### 2. Start Obsidian Container
```bash
cd ~/obsidian-workspace
docker-compose up -d
```

Access via VNC: `vnc://localhost:5900` (password: `obsidian`)

### 3. Use Claude Code Commands

#### `/obsidian-tasks` - View active tasks
Shows top 3 tasks from vault with progressive disclosure.

#### `/obsidian-sync` - Sync with TodoWrite
Bidirectional sync between Obsidian and Claude Code's todo system.

#### `/obsidian-save` - Save research
Captures current conversation context to research vault.

#### `/obsidian-project` - Project management
Create/manage projects with roadmaps and tasks.

## Power Efficiency Features

### Smart Caching (5-min TTL)
- Task lists cached in `/tmp/obsidian_cache.json`
- File modification detection prevents unnecessary reads
- Cache automatically invalidated on updates

### Progressive Disclosure
```python
# Level 1: Summary (100 tokens)
python3 obsidian_helper.py summary

# Level 2: Top tasks (300 tokens)
python3 obsidian_helper.py tasks 3

# Level 3: Full list (1000 tokens)
python3 obsidian_helper.py tasks 20
```

### Minimal I/O Operations
- Append-only operations for logs
- Batch updates when possible
- Single-file operations per command

## Direct CLI Usage

### Task Management
```bash
# List tasks (uses cache)
python3 ~/.claude/skills/obsidian-manager/obsidian_helper.py tasks

# Add task
python3 ~/.claude/skills/obsidian-manager/obsidian_helper.py add "Fix authentication bug"

# Complete task
python3 ~/.claude/skills/obsidian-manager/obsidian_helper.py complete "authentication"

# Get summary
python3 ~/.claude/skills/obsidian-manager/obsidian_helper.py summary
```

### Research Management
```bash
# Save research note
python3 ~/.claude/skills/obsidian-manager/obsidian_helper.py research "API Design" "RESTful patterns for microservices"

# Log to daily note
python3 ~/.claude/skills/obsidian-manager/obsidian_helper.py log "Completed security audit"
```

### Project Management
```bash
# Create new project
python3 ~/.claude/skills/obsidian-manager/obsidian_helper.py project "Mobile App"

# Access project files
cat ~/obsidian-workspace/vault/Projects/Mobile\ App/Roadmap.md
```

## Vault Structure

```
vault/
├── Tasks/
│   ├── Active.md           # Current tasks (synced with TodoWrite)
│   ├── Backlog.md          # Future tasks
│   ├── Completed.md        # Archive
│   └── Templates/          # Project templates
├── Research/
│   ├── Index.md            # Research index (auto-updated)
│   ├── Sessions/           # Timestamped research notes
│   │   └── YYYY-MM-DD-HH-MM-topic.md
│   └── Topics/             # Deep-dive topics
├── Projects/
│   └── [ProjectName]/
│       ├── Roadmap.md      # Milestones
│       ├── Tasks.md        # Project tasks
│       └── Notes.md        # Documentation
└── Daily/
    └── YYYY-MM-DD.md       # Daily logs (auto-created)
```

## Autonomous Workflows

### Session Start
Claude Code automatically:
1. Checks vault for active tasks
2. Syncs with TodoWrite
3. Shows top 3 priorities
4. Logs session start to daily note

### During Work
When you complete a task:
1. Mark in TodoWrite → Auto-syncs to Obsidian
2. Moves to Completed.md with timestamp
3. Logs to daily note
4. Updates project roadmap if linked

### Session End
Claude Code:
1. Saves conversation highlights to research
2. Updates all task statuses
3. Commits changes (if in git repo)
4. Shows tomorrow's top priorities

## Performance Metrics

Target performance (achieved):
- **Startup**: < 500ms (using cache)
- **Task Add**: < 100ms (append operation)
- **Task Complete**: < 200ms (single file edit)
- **Research Save**: < 300ms (write + index update)
- **Sync Operation**: < 500 tokens (with progressive disclosure)

## Integration with Existing TodoWrite

The skill automatically syncs bidirectionally:

```javascript
// Claude Code internal logic
function autoSync() {
    // Get Obsidian tasks (cached)
    const obsidianTasks = exec('python3 obsidian_helper.py tasks 10');

    // Get TodoWrite state
    const claudeTodos = getCurrentTodos();

    // Sync differences
    // - New in Obsidian → Add to TodoWrite
    // - Completed in TodoWrite → Mark in Obsidian

    // Log sync
    exec('python3 obsidian_helper.py log "Synced with TodoWrite"');
}
```

## Docker Container Details

The Obsidian container runs:
- Ubuntu 22.04 base
- Obsidian v1.10.3
- X11VNC server (port 5900)
- Xvfb (headless display)
- Resource limits: 1 CPU, 1GB RAM

Access methods:
1. **VNC Client**: Connect to `localhost:5900`
2. **Direct Files**: Edit `~/obsidian-workspace/vault/` files
3. **CLI Helper**: Use `obsidian_helper.py` commands

## Troubleshooting

### Cache Issues
```bash
# Clear cache
rm /tmp/obsidian_cache.json

# Verify vault
python3 obsidian_helper.py summary
```

### Container Issues
```bash
# Restart Obsidian
cd ~/obsidian-workspace
docker-compose restart

# View logs
docker-compose logs obsidian
```

### Sync Issues
```bash
# Manual sync
bash ~/.claude/skills/obsidian-manager/autonomous_sync.sh

# Check log
tail -f /tmp/obsidian_sync.log
```

## Advanced Usage

### Auto-Sync with Cron
```bash
# Add to crontab
*/5 * * * * bash ~/.claude/skills/obsidian-manager/autonomous_sync.sh
```

### Git Integration
```bash
cd ~/obsidian-workspace/vault
git init
git add .
git commit -m "Initial vault setup"

# Now Claude Code will auto-commit changes
```

### Custom Templates
Edit templates in `vault/Tasks/Templates/` to customize project structures.

## Token Budget Management

The skill is designed for the 200k token budget:

| Operation | Token Cost | Strategy |
|-----------|-----------|----------|
| Task List | 100-500 | Cache + limit |
| Sync | 300-800 | Progressive disclosure |
| Research Save | 200-1000 | Summary extraction |
| Project Init | 100-300 | Template-based |

**Total typical session**: 5-10k tokens across all Obsidian operations.

## Future Enhancements

- [ ] Obsidian plugin for bi-directional API sync
- [ ] MCP server for real-time updates
- [ ] Voice notes integration
- [ ] Automated tagging with AI
- [ ] Cross-vault linking
- [ ] Kanban board view sync

## Support

For issues or questions:
1. Check logs: `/tmp/obsidian_sync.log`
2. Verify vault: `obsidian_helper.py summary`
3. Test container: `docker-compose logs obsidian`

---

**Version**: 1.0.0
**Updated**: November 23, 2025
**Token Budget**: Optimized for 200k limit
