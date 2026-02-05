# Bitrix24 Calendar Management Skill
**Automate calendar operations, meeting scheduling, and availability management**

## Overview

This skill enables intelligent calendar management in Bitrix24 for CEO, security engineers, and development teams. Automates meeting scheduling, availability checking, and calendar synchronization.

## Capabilities

1. **Meeting Scheduling** - Create/update calendar events with automatic conflict detection
2. **Availability Management** - Check user availability before scheduling
3. **Security Event Scheduling** - Schedule pentests, audits, and security reviews
4. **Development Planning** - Schedule sprint planning, retrospectives, code reviews
5. **Google Calendar Sync** - 2-way synchronization with Google Calendar
6. **Automatic Reminders** - Set up email/SMS reminders for important events

## When to Use This Skill

- User asks to "schedule a meeting" or "create calendar event"
- User asks to "check availability" for specific dates/times
- User mentions "pentest", "audit", "security review" + date
- User asks about "sprint planning" or "team meetings"
- User wants to "sync Google Calendar"

## Usage Examples

### Example 1: Schedule Security Pentest
**User Query**: "Schedule a pentest for November 20th at 2 PM"

**Execution**:
1. Check Wil's availability (user ID: 27) for Nov 20, 2-4 PM
2. If available:
   - Create calendar event:
     - Name: "Security Penetration Test"
     - From: 2025-11-20 14:00:00
     - To: 2025-11-20 16:00:00
     - Description: "Scheduled penetration testing for INSA infrastructure"
     - Location: "Remote (Zoom)"
     - Attendees: [27] (Wil Aroca)
     - Reminders: [24 hours, 1 hour]
3. Create Bitrix24 task: "Prepare pentest environment"
   - Assign to: Wil (ID: 27)
   - Deadline: 2025-11-19 (day before pentest)
   - Description: "Set up isolated test environment, backup configs"
4. Send confirmation email to w.aroca@insaing.com
5. Return calendar event URL for easy access

**Response**:
```
✅ Pentest scheduled successfully!

📅 Event Details:
- Date: November 20, 2025
- Time: 2:00 PM - 4:00 PM
- Location: Remote (Zoom)
- Reminders: 24 hours + 1 hour before

📋 Preparation Task Created:
- Task: "Prepare pentest environment"
- Due: November 19, 2025
- Status: Assigned to you

✉️ Confirmation email sent to w.aroca@insaing.com
```

---

### Example 2: Schedule Sprint Planning
**User Query**: "Schedule sprint planning for next Monday at 10 AM with the dev team"

**Execution**:
1. Calculate "next Monday" date
2. Check availability for Wil + dev team members (from Bitrix24 workgroup)
3. Create calendar event:
   - Name: "Sprint Planning - Development Team"
   - From: [Next Monday] 10:00:00
   - To: [Next Monday] 12:00:00 (2 hours for sprint planning)
   - Description: "Review backlog, plan next 2-week sprint, assign tasks"
   - Location: "Conference Room / Zoom"
   - Attendees: [All dev team members from workgroup]
   - Reminders: [2 days, 1 hour]
4. Create agenda in Bitrix24 Drive:
   - Folder: "Sprint Planning"
   - Document: "Sprint [Number] Planning Agenda.md"
5. Send calendar invites to all attendees

**Response**:
```
✅ Sprint Planning scheduled!

📅 Event Details:
- Date: November 18, 2025 (Next Monday)
- Time: 10:00 AM - 12:00 PM
- Attendees: 5 dev team members
- All attendees available ✓

📝 Agenda created: /drive/Sprint Planning/Sprint 24 Planning Agenda.md

✉️ Calendar invites sent to all attendees
```

---

### Example 3: Check Availability
**User Query**: "Am I available for a meeting on November 15th at 3 PM?"

**Execution**:
1. Use `bitrix24_get_user_availability` tool
2. Query calendar for Wil (user ID: 27)
3. Check time slot: 2025-11-15 15:00:00 to 2025-11-15 16:00:00
4. Return availability status with conflicting events if any

**Response**:
```
❌ Not available - Conflict detected

📅 November 15, 2025 at 3:00 PM:
- Existing Event: "Weekly Security Review"
- Time: 3:00 PM - 4:00 PM
- Participants: Security Team

💡 Available alternative slots:
- November 15 at 2:00 PM (1 hour before)
- November 15 at 4:30 PM (after current meeting)
- November 16 at 3:00 PM (same time, next day)
```

---

### Example 4: Create IEC 62443 Audit Event
**User Query**: "Schedule IEC 62443 compliance audit for December 5th, invite security team"

**Execution**:
1. Create calendar event with compliance context:
   - Name: "IEC 62443 Compliance Audit"
   - From: 2025-12-05 09:00:00
   - To: 2025-12-05 17:00:00 (full day audit)
   - Description: "Annual IEC 62443 compliance audit for industrial automation systems. Review FR/SR compliance, security zones, and asset inventory."
   - Location: "On-site + Remote (hybrid)"
   - Attendees: [Security workgroup members from Bitrix24]
   - Reminders: [1 week, 3 days, 1 day]
2. Create preparation tasks in Bitrix24:
   - Task 1: "Prepare asset inventory report" (Due: Nov 28)
   - Task 2: "Review security zone documentation" (Due: Nov 30)
   - Task 3: "Compile FR/SR compliance evidence" (Due: Dec 2)
3. Create Drive folder: "/Security/Audits/IEC 62443 - Dec 2025/"
4. Send detailed prep email to security team

**Response**:
```
✅ IEC 62443 Audit scheduled!

📅 Event Details:
- Date: December 5, 2025
- Time: 9:00 AM - 5:00 PM (Full Day)
- Attendees: 3 security team members
- Format: Hybrid (on-site + remote)

📋 Preparation Tasks Created:
1. Asset inventory report (Due: Nov 28)
2. Security zone documentation (Due: Nov 30)
3. FR/SR compliance evidence (Due: Dec 2)

📁 Audit folder created: /Security/Audits/IEC 62443 - Dec 2025/

✉️ Detailed preparation email sent to team
```

---

## Tools Used

This skill leverages the following Bitrix24 MCP tools:

### Calendar Tools (7 tools)
1. `bitrix24_list_calendar_events` - List events with filters
2. `bitrix24_get_calendar_event` - Get event details
3. `bitrix24_create_calendar_event` - Create new event
4. `bitrix24_update_calendar_event` - Update existing event
5. `bitrix24_delete_calendar_event` - Delete event
6. `bitrix24_get_user_availability` - Check availability
7. `bitrix24_invite_attendees` - Invite users to event

### Supporting Tools
- `bitrix24_list_users` - Get user IDs for attendees
- `bitrix24_create_task` - Create preparation tasks
- `bitrix24_create_drive_folder` - Create event documentation folders
- `bitrix24_send_email` - Send confirmation emails

## Execution Workflow

When user requests calendar operation:

1. **Parse Request**
   - Extract date/time
   - Identify event type (meeting, audit, sprint, etc.)
   - Identify attendees (names, roles, or workgroups)

2. **Check Availability**
   - Use `bitrix24_get_user_availability` for all attendees
   - Suggest alternatives if conflicts detected

3. **Create Event**
   - Use `bitrix24_create_calendar_event` with full details
   - Set appropriate reminders based on event importance:
     - Security events: 1 week, 3 days, 1 day
     - Regular meetings: 1 day, 1 hour
     - Urgent: 1 hour, 15 minutes

4. **Create Supporting Items**
   - Preparation tasks (for audits, pentests)
   - Agenda documents (for planning meetings)
   - Folders for documentation

5. **Send Notifications**
   - Calendar invites to all attendees
   - Confirmation email to organizer
   - Reminders as configured

6. **Return Summary**
   - Event details
   - Attendee confirmation
   - Related tasks/documents created

## Smart Features

### Automatic Event Type Detection
- **Pentest/Audit** keywords → Create security event + preparation tasks
- **Sprint Planning** keywords → Create dev event + agenda document
- **Review/Retrospective** keywords → Create team event + feedback form
- **Meeting** keywords → Create standard event

### Intelligent Scheduling
- Avoid scheduling during:
  - Lunch hours (12 PM - 1 PM)
  - Early morning (before 8 AM) or late evening (after 6 PM)
  - Weekends (suggest Monday instead)
- Prefer:
  - Morning slots (9-11 AM) for important meetings
  - Afternoon slots (2-4 PM) for collaborative work
  - Friday afternoons for retrospectives

### Automatic Reminder Configuration
- **1 month+ future**: Weekly reminder starting 1 month before
- **1-4 weeks future**: 1 week, 3 days, 1 day reminders
- **<1 week future**: 1 day, 1 hour reminders
- **Same day**: 1 hour, 15 minutes reminders

## Integration Points

### Google Calendar Sync (via n8n)
When creating Bitrix24 events, automatically:
1. Sync to Google Calendar (w.aroca@insaing.com)
2. 2-way sync: Updates in either calendar reflect in both
3. Maintain single source of truth

### DefectDojo Integration
For security events (pentest, audit):
1. Check DefectDojo for open findings
2. Include finding summary in event description
3. Create remediation tasks linked to calendar event

### Workgroup Integration
For team events:
1. Auto-invite all workgroup members
2. Create event in workgroup calendar
3. Link to workgroup tasks/projects

## Regional Considerations

### Colombia 🇨🇴
- Use 24-hour time format
- Spanish event titles/descriptions
- Colombian holidays: Don't schedule on:
  - Independence Day (July 20)
  - Battle of Boyacá (August 7)
  - All Colombian public holidays

### United States 🇺🇸
- Use 12-hour time format (AM/PM)
- English event titles/descriptions
- US holidays: Don't schedule on:
  - Thanksgiving (4th Thursday of November)
  - Independence Day (July 4)
  - Major US federal holidays

## Error Handling

### Conflict Detection
If scheduling conflict:
1. Show conflicting event details
2. Suggest 3 alternative time slots:
   - Same day, different time
   - Next day, same time
   - Next week, same day/time
3. Ask user to choose or provide custom time

### Availability Issues
If key attendee unavailable:
1. List unavailable attendees
2. Suggest proceeding without them OR
3. Suggest alternative time when all available

### Invalid Dates
If date/time parsing fails:
1. Request clarification
2. Show expected format: "YYYY-MM-DD HH:MM"
3. Offer to schedule for "next business day" or "next week"

## Best Practices

1. **Always check availability** before creating events
2. **Set appropriate reminders** based on event importance
3. **Create supporting tasks** for events requiring preparation
4. **Use clear, descriptive titles** (include purpose + participants)
5. **Add detailed descriptions** (agenda, objectives, prep requirements)
6. **Respect working hours** (8 AM - 6 PM default)
7. **Avoid back-to-back meetings** (leave 15-min buffer)
8. **Send confirmations** to all participants

## Success Criteria

Event successfully scheduled when:
- ✅ Calendar event created in Bitrix24
- ✅ All attendees invited
- ✅ No scheduling conflicts
- ✅ Reminders configured
- ✅ Confirmation email sent
- ✅ Related tasks/documents created (if applicable)

## Common Patterns

### Pattern 1: Security Event (Pentest/Audit)
```
User: "Schedule pentest for Dec 10"
→ Create 2-4 hour event
→ Create preparation tasks (due 1 day before)
→ Create documentation folder
→ Invite security team
→ Set multiple reminders (1 week, 3 days, 1 day)
```

### Pattern 2: Sprint Planning
```
User: "Schedule sprint planning next Monday"
→ Calculate next Monday date
→ Create 2-hour event (10 AM - 12 PM)
→ Create agenda document
→ Invite dev workgroup
→ Set reminders (2 days, 1 hour)
```

### Pattern 3: Quick Meeting
```
User: "Meeting with Juan tomorrow at 3 PM"
→ Calculate tomorrow's date
→ Create 1-hour event (3 PM - 4 PM)
→ Invite Juan (j.casas@insaing.com)
→ Set reminder (1 hour before)
```

---

**Version**: 1.0
**Created**: November 14, 2025
**For**: Wil Aroca (CEO/Lead Dev/Security Engineer)
**Company**: INSA Automation Corp / INSA Ingeniería SAS
