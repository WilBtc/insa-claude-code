#!/bin/bash
# Check Ralph Loop status
# Usage: ralph-loop-status.sh [--config <config-file>]

CONFIG_FILE="${1:-$HOME/.claude/ralph-loop.local.md}"

if [ ! -f "$CONFIG_FILE" ]; then
    echo "No Ralph Loop config found at: $CONFIG_FILE"
    exit 1
fi

# Parse frontmatter
get_frontmatter() {
    local key=$1
    sed -n '/^---$/,/^---$/p' "$CONFIG_FILE" | grep "^$key:" | cut -d':' -f2- | sed 's/^ *//'
}

ACTIVE=$(get_frontmatter "active")
ITERATION=$(get_frontmatter "iteration")
MAX_ITERATIONS=$(get_frontmatter "max_iterations")
PROMISE=$(get_frontmatter "completion_promise")
PROJECT=$(get_frontmatter "project")
STATUS=$(get_frontmatter "status")
STARTED=$(get_frontmatter "started_at")
SCORE=$(get_frontmatter "current_score")
TARGET=$(get_frontmatter "score_target")

echo ""
echo "╔══════════════════════════════════════════════════════════════╗"
echo "║                 RALPH LOOP STATUS                             ║"
echo "╚══════════════════════════════════════════════════════════════╝"
echo ""
echo "Config:      $CONFIG_FILE"
echo "Project:     $PROJECT"
echo "Status:      $STATUS"
echo "Active:      $ACTIVE"
echo ""
echo "Progress:    $ITERATION / $MAX_ITERATIONS iterations"
if [ -n "$SCORE" ] && [ -n "$TARGET" ]; then
    echo "Score:       $SCORE / $TARGET"
fi
echo ""
echo "Promise:"
echo "  $PROMISE"
echo ""
if [ -n "$STARTED" ]; then
    echo "Started:     $STARTED"
fi
echo ""

# Show recent progress from the file
echo "Recent Progress:"
echo "─────────────────────────────────────────────────────────────────"
grep -A 5 "## Progress" "$CONFIG_FILE" 2>/dev/null | head -10 || echo "No progress section found"
echo ""
