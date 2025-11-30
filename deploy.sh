#!/bin/bash

# VideoGrabber - Production Deployment Guide
# For running VideoGrabber as a persistent service on your Chromebook

echo "🚀 VideoGrabber - Deployment Setup"
echo "===================================="
echo ""

# Get installation path
INSTALL_PATH="/home/meno/Documents/videograbber"
SERVICE_NAME="videograbber"
SERVICE_FILE="/etc/systemd/system/${SERVICE_NAME}.service"

echo "📍 Installation path: $INSTALL_PATH"
echo ""

# Check if running as root for systemd setup
if [ "$EUID" -eq 0 ]; then
    echo "✓ Creating systemd service..."
    
    cat > "$SERVICE_FILE" <<EOF
[Unit]
Description=VideoGrabber - YouTube Backup Service
After=network.target

[Service]
Type=simple
User=$SUDO_USER
WorkingDirectory=$INSTALL_PATH
Environment="NODE_ENV=production"
ExecStart=$(which node) $INSTALL_PATH/src/server.js
Restart=on-failure
RestartSec=10
StandardOutput=append:$INSTALL_PATH/logs/systemd.log
StandardError=append:$INSTALL_PATH/logs/systemd.log

[Install]
WantedBy=multi-user.target
EOF

    systemctl daemon-reload
    echo "✓ Service file created at: $SERVICE_FILE"
    echo ""
    echo "To start the service:"
    echo "  sudo systemctl start $SERVICE_NAME"
    echo ""
    echo "To enable at boot:"
    echo "  sudo systemctl enable $SERVICE_NAME"
    echo ""
    echo "To check status:"
    echo "  sudo systemctl status $SERVICE_NAME"
    echo ""
    echo "To view logs:"
    echo "  sudo journalctl -u $SERVICE_NAME -f"
    
else
    echo "ℹ️  Run this script with sudo to set up as a system service:"
    echo "  sudo bash $0"
    echo ""
    echo "For manual startup, use:"
    echo "  npm start"
fi

echo ""
echo "✅ Deployment setup complete!"
