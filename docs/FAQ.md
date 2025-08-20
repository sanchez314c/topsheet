# FAQ

---

**Q: Which LLM provider should I use?**

Z.ai (GLM) is the default. GLM-4.7 handles long transcripts well and costs less than GPT-4o or Claude Sonnet. If you already have an Anthropic key from other work, Claude Sonnet 4 is excellent for the digest task. Groq is the fastest option if latency matters.

---

**Q: How do I set an API key?**

Either set an environment variable before launching the app:
```bash
export ZAI_API_KEY=your_key
npm run electron:dev
```

Or, if running from a packaged binary, put your key in `~/.config/topsheet/settings.json` directly, or via the Settings panel in-app once you have at least one key working.

---

**Q: My provider shows as "unavailable" in Settings. Why?**

The app reads API keys from environment variables at startup. If a provider's env var isn't set when the app launches, that provider shows as unavailable. Set the env var and restart the app.

---

**Q: The transcript processed but the PDF export looks wrong — it's raw markdown.**

This is a known issue. The PDF export wraps the topsheet in a `<pre>` tag rather than rendering the markdown to formatted HTML. The exported `.md` file is correct. Use the MD export for now and open it in a markdown viewer.

---

**Q: How big a transcript can I process?**

There's no hard limit enforced by the app. In practice, limit is the model's context window. For GLM-4.7 that's 128k tokens (roughly 96k words). Very long transcripts (10+ MB) may cause slow API responses or exceed context limits silently — the LLM will just truncate internally.

---

**Q: Where is my data stored?**

- **Settings**: `~/.config/topsheet/settings.json`
- **History**: `~/.config/topsheet/history/` (one JSON per processed transcript)

Each history file contains the full original transcript and the generated topsheet. There's no cloud storage or sync — everything stays local.

---

**Q: Can I process transcripts from ChatGPT, Gemini, etc., not just Claude?**

Yes. TopSheet processes any plain text or markdown file. Export your conversation from whatever app as a `.txt` or `.md` file and drop it in.

---

**Q: How do I customize how the AI analyzes transcripts?**

In Settings, there's a "Custom Prompt Addition" field. Any text you enter there gets appended to the system prompt. For example:
```
Focus on technical decisions and code architecture.
Highlight any specific file names or function names mentioned.
```

---

**Q: The app won't start on Linux — crashes with sandbox error.**

Run the fix:
```bash
sudo sysctl -w kernel.unprivileged_userns_clone=1
```

Or use the included run script which handles this automatically:
```bash
./run-source-linux.sh
```

---

**Q: Can I use a self-hosted or proxy API endpoint?**

Yes. Each provider supports an optional base URL override via environment variables:
```bash
OPENAI_BASE_URL=https://your-proxy.example.com/v1
ZAI_BASE_URL=https://your-zai-endpoint.example.com/v4
```

The base URL applies to both model fetching and inference calls.

---

**Q: Is my transcript data sent to any server other than the LLM API?**

No. Your transcript is only sent to the LLM provider you select. There's no telemetry, analytics, or external data collection. The app doesn't phone home.

---

**Q: How do I delete my processed history?**

Click the History button in the top-right of the app. Each history entry has a trash icon. You can also delete files directly from `~/.config/topsheet/history/`.
