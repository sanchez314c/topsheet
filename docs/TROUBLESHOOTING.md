# Troubleshooting

---

## App Won't Launch

**Black screen or immediate crash on Linux**

Electron on Linux requires unprivileged user namespace support:
```bash
sudo sysctl -w kernel.unprivileged_userns_clone=1
```

Or launch with no-sandbox (temporary):
```bash
./release/linux-unpacked/topsheet --no-sandbox
```

The `run-source-linux.sh` script handles this automatically.

**"Cannot find module" or dependency errors**
```bash
rm -rf node_modules package-lock.json
npm install
```

**Port already in use (dev mode)**

The dev server uses port 54254. The run scripts kill zombies automatically. If you're running manually:
```bash
kill $(lsof -ti:54254) 2>/dev/null
npm run electron:dev
```

---

## API / Processing Errors

**"ZAI_API_KEY not set" (or similar for other providers)**

The provider's environment variable isn't set. Set it and restart:
```bash
export ZAI_API_KEY=your_key
npm run electron:dev
```

**"Connection failed" when testing a provider in Settings**

1. Verify the API key is valid and has credits
2. Check the key is set in the environment (not just pasted into a settings file that the app doesn't read)
3. For custom base URLs, verify the endpoint is reachable

**Transcript processing hangs indefinitely**

There's no timeout implemented on API calls (known issue). Wait for it to resolve on its own, or force-quit and restart. Very large transcripts or slow providers can take 60-120 seconds.

**"Failed to process transcript" with no useful error**

Check the terminal where you launched the app for more detail. The main process logs errors to stdout/stderr.

---

## Build Issues

**`npm run build` fails with TypeScript errors**
```bash
npx tsc --noEmit
```

Fix any type errors shown, then retry.

**Electron build fails — native module compilation**

`better-sqlite3` is a native module and sometimes needs rebuilding:
```bash
npm run build:electron -- --rebuild-native-modules
```

**Out of memory during build**

The universal build script uses parallel jobs. Reduce with:
```bash
npm run build -- --max-old-space-size=4096
```

---

## UI Issues

**Styles look broken or wrong colors**

Tailwind CSS might not have generated properly:
```bash
npx tailwindcss -i ./src/styles/globals.css -o ./dist/styles.css
```

**Window is not transparent (solid black background)**

Linux transparency requires the compositor to be running. On GNOME/KDE this usually works out of the box. On minimal WMs or Wayland without XWayland, transparency may not work. The app is still fully functional — only the floating glass aesthetic is affected.

**Text/content is wrong size**

The font size slider is in the result view toolbar (the A–A range slider). If the settings panel font size was saved incorrectly, edit `~/.config/topsheet/settings.json` and set `"fontSize": 14`.

---

## History / Data Issues

**History panel is empty but I've processed transcripts**

Check that history files exist:
```bash
ls ~/.config/topsheet/history/
```

If they're there but not loading, check for JSON parse errors in the terminal.

**"Failed to save history" errors**

The history directory might have permission issues:
```bash
mkdir -p ~/.config/topsheet/history
chmod 755 ~/.config/topsheet/history
```

---

## macOS Gatekeeper

If macOS blocks the app with "unidentified developer":

1. Right-click the `.app` and choose "Open"
2. Click "Open" in the dialog

Or disable Gatekeeper temporarily:
```bash
sudo spctl --master-disable
```

Re-enable after testing:
```bash
sudo spctl --master-enable
```

---

## Reset Everything

Clear all app data and start fresh:
```bash
rm -rf ~/.config/topsheet
```

This removes settings, history, and all processed topsheets. The next launch rebuilds defaults.
