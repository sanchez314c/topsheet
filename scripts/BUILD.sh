#!/bin/bash

# TopSheet Build Script
# Builds macOS .dmg installer

echo "🚀 Building TopSheet for macOS..."
echo ""

cd /Volumes/apfsRAID/Development/Testing/transcript-topsheet

# Install dependencies
echo "📦 Installing dependencies..."
npm install

# Build the app
echo "🔨 Building Electron app..."
npm run build

# Package for macOS
echo "📱 Packaging for macOS..."
npm run build:mac

echo ""
echo "✅ Build complete!"
echo "📂 Installer location: release/TopSheet.dmg"
echo ""
echo "You can now:"
echo "1. Open release/TopSheet.dmg"
echo "2. Drag TopSheet to Applications folder"
echo "3. Launch TopSheet from Applications"
