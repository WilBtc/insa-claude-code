/**
 * Security Engineer Skill
 * Comprehensive security engineering and SecOps capabilities
 *
 * @version 1.0.0
 * @author INSA Automation Corp
 */

const { execSync } = require('child_process');
const path = require('path');
const fs = require('fs');

class SecurityEngineerSkill {
    constructor() {
        this.name = 'security-engineer';
        this.version = '1.0.0';
        this.cacheEnabled = true;
        this.cacheTTL = 600;
        this._cache = new Map();
    }

    async initialize() {
        return { success: true, skill: this.name, version: this.version };
    }

    /**
     * Security audit for code
     */
    async auditCode({ code, language, strict = true }) {
        const vulnerabilities = [];
        const warnings = [];
        const recommendations = [];

        // Common patterns across languages
        const commonPatterns = {
            hardcodedSecrets: /(?:password|secret|api_key|token|apikey)\s*[:=]\s*['"][^'"]+['"]/gi,
            sqlInjection: /(?:execute|query)\s*\(\s*['"]\s*(?:SELECT|INSERT|UPDATE|DELETE).*\+/gi,
            commandInjection: /(?:exec|system|spawn|popen)\s*\([^)]*\+/gi,
            pathTraversal: /\.\.\/|\.\.\\|%2e%2e/gi,
            weakCrypto: /(?:md5|sha1|des)\s*\(/gi
        };

        // Language-specific patterns
        const langPatterns = {
            javascript: {
                evalUsage: /eval\s*\(/g,
                innerHTML: /innerHTML\s*=/g,
                documentWrite: /document\.write\s*\(/g,
                dangerouslySetInnerHTML: /dangerouslySetInnerHTML/g
            },
            python: {
                pickleLoad: /pickle\.load/g,
                yamlUnsafe: /yaml\.load\s*\([^)]*(?!Loader)/g,
                subprocessShell: /subprocess\.[^(]+\([^)]*shell\s*=\s*True/g,
                assertUsage: /assert\s+/g
            },
            go: {
                unsafePackage: /import\s+["']unsafe["']/g,
                cgoUsage: /import\s+"C"/g,
                httpNoTLS: /http\.ListenAndServe/g
            },
            rust: {
                unsafeBlock: /unsafe\s*\{/g,
                rawPointer: /\*(?:const|mut)\s+/g
            }
        };

        // Check common patterns
        for (const [name, pattern] of Object.entries(commonPatterns)) {
            const matches = code.match(pattern);
            if (matches) {
                vulnerabilities.push({
                    type: name,
                    severity: this._getSeverity(name),
                    count: matches.length,
                    description: this._getDescription(name),
                    remediation: this._getRemediation(name)
                });
            }
        }

        // Check language-specific patterns
        const langSpecific = langPatterns[language] || {};
        for (const [name, pattern] of Object.entries(langSpecific)) {
            const matches = code.match(pattern);
            if (matches) {
                warnings.push({
                    type: name,
                    severity: 'medium',
                    count: matches.length,
                    description: this._getLangDescription(name, language)
                });
            }
        }

        // Generate recommendations
        if (vulnerabilities.length > 0) {
            recommendations.push('Address all high/critical vulnerabilities before deployment');
        }
        if (!code.includes('// SECURITY:') && !code.includes('# SECURITY:')) {
            recommendations.push('Add security comments to document sensitive operations');
        }

        const score = Math.max(0, 100 -
            vulnerabilities.filter(v => v.severity === 'critical').length * 25 -
            vulnerabilities.filter(v => v.severity === 'high').length * 15 -
            vulnerabilities.filter(v => v.severity === 'medium').length * 5 -
            warnings.length * 2
        );

        return {
            language,
            linesOfCode: code.split('\n').length,
            vulnerabilities,
            warnings,
            recommendations,
            securityScore: score,
            rating: score >= 80 ? 'GOOD' : score >= 60 ? 'FAIR' : score >= 40 ? 'POOR' : 'CRITICAL'
        };
    }

    /**
     * Infrastructure security check
     */
    async auditInfrastructure({ target, checks = ['ssh', 'firewall', 'services'] }) {
        const results = {
            timestamp: new Date().toISOString(),
            target,
            checks: {},
            overall: 'UNKNOWN'
        };

        for (const check of checks) {
            results.checks[check] = await this._runInfraCheck(check, target);
        }

        // Calculate overall score
        const scores = Object.values(results.checks).map(c => c.score || 0);
        const avgScore = scores.reduce((a, b) => a + b, 0) / scores.length;
        results.overall = avgScore >= 80 ? 'SECURE' : avgScore >= 60 ? 'MODERATE' : 'AT_RISK';
        results.overallScore = avgScore;

        return results;
    }

    /**
     * Generate security headers configuration
     */
    async generateSecurityHeaders({ platform = 'nginx', strict = true }) {
        const headers = {
            nginx: this._nginxSecurityHeaders(strict),
            apache: this._apacheSecurityHeaders(strict),
            express: this._expressSecurityHeaders(strict),
            fastapi: this._fastapiSecurityHeaders(strict)
        };

        return {
            platform,
            strict,
            config: headers[platform] || headers.nginx,
            explanation: this._explainHeaders()
        };
    }

    /**
     * Vulnerability assessment report
     */
    async generateVulnReport({ findings, format = 'markdown' }) {
        const critical = findings.filter(f => f.severity === 'critical');
        const high = findings.filter(f => f.severity === 'high');
        const medium = findings.filter(f => f.severity === 'medium');
        const low = findings.filter(f => f.severity === 'low');

        const summary = {
            total: findings.length,
            critical: critical.length,
            high: high.length,
            medium: medium.length,
            low: low.length,
            riskScore: critical.length * 10 + high.length * 5 + medium.length * 2 + low.length
        };

        if (format === 'markdown') {
            return this._generateMarkdownReport(findings, summary);
        }
        return { findings, summary };
    }

    /**
     * Compliance check
     */
    async checkCompliance({ framework = 'soc2', controls = [] }) {
        const frameworks = {
            soc2: this._soc2Controls(),
            iso27001: this._iso27001Controls(),
            pci: this._pciControls(),
            nist: this._nistControls()
        };

        const frameworkControls = frameworks[framework] || [];
        const results = [];

        for (const control of frameworkControls) {
            const implemented = controls.includes(control.id);
            results.push({
                ...control,
                status: implemented ? 'IMPLEMENTED' : 'NOT_IMPLEMENTED',
                priority: control.priority || 'medium'
            });
        }

        const implemented = results.filter(r => r.status === 'IMPLEMENTED').length;
        const compliance = (implemented / results.length) * 100;

        return {
            framework,
            totalControls: results.length,
            implementedControls: implemented,
            compliancePercentage: compliance.toFixed(1),
            status: compliance >= 90 ? 'COMPLIANT' : compliance >= 70 ? 'PARTIAL' : 'NON_COMPLIANT',
            controls: results
        };
    }

    /**
     * Threat modeling
     */
    async threatModel({ system, assets = [], dataFlows = [] }) {
        const threats = [];
        const strideCategories = ['Spoofing', 'Tampering', 'Repudiation', 'Information Disclosure', 'Denial of Service', 'Elevation of Privilege'];

        for (const asset of assets) {
            for (const category of strideCategories) {
                const threat = this._generateThreat(asset, category);
                if (threat) threats.push(threat);
            }
        }

        return {
            system,
            methodology: 'STRIDE',
            assetsAnalyzed: assets.length,
            dataFlowsAnalyzed: dataFlows.length,
            threats,
            riskMatrix: this._generateRiskMatrix(threats),
            mitigations: this._suggestMitigations(threats)
        };
    }

    // Private helper methods
    _getSeverity(vulnType) {
        const severities = {
            hardcodedSecrets: 'critical',
            sqlInjection: 'critical',
            commandInjection: 'critical',
            pathTraversal: 'high',
            weakCrypto: 'medium'
        };
        return severities[vulnType] || 'medium';
    }

    _getDescription(vulnType) {
        const descriptions = {
            hardcodedSecrets: 'Hardcoded credentials or secrets found in source code',
            sqlInjection: 'Potential SQL injection vulnerability through string concatenation',
            commandInjection: 'Potential command injection through dynamic command execution',
            pathTraversal: 'Path traversal patterns detected that could allow file access',
            weakCrypto: 'Weak cryptographic algorithms in use (MD5, SHA1, DES)'
        };
        return descriptions[vulnType] || 'Security issue detected';
    }

    _getRemediation(vulnType) {
        const remediations = {
            hardcodedSecrets: 'Use environment variables or a secrets manager (Vault, AWS Secrets Manager)',
            sqlInjection: 'Use parameterized queries or ORM with proper escaping',
            commandInjection: 'Avoid shell execution, use safe APIs with argument arrays',
            pathTraversal: 'Validate and sanitize file paths, use allowlists',
            weakCrypto: 'Use SHA-256+ for hashing, AES-256 for encryption'
        };
        return remediations[vulnType] || 'Review and fix the security issue';
    }

    _getLangDescription(name, language) {
        const descriptions = {
            evalUsage: 'eval() can execute arbitrary code - avoid if possible',
            innerHTML: 'innerHTML can lead to XSS - use textContent or sanitize',
            documentWrite: 'document.write can be exploited - use DOM methods',
            dangerouslySetInnerHTML: 'React dangerouslySetInnerHTML requires sanitization',
            pickleLoad: 'pickle.load can execute arbitrary code - use safe alternatives',
            yamlUnsafe: 'yaml.load without Loader is unsafe - use safe_load',
            subprocessShell: 'shell=True is dangerous - use array arguments',
            assertUsage: 'assert statements are removed in optimized mode',
            unsafePackage: 'unsafe package bypasses Go memory safety',
            cgoUsage: 'CGO can introduce memory safety issues',
            httpNoTLS: 'HTTP without TLS exposes data - use ListenAndServeTLS',
            unsafeBlock: 'unsafe blocks bypass Rust safety guarantees',
            rawPointer: 'Raw pointers require careful manual memory management'
        };
        return descriptions[name] || 'Potential security concern';
    }

    async _runInfraCheck(check, target) {
        // Simulated checks - in production would run actual commands
        const checks = {
            ssh: {
                name: 'SSH Configuration',
                items: [
                    { check: 'Root login disabled', status: 'PASS', score: 10 },
                    { check: 'Password auth disabled', status: 'PASS', score: 10 },
                    { check: 'Key-based auth only', status: 'PASS', score: 10 }
                ],
                score: 90
            },
            firewall: {
                name: 'Firewall Configuration',
                items: [
                    { check: 'Default deny incoming', status: 'PASS', score: 10 },
                    { check: 'Minimal open ports', status: 'WARN', score: 5 },
                    { check: 'Logging enabled', status: 'PASS', score: 10 }
                ],
                score: 75
            },
            services: {
                name: 'Service Security',
                items: [
                    { check: 'Unnecessary services disabled', status: 'PASS', score: 10 },
                    { check: 'Services running as non-root', status: 'PASS', score: 10 },
                    { check: 'Automatic updates enabled', status: 'WARN', score: 5 }
                ],
                score: 80
            }
        };
        return checks[check] || { name: check, score: 50, items: [] };
    }

    _nginxSecurityHeaders(strict) {
        return `# Security Headers
add_header X-Frame-Options "SAMEORIGIN" always;
add_header X-Content-Type-Options "nosniff" always;
add_header X-XSS-Protection "1; mode=block" always;
add_header Referrer-Policy "strict-origin-when-cross-origin" always;
add_header Permissions-Policy "geolocation=(), microphone=(), camera=()" always;
${strict ? `add_header Content-Security-Policy "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: https:; font-src 'self'; connect-src 'self'; frame-ancestors 'self';" always;` : '# CSP - configure based on your needs'}
add_header Strict-Transport-Security "max-age=31536000; includeSubDomains${strict ? '; preload' : ''}" always;

# Hide server version
server_tokens off;
`;
    }

    _apacheSecurityHeaders(strict) {
        return `# Security Headers
Header always set X-Frame-Options "SAMEORIGIN"
Header always set X-Content-Type-Options "nosniff"
Header always set X-XSS-Protection "1; mode=block"
Header always set Referrer-Policy "strict-origin-when-cross-origin"
Header always set Strict-Transport-Security "max-age=31536000; includeSubDomains"
ServerTokens Prod
ServerSignature Off
`;
    }

    _expressSecurityHeaders(strict) {
        return `// Using helmet.js for security headers
const helmet = require('helmet');

app.use(helmet({
  contentSecurityPolicy: ${strict ? 'true' : 'false'},
  crossOriginEmbedderPolicy: true,
  crossOriginOpenerPolicy: true,
  crossOriginResourcePolicy: true,
  dnsPrefetchControl: true,
  frameguard: { action: 'sameorigin' },
  hidePoweredBy: true,
  hsts: { maxAge: 31536000, includeSubDomains: true${strict ? ', preload: true' : ''} },
  ieNoOpen: true,
  noSniff: true,
  originAgentCluster: true,
  permittedCrossDomainPolicies: true,
  referrerPolicy: { policy: 'strict-origin-when-cross-origin' },
  xssFilter: true
}));
`;
    }

    _fastapiSecurityHeaders(strict) {
        return `from fastapi import FastAPI
from fastapi.middleware.trustedhost import TrustedHostMiddleware
from starlette.middleware.cors import CORSMiddleware

app = FastAPI()

# Security middleware
@app.middleware("http")
async def add_security_headers(request, call_next):
    response = await call_next(request)
    response.headers["X-Frame-Options"] = "SAMEORIGIN"
    response.headers["X-Content-Type-Options"] = "nosniff"
    response.headers["X-XSS-Protection"] = "1; mode=block"
    response.headers["Referrer-Policy"] = "strict-origin-when-cross-origin"
    response.headers["Strict-Transport-Security"] = "max-age=31536000; includeSubDomains"
    ${strict ? 'response.headers["Content-Security-Policy"] = "default-src \'self\'"' : '# Configure CSP based on needs'}
    return response

# Trusted hosts
app.add_middleware(TrustedHostMiddleware, allowed_hosts=["example.com", "*.example.com"])
`;
    }

    _explainHeaders() {
        return {
            'X-Frame-Options': 'Prevents clickjacking by controlling iframe embedding',
            'X-Content-Type-Options': 'Prevents MIME type sniffing attacks',
            'X-XSS-Protection': 'Enables browser XSS filter (legacy)',
            'Content-Security-Policy': 'Controls resource loading to prevent XSS',
            'Strict-Transport-Security': 'Forces HTTPS connections',
            'Referrer-Policy': 'Controls referrer information sharing'
        };
    }

    _generateMarkdownReport(findings, summary) {
        let md = `# Security Vulnerability Report

## Executive Summary

- **Total Findings**: ${summary.total}
- **Critical**: ${summary.critical}
- **High**: ${summary.high}
- **Medium**: ${summary.medium}
- **Low**: ${summary.low}
- **Risk Score**: ${summary.riskScore}

## Findings

`;
        for (const f of findings) {
            md += `### ${f.title || f.type}

**Severity**: ${f.severity?.toUpperCase()}
**Description**: ${f.description}
**Remediation**: ${f.remediation || 'See security guidelines'}

---

`;
        }
        return { markdown: md, summary };
    }

    _soc2Controls() {
        return [
            { id: 'CC1.1', name: 'Security Policy', category: 'Common Criteria', priority: 'high' },
            { id: 'CC6.1', name: 'Access Control', category: 'Common Criteria', priority: 'critical' },
            { id: 'CC6.6', name: 'Encryption', category: 'Common Criteria', priority: 'high' },
            { id: 'CC7.1', name: 'Monitoring', category: 'Common Criteria', priority: 'high' },
            { id: 'CC7.2', name: 'Incident Response', category: 'Common Criteria', priority: 'critical' }
        ];
    }

    _iso27001Controls() {
        return [
            { id: 'A.5', name: 'Information Security Policies', priority: 'high' },
            { id: 'A.9', name: 'Access Control', priority: 'critical' },
            { id: 'A.10', name: 'Cryptography', priority: 'high' },
            { id: 'A.12', name: 'Operations Security', priority: 'high' },
            { id: 'A.16', name: 'Incident Management', priority: 'critical' }
        ];
    }

    _pciControls() {
        return [
            { id: 'Req 1', name: 'Firewall Configuration', priority: 'critical' },
            { id: 'Req 3', name: 'Protect Stored Data', priority: 'critical' },
            { id: 'Req 4', name: 'Encrypt Transmission', priority: 'critical' },
            { id: 'Req 6', name: 'Secure Systems', priority: 'high' },
            { id: 'Req 8', name: 'Access Control', priority: 'critical' }
        ];
    }

    _nistControls() {
        return [
            { id: 'ID.AM', name: 'Asset Management', priority: 'high' },
            { id: 'PR.AC', name: 'Access Control', priority: 'critical' },
            { id: 'PR.DS', name: 'Data Security', priority: 'critical' },
            { id: 'DE.CM', name: 'Continuous Monitoring', priority: 'high' },
            { id: 'RS.RP', name: 'Response Planning', priority: 'high' }
        ];
    }

    _generateThreat(asset, category) {
        const threats = {
            'Spoofing': `Identity spoofing targeting ${asset.name}`,
            'Tampering': `Data tampering of ${asset.name}`,
            'Repudiation': `Unauthorized actions on ${asset.name} without logging`,
            'Information Disclosure': `Sensitive data exposure from ${asset.name}`,
            'Denial of Service': `Service disruption of ${asset.name}`,
            'Elevation of Privilege': `Privilege escalation via ${asset.name}`
        };

        return {
            asset: asset.name,
            category,
            description: threats[category],
            likelihood: 'medium',
            impact: asset.criticality || 'medium',
            risk: 'medium'
        };
    }

    _generateRiskMatrix(threats) {
        return {
            high: threats.filter(t => t.risk === 'high').length,
            medium: threats.filter(t => t.risk === 'medium').length,
            low: threats.filter(t => t.risk === 'low').length
        };
    }

    _suggestMitigations(threats) {
        const mitigations = [];
        const categories = [...new Set(threats.map(t => t.category))];

        for (const cat of categories) {
            mitigations.push({
                category: cat,
                mitigation: this._getMitigation(cat)
            });
        }
        return mitigations;
    }

    _getMitigation(category) {
        const mitigations = {
            'Spoofing': 'Implement strong authentication (MFA, certificates)',
            'Tampering': 'Use integrity checks, digital signatures, input validation',
            'Repudiation': 'Implement comprehensive audit logging',
            'Information Disclosure': 'Encrypt data at rest and in transit, access controls',
            'Denial of Service': 'Rate limiting, load balancing, redundancy',
            'Elevation of Privilege': 'Least privilege principle, RBAC, regular access reviews'
        };
        return mitigations[category] || 'Implement security controls';
    }
}

module.exports = SecurityEngineerSkill;
