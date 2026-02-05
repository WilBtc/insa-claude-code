#!/bin/bash
# Auto-commit and push hook for Claude Code
# Verifies build/tests before committing

WORKDIR="${CLAUDE_WORKING_DIR:-$(pwd)}"
cd "$WORKDIR" 2>/dev/null || exit 0

# Check if we're in a git repository
if ! git rev-parse --git-dir > /dev/null 2>&1; then
    exit 0
fi

# Check if there are any changes
if git diff --quiet && git diff --cached --quiet && [ -z "$(git ls-files --others --exclude-standard)" ]; then
    exit 0
fi

# Get the git root directory
GIT_ROOT=$(git rev-parse --show-toplevel)
cd "$GIT_ROOT"

# Log file for debugging
LOG_FILE="$HOME/.claude/logs/auto-commit.log"
mkdir -p "$(dirname "$LOG_FILE")"

log() {
    echo "[$(date '+%Y-%m-%d %H:%M:%S')] $1" | tee -a "$LOG_FILE"
}

log "=== Auto-commit hook triggered in $GIT_ROOT ==="

# Detect project type and run appropriate verification
verify_project() {
    # Rust project
    if [ -f "Cargo.toml" ]; then
        log "Detected Rust project, running cargo check..."
        if cargo check 2>&1 | tee -a "$LOG_FILE"; [ "${PIPESTATUS[0]}" -eq 0 ]; then
            log "✅ Rust check PASSED"
        else
            log "❌ Rust check FAILED - blocking commit"
            return 1
        fi
    fi

    # Node.js project
    if [ -f "package.json" ]; then
        log "Detected Node.js project..."
        # Check for lint script
        if grep -q '"lint"' package.json 2>/dev/null; then
            log "Running npm run lint..."
            if npm run lint 2>&1 | tee -a "$LOG_FILE"; [ "${PIPESTATUS[0]}" -eq 0 ]; then
                log "✅ Lint PASSED"
            else
                log "❌ Lint FAILED - blocking commit"
                return 1
            fi
        fi
    fi

    # Python project
    if [ -f "pyproject.toml" ] || [ -f "setup.py" ] || [ -f "requirements.txt" ]; then
        log "Detected Python project..."
        # Check for Python syntax errors
        CHANGED_PY=$(git diff --name-only -- '*.py' 2>/dev/null)
        if [ -n "$CHANGED_PY" ]; then
            log "Checking Python syntax..."
            for pyfile in $CHANGED_PY; do
                if [ -f "$pyfile" ]; then
                    if ! python3 -m py_compile "$pyfile" 2>&1 | tee -a "$LOG_FILE"; then
                        log "❌ Python syntax error in $pyfile - blocking commit"
                        return 1
                    fi
                fi
            done
            log "✅ Python syntax check PASSED"
        fi
    fi

    # Go project
    if [ -f "go.mod" ]; then
        log "Detected Go project, running go build..."
        if go build ./... 2>&1 | tee -a "$LOG_FILE"; [ "${PIPESTATUS[0]}" -eq 0 ]; then
            log "✅ Go build PASSED"
        else
            log "❌ Go build FAILED - blocking commit"
            return 1
        fi
    fi

    # Shell scripts - check syntax
    CHANGED_SH=$(git diff --name-only -- '*.sh' 2>/dev/null)
    if [ -n "$CHANGED_SH" ]; then
        log "Checking shell script syntax..."
        for shfile in $CHANGED_SH; do
            if [ -f "$shfile" ]; then
                if ! bash -n "$shfile" 2>&1 | tee -a "$LOG_FILE"; then
                    log "❌ Shell syntax error in $shfile - blocking commit"
                    return 1
                fi
            fi
        done
        log "✅ Shell syntax check PASSED"
    fi

    return 0
}

# Run verification
log "Running project verification..."
if ! verify_project; then
    log "🚫 VERIFICATION FAILED - Commit blocked"
    echo ""
    echo "=========================================="
    echo "  AUTO-COMMIT BLOCKED: Code has errors"
    echo "  Fix the errors and try again"
    echo "  Log: $LOG_FILE"
    echo "=========================================="
    exit 1
fi

log "✅ Verification PASSED - Proceeding with commit"

# Get changed files for commit message
CHANGED_FILES=$(git diff --name-only 2>/dev/null | head -5)
STAGED_FILES=$(git diff --cached --name-only 2>/dev/null | head -5)
UNTRACKED=$(git ls-files --others --exclude-standard 2>/dev/null | head -5)
ALL_FILES=$(echo -e "$CHANGED_FILES\n$STAGED_FILES\n$UNTRACKED" | sort -u | grep -v '^$' | head -5)

if [ -z "$ALL_FILES" ]; then
    log "No files to commit"
    exit 0
fi

# Generate commit message
FILE_COUNT=$(echo "$ALL_FILES" | wc -l)
FIRST_FILE=$(echo "$ALL_FILES" | head -1)

if [ "$FILE_COUNT" -eq 1 ]; then
    MSG="Auto-commit: Update $FIRST_FILE"
else
    MSG="Auto-commit: Update $FILE_COUNT files ($FIRST_FILE, ...)"
fi

# Stage all changes
git add -A

# Commit
if git commit -m "$MSG

Co-Authored-By: Claude Opus 4.5 <noreply@anthropic.com>" 2>&1 | tee -a "$LOG_FILE"; then
    log "✅ Commit successful"

    # Push to remote
    log "Pushing to remote..."
    if git push 2>&1 | tee -a "$LOG_FILE"; then
        log "✅ Push successful"
    else
        log "⚠️ Push failed (will retry later)"
    fi

    log "🎉 Auto-commit complete"
else
    log "❌ Commit failed"
    exit 1
fi

exit 0
