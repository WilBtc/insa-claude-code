#!/bin/bash
# Ralph Loop checkpoint hook
# Called after significant progress to save state

CONFIG_FILE="${RALPH_LOOP_CONFIG:-$HOME/.claude/ralph-loop.local.md}"

if [ ! -f "$CONFIG_FILE" ]; then
    exit 0  # No loop running
fi

# Get current iteration
ITERATION=$(sed -n '/^---$/,/^---$/p' "$CONFIG_FILE" | grep "^iteration:" | cut -d':' -f2 | tr -d ' ')

# Increment iteration
NEW_ITERATION=$((ITERATION + 1))

# Update config
sed -i "s/^iteration:.*/iteration: $NEW_ITERATION/" "$CONFIG_FILE"

# Log checkpoint
echo "[$(date -Iseconds)] Ralph Loop checkpoint: iteration $NEW_ITERATION" >> /tmp/ralph-loop.log

# Check if max iterations reached
MAX=$(sed -n '/^---$/,/^---$/p' "$CONFIG_FILE" | grep "^max_iterations:" | cut -d':' -f2 | tr -d ' ')
if [ "$NEW_ITERATION" -ge "$MAX" ]; then
    sed -i 's/^status:.*/status: "max_iterations_reached"/' "$CONFIG_FILE"
    sed -i 's/^active:.*/active: false/' "$CONFIG_FILE"
    echo "[$(date -Iseconds)] Ralph Loop: max iterations reached" >> /tmp/ralph-loop.log
fi
