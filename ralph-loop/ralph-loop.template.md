---
active: false
iteration: 0
max_iterations: 100
completion_promise: "YOUR PROMISE HERE - Be specific and measurable"
started_at: null
completed_at: null
project: "/path/to/your/project"
status: "inactive"
score_target: 90
current_score: 0
checkpoints:
  - name: "Phase 1: Research & Planning"
    description: "Understand requirements and design approach"
    points: 10
    completed: false
  - name: "Phase 2: Implementation"
    description: "Build the core functionality"
    points: 30
    completed: false
  - name: "Phase 3: Testing"
    description: "Verify everything works"
    points: 20
    completed: false
  - name: "Phase 4: Documentation"
    description: "Document the solution"
    points: 10
    completed: false
  - name: "Phase 5: Integration"
    description: "Integrate with existing systems"
    points: 20
    completed: false
  - name: "Phase 6: Validation"
    description: "Final validation and sign-off"
    points: 10
    completed: false
subagents:
  enabled: false
  types: []
---

# Ralph Loop Project: [PROJECT NAME]

## 🎯 Promise

> **[YOUR PROMISE HERE]**
>
> This loop will continue until this promise is fulfilled or max_iterations is reached.

## 📋 Phases

- [ ] **Phase 1: Research & Planning** (10 pts)
  - [ ] Task 1.1
  - [ ] Task 1.2
  - [ ] Task 1.3

- [ ] **Phase 2: Implementation** (30 pts)
  - [ ] Task 2.1
  - [ ] Task 2.2
  - [ ] Task 2.3

- [ ] **Phase 3: Testing** (20 pts)
  - [ ] Task 3.1
  - [ ] Task 3.2

- [ ] **Phase 4: Documentation** (10 pts)
  - [ ] Task 4.1
  - [ ] Task 4.2

- [ ] **Phase 5: Integration** (20 pts)
  - [ ] Task 5.1
  - [ ] Task 5.2

- [ ] **Phase 6: Validation** (10 pts)
  - [ ] Final verification
  - [ ] Promise fulfillment check

## 📊 Progress

| Phase | Status | Points | Notes |
|-------|--------|--------|-------|
| Phase 1 | ⏳ Pending | 0/10 | |
| Phase 2 | ⏳ Pending | 0/30 | |
| Phase 3 | ⏳ Pending | 0/20 | |
| Phase 4 | ⏳ Pending | 0/10 | |
| Phase 5 | ⏳ Pending | 0/20 | |
| Phase 6 | ⏳ Pending | 0/10 | |
| **TOTAL** | | **0/100** | |

## 📝 Iteration Log

### Iteration 0 - [DATE]
- Status: Not started
- Actions: None
- Next: Begin Phase 1

---

## 🔧 Configuration Notes

### To Start This Loop:

1. Edit this file with your specific promise and tasks
2. Set `active: true` in the frontmatter
3. Run: `ralph-loop-start.sh --config this-file.md`

### Subagent Configuration (Optional):

To enable parallel subagents, update the frontmatter:

```yaml
subagents:
  enabled: true
  types:
    - research
    - implementation
    - testing
```

### Checkpoint Hook:

The loop will automatically checkpoint after each phase completion.
Manual checkpoint: `ralph-loop-checkpoint.sh --iteration N`
