#!/usr/bin/env node
/**
 * INSA Email Skill
 *
 * Claude Code skill for sending emails via INSA SMTP.
 * Uses insa-smtp binary for direct MX delivery - no third-party auth required.
 *
 * @version 1.0.0
 * @author INSA Automation
 */

const { execSync, spawn } = require('child_process');
const path = require('path');
const fs = require('fs');

const INSA_SMTP_BIN = '/usr/local/bin/insa-smtp';
const DEFAULT_FROM = 'noreply@insa-automation.com';

class InsaEmailSkill {
    constructor() {
        this.bin = INSA_SMTP_BIN;
        this.defaultFrom = DEFAULT_FROM;
    }

    /**
     * Check if insa-smtp is available
     */
    isAvailable() {
        try {
            execSync(`${this.bin} --help`, { encoding: 'utf8', stdio: 'pipe' });
            return true;
        } catch {
            return false;
        }
    }

    /**
     * Resolve MX records for a domain
     * @param {string} domain - Domain to check
     * @returns {Object} MX records result
     */
    mx(domain) {
        try {
            const output = execSync(`${this.bin} mx ${domain}`, {
                encoding: 'utf8',
                timeout: 30000,
            });
            return { success: true, output: output.trim() };
        } catch (error) {
            return { success: false, error: error.message };
        }
    }

    /**
     * Send a test email
     * @param {string} to - Recipient email
     * @param {string} subject - Email subject (optional)
     * @param {string} body - Email body (optional)
     * @returns {Object} Send result
     */
    test(to, subject = 'INSA SMTP Test', body = 'This is a test email from INSA SMTP.') {
        try {
            const output = execSync(
                `${this.bin} test --to "${to}" --subject "${subject}" --body "${body}"`,
                { encoding: 'utf8', timeout: 60000 }
            );
            return { success: true, output: output.trim() };
        } catch (error) {
            return { success: false, error: error.message, stderr: error.stderr };
        }
    }

    /**
     * Send email with optional attachments
     * @param {Object} options - Email options
     * @param {string} options.to - Recipient email
     * @param {string} options.subject - Email subject
     * @param {string} options.body - Email body
     * @param {string[]} options.attachments - Array of file paths to attach
     * @param {string} options.from - From address (optional)
     * @returns {Object} Send result
     */
    send({ to, subject, body, attachments = [], from = DEFAULT_FROM }) {
        try {
            let cmd = `${this.bin} send --to "${to}" --subject "${subject}" --body "${body}" --from "${from}"`;

            for (const file of attachments) {
                if (fs.existsSync(file)) {
                    cmd += ` --attach "${file}"`;
                }
            }

            const output = execSync(cmd, {
                encoding: 'utf8',
                timeout: 120000,
            });
            return { success: true, output: output.trim(), to, subject, attachments: attachments.length };
        } catch (error) {
            return { success: false, error: error.message, stderr: error.stderr };
        }
    }

    /**
     * Quick send - minimal arguments
     * @param {string} to - Recipient
     * @param {string} subject - Subject
     * @param {string} body - Body text or @filepath to read from file
     * @returns {Object} Send result
     */
    quick(to, subject, body) {
        try {
            const output = execSync(
                `${this.bin} quick "${to}" "${subject}" "${body}"`,
                { encoding: 'utf8', timeout: 60000 }
            );
            return { success: true, output: output.trim() };
        } catch (error) {
            return { success: false, error: error.message };
        }
    }

    /**
     * Send pitch deck(s) to recipient
     * @param {string} to - Recipient email
     * @param {string[]} deckPaths - Array of pitch deck file paths
     * @param {string} subject - Email subject
     * @param {string} body - Email body
     * @returns {Object} Send result
     */
    sendPitchDecks(to, deckPaths, subject = 'INSA Pitch Decks', body = null) {
        const defaultBody = `Here are the requested pitch decks from INSA Automation.

Each deck is in Slidev markdown format. To view:
  npx slidev <deck-name>.md

To export to PDF:
  npx slidev export <deck-name>.md

Best regards,
INSA Automation`;

        return this.send({
            to,
            subject,
            body: body || defaultBody,
            attachments: deckPaths,
        });
    }

    /**
     * Send all sector pitch decks
     * @param {string} to - Recipient email
     * @returns {Object} Send result
     */
    sendAllSectorDecks(to) {
        const deckDir = '/home/wil/insa-pitch-decks';
        const decks = [
            'insa-vpn-defense.md',
            'insa-vpn-ot-ics.md',
            'insa-vpn-financial.md',
            'insa-vpn-healthcare.md',
            'insa-vpn-mssp.md',
        ].map(d => path.join(deckDir, d)).filter(fs.existsSync);

        return this.sendPitchDecks(
            to,
            decks,
            'INSA VPN - Sector Pitch Decks (5 Decks)',
            `Here are the 5 sector-specific pitch decks for INSA VPN:

1. Defense & Government - CNSA 2.0, CMMC 2.0, Zero Trust
2. OT/ICS & Critical Infrastructure - IEC 62443 SL3, NERC CIP
3. Financial Services - DORA, PCI DSS 4.0, PQC
4. Healthcare & Life Sciences - HIPAA 2025, FDA compliance
5. MSSP & Service Providers - Multi-tenant, API-first

Each deck is in Slidev markdown format.

Key capabilities highlighted:
- ML-KEM-1024 post-quantum cryptography (FIPS 203)
- Hybrid KEM (X25519 + ML-KEM) for defense-in-depth
- AES-256-GCM + SHA-384 (CNSA 2.0 compliant)
- Zero Trust architecture with ACL/RBAC
- Automatic failover and auto-healing

Generated: ${new Date().toISOString()}

INSA Automation
noreply@insa-automation.com`
        );
    }

    /**
     * Get skill summary for display
     */
    summary() {
        return {
            name: 'INSA Email',
            version: '1.0.0',
            binary: this.bin,
            available: this.isAvailable(),
            defaultFrom: this.defaultFrom,
            capabilities: [
                'Direct MX delivery (no third-party auth)',
                'Attachment support',
                'Pitch deck distribution',
                'MX record lookup',
            ],
        };
    }
}

// CLI interface
if (require.main === module) {
    const args = process.argv.slice(2);
    const cmd = args[0] || 'help';
    const email = new InsaEmailSkill();

    const commands = {
        'status': () => console.log(JSON.stringify(email.summary(), null, 2)),
        'mx': () => {
            const domain = args[1] || 'insaing.com';
            console.log(JSON.stringify(email.mx(domain), null, 2));
        },
        'test': () => {
            const to = args[1] || 'w.aroca@insaing.com';
            console.log(JSON.stringify(email.test(to), null, 2));
        },
        'send': () => {
            const to = args[1];
            const subject = args[2];
            const body = args[3];
            const attachments = args.slice(4);
            if (!to || !subject || !body) {
                console.log('Usage: send <to> <subject> <body> [attachments...]');
                return;
            }
            console.log(JSON.stringify(email.send({ to, subject, body, attachments }), null, 2));
        },
        'pitch-decks': () => {
            const to = args[1] || 'w.aroca@insaing.com';
            console.log(JSON.stringify(email.sendAllSectorDecks(to), null, 2));
        },
        'help': () => {
            console.log(`INSA Email Skill

Commands:
  status              Show skill status
  mx <domain>         Check MX records
  test [to]           Send test email
  send <to> <subj> <body> [files...]  Send email
  pitch-decks [to]    Send all sector pitch decks
  help                Show this help

Examples:
  node index.cjs test w.aroca@insaing.com
  node index.cjs mx insaing.com
  node index.cjs send user@example.com "Subject" "Body" file1.md file2.pdf
  node index.cjs pitch-decks w.aroca@insaing.com
`);
        },
    };

    const handler = commands[cmd] || commands['help'];
    handler();
}

module.exports = InsaEmailSkill;
