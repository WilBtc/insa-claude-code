# INSA Claude Code Subagents

Specialized subagent configurations for parallel and autonomous task execution.

## Overview

Subagents are specialized Claude Code instances that can be spawned to handle specific types of tasks. They operate with focused prompts and tool access.

```
┌─────────────────────────────────────────────────────────────────────┐
│                      MAIN AGENT (Orchestrator)                       │
├─────────────────────────────────────────────────────────────────────┤
│                                                                      │
│    ┌──────────┐  ┌──────────┐  ┌──────────┐  ┌──────────┐          │
│    │ Research │  │  Code    │  │  Test    │  │  DevOps  │          │
│    │ Agent    │  │  Agent   │  │  Agent   │  │  Agent   │          │
│    └────┬─────┘  └────┬─────┘  └────┬─────┘  └────┬─────┘          │
│         │             │             │             │                 │
│    ┌────┴─────┐  ┌────┴─────┐  ┌────┴─────┐  ┌────┴─────┐          │
│    │ Web/Docs │  │ Read/    │  │ Bash/    │  │ Docker/  │          │
│    │ Search   │  │ Write    │  │ Test     │  │ K8s/Git  │          │
│    └──────────┘  └──────────┘  └──────────┘  └──────────┘          │
│                                                                      │
└─────────────────────────────────────────────────────────────────────┘
```

## Available Subagent Types

| Type | Purpose | Tools |
|------|---------|-------|
| `research` | Research and information gathering | WebSearch, WebFetch, Read |
| `code` | Code writing and editing | Read, Write, Edit |
| `test` | Testing and validation | Bash, Read |
| `devops` | Infrastructure and deployment | Bash, Docker tools |
| `security` | Security analysis and hardening | Security MCP, Bash |
| `docs` | Documentation writing | Read, Write |
| `data` | Data analysis and processing | Read, Bash, Python |
| `review` | Code review and QA | Read, Grep, Glob |

## Configuration Files

Each subagent type has a configuration file:

```
subagents/
├── configs/
│   ├── research.json
│   ├── code.json
│   ├── test.json
│   ├── devops.json
│   ├── security.json
│   ├── docs.json
│   ├── data.json
│   └── review.json
├── prompts/
│   ├── research.md
│   ├── code.md
│   └── ...
└── scripts/
    ├── spawn-subagent.sh
    ├── list-subagents.sh
    └── kill-subagent.sh
```

## Usage

### Spawn a Subagent

```bash
# Via script
./scripts/spawn-subagent.sh --type research --task "Find best practices for IEC 62443"

# Via Claude Code Task tool
Task(
    subagent_type="research",
    prompt="Research IEC 62443 implementation best practices"
)
```

### List Running Subagents

```bash
./scripts/list-subagents.sh
```

### Parallel Subagents

```bash
# Spawn multiple subagents in parallel
./scripts/spawn-parallel.sh \
    --research "Research competitor features" \
    --code "Implement feature X" \
    --test "Write tests for feature X"
```

## Subagent Configuration Format

```json
{
    "name": "research",
    "description": "Research and information gathering agent",
    "model": "haiku",
    "max_turns": 20,
    "tools": ["WebSearch", "WebFetch", "Read", "Glob", "Grep"],
    "system_prompt_file": "prompts/research.md",
    "constraints": {
        "no_write": true,
        "no_bash": true,
        "timeout_minutes": 10
    }
}
```

## Best Practices

1. **Use Appropriate Model**: Use `haiku` for simple tasks, `sonnet` for complex ones
2. **Limit Scope**: Give each subagent a focused task
3. **Set Timeouts**: Prevent runaway agents with max_turns
4. **Tool Restrictions**: Only enable tools needed for the task
5. **Parallel When Possible**: Spawn independent tasks in parallel

## Integration with Ralph Loop

Subagents can be spawned automatically by Ralph Loop:

```yaml
# In ralph-loop.local.md
subagents:
  enabled: true
  parallel_limit: 3
  types:
    - research
    - code
    - test
```

## Examples

### Research Agent for Compliance

```bash
./scripts/spawn-subagent.sh \
    --type research \
    --task "Research NERC CIP compliance requirements for SCADA systems" \
    --output /tmp/nerc-cip-research.md
```

### Code Agent for Feature

```bash
./scripts/spawn-subagent.sh \
    --type code \
    --task "Implement PDF watermarking function in /home/wil/insa-crm/mcp-servers/pdf-tools" \
    --context "Use PyMuPDF library"
```

### Parallel DevOps Tasks

```bash
./scripts/spawn-parallel.sh \
    --devops "Update Docker containers on insa-server-2" \
    --devops "Deploy new config to insa-dev-server" \
    --test "Run integration tests"
```
