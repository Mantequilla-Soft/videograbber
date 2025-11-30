# ✅ VideoGrabber Setup Checklist

Complete this checklist to get your VideoGrabber up and running!

## Phase 1: Initial Setup ✓

- [x] Node.js installed (`node --version`)
- [x] npm installed (`npm --version`)
- [x] Project downloaded to `/home/meno/Documents/videograbber`
- [x] Dependencies installed (`npm install`)
- [x] Configuration file created (`.env`)
- [x] Project structure verified

## Phase 2: System Dependencies

- [ ] **Python3 pip installed**
  ```bash
  sudo apt install -y python3-pip
  ```

- [ ] **yt-dlp installed** (REQUIRED for downloads)
  ```bash
  pip3 install yt-dlp
  ```
  Verify: `yt-dlp --version`

- [ ] **FFmpeg installed** (OPTIONAL, for encoding)
  ```bash
  sudo apt install -y ffmpeg
  ```
  Verify: `ffmpeg --version`

## Phase 3: Testing

- [ ] **Server starts successfully**
  ```bash
  cd /home/meno/Documents/videograbber
  npm start
  # Should see: "🎬 VideoGrabber Server running on http://localhost:3000"
  ```

- [ ] **Frontend loads**
  - Open browser: http://localhost:3000
  - Should see beautiful VideoGrabber interface
  - Stats section shows: Total Videos: 0

- [ ] **Database created**
  ```bash
  # Should exist and have tables
  sqlite3 videograbber.db ".tables"
  ```

- [ ] **Download a test video** (optional)
  ```
  1. Paste: https://www.youtube.com/watch?v=jNQXAC9IVRw
  2. Click Download
  3. Wait for completion
  4. Check ./media/ folder
  ```

## Phase 4: Configuration Fine-tuning

- [ ] **Review .env settings**
  ```bash
  nano .env
  ```
  Key settings for your Chromebook:
  - `TARGET_QUALITY=720` ✓
  - `VIDEO_CODEC=h264` ✓
  - `ENCODING_PRESET=ultrafast` ✓ (for 8GB RAM)

- [ ] **Check media folder permissions**
  ```bash
  chmod 755 media/
  ```

- [ ] **Create logs folder**
  ```bash
  mkdir -p logs
  ```

## Phase 5: Integration Setup

### Option A: Manual Startup (Simple)
- [ ] Create a desktop shortcut to start server manually
- [ ] Run: `npm start` in terminal when needed
- [ ] Access at: http://localhost:3000

### Option B: System Service (Persistent)
- [ ] Run deployment script (one-time)
  ```bash
  sudo bash deploy.sh
  ```

- [ ] Enable auto-startup
  ```bash
  sudo systemctl enable videograbber
  ```

- [ ] Start service
  ```bash
  sudo systemctl start videograbber
  ```

- [ ] Verify it's running
  ```bash
  sudo systemctl status videograbber
  ```

### Option C: Cron Job (Scheduled)
- [ ] Add to crontab
  ```bash
  crontab -e
  # Add this line to start on boot or at specific times
  @reboot cd /home/meno/Documents/videograbber && npm start > logs/startup.log 2>&1
  ```

## Phase 6: Plex/Jellyfin Integration

- [ ] **Add media folder to Plex**
  - Open Plex settings
  - Add library
  - Point to: `/home/meno/Documents/videograbber/media`

- [ ] **Add media folder to Jellyfin**
  - Open Jellyfin admin
  - Add library
  - Point to: `/home/meno/Documents/videograbber/media`

- [ ] **Test streaming**
  - Download a test video through VideoGrabber
  - Refresh your Plex/Jellyfin library
  - Stream it to verify quality

## Phase 7: Backup & Recovery

- [ ] **Backup your configuration**
  ```bash
  cp .env .env.backup
  cp videograbber.db videograbber.db.backup
  ```

- [ ] **Document custom settings**
  - Write down any changes made to `.env`
  - Save in notes or separate file

- [ ] **Set up periodic backups**
  ```bash
  # Optional: backup database weekly
  # Add to crontab: 0 0 * * 0 cp videograbber.db videograbber.db.$(date +\%Y\%m\%d)
  ```

## Phase 8: Monitoring & Maintenance

- [ ] **Check logs regularly**
  ```bash
  tail -f logs/videograbber-*.log
  ```

- [ ] **Monitor disk usage**
  ```bash
  df -h  # Check overall space
  du -sh media/  # Check video folder size
  ```

- [ ] **Monitor RAM usage during downloads**
  ```bash
  free -h
  top -p $(pgrep -f "node src/server.js")
  ```

- [ ] **Set up storage alerts**
  - Warn when storage > 400GB used (90% of 500GB)
  - Document in logs

## Phase 9: Advanced (Optional)

- [ ] **Implement cleanup script**
  ```bash
  # Delete videos older than 90 days
  find media/ -type f -mtime +90 -delete
  ```

- [ ] **Set up batch downloads**
  - Create playlist of URLs
  - Implement batch download feature

- [ ] **Add scheduled maintenance**
  - Weekly database optimization
  - Monthly cleanup of old files

- [ ] **Implement subtitles archival**
  - Configure yt-dlp to download subtitles
  - Modify downloader.js

## Troubleshooting Checklist

If something goes wrong:

- [ ] **Server won't start**
  ```bash
  # Check if port is in use
  lsof -i :3000
  # Kill process if needed
  pkill -f "node src/server.js"
  ```

- [ ] **Can't download videos**
  ```bash
  # Verify yt-dlp
  yt-dlp --version
  yt-dlp "https://www.youtube.com/watch?v=jNQXAC9IVRw"
  ```

- [ ] **Database errors**
  ```bash
  # Reset database
  rm videograbber.db
  npm start  # Will recreate
  ```

- [ ] **High CPU usage**
  ```bash
  # Change to ultrafast encoding
  nano .env
  # Set: ENCODING_PRESET=ultrafast
  # Restart server
  ```

- [ ] **Storage running low**
  ```bash
  # Check usage
  du -sh media/
  # Clean old files if needed
  ```

## Quick Reference Commands

```bash
# Start server
npm start

# Check logs
tail -f logs/videograbber-*.log

# View database
sqlite3 videograbber.db

# Count videos
sqlite3 videograbber.db "SELECT COUNT(*) FROM videos;"

# Total storage
sqlite3 videograbber.db "SELECT SUM(fileSize) FROM videos WHERE status='completed';"

# Stop server (from another terminal)
pkill -f "node src/server.js"

# Restart service (if using systemd)
sudo systemctl restart videograbber

# View service logs
sudo journalctl -u videograbber -f
```

## 📞 Support Resources

| Issue | Resource |
|-------|----------|
| yt-dlp problems | https://github.com/yt-dlp/yt-dlp/wiki |
| FFmpeg help | https://ffmpeg.org/documentation.html |
| Express.js docs | https://expressjs.com/en/api.html |
| SQLite docs | https://www.sqlite.org/docs.html |
| Node.js docs | https://nodejs.org/en/docs/ |

## Final Verification

Once everything is set up:

- [ ] Can access UI at http://localhost:3000
- [ ] Can download a test video
- [ ] Video appears in library
- [ ] File size is reasonable (< 1GB for standard video)
- [ ] Download history is tracked
- [ ] Stats show correct totals
- [ ] Can search videos
- [ ] Can see video details in modal
- [ ] Logs are being written

## Next Steps

Once all checkboxes are complete:

1. ✅ Start downloading your YouTube videos
2. ✅ Add media folder to Plex/Jellyfin
3. ✅ Stream videos on your local WiFi
4. ✅ Consider automating downloads
5. ✅ Enjoy your personal YouTube archive!

---

**Date Completed**: ___________  
**Completed By**: ___________  
**Notes**: ___________

---

**🎉 Congratulations! Your VideoGrabber is ready to use!**
