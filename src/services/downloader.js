const { spawn } = require('child_process');
const path = require('path');
const fs = require('fs');
const config = require('../config');
const logger = require('../utils/logger');
const { dbAsync } = require('../database');

class VideoDownloader {
  constructor() {
    this.ensureMediaFolder();
  }

  ensureMediaFolder() {
    if (!fs.existsSync(config.mediaFolder)) {
      fs.mkdirSync(config.mediaFolder, { recursive: true });
      logger.info(`Created media folder: ${config.mediaFolder}`);
    }

    // Ensure video/audio subfolders exist
    if (!fs.existsSync(config.mediaVideoFolder)) {
      fs.mkdirSync(config.mediaVideoFolder, { recursive: true });
      logger.info(`Created media video folder: ${config.mediaVideoFolder}`);
    }
    if (!fs.existsSync(config.mediaAudioFolder)) {
      fs.mkdirSync(config.mediaAudioFolder, { recursive: true });
      logger.info(`Created media audio folder: ${config.mediaAudioFolder}`);
    }
  }

  async downloadVideo(youtubeUrl, audioOnly = false) {
    let videoRecordId = null;

    try {
      logger.info(`Starting download: ${youtubeUrl}, audioOnly: ${audioOnly}`);

      // Get video info first
      const videoInfo = await this.getVideoInfo(youtubeUrl);
      if (!videoInfo) throw new Error('Unable to fetch video information');

      const baseName = `${this.sanitizeFilename(videoInfo.title)}_${videoInfo.id}`;

      // Choose output folder based on audioOnly flag
      const outputFolder = audioOnly ? config.mediaAudioFolder : config.mediaVideoFolder;
      const outputTemplate = path.join(outputFolder, `${baseName}.%(ext)s`);

      // Create database entry (status = downloading)
      const videoRecord = await dbAsync.run(
        `INSERT INTO videos (title, videoId, youtubeUrl, filename, filepath, thumbnail, duration, status, audioOnly)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          videoInfo.title,
          videoInfo.id,
          youtubeUrl,
          `${baseName}.%(ext)s`,
          path.join(outputFolder, `${baseName}.mp4`),
          videoInfo.thumbnail,
          videoInfo.duration,
          'downloading',
          audioOnly ? 1 : 0
        ]
      );

      videoRecordId = videoRecord.id;

      // Log start in history
      try { 
        await dbAsync.run(`INSERT INTO downloadHistory (videoId, action, details) VALUES (?, ?, ?)`, [videoRecordId, 'started', 'Download queued']); 
      } catch (e) { 
        logger.error('Failed to write history start:', e.message); 
      }

      // Build yt-dlp args
      const args = this.buildDownloadArgs(youtubeUrl, outputTemplate, audioOnly);
      logger.info(`Spawning yt-dlp ${args.join(' ')}`);

      const proc = spawn('yt-dlp', args, { stdio: ['ignore', 'pipe', 'pipe'] });

      let lastPercent = 0;
      let lastUpdateTime = Date.now();

      proc.stderr.on('data', async (chunk) => {
        const text = chunk.toString();
        // Log raw stderr for debugging
        text.split(/\r?\n/).forEach(async (line) => {
          if (!line) return;
          logger.debug('yt-dlp stderr:', line);

          // Try to parse percentage
          const m = line.match(/(\d{1,3}(?:\.\d+)?)%/);
          if (m) {
            const percent = parseFloat(m[1]);
            const now = Date.now();
            // throttle updates: at least 1% change or every 2000ms
            if (Math.abs(percent - lastPercent) >= 1 || now - lastUpdateTime > 2000) {
              lastPercent = percent;
              lastUpdateTime = now;
              try {
                await dbAsync.run(`UPDATE videos SET downloadProgress = ?, status = ? WHERE id = ?`, [percent, 'downloading', videoRecordId]);
              } catch (err) {
                logger.error('Error updating download progress:', err.message);
              }
            }
          } else {
            // Detect destination or other useful messages
            const destMatch = line.match(/Destination:\s+(.*)$/);
            if (destMatch) {
              const dest = destMatch[1];
              logger.info(`yt-dlp destination: ${dest}`);
              try {
                const destName = path.basename(dest);
                const destPath = path.join(outputFolder, destName);
                await dbAsync.run(`UPDATE videos SET filepath = ?, filename = ? WHERE id = ?`, [destPath, destName, videoRecordId]);
              } catch (e) {
                logger.error('Error updating destination in DB:', e.message);
              }
            }
          }
        });
      });

      proc.stdout.on('data', (chunk) => {
        // Some info may come on stdout; log for debugging
        const text = chunk.toString().trim();
        if (text) logger.debug('yt-dlp stdout: ', text);
      });

      const exitCode = await new Promise((resolve, reject) => {
        proc.on('close', (code) => resolve(code));
        proc.on('error', (err) => reject(err));
      });

      if (exitCode !== 0) {
        // mark error in DB
        await dbAsync.run(`UPDATE videos SET status = ?, error = ? WHERE id = ?`, ['error', `yt-dlp exit code ${exitCode}`, videoRecordId]);
        try { 
          await dbAsync.run(`INSERT INTO downloadHistory (videoId, action, details) VALUES (?, ?, ?)`, [videoRecordId, 'error', `yt-dlp exit code ${exitCode}`]); 
        } catch (e) { 
          logger.error('Failed to write history error:', e.message); 
        }
        throw new Error(`yt-dlp failed with exit code ${exitCode}`);
      }

      // Find the downloaded file in the outputFolder (match baseName.*)
      const files = fs.readdirSync(outputFolder);
      const matches = files.filter(f => f.startsWith(baseName + '.'));
      if (matches.length === 0) {
        await dbAsync.run(`UPDATE videos SET status = ?, error = ? WHERE id = ?`, ['error', 'Downloaded file not found', videoRecordId]);
        throw new Error('Downloaded file not found after yt-dlp finished');
      }

      // Choose the largest match (in case of multiple extensions)
      let chosen = matches[0];
      let maxSize = 0;
      for (const file of matches) {
        const filePath = path.join(outputFolder, file);
        try {
          const st = fs.statSync(filePath);
          if (st.size > maxSize) {
            maxSize = st.size;
            chosen = file;
          }
        } catch (err) {
          // ignore stat errors
        }
      }

      const finalPath = path.join(outputFolder, chosen);

      // Update DB with completion info
      await dbAsync.run(
        `UPDATE videos SET status = ?, completedAt = CURRENT_TIMESTAMP, fileSize = ?, quality = ?, filepath = ?, filename = ? WHERE id = ?`,
        [
          'completed',
          maxSize,
          audioOnly ? 'audio' : `${config.targetQuality}p`,
          finalPath,
          chosen,
          videoRecordId
        ]
      );

      // Log completion in history
      try { 
        await dbAsync.run(`INSERT INTO downloadHistory (videoId, action, details) VALUES (?, ?, ?)`, [videoRecordId, 'completed', chosen]); 
      } catch (e) { 
        logger.error('Failed to write history completed:', e.message); 
      }

      logger.info(`Download completed: ${videoInfo.title} (${this.formatFileSize(maxSize)})`);

      // Trigger Jellyfin refresh if configured
      try {
        if (config.jellyfinRefreshOnComplete && config.jellyfinUrl && config.jellyfinApiKey) {
          await this.triggerJellyfinRefresh(config.jellyfinSectionId);
        }
      } catch (e) {
        logger.error('Error triggering Jellyfin refresh:', e.message);
      }

      return { success: true, id: videoRecordId, title: videoInfo.title, fileSize: maxSize };

    } catch (error) {
      logger.error(`Download error: ${error.message}`);
      if (videoRecordId) {
        try {
          await dbAsync.run(`UPDATE videos SET status = ?, error = ? WHERE id = ?`, ['error', error.message, videoRecordId]);
          try { 
            await dbAsync.run(`INSERT INTO downloadHistory (videoId, action, details) VALUES (?, ?, ?)`, [videoRecordId, 'error', error.message]); 
          } catch (e) { 
            logger.error('Failed to write history on catch:', e.message); 
          }
        } catch (e) {
          logger.error('Failed to update DB on error:', e.message);
        }
      }
      throw error;
    }
  }

  buildDownloadArgs(url, outputTemplate, audioOnly) {
    // Build yt-dlp args with quality constraints
    let format = audioOnly ? 'bestaudio/best' : `best[height<=${config.targetQuality}]/best`;

    const args = ['-f', format, '--newline', '-o', outputTemplate, url];

    if (audioOnly) {
      args.unshift('-x');
      args.push('--audio-format', 'mp3');
      args.push('--audio-quality', `${config.audioBitrate || 192}`);
    }

    return args;
  }

  async getVideoInfo(url) {
    try {
      const { stdout } = await new Promise((resolve, reject) => {
        const p = spawn('yt-dlp', ['-j', url], { stdio: ['ignore', 'pipe', 'pipe'] });
        let out = '';
        p.stdout.on('data', (c) => (out += c.toString()));
        p.on('close', (code) => {
          if (code === 0) resolve({ stdout: out });
          else reject(new Error('yt-dlp -j failed'));
        });
        p.on('error', (err) => reject(err));
      });

      const data = JSON.parse(stdout);

      return {
        id: data.id,
        title: this.sanitizeFilename(data.title),
        filename: `${this.sanitizeFilename(data.title)}_${data.id}.%(ext)s`,
        // default filepath should match the video subfolder for consistency
        filepath: path.join(config.mediaVideoFolder, `${this.sanitizeFilename(data.title)}_${data.id}.mp4`),
        thumbnail: data.thumbnail,
        duration: data.duration
      };
    } catch (error) {
      logger.error(`Error getting video info: ${error.message}`);
      return null;
    }
  }

  sanitizeFilename(filename) {
    return filename
      .replace(/[\/\\?%*:|"<>]/g, '_')
      .replace(/\s+/g, '_')
      .substring(0, 100);
  }

  formatFileSize(bytes) {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return Math.round(bytes / Math.pow(k, i) * 100) / 100 + ' ' + sizes[i];
  }

  async cancelDownload(videoId) {
    try {
      await dbAsync.run(
        `UPDATE videos SET status = ? WHERE id = ?`,
        ['cancelled', videoId]
      );
      try { 
        await dbAsync.run(`INSERT INTO downloadHistory (videoId, action, details) VALUES (?, ?, ?)`, [videoId, 'cancelled', 'User requested cancel']); 
      } catch (e) { 
        logger.error('Failed to write history cancel:', e.message); 
      }
      logger.info(`Download cancelled: ${videoId}`);
      return { success: true };
    } catch (error) {
      logger.error(`Error cancelling download: ${error.message}`);
      throw error;
    }
  }

  async pauseDownload(videoId) {
    // TODO: Implement pause functionality
    logger.warn('Pause functionality not yet implemented');
    return { success: false, message: 'Not implemented' };
  }

  async triggerJellyfinRefresh(sectionId) {
    if (!config.jellyfinUrl || !config.jellyfinApiKey) {
      logger.info('Jellyfin not configured; skipping refresh');
      return;
    }

    const urlBase = config.jellyfinUrl.replace(/\/$/, '');
    // If sectionId provided, use ?Ids=sectionId for targeted refresh
    let refreshUrl = `${urlBase}/Library/Refresh`;
    if (sectionId) refreshUrl += `?Ids=${encodeURIComponent(sectionId)}`;

    const headers = {
      'X-Emby-Token': config.jellyfinApiKey,
      'Content-Type': 'application/json'
    };

    let attempts = 0;
    while (attempts < (config.jellyfinRetryCount || 3)) {
      attempts++;
      try {
        logger.info(`Triggering Jellyfin refresh (attempt ${attempts}) -> ${refreshUrl}`);
        const res = await fetch(refreshUrl, { method: 'POST', headers });
        if (res.ok) {
          logger.info('Jellyfin refresh triggered successfully');
          // record in history
          try { await dbAsync.run(`INSERT INTO downloadHistory (videoId, action, details) VALUES (?, ?, ?)`, [null, 'jellyfin_refresh', `Triggered refresh ${sectionId || 'all'}`]); } catch (e) { logger.error('Failed to write jellyfin refresh history:', e.message); }
          return true;
        } else {
          const text = await res.text();
          logger.warn(`Jellyfin refresh response: ${res.status} ${text}`);
        }
      } catch (err) {
        logger.error(`Error calling Jellyfin: ${err.message}`);
      }

      // backoff
      await new Promise(r => setTimeout(r, config.jellyfinRetryDelayMs || 2000));
    }

    logger.error('Failed to trigger Jellyfin refresh after retries');
    return false;
  }
}

module.exports = new VideoDownloader();
