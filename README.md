# TopSheet

**Chat Intelligence Platform** - Transform scattered chat transcripts into actionable intelligence.

![TopSheet](https://img.shields.io/badge/version-1.0.0-blue)
![Electron](https://img.shields.io/badge/Electron-28.1.0-47848F?logo=electron)
![React](https://img.shields.io/badge/React-18.2.0-61DAFB?logo=react)
![TypeScript](https://img.shields.io/badge/TypeScript-5.3.3-3178C6?logo=typescript)

---

## 🎯 What is TopSheet?

TopSheet analyzes your chat transcripts (from Claude, ChatGPT, or any AI conversations) and:

- **Extracts Insights**: Automatically digests conversations into structured topsheets
- **Tracks Patterns**: Identifies recurring themes and concepts across multiple chats
- **Visualizes Evolution**: Shows how ideas developed over time with interactive timelines
- **Finds Opportunities**: AI synthesis identifies business ideas and action items
- **Creates Knowledge Graphs**: Connects related concepts visually

Built with **Electron + React + TypeScript** for macOS, Windows, and Linux.

---

## 🚀 Quick Start

### Prerequisites

- Node.js 20.x or higher
- npm or yarn

### Installation

```bash
# Navigate to project directory
cd /Volumes/apfsRAID/Development/Testing/transcript-topsheet

# Install dependencies
npm install

# Start development server
npm run dev
```

The app will launch in development mode with hot reload enabled.

---

## 📦 Build for Distribution

```bash
# Build for your current platform
npm run electron:build

# Or build for specific platforms
npm run build:mac      # macOS (.dmg)
npm run build:win      # Windows (.exe)
npm run build:linux    # Linux (.AppImage)
```

Output will be in the `release/` directory.

---

## 🛠️ Project Structure

```
topsheet/
├── electron/              # Electron main process
│   ├── main.ts           # App entry point
│   ├── preload.ts        # IPC bridge (security)
│   ├── ipc/              # IPC handlers
│   └── utils/            # Helper functions
│
├── src/                  # React renderer process
│   ├── App.tsx           # Root component
│   ├── main.tsx          # React entry point
│   ├── components/       # UI components
│   ├── pages/            # Page components
│   ├── hooks/            # Custom React hooks
│   ├── services/         # Business logic
│   └── styles/           # CSS files
│
├── prompts/              # AI prompts
│   └── digest-prompt.md  # Topsheet generation prompt
│
└── assets/               # Static assets
```

---

## 🎨 Features

### Phase 1: Core (Current)
- ✅ Electron + React + TypeScript setup
- ✅ Modern UI with Tailwind CSS
- ✅ Dark theme optimized
- 🚧 File upload and processing
- 🚧 Claude API integration
- 🚧 Local data storage

### Phase 2: Intelligence (Coming Soon)
- 📋 Cross-chat pattern recognition
- 📋 Timeline visualization
- 📋 Concept tracking
- 📋 Search and filtering

### Phase 3: Synthesis (Roadmap)
- 📋 Business opportunity identification
- 📋 Knowledge graph visualization
- 📋 Export and sharing
- 📋 Auto-update system

---

## 🔧 Development

### Tech Stack

**Frontend:**
- React 18
- TypeScript 5
- Tailwind CSS
- Lucide React (icons)
- Framer Motion (animations)

**Backend:**
- Electron 28
- Node.js
- Better-SQLite3 (database)
- Anthropic SDK (Claude API)

**Build Tools:**
- Vite (fast bundler)
- electron-builder (packaging)

### Available Scripts

```bash
npm run dev              # Start dev server
npm run build            # Build React app
npm run electron:build   # Package Electron app
npm run preview          # Preview production build
```

---

## 💡 Usage

1. **Upload Transcript**: Drag and drop your chat .txt or .md files
2. **AI Processing**: TopSheet sends to Claude API for analysis
3. **View Topsheet**: See extracted insights, topics, and opportunities
4. **Track Patterns**: Upload more chats to see cross-conversation analysis
5. **Explore Intelligence**: Use timeline, graphs, and opportunity cards

---

## 🔐 Privacy & Security

- **Local Processing**: All data stays on your machine
- **No Telemetry**: Zero tracking or external data collection
- **Encrypted Storage**: API keys stored securely with electron-store
- **Context Isolation**: Electron security best practices enabled

---

## ⚙️ Configuration

First-time setup requires:
1. **Claude API Key**: Add in Settings → API Configuration
2. **Storage Location**: Choose where to save processed data (default: ~/Documents/TopSheet)

---

## 📝 Roadmap

### v1.0.0 (Current)
- Basic transcript upload and processing
- Claude API integration
- Single topsheet view

### v1.1.0
- Multi-transcript library
- Search and filter
- Timeline visualization

### v1.2.0
- Pattern recognition engine
- Concept tracking across chats
- Knowledge graph visualization

### v1.3.0
- Business opportunity synthesis
- Export functionality (PDF, MD, JSON)
- Sharing features

### v2.0.0
- Real-time chat integration
- Collaboration features
- API for programmatic access

---

## 🤝 Contributing

This is a personal project by Jason (user) for portfolio demonstration and learning.

---

## 📄 License

MIT License - see LICENSE file for details

---

## 🎯 About

Created as part of a career pivot into AI development. Demonstrates:
- Electron desktop app development
- React + TypeScript frontend skills
- AI integration (Claude API)
- Data visualization
- Systems thinking and architecture

**Built with SuperClaude assistance** 🤖

---

## 📞 Support

For issues or questions:
- Create an issue in the repository
- Contact: jason@example.com (update with your email)

---

**TopSheet** - Because every conversation has value. Extract it. 💎
