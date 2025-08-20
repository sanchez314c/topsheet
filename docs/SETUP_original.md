# TopSheet Setup Guide

## Prerequisites

### 1. Install Node.js
```bash
# Install via Homebrew
brew install node

# Verify installation
node --version  # Should show v20.x or higher
npm --version   # Should show v10.x or higher
```

## Project Initialization

### 2. Initialize the Project
```bash
cd /Volumes/apfsRAID/Development/Testing/transcript-topsheet

# Create TopSheet directory
mkdir -p topsheet
cd topsheet

# Initialize npm project
npm init -y

# Install Electron + Vite + React + TypeScript
npm install --save-dev electron electron-builder vite @vitejs/plugin-react
npm install --save-dev typescript @types/react @types/react-dom @types/node
npm install react react-dom

# Install UI libraries
npm install tailwindcss postcss autoprefixer
npm install @headlessui/react lucide-react framer-motion

# Install data visualization
npm install recharts react-flow-renderer

# Install utilities
npm install electron-store @anthropic-ai/sdk
```

### 3. Create Directory Structure
```bash
# From topsheet/ directory
mkdir -p electron/{ipc,utils}
mkdir -p src/{components/{layout,transcript,visualization,common},pages,hooks,context,services,types,styles}
mkdir -p assets/{icons,images}
mkdir -p prompts
```

## Configuration Files

After Node.js is installed, I'll generate:
- `package.json` (scripts and dependencies)
- `tsconfig.json` (TypeScript configuration)
- `vite.config.ts` (Vite bundler config)
- `electron-builder.json` (App packaging)
- `tailwind.config.js` (Styling)

## Quick Start Commands

```bash
# Development
npm run dev          # Start Electron + Vite dev server

# Build
npm run build        # Build React app
npm run build:mac    # Package for macOS
npm run build:win    # Package for Windows
npm run build:linux  # Package for Linux
```

## Next Steps

1. Install Node.js: `brew install node`
2. Run the initialization commands above
3. Let me know when done, and I'll create all the config files and starter code!
