class VideoGrabberApp {
  constructor() {
    this.videos = [];
    this.filteredVideos = [];
    this.init();
  }

  async init() {
    this.attachEventListeners();
    await this.loadVideos();
    await this.loadStats();
    
    // Refresh data every 5 seconds
    setInterval(() => this.loadVideos(), 5000);
    setInterval(() => this.loadStats(), 10000);
  }

  attachEventListeners() {
    // Tab switching
    document.querySelectorAll('.tab-btn').forEach(btn => {
      btn.addEventListener('click', (e) => {
        const tab = e.target.dataset.tab;
        this.switchTab(tab);
      });
    });
  }

  async downloadVideo() {
    const urlInput = document.getElementById('youtubeUrl');
    const audioOnly = document.getElementById('audioOnly').checked;
    const url = urlInput.value.trim();
    const statusEl = document.getElementById('downloadStatus');

    if (!url) {
      this.showStatus('Please enter a YouTube URL', 'error', statusEl);
      return;
    }

    // Basic URL validation
    if (!url.includes('youtube.com') && !url.includes('youtu.be')) {
      this.showStatus('Please enter a valid YouTube URL', 'error', statusEl);
      return;
    }

    try {
      this.showStatus('Starting download...', 'info', statusEl);
      
      const response = await fetch('/api/download', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url, audioOnly })
      });

      const data = await response.json();

      if (response.ok) {
        this.showStatus(
          `✅ ${data.message} Processing in background...`,
          'success',
          statusEl
        );
        urlInput.value = '';
        document.getElementById('audioOnly').checked = false;
        
        // Reload videos after 2 seconds
        setTimeout(() => this.loadVideos(), 2000);
      } else {
        this.showStatus(data.error || 'Download failed', 'error', statusEl);
      }
    } catch (error) {
      this.showStatus(`Error: ${error.message}`, 'error', statusEl);
    }
  }

  async loadVideos() {
    try {
      const response = await fetch('/api/videos');
      this.videos = await response.json();
      this.filteredVideos = [...this.videos];
      this.renderVideos();
    } catch (error) {
      console.error('Error loading videos:', error);
    }
  }

  async loadStats() {
    try {
      const response = await fetch('/api/stats');
      const stats = await response.json();

      document.getElementById('totalVideos').textContent = stats.totalVideos;
      document.getElementById('completedCount').textContent = stats.completedVideos;
      document.getElementById('storageUsed').textContent = this.formatFileSize(stats.totalStorageUsed);
    } catch (error) {
      console.error('Error loading stats:', error);
    }
  }

  renderVideos() {
    const list = document.getElementById('videoList');

    if (this.filteredVideos.length === 0) {
      list.innerHTML = '<div class="empty-state"><p>📭 No videos yet. Start by downloading one!</p></div>';
      return;
    }

    list.innerHTML = this.filteredVideos.map(video => `
      <div class="video-card">
        <div class="video-thumbnail">
          ${video.thumbnail ? `<img src="${video.thumbnail}" alt="${video.title}">` : '<div style="background: #e5e7eb; width: 100%; height: 100%;"></div>'}
          ${video.duration ? `<span class="video-duration">${this.formatDuration(video.duration)}</span>` : ''}
        </div>
        <div class="video-info">
          <div class="video-title" title="${video.title}">${video.title}</div>
          
          <div class="video-status ${this.getStatusClass(video.status)}">
            ${this.getStatusIcon(video.status)} ${video.status}
          </div>

          <div class="video-meta">
            <span class="video-quality">${video.quality || 'unknown'}</span>
            ${video.fileSize ? `<span class="video-size">${this.formatFileSize(video.fileSize)}</span>` : ''}
          </div>

          ${video.createdAt ? `<div class="history-time">Added: ${this.formatDate(video.createdAt)}</div>` : ''}

          <div class="video-actions">
            <button class="btn btn-small btn-primary" onclick="app.viewDetails(${video.id})">View</button>
            ${video.status !== 'completed' ? `
              <button class="btn btn-small btn-danger" onclick="app.cancelDownload(${video.id})">Cancel</button>
            ` : ''}
          </div>
        </div>
      </div>
    `).join('');
  }

  filterVideos() {
    const query = document.getElementById('searchInput').value.toLowerCase();
    this.filteredVideos = this.videos.filter(video =>
      video.title.toLowerCase().includes(query)
    );
    this.renderVideos();
  }

  async cancelDownload(videoId) {
    if (!confirm('Are you sure you want to cancel this download?')) return;

    try {
      const response = await fetch(`/api/videos/${videoId}/cancel`, { method: 'POST' });
      const data = await response.json();

      if (response.ok) {
        await this.loadVideos();
      }
    } catch (error) {
      console.error('Error cancelling download:', error);
    }
  }

  viewDetails(videoId) {
    const video = this.videos.find(v => v.id === videoId);
    if (!video) return;

    const modal = document.getElementById('videoModal');
    const modalBody = document.getElementById('modalBody');

    modalBody.innerHTML = `
      <div class="video-details">
        ${video.thumbnail ? `<img src="${video.thumbnail}" style="width: 100%; border-radius: 8px; margin-bottom: 1rem;">` : ''}
        
        <h3 style="margin-bottom: 1rem;">${video.title}</h3>
        
        <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 1rem; margin-bottom: 1.5rem;">
          <div>
            <p style="color: #6b7280; font-size: 0.9rem;">Status</p>
            <p style="font-weight: 600; text-transform: capitalize;">${video.status}</p>
          </div>
          <div>
            <p style="color: #6b7280; font-size: 0.9rem;">Quality</p>
            <p style="font-weight: 600;">${video.quality || 'Unknown'}</p>
          </div>
          <div>
            <p style="color: #6b7280; font-size: 0.9rem;">File Size</p>
            <p style="font-weight: 600;">${video.fileSize ? this.formatFileSize(video.fileSize) : 'Unknown'}</p>
          </div>
          <div>
            <p style="color: #6b7280; font-size: 0.9rem;">Duration</p>
            <p style="font-weight: 600;">${video.duration ? this.formatDuration(video.duration) : 'Unknown'}</p>
          </div>
          <div>
            <p style="color: #6b7280; font-size: 0.9rem;">Downloaded</p>
            <p style="font-weight: 600;">${this.formatDate(video.createdAt)}</p>
          </div>
          <div>
            <p style="color: #6b7280; font-size: 0.9rem;">Type</p>
            <p style="font-weight: 600;">${video.audioOnly ? 'Audio Only' : 'Video'}</p>
          </div>
        </div>

        <div style="background: #f9fafb; padding: 1rem; border-radius: 8px; margin-bottom: 1rem;">
          <p style="color: #6b7280; font-size: 0.9rem; margin-bottom: 0.5rem;">Video ID</p>
          <p style="font-family: monospace; word-break: break-all; font-size: 0.85rem;">${video.videoId}</p>
        </div>

        ${video.error ? `<p style="color: #991b1b; background: #fee2e2; padding: 1rem; border-radius: 8px;">${video.error}</p>` : ''}
      </div>
    `;

    modal.classList.add('active');
  }

  closeModal() {
    document.getElementById('videoModal').classList.remove('active');
  }

  switchTab(tab) {
    // Update buttons
    document.querySelectorAll('.tab-btn').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.tab === tab);
    });

    // Update content
    document.querySelectorAll('.tab-content').forEach(content => {
      content.classList.remove('active');
    });

    const tabContent = document.getElementById(`${tab}-tab`);
    if (tabContent) {
      tabContent.classList.add('active');

      if (tab === 'history') {
        this.loadHistory();
      }
    }
  }

  async loadHistory() {
    try {
      const response = await fetch('/api/history');
      const history = await response.json();

      const list = document.getElementById('historyList');

      if (history.length === 0) {
        list.innerHTML = '<div class="empty-state"><p>📭 No history yet</p></div>';
        return;
      }

      list.innerHTML = history.map(item => `
        <div class="history-item">
          <div>
            <strong>${item.action}</strong>
            <div style="color: #6b7280; font-size: 0.9rem;">${item.details || 'No details'}</div>
          </div>
          <div class="history-time">${this.formatDate(item.timestamp)}</div>
        </div>
      `).join('');
    } catch (error) {
      console.error('Error loading history:', error);
    }
  }

  showStatus(message, type, element) {
    element.textContent = message;
    element.className = `status-message show ${type}`;

    if (type === 'success' || type === 'error') {
      setTimeout(() => {
        element.classList.remove('show');
      }, 5000);
    }
  }

  formatFileSize(bytes) {
    if (!bytes || bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return Math.round(bytes / Math.pow(k, i) * 100) / 100 + ' ' + sizes[i];
  }

  formatDuration(seconds) {
    if (!seconds) return '0:00';
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const secs = Math.floor(seconds % 60);

    if (hours > 0) {
      return `${hours}:${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
    }
    return `${minutes}:${secs.toString().padStart(2, '0')}`;
  }

  formatDate(dateString) {
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now - date;
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    if (diffDays < 7) return `${diffDays}d ago`;

    return date.toLocaleDateString();
  }

  getStatusIcon(status) {
    const icons = {
      'completed': '✅',
      'downloading': '⬇️',
      'pending': '⏳',
      'cancelled': '❌',
      'error': '⚠️'
    };
    return icons[status] || '❓';
  }

  getStatusClass(status) {
    const classes = {
      'completed': 'status-completed',
      'downloading': 'status-downloading',
      'cancelled': 'status-cancelled',
      'error': 'status-cancelled'
    };
    return classes[status] || '';
  }
}

// Initialize app when DOM is ready
const app = new VideoGrabberApp();
