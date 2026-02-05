#!/bin/bash
# Start a Ralph Loop for autonomous iteration
# Usage: ralph-loop-start.sh --config <config-file>

set -e

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
RALPH_DIR="$(dirname "$SCRIPT_DIR")"

# Colors
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
CYAN='\033[0;36m'
NC='\033[0m'

# Defaults
CONFIG_FILE=""
DRY_RUN=false

# Parse arguments
while [[ $# -gt 0 ]]; do
    case $1 in
        --config|-c)
            CONFIG_FILE="$2"
            shift 2
            ;;
        --dry-run)
            DRY_RUN=true
            shift
            ;;
        -h|--help)
            echo "Start INSA Ralph Loop"
            echo ""
            echo "Usage: $0 --config <config-file> [options]"
            echo ""
            echo "Options:"
            echo "  --config, -c    Path to ralph-loop config file (required)"
            echo "  --dry-run       Show what would happen without executing"
            echo "  -h, --help      Show this help"
            echo ""
            echo "Example:"
            echo "  $0 --config ~/.claude/ralph-loop.local.md"
            echo ""
            exit 0
            ;;
        *)
            echo -e "${RED}Unknown option: $1${NC}"
            exit 1
            ;;
    esac
done

# Validate
if [ -z "$CONFIG_FILE" ]; then
    # Try default location
    if [ -f "$HOME/.claude/ralph-loop.local.md" ]; then
        CONFIG_FILE="$HOME/.claude/ralph-loop.local.md"
    else
        echo -e "${RED}Error: --config is required${NC}"
        exit 1
    fi
fi

if [ ! -f "$CONFIG_FILE" ]; then
    echo -e "${RED}Error: Config file not found: $CONFIG_FILE${NC}"
    exit 1
fi

# Parse frontmatter (basic parsing)
get_frontmatter() {
    local key=$1
    sed -n '/^---$/,/^---$/p' "$CONFIG_FILE" | grep "^$key:" | cut -d':' -f2- | tr -d ' '
}

ACTIVE=$(get_frontmatter "active")
ITERATION=$(get_frontmatter "iteration")
MAX_ITERATIONS=$(get_frontmatter "max_iterations")
PROMISE=$(get_frontmatter "completion_promise")
PROJECT=$(get_frontmatter "project")
STATUS=$(get_frontmatter "status")

echo -e "${CYAN}"
echo "╔══════════════════════════════════════════════════════════════╗"
echo "║                    RALPH LOOP                                 ║"
echo "║            Autonomous Iteration System                        ║"
echo "╚══════════════════════════════════════════════════════════════╝"
echo -e "${NC}"
echo ""
echo -e "${GREEN}Config:${NC} $CONFIG_FILE"
echo -e "${GREEN}Project:${NC} $PROJECT"
echo -e "${GREEN}Status:${NC} $STATUS"
echo -e "${GREEN}Iteration:${NC} $ITERATION / $MAX_ITERATIONS"
echo ""
echo -e "${YELLOW}Promise:${NC}"
echo -e "  $PROMISE"
echo ""

if [ "$ACTIVE" != "true" ]; then
    echo -e "${YELLOW}Warning: Ralph Loop is not active in config${NC}"
    echo "Set 'active: true' in the frontmatter to start"
    exit 0
fi

if [ "$DRY_RUN" = true ]; then
    echo -e "${YELLOW}[DRY RUN] Would start Ralph Loop with above configuration${NC}"
    exit 0
fi

# Start the loop
echo -e "${GREEN}Starting Ralph Loop...${NC}"
echo ""

# Update config to mark as running
sed -i 's/^status:.*/status: "running"/' "$CONFIG_FILE"
sed -i "s/^started_at:.*/started_at: \"$(date -Iseconds)\"/" "$CONFIG_FILE"

echo -e "${BLUE}Ralph Loop is now running.${NC}"
echo ""
echo "Monitor progress with:"
echo "  ralph-loop-status.sh --config $CONFIG_FILE"
echo ""
echo "Stop the loop with:"
echo "  ralph-loop-stop.sh --config $CONFIG_FILE"
echo ""

# The actual iteration would be handled by Claude Code
# This script just sets up and validates the configuration
echo -e "${YELLOW}Note: Iterations are executed by Claude Code.${NC}"
echo "Start Claude Code in the project directory to begin work."
