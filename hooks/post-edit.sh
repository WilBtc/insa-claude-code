#!/bin/bash
# Post-edit hook - runs after file edits
# Uses Rust plugins for code review and formatting

FILE="$1"
HOOK_DIR="$(dirname "$0")"

# Skip non-code files
case "${FILE##*.}" in
    md|txt|json|yaml|yml|toml|lock|log)
        exit 0
        ;;
esac

# Run Rust code review plugin (fast, memory-safe)
if command -v oc-code-review &>/dev/null; then
    oc-code-review "$FILE" 2>/dev/null || true
elif [[ -x "$HOOK_DIR/code-review.sh" ]]; then
    "$HOOK_DIR/code-review.sh" "$FILE" check
fi

# Auto-format based on file type
EXT="${FILE##*.}"
case "$EXT" in
    rs)
        command -v rustfmt &>/dev/null && rustfmt "$FILE" 2>/dev/null
        ;;
    py)
        command -v ruff &>/dev/null && ruff format "$FILE" 2>/dev/null
        ;;
    ts|tsx|js|jsx)
        command -v prettier &>/dev/null && prettier --write "$FILE" 2>/dev/null
        ;;
    go)
        command -v gofmt &>/dev/null && gofmt -w "$FILE" 2>/dev/null
        ;;
esac

exit 0
