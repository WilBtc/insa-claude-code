#!/bin/bash
# Initialize Obsidian vault structure for Claude Code integration

VAULT="/home/wil/obsidian-workspace/vault"

echo "🗂️  Initializing Obsidian vault structure..."

# Create directory structure
mkdir -p "$VAULT"/{Tasks,Research/{Sessions,Topics},Projects,Daily}

# Initialize Tasks
cat > "$VAULT/Tasks/Active.md" << 'EOF'
# Active Tasks

> Tasks currently being worked on

EOF

cat > "$VAULT/Tasks/Backlog.md" << 'EOF'
# Task Backlog

> Future tasks and ideas

EOF

cat > "$VAULT/Tasks/Completed.md" << 'EOF'
# Completed Tasks

> Archived completed tasks

EOF

# Create task template
mkdir -p "$VAULT/Tasks/Templates"
cat > "$VAULT/Tasks/Templates/project-template.md" << 'EOF'
# Project Roadmap

## Overview
Brief project description

## Milestones
- [ ] Phase 1: Planning
- [ ] Phase 2: Implementation
- [ ] Phase 3: Testing
- [ ] Phase 4: Deployment

## Resources
- Documentation:
- Repository:

## Notes

EOF

# Initialize Research
cat > "$VAULT/Research/Index.md" << 'EOF'
# Research Index

> Chronological index of all research sessions

EOF

cat > "$VAULT/Research/Topics/README.md" << 'EOF'
# Research Topics

This folder contains deep-dive research organized by topic.

EOF

# Create Projects README
cat > "$VAULT/Projects/README.md" << 'EOF'
# Projects

Each project has its own folder with:
- `Roadmap.md` - Project milestones and timeline
- `Tasks.md` - Project-specific tasks
- `Notes.md` - Project documentation and notes

EOF

# Create today's daily note
TODAY=$(date +%Y-%m-%d)
cat > "$VAULT/Daily/$TODAY.md" << EOF
# $TODAY

## Log

- $(date +%H:%M): Obsidian vault initialized

EOF

# Create vault config
mkdir -p "$VAULT/.obsidian"
cat > "$VAULT/.obsidian/workspace.json" << 'EOF'
{
  "main": {
    "id": "main-workspace",
    "type": "split",
    "children": [
      {
        "type": "leaf",
        "state": {
          "type": "markdown",
          "state": {
            "file": "Tasks/Active.md",
            "mode": "source"
          }
        }
      }
    ]
  },
  "lastOpenFiles": [
    "Tasks/Active.md",
    "Research/Index.md",
    "Daily/" + "$(date +%Y-%m-%d).md"
  ]
}
EOF

cat > "$VAULT/.obsidian/app.json" << 'EOF'
{
  "strictLineBreaks": false,
  "showFrontmatter": true,
  "alwaysUpdateLinks": true,
  "useMarkdownLinks": true,
  "newLinkFormat": "relative",
  "attachmentFolderPath": "./attachments"
}
EOF

echo "✓ Vault structure created at $VAULT"
echo "✓ Task system initialized"
echo "✓ Research system initialized"
echo "✓ Daily log started"
echo ""
echo "Quick test:"
python3 "$HOME/.claude/skills/obsidian-manager/obsidian_helper.py" summary

chmod +x "$HOME/.claude/skills/obsidian-manager/obsidian_helper.py"
