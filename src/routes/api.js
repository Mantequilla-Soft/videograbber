const express = require('express');
const router = express.Router();
const downloader = require('../services/downloader');
const { dbAsync } = require('../database');
const logger = require('../utils/logger');

// GET all videos
router.get('/videos', async (req, res) => {
  try {
    const videos = await dbAsync.all(
      `SELECT * FROM videos ORDER BY createdAt DESC`
    );
    res.json(videos);
  } catch (error) {
    logger.error('Error fetching videos:', error.message);
    res.status(500).json({ error: error.message });
  }
});

// GET single video
router.get('/videos/:id', async (req, res) => {
  try {
    const video = await dbAsync.get(
      `SELECT * FROM videos WHERE id = ?`,
      [req.params.id]
    );
    if (!video) {
      return res.status(404).json({ error: 'Video not found' });
    }
    res.json(video);
  } catch (error) {
    logger.error('Error fetching video:', error.message);
    res.status(500).json({ error: error.message });
  }
});

// POST download new video
router.post('/download', async (req, res) => {
  try {
    const { url, audioOnly } = req.body;

    if (!url) {
      return res.status(400).json({ error: 'YouTube URL is required' });
    }

    // Validate URL
    if (!url.includes('youtube.com') && !url.includes('youtu.be')) {
      return res.status(400).json({ error: 'Invalid YouTube URL' });
    }

    // Start download in background
    downloader.downloadVideo(url, audioOnly)
      .then(result => {
        logger.info(`Download completed successfully: ${result.title}`);
      })
      .catch(error => {
        logger.error(`Download failed: ${error.message}`);
      });

    res.json({ 
      message: 'Download started',
      status: 'processing'
    });

  } catch (error) {
    logger.error('Download error:', error.message);
    res.status(500).json({ error: error.message });
  }
});

// POST cancel download
router.post('/videos/:id/cancel', async (req, res) => {
  try {
    const result = await downloader.cancelDownload(req.params.id);
    res.json(result);
  } catch (error) {
    logger.error('Error cancelling download:', error.message);
    res.status(500).json({ error: error.message });
  }
});

// POST pause download
router.post('/videos/:id/pause', async (req, res) => {
  try {
    const result = await downloader.pauseDownload(req.params.id);
    res.json(result);
  } catch (error) {
    logger.error('Error pausing download:', error.message);
    res.status(500).json({ error: error.message });
  }
});

// GET download history (include video title)
router.get('/history', async (req, res) => {
  try {
    const history = await dbAsync.all(
      `SELECT dh.id, dh.videoId, dh.action, dh.details, dh.timestamp, v.title as videoTitle
       FROM downloadHistory dh
       LEFT JOIN videos v ON v.id = dh.videoId
       ORDER BY dh.timestamp DESC
       LIMIT 100`
    );
    res.json(history);
  } catch (error) {
    logger.error('Error fetching history:', error.message);
    res.status(500).json({ error: error.message });
  }
});

// GET server statistics
router.get('/stats', async (req, res) => {
  try {
    const totalVideos = await dbAsync.get(
      `SELECT COUNT(*) as count FROM videos`
    );
    const totalSize = await dbAsync.get(
      `SELECT SUM(fileSize) as totalSize FROM videos WHERE status = 'completed'`
    );
    const completedVideos = await dbAsync.get(
      `SELECT COUNT(*) as count FROM videos WHERE status = 'completed'`
    );

    res.json({
      totalVideos: totalVideos.count,
      completedVideos: completedVideos.count,
      totalStorageUsed: totalSize.totalSize || 0,
      status: 'healthy'
    });
  } catch (error) {
    logger.error('Error fetching stats:', error.message);
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
