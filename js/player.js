/**
 * SnapCut - Player Module
 * HTML5 Video/Audio playback engine with transport controls,
 * frame stepping, speed control, and canvas-based preview rendering.
 */

/**
 * Player - Video/audio playback controller
 * Wraps the HTML5 video element and renders frames to a preview canvas.
 */
export class Player {
    /**
     * @param {import('./storage.js').EventBus} eventBus - Shared event bus
     */
    constructor(eventBus) {
        this.eventBus = eventBus;

        // DOM references
        this.canvas = document.getElementById('preview-canvas');
        this.ctx = this.canvas.getContext('2d');
        this.videoEl = document.getElementById('source-video');

        // Playback state
        this.isPlaying = false;
        this.playbackRate = 1.0;
        this.volume = 1.0;
        this.isMuted = false;
        this.isFullscreen = false;

        // Timing
        this.animFrameId = null;
        this._lastFrameTime = 0;

        // Current media info
        this.mediaWidth = 0;
        this.mediaHeight = 0;
        this.mediaDuration = 0;

        // Initialize
        this._bindEvents();
        this._resizeCanvas();
    }

    /**
     * Bind all DOM event listeners for player controls
     */
    _bindEvents() {
        // Video element events
        this.videoEl.addEventListener('loadedmetadata', () => this._onMediaLoaded());
        this.videoEl.addEventListener('timeupdate', () => this._onTimeUpdate());
        this.videoEl.addEventListener('ended', () => this._onPlaybackEnded());
        this.videoEl.addEventListener('error', (e) => this._onMediaError(e));

        // Transport buttons
        document.getElementById('btn-play-pause').addEventListener('click', () => this.togglePlayPause());
        document.getElementById('btn-stop')?.addEventListener('click', () => this.stop());
        document.getElementById('btn-skip-back').addEventListener('click', () => this.seekTo(0));
        document.getElementById('btn-skip-end').addEventListener('click', () => this.seekTo(this.mediaDuration));
        document.getElementById('btn-step-back').addEventListener('click', () => this.stepFrame(-1));
        document.getElementById('btn-step-forward').addEventListener('click', () => this.stepFrame(1));

        // Volume
        document.getElementById('btn-mute').addEventListener('click', () => this.toggleMute());
        document.getElementById('volume-slider').addEventListener('input', (e) => {
            this.setVolume(parseFloat(e.target.value));
        });

        // Speed
        document.getElementById('speed-select').addEventListener('change', (e) => {
            this.setSpeed(parseFloat(e.target.value));
        });

        // Fullscreen
        document.getElementById('btn-fullscreen').addEventListener('click', () => this.toggleFullscreen());

        // Seek bar
        this._bindSeekBar();

        // Window resize
        window.addEventListener('resize', () => this._resizeCanvas());

        // Listen for playhead changes from timeline
        this.eventBus.on('timeline:seek', (time) => this.seekTo(time));
        this.eventBus.on('timeline:play', () => this.play());
        this.eventBus.on('timeline:pause', () => this.pause());
    }

    /**
     * Bind seek bar mouse/touch interactions
     */
    _bindSeekBar() {
        const seekBar = document.getElementById('seek-bar');
        let isDragging = false;

        const getSeekTime = (e) => {
            const rect = seekBar.getBoundingClientRect();
            const x = (e.clientX || e.touches[0].clientX) - rect.left;
            const ratio = Math.max(0, Math.min(1, x / rect.width));
            return ratio * this.mediaDuration;
        };

        seekBar.addEventListener('mousedown', (e) => {
            isDragging = true;
            this.seekTo(getSeekTime(e));
        });

        window.addEventListener('mousemove', (e) => {
            if (isDragging) {
                this.seekTo(getSeekTime(e));
            }
        });

        window.addEventListener('mouseup', () => {
            isDragging = false;
        });

        // Touch support
        seekBar.addEventListener('touchstart', (e) => {
            isDragging = true;
            this.seekTo(getSeekTime(e));
        }, { passive: true });

        seekBar.addEventListener('touchmove', (e) => {
            if (isDragging) {
                this.seekTo(getSeekTime(e));
            }
        }, { passive: true });

        seekBar.addEventListener('touchend', () => {
            isDragging = false;
        });
    }

    /**
     * Resize the preview canvas to match container
     */
    _resizeCanvas() {
        const container = document.getElementById('preview-container');
        if (!container) return;

        const rect = container.getBoundingClientRect();
        // Use device pixel ratio for crisp rendering
        const dpr = window.devicePixelRatio || 1;
        this.canvas.width = rect.width * dpr;
        this.canvas.height = rect.height * dpr;
        this.canvas.style.width = rect.width + 'px';
        this.canvas.style.height = rect.height + 'px';
        this.ctx.scale(dpr, dpr);

        // Store display dimensions
        this.displayWidth = rect.width;
        this.displayHeight = rect.height;

        // Re-render current frame if paused
        if (!this.isPlaying && this.videoEl.readyState >= 2) {
            this._renderFrame();
        }
    }

    /**
     * Handle media loaded metadata
     */
    _onMediaLoaded() {
        this.mediaWidth = this.videoEl.videoWidth;
        this.mediaHeight = this.videoEl.videoHeight;
        this.mediaDuration = this.videoEl.duration;

        // Update duration display
        document.getElementById('duration').textContent = this.formatTimecode(this.mediaDuration);

        // Notify other modules
        this.eventBus.emit('player:mediaLoaded', {
            width: this.mediaWidth,
            height: this.mediaHeight,
            duration: this.mediaDuration,
            name: this.videoEl.src ? this.videoEl.src.split('/').pop() : 'Unknown'
        });

        // Render first frame
        this._renderFrame();
    }

    /**
     * Handle time update during playback
     */
    _onTimeUpdate() {
        const time = this.videoEl.currentTime;
        this._updateTimeDisplay(time);
        this._updateSeekBar(time);
        this.eventBus.emit('player:timeUpdate', { time });
    }

    /**
     * Handle playback ended
     */
    _onPlaybackEnded() {
        this.pause();
        this.eventBus.emit('player:ended', {});
    }

    /**
     * Handle media loading error
     */
    _onMediaError(e) {
        console.error('[Player] Media error:', e);
        this.eventBus.emit('player:error', { message: 'Failed to load media file' });
    }

    /**
     * Load a media file (video or audio) into the player
     * @param {File|Blob|string} source - File object, Blob, or URL string
     * @returns {Promise<void>}
     */
    async loadMedia(source) {
        try {
            // Revoke previous object URL if it exists
            if (this._objectUrl) {
                URL.revokeObjectURL(this._objectUrl);
            }

            // Create object URL if source is a File/Blob
            if (source instanceof File || source instanceof Blob) {
                this._objectUrl = URL.createObjectURL(source);
                this.videoEl.src = this._objectUrl;
            } else {
                this.videoEl.src = source;
                this._objectUrl = null;
            }

            // Wait for media to be ready
            await new Promise((resolve, reject) => {
                const onReady = () => {
                    this.videoEl.removeEventListener('canplay', onReady);
                    this.videoEl.removeEventListener('error', onError);
                    resolve();
                };
                const onError = () => {
                    this.videoEl.removeEventListener('canplay', onReady);
                    this.videoEl.removeEventListener('error', onError);
                    reject(new Error('Media could not be loaded'));
                };
                this.videoEl.addEventListener('canplay', onReady);
                this.videoEl.addEventListener('error', onError);
                this.videoEl.load();
            });

            // Hide drop zone
            const dropZone = document.getElementById('drop-zone');
            if (dropZone) dropZone.classList.add('hidden');

            this.eventBus.emit('player:ready', {});
        } catch (err) {
            console.error('[Player] Failed to load media:', err);
            throw err;
        }
    }

    /**
     * Play the media
     */
    play() {
        if (!this.videoEl.src) return;
        this.isPlaying = true;
        this.videoEl.play().catch(err => {
            console.warn('[Player] Play was prevented:', err);
            this.isPlaying = false;
        });
        this._updatePlayButton();
        this._startRenderLoop();
        this.eventBus.emit('player:play', {});
    }

    /**
     * Pause the media
     */
    pause() {
        this.isPlaying = false;
        this.videoEl.pause();
        this._updatePlayButton();
        if (this.animFrameId) {
            cancelAnimationFrame(this.animFrameId);
            this.animFrameId = null;
        }
        // Render final frame
        this._renderFrame();
        this.eventBus.emit('player:pause', {});
    }

    /**
     * Toggle play/pause
     */
    togglePlayPause() {
        if (this.isPlaying) {
            this.pause();
        } else {
            this.play();
        }
    }

    /**
     * Stop playback and reset to beginning
     */
    stop() {
        this.pause();
        this.seekTo(0);
        this.eventBus.emit('player:stop', {});
    }

    /**
     * Seek to a specific time
     * @param {number} time - Time in seconds
     */
    seekTo(time) {
        if (!this.videoEl.src) return;
        const clampedTime = Math.max(0, Math.min(time, this.mediaDuration || 0));
        this.videoEl.currentTime = clampedTime;
        this._updateTimeDisplay(clampedTime);
        this._updateSeekBar(clampedTime);
        this.eventBus.emit('player:seek', { time: clampedTime });

        // Render frame immediately if paused
        if (!this.isPlaying) {
            // Wait a tick for the video to seek
            requestAnimationFrame(() => this._renderFrame());
        }
    }

    /**
     * Step forward or backward by one frame
     * @param {number} direction - 1 for forward, -1 for backward
     */
    stepFrame(direction) {
        if (!this.videoEl.src) return;
        // Estimate frame duration from video metadata or use 1/30 as default
        const frameDuration = 1 / 30;
        const newTime = this.videoEl.currentTime + (direction * frameDuration);
        this.seekTo(newTime);
    }

    /**
     * Set playback volume
     * @param {number} vol - Volume level 0-1
     */
    setVolume(vol) {
        this.volume = Math.max(0, Math.min(1, vol));
        this.videoEl.volume = this.volume;
        this.isMuted = this.volume === 0;
        this.videoEl.muted = this.isMuted;
        this._updateVolumeIcon();
    }

    /**
     * Toggle mute
     */
    toggleMute() {
        this.isMuted = !this.isMuted;
        this.videoEl.muted = this.isMuted;
        this._updateVolumeIcon();
    }

    /**
     * Set playback speed
     * @param {number} rate - Playback rate (0.25 - 4)
     */
    setSpeed(rate) {
        this.playbackRate = Math.max(0.25, Math.min(4, rate));
        this.videoEl.playbackRate = this.playbackRate;
        this.eventBus.emit('player:speedChanged', { rate: this.playbackRate });
    }

    /**
     * Toggle fullscreen for the preview area
     */
    toggleFullscreen() {
        const container = document.getElementById('preview-container');
        if (!container) return;

        if (!document.fullscreenElement) {
            container.requestFullscreen().then(() => {
                this.isFullscreen = true;
                this._resizeCanvas();
            }).catch(err => {
                console.warn('[Player] Fullscreen not available:', err);
            });
        } else {
            document.exitFullscreen().then(() => {
                this.isFullscreen = false;
                this._resizeCanvas();
            });
        }
    }

    /**
     * Get current playback time
     * @returns {number} Current time in seconds
     */
    getCurrentTime() {
        return this.videoEl.currentTime || 0;
    }

    /**
     * Get media duration
     * @returns {number} Duration in seconds
     */
    getDuration() {
        return this.mediaDuration || 0;
    }

    /**
     * Render a single frame to the canvas (called when paused or seeking)
     */
    _renderFrame() {
        if (!this.ctx || this.videoEl.readyState < 2) return;

        const w = this.displayWidth;
        const h = this.displayHeight;

        // Clear canvas
        this.ctx.clearRect(0, 0, w, h);

        // Calculate aspect-ratio-preserving dimensions
        const videoAspect = this.mediaWidth / this.mediaHeight || (16 / 9);
        const canvasAspect = w / h;

        let drawW, drawH, drawX, drawY;

        if (videoAspect > canvasAspect) {
            // Video is wider - fit to width
            drawW = w;
            drawH = w / videoAspect;
            drawX = 0;
            drawY = (h - drawH) / 2;
        } else {
            // Video is taller - fit to height
            drawH = h;
            drawW = h * videoAspect;
            drawX = (w - drawW) / 2;
            drawY = 0;
        }

        // Draw black background
        this.ctx.fillStyle = '#000000';
        this.ctx.fillRect(0, 0, w, h);

        // Draw video frame
        try {
            this.ctx.drawImage(this.videoEl, drawX, drawY, drawW, drawH);
        } catch (err) {
            // Canvas tainted or video not ready - ignore
        }

        // Notify that a frame was rendered (for effects overlay)
        this.eventBus.emit('player:frameRendered', {
            ctx: this.ctx,
            width: w,
            height: h,
            drawX, drawY, drawW, drawH
        });
    }

    /**
     * Start the render loop for smooth playback
     */
    _startRenderLoop() {
        const renderLoop = (timestamp) => {
            if (!this.isPlaying) return;

            // Render current frame
            this._renderFrame();

            // Update seek bar and time display
            const time = this.videoEl.currentTime;
            this._updateTimeDisplay(time);
            this._updateSeekBar(time);

            this.animFrameId = requestAnimationFrame(renderLoop);
        };

        this.animFrameId = requestAnimationFrame(renderLoop);
    }

    /**
     * Update the timecode display
     * @param {number} time - Time in seconds
     */
    _updateTimeDisplay(time) {
        const el = document.getElementById('current-time');
        if (el) el.textContent = this.formatTimecode(time);
    }

    /**
     * Update the seek bar position
     * @param {number} time - Current time in seconds
     */
    _updateSeekBar(time) {
        if (this.mediaDuration <= 0) return;
        const ratio = time / this.mediaDuration;
        const progress = document.getElementById('seek-bar-progress');
        const handle = document.getElementById('seek-bar-handle');
        if (progress) progress.style.width = `${ratio * 100}%`;
        if (handle) handle.style.left = `${ratio * 100}%`;
    }

    /**
     * Update play/pause button icon
     */
    _updatePlayButton() {
        const icon = document.getElementById('play-icon');
        if (icon) {
            icon.innerHTML = this.isPlaying ? '&#9646;&#9646;' : '&#9654;';
        }
    }

    /**
     * Update volume icon based on current state
     */
    _updateVolumeIcon() {
        const icon = document.getElementById('volume-icon');
        if (!icon) return;
        if (this.isMuted || this.volume === 0) {
            icon.innerHTML = '&#128263;'; // Muted speaker
        } else if (this.volume < 0.5) {
            icon.innerHTML = '&#128265;'; // Low volume
        } else {
            icon.innerHTML = '&#128266;'; // High volume
        }
    }

    /**
     * Format seconds to HH:MM:SS.mmm timecode
     * @param {number} seconds - Time in seconds
     * @returns {string} Formatted timecode string
     */
    formatTimecode(seconds) {
        if (!isFinite(seconds) || seconds < 0) seconds = 0;

        const hours = Math.floor(seconds / 3600);
        const mins = Math.floor((seconds % 3600) / 60);
        const secs = Math.floor(seconds % 60);
        const ms = Math.floor((seconds % 1) * 1000);

        return `${String(hours).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}.${String(ms).padStart(3, '0')}`;
    }

    /**
     * Clean up resources
     */
    destroy() {
        this.pause();
        if (this._objectUrl) {
            URL.revokeObjectURL(this._objectUrl);
        }
        if (this.animFrameId) {
            cancelAnimationFrame(this.animFrameId);
        }
    }
}
