# Ralph Loop - Autonomous Agent Improvement System

Ralph Loop is an autonomous iteration system that runs Claude Code agents in a continuous improvement loop until a defined goal is achieved.

## Concept

```
┌─────────────────────────────────────────────────────────────────┐
│                        RALPH LOOP                                │
│                                                                  │
│   ┌──────────┐    ┌──────────┐    ┌──────────┐    ┌──────────┐ │
│   │ Define   │───▶│ Execute  │───▶│ Evaluate │───▶│ Complete │ │
│   │ Promise  │    │ Iteration│    │ Progress │    │ or Loop  │ │
│   └──────────┘    └──────────┘    └──────────┘    └──────────┘ │
│        │                                               │        │
│        └───────────────────────────────────────────────┘        │
│                    (Loop until promise fulfilled)                │
└─────────────────────────────────────────────────────────────────┘
```

## Usage

### 1. Create a Ralph Loop Configuration

```bash
cp templates/ralph-loop.template.md ~/.claude/ralph-loop.local.md
# Edit with your promise and project
```

### 2. Start the Loop

```bash
./scripts/ralph-loop-start.sh --config ~/.claude/ralph-loop.local.md
```

### 3. Monitor Progress

```bash
./scripts/ralph-loop-status.sh
```

## Configuration File Format

```yaml
---
active: true
iteration: 0
max_iterations: 100
completion_promise: "Your goal statement here"
project: "/path/to/project"
status: "running"
checkpoints:
  - name: "Phase 1"
    description: "First milestone"
    points: 10
  - name: "Phase 2"
    description: "Second milestone"
    points: 20
---

# Project Title

## Promise
[What you want to achieve]

## Phases
- [ ] Phase 1: Description
- [ ] Phase 2: Description
...

## Progress Log
[Auto-updated by Ralph Loop]
```

## Examples

### Example 1: CRM Enhancement

```yaml
---
active: true
max_iterations: 600
completion_promise: "INSA CRM achieves 90+ score vs enterprise CRMs"
project: "/home/wil/insa-crm"
---
```

### Example 2: Security Hardening

```yaml
---
active: true
max_iterations: 200
completion_promise: "All systems pass IEC 62443 SL2 compliance"
project: "/home/wil/security-audit"
---
```

### Example 3: Documentation

```yaml
---
active: true
max_iterations: 50
completion_promise: "Complete API documentation with examples for all endpoints"
project: "/home/wil/api-docs"
---
```

## Ralph Loop States

| State | Description |
|-------|-------------|
| `inactive` | Loop not started |
| `running` | Currently executing iterations |
| `paused` | Temporarily stopped |
| `complete` | Promise fulfilled |
| `failed` | Max iterations reached without fulfillment |

## Integration with Subagents

Ralph Loop can spawn subagents for parallel work:

```yaml
subagents:
  - type: research
    task: "Research competitor features"
  - type: implementation
    task: "Implement feature X"
  - type: testing
    task: "Write tests for feature X"
```

## Best Practices

1. **Clear Promise**: Define a measurable, achievable goal
2. **Reasonable Iterations**: Start with 50-100, increase if needed
3. **Checkpoints**: Break work into verifiable milestones
4. **Project Scope**: Keep focused on one project per loop
5. **Monitoring**: Check progress regularly

## Files

- `ralph-loop.template.md` - Configuration template
- `scripts/ralph-loop-start.sh` - Start the loop
- `scripts/ralph-loop-status.sh` - Check status
- `scripts/ralph-loop-stop.sh` - Stop the loop
- `hooks/ralph-loop-checkpoint.sh` - Checkpoint hook
