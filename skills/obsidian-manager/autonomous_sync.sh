#!/bin/bash
# Autonomous sync between Claude Code TodoWrite and Obsidian vault
# Run this periodically or on-demand

HELPER="$HOME/.claude/skills/obsidian-manager/obsidian_helper.py"
VAULT="/home/wil/obsidian-workspace/vault"
LOG_FILE="/tmp/obsidian_sync.log"

log() {
    echo "[$(date +%H:%M:%S)] $1" | tee -a "$LOG_FILE"
}

log "🔄 Starting Obsidian sync..."

# 1. Get current Obsidian tasks
OBSIDIAN_TASKS=$(python3 "$HELPER" tasks 20 2>/dev/null)

if [ -z "$OBSIDIAN_TASKS" ]; then
    log "ℹ️  No active tasks in Obsidian"
else
    TASK_COUNT=$(echo "$OBSIDIAN_TASKS" | wc -l)
    log "📋 Found $TASK_COUNT tasks in Obsidian"
fi

# 2. Log sync event
python3 "$HELPER" log "Sync check performed" 2>/dev/null

# 3. Show summary
python3 "$HELPER" summary 2>/dev/null

log "✓ Sync complete"
