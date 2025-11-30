const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const config = require('./config');
const logger = require('./utils/logger');

const db = new sqlite3.Database(config.databasePath, (err) => {
  if (err) {
    logger.error('Database connection error:', err.message);
  } else {
    logger.info('Connected to SQLite database');
    initializeTables();
  }
});

// Enable foreign keys
db.run('PRAGMA foreign_keys = ON');

function initializeTables() {
  db.serialize(() => {
    // Videos table
    db.run(`
      CREATE TABLE IF NOT EXISTS videos (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        title TEXT NOT NULL,
        videoId TEXT UNIQUE NOT NULL,
        youtubeUrl TEXT NOT NULL,
        filename TEXT NOT NULL,
        filepath TEXT NOT NULL,
        thumbnail TEXT,
        duration INTEGER,
        quality TEXT,
        fileSize INTEGER,
        audioOnly BOOLEAN DEFAULT 0,
        status TEXT DEFAULT 'pending',
        downloadProgress REAL DEFAULT 0,
        createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
        completedAt DATETIME,
        error TEXT
      )
    `, (err) => {
      if (err) logger.error('Error creating videos table:', err.message);
    });

    // Download history table
    db.run(`
      CREATE TABLE IF NOT EXISTS downloadHistory (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        videoId INTEGER NOT NULL,
        action TEXT NOT NULL,
        details TEXT,
        timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY(videoId) REFERENCES videos(id) ON DELETE CASCADE
      )
    `, (err) => {
      if (err) logger.error('Error creating history table:', err.message);
    });

    logger.info('Database tables initialized');
  });
}

// Promisified database operations
const dbAsync = {
  run: (sql, params = []) => {
    return new Promise((resolve, reject) => {
      db.run(sql, params, function(err) {
        if (err) reject(err);
        else resolve({ id: this.lastID, changes: this.changes });
      });
    });
  },

  get: (sql, params = []) => {
    return new Promise((resolve, reject) => {
      db.get(sql, params, (err, row) => {
        if (err) reject(err);
        else resolve(row);
      });
    });
  },

  all: (sql, params = []) => {
    return new Promise((resolve, reject) => {
      db.all(sql, params, (err, rows) => {
        if (err) reject(err);
        else resolve(rows);
      });
    });
  }
};

module.exports = { db, dbAsync };
