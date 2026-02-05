# INSA Claude Code Configuration

Standardized Claude Code setup for INSA Automation Corp.

## Overview

This repository contains all Claude Code configurations, skills, hooks, plugins, and MCP server definitions used across INSA infrastructure.

```
insa-claude-code/
├── skills/          # Claude Code skills (auto-loaded)
├── hooks/           # Pre/post execution hooks
├── commands/        # Slash commands (/docker-health, /vpn-status, etc.)
├── plugins/         # Claude Code plugins
├── mcp-servers/     # MCP server source code
├── templates/       # Configuration templates
├── scripts/         # Installation and setup scripts
└── docs/            # Documentation
```

## Quick Install

```bash
# Clone the repo
git clone http://100.94.21.11:3005/wil/insa-claude-code.git
cd insa-claude-code

# Run installer
./scripts/install.sh
```

## Components

### Skills (25+)

| Category | Skills |
|----------|--------|
| **Docker** | mcp-docker, docker-admin, podman-admin |
| **Security** | mcp-security, mcp-industrial, security-engineer |
| **DevOps** | mcp-devops, kubernetes-admin, github-ci-fixer |
| **Network** | network-admin, mesh-vpn, insa-vpn, tailscale-admin |
| **CRM** | crm-sales, bitrix24-calendar |
| **Database** | database-admin |
| **Monitoring** | azure-vm-monitor, mcp-grafana, metrics-collector |
| **Documentation** | pdf-tools, obsidian-manager |

### Slash Commands (30+)

```
/docker-health    - Full Docker health check
/docker-heal      - Auto-heal unhealthy containers
/docker-stats     - Container resource usage
/docker-stacks    - List Docker Compose stacks
/vpn-status       - VPN connectivity check
/vpn-nodes        - List VPN nodes
/net-scan         - Network scanning
/email            - Send emails via INSA SMTP
/gh-status        - GitHub CLI status
/iac1-status      - IAC1 server connectivity
...and more
```

### Hooks

| Hook | Purpose |
|------|---------|
| `pre-bash.sh` | Validates commands before execution |
| `post-edit.sh` | Auto-formats code after edits |
| `auto-commit.sh` | Auto-commits changes |
| `code-review.sh` | Runs code review checks |
| `vpn-health-monitor.cjs` | Monitors VPN connectivity |

### MCP Servers (20+)

Configured in `templates/mcp.json.template`:

| Server | Tools | Description |
|--------|-------|-------------|
| `pdf-tools` | 10 | PDF generation, editing, OCR |
| `erpnext-crm` | 33 | ERPNext CRM automation |
| `inventree-crm` | 5 | Inventory management |
| `mautic-admin` | 27 | Marketing automation |
| `n8n-admin` | 23 | Workflow automation |
| `grafana-admin` | 43 | Grafana dashboards |
| `wazuh-admin` | 19 | Security monitoring |
| `github-agent` | 13 | GitHub integration |
| `bug-hunter` | 7 | Automated bug detection |
| ...and more | | |

## Installation

### Prerequisites

- Claude Code CLI installed
- Python 3.10+
- Node.js 18+
- Docker (optional, for MCP servers)

### Full Installation

```bash
./scripts/install.sh --full
```

This will:
1. Backup existing `~/.claude/` configuration
2. Install skills to `~/.claude/skills/`
3. Install hooks to `~/.claude/hooks/`
4. Install commands to `~/.claude/commands/`
5. Configure MCP servers in `~/.claude/mcp.json`
6. Set up environment variables

### Selective Installation

```bash
# Skills only
./scripts/install.sh --skills

# Hooks only
./scripts/install.sh --hooks

# Commands only
./scripts/install.sh --commands

# MCP config only
./scripts/install.sh --mcp
```

## Configuration

### Environment Variables

Create `~/.claude/.env` with:

```bash
# INSA Infrastructure
INSA_PASSWORD=your_password
GRAFANA_TOKEN=your_grafana_token
N8N_API_KEY=your_n8n_key

# Server IPs (Tailscale)
INSA_SERVER_2=100.94.21.11
INSA_DEV_SERVER=100.111.46.46
IAC1_SERVER=100.100.101.1
```

### Customizing CLAUDE.md

Copy and customize:
```bash
cp templates/CLAUDE.md.template ~/.claude/CLAUDE.md
# Edit with your specific instructions
```

## Development

### Adding a New Skill

1. Create skill file in `skills/`:
```bash
touch skills/my-skill.md
# or for JS skills:
touch skills/my-skill/index.cjs
```

2. Follow the skill template:
```markdown
# My Skill

Description of what this skill does.

## Usage
...
```

### Adding a New Command

1. Create command file in `commands/`:
```bash
touch commands/my-command.md
```

2. Format:
```markdown
---
name: my-command
description: What this command does
---

Instructions for Claude when this command is invoked...
```

### Adding a Hook

1. Create hook script in `hooks/`:
```bash
touch hooks/my-hook.sh
chmod +x hooks/my-hook.sh
```

2. Configure in Claude Code settings

## Updating

```bash
cd ~/insa-claude-code
git pull
./scripts/install.sh --update
```

## Servers

| Server | Tailscale IP | Purpose |
|--------|--------------|---------|
| insa-server-2 | 100.94.21.11 | Main CRM, Gitea |
| insa-dev-server | 100.111.46.46 | Development |
| iac1 | 100.100.101.1 | ERPNext, n8n, Mautic |

## Support

- **Gitea**: http://100.94.21.11:3005/wil/insa-claude-code
- **Contact**: w.aroca@insaing.com

---

**Version**: 1.0.0
**Updated**: February 5, 2026
**Author**: INSA Automation Corp
