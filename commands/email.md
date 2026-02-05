---
name: email
description: Send emails via INSA SMTP system. Supports HTML files, plain text, and attachments.
arguments:
  - name: to
    description: Recipient email address (defaults to w.aroca@insaing.com)
    required: false
  - name: subject
    description: Email subject line
    required: false
  - name: file
    description: Path to HTML file to send as email body
    required: false
---

# Email Sending Skill

You are helping the user send an email via the INSA SMTP system.

## Configuration

The email system uses:
- **SMTP Server**: Google Workspace SMTP relay (smtp-relay.gmail.com:587)
- **Default From**: noreply@insa-automation.com
- **Default To**: w.aroca@insaing.com
- **Config File**: ~/.claude/skills/email-config.json

## Instructions

1. First, check if SMTP is configured by reading `~/.claude/skills/email-config.json`

2. If not configured, ask the user for:
   - SMTP server (default: smtp-relay.gmail.com)
   - SMTP port (default: 587)
   - Username (email address)
   - App password (for Google accounts)

3. To send an email, use the Python script at `~/.claude/skills/send-email.py`:

```bash
python3 ~/.claude/skills/send-email.py \
  --to "recipient@example.com" \
  --subject "Subject Line" \
  --body "Plain text body" \
  # OR
  --html-file "/path/to/file.html"
```

4. For HTML emails, the script will:
   - Read the HTML file
   - Create a multipart email with plain text fallback
   - Send via configured SMTP

5. Report success or failure to the user with any relevant log info.

## Arguments Handling

- If `$ARGUMENTS.to` is provided, use it as recipient
- If `$ARGUMENTS.subject` is provided, use it as subject
- If `$ARGUMENTS.file` is provided, send that HTML file as the email body
- If arguments are missing, ask the user interactively

## Quick Examples

Send HTML pitch deck:
```
/email --to w.aroca@insaing.com --subject "Pitch Deck" --file /home/wil/pitch-decks/my-pitch.html
```

Send to default recipient:
```
/email --subject "Quick Update" --file /path/to/email.html
```
