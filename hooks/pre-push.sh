#!/bin/bash
# Pre-push hook - ENFORCES Gitea-only pushes
# Blocks pushes to GitHub, GitLab, and other public remotes

REMOTE="$1"
URL="$2"

RED='\033[0;31m'
GREEN='\033[0;32m'
NC='\033[0m'

# Allowed remote patterns (Gitea only)
ALLOWED_PATTERNS=(
    "100.64.0.3:3005"      # Gitea via Tailscale
    "10.200.0.3:3005"      # Gitea via SecureTunnel
    "localhost:3005"       # Local tunnel
    "gitea.local"          # Local DNS
)

# Blocked remotes
BLOCKED_PATTERNS=(
    "github.com"
    "gitlab.com"
    "bitbucket.org"
    "codeberg.org"
    "sr.ht"
    "azure.com"
)

# Check if URL matches blocked patterns
for pattern in "${BLOCKED_PATTERNS[@]}"; do
    if [[ "$URL" == *"$pattern"* ]]; then
        echo -e "${RED}╔══════════════════════════════════════════════════════════╗${NC}"
        echo -e "${RED}║  BLOCKED: Push to public remote not allowed!             ║${NC}"
        echo -e "${RED}║  Remote: $REMOTE${NC}"
        echo -e "${RED}║  URL: $URL${NC}"
        echo -e "${RED}║                                                          ║${NC}"
        echo -e "${RED}║  Use Gitea instead:                                      ║${NC}"
        echo -e "${RED}║  git remote add gitea http://100.64.0.3:3005/wil/REPO    ║${NC}"
        echo -e "${RED}║  git push gitea main                                     ║${NC}"
        echo -e "${RED}╚══════════════════════════════════════════════════════════╝${NC}"
        exit 1
    fi
done

# Check if URL matches allowed patterns
ALLOWED=false
for pattern in "${ALLOWED_PATTERNS[@]}"; do
    if [[ "$URL" == *"$pattern"* ]]; then
        ALLOWED=true
        break
    fi
done

# Allow local bare repos (origin to /path)
if [[ "$URL" == /* ]] || [[ "$URL" == file://* ]]; then
    ALLOWED=true
fi

if [[ "$ALLOWED" == "false" ]]; then
    echo -e "${RED}[WARN] Unknown remote: $URL${NC}"
    echo -e "${RED}Only Gitea (100.64.0.3:3005) is approved for security research.${NC}"
    # Allow but warn for unknown remotes (might be internal)
fi

echo -e "${GREEN}[git] Pushing to: $REMOTE ($URL)${NC}"
exit 0
