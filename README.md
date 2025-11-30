# 🎬 VideoGrabber - YouTube Video Backup Tool

A modern, lightweight web application that allows you to easily backup YouTube videos locally, optimized for streaming on low-power servers like your Chromebook.

## 🌟 Features

- **Easy Download**: Paste YouTube URL and download with one click
- **Quality Optimization**: Automatically optimizes videos to 720p for efficient storage
- **Smart Fallback**: Encodes videos to target quality if higher resolution is available
- **Audio Only**: Download just the audio as MP3
- **Video Library**: Beautiful, searchable library of all downloaded videos
- **Download History**: Track all your download activities
- **Progress Tracking**: Real-time download status and file sizes
- **Metadata Display**: View video duration, quality, file size, and thumbnail
- **Cancel/Pause**: Stop downloads in progress
- **Storage Stats**: Monitor total storage usage

## 💻 Requirements

- Node.js 12+ (included in your setup)
- npm (included in your setup)
- FFmpeg (optional, for advanced encoding)
- yt-dlp (for YouTube downloading)
- 500GB+ storage space (your Chromebook's capacity)
- SQLite3

## 🚀 Quick Start

### 1. Install Dependencies

```bash
cd videograbber
npm install
```

### 2. Setup Environment

Copy the example configuration:

```bash
cp .env.example .env
```

Edit `.env` with your preferred settings:

```env
PORT=3000
TARGET_QUALITY=720
VIDEO_CODEC=h264
AUDIO_BITRATE=192
MEDIA_FOLDER=./media
ENABLE_ENCODING=true
ENCODING_PRESET=medium
```

### 3. Install System Dependencies (Chromebook)

```bash
# Install yt-dlp (YouTube downloader)
sudo apt install -y python3-pip
pip3 install yt-dlp

# Install FFmpeg (optional, for encoding)
sudo apt install -y ffmpeg
```

### 4. Start the Server

```bash
npm start
```

The application will be available at `http://localhost:3000`

## 📋 Configuration Options

### Quality Settings

- **TARGET_QUALITY** (default: 720): Target video resolution in pixels
- **VIDEO_CODEC** (default: h264): Codec for encoding (h264 or vp9)
- **AUDIO_BITRATE** (default: 192): Audio bitrate in kbps (128, 192, 256)

### Storage

- **MEDIA_FOLDER** (default: ./media): Base media directory (backwards compatible)
- **MEDIA_VIDEO_FOLDER** (default: ./media/video): Subfolder where video files (mp4/mkv) are stored
- **MEDIA_AUDIO_FOLDER** (default: ./media/audio): Subfolder where audio-only files (mp3) are stored
- **MAX_FILE_SIZE** (default: 0): Maximum file size in MB (0 = unlimited)

If `MEDIA_VIDEO_FOLDER` / `MEDIA_AUDIO_FOLDER` are not set, the application will create and use `MEDIA_FOLDER/video` and `MEDIA_FOLDER/audio` respectively.

Migration (if you already have files in `./media`):

```bash
# create subfolders and move common formats
mkdir -p ./media/video ./media/audio
mv ./media/*.mp4 ./media/video/ 2>/dev/null || true
mv ./media/*.mkv ./media/video/ 2>/dev/null || true
mv ./media/*.mp3 ./media/audio/ 2>/dev/null || true
# Optionally update DB filepath entries (use with care)
# sqlite3 videograbber.db "UPDATE videos SET filepath = 'media/video/' || filename WHERE filename LIKE '%.mp4' OR filename LIKE '%.mkv';"
# sqlite3 videograbber.db "UPDATE videos SET filepath = 'media/audio/' || filename WHERE filename LIKE '%.mp3';"
```

### Encoding

- **ENABLE_ENCODING** (default: true): Automatically encode videos to target quality
- **ENCODING_PRESET** (default: medium): FFmpeg preset for encoding speed vs quality
  - ultrafast: Fastest encoding
  - fast: Good balance
  - medium: Default
  - slow: Better quality

## 🎯 Usage Guide

### Downloading Videos

1. Visit `http://localhost:3000` in your browser
2. Paste a YouTube URL in the input field
3. Optionally check "Audio Only" for MP3 downloads
4. Click "Download"
5. Monitor the progress in the Video Library tab

### Managing Your Library

- **Search**: Use the search box to find videos by title
- **View Details**: Click on a video card to see full information
- **Cancel Download**: Stop an in-progress download
- **Check Storage**: View total storage used in the stats section

### Download History

- Track all downloads in the "Download History" tab
- See timestamps and action details

## 📊 Folder Structure

```
videograbber/
├── src/
│   ├── server.js           # Express server setup
│   ├── config.js           # Configuration management
│   ├── database.js         # SQLite database setup
│   ├── utils/
│   │   └── logger.js       # Logging utility
│   ├── services/
│   │   └── downloader.js   # YouTube download logic
│   └── routes/
│       └── api.js          # API endpoints
├── public/
│   ├── index.html          # Main UI
│   ├── styles.css          # Styling
│   └── app.js              # Frontend logic
├── media/                  # Downloaded videos stored here
├── logs/                   # Application logs
├── package.json            # Dependencies
├── .env.example            # Configuration template
└── videograbber.db         # SQLite database
```

## 🔌 API Endpoints

### Videos
- `GET /api/videos` - Get all videos
- `GET /api/videos/:id` - Get single video
- `POST /api/download` - Start download
- `POST /api/videos/:id/cancel` - Cancel download
- `POST /api/videos/:id/pause` - Pause download

### Other
- `GET /api/stats` - Server statistics
- `GET /api/history` - Download history

## 🛠️ Troubleshooting

### Video download fails

**Error:** "yt-dlp: command not found"
- **Solution**: Install yt-dlp with `pip3 install yt-dlp`

**Error:** "Unable to fetch video information"
- **Solution**: Check your internet connection and YouTube URL validity

### High CPU usage during encoding

**Solution**: Change `ENCODING_PRESET` to `ultrafast` in `.env`

### Storage filling up quickly

**Solutions**:
- Use Audio Only option for music videos
- Lower `TARGET_QUALITY` to reduce file sizes
- Implement a cleanup script to remove old videos

### Slow streaming on WiFi

**Solution**: Ensure videos are encoded to 720p max. Check `TARGET_QUALITY` in `.env`

## 📝 Logging

Application logs are saved to `logs/videograbber-YYYY-MM-DD.log`

Check logs for debugging:
```bash
tail -f logs/videograbber-*.log
```

## 🎬 Example Workflows

### Archive a YouTube Channel

1. Get the channel URL
2. Use yt-dlp to generate a list of videos
3. Download videos one by one through the UI
4. Monitor in the Video Library

### Music Archival

1. Check "Audio Only"
2. Download music videos
3. Files are saved as MP3 for streaming

### Personal Documentary

1. Download source videos in 720p
2. Use metadata view to organize by date
3. Stream through Plex/Jellyfin

## 🚀 Performance Tips

1. **For your Chromebook's 8GB RAM**:
   - Set `ENCODING_PRESET=ultrafast` to avoid memory issues
   - Close other applications during downloads
   - Monitor with `top` command

2. **For 500GB storage**:
   - 720p videos average 400MB-800MB per hour
   - Estimate ~40-60 full-length movies
   - Use Audio Only for music (20-50MB per song)

3. **For WiFi streaming**:
   - Always use 720p max
   - H.264 codec recommended (better compatibility)
   - Test with Plex/Jellyfin before archiving large libraries

## 🔗 Jellyfin Integration (Optional)

If you run Jellyfin and want VideoGrabber to trigger library scans after downloads, configure the following environment variables in your local `.env` (do NOT commit real keys to source control):

- `JELLYFIN_URL` — e.g. `http://localhost:8096` or `http://192.168.1.107:8096`
- `JELLYFIN_API_KEY` — your Jellyfin API key (X-Emby-Token)
- `JELLYFIN_SECTION_ID` — optional, refresh only this library section (leave blank to refresh all)
- `JELLYFIN_REFRESH_ON_COMPLETE` — `true` or `false`

Quick curl examples (replace API key / section id as appropriate):

- List library sections:

  curl -H "X-Emby-Token: YOUR_API_KEY" "http://JELLYFIN_HOST:8096/Library/Sections"

- Trigger full refresh:

  curl -X POST "http://JELLYFIN_HOST:8096/Library/Refresh" -H "X-Emby-Token: YOUR_API_KEY"

- Trigger section refresh:

  curl -X POST "http://JELLYFIN_HOST:8096/Library/Refresh?Ids=SECTION_ID" -H "X-Emby-Token: YOUR_API_KEY"

Notes:
- Jellyfin may return 204 No Content for refresh requests — check HTTP status (use `-v` or `-w "%{http_code}"` with curl).
- Store your API key only in `.env`; this app will read it at runtime if `JELLYFIN_REFRESH_ON_COMPLETE` is enabled.

## 🔄 Jellyfin Integration (optional)

You can have VideoGrabber notify Jellyfin to refresh its library after a download completes. This is optional but useful if Jellyfin is running on the same server and you want media available immediately.

How to enable
1. Add the following to your `.env` (do NOT commit your API key):

```env
JELLYFIN_URL=http://your-jellyfin-host:8096
JELLYFIN_API_KEY=YOUR_API_KEY_HERE
# Optional: restrict refresh to a single library section
JELLYFIN_SECTION_ID=
JELLYFIN_REFRESH_ON_COMPLETE=true
```

2. Restart VideoGrabber so it loads the updated `.env`.

3. The app will POST to Jellyfin's `/Library/Refresh` endpoint after successful downloads. If you prefer to test manually, use the curl examples in this README.

Security note
- Keep `JELLYFIN_API_KEY` private. Do not commit `.env` with real keys to Git.
- If running on a public network, prefer HTTPS for your Jellyfin URL and restrict access by firewall or network scoping.

## 🔒 Privacy & Publishing

This project is intended for personal use and can be shared publicly. Before publishing to a public GitHub repository:

- Remove or do NOT commit any real API keys, credentials, or personal information.
- Keep your `.env` file local. The repository already includes a `.gitignore` entry for `.env` — verify before pushing.
- Replace any machine-specific paths or usernames in configuration or systemd templates.

App name note: the local app name used in development may be `audiograbber` — this is an internal/local label and not tied to any external accounts.

## 🚀 Contributing & Publishing

If you plan to publish this repository:

1. Verify `.gitignore` contains `.env` and other sensitive paths.
2. Remove any plaintext keys from tracked files (use `git rm --cached` to untrack if necessary).
3. Add a short `CONTRIBUTING.md` if you expect pull requests; otherwise include usage notes in the README.
4. When adding a remote and pushing for the first time:

  git remote add origin <your-github-repo-url>
  git branch -M main
  git push -u origin main

That's it — your project should be ready to initialize and push. Good luck!

## 📄 License

MIT

## 🤝 Contributing

This is a personal project. Feel free to modify and extend it for your needs!

## 📧 Support

For issues with:
- **yt-dlp**: Check https://github.com/yt-dlp/yt-dlp
- **FFmpeg**: Check https://ffmpeg.org/
- **Express**: Check https://expressjs.com/

---

**Made with ❤️ for archiving YouTube videos on low-power servers**
