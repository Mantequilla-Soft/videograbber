#!/usr/bin/env bash
set -euo pipefail

# VideoGrabber one-shot installer
# - installs system deps when possible (Debian/Ubuntu via apt)
# - ensures Node >=18 via nvm
# - installs/updates yt-dlp (pip user or standalone binary)
# - ensures ffmpeg is installed (via apt or checks existing)
# - runs npm install in project root
# - creates media/ (with video/ and audio/) and logs/ folders with correct permissions
# - optional: migrate existing media files into subfolders (pass --migrate or set MIGRATE_MEDIA=true)

PROJECT_DIR="$(cd "$(dirname "$0")/.." && pwd)"
cd "$PROJECT_DIR"

MIGRATE=false
if [ "${MIGRATE_MEDIA:-}" = "true" ] || [ "${MIGRATE_MEDIA:-}" = "1" ]; then
  MIGRATE=true
fi
for arg in "$@"; do
  if [ "$arg" = "--migrate" ] || [ "$arg" = "-m" ]; then
    MIGRATE=true
  fi
done

USER_NAME="$(id -un)"
SUDO_CMD=""
if [ "$(id -u)" -ne 0 ]; then
  SUDO_CMD="sudo"
fi

echo "[videograbber] Installer starting in: $PROJECT_DIR"

# Helper: command exists
cmd_exists() { command -v "$1" >/dev/null 2>&1; }

# 1) Install system packages (apt-get)
if cmd_exists apt-get; then
  echo "[videograbber] Detected apt-get. Installing system packages (curl, ca-certificates, python3-pip, ffmpeg, git)..."
  $SUDO_CMD apt-get update -y
  $SUDO_CMD apt-get install -y curl ca-certificates python3-pip ffmpeg git build-essential || true
else
  echo "[videograbber] apt-get not found. Skipping package install. Please ensure ffmpeg, python3-pip and curl are installed on your system." 
fi

# 2) Ensure ~/.local/bin is on PATH for this session and persisted to ~/.profile and ~/.bashrc
if ! echo "$PATH" | grep -q "$HOME/.local/bin"; then
  echo "[videograbber] Adding ~/.local/bin to PATH for this session"
  export PATH="$HOME/.local/bin:$PATH"
fi
if ! grep -q 'export PATH=.*\.local/bin' "$HOME/.profile" 2>/dev/null; then
  echo 'export PATH="$HOME/.local/bin:$PATH"' >> "$HOME/.profile" || true
  echo "[videograbber] Appended ~/.local/bin export to ~/.profile"
fi
if ! grep -q 'export PATH=.*\.local/bin' "$HOME/.bashrc" 2>/dev/null; then
  echo 'export PATH="$HOME/.local/bin:$PATH"' >> "$HOME/.bashrc" || true
  echo "[videograbber] Appended ~/.local/bin export to ~/.bashrc"
fi

# 3) Install or ensure Node >= 18 using nvm
NEED_NODE_SETUP=0
if cmd_exists node; then
  NODE_VER=$(node -v | sed 's/v//')
  NODE_MAJOR=$(echo "$NODE_VER" | cut -d. -f1)
  if [ "$NODE_MAJOR" -lt 18 ]; then
    NEED_NODE_SETUP=1
  fi
else
  NEED_NODE_SETUP=1
fi

if [ "$NEED_NODE_SETUP" -eq 1]; then
  echo "[videograbber] Installing nvm and Node 18 LTS (if not present)"
  if [ ! -d "$HOME/.nvm" ]; then
    curl -fsSL https://raw.githubusercontent.com/nvm-sh/nvm/v0.39.6/install.sh | bash
  fi
  # shellcheck disable=SC1090
  export NVM_DIR="$HOME/.nvm"
  [ -s "$NVM_DIR/nvm.sh" ] && . "$NVM_DIR/nvm.sh"
  nvm install 18 || nvm install --lts || true
  nvm alias default 18 || true
  echo "[videograbber] Node version: $(node -v 2>/dev/null || echo 'node not found')"
else
  echo "[videograbber] Existing Node version is sufficient: $(node -v)"
fi

# 4) Install/upgrade yt-dlp
install_ytdlp_with_pip() {
  echo "[videograbber] Installing/upgrading yt-dlp via pip (user)"
  if cmd_exists pip3; then
    python3 -m pip install --user -U yt-dlp
  else
    python3 -m pip install --user -U yt-dlp
  fi
}

if cmd_exists yt-dlp; then
  echo "[videograbber] yt-dlp is already installed: $(yt-dlp --version 2>/dev/null || true)"
  echo "[videograbber] Attempting to upgrade yt-dlp (pip user)"
  install_ytdlp_with_pip || true
else
  # Try pip user install first
  install_ytdlp_with_pip || true
  if ! cmd_exists yt-dlp; then
    echo "[videograbber] pip install didn't expose yt-dlp on PATH. Attempting to install standalone binary to /usr/local/bin"
    BINARY_URL="https://github.com/yt-dlp/yt-dlp/releases/latest/download/yt-dlp"
    if $SUDO_CMD sh -c "curl -L $BINARY_URL -o /usr/local/bin/yt-dlp"; then
      $SUDO_CMD chmod a+rx /usr/local/bin/yt-dlp
    else
      echo "[videograbber] Failed to write /usr/local/bin/yt-dlp. You may need to install yt-dlp manually or ensure ~/.local/bin is on your PATH"
    fi
  fi
fi

if cmd_exists yt-dlp; then
  echo "[videograbber] yt-dlp available: $(yt-dlp --version 2>/dev/null || true)"
else
  echo "[videograbber] WARNING: yt-dlp not found. Downloads will fail until yt-dlp is installed and on PATH."
fi

# 5) Verify ffmpeg
if cmd_exists ffmpeg; then
  echo "[videograbber] ffmpeg found: $(ffmpeg -version | head -n1)"
else
  echo "[videograbber] ffmpeg not found. Attempting to install via apt (if available)"
  if cmd_exists apt-get; then
    $SUDO_CMD apt-get install -y ffmpeg || true
  else
    echo "[videograbber] Please install ffmpeg manually (apt, brew, pacman, etc.)"
  fi
fi

# 6) Create media and logs folders and subfolders
echo "[videograbber] Creating media/ (with video/ and audio/) and logs/ folders"
mkdir -p "$PROJECT_DIR/media/video" "$PROJECT_DIR/media/audio" "$PROJECT_DIR/logs"
chown -R "$USER_NAME":"$USER_NAME" "$PROJECT_DIR/media" "$PROJECT_DIR/logs" || true

# Optional: migrate existing loose media files into subfolders
if [ "$MIGRATE" = true ]; then
  echo "[videograbber] Migrating existing media files into subfolders (video/audio)"
  mv "$PROJECT_DIR"/*.mp4 "$PROJECT_DIR/media/video/" 2>/dev/null || true
  mv "$PROJECT_DIR"/*.mkv "$PROJECT_DIR/media/video/" 2>/dev/null || true
  mv "$PROJECT_DIR"/*.mp3 "$PROJECT_DIR/media/audio/" 2>/dev/null || true
  echo "[videograbber] Migration complete. You may want to update DB filepath entries manually if needed (see README)."
fi

# 7) Install npm dependencies
if cmd_exists npm; then
  echo "[videograbber] Installing npm dependencies (npm ci if package-lock.json exists)"
  if [ -f package-lock.json ]; then
    npm ci --no-audit --no-fund
  else
    npm install --no-audit --no-fund
  fi
else
  echo "[videograbber] npm not found. Ensure Node/NPM installation succeeded. You may need to open a new shell to load nvm." 
fi

# 8) Create a generic systemd unit template (non-doxing) with placeholders - user should update paths before enabling
SYSTEMD_UNIT_PATH="$PROJECT_DIR/setup/videograbber.service.template"
cat > "$SYSTEMD_UNIT_PATH" <<'UNIT'
[Unit]
Description=VideoGrabber Node.js Service
After=network.target

[Service]
Type=simple
# Replace WORKING_DIRECTORY and USER with appropriate values before enabling
# Example: WorkingDirectory=/home/youruser/path/to/videograbber
WorkingDirectory=WORKING_DIRECTORY
# Use a shell to ensure nvm or user environment can be loaded if necessary
ExecStart=/bin/bash -lc 'cd "WORKING_DIRECTORY" && npm start'
Restart=on-failure

[Install]
WantedBy=multi-user.target
UNIT

echo "[videograbber] Created optional systemd unit template at: $SYSTEMD_UNIT_PATH"

echo "[videograbber] Installation steps completed. Next steps:"
echo "  - Open a new shell or run: source ~/.profile or source ~/.bashrc to load ~/.local/bin and nvm"
echo "  - Verify yt-dlp: which yt-dlp || echo 'yt-dlp not on PATH'"
echo "  - Start the server: npm start (or use the VSCode task 'Start VideoGrabber Server')"
echo "  - If you moved media files, consider updating DB filepath entries as described in README.md"

echo "[videograbber] Done."
