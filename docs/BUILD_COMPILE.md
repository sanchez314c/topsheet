# Build and Compile

How to compile TopSheet and produce distributable installers.

---

## Prerequisites

- All dependencies installed (`npm install`)
- For macOS builds: macOS machine with Xcode command line tools
- For Windows builds: Windows machine or cross-compile from macOS/Linux (limited support)
- For Linux builds: any Linux machine

---

## Build Scripts

**Platform-specific (recommended):**
```bash
npm run build:linux    # .AppImage + .deb
npm run build:mac      # .dmg + .zip
npm run build:win      # .exe (NSIS installer) + portable .exe
```

**Current platform only:**
```bash
npm run electron:build
```

**What it does:**
1. `tsc` type-checks and compiles TypeScript
2. Vite builds the React renderer into `dist/`
3. Vite compiles the Electron main process into `dist-electron/`
4. `electron-builder` packages everything into `release/`

---

## Build Scripts (Shell)

**Simple build wrapper:**
```bash
./scripts/BUILD.sh
```

**Universal cross-platform script with more options:**
```bash
./scripts/compile-build-dist-universal.sh --help
```

Note: the universal script contains build logic for multiple project types (Python, Go, etc.) inherited from a shared template. Only the Electron-specific functions are relevant here.

---

## Output Files

After `npm run build:linux`:
```
release/
├── TopSheet-1.0.0.AppImage        # Portable Linux binary (recommended)
├── topsheet_1.0.0_amd64.deb       # Debian/Ubuntu package
└── linux-unpacked/                # Unpacked app directory
    ├── topsheet                   # Electron executable
    ├── resources/
    │   └── app.asar               # Packaged application code
    └── ...                        # Chromium runtime files
```

After `npm run build:mac`:
```
release/
├── TopSheet-1.0.0.dmg             # macOS disk image
└── TopSheet-1.0.0-mac.zip         # Zip archive
```

After `npm run build:win`:
```
release/
├── TopSheet Setup 1.0.0.exe       # NSIS installer
└── TopSheet 1.0.0.exe             # Portable executable
```

---

## App Identity

Configured in `package.json` under the `"build"` key:

```json
{
  "appId": "com.topsheet.app",
  "productName": "TopSheet",
  "directories": { "output": "release" }
}
```

---

## Linux Specifics

The built AppImage runs without installation:
```bash
chmod +x TopSheet-1.0.0.AppImage
./TopSheet-1.0.0.AppImage
```

If it crashes with sandbox errors:
```bash
./TopSheet-1.0.0.AppImage --no-sandbox
```

Or fix permanently:
```bash
sudo sysctl -w kernel.unprivileged_userns_clone=1
```

The `.deb` installs to `/opt/TopSheet/` and creates a desktop entry.

---

## macOS Specifics

The app is not code-signed in the default build configuration. macOS Gatekeeper will block unsigned apps. To run:
- Right-click the app and choose "Open", then click "Open" in the dialog
- Or: `sudo spctl --master-disable` (not recommended for production)

For production distribution, configure code signing in `package.json`:
```json
"mac": {
  "identity": "Developer ID Application: Your Name (TEAMID)"
}
```

---

## Incremental Development Builds

For development you don't need to full-build every time. Use:
```bash
./run-source-linux.sh    # Runs from source with hot reload
npm run electron:dev     # Same without the setup helpers
```

Only run a full `electron:build` when you need to test the packaged binary or create a release.

---

## Vite Config

`vite.config.ts` compiles two entry points:

- `electron/main.ts` → `dist-electron/main.js`
- `electron/preload.ts` → `dist-electron/preload.js`

The following packages are marked external (not bundled) since Electron provides them at runtime:
```javascript
external: ['electron', 'better-sqlite3', 'electron-store', 'electron-squirrel-startup']
```

The React renderer builds to `dist/` as a standard Vite web app.
