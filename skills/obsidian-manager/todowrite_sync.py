#!/usr/bin/env python3
"""
Bidirectional sync between Claude Code TodoWrite and Obsidian vault
Designed for integration with Claude Code's internal todo system
"""

import json
import os
from pathlib import Path
from obsidian_helper import ObsidianManager

class TodoWriteSync:
    """Sync layer between TodoWrite and Obsidian"""

    def __init__(self):
        self.obsidian = ObsidianManager()
        self.sync_log = Path("/tmp/todowrite_sync.log")

    def log(self, message):
        """Log sync operations"""
        import datetime
        timestamp = datetime.datetime.now().strftime("%Y-%m-%d %H:%M:%S")
        with open(self.sync_log, 'a') as f:
            f.write(f"[{timestamp}] {message}\n")
        self.obsidian.log_daily(message)

    def get_obsidian_tasks(self):
        """Get tasks from Obsidian vault"""
        tasks = self.obsidian.get_active_tasks(use_cache=True, limit=20)
        self.log(f"Retrieved {len(tasks)} tasks from Obsidian")
        return tasks

    def sync_from_obsidian_to_todowrite(self, current_todowrite_tasks):
        """
        Add new Obsidian tasks to TodoWrite

        Args:
            current_todowrite_tasks: List of dicts with 'content', 'status', 'activeForm'

        Returns:
            List of new tasks to add to TodoWrite
        """
        obsidian_tasks = self.get_obsidian_tasks()
        current_contents = {t['content'] for t in current_todowrite_tasks}

        new_tasks = []
        for task in obsidian_tasks:
            if task not in current_contents:
                # New task found in Obsidian
                new_tasks.append({
                    'content': task,
                    'status': 'pending',
                    'activeForm': self._to_active_form(task)
                })

        if new_tasks:
            self.log(f"Found {len(new_tasks)} new tasks in Obsidian to sync to TodoWrite")

        return new_tasks

    def sync_from_todowrite_to_obsidian(self, todowrite_tasks):
        """
        Update Obsidian based on TodoWrite changes

        Args:
            todowrite_tasks: List of dicts with 'content', 'status', 'activeForm'

        Returns:
            Dict with sync statistics
        """
        stats = {
            'added': 0,
            'completed': 0,
            'errors': []
        }

        obsidian_tasks = self.get_obsidian_tasks()
        obsidian_set = set(obsidian_tasks)

        for task in todowrite_tasks:
            content = task['content']
            status = task['status']

            # Task completed in TodoWrite but still active in Obsidian
            if status == 'completed' and content in obsidian_set:
                try:
                    if self.obsidian.complete_task(content):
                        stats['completed'] += 1
                        self.log(f"Marked complete in Obsidian: {content[:50]}")
                except Exception as e:
                    stats['errors'].append(f"Failed to complete '{content[:30]}': {e}")

            # Task is active in TodoWrite but not in Obsidian
            elif status in ('pending', 'in_progress') and content not in obsidian_set:
                try:
                    self.obsidian.add_task(content)
                    stats['added'] += 1
                    self.log(f"Added to Obsidian: {content[:50]}")
                except Exception as e:
                    stats['errors'].append(f"Failed to add '{content[:30]}': {e}")

        return stats

    def full_sync(self, current_todowrite_tasks):
        """
        Perform full bidirectional sync

        Args:
            current_todowrite_tasks: Current TodoWrite state

        Returns:
            Dict with sync report
        """
        self.log("Starting full bidirectional sync")

        # Sync both directions
        new_for_todowrite = self.sync_from_obsidian_to_todowrite(current_todowrite_tasks)
        obsidian_stats = self.sync_from_todowrite_to_obsidian(current_todowrite_tasks)

        report = {
            'new_tasks_for_todowrite': new_for_todowrite,
            'tasks_added_to_obsidian': obsidian_stats['added'],
            'tasks_completed_in_obsidian': obsidian_stats['completed'],
            'errors': obsidian_stats['errors']
        }

        self.log(f"Sync complete: {len(new_for_todowrite)} new for TodoWrite, "
                f"{obsidian_stats['added']} added to Obsidian, "
                f"{obsidian_stats['completed']} completed in Obsidian")

        return report

    def _to_active_form(self, task_content):
        """Convert task content to active form"""
        # Simple heuristic: convert imperative to continuous
        # "Fix bug" → "Fixing bug"
        # "Deploy service" → "Deploying service"
        words = task_content.split()
        if not words:
            return task_content

        first_word = words[0].lower()

        # Common verb mappings
        verb_map = {
            'add': 'Adding',
            'create': 'Creating',
            'fix': 'Fixing',
            'update': 'Updating',
            'deploy': 'Deploying',
            'implement': 'Implementing',
            'test': 'Testing',
            'write': 'Writing',
            'read': 'Reading',
            'install': 'Installing',
            'configure': 'Configuring',
            'setup': 'Setting up',
            'build': 'Building',
            'debug': 'Debugging',
            'refactor': 'Refactoring',
            'optimize': 'Optimizing',
            'document': 'Documenting'
        }

        if first_word in verb_map:
            words[0] = verb_map[first_word]
            return ' '.join(words)

        # Default: just add "ing" suffix
        if first_word.endswith('e'):
            return f"{first_word[:-1]}ing {' '.join(words[1:])}"
        else:
            return f"{first_word}ing {' '.join(words[1:])}"


def main():
    """CLI interface for testing sync"""
    import sys

    sync = TodoWriteSync()

    if len(sys.argv) < 2:
        print("TodoWrite Sync Tool")
        print("\nCommands:")
        print("  test-sync <json_file>  - Test sync with TodoWrite JSON")
        print("  from-obsidian          - Get new tasks from Obsidian")
        print("  to-obsidian <json>     - Update Obsidian from TodoWrite")
        sys.exit(0)

    command = sys.argv[1]

    if command == "test-sync":
        if len(sys.argv) < 3:
            print("Error: JSON file required")
            sys.exit(1)

        # Load test TodoWrite state
        with open(sys.argv[2]) as f:
            todowrite_state = json.load(f)

        # Perform sync
        report = sync.full_sync(todowrite_state)

        print("\nSync Report:")
        print(f"  New tasks for TodoWrite: {len(report['new_tasks_for_todowrite'])}")
        for task in report['new_tasks_for_todowrite']:
            print(f"    - {task['content']}")

        print(f"\n  Tasks added to Obsidian: {report['tasks_added_to_obsidian']}")
        print(f"  Tasks completed in Obsidian: {report['tasks_completed_in_obsidian']}")

        if report['errors']:
            print(f"\n  Errors: {len(report['errors'])}")
            for error in report['errors']:
                print(f"    - {error}")

    elif command == "from-obsidian":
        tasks = sync.get_obsidian_tasks()
        print(f"Active tasks in Obsidian ({len(tasks)}):")
        for i, task in enumerate(tasks, 1):
            print(f"  {i}. {task}")

    elif command == "to-obsidian":
        if len(sys.argv) < 3:
            print("Error: JSON required")
            sys.exit(1)

        todowrite_state = json.loads(sys.argv[2])
        stats = sync.sync_from_todowrite_to_obsidian(todowrite_state)

        print(f"Added: {stats['added']}")
        print(f"Completed: {stats['completed']}")
        if stats['errors']:
            print(f"Errors: {stats['errors']}")


if __name__ == "__main__":
    main()
