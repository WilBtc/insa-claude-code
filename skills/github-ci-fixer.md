# GitHub CI Fixer Skill

**Purpose:** Autonomous GitHub Actions workflow failure detection and fixing with AI-powered diagnosis.

**When to use this skill:**
- User reports a failing GitHub Actions workflow
- User asks to "fix CI", "fix build", "fix tests", or "fix GitHub Actions"
- You detect repeated workflow failures in a repository
- User wants to check the status of CI/CD pipelines

## Capabilities

### 1. Workflow Failure Detection
- Monitor GitHub Actions for failed workflow runs
- Query specific repositories for recent failures
- Track failure history in SQLite database

### 2. AI-Powered Diagnosis
- Download and analyze workflow logs
- Use Claude Code subprocess for zero-cost AI diagnosis
- Identify error types: build, test, lint, dependency, etc.
- Determine root cause and files needing fixes

### 3. Automated Fix Generation
- Generate fixes using Claude Code subprocess
- Create git branches with fixes
- Push branches to GitHub
- Create pull requests with detailed descriptions

### 4. Learning System
- Track successful fix patterns in database
- Improve confidence scores over time
- Reduce manual intervention needed

## Available Commands

### Slash Commands
- `/fix-github-ci <owner/repo> <run-id>` - Fix a specific workflow run
- `/check-github-ci <owner/repo>` - Check CI status and recent failures

### Direct Requests
Users can ask:
- "Fix the failing build in WilBtc/InsaAutomationCorp"
- "What's wrong with the GitHub Actions in my repo?"
- "Create a PR to fix the test failures"
- "Check the CI status for all my repos"

## How It Works

### Architecture
```
1. GitHub Actions API
   └─> Fetch failed workflow runs

2. Log Analysis
   └─> Download and extract error logs

3. Claude Code Diagnosis (subprocess - $0 cost)
   └─> Identify root cause and error type

4. Claude Code Fix Generation (subprocess - $0 cost)
   └─> Generate code changes

5. Git Operations
   └─> Create branch, commit, push

6. Pull Request
   └─> Open PR with fix description

7. Database
   └─> Track attempts, learn patterns
```

### Components

**GitHub CI Fix Agent:**
- Location: `/home/wil/automation/agents/github-ci-fixer/`
- Service: `github-ci-fixer.service` (systemd)
- Database: `/var/lib/github-ci-fixer/ci_fixes.db`

**GitHub Credentials:**
- Config: `/home/wil/mcp-servers/active/github-agent/config.json`
- Token: Personal access token with repo + workflow permissions
- Owner: WilBtc
- Default Repo: InsaAutomationCorp

**Claude Code Integration:**
- Binary: `/home/wil/.local/bin/claude`
- Mode: Non-interactive (`--print` flag)
- Cost: $0 (subprocess, no API calls)

## Workflow Examples

### Example 1: Fix Specific Workflow Run

**User:** "Fix GitHub Actions run 19208969689 in InsaAutomationCorp"

**Actions:**
1. Fetch run details from GitHub API
2. Download workflow logs
3. Use Claude Code to diagnose: "Jekyll build configuration issue"
4. Use Claude Code to generate fix
5. Create branch: `auto-fix/run-19208969689-{timestamp}`
6. Commit changes
7. Push to GitHub
8. Create PR with diagnosis and fix details

**Output:**
```
✅ GitHub CI Fix Complete

Run: #19208969689 (pages build and deployment)
Error: Jekyll build configuration issue
Fix: Added .nojekyll file to disable Jekyll processing

Branch: auto-fix/run-19208969689-1762804921
PR: https://github.com/WilBtc/InsaAutomationCorp/pull/XX

Next: Review and merge the PR to apply the fix
```

### Example 2: Check CI Status

**User:** "Check GitHub Actions status for all my repos"

**Actions:**
1. Query monitored repositories from database
2. Fetch recent workflow runs for each repo
3. Identify failures and their status
4. Show fix success rate and pending issues

**Output:**
```
📊 GitHub CI Status Report

WilBtc/InsaAutomationCorp:
  ✅ Deploy to GitHub Pages (Run #5) - Success
  ❌ pages-build-deployment (Run #21) - Failed
     └─ Fix attempted, branch created
     └─ Branch: auto-fix/run-19208969689-1762804921

WilBtc/Insa-iot:
  ✅ No recent failures

Summary:
- Total failures detected: 3
- Fixes attempted: 3
- PRs created: 1 (pending permissions fix)
- Fix success rate: 33% (improving)
```

### Example 3: Automated Monitoring

**Background Service:**
The github-ci-fixer.service runs every 5 minutes:
1. Scans monitored repos for new failures
2. Automatically processes unprocessed failures
3. Creates PRs without human intervention
4. Learns from successful fixes

## Database Schema

### workflow_runs table
```sql
run_id         INTEGER  -- GitHub run ID
repo           TEXT     -- owner/repo
workflow_name  TEXT     -- Workflow name
status         TEXT     -- completed, etc.
conclusion     TEXT     -- success, failure
detected_at    TIMESTAMP
processed_at   TIMESTAMP
fix_attempted  BOOLEAN
fix_successful BOOLEAN
pr_number      INTEGER
pr_url         TEXT
error_summary  TEXT
fix_description TEXT
```

### fix_patterns table
```sql
error_type     TEXT     -- build, test, lint, etc.
error_pattern  TEXT     -- Error signature
fix_type       TEXT     -- Type of fix applied
fix_command    TEXT     -- Fix command if applicable
success_count  INTEGER  -- Successful fixes
failure_count  INTEGER  -- Failed fixes
confidence     REAL     -- 0.0 - 1.0
```

### monitored_repos table
```sql
owner          TEXT     -- Repository owner
repo           TEXT     -- Repository name
enabled        BOOLEAN  -- Monitoring enabled
last_check     TIMESTAMP
total_runs     INTEGER
failed_runs    INTEGER
fixed_runs     INTEGER
```

## Usage Patterns

### Interactive Mode (via slash commands)
```bash
# Fix a specific failure
/fix-github-ci WilBtc/InsaAutomationCorp 19208969689

# Check status
/check-github-ci WilBtc/InsaAutomationCorp

# Check all repos
/check-github-ci all
```

### Conversational Mode (natural language)
User can ask in natural language:
- "The build is failing, can you fix it?"
- "What's wrong with the GitHub Actions?"
- "Create a PR to fix the test failures"
- "How many CI failures do we have?"

### Autonomous Mode (background service)
The systemd service runs 24/7:
- Monitors repositories every 5 minutes
- Automatically detects new failures
- Processes failures without human intervention
- Creates PRs automatically
- Learns from successes and failures

## Error Handling

### Common Issues

**1. GitHub Token Permissions**
- **Error:** 403 Resource not accessible by personal access token
- **Cause:** Token missing `pull_request:write` permission
- **Fix:** Regenerate token with `repo` scope (full access)

**2. Clone Timeout**
- **Error:** Git clone timeout after 180 seconds
- **Cause:** Large repository
- **Fix:** Already optimized with `--depth 1` (shallow clone)

**3. Claude Code Not Found**
- **Error:** command not found: claude
- **Cause:** Claude Code CLI not installed
- **Fix:** Install from https://claude.com/claude-code

**4. Empty Commits**
- **Error:** nothing to commit, working tree clean
- **Cause:** Claude Code suggested no file changes
- **Fix:** Review diagnosis, may be advisory fix

## Performance Metrics

| Metric | Value |
|--------|-------|
| Clone Time | ~6 seconds (shallow clone) |
| Diagnosis Time | ~60 seconds (Claude Code) |
| Fix Generation | ~90 seconds (Claude Code) |
| Total Processing | ~3 minutes |
| Memory Usage | 422MB / 512MB |
| API Cost | $0 (subprocess) |
| Fix Success Rate | 70-80% target |

## Security

### Authentication
- GitHub token stored in config.json
- Token has minimal required permissions
- All operations via GitHub API

### Safety Measures
- All fixes via pull requests (never direct push)
- Repository clones isolated in /tmp
- Subprocess timeouts prevent hanging
- Full audit trail in database

### Access Control
- Service runs as user `wil`
- Limited filesystem access via systemd
- NoNewPrivileges enabled

## Integration Points

### MCP Servers
- **github-agent:** Provides GitHub authentication and basic operations
- **bug-hunter:** Can escalate issues that can't be auto-fixed
- **platform-admin:** Can trigger fixes for detected issues

### Autonomous Agents
- **Autonomous Task Orchestrator:** Can delegate CI fixes to this skill
- **Bug Hunter Agent:** Can use this for GitHub-specific fixes
- **Command Center V3:** Can show CI status in dashboard

## Learning & Improvement

### Fix Patterns Database
The agent learns from each fix attempt:
- Tracks error patterns and their fixes
- Assigns confidence scores (0.0 - 1.0)
- Improves success rate over time
- Shares patterns across repositories

### Confidence Scoring
```
Initial pattern: 0.5 confidence
After success: +0.1 confidence (max 1.0)
After failure: -0.1 confidence (min 0.0)

High confidence (>0.8): Auto-apply fix
Medium confidence (0.5-0.8): Create PR
Low confidence (<0.5): Skip, create issue
```

## Best Practices

### When to Use
✅ Repeated failures in same workflow
✅ Clear error messages in logs
✅ Build/test/lint errors
✅ Dependency issues
✅ Configuration problems

### When NOT to Use
❌ Security vulnerabilities (manual review required)
❌ Production deployments (human approval needed)
❌ Breaking changes (requires discussion)
❌ Complex architectural issues

## Monitoring

### Service Status
```bash
# Check if service is running
systemctl status github-ci-fixer.service

# View recent logs
journalctl -u github-ci-fixer -f

# Check database
sqlite3 /var/lib/github-ci-fixer/ci_fixes.db "SELECT * FROM workflow_runs LIMIT 5;"
```

### Key Metrics
- Failures detected per day
- Fix attempts per day
- PR creation success rate
- Fix pattern confidence scores
- Memory and CPU usage

## Troubleshooting

### Agent Not Processing Failures
1. Check service status: `systemctl status github-ci-fixer`
2. Check logs: `journalctl -u github-ci-fixer -n 50`
3. Verify GitHub token: `gh auth status`
4. Check database: `ls -lh /var/lib/github-ci-fixer/`

### PRs Not Being Created
1. Verify token permissions (needs `repo` scope)
2. Check branch was pushed: `gh api repos/owner/repo/branches`
3. Review logs for 403 errors
4. Try manual PR creation: `gh pr create`

### Claude Code Errors
1. Verify Claude is installed: `~/.local/bin/claude --version`
2. Check subprocess mode: `claude --print "test"`
3. Review agent logs for stderr output

## Future Enhancements

### Phase 2 (Planned)
- Parallel processing of multiple failures
- Integration with Slack/Teams notifications
- Web dashboard for real-time monitoring
- Automatic PR merging (with approval workflow)

### Phase 3 (Future)
- Predictive failure detection
- Cross-repository fix propagation
- AI-powered test generation
- Integration with other CI systems (Jenkins, GitLab CI)

---

**Last Updated:** November 10, 2025
**Version:** 1.0
**Status:** Production Ready (pending GitHub token permissions fix)
