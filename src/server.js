const express = require('express');
const path = require('path');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(express.json());
app.use(express.static(path.join(__dirname, '../public')));

// Import routes
const apiRoutes = require('./routes/api');

// Routes
app.use('/api', apiRoutes);

// Serve index.html for all non-API GET requests (SPA fallback)
// Use a middleware instead of a route pattern to avoid path-to-regexp parsing errors
app.use((req, res, next) => {
  // Only handle GET requests that are not API calls
  if (req.method !== 'GET' || req.path.startsWith('/api')) return next();

  // If the request maps to a static file, let express.static handle it (it already runs before this middleware)
  // Fallback: serve the SPA index.html
  res.sendFile(path.join(__dirname, '../public/index.html'));
});

// Error handler
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ 
    error: 'An error occurred', 
    message: process.env.NODE_ENV === 'development' ? err.message : 'Internal Server Error' 
  });
});

app.listen(PORT, () => {
  console.log(`🎬 VideoGrabber Server running on http://localhost:${PORT}`);
  console.log(`📁 Media folder: ${process.env.MEDIA_FOLDER || './media'}`);
  console.log(`🎥 Target quality: ${process.env.TARGET_QUALITY || '720'}p`);
});
