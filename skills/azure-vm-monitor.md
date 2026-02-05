# Azure VM Monitor Skill

**Purpose:** Autonomous monitoring and health checking of Azure VM (100.107.50.52 - ThingsBoard Production)

**When to use this skill:**
- User asks about Azure VM health, status, or performance
- User reports issues with ThingsBoard, PostgreSQL, or data sync
- User wants to check if Azure VM is running properly
- Automated monitoring tasks (via autonomous agents)

---

## Capabilities

### 1. Health Monitoring
- System uptime and load average tracking
- Disk space monitoring across all filesystems
- Memory usage tracking
- CPU load monitoring
- Network connectivity verification (Tailscale)

### 2. Service Management
- ThingsBoard IoT platform status
- PostgreSQL database health
- Syncthing data synchronization status
- Service restart count and stability tracking
- Resource usage per service (memory, CPU)

### 3. Data Sync Monitoring
- Compare record counts: Azure VM vs iac1
- Track sync gap (records not yet synced)
- Monitor sync service health (Syncthing)
- Verify backup synchronization status
- Alert on sync delays or failures

### 4. Log Analysis
- Recent error logs from all services
- Service-specific log filtering
- Error pattern detection
- Automatic troubleshooting suggestions

### 5. Disk Management
- Filesystem usage monitoring
- Large directory identification
- PostgreSQL database size tracking
- Backup file management
- Cleanup recommendations

---

## Available Commands

### Slash Commands (User-Initiated)

```bash
/azure-health          # Quick overall health check
/azure-services        # Detailed service status
/azure-disk            # Disk usage analysis
/azure-logs <service>  # View service logs
/azure-sync            # Data sync status
```

### MCP Tools (Programmatic Access)

Available via `azure-vm-monitor` MCP server:

1. **check_health** - Quick health check (uptime, disk, memory, services)
2. **check_services** - Detailed service status (ThingsBoard, PostgreSQL, Syncthing)
3. **check_disk** - Disk usage across filesystems
4. **check_logs** - Recent logs from journald (with service filtering)
5. **check_performance** - CPU load, memory, top processes
6. **check_backups** - Verify ThingsBoard backup files
7. **full_report** - Comprehensive system report (all checks combined)

---

## Architecture

```
┌─────────────────────────────────────────────────────────┐
│                   User or Agent                         │
└───────────────────┬─────────────────────────────────────┘
                    │
    ┌───────────────┼───────────────┐
    │               │               │
┌───▼────────┐  ┌──▼───────────┐  ┌▼──────────────┐
│   Slash    │  │  MCP Server  │  │  Autonomous   │
│  Commands  │  │  (7 tools)   │  │    Agent      │
│            │  │              │  │  (24/7)       │
│ Manual     │  │ Programmatic │  │  Monitoring   │
│ Checks     │  │ Access       │  │               │
└────┬───────┘  └──┬───────────┘  └┬──────────────┘
     │             │               │
     └─────────────┼───────────────┘
                   │
        ┌──────────▼──────────┐
        │   SSH Transport     │
        │  (Port 2222)        │
        └──────────┬──────────┘
                   │
        ┌──────────▼──────────┐
        │   Tailscale VPN     │
        │  (100.107.50.52)    │
        └──────────┬──────────┘
                   │
        ┌──────────▼──────────┐
        │   Azure VM          │
        │  ThingsBoard Prod   │
        │                     │
        │  - ThingsBoard      │
        │  - PostgreSQL       │
        │  - Syncthing        │
        └─────────────────────┘
```

---

## Usage Examples

### Example 1: User Health Check

**User:** "Check Azure VM health"

**Actions:**
1. Execute `/azure-health` slash command
2. SSH to Azure VM (100.107.50.52:2222)
3. Run health checks: uptime, disk, memory, services
4. Parse output and present summary

**Output:**
```
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
AZURE VM HEALTH CHECK (ThingsBoard Production)
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

✅ SYSTEM: up 47 days, load average: 0.52, 0.48, 0.51

✅ DISK SPACE:
  / : 124G / 200G (62% used)
  /opt: 89G / 150G (59% used)

✅ MEMORY: 28G / 32G used (88%)

✅ SERVICES:
  ThingsBoard: active (running)
  PostgreSQL: active (running)
  Syncthing: active (running)

✅ RECENT ERRORS: None in last 24h

✅ DATA SYNC: 19,665,919 records synced, 0 gap

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
Status: All systems operational ✅
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
```

### Example 2: Troubleshoot Service Issue

**User:** "ThingsBoard is down on Azure VM"

**Actions:**
1. Check service status: `/azure-services thingsboard`
2. View recent logs: `/azure-logs thingsboard 100`
3. Analyze error patterns
4. Provide troubleshooting steps

**Output:**
```
=== THINGSBOARD SERVICE STATUS ===

❌ Status: inactive (dead)
  Last start: 2025-11-16 14:23:15 UTC
  Exit code: 137 (killed by signal KILL)
  Restarts: 3 (in last 24h)

Recent errors:
  OutOfMemoryError: Java heap space
  Process killed by OOM killer

DIAGNOSIS:
ThingsBoard ran out of memory (OOM killed by kernel).

RECOMMENDED ACTIONS:
1. Increase JVM heap size in /opt/thingsboard/conf/thingsboard.conf
2. Current: -Xmx8G, Recommended: -Xmx12G
3. Restart service: systemctl restart thingsboard
4. Monitor: journalctl -u thingsboard -f

ESCALATION:
If issue persists, escalate to autonomous orchestrator for automatic fix.
```

### Example 3: Monitor Data Sync

**User:** "Is Azure VM syncing data to iac1?"

**Actions:**
1. Execute `/azure-sync` slash command
2. Compare record counts (Azure vs iac1)
3. Check Syncthing service status
4. Show sync gap and recent activity

**Output:**
```
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
AZURE VM ↔ IAC1 DATA SYNC STATUS
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

✅ Syncthing: Active on both servers

RECORD COUNTS:
  Azure VM September: 85,961,281
  iac1 September:     85,961,281 (✅ synced)

  Azure VM October:   57,142,721
  iac1 October:       57,142,721 (✅ synced)

  Azure VM November:  12,458,903
  iac1 November:      12,458,903 (✅ synced)

✅ SYNC GAP: 0 records (fully synced)

Last sync: 2 minutes ago
Records synced today: 19,665,919

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
Status: Data sync operational ✅
Policy: Azure keeps last 30 days. Full history on iac1.
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
```

---

## Autonomous Monitoring

### Azure Monitor Agent (24/7)

**Service:** `azure-monitor-agent.service`
**Location:** `/home/wil/automation/agents/azure-monitor/azure_autonomous_agent.py`
**Interval:** Every 5 minutes
**Database:** None (stateless monitoring)

**Automated Checks:**
1. SSH connectivity test
2. Service health (ThingsBoard, PostgreSQL, Syncthing)
3. Data sync status (record count comparison)
4. Backup verification
5. Email alerts on failures (via azure-alert MCP server)

**Alert Thresholds:**
- Disk usage > 85% → Warning email
- Disk usage > 90% → Critical email
- Service down → Immediate email
- Sync gap > 10M records → Critical email
- Backup age > 36 hours → Warning email

**Alert Routing:**
- **Recipient:** w.aroca@insaing.com
- **Server:** azure-alert MCP server
- **Rate limiting:** 1 email per issue per hour (avoid spam)

### Integration with Orchestrator

The Azure monitor agent integrates with the Autonomous Task Orchestrator:
- Reports health status to orchestrator
- Can trigger orchestrator escalation for critical issues
- Shares monitoring data via shared database
- Coordinates with other agents (storage, network, performance)

---

## Connection Details

### SSH Access
```yaml
Host: 100.107.50.52 (azure-vm-thingsboard)
Port: 2222
User: sysadmin
Auth: Key-based (no password)
Key: ~/.ssh/azure_vm_key
VPN: Tailscale (100.107.50.52)
Direct IP: 172.208.66.188 (via Tailscale)
```

### Network
```yaml
Tailscale Status: Active
Connection Type: Direct (not relayed)
Latency: ~40ms average
Bandwidth: TX: 75MB, RX: 66MB
Last seen: Active now
```

### Services
```yaml
ThingsBoard:
  Port: 8080 (HTTP), 1883 (MQTT), 5683 (CoAP)
  Config: /opt/thingsboard/conf/thingsboard.yml
  Logs: journalctl -u thingsboard
  Data: /opt/thingsboard/data

PostgreSQL:
  Port: 5432 (local only)
  Database: thingsboard
  Config: /etc/postgresql/*/main/postgresql.conf
  Data: /var/lib/postgresql

Syncthing:
  Port: 22000 (sync), 8384 (web UI)
  User: syncthing@sysadmin
  Config: ~/.config/syncthing
  Folders: /opt/thingsboard/backups → iac1
```

---

## Troubleshooting Guide

### Common Issues

**Issue 1: "Health check failed - no response"**
- **Cause:** Protocol mismatch (MCP SDK vs legacy agent)
- **Fix:** Use slash commands instead of MCP tools
- **Status:** Fixed Nov 16, 2025 (direct SSH in agent)

**Issue 2: ThingsBoard service keeps restarting**
- **Check:** Memory usage → `/azure-services thingsboard`
- **Check:** Logs → `/azure-logs thingsboard 100`
- **Common cause:** OutOfMemoryError (increase heap size)
- **Fix:** Edit `/opt/thingsboard/conf/thingsboard.conf`

**Issue 3: Data sync gap increasing**
- **Check:** Syncthing status → `/azure-sync`
- **Check:** Network → `ping 100.107.50.52`
- **Check:** Disk space on iac1 → `df -h /mnt/insa-storage`
- **Fix:** Restart Syncthing on both servers

**Issue 4: Disk usage critical (>90%)**
- **Check:** What's using space → `/azure-disk`
- **Cleanup options:**
  1. Archive old logs: `/opt/thingsboard/logs`
  2. Vacuum journal: `journalctl --vacuum-time=30d`
  3. Remove old backups (already synced to iac1)
- **Escalate:** To storage-management agent if automated cleanup needed

**Issue 5: PostgreSQL connection errors**
- **Check:** Service status → `/azure-services postgresql`
- **Check:** Connection count → Too many connections?
- **Check:** Disk space → Database full?
- **Fix:** Restart PostgreSQL, increase max_connections if needed

---

## Security & Safety

### READ-ONLY Operations
All slash commands and MCP tools are **READ-ONLY**. They cannot:
- Modify service configurations
- Restart services
- Delete files
- Change permissions
- Alter database data

### Write Operations (Require Manual Action)
To make changes on Azure VM:
1. SSH manually: `ssh -p 2222 sysadmin@100.107.50.52`
2. Use appropriate sudo commands
3. Or escalate to autonomous orchestrator for authorized actions

### Production Safety
- Azure VM is **PRODUCTION ThingsBoard server**
- Handles live IoT data from 100+ devices
- Downtime affects customer visibility
- All changes require careful planning
- Test changes on iac1 first when possible

---

## Performance Metrics

### Response Times
- SSH connection: ~500ms
- Health check: ~2 seconds
- Service status: ~3 seconds
- Full report: ~15 seconds
- Log retrieval: ~5 seconds (varies by log size)

### Resource Usage (iac1)
- MCP server: ~15 MB memory
- Autonomous agent: ~40 MB memory
- Slash commands: Negligible (spawn SSH, exit)
- Total overhead: <100 MB

### Monitoring Frequency
- Autonomous agent: Every 5 minutes
- User commands: On-demand
- Alert checking: Continuous (part of agent cycle)
- Sync verification: Every 5 minutes

---

## Integration Points

### With Other INSA Systems

**Autonomous Task Orchestrator:**
- Receives health alerts from Azure monitor agent
- Can trigger automated fixes for known issues
- Escalates complex problems to human (w.aroca@insaing.com)
- Shares system knowledge via RAG

**Storage Management Agent:**
- Coordinates disk cleanup on Azure VM
- Manages backup retention policies
- Ensures sync targets have space on iac1
- Archives old data as needed

**Network Management Agent:**
- Monitors Tailscale VPN connectivity
- Tracks network latency and bandwidth
- Alerts on connection degradation
- Can restart VPN if needed

**Platform Admin MCP:**
- Provides cross-platform health view
- Aggregates Azure VM + iac1 status
- Triggers coordinated actions across servers
- Dashboard integration

---

## Best Practices

### When to Use This Skill

✅ **DO use for:**
- Checking Azure VM health status
- Troubleshooting service issues
- Monitoring data sync progress
- Analyzing logs for errors
- Verifying backup status
- Investigating performance issues

❌ **DON'T use for:**
- Making configuration changes (use manual SSH)
- Restarting services (requires authorization)
- Emergency fixes (escalate to orchestrator)
- Historical data analysis (use iac1 local DB)

### Monitoring Workflow

**Daily:**
1. Review azure-monitor-agent logs for alerts
2. Check email for critical notifications
3. Verify sync gap is reasonable (<1M records)

**Weekly:**
1. Run `/azure-disk` to check disk growth trends
2. Review service restart counts
3. Analyze error patterns in logs

**Monthly:**
1. Review backup retention (30-day policy)
2. Check PostgreSQL database sizes
3. Verify Syncthing folder sync status
4. Archive old logs if disk space low

---

## Future Enhancements

### Phase 2 (Planned)
- Predictive alerting (trend analysis)
- Automated disk cleanup (with approval)
- Service auto-restart (for known safe cases)
- Performance trend dashboards (Grafana)

### Phase 3 (Future)
- ML-based anomaly detection
- Automatic scaling recommendations
- Self-healing for common issues
- Integration with Azure Portal monitoring

---

**Last Updated:** November 16, 2025
**Version:** 2.0 (Hybrid MCP + Slash Commands)
**Status:** Production Ready
**Maintainer:** INSA Automation Corp
