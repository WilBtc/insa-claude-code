#!/bin/bash
# Code Review Hook for OpenCode
# Enforces memory safety, syntax, and security checks

FILE="$1"
ACTION="${2:-check}"  # check or fix

# Colors
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m'

log() { echo -e "${GREEN}[review]${NC} $1"; }
warn() { echo -e "${YELLOW}[warn]${NC} $1"; }
err() { echo -e "${RED}[error]${NC} $1"; }

# Get file extension
EXT="${FILE##*.}"
BASENAME=$(basename "$FILE")
ERRORS=0

# Memory safety patterns to flag
check_memory_safety() {
    local file="$1"
    local issues=""

    case "$EXT" in
        rs)
            # Rust unsafe blocks
            if grep -n "unsafe\s*{" "$file" 2>/dev/null; then
                warn "Rust: unsafe block detected - ensure justified"
            fi
            # Raw pointers
            if grep -nE "\*mut\s|\*const\s" "$file" 2>/dev/null; then
                warn "Rust: raw pointers detected - prefer references"
            fi
            ;;
        c|cpp|cc|h|hpp)
            err "C/C++ detected - consider Rust for memory safety"
            # Buffer operations
            grep -nE "(strcpy|strcat|sprintf|gets|scanf)\s*\(" "$file" 2>/dev/null && \
                err "Unsafe buffer functions - use bounded versions"
            # malloc without free tracking
            grep -nE "malloc|calloc|realloc" "$file" 2>/dev/null && \
                warn "Manual memory allocation - verify cleanup"
            ERRORS=$((ERRORS + 1))
            ;;
        py)
            # ctypes/cffi
            if grep -nE "^import (ctypes|cffi)|from (ctypes|cffi)" "$file" 2>/dev/null; then
                warn "Python: ctypes/cffi detected - memory safety risk"
            fi
            # eval/exec
            if grep -nE "\b(eval|exec)\s*\(" "$file" 2>/dev/null; then
                err "Python: eval/exec detected - code injection risk"
                ERRORS=$((ERRORS + 1))
            fi
            ;;
        go)
            # unsafe package
            if grep -n '"unsafe"' "$file" 2>/dev/null; then
                warn "Go: unsafe package - ensure justified"
            fi
            ;;
        js|ts|tsx|jsx)
            # eval
            if grep -nE "\beval\s*\(" "$file" 2>/dev/null; then
                err "JS: eval() detected - code injection risk"
                ERRORS=$((ERRORS + 1))
            fi
            # innerHTML
            if grep -n "innerHTML" "$file" 2>/dev/null; then
                warn "JS: innerHTML detected - XSS risk"
            fi
            ;;
    esac
}

# Run language-specific linters
run_linters() {
    local file="$1"

    case "$EXT" in
        rs)
            log "Running cargo clippy..."
            if command -v cargo &>/dev/null; then
                cd "$(dirname "$file")" 2>/dev/null
                # Find Cargo.toml
                while [[ "$PWD" != "/" ]] && [[ ! -f "Cargo.toml" ]]; do
                    cd ..
                done
                if [[ -f "Cargo.toml" ]]; then
                    cargo clippy --message-format=short 2>&1 | head -20
                fi
            fi
            ;;
        py)
            log "Running ruff + bandit..."
            if command -v ruff &>/dev/null; then
                if [[ "$ACTION" == "fix" ]]; then
                    ruff check --fix "$file" 2>&1
                else
                    ruff check "$file" 2>&1 | head -15
                fi
            fi
            if command -v bandit &>/dev/null; then
                bandit -q "$file" 2>&1 | head -10
            fi
            ;;
        js|ts|tsx|jsx)
            log "Running eslint..."
            if command -v eslint &>/dev/null; then
                if [[ "$ACTION" == "fix" ]]; then
                    eslint --fix "$file" 2>&1
                else
                    eslint "$file" 2>&1 | head -15
                fi
            fi
            ;;
        go)
            log "Running go vet + staticcheck..."
            if command -v go &>/dev/null; then
                go vet "$file" 2>&1
            fi
            if command -v staticcheck &>/dev/null; then
                staticcheck "$file" 2>&1 | head -10
            fi
            ;;
        sh|bash)
            log "Running shellcheck..."
            if command -v shellcheck &>/dev/null; then
                shellcheck "$file" 2>&1 | head -15
            fi
            ;;
    esac
}

# Security-specific checks
security_scan() {
    local file="$1"

    # Check for hardcoded secrets
    if grep -nEi "(password|secret|api_key|token)\s*=\s*['\"][^'\"]+['\"]" "$file" 2>/dev/null; then
        err "Potential hardcoded secret detected!"
        ERRORS=$((ERRORS + 1))
    fi

    # SQL injection patterns
    if grep -nE "execute\(.*%s|execute\(.*\+.*\)|f\".*SELECT.*{" "$file" 2>/dev/null; then
        err "Potential SQL injection - use parameterized queries"
        ERRORS=$((ERRORS + 1))
    fi

    # Command injection
    if grep -nE "os\.system\(|subprocess\.(call|run|Popen)\([^,]+\+" "$file" 2>/dev/null; then
        warn "Potential command injection - validate input"
    fi
}

# Main
if [[ ! -f "$FILE" ]]; then
    err "File not found: $FILE"
    exit 1
fi

log "Reviewing: $FILE"
echo "─────────────────────────────────────"

# Run all checks
check_memory_safety "$FILE"
security_scan "$FILE"
run_linters "$FILE"

echo "─────────────────────────────────────"
if [[ $ERRORS -gt 0 ]]; then
    err "Found $ERRORS critical issues"
    exit 1
else
    log "Review complete"
    exit 0
fi
