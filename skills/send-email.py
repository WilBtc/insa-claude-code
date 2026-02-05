#!/usr/bin/env python3
"""
INSA Email Sending Utility
Sends emails via configured SMTP relay (Google Workspace or local postfix)
"""

import smtplib
import ssl
import json
import argparse
import os
import sys
from email.mime.multipart import MIMEMultipart
from email.mime.text import MIMEText
from email.mime.base import MIMEBase
from email import encoders
from pathlib import Path

CONFIG_FILE = Path.home() / ".claude" / "skills" / "email-config.json"
DEFAULT_CONFIG = {
    "smtp_server": "smtp-relay.gmail.com",
    "smtp_port": 587,
    "use_tls": True,
    "from_addr": "noreply@insa-automation.com",
    "default_to": "w.aroca@insaing.com",
    "username": "",
    "password": ""
}

def load_config():
    """Load SMTP configuration from file or return defaults."""
    if CONFIG_FILE.exists():
        with open(CONFIG_FILE) as f:
            config = json.load(f)
            # Merge with defaults for any missing keys
            return {**DEFAULT_CONFIG, **config}
    return DEFAULT_CONFIG

def save_config(config):
    """Save SMTP configuration to file."""
    CONFIG_FILE.parent.mkdir(parents=True, exist_ok=True)
    with open(CONFIG_FILE, 'w') as f:
        json.dump(config, f, indent=2)
    os.chmod(CONFIG_FILE, 0o600)  # Secure the config file
    print(f"Configuration saved to {CONFIG_FILE}")

def html_to_plain(html):
    """Convert HTML to plain text fallback."""
    import re
    # Remove HTML tags
    text = re.sub(r'<[^>]+>', '', html)
    # Clean up whitespace
    text = re.sub(r'\s+', ' ', text)
    text = text.strip()
    return text[:500] + "..." if len(text) > 500 else text

def send_email(to_addr, subject, body=None, html_file=None, attachments=None, config=None):
    """Send an email via SMTP."""
    if config is None:
        config = load_config()

    # Determine content
    html_content = None
    plain_content = body or ""

    if html_file:
        with open(html_file, 'r') as f:
            html_content = f.read()
        if not plain_content:
            plain_content = html_to_plain(html_content)

    # Create message
    if html_content:
        msg = MIMEMultipart('alternative')
        msg.attach(MIMEText(plain_content, 'plain'))
        msg.attach(MIMEText(html_content, 'html'))
    else:
        msg = MIMEMultipart()
        msg.attach(MIMEText(plain_content, 'plain'))

    msg['From'] = config['from_addr']
    msg['To'] = to_addr
    msg['Subject'] = subject

    # Add attachments
    if attachments:
        for filepath in attachments:
            if os.path.exists(filepath):
                filename = os.path.basename(filepath)
                with open(filepath, 'rb') as f:
                    part = MIMEBase('application', 'octet-stream')
                    part.set_payload(f.read())
                    encoders.encode_base64(part)
                    part.add_header('Content-Disposition', f'attachment; filename="{filename}"')
                    msg.attach(part)
                print(f"Attached: {filename}")

    # Send email
    try:
        if config.get('use_tls', True) and config['smtp_port'] == 587:
            # TLS on port 587
            server = smtplib.SMTP(config['smtp_server'], config['smtp_port'])
            server.ehlo()
            # Allow self-signed certs for localhost
            ctx = ssl.create_default_context()
            if config['smtp_server'] in ('localhost', '127.0.0.1'):
                ctx.check_hostname = False
                ctx.verify_mode = ssl.CERT_NONE
            server.starttls(context=ctx)
            server.ehlo()
            if config.get('username') and config.get('password'):
                server.login(config['username'], config['password'])
        elif config['smtp_port'] == 465:
            # SSL on port 465
            context = ssl.create_default_context()
            server = smtplib.SMTP_SSL(config['smtp_server'], config['smtp_port'], context=context)
            if config.get('username') and config.get('password'):
                server.login(config['username'], config['password'])
        else:
            # Plain SMTP (localhost)
            server = smtplib.SMTP(config['smtp_server'], config['smtp_port'])

        server.sendmail(config['from_addr'], to_addr, msg.as_string())
        server.quit()
        print(f"✅ Email sent successfully to {to_addr}")
        return True

    except smtplib.SMTPAuthenticationError as e:
        print(f"❌ Authentication failed: {e}")
        print("   Check username and app password in config")
        return False
    except smtplib.SMTPRecipientsRefused as e:
        print(f"❌ Recipient refused: {e}")
        return False
    except Exception as e:
        print(f"❌ Error sending email: {e}")
        return False

def configure_smtp():
    """Interactive SMTP configuration."""
    print("\n📧 INSA Email Configuration\n")

    config = load_config()

    print("Current configuration:")
    print(f"  SMTP Server: {config['smtp_server']}")
    print(f"  SMTP Port: {config['smtp_port']}")
    print(f"  From Address: {config['from_addr']}")
    print(f"  Username: {config['username'] or '(not set)'}")
    print(f"  Password: {'****' if config['password'] else '(not set)'}")
    print()

    # Get new values
    server = input(f"SMTP Server [{config['smtp_server']}]: ").strip()
    if server:
        config['smtp_server'] = server

    port = input(f"SMTP Port [{config['smtp_port']}]: ").strip()
    if port:
        config['smtp_port'] = int(port)

    from_addr = input(f"From Address [{config['from_addr']}]: ").strip()
    if from_addr:
        config['from_addr'] = from_addr

    username = input(f"Username (email) [{config['username']}]: ").strip()
    if username:
        config['username'] = username

    password = input("App Password (leave blank to keep current): ").strip()
    if password:
        config['password'] = password

    config['use_tls'] = config['smtp_port'] in [587, 465]

    save_config(config)
    print("\n✅ Configuration saved!")

    # Test connection
    test = input("\nSend test email? [y/N]: ").strip().lower()
    if test == 'y':
        to = input(f"Test recipient [{config['default_to']}]: ").strip() or config['default_to']
        send_email(to, "INSA Email Test", "This is a test email from the INSA email system.", config=config)

def main():
    parser = argparse.ArgumentParser(description='INSA Email Sending Utility')
    parser.add_argument('--to', '-t', help='Recipient email address')
    parser.add_argument('--subject', '-s', help='Email subject')
    parser.add_argument('--body', '-b', help='Plain text body')
    parser.add_argument('--html-file', '-f', help='HTML file to send as email body')
    parser.add_argument('--attach', '-a', action='append', help='File to attach (can use multiple times)')
    parser.add_argument('--configure', '-c', action='store_true', help='Configure SMTP settings')
    parser.add_argument('--test', action='store_true', help='Send a test email')

    args = parser.parse_args()

    if args.configure:
        configure_smtp()
        return

    config = load_config()

    if args.test:
        to = args.to or config['default_to']
        send_email(to, "INSA Email Test", "This is a test email from the INSA email system.", config=config)
        return

    # Validate required arguments
    if not args.subject:
        print("❌ Error: --subject is required")
        sys.exit(1)

    if not args.body and not args.html_file:
        print("❌ Error: Either --body or --html-file is required")
        sys.exit(1)

    to = args.to or config['default_to']
    success = send_email(
        to_addr=to,
        subject=args.subject,
        body=args.body,
        html_file=args.html_file,
        attachments=args.attach,
        config=config
    )

    sys.exit(0 if success else 1)

if __name__ == '__main__':
    main()
