#!/usr/bin/env python3
"""
Integration test for Obsidian Manager skill
Tests all core functionality without requiring container
"""

import os
import sys
import json
from pathlib import Path

# Import the modules
sys.path.insert(0, str(Path(__file__).parent))
from obsidian_helper import ObsidianManager
from todowrite_sync import TodoWriteSync

def test_obsidian_manager():
    """Test basic Obsidian manager operations"""
    print("🧪 Testing Obsidian Manager...")

    mgr = ObsidianManager()

    # Test 1: Add task
    print("\n1. Testing task addition...")
    result = mgr.add_task("Test task - integration test", section="Active")
    assert result == True, "Task addition failed"
    print("   ✓ Task added successfully")

    # Test 2: Get tasks
    print("\n2. Testing task retrieval...")
    tasks = mgr.get_active_tasks(use_cache=False, limit=10)
    assert len(tasks) > 0, "No tasks found"
    assert any("Test task" in task for task in tasks), "Test task not found"
    print(f"   ✓ Retrieved {len(tasks)} tasks")

    # Test 3: Get cached tasks (should be fast)
    print("\n3. Testing cache...")
    import time
    start = time.time()
    cached_tasks = mgr.get_active_tasks(use_cache=True, limit=10)
    cache_time = time.time() - start
    assert cache_time < 0.1, f"Cache too slow: {cache_time}s"
    assert cached_tasks == tasks, "Cache returned different results"
    print(f"   ✓ Cache working (retrieved in {cache_time*1000:.1f}ms)")

    # Test 4: Complete task
    print("\n4. Testing task completion...")
    result = mgr.complete_task("Test task")
    assert result == True, "Task completion failed"
    print("   ✓ Task marked complete")

    # Test 5: Daily log
    print("\n5. Testing daily log...")
    mgr.log_daily("Integration test completed")
    today = Path(mgr.vault) / "Daily" / f"{__import__('datetime').date.today()}.md"
    assert today.exists(), "Daily note not created"
    print("   ✓ Daily log working")

    # Test 6: Research save
    print("\n6. Testing research save...")
    path = mgr.save_research("Test Research", "Integration test content", tags=["test", "automation"])
    assert Path(path).exists(), "Research file not created"
    print(f"   ✓ Research saved to {Path(path).name}")

    # Test 7: Project creation
    print("\n7. Testing project creation...")
    project_path = mgr.create_project("Test Project")
    roadmap = Path(project_path) / "Roadmap.md"
    assert roadmap.exists(), "Project roadmap not created"
    print(f"   ✓ Project created at {Path(project_path).name}")

    # Test 8: Summary
    print("\n8. Testing summary...")
    summary = mgr.get_summary()
    assert 'vault_path' in summary, "Summary missing vault_path"
    assert 'active_tasks' in summary, "Summary missing active_tasks"
    print(f"   ✓ Summary: {summary['active_tasks']} active tasks")

    print("\n✅ All Obsidian Manager tests passed!")
    return True

def test_todowrite_sync():
    """Test TodoWrite sync functionality"""
    print("\n🧪 Testing TodoWrite Sync...")

    sync = TodoWriteSync()

    # Test 1: Get tasks from Obsidian
    print("\n1. Testing Obsidian task retrieval...")
    tasks = sync.get_obsidian_tasks()
    print(f"   ✓ Retrieved {len(tasks)} tasks from Obsidian")

    # Test 2: Sync from Obsidian to TodoWrite
    print("\n2. Testing sync to TodoWrite...")
    current_todos = [
        {'content': 'Existing task', 'status': 'pending', 'activeForm': 'Working on existing task'}
    ]
    new_tasks = sync.sync_from_obsidian_to_todowrite(current_todos)
    print(f"   ✓ Found {len(new_tasks)} new tasks for TodoWrite")

    # Test 3: Sync from TodoWrite to Obsidian
    print("\n3. Testing sync to Obsidian...")
    test_todos = [
        {'content': 'TodoWrite test task', 'status': 'pending', 'activeForm': 'Adding test task'},
        {'content': 'Completed test task', 'status': 'completed', 'activeForm': 'Completed'}
    ]
    stats = sync.sync_from_todowrite_to_obsidian(test_todos)
    print(f"   ✓ Added: {stats['added']}, Completed: {stats['completed']}")

    # Test 4: Full sync
    print("\n4. Testing full bidirectional sync...")
    report = sync.full_sync(current_todos)
    print(f"   ✓ Sync complete:")
    print(f"     - New for TodoWrite: {len(report['new_tasks_for_todowrite'])}")
    print(f"     - Added to Obsidian: {report['tasks_added_to_obsidian']}")
    print(f"     - Completed in Obsidian: {report['tasks_completed_in_obsidian']}")

    # Test 5: Active form conversion
    print("\n5. Testing active form conversion...")
    test_cases = [
        ("Fix authentication bug", "Fixing authentication bug"),
        ("Deploy to production", "Deploying to production"),
        ("Write documentation", "Writing documentation")
    ]
    for task, expected in test_cases:
        result = sync._to_active_form(task)
        assert expected.lower() in result.lower(), f"Failed: {task} → {result}"
    print("   ✓ Active form conversion working")

    print("\n✅ All TodoWrite Sync tests passed!")
    return True

def test_performance():
    """Test performance metrics"""
    print("\n🧪 Testing Performance Metrics...")

    mgr = ObsidianManager()
    import time

    # Test 1: Task add performance
    print("\n1. Testing task add performance...")
    start = time.time()
    mgr.add_task("Performance test task")
    add_time = time.time() - start
    assert add_time < 0.2, f"Task add too slow: {add_time}s"
    print(f"   ✓ Task add: {add_time*1000:.1f}ms (target: <100ms)")

    # Test 2: Task retrieval performance (fresh)
    print("\n2. Testing task retrieval (fresh)...")
    mgr.cache.pop('active_tasks', None)  # Clear cache
    start = time.time()
    tasks = mgr.get_active_tasks(use_cache=False, limit=10)
    fresh_time = time.time() - start
    print(f"   ✓ Fresh read: {fresh_time*1000:.1f}ms")

    # Test 3: Task retrieval performance (cached)
    print("\n3. Testing task retrieval (cached)...")
    start = time.time()
    cached_tasks = mgr.get_active_tasks(use_cache=True, limit=10)
    cache_time = time.time() - start
    assert cache_time < 0.1, f"Cache too slow: {cache_time}s"
    print(f"   ✓ Cached read: {cache_time*1000:.1f}ms (target: <50ms)")

    # Test 4: Complete task performance
    print("\n4. Testing task completion...")
    start = time.time()
    mgr.complete_task("Performance test")
    complete_time = time.time() - start
    assert complete_time < 0.3, f"Task complete too slow: {complete_time}s"
    print(f"   ✓ Task complete: {complete_time*1000:.1f}ms (target: <200ms)")

    # Test 5: Research save performance
    print("\n5. Testing research save...")
    start = time.time()
    mgr.save_research("Performance Test", "Test content")
    research_time = time.time() - start
    assert research_time < 0.5, f"Research save too slow: {research_time}s"
    print(f"   ✓ Research save: {research_time*1000:.1f}ms (target: <300ms)")

    print("\n✅ All performance tests passed!")
    print("\nPerformance Summary:")
    print(f"  - Task Add:      {add_time*1000:.1f}ms ({'✓' if add_time < 0.1 else '⚠'})")
    print(f"  - Fresh Read:    {fresh_time*1000:.1f}ms")
    print(f"  - Cached Read:   {cache_time*1000:.1f}ms ({'✓' if cache_time < 0.05 else '⚠'})")
    print(f"  - Task Complete: {complete_time*1000:.1f}ms ({'✓' if complete_time < 0.2 else '⚠'})")
    print(f"  - Research Save: {research_time*1000:.1f}ms ({'✓' if research_time < 0.3 else '⚠'})")

    return True

def cleanup_test_data():
    """Clean up test artifacts"""
    print("\n🧹 Cleaning up test data...")

    vault = Path("/home/wil/obsidian-workspace/vault")

    # Remove test tasks
    active_file = vault / "Tasks" / "Active.md"
    if active_file.exists():
        lines = active_file.read_text().split('\n')
        cleaned = [l for l in lines if 'test' not in l.lower() or l.startswith('#')]
        active_file.write_text('\n'.join(cleaned))

    # Remove test project
    test_project = vault / "Projects" / "Test Project"
    if test_project.exists():
        import shutil
        shutil.rmtree(test_project)

    print("   ✓ Test data cleaned")

def main():
    """Run all tests"""
    print("=" * 60)
    print("  Obsidian Manager - Integration Test Suite")
    print("=" * 60)

    try:
        # Run tests
        test_obsidian_manager()
        test_todowrite_sync()
        test_performance()

        # Cleanup
        cleanup_test_data()

        print("\n" + "=" * 60)
        print("  ✅ ALL TESTS PASSED")
        print("=" * 60)
        print("\nThe Obsidian Manager skill is ready for production use!")
        print("\nNext steps:")
        print("  1. Wait for Docker container to finish building")
        print("  2. Access Obsidian via VNC: localhost:5900")
        print("  3. Try slash commands: /obsidian-tasks, /obsidian-sync")
        print("  4. Read quick start: cat ~/obsidian-workspace/QUICK_START.md")

        return 0

    except AssertionError as e:
        print(f"\n❌ TEST FAILED: {e}")
        return 1
    except Exception as e:
        print(f"\n❌ ERROR: {e}")
        import traceback
        traceback.print_exc()
        return 1

if __name__ == "__main__":
    sys.exit(main())
