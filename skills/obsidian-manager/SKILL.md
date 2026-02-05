# Obsidian Task & Knowledge Manager

## Description
Autonomous task, research, and knowledge management system for Claude Code using Obsidian vault. Power-efficient with smart caching and progressive disclosure.

## Vault Location
`/home/wil/obsidian-workspace/vault`

## Core Files Structure
```
vault/
├── Tasks/
│   ├── Active.md           # Current working tasks
│   ├── Backlog.md          # Future tasks
│   ├── Completed.md        # Archived tasks
│   └── Templates/
├── Research/
│   ├── Index.md            # Research index
│   ├── Sessions/           # Daily research logs
│   └── Topics/             # Deep dive topics
├── Projects/
│   ├── [ProjectName]/
│   │   ├── Roadmap.md
│   │   ├── Tasks.md
│   │   └── Notes.md
└── Daily/
    └── YYYY-MM-DD.md       # Daily logs
```

## Power Efficiency Rules

### 1. Progressive Disclosure (REQUIRED)
- **Always** read files with limits first
- Start with summaries (3-5 items)
- Only expand if user requests more
- Use `head -n 20` for initial reads

### 2. Caching Strategy
- Cache task lists in memory for 5 minutes
- Only re-read files if modifications detected
- Use `stat` to check file modification time

### 3. Smart Updates
- Batch updates: collect changes, write once
- Use append operations (`>>`) when possible
- Avoid full file rewrites

## Autonomous Workflows

### Task Sync Workflow
When user says "sync tasks" or at session start:

1. **Read Current State** (cached if < 5 min old)
   ```bash
   head -n 30 vault/Tasks/Active.md
   ```

2. **Compare with Claude Code TodoList**
   - Extract unchecked items from Obsidian
   - Match with current TodoWrite state
   - Report discrepancies

3. **Bidirectional Sync**
   - New items in Obsidian → Add to TodoWrite
   - Completed in TodoWrite → Mark `[x]` in Obsidian
   - Log sync in Daily note

### Research Capture Workflow
When user says "save research" or "document this":

1. **Extract Context** (smart)
   - Last 10 messages in conversation
   - Key code snippets referenced
   - Decision points

2. **Create Research Note**
   - Template: `Research/Sessions/YYYY-MM-DD-HH-MM.md`
   - Auto-tag with keywords
   - Link to related projects

3. **Update Index**
   - Append to `Research/Index.md`
   - One-line summary only

### Project Management Workflow
When working on a project:

1. **Initialize Project** (if new)
   ```bash
   mkdir -p "vault/Projects/$PROJECT_NAME"
   cp vault/Tasks/Templates/project-template.md "vault/Projects/$PROJECT_NAME/Roadmap.md"
   ```

2. **Task Breakdown**
   - Read Roadmap.md
   - Extract next uncompleted milestone
   - Break into 3-5 subtasks
   - Add to both Obsidian and TodoWrite

3. **Progress Updates**
   - On task completion: update both systems
   - Log in Daily note with timestamp
   - Update project Roadmap

## Helper Scripts

### obsidian_helper.py
Power-efficient Python script for safe file operations.

```python
#!/usr/bin/env python3
import os
import datetime
import json
from pathlib import Path

VAULT_PATH = Path("/home/wil/obsidian-workspace/vault")
CACHE_FILE = Path("/tmp/obsidian_cache.json")
CACHE_TTL = 300  # 5 minutes

class ObsidianManager:
    def __init__(self):
        self.vault = VAULT_PATH
        self.cache = self.load_cache()

    def load_cache(self):
        if CACHE_FILE.exists():
            age = datetime.datetime.now().timestamp() - CACHE_FILE.stat().st_mtime
            if age < CACHE_TTL:
                with open(CACHE_FILE) as f:
                    return json.load(f)
        return {}

    def save_cache(self):
        with open(CACHE_FILE, 'w') as f:
            json.dump(self.cache, f)

    def get_active_tasks(self, use_cache=True):
        """Get active tasks with caching"""
        cache_key = "active_tasks"
        if use_cache and cache_key in self.cache:
            return self.cache[cache_key]

        tasks_file = self.vault / "Tasks" / "Active.md"
        if not tasks_file.exists():
            return []

        tasks = []
        with open(tasks_file) as f:
            for line in f:
                if line.strip().startswith("- [ ]"):
                    tasks.append(line.strip()[6:])  # Remove checkbox

        self.cache[cache_key] = tasks[:10]  # Cache only first 10
        self.save_cache()
        return tasks[:10]

    def add_task(self, content, section="Active"):
        """Add task to specified section"""
        task_file = self.vault / "Tasks" / f"{section}.md"
        task_file.parent.mkdir(parents=True, exist_ok=True)

        timestamp = datetime.datetime.now().strftime("%Y-%m-%d %H:%M")
        entry = f"- [ ] {content} (Added: {timestamp})\n"

        with open(task_file, 'a') as f:
            f.write(entry)

        # Invalidate cache
        self.cache.pop("active_tasks", None)
        self.save_cache()

        return True

    def complete_task(self, task_pattern):
        """Mark task as complete and move to Completed.md"""
        active_file = self.vault / "Tasks" / "Active.md"
        completed_file = self.vault / "Tasks" / "Completed.md"

        if not active_file.exists():
            return False

        # Read all tasks
        with open(active_file) as f:
            lines = f.readlines()

        # Find and mark task
        found = False
        new_lines = []
        completed_task = None

        for line in lines:
            if task_pattern.lower() in line.lower() and "- [ ]" in line:
                # Mark as complete
                completed_task = line.replace("- [ ]", "- [x]")
                found = True
            else:
                new_lines.append(line)

        if found:
            # Write back active tasks
            with open(active_file, 'w') as f:
                f.writelines(new_lines)

            # Append to completed
            timestamp = datetime.datetime.now().strftime("%Y-%m-%d %H:%M")
            with open(completed_file, 'a') as f:
                f.write(f"{completed_task.rstrip()} (Completed: {timestamp})\n")

            # Invalidate cache
            self.cache.pop("active_tasks", None)
            self.save_cache()

        return found

    def log_daily(self, content):
        """Append to daily note"""
        today = datetime.date.today()
        daily_file = self.vault / "Daily" / f"{today}.md"
        daily_file.parent.mkdir(parents=True, exist_ok=True)

        if not daily_file.exists():
            with open(daily_file, 'w') as f:
                f.write(f"# {today}\n\n## Log\n\n")

        timestamp = datetime.datetime.now().strftime("%H:%M")
        with open(daily_file, 'a') as f:
            f.write(f"- {timestamp}: {content}\n")

    def save_research(self, title, content, tags=None):
        """Save research session"""
        now = datetime.datetime.now()
        filename = now.strftime("%Y-%m-%d-%H-%M") + f"-{title.replace(' ', '-')}.md"
        research_file = self.vault / "Research" / "Sessions" / filename
        research_file.parent.mkdir(parents=True, exist_ok=True)

        # Create research note
        tags_str = " ".join([f"#{tag}" for tag in (tags or [])])
        with open(research_file, 'w') as f:
            f.write(f"# {title}\n\n")
            f.write(f"Date: {now.strftime('%Y-%m-%d %H:%M')}\n")
            f.write(f"Tags: {tags_str}\n\n")
            f.write("---\n\n")
            f.write(content)

        # Update index
        index_file = self.vault / "Research" / "Index.md"
        with open(index_file, 'a') as f:
            f.write(f"- [[{filename}]] - {title} ({now.strftime('%Y-%m-%d')})\n")

        return str(research_file)

if __name__ == "__main__":
    import sys

    mgr = ObsidianManager()

    if len(sys.argv) < 2:
        print("Usage: obsidian_helper.py [command] [args...]")
        sys.exit(1)

    command = sys.argv[1]

    if command == "tasks":
        tasks = mgr.get_active_tasks(use_cache=False)
        for i, task in enumerate(tasks, 1):
            print(f"{i}. {task}")

    elif command == "add":
        if len(sys.argv) < 3:
            print("Usage: add <task content>")
            sys.exit(1)
        content = " ".join(sys.argv[2:])
        mgr.add_task(content)
        print(f"Added: {content}")

    elif command == "complete":
        if len(sys.argv) < 3:
            print("Usage: complete <task pattern>")
            sys.exit(1)
        pattern = " ".join(sys.argv[2:])
        if mgr.complete_task(pattern):
            print(f"Completed task matching: {pattern}")
        else:
            print(f"No task found matching: {pattern}")

    elif command == "log":
        if len(sys.argv) < 3:
            print("Usage: log <message>")
            sys.exit(1)
        message = " ".join(sys.argv[2:])
        mgr.log_daily(message)
        print(f"Logged: {message}")

    elif command == "research":
        if len(sys.argv) < 4:
            print("Usage: research <title> <content>")
            sys.exit(1)
        title = sys.argv[2]
        content = " ".join(sys.argv[3:])
        path = mgr.save_research(title, content)
        print(f"Saved to: {path}")
```

## Usage Patterns

### Context-Efficient Task Check
```bash
# Get summary only (10 tasks max)
python3 obsidian_helper.py tasks

# If user wants details, read specific file
head -n 20 vault/Tasks/Active.md
```

### Bidirectional Sync
```bash
# 1. Get Obsidian tasks (cached)
python3 obsidian_helper.py tasks

# 2. Compare with TodoWrite state
# 3. Sync differences
python3 obsidian_helper.py add "New task from TodoWrite"
python3 obsidian_helper.py complete "Task pattern"
```

### Research Capture (Low Token Cost)
```bash
# Save research without reading full conversation
python3 obsidian_helper.py research "Topic Name" "Brief summary and key findings"
python3 obsidian_helper.py log "Documented research on Topic Name"
```

## Autonomous Agent Commands

When user says:
- **"sync tasks"** → Run bidirectional sync workflow
- **"save this"** → Capture current context to research
- **"what's next"** → Get top 3 tasks from Active.md (cached)
- **"done with X"** → Mark task complete in both systems
- **"log this"** → Append to today's daily note

## Integration with Claude Code TodoWrite

### Sync Logic
```javascript
function syncObsidianWithTodo() {
    // 1. Get Obsidian tasks (use cache)
    const obsidianTasks = execSync('python3 obsidian_helper.py tasks').toString().split('\n');

    // 2. Get current TodoWrite state
    const currentTodos = getCurrentTodos();

    // 3. Find differences
    const newInObsidian = obsidianTasks.filter(t => !currentTodos.includes(t));
    const completedInClaude = currentTodos.filter(t => t.status === 'completed' && obsidianTasks.includes(t));

    // 4. Sync
    newInObsidian.forEach(task => {
        // Add to TodoWrite
        TodoWrite([...currentTodos, {content: task, status: 'pending'}]);
    });

    completedInClaude.forEach(task => {
        // Mark complete in Obsidian
        execSync(`python3 obsidian_helper.py complete "${task.content}"`);
    });
}
```

## Power Metrics Target
- **Startup**: < 500ms (cached read)
- **Task Add**: < 100ms (append operation)
- **Task Complete**: < 200ms (single file operation)
- **Research Save**: < 300ms (write + index append)
- **Token Usage**: < 500 tokens per sync operation

## Auto-Initialization
On first run, create vault structure:

```bash
#!/bin/bash
VAULT="/home/wil/obsidian-workspace/vault"

mkdir -p "$VAULT"/{Tasks,Research/Sessions,Research/Topics,Projects,Daily}
touch "$VAULT"/Tasks/{Active,Backlog,Completed}.md
touch "$VAULT"/Research/Index.md

echo "# Active Tasks" > "$VAULT"/Tasks/Active.md
echo "# Task Backlog" > "$VAULT"/Tasks/Backlog.md
echo "# Completed Tasks" > "$VAULT"/Tasks/Completed.md
echo "# Research Index" > "$VAULT"/Research/Index.md

echo "Obsidian vault initialized at $VAULT"
```
