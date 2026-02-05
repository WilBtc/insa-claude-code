#!/bin/bash
# Spawn a Claude Code subagent with specific configuration
# Usage: spawn-subagent.sh --type <type> --task "task description" [--output /path]

set -e

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
SUBAGENTS_DIR="$(dirname "$SCRIPT_DIR")"
CONFIGS_DIR="$SUBAGENTS_DIR/configs"
PROMPTS_DIR="$SUBAGENTS_DIR/prompts"

# Colors
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m'

# Defaults
AGENT_TYPE=""
TASK=""
OUTPUT_DIR="/tmp/subagent-output"
MODEL="haiku"
MAX_TURNS=20

# Parse arguments
while [[ $# -gt 0 ]]; do
    case $1 in
        --type|-t)
            AGENT_TYPE="$2"
            shift 2
            ;;
        --task)
            TASK="$2"
            shift 2
            ;;
        --output|-o)
            OUTPUT_DIR="$2"
            shift 2
            ;;
        --model|-m)
            MODEL="$2"
            shift 2
            ;;
        --max-turns)
            MAX_TURNS="$2"
            shift 2
            ;;
        -h|--help)
            echo "Spawn INSA Claude Code Subagent"
            echo ""
            echo "Usage: $0 --type <type> --task \"task description\" [options]"
            echo ""
            echo "Agent Types:"
            echo "  research   - Research and information gathering"
            echo "  code       - Code writing and editing"
            echo "  test       - Testing and validation"
            echo "  devops     - Infrastructure and deployment"
            echo "  security   - Security analysis"
            echo "  docs       - Documentation writing"
            echo ""
            echo "Options:"
            echo "  --type, -t      Agent type (required)"
            echo "  --task          Task description (required)"
            echo "  --output, -o    Output directory (default: /tmp/subagent-output)"
            echo "  --model, -m     Model to use (haiku, sonnet, opus)"
            echo "  --max-turns     Maximum iterations (default: 20)"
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
if [ -z "$AGENT_TYPE" ]; then
    echo -e "${RED}Error: --type is required${NC}"
    exit 1
fi

if [ -z "$TASK" ]; then
    echo -e "${RED}Error: --task is required${NC}"
    exit 1
fi

# Check config exists
CONFIG_FILE="$CONFIGS_DIR/$AGENT_TYPE.json"
PROMPT_FILE="$PROMPTS_DIR/$AGENT_TYPE.md"

if [ ! -f "$CONFIG_FILE" ]; then
    echo -e "${RED}Error: Unknown agent type '$AGENT_TYPE'${NC}"
    echo "Available types: research, code, test, devops, security, docs"
    exit 1
fi

# Load config
if command -v jq &> /dev/null; then
    MODEL=$(jq -r '.model // "haiku"' "$CONFIG_FILE")
    MAX_TURNS=$(jq -r '.max_turns // 20' "$CONFIG_FILE")
fi

# Create output directory
mkdir -p "$OUTPUT_DIR"

# Build prompt
SYSTEM_PROMPT=""
if [ -f "$PROMPT_FILE" ]; then
    SYSTEM_PROMPT=$(cat "$PROMPT_FILE")
fi

FULL_PROMPT="$SYSTEM_PROMPT

## Task

$TASK

## Output

Save any output to: $OUTPUT_DIR/
"

echo -e "${BLUE}╔══════════════════════════════════════════════════════════════╗${NC}"
echo -e "${BLUE}║              INSA Subagent Spawner                           ║${NC}"
echo -e "${BLUE}╚══════════════════════════════════════════════════════════════╝${NC}"
echo ""
echo -e "${GREEN}Agent Type:${NC} $AGENT_TYPE"
echo -e "${GREEN}Model:${NC} $MODEL"
echo -e "${GREEN}Max Turns:${NC} $MAX_TURNS"
echo -e "${GREEN}Output:${NC} $OUTPUT_DIR"
echo -e "${GREEN}Task:${NC} $TASK"
echo ""

# Note: This would integrate with Claude Code's Task tool
# For now, output the prompt for manual use
echo -e "${YELLOW}To spawn this agent, use Claude Code Task tool with:${NC}"
echo ""
echo "Task("
echo "    subagent_type=\"$AGENT_TYPE\","
echo "    prompt=\"$TASK\","
echo "    model=\"$MODEL\","
echo "    max_turns=$MAX_TURNS"
echo ")"
echo ""

# Save task for reference
TASK_FILE="$OUTPUT_DIR/task-$(date +%Y%m%d-%H%M%S).md"
echo "# Subagent Task: $AGENT_TYPE" > "$TASK_FILE"
echo "" >> "$TASK_FILE"
echo "**Created:** $(date)" >> "$TASK_FILE"
echo "**Model:** $MODEL" >> "$TASK_FILE"
echo "**Max Turns:** $MAX_TURNS" >> "$TASK_FILE"
echo "" >> "$TASK_FILE"
echo "## Task" >> "$TASK_FILE"
echo "$TASK" >> "$TASK_FILE"
echo "" >> "$TASK_FILE"
echo "## System Prompt" >> "$TASK_FILE"
echo "$SYSTEM_PROMPT" >> "$TASK_FILE"

echo -e "${GREEN}Task saved to: $TASK_FILE${NC}"
