# Deployment

How to release new versions of TopSheet.

---

## Release Process

**1. Update version**

Edit `package.json`:
```json
"version": "1.1.0"
```

**2. Update CHANGELOG.md**

Add an entry under a new `## [1.1.0] - YYYY-MM-DD` heading with all changes.

**3. Build for all platforms**

```bash
npm run build:linux
npm run build:mac
npm run build:win
```

Output goes to `release/`.

**4. Test the builds**

- Run `.AppImage` on Linux
- Run `.dmg` on macOS
- Run `.exe` on Windows
- Verify Settings, transcript processing, export all work

**5. Tag and push**

```bash
git tag -a v1.1.0 -m "Release v1.1.0"
git push origin main --tags
```

**6. Create GitHub Release**

```bash
gh release create v1.1.0 \
  release/TopSheet-1.1.0.AppImage \
  release/topsheet_1.1.0_amd64.deb \
  --title "TopSheet v1.1.0" \
  --notes-file CHANGELOG.md
```

Add macOS and Windows builds if available.

---

## CI/CD

`.github/workflows/build.yml` runs on every push and pull request to `main`. It:

1. Runs on Ubuntu, macOS, and Windows
2. Tests with Node.js 20.x and 22.x
3. Type-checks with `tsc --noEmit`
4. Builds the app
5. Uploads build artifacts

The workflow does not auto-publish releases. Releases are created manually using the process above.

---

## Distribution Channels

| Channel | Format | Notes |
|---------|--------|-------|
| GitHub Releases | AppImage, deb, dmg, exe | Primary distribution |
| Direct download | Any | Link from README badges |

There is no auto-update mechanism implemented. Users need to download new versions manually from GitHub Releases.

---

## Environment for Distributed Builds

The packaged app loads API keys from environment variables at runtime. Users configure their keys in the Settings panel, which stores them in `~/.config/topsheet/settings.json`. Keys are not bundled in the release build.

There is no `.env` file used in production builds — the run scripts pass env vars for development only.

---

## What NOT to Commit

The following should never be committed (already in `.gitignore`):
- `dist/` — compiled React app
- `dist-electron/` — compiled Electron main process
- `release/` — packaged installers
- `.env` — your actual API keys
- `node_modules/`

Run these if you accidentally committed build artifacts:
```bash
git rm -r --cached dist/ dist-electron/ release/
git commit -m "chore: remove committed build artifacts"
```
