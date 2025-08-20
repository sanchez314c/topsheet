# TopSheet Quick Start

Clone to running in 6 steps.

---

## Prerequisites

- Node.js 20.x or higher
- npm 8.x or higher
- At least one LLM provider API key (see step 3)

---

## Steps

**1. Clone the repo**
```bash
git clone https://github.com/sanchez314c/transcript-topsheet.git
cd transcript-topsheet
```

**2. Install dependencies**
```bash
npm install
```

**3. Set your API key**

Copy the env template and add at least one provider key:
```bash
cp .env.example .env
```

Edit `.env` and add one or more keys. The app defaults to Z.ai (GLM):
```
ZAI_API_KEY=your_key_here
```

Or use Anthropic Claude:
```
ANTHROPIC_API_KEY=your_key_here
```

**4. Launch the dev app**
```bash
./run-source-linux.sh     # Linux
./run-source-mac.sh       # macOS
run-source-windows.bat    # Windows
```

Or directly:
```bash
npm run electron:dev
```

**5. Open Settings and select your provider**

Click the gear icon in the top-right, choose your provider from the dropdown, pick a model, then click "Test Connection" to confirm it works.

**6. Upload a transcript**

Click "Upload Your First Transcript", select a `.txt` or `.md` file, and the AI will process it into a structured topsheet.

---

That's it. See [INSTALLATION.md](INSTALLATION.md) for detailed setup or [TROUBLESHOOTING.md](TROUBLESHOOTING.md) if something goes wrong.
