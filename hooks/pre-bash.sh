#!/bin/bash
# Pre-bash hook - runs before any bash command
# Similar to Claude Code's tool confirmation

COMMAND="$1"
WORKDIR="${OPENCODE_WORKDIR:-$(pwd)}"

# Log all commands
LOG_FILE="$HOME/.opencode/logs/bash-commands.log"
mkdir -p "$(dirname "$LOG_FILE")"
echo "[$(date '+%Y-%m-%d %H:%M:%S')] $COMMAND" >> "$LOG_FILE"

# Check for dangerous patterns (optional safety)
DANGEROUS_PATTERNS=(
    "rm -rf /"
    "rm -rf ~"
    "rm -rf \$HOME"
    "> /dev/sda"
    "mkfs"
    "dd if=/dev/zero"
    ":(){:|:&};:"
)

for pattern in "${DANGEROUS_PATTERNS[@]}"; do
    if [[ "$COMMAND" == *"$pattern"* ]]; then
        echo "BLOCKED: Dangerous command detected"
        exit 1
    fi
done

# Allow all other commands
exit 0
