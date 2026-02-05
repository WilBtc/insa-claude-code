# INSA Email Skill

**Self-hosted email delivery via INSA SMTP - no third-party auth required**

## Quick Reference

### CLI Commands
```bash
# Check MX records
insa-smtp mx insaing.com

# Send test email
insa-smtp test --to w.aroca@insaing.com

# Send with attachments
insa-smtp send --to user@example.com --subject "Subject" --body "Body" \
  --attach file1.md --attach file2.pdf

# Quick send
insa-smtp quick user@example.com "Subject" "Body text"
```

### JavaScript Skill API
```javascript
const InsaEmail = require('~/.claude/skills/insa-email/index.cjs');
const email = new InsaEmail();

// Check status
email.summary();

// Check MX records
email.mx('insaing.com');

// Send test
email.test('user@example.com');

// Send with attachments
email.send({
    to: 'user@example.com',
    subject: 'Subject',
    body: 'Body text',
    attachments: ['/path/to/file1.md', '/path/to/file2.pdf'],
    from: 'sender@insa-automation.com'
});

// Send all sector pitch decks
email.sendAllSectorDecks('w.aroca@insaing.com');
```

## How It Works

INSA SMTP delivers email directly to destination MX servers:

1. Resolves MX records for recipient domain
2. Connects to MX server on port 25 with opportunistic TLS
3. Delivers email using SMTP protocol
4. No authentication with third parties required

## Requirements

- **Binary**: `/usr/local/bin/insa-smtp`
- **Network**: Outbound port 25 access to destination MX servers
- **DNS**: Ability to resolve MX records

## Limitations

- Google/Gmail may reject due to IP reputation (server not on their whitelist)
- Delivery depends on destination server policies
- No bounce handling (fire-and-forget)

## For Gmail Delivery

If Google rejects emails, options:
1. Configure SPF/DKIM records for insa-automation.com
2. Use Google Workspace SMTP relay with app password
3. Use SendGrid/Mailgun free tier as fallback

## Skill Commands

| Command | Description |
|---------|-------------|
| `status` | Show skill status |
| `mx <domain>` | Check MX records |
| `test [to]` | Send test email |
| `send` | Send with attachments |
| `pitch-decks [to]` | Send all sector pitch decks |
