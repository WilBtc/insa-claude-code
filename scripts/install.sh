#!/bin/bash
# INSA Claude Code Configuration Installer
# Installs skills, hooks, commands, and MCP server configs

set -e

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
REPO_DIR="$(dirname "$SCRIPT_DIR")"
CLAUDE_DIR="$HOME/.claude"
BACKUP_DIR="$CLAUDE_DIR/backup-$(date +%Y%m%d-%H%M%S)"

# Colors
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

log_info() { echo -e "${BLUE}[INFO]${NC} $1"; }
log_success() { echo -e "${GREEN}[OK]${NC} $1"; }
log_warn() { echo -e "${YELLOW}[WARN]${NC} $1"; }
log_error() { echo -e "${RED}[ERROR]${NC} $1"; }

# Parse arguments
INSTALL_SKILLS=false
INSTALL_HOOKS=false
INSTALL_COMMANDS=false
INSTALL_MCP=false
INSTALL_ALL=false
UPDATE_MODE=false

while [[ $# -gt 0 ]]; do
    case $1 in
        --skills) INSTALL_SKILLS=true; shift ;;
        --hooks) INSTALL_HOOKS=true; shift ;;
        --commands) INSTALL_COMMANDS=true; shift ;;
        --mcp) INSTALL_MCP=true; shift ;;
        --full) INSTALL_ALL=true; shift ;;
        --update) UPDATE_MODE=true; INSTALL_ALL=true; shift ;;
        -h|--help)
            echo "INSA Claude Code Installer"
            echo ""
            echo "Usage: $0 [OPTIONS]"
            echo ""
            echo "Options:"
            echo "  --full      Install everything (default if no options)"
            echo "  --skills    Install skills only"
            echo "  --hooks     Install hooks only"
            echo "  --commands  Install commands only"
            echo "  --mcp       Install MCP config only"
            echo "  --update    Update existing installation"
            echo "  -h, --help  Show this help"
            exit 0
            ;;
        *) log_error "Unknown option: $1"; exit 1 ;;
    esac
done

# Default to full install if no options specified
if ! $INSTALL_SKILLS && ! $INSTALL_HOOKS && ! $INSTALL_COMMANDS && ! $INSTALL_MCP && ! $INSTALL_ALL; then
    INSTALL_ALL=true
fi

if $INSTALL_ALL; then
    INSTALL_SKILLS=true
    INSTALL_HOOKS=true
    INSTALL_COMMANDS=true
    INSTALL_MCP=true
fi

echo ""
echo "╔══════════════════════════════════════════════════════════════╗"
echo "║         INSA Claude Code Configuration Installer             ║"
echo "╚══════════════════════════════════════════════════════════════╝"
echo ""

# Check prerequisites
log_info "Checking prerequisites..."

if ! command -v claude &> /dev/null; then
    log_warn "Claude Code CLI not found. Install from: https://claude.ai/code"
fi

# Create claude directory if needed
if [ ! -d "$CLAUDE_DIR" ]; then
    log_info "Creating $CLAUDE_DIR..."
    mkdir -p "$CLAUDE_DIR"
fi

# Backup existing config (unless update mode)
if ! $UPDATE_MODE && [ -d "$CLAUDE_DIR/skills" ] || [ -d "$CLAUDE_DIR/hooks" ] || [ -f "$CLAUDE_DIR/mcp.json" ]; then
    log_info "Backing up existing configuration to $BACKUP_DIR..."
    mkdir -p "$BACKUP_DIR"
    [ -d "$CLAUDE_DIR/skills" ] && cp -r "$CLAUDE_DIR/skills" "$BACKUP_DIR/"
    [ -d "$CLAUDE_DIR/hooks" ] && cp -r "$CLAUDE_DIR/hooks" "$BACKUP_DIR/"
    [ -d "$CLAUDE_DIR/commands" ] && cp -r "$CLAUDE_DIR/commands" "$BACKUP_DIR/"
    [ -f "$CLAUDE_DIR/mcp.json" ] && cp "$CLAUDE_DIR/mcp.json" "$BACKUP_DIR/"
    [ -f "$CLAUDE_DIR/CLAUDE.md" ] && cp "$CLAUDE_DIR/CLAUDE.md" "$BACKUP_DIR/"
    log_success "Backup created"
fi

# Install Skills
if $INSTALL_SKILLS; then
    log_info "Installing skills..."
    mkdir -p "$CLAUDE_DIR/skills"

    # Copy all skills
    cp -r "$REPO_DIR/skills/"* "$CLAUDE_DIR/skills/" 2>/dev/null || true

    skill_count=$(find "$CLAUDE_DIR/skills" -maxdepth 1 -type f -o -type d | wc -l)
    log_success "Installed $skill_count skills"
fi

# Install Hooks
if $INSTALL_HOOKS; then
    log_info "Installing hooks..."
    mkdir -p "$CLAUDE_DIR/hooks"

    # Copy all hooks
    cp -r "$REPO_DIR/hooks/"* "$CLAUDE_DIR/hooks/" 2>/dev/null || true

    # Make hooks executable
    chmod +x "$CLAUDE_DIR/hooks/"*.sh 2>/dev/null || true

    hook_count=$(ls -1 "$CLAUDE_DIR/hooks/" 2>/dev/null | wc -l)
    log_success "Installed $hook_count hooks"
fi

# Install Commands
if $INSTALL_COMMANDS; then
    log_info "Installing commands..."
    mkdir -p "$CLAUDE_DIR/commands"

    # Copy all commands
    cp -r "$REPO_DIR/commands/"* "$CLAUDE_DIR/commands/" 2>/dev/null || true

    cmd_count=$(ls -1 "$CLAUDE_DIR/commands/"*.md 2>/dev/null | wc -l)
    log_success "Installed $cmd_count commands"
fi

# Install MCP Config
if $INSTALL_MCP; then
    log_info "Installing MCP server configuration..."

    if [ -f "$REPO_DIR/templates/mcp.json.template" ]; then
        # Check if .env exists for variable substitution
        if [ -f "$CLAUDE_DIR/.env" ]; then
            log_info "Found .env file, substituting variables..."
            source "$CLAUDE_DIR/.env"
            envsubst < "$REPO_DIR/templates/mcp.json.template" > "$CLAUDE_DIR/mcp.json"
        else
            log_warn "No .env file found. Copying template as-is."
            log_warn "Create ~/.claude/.env with required variables (INSA_PASSWORD, GRAFANA_TOKEN, etc.)"
            cp "$REPO_DIR/templates/mcp.json.template" "$CLAUDE_DIR/mcp.json"
        fi
        log_success "MCP configuration installed"
    else
        log_warn "mcp.json.template not found"
    fi
fi

# Copy CLAUDE.md template if not exists
if [ ! -f "$CLAUDE_DIR/CLAUDE.md" ] && [ -f "$REPO_DIR/templates/CLAUDE.md.template" ]; then
    log_info "Installing CLAUDE.md template..."
    cp "$REPO_DIR/templates/CLAUDE.md.template" "$CLAUDE_DIR/CLAUDE.md"
    log_success "CLAUDE.md installed"
fi

# Install subagents
if [ -d "$REPO_DIR/subagents" ]; then
    log_info "Installing subagent configurations..."
    mkdir -p "$CLAUDE_DIR/subagents"
    cp -r "$REPO_DIR/subagents/"* "$CLAUDE_DIR/subagents/" 2>/dev/null || true
    chmod +x "$CLAUDE_DIR/subagents/scripts/"*.sh 2>/dev/null || true
    log_success "Subagents installed"
fi

# Install Ralph Loop
if [ -d "$REPO_DIR/ralph-loop" ]; then
    log_info "Installing Ralph Loop..."
    mkdir -p "$CLAUDE_DIR/ralph-loop"
    cp -r "$REPO_DIR/ralph-loop/"* "$CLAUDE_DIR/ralph-loop/" 2>/dev/null || true
    chmod +x "$CLAUDE_DIR/ralph-loop/scripts/"*.sh 2>/dev/null || true

    # Copy template if no local config exists
    if [ ! -f "$CLAUDE_DIR/ralph-loop.local.md" ] && [ -f "$REPO_DIR/ralph-loop/ralph-loop.template.md" ]; then
        cp "$REPO_DIR/ralph-loop/ralph-loop.template.md" "$CLAUDE_DIR/ralph-loop.local.md"
    fi
    log_success "Ralph Loop installed"
fi

# Summary
echo ""
echo "╔══════════════════════════════════════════════════════════════╗"
echo "║                    Installation Complete                      ║"
echo "╚══════════════════════════════════════════════════════════════╝"
echo ""
log_success "INSA Claude Code configuration installed!"
echo ""
echo "Installed to: $CLAUDE_DIR"
echo ""
echo "Next steps:"
echo "  1. Create ~/.claude/.env with your credentials"
echo "  2. Restart Claude Code to load new configuration"
echo "  3. Test with: /docker-health or /vpn-status"
echo ""

if [ -d "$BACKUP_DIR" ]; then
    echo "Backup location: $BACKUP_DIR"
    echo ""
fi
