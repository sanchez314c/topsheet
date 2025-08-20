# Installation

Full setup guide for TopSheet.

---

## Prerequisites

| Requirement | Minimum | Recommended |
|-------------|---------|-------------|
| Node.js | 20.x | 22.x |
| npm | 8.x | 10.x |
| OS | macOS 12, Windows 10, Ubuntu 20.04 | Latest stable |
| RAM | 4 GB | 8 GB |
| Disk | 500 MB | 1 GB |

Check your versions:
```bash
node --version
npm --version
```

---

## Install from Source

**1. Clone the repository**
```bash
git clone https://github.com/sanchez314c/transcript-topsheet.git
cd transcript-topsheet
```

**2. Install dependencies**
```bash
npm install
```

This installs all packages including Electron 28, React 18, TypeScript 5, and the LLM provider SDKs. The first install takes 2-3 minutes due to Electron binary download.

**3. Configure environment variables**
```bash
cp .env.example .env
```

Edit `.env` and set your API keys. You need at least one of these:

```bash
# Z.ai (GLM models) — default provider
ZAI_API_KEY=your_key
ZAI_BASE_URL=https://api.z.ai/api/coding/paas/v4  # optional override

# Anthropic (Claude models)
ANTHROPIC_API_KEY=your_key

# OpenAI
OPENAI_API_KEY=your_key

# Google Gemini
GEMINI_API_KEY=your_key

# Groq (fast inference)
GROQ_API_KEY=your_key

# Mistral
MISTRAL_API_KEY=your_key

# xAI (Grok)
XAI_API_KEY=your_key

# DeepSeek
DEEPSEEK_API_KEY=your_key
```

All `*_BASE_URL` variables are optional — they let you point any provider at a compatible API endpoint.

**4. Launch the application**
```bash
./run-source-linux.sh    # Linux
./run-source-mac.sh      # macOS
run-source-windows.bat   # Windows
```

The run scripts handle port cleanup, dependency verification, and Linux sandbox fixes automatically. You can also run directly:
```bash
npm run electron:dev
```

---

## Install from Binary

Pre-built releases are available on the [GitHub Releases](https://github.com/sanchez314c/transcript-topsheet/releases) page.

| Platform | Format | Notes |
|----------|--------|-------|
| Linux | `.AppImage` | Single executable, no install needed |
| Linux | `.deb` | Debian/Ubuntu package |
| macOS | `.dmg` | Drag to Applications |
| Windows | `.exe` (NSIS) | Installer with shortcuts |
| Windows | portable `.exe` | No install needed |

After installing a binary, set your API keys in the Settings panel inside the app. They're stored locally at:

- **Linux**: `~/.config/topsheet/settings.json`
- **macOS**: `~/Library/Application Support/topsheet/settings.json`
- **Windows**: `%APPDATA%\topsheet\settings.json`

---

## Verify It's Working

1. The app opens with a dark glass-style window
2. Open Settings (gear icon), select a provider that has an API key
3. Click "Test Connection" — you should see "Connection successful!"
4. Drop a `.txt` or `.md` transcript file to process it

---

## Uninstall

Binary installs:
- Linux AppImage: delete the file
- Linux .deb: `sudo apt remove topsheet`
- macOS: drag from Applications to Trash
- Windows: Add/Remove Programs

Source installs: delete the cloned folder. Remove app data at the paths listed above if you want to clear settings and history.
