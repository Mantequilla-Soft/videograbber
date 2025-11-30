#!/bin/bash

# VideoGrabber Quick Start Script
# This script helps set up and run VideoGrabber on your Chromebook

set -e

echo "🎬 VideoGrabber Setup Assistant"
echo "================================"
echo ""

# Check Node.js
echo "✓ Checking Node.js..."
if ! command -v node &> /dev/null; then
    echo "❌ Node.js not found. Please install it first."
    exit 1
fi
NODE_VERSION=$(node --version)
echo "  Found: $NODE_VERSION"
echo ""

# Check npm
echo "✓ Checking npm..."
if ! command -v npm &> /dev/null; then
    echo "❌ npm not found. Please install it first."
    exit 1
fi
NPM_VERSION=$(npm --version)
echo "  Found: $NPM_VERSION"
echo ""

# Install dependencies
echo "✓ Installing npm packages..."
npm install --silent
echo "  Dependencies installed ✓"
echo ""

# Check for yt-dlp
echo "✓ Checking for yt-dlp..."
if command -v yt-dlp &> /dev/null; then
    YT_VERSION=$(yt-dlp --version | head -1)
    echo "  Found: $YT_VERSION"
else
    echo "  ⚠️  yt-dlp not found. Installing..."
    if ! command -v pip3 &> /dev/null; then
        echo "  Installing Python pip..."
        sudo apt install -y python3-pip
    fi
    echo "  Installing yt-dlp..."
    pip3 install --upgrade yt-dlp
    echo "  yt-dlp installed ✓"
fi
echo ""

# Check for FFmpeg (optional)
echo "✓ Checking for FFmpeg (optional)..."
if command -v ffmpeg &> /dev/null; then
    echo "  FFmpeg found ✓"
else
    echo "  ⚠️  FFmpeg not found (optional)"
    echo "  For video encoding, install with: sudo apt install -y ffmpeg"
fi
echo ""

# Create directories
echo "✓ Setting up directories..."
mkdir -p media logs
echo "  Directories ready ✓"
echo ""

# Check .env file
if [ ! -f .env ]; then
    echo "✓ Creating .env from template..."
    cp .env.example .env
    echo "  .env created ✓"
    echo "  Edit it to customize: nano .env"
else
    echo "✓ .env file exists"
fi
echo ""

echo "================================"
echo "✅ Setup Complete!"
echo "================================"
echo ""
echo "📝 Next steps:"
echo "  1. Verify config: nano .env"
echo "  2. Start server: npm start"
echo "  3. Open browser: http://localhost:3000"
echo ""
echo "💡 Tips:"
echo "  - Videos are saved to: ./media/"
echo "  - Logs are saved to: ./logs/"
echo "  - Default port: 3000"
echo "  - For 720p streaming, keep TARGET_QUALITY=720"
echo ""
echo "🚀 Ready to backup YouTube videos!"
echo ""
