#!/usr/bin/env python3
"""
Power-efficient Obsidian vault manager for Claude Code
Implements caching, progressive disclosure, and minimal I/O
"""

import os
import datetime
import json
from pathlib import Path
import hashlib

VAULT_PATH = Path("/home/wil/obsidian-workspace/vault")
CACHE_FILE = Path("/tmp/obsidian_cache.json")
CACHE_TTL = 300  # 5 minutes

class ObsidianManager:
    def __init__(self):
        self.vault = VAULT_PATH
        self.cache = self.load_cache()

    def load_cache(self):
        """Load cache if fresh, otherwise return empty dict"""
        if CACHE_FILE.exists():
            age = datetime.datetime.now().timestamp() - CACHE_FILE.stat().st_mtime
            if age < CACHE_TTL:
                try:
                    with open(CACHE_FILE) as f:
                        return json.load(f)
                except:
                    pass
        return {}

    def save_cache(self):
        """Persist cache to disk"""
        CACHE_FILE.parent.mkdir(parents=True, exist_ok=True)
        with open(CACHE_FILE, 'w') as f:
            json.dump(self.cache, f)

    def get_file_hash(self, filepath):
        """Quick file hash for change detection"""
        if not filepath.exists():
            return None
        stat = filepath.stat()
        return f"{stat.st_mtime}:{stat.st_size}"

    def get_active_tasks(self, use_cache=True, limit=10):
        """Get active tasks with smart caching"""
        tasks_file = self.vault / "Tasks" / "Active.md"
        cache_key = "active_tasks"
        file_hash_key = "active_tasks_hash"

        # Check if file changed
        current_hash = self.get_file_hash(tasks_file)

        if use_cache and cache_key in self.cache:
            if self.cache.get(file_hash_key) == current_hash:
                # File unchanged, use cache
                return self.cache[cache_key]

        # Read fresh data
        if not tasks_file.exists():
            return []

        tasks = []
        with open(tasks_file) as f:
            for line in f:
                stripped = line.strip()
                if stripped.startswith("- [ ]"):
                    task_text = stripped[6:].strip()
                    tasks.append(task_text)
                    if len(tasks) >= limit:
                        break

        # Update cache
        self.cache[cache_key] = tasks
        self.cache[file_hash_key] = current_hash
        self.save_cache()

        return tasks

    def add_task(self, content, section="Active", priority=None):
        """Add task to specified section with minimal I/O"""
        task_file = self.vault / "Tasks" / f"{section}.md"
        task_file.parent.mkdir(parents=True, exist_ok=True)

        # Initialize file if doesn't exist
        if not task_file.exists():
            with open(task_file, 'w') as f:
                f.write(f"# {section} Tasks\n\n")

        timestamp = datetime.datetime.now().strftime("%Y-%m-%d %H:%M")
        priority_str = f" [P{priority}]" if priority else ""
        entry = f"- [ ] {content}{priority_str} (Added: {timestamp})\n"

        # Append only (fast operation)
        with open(task_file, 'a') as f:
            f.write(entry)

        # Invalidate cache
        self.cache.pop("active_tasks", None)
        self.cache.pop("active_tasks_hash", None)
        self.save_cache()

        # Log to daily
        self.log_daily(f"Added task: {content}")

        return True

    def complete_task(self, task_pattern):
        """Mark task as complete and archive it"""
        active_file = self.vault / "Tasks" / "Active.md"
        completed_file = self.vault / "Tasks" / "Completed.md"

        if not active_file.exists():
            return False

        # Read all lines
        with open(active_file) as f:
            lines = f.readlines()

        # Find matching task
        found = False
        new_lines = []
        completed_task = None

        for line in lines:
            if (task_pattern.lower() in line.lower() and
                "- [ ]" in line and not found):
                # Mark as complete
                completed_task = line.replace("- [ ]", "- [x]")
                found = True
                # Don't add to new_lines (remove from active)
            else:
                new_lines.append(line)

        if found:
            # Write back active tasks
            with open(active_file, 'w') as f:
                f.writelines(new_lines)

            # Append to completed
            completed_file.parent.mkdir(parents=True, exist_ok=True)
            timestamp = datetime.datetime.now().strftime("%Y-%m-%d %H:%M")
            with open(completed_file, 'a') as f:
                f.write(f"{completed_task.rstrip()} (Completed: {timestamp})\n")

            # Invalidate cache
            self.cache.pop("active_tasks", None)
            self.cache.pop("active_tasks_hash", None)
            self.save_cache()

            # Log to daily
            task_name = task_pattern[:50]
            self.log_daily(f"Completed task: {task_name}")

        return found

    def log_daily(self, content):
        """Append to daily note (minimal I/O)"""
        today = datetime.date.today()
        daily_file = self.vault / "Daily" / f"{today}.md"
        daily_file.parent.mkdir(parents=True, exist_ok=True)

        # Initialize if new day
        if not daily_file.exists():
            with open(daily_file, 'w') as f:
                f.write(f"# {today.strftime('%Y-%m-%d')}\n\n## Log\n\n")

        timestamp = datetime.datetime.now().strftime("%H:%M")
        with open(daily_file, 'a') as f:
            f.write(f"- {timestamp}: {content}\n")

    def save_research(self, title, content, tags=None):
        """Save research session with auto-indexing"""
        now = datetime.datetime.now()
        # Clean title for filename
        clean_title = "".join(c for c in title if c.isalnum() or c in (' ', '-', '_'))
        clean_title = clean_title.replace(' ', '-')[:50]
        filename = now.strftime("%Y-%m-%d-%H-%M") + f"-{clean_title}.md"

        research_file = self.vault / "Research" / "Sessions" / filename
        research_file.parent.mkdir(parents=True, exist_ok=True)

        # Create research note
        tags_str = " ".join([f"#{tag}" for tag in (tags or [])])
        with open(research_file, 'w') as f:
            f.write(f"# {title}\n\n")
            f.write(f"**Date:** {now.strftime('%Y-%m-%d %H:%M')}\n")
            f.write(f"**Tags:** {tags_str}\n\n")
            f.write("---\n\n")
            f.write(content)

        # Update index (append only)
        index_file = self.vault / "Research" / "Index.md"
        index_file.parent.mkdir(parents=True, exist_ok=True)

        if not index_file.exists():
            with open(index_file, 'w') as f:
                f.write("# Research Index\n\n")

        with open(index_file, 'a') as f:
            link = f"Sessions/{filename.replace('.md', '')}"
            f.write(f"- [[{link}]] - {title} ({now.strftime('%Y-%m-%d')})\n")

        self.log_daily(f"Saved research: {title}")

        return str(research_file)

    def get_summary(self):
        """Get vault summary (power-efficient)"""
        summary = {
            "active_tasks": len(self.get_active_tasks(use_cache=True)),
            "vault_path": str(self.vault),
            "cache_age_seconds": 0
        }

        if CACHE_FILE.exists():
            age = datetime.datetime.now().timestamp() - CACHE_FILE.stat().st_mtime
            summary["cache_age_seconds"] = int(age)

        return summary

    def create_project(self, project_name):
        """Initialize a new project"""
        project_dir = self.vault / "Projects" / project_name
        project_dir.mkdir(parents=True, exist_ok=True)

        # Create roadmap
        roadmap = project_dir / "Roadmap.md"
        if not roadmap.exists():
            with open(roadmap, 'w') as f:
                f.write(f"# {project_name} Roadmap\n\n")
                f.write("## Milestones\n\n")
                f.write("- [ ] Define requirements\n")
                f.write("- [ ] Design architecture\n")
                f.write("- [ ] Implementation\n")
                f.write("- [ ] Testing\n")
                f.write("- [ ] Deployment\n")

        # Create tasks
        tasks = project_dir / "Tasks.md"
        if not tasks.exists():
            with open(tasks, 'w') as f:
                f.write(f"# {project_name} Tasks\n\n")
                f.write("## In Progress\n\n")
                f.write("## Backlog\n\n")

        # Create notes
        notes = project_dir / "Notes.md"
        if not notes.exists():
            with open(notes, 'w') as f:
                f.write(f"# {project_name} Notes\n\n")

        self.log_daily(f"Created project: {project_name}")

        return str(project_dir)


def main():
    import sys

    mgr = ObsidianManager()

    if len(sys.argv) < 2:
        print("Obsidian Manager - Power-efficient vault operations")
        print("\nCommands:")
        print("  tasks [limit]         - List active tasks (default: 10)")
        print("  add <content>         - Add new task")
        print("  complete <pattern>    - Complete task matching pattern")
        print("  log <message>         - Add to daily log")
        print("  research <title> ...  - Save research session")
        print("  project <name>        - Create new project")
        print("  summary               - Show vault summary")
        sys.exit(0)

    command = sys.argv[1]

    if command == "tasks":
        limit = int(sys.argv[2]) if len(sys.argv) > 2 else 10
        tasks = mgr.get_active_tasks(use_cache=False, limit=limit)
        if not tasks:
            print("No active tasks")
        else:
            for i, task in enumerate(tasks, 1):
                print(f"{i}. {task}")

    elif command == "add":
        if len(sys.argv) < 3:
            print("Error: Task content required")
            print("Usage: add <task content>")
            sys.exit(1)
        content = " ".join(sys.argv[2:])
        mgr.add_task(content)
        print(f"✓ Added: {content}")

    elif command == "complete":
        if len(sys.argv) < 3:
            print("Error: Task pattern required")
            print("Usage: complete <task pattern>")
            sys.exit(1)
        pattern = " ".join(sys.argv[2:])
        if mgr.complete_task(pattern):
            print(f"✓ Completed task matching: {pattern}")
        else:
            print(f"✗ No task found matching: {pattern}")

    elif command == "log":
        if len(sys.argv) < 3:
            print("Error: Log message required")
            print("Usage: log <message>")
            sys.exit(1)
        message = " ".join(sys.argv[2:])
        mgr.log_daily(message)
        print(f"✓ Logged: {message}")

    elif command == "research":
        if len(sys.argv) < 3:
            print("Error: Research title required")
            print("Usage: research <title> [content]")
            sys.exit(1)
        title = sys.argv[2]
        content = " ".join(sys.argv[3:]) if len(sys.argv) > 3 else "No content provided"
        path = mgr.save_research(title, content)
        print(f"✓ Saved to: {path}")

    elif command == "project":
        if len(sys.argv) < 3:
            print("Error: Project name required")
            print("Usage: project <name>")
            sys.exit(1)
        name = " ".join(sys.argv[2:])
        path = mgr.create_project(name)
        print(f"✓ Created project at: {path}")

    elif command == "summary":
        summary = mgr.get_summary()
        print(f"Vault: {summary['vault_path']}")
        print(f"Active tasks: {summary['active_tasks']}")
        print(f"Cache age: {summary['cache_age_seconds']}s")

    else:
        print(f"Unknown command: {command}")
        sys.exit(1)


if __name__ == "__main__":
    main()
