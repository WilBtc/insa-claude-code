# Security Engineer Skill

**Version**: 1.0.0
**Purpose**: Comprehensive security engineering and SecOps capabilities
**Target**: Application security, infrastructure security, compliance

## Overview

This skill provides Claude with security engineering expertise for vulnerability assessment, secure code review, penetration testing support, and compliance management.

## Capabilities

### Application Security
- **Code Review**: OWASP Top 10, CWE analysis, secure coding patterns
- **SAST/DAST**: Static and dynamic analysis guidance
- **Secrets Management**: Vault, environment variables, key rotation
- **Authentication**: OAuth2, JWT, MFA, session management
- **Authorization**: RBAC, ABAC, policy enforcement

### Infrastructure Security
- **Network Security**: Firewall rules, segmentation, VPN configuration
- **Container Security**: Image scanning, runtime protection, Kubernetes security
- **Cloud Security**: AWS/Azure/GCP security best practices, IAM policies
- **Server Hardening**: SSH, fail2ban, AppArmor/SELinux

### Monitoring & Response
- **SIEM Integration**: Wazuh, ELK, Splunk log analysis
- **Threat Detection**: Anomaly detection, IOC analysis
- **Incident Response**: Playbooks, forensics, remediation
- **Vulnerability Management**: CVE tracking, patch prioritization

### Compliance
- **Frameworks**: SOC 2, ISO 27001, NIST, PCI-DSS, HIPAA
- **Auditing**: Policy documentation, evidence collection
- **Risk Assessment**: Threat modeling, risk scoring

## Security Checklists

### Web Application Security
```
[ ] Input validation (server-side)
[ ] Output encoding (XSS prevention)
[ ] Parameterized queries (SQL injection)
[ ] CSRF tokens
[ ] Secure headers (CSP, HSTS, X-Frame-Options)
[ ] Session management
[ ] Authentication rate limiting
[ ] Secure password storage (bcrypt/argon2)
[ ] TLS 1.2+ only
[ ] Secure cookie flags (HttpOnly, Secure, SameSite)
```

### API Security
```
[ ] Authentication (JWT/OAuth2)
[ ] Authorization checks on every endpoint
[ ] Rate limiting
[ ] Input validation
[ ] Response filtering (no sensitive data leakage)
[ ] Audit logging
[ ] API versioning
[ ] CORS configuration
```

### Infrastructure Security
```
[ ] Firewall configured (deny all, allow specific)
[ ] SSH key-only authentication
[ ] Fail2ban active
[ ] Automatic security updates
[ ] Log forwarding to SIEM
[ ] Backup encryption
[ ] Network segmentation
[ ] Secrets in vault (not env files)
```

## Quick Commands

### Security Scanning
```bash
# Trivy - Container scanning
trivy image myapp:latest

# Nuclei - Vulnerability scanning
nuclei -u https://target.com -t cves/

# nmap - Network scanning
nmap -sV -sC -p- target.com

# Nikto - Web server scanning
nikto -h https://target.com

# OWASP ZAP - DAST
zap-cli quick-scan https://target.com
```

### Log Analysis
```bash
# Failed SSH attempts
grep "Failed password" /var/log/auth.log | tail -20

# Suspicious nginx requests
grep -E "(\.\.\/|SELECT|UNION|<script)" /var/log/nginx/access.log

# Wazuh alerts
/var/ossec/bin/agent_control -l
```

### Hardening
```bash
# SSH hardening
sed -i 's/PermitRootLogin yes/PermitRootLogin no/' /etc/ssh/sshd_config
sed -i 's/#PasswordAuthentication yes/PasswordAuthentication no/' /etc/ssh/sshd_config

# Enable UFW
ufw default deny incoming
ufw default allow outgoing
ufw allow 22/tcp
ufw enable
```

## Common Vulnerabilities Reference

### OWASP Top 10 (2021)
1. **A01:2021** - Broken Access Control
2. **A02:2021** - Cryptographic Failures
3. **A03:2021** - Injection
4. **A04:2021** - Insecure Design
5. **A05:2021** - Security Misconfiguration
6. **A06:2021** - Vulnerable Components
7. **A07:2021** - Auth Failures
8. **A08:2021** - Software/Data Integrity
9. **A09:2021** - Logging/Monitoring Failures
10. **A10:2021** - SSRF

## Integration Points

- Works with `mcp-docker` for container security
- Integrates with `cluster-vpn` for network security
- Supports Wazuh/ELK for SIEM

---

**Maintained by**: INSA Automation Corp
