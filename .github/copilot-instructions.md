<!-- Use this file to provide workspace-specific custom instructions to Copilot. For more details, visit https://code.visualstudio.com/docs/copilot/copilot-customization#_use-a-githubcopilotinstructionsmd-file -->

# VideoGrabber Development Guidelines

## Project Overview
VideoGrabber is a lightweight YouTube video backup tool designed for low-power servers (like Chromebooks). The application consists of:
- **Backend**: Node.js/Express server with SQLite database
- **Frontend**: Modern vanilla JavaScript web interface
- **Core Feature**: Download YouTube videos optimized for 720p streaming

## Architecture

### Backend Structure
- `src/server.js` - Express server entry point
- `src/config.js` - Configuration management (reads from .env)
- `src/database.js` - SQLite database initialization and async helpers
- `src/services/downloader.js` - YouTube download and video processing logic
- `src/routes/api.js` - REST API endpoints
- `src/utils/logger.js` - Logging utility

### Frontend Structure
- `public/index.html` - Main HTML template with responsive design
- `public/styles.css` - Modern CSS with gradient design
- `public/app.js` - Vanilla JavaScript app class with event handling

## Key Features to Maintain

1. **Video Quality Optimization**
   - Target: 720p max (configurable in .env)
   - Fallback to best available if < 720p
   - Encode to 720p if > 720p (using FFmpeg)
   - Use H.264 codec for compatibility

2. **Audio-Only Downloads**
   - Support MP3 conversion for music videos
   - Optimize bitrate (192kbps default)

3. **Download Management**
   - Background download processing
   - Cancel/Pause functionality (in progress)
   - Real-time progress tracking in UI

4. **Database Schema**
   - Videos table: tracks all downloads with metadata
   - Download History table: audit trail of all actions
   - Foreign key constraints for data integrity

## Development Guidelines

### Adding New Features

1. **Backend Endpoints**: Add to `src/routes/api.js`
2. **Database Operations**: Use `dbAsync` helpers for promises
3. **Download Logic**: Extend `VideoDownloader` class in `src/services/downloader.js`
4. **Frontend UI**: Update `public/app.js` and `public/styles.css`

### Configuration
- All settings read from `.env` file
- Use `src/config.js` to access configuration
- Provide `.env.example` with defaults

### Database Operations
```javascript
// Always use promises for async database operations
const result = await dbAsync.run(sql, params);
const row = await dbAsync.get(sql, params);
const rows = await dbAsync.all(sql, params);
```

### Logging
```javascript
const logger = require('./utils/logger');
logger.info('message', 'optional data');
logger.error('message', 'optional data');
logger.warn('message', 'optional data');
```

### API Response Format
```javascript
// Success
res.json({ success: true, data: {...} });

// Error
res.status(400).json({ error: 'Error message' });
```

## Performance Considerations

1. **For 8GB RAM Chromebook**:
   - Use `ENCODING_PRESET=ultrafast` as default
   - Implement memory-efficient streaming for downloads
   - Consider file chunking for large videos

2. **For 500GB Storage**:
   - Monitor disk space in stats endpoint
   - Implement cleanup/archival warnings at 90%
   - Support for external storage mounting

3. **For WiFi Streaming**:
   - Always maintain 720p max
   - H.264 codec for better WiFi compatibility
   - Consider bitrate optimization

## Testing Checklist
- [ ] Download regular YouTube video
- [ ] Download with audio-only flag
- [ ] Cancel download mid-way
- [ ] Search functionality in library
- [ ] Download history tracking
- [ ] Storage stats accuracy
- [ ] Large file handling (>1GB)
- [ ] Network interruption recovery

## Security Notes
- Validate YouTube URLs before processing
- Sanitize filenames to prevent injection
- Implement rate limiting if needed
- Use environment variables for sensitive config
- Validate file sizes before download

## Future Enhancements
- [ ] Pause/Resume functionality
- [ ] Batch download support
- [ ] Advanced filtering/sorting
- [ ] Export library metadata
- [ ] Automatic cleanup by date
- [ ] Subtitles archival
- [ ] Video quality selection UI
- [ ] Disk usage warnings/limits
