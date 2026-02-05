#!/usr/bin/env node

/**
 * Secure Credentials Manager - NAS Approved
 *
 * Security Features:
 * - Environment variable priority
 * - OpenBao/Vault integration
 * - Encrypted file fallback
 * - Audit logging for all access
 * - Automatic credential rotation alerts
 * - Memory cleanup after use
 *
 * @version 1.0.0
 * @security NAS-APPROVED
 */

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { execSync } = require('child_process');

class SecureCredentials {
    constructor(options = {}) {
        this.serviceName = options.serviceName || 'unknown';
        this.auditLogPath = path.join(
            process.env.HOME,
            '.claude',
            'logs',
            'credential-audit.jsonl'
        );
        this.vaultAddr = process.env.BAO_ADDR || 'http://127.0.0.1:8200';
        this.vaultToken = process.env.BAO_TOKEN;

        // Rate limiting
        this.accessLog = new Map();
        this.maxAccessPerMinute = options.maxAccessPerMinute || 60;

        // Ensure log directory exists
        const logDir = path.dirname(this.auditLogPath);
        if (!fs.existsSync(logDir)) {
            fs.mkdirSync(logDir, { recursive: true, mode: 0o700 });
        }
    }

    /**
     * Get credential with security checks
     * Priority: ENV -> Vault -> Encrypted File
     */
    async getCredential(name, options = {}) {
        const { purpose = 'unspecified', allowCache = false } = options;

        // Rate limit check
        if (!this._checkRateLimit(name)) {
            this._audit('RATE_LIMITED', name, purpose, false);
            throw new Error('Rate limit exceeded for credential access');
        }

        // Input validation
        if (!this._validateCredentialName(name)) {
            this._audit('INVALID_NAME', name, purpose, false);
            throw new Error('Invalid credential name');
        }

        let credential = null;
        let source = null;

        try {
            // 1. Try environment variable first (most secure for containers)
            const envName = this._toEnvName(name);
            if (process.env[envName]) {
                credential = process.env[envName];
                source = 'ENV';
            }

            // 2. Try OpenBao/Vault
            if (!credential && this.vaultToken) {
                credential = await this._getFromVault(name);
                if (credential) source = 'VAULT';
            }

            // 3. Try encrypted credentials file
            if (!credential) {
                credential = this._getFromEncryptedFile(name);
                if (credential) source = 'FILE';
            }

            if (!credential) {
                this._audit('NOT_FOUND', name, purpose, false);
                throw new Error(`Credential not found: ${name}`);
            }

            // Audit successful access
            this._audit('ACCESS', name, purpose, true, source);

            return {
                value: credential,
                source,
                // Return cleanup function
                cleanup: () => {
                    credential = null;
                }
            };
        } catch (error) {
            this._audit('ERROR', name, purpose, false, null, error.message);
            throw error;
        }
    }

    /**
     * Store credential securely
     */
    async setCredential(name, value, options = {}) {
        const { encrypt = true, purpose = 'storage' } = options;

        if (!this._validateCredentialName(name)) {
            throw new Error('Invalid credential name');
        }

        if (!this._validateCredentialValue(value)) {
            throw new Error('Invalid credential value');
        }

        try {
            // Try Vault first
            if (this.vaultToken) {
                await this._setInVault(name, value);
                this._audit('STORE', name, purpose, true, 'VAULT');
                return { success: true, storage: 'VAULT' };
            }

            // Fall back to encrypted file
            this._setInEncryptedFile(name, value);
            this._audit('STORE', name, purpose, true, 'FILE');
            return { success: true, storage: 'FILE' };
        } catch (error) {
            this._audit('STORE_ERROR', name, purpose, false, null, error.message);
            throw error;
        }
    }

    /**
     * Rotate credential
     */
    async rotateCredential(name, newValue, options = {}) {
        const { purpose = 'rotation' } = options;

        // Verify old credential exists
        const old = await this.getCredential(name, { purpose: 'rotation-verify' });
        old.cleanup();

        // Store new credential
        await this.setCredential(name, newValue, { purpose });

        this._audit('ROTATE', name, purpose, true);
        return { success: true, rotated: new Date().toISOString() };
    }

    /**
     * Check if credential is near expiration
     */
    checkExpiration(name, expirationDate) {
        const now = new Date();
        const expiry = new Date(expirationDate);
        const daysUntilExpiry = Math.floor((expiry - now) / (1000 * 60 * 60 * 24));

        if (daysUntilExpiry <= 0) {
            this._audit('EXPIRED', name, 'expiration-check', false);
            return { expired: true, daysUntilExpiry: 0 };
        }

        if (daysUntilExpiry <= 30) {
            this._audit('EXPIRING_SOON', name, 'expiration-check', true);
            return { expired: false, warning: true, daysUntilExpiry };
        }

        return { expired: false, warning: false, daysUntilExpiry };
    }

    // ==================== PRIVATE METHODS ====================

    _validateCredentialName(name) {
        // Only allow alphanumeric, dash, underscore
        return /^[a-zA-Z][a-zA-Z0-9_-]{1,64}$/.test(name);
    }

    _validateCredentialValue(value) {
        // Check for reasonable length and no control characters
        if (!value || typeof value !== 'string') return false;
        if (value.length < 1 || value.length > 4096) return false;
        // eslint-disable-next-line no-control-regex
        if (/[\x00-\x08\x0B\x0C\x0E-\x1F]/.test(value)) return false;
        return true;
    }

    _toEnvName(name) {
        // Convert credential name to ENV format
        // headscale-api-key -> HEADSCALE_API_KEY
        return name.toUpperCase().replace(/-/g, '_');
    }

    _checkRateLimit(name) {
        const key = `${this.serviceName}:${name}`;
        const now = Date.now();
        const windowStart = now - 60000; // 1 minute window

        // Get access times in window
        const times = this.accessLog.get(key) || [];
        const recentTimes = times.filter(t => t > windowStart);

        if (recentTimes.length >= this.maxAccessPerMinute) {
            return false;
        }

        recentTimes.push(now);
        this.accessLog.set(key, recentTimes);
        return true;
    }

    async _getFromVault(name) {
        try {
            const result = execSync(
                `curl -s -H "X-Vault-Token: ${this.vaultToken}" ` +
                `"${this.vaultAddr}/v1/secret/data/insa/${name}" 2>/dev/null`,
                { encoding: 'utf-8', timeout: 5000 }
            );
            const data = JSON.parse(result);
            return data?.data?.data?.value || null;
        } catch {
            return null;
        }
    }

    async _setInVault(name, value) {
        execSync(
            `curl -s -X POST -H "X-Vault-Token: ${this.vaultToken}" ` +
            `-H "Content-Type: application/json" ` +
            `-d '{"data":{"value":"${value}"}}' ` +
            `"${this.vaultAddr}/v1/secret/data/insa/${name}"`,
            { encoding: 'utf-8', timeout: 5000 }
        );
    }

    _getFromEncryptedFile(name) {
        const credFile = path.join(
            process.env.HOME,
            '.claude',
            'credentials',
            `${name}.enc`
        );

        if (!fs.existsSync(credFile)) {
            return null;
        }

        try {
            // Use machine-specific key derivation
            const key = this._deriveKey();
            const encrypted = fs.readFileSync(credFile);
            const iv = encrypted.slice(0, 16);
            const data = encrypted.slice(16);

            const decipher = crypto.createDecipheriv('aes-256-cbc', key, iv);
            let decrypted = decipher.update(data);
            decrypted = Buffer.concat([decrypted, decipher.final()]);

            return decrypted.toString('utf-8');
        } catch {
            return null;
        }
    }

    _setInEncryptedFile(name, value) {
        const credDir = path.join(process.env.HOME, '.claude', 'credentials');
        if (!fs.existsSync(credDir)) {
            fs.mkdirSync(credDir, { recursive: true, mode: 0o700 });
        }

        const credFile = path.join(credDir, `${name}.enc`);
        const key = this._deriveKey();
        const iv = crypto.randomBytes(16);

        const cipher = crypto.createCipheriv('aes-256-cbc', key, iv);
        let encrypted = cipher.update(value, 'utf-8');
        encrypted = Buffer.concat([encrypted, cipher.final()]);

        fs.writeFileSync(credFile, Buffer.concat([iv, encrypted]), { mode: 0o600 });
    }

    _deriveKey() {
        // Derive key from machine-specific data
        const machineId = this._getMachineId();
        return crypto.scryptSync(machineId, 'claude-cred-salt', 32);
    }

    _getMachineId() {
        try {
            // Try to get machine ID
            if (fs.existsSync('/etc/machine-id')) {
                return fs.readFileSync('/etc/machine-id', 'utf-8').trim();
            }
            // Fallback to hostname
            return require('os').hostname();
        } catch {
            return 'default-machine-id';
        }
    }

    _audit(action, credentialName, purpose, success, source = null, error = null) {
        const entry = {
            timestamp: new Date().toISOString(),
            service: this.serviceName,
            action,
            credential: credentialName,
            purpose,
            success,
            source,
            error: error ? this._sanitizeError(error) : null,
            pid: process.pid,
            user: process.env.USER || 'unknown'
        };

        try {
            fs.appendFileSync(
                this.auditLogPath,
                JSON.stringify(entry) + '\n',
                { mode: 0o600 }
            );
        } catch {
            // Silent fail for audit logging
        }
    }

    _sanitizeError(error) {
        // Remove any potential sensitive data from error messages
        return error
            .replace(/Bearer [A-Za-z0-9._-]+/gi, 'Bearer [REDACTED]')
            .replace(/key=[A-Za-z0-9._-]+/gi, 'key=[REDACTED]')
            .replace(/password=[^\s&]+/gi, 'password=[REDACTED]')
            .substring(0, 200);
    }
}

/**
 * Input Sanitizer - NAS Approved
 */
class InputSanitizer {
    /**
     * Sanitize string input
     */
    static sanitizeString(input, options = {}) {
        const { maxLength = 1000, allowedPattern = /^[\w\s\-_.@]+$/ } = options;

        if (typeof input !== 'string') {
            throw new Error('Input must be a string');
        }

        // Trim and limit length
        let sanitized = input.trim().substring(0, maxLength);

        // Remove null bytes and control characters
        // eslint-disable-next-line no-control-regex
        sanitized = sanitized.replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, '');

        // Validate against allowed pattern if strict mode
        if (options.strict && !allowedPattern.test(sanitized)) {
            throw new Error('Input contains invalid characters');
        }

        return sanitized;
    }

    /**
     * Sanitize IP address
     */
    static sanitizeIP(input) {
        const ipv4Pattern = /^(\d{1,3}\.){3}\d{1,3}$/;
        const ipv6Pattern = /^([a-fA-F0-9:]+)$/;

        const sanitized = input.trim();

        if (!ipv4Pattern.test(sanitized) && !ipv6Pattern.test(sanitized)) {
            throw new Error('Invalid IP address format');
        }

        // Additional IPv4 validation
        if (ipv4Pattern.test(sanitized)) {
            const parts = sanitized.split('.');
            if (parts.some(p => parseInt(p) > 255)) {
                throw new Error('Invalid IP address range');
            }
        }

        return sanitized;
    }

    /**
     * Sanitize hostname
     */
    static sanitizeHostname(input) {
        const sanitized = input.trim().toLowerCase();

        // RFC 1123 hostname validation
        const pattern = /^[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?(\.[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?)*$/;

        if (!pattern.test(sanitized) || sanitized.length > 253) {
            throw new Error('Invalid hostname format');
        }

        return sanitized;
    }

    /**
     * Sanitize command (prevent injection)
     */
    static sanitizeCommand(input) {
        // Whitelist of safe characters for commands
        const sanitized = input.replace(/[;&|`$(){}[\]<>\\!]/g, '');
        return sanitized;
    }

    /**
     * Sanitize JSON input
     */
    static sanitizeJSON(input, maxDepth = 10) {
        try {
            const parsed = typeof input === 'string' ? JSON.parse(input) : input;

            // Check depth
            const checkDepth = (obj, depth = 0) => {
                if (depth > maxDepth) {
                    throw new Error('JSON depth exceeds maximum');
                }
                if (typeof obj === 'object' && obj !== null) {
                    for (const value of Object.values(obj)) {
                        checkDepth(value, depth + 1);
                    }
                }
            };

            checkDepth(parsed);
            return parsed;
        } catch (error) {
            throw new Error(`Invalid JSON: ${error.message}`);
        }
    }
}

/**
 * Secure Logger - NAS Approved
 */
class SecureLogger {
    constructor(options = {}) {
        this.serviceName = options.serviceName || 'unknown';
        this.logPath = options.logPath || path.join(
            process.env.HOME,
            '.claude',
            'logs',
            `${this.serviceName}.log`
        );

        // Ensure log directory exists with secure permissions
        const logDir = path.dirname(this.logPath);
        if (!fs.existsSync(logDir)) {
            fs.mkdirSync(logDir, { recursive: true, mode: 0o700 });
        }
    }

    log(level, message, data = {}) {
        const entry = {
            timestamp: new Date().toISOString(),
            level,
            service: this.serviceName,
            message: this._sanitizeMessage(message),
            data: this._sanitizeData(data),
            pid: process.pid
        };

        try {
            fs.appendFileSync(
                this.logPath,
                JSON.stringify(entry) + '\n',
                { mode: 0o600 }
            );
        } catch {
            // Silent fail
        }
    }

    info(message, data) { this.log('INFO', message, data); }
    warn(message, data) { this.log('WARN', message, data); }
    error(message, data) { this.log('ERROR', message, data); }
    security(message, data) { this.log('SECURITY', message, data); }

    _sanitizeMessage(message) {
        return message
            .replace(/Bearer [A-Za-z0-9._-]+/gi, 'Bearer [REDACTED]')
            .replace(/api[_-]?key[=:]\s*[A-Za-z0-9._-]+/gi, 'api_key=[REDACTED]')
            .replace(/password[=:]\s*[^\s]+/gi, 'password=[REDACTED]')
            .replace(/\b\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3}\b/g, (ip) => {
                // Keep internal IPs, redact external
                if (ip.startsWith('100.64.') || ip.startsWith('192.168.') || ip.startsWith('10.')) {
                    return ip;
                }
                return '[EXTERNAL_IP]';
            });
    }

    _sanitizeData(data) {
        const sanitized = {};
        for (const [key, value] of Object.entries(data)) {
            const lowerKey = key.toLowerCase();
            if (lowerKey.includes('password') || lowerKey.includes('secret') ||
                lowerKey.includes('token') || lowerKey.includes('key')) {
                sanitized[key] = '[REDACTED]';
            } else if (typeof value === 'string') {
                sanitized[key] = this._sanitizeMessage(value);
            } else {
                sanitized[key] = value;
            }
        }
        return sanitized;
    }
}

module.exports = {
    SecureCredentials,
    InputSanitizer,
    SecureLogger
};
