# Security Policy

## Supported Versions

Currently, only the latest release of TopSheet receives security updates.

| Version | Supported          |
| ------- | ------------------ |
| 1.0.x   | ✅ Yes             |
| < 1.0   | ❌ No              |

## Reporting a Vulnerability

If you discover a security vulnerability in TopSheet, please report it responsibly:

### Contact

- **Email**: user@topsheet.local
- **Subject**: [SECURITY] Brief description of vulnerability

### What to Include

1. **Description**: Detailed explanation of the vulnerability
2. **Impact**: What could an attacker achieve?
3. **Steps to Reproduce**: Clear reproduction steps
4. **Affected Versions**: Which versions are vulnerable?
5. **Suggested Fix**: If you have ideas for mitigation

### Response Timeline

- **Initial Response**: Within 48 hours
- **Status Update**: Within 7 days
- **Fix Timeline**: Depends on severity
  - Critical: 1-3 days
  - High: 1-2 weeks
  - Medium: 2-4 weeks
  - Low: Next release cycle

### Disclosure Policy

- **Do NOT** publicly disclose the vulnerability until a fix is released
- We will credit you in the CHANGELOG unless you prefer to remain anonymous
- We will notify you when a patch is ready for testing

## Security Best Practices

### For Users

1. **API Keys**: Never commit your Claude API key to version control
2. **Updates**: Always use the latest version
3. **Downloads**: Only download from official GitHub releases
4. **Permissions**: Review file system permissions requested by the app
5. **Data**: Keep backups of your transcript data

### For Developers

1. **Dependencies**: Run `npm audit` regularly
2. **Environment**: Never commit `.env` files
3. **IPC Security**: All Node.js APIs must use context isolation
4. **Input Validation**: Validate all user inputs and file paths
5. **Code Signing**: Sign all release builds

## Known Security Considerations

### Electron Security

TopSheet uses Electron security best practices:

- ✅ Context isolation enabled
- ✅ Node integration disabled in renderer
- ✅ Sandbox mode enabled where possible
- ✅ Content Security Policy enforced
- ✅ IPC uses `contextBridge` for safe communication

### API Key Storage

- Claude API keys are stored using `electron-store` with encryption
- Keys are never sent to servers other than Anthropic's API
- Keys are stored in OS-specific secure locations:
  - macOS: `~/Library/Application Support/TopSheet/`
  - Windows: `%APPDATA%\TopSheet\`
  - Linux: `~/.config/TopSheet/`

### Data Privacy

- All transcript processing is done **locally** on your machine
- Transcripts are only sent to Claude API when you explicitly upload them
- No telemetry or analytics are collected
- No third-party tracking scripts

### File System Access

TopSheet requires file system access for:
- Reading transcript files (.txt, .md)
- Storing processed data in local SQLite database
- Saving topsheet outputs

All file operations are validated and sandboxed.

## Security Updates

Security patches will be released as:
- Patch versions (1.0.x) for minor fixes
- Minor versions (1.x.0) for moderate issues
- Major versions (x.0.0) if breaking changes are required

### Notification Channels

- GitHub Security Advisories
- Release notes in CHANGELOG.md
- GitHub Releases page

## Vulnerability History

No vulnerabilities have been reported to date.

## Security Audit

Last audit: 2026-02-13 (Dependency Audit - see DEPENDENCY_AUDIT.md)

### Current Status

🟡 **MEDIUM RISK**: Multiple outdated dependencies with known security implications

Priority fixes needed:
1. Upgrade Electron 28 → 40 (12 major versions behind)
2. Upgrade @anthropic-ai/sdk 0.12 → 0.74 (API security improvements)
3. Upgrade better-sqlite3 9 → 12 (database security patches)

See `DEPENDENCY_AUDIT.md` for full details.

## Secure Development

### Pre-commit Checklist

- [ ] No API keys in code
- [ ] All dependencies up to date
- [ ] `npm audit` shows no vulnerabilities
- [ ] Input validation on all IPC handlers
- [ ] File paths sanitized (no path traversal)
- [ ] Error messages don't leak sensitive info

### Build Security

- All releases are built on clean CI/CD environment
- Binaries are code-signed for macOS and Windows
- Release checksums are published for verification

## Contact

For non-security issues, please use GitHub Issues.

For security concerns: **user@topsheet.local**

---

**Last Updated**: 2026-02-13
