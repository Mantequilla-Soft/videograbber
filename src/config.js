require('dotenv').config();
const path = require('path');

// Base media folder (backwards compatible with MEDIA_FOLDER)
const MEDIA_FOLDER = process.env.MEDIA_FOLDER || path.join(__dirname, '../media');

module.exports = {
  // Server
  port: process.env.PORT || 3000,
  nodeEnv: process.env.NODE_ENV || 'development',

  // Video Quality
  targetQuality: parseInt(process.env.TARGET_QUALITY) || 720,
  videoCodec: process.env.VIDEO_CODEC || 'h264',
  audioBitrate: process.env.AUDIO_BITRATE || '192',
  
  // Storage
  mediaFolder: MEDIA_FOLDER,
  // Separate folders for video and audio; if not set, fall back to subfolders
  mediaVideoFolder: process.env.MEDIA_VIDEO_FOLDER || path.join(MEDIA_FOLDER, 'video'),
  mediaAudioFolder: process.env.MEDIA_AUDIO_FOLDER || path.join(MEDIA_FOLDER, 'audio'),
  maxFileSize: parseInt(process.env.MAX_FILE_SIZE) || 0,
  
  // Database
  databasePath: process.env.DATABASE_PATH || path.join(__dirname, '../videograbber.db'),
  
  // Encoding
  enableEncoding: process.env.ENABLE_ENCODING === 'true' || true,
  encodingPreset: process.env.ENCODING_PRESET || 'medium',

  // Jellyfin integration (optional)
  // Example: JELLYFIN_URL=http://localhost:8096
  jellyfinUrl: process.env.JELLYFIN_URL || '',
  // API key (X-Emby-Token). Do NOT commit this to source control.
  jellyfinApiKey: process.env.JELLYFIN_API_KEY || '',
  // Library section id to refresh after downloads (optional)
  jellyfinSectionId: process.env.JELLYFIN_SECTION_ID || '',
  // Whether to call Jellyfin refresh on completion
  jellyfinRefreshOnComplete: (process.env.JELLYFIN_REFRESH_ON_COMPLETE === 'true') || false,
  // Retry settings for the refresh call
  jellyfinRetryCount: parseInt(process.env.JELLYFIN_RETRY_COUNT || '3'),
  jellyfinRetryDelayMs: parseInt(process.env.JELLYFIN_RETRY_DELAY_MS || '2000')
};
