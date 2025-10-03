#!/bin/bash
# TopSheet - Run from source on Linux
# Launches the Electron app in development mode with proper port management

# ── Port Configuration ──
DEV_SERVER_PORT=55391
ELECTRON_DEBUG_PORT=55725
ELECTRON_INSPECT_PORT=58160

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$SCRIPT_DIR"

# ── Colors for output ──
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

echo -e "${GREEN}=== TopSheet Launch Protocol ===${NC}"
echo "DEV_SERVER_PORT: $DEV_SERVER_PORT"
echo "ELECTRON_DEBUG_PORT: $ELECTRON_DEBUG_PORT"
echo "ELECTRON_INSPECT_PORT: $ELECTRON_INSPECT_PORT"

# ── Fix Linux Sandbox ──
fix_linux_sandbox() {
    if [ "$(cat /proc/sys/kernel/unprivileged_userns_clone 2>/dev/null)" != "1" ]; then
        echo -e "${YELLOW}Enabling Electron sandbox support (requires sudo)...${NC}"
        sudo sysctl -w kernel.unprivileged_userns_clone=1 2>/dev/null
        if [ $? -eq 0 ]; then
            echo -e "${GREEN}Sandbox enabled successfully${NC}"
        else
            echo -e "${YELLOW}Warning: Could not enable sandbox. App will run with --no-sandbox flag${NC}"
        fi
    fi
}

# ── Kill zombie processes ──
kill_zombies() {
    echo -e "${YELLOW}Scanning for zombie processes...${NC}"

    # Kill any existing electron processes
    pkill -9 -f "electron.*topsheet" 2>/dev/null && echo "Killed zombie Electron processes"
    pkill -9 -f "electron.*main.js" 2>/dev/null && echo "Killed zombie Electron main processes"

    # Kill any existing vite dev server
    pkill -9 -f "vite.*dev" 2>/dev/null && echo "Killed zombie Vite processes"

    # Kill processes on our configured ports
    for port in $DEV_SERVER_PORT $ELECTRON_DEBUG_PORT $ELECTRON_INSPECT_PORT; do
        pid=$(lsof -ti:$port 2>/dev/null)
        if [ ! -z "$pid" ]; then
            kill -9 $pid 2>/dev/null && echo "Killed process on port $port (PID: $pid)"
        fi
    done

    sleep 1
    echo -e "${GREEN}Cleanup complete${NC}"
}

# ── Check dependencies ──
check_dependencies() {
    if ! command -v node &> /dev/null; then
        echo -e "${RED}ERROR: Node.js is not installed${NC}"
        exit 1
    fi

    if ! command -v npm &> /dev/null; then
        echo -e "${RED}ERROR: npm is not installed${NC}"
        exit 1
    fi

    echo -e "${GREEN}Node version: $(node --version)${NC}"
    echo -e "${GREEN}npm version: $(npm --version)${NC}"
}

# ── Install dependencies if needed ──
install_deps() {
    if [ ! -d "node_modules" ]; then
        echo -e "${YELLOW}Installing dependencies...${NC}"
        npm install
        if [ $? -ne 0 ]; then
            echo -e "${RED}ERROR: Failed to install dependencies${NC}"
            exit 1
        fi
    else
        echo -e "${GREEN}Dependencies already installed${NC}"
    fi
}

# ── Main execution ──
fix_linux_sandbox
kill_zombies
check_dependencies
install_deps

echo -e "${GREEN}Launching TopSheet...${NC}"
echo -e "${YELLOW}Press Ctrl+C to stop${NC}"
echo ""

# Export port for Vite (already configured in vite.config.ts but export just in case)
export VITE_PORT=$DEV_SERVER_PORT

# Run the app
npm run electron:dev
