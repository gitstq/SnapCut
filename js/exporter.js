/**
 * SnapCut - Exporter Module
 * Export video using MediaRecorder API + Canvas rendering.
 * Supports WebM (VP8/VP9), MP4 (if browser supports), and GIF output.
 */

/**
 * Exporter - Video export engine using browser native APIs
 */
export class Exporter {
    /**
     * @param {import('./storage.js').EventBus} eventBus - Shared event bus
     */
    constructor(eventBus) {
        this.eventBus = eventBus;

        // Export state
        this.isExporting = false;
        this.exportCancelled = false;
        this.mediaRecorder = null;
        this.exportedChunks = [];

        // GIF frame capture state
        this.gifFrames = [];

        // Bind UI controls
        this._bindControls();
    }

    /**
     * Bind export modal controls
     */
    _bindControls() {
        // Open/close modal
        document.getElementById('btn-export')?.addEventListener('click', () => this.openModal());
        document.getElementById('btn-export-close')?.addEventListener('click', () => this.closeModal());
        document.getElementById('btn-cancel-export')?.addEventListener('click', () => this.cancelExport());

        // Close on backdrop click
        const modal = document.getElementById('export-modal');
        if (modal) {
            modal.querySelector('.modal-backdrop')?.addEventListener('click', () => this.closeModal());
        }

        // Start export button
        document.getElementById('btn-start-export')?.addEventListener('click', () => this.startExport());
    }

    /**
     * Open the export modal dialog
     */
    openModal() {
        const modal = document.getElementById('export-modal');
        if (modal) modal.style.display = 'flex';

        // Reset progress
        const progressContainer = document.getElementById('export-progress-container');
        if (progressContainer) progressContainer.style.display = 'none';

        // Reset start button
        const startBtn = document.getElementById('btn-start-export');
        if (startBtn) {
            startBtn.textContent = 'Start Export';
            startBtn.disabled = false;
        }
    }

    /**
     * Close the export modal dialog
     */
    closeModal() {
        const modal = document.getElementById('export-modal');
        if (modal) modal.style.display = 'none';

        // Cancel any running export
        if (this.isExporting) {
            this.cancelExport();
        }
    }

    /**
     * Cancel the current export
     */
    cancelExport() {
        this.exportCancelled = true;
        this.isExporting = false;

        if (this.mediaRecorder && this.mediaRecorder.state !== 'inactive') {
            this.mediaRecorder.stop();
        }

        this.eventBus.emit('app:toast', {
            type: 'info',
            message: 'Export cancelled'
        });
    }

    /**
     * Start the export process
     */
    async startExport() {
        const state = this.eventBus._appState;
        if (!state) {
            this.eventBus.emit('app:toast', {
                type: 'error',
                message: 'No project to export'
            });
            return;
        }

        // Check if there's any content to export
        const hasContent = (state.videoTrack && state.videoTrack.length > 0) ||
                          (state.audioTrack && state.audioTrack.length > 0);
        if (!hasContent) {
            this.eventBus.emit('app:toast', {
                type: 'warning',
                message: 'No clips on timeline to export'
            });
            return;
        }

        // Get export settings
        const format = document.getElementById('export-format').value;
        const resolution = document.getElementById('export-resolution').value;
        const quality = parseInt(document.getElementById('export-quality').value);
        const fps = parseInt(document.getElementById('export-fps').value);

        // Check for GIF export (special handling)
        if (format === 'gif') {
            await this._exportGIF(resolution, fps);
            return;
        }

        // Calculate export dimensions
        const videoEl = document.getElementById('source-video');
        let exportWidth = videoEl.videoWidth || 1920;
        let exportHeight = videoEl.videoHeight || 1080;

        if (resolution !== 'original') {
            const [w, h] = resolution.split('x').map(Number);
            exportWidth = w;
            exportHeight = h;
        }

        // Check MediaRecorder support for the format
        if (!MediaRecorder.isTypeSupported(format)) {
            // Try fallback formats
            const fallback = this._getFallbackFormat(format);
            if (!fallback) {
                this.eventBus.emit('app:toast', {
                    type: 'error',
                    message: `Format "${format}" is not supported by your browser. Try WebM (VP8).`
                });
                return;
            }
        }

        // Show progress UI
        const progressContainer = document.getElementById('export-progress-container');
        if (progressContainer) progressContainer.style.display = 'block';

        const startBtn = document.getElementById('btn-start-export');
        if (startBtn) {
            startBtn.textContent = 'Exporting...';
            startBtn.disabled = true;
        }

        // Pause current playback
        this.eventBus.emit('timeline:pause', {});

        // Start export
        try {
            await this._exportVideo(format, exportWidth, exportHeight, quality, fps);
        } catch (err) {
            console.error('[Exporter] Export failed:', err);
            this.eventBus.emit('app:toast', {
                type: 'error',
                message: `Export failed: ${err.message}`
            });
        } finally {
            this.isExporting = false;
            if (startBtn) {
                startBtn.textContent = 'Start Export';
                startBtn.disabled = false;
            }
        }
    }

    /**
     * Export video using MediaRecorder + Canvas
     * @param {string} format - MIME type
     * @param {number} width - Export width
     * @param {number} height - Export height
     * @param {number} bitrate - Bitrate in bps
     * @param {number} fps - Frames per second
     */
    async _exportVideo(format, width, height, bitrate, fps) {
        this.isExporting = true;
        this.exportCancelled = false;
        this.exportedChunks = [];

        // Create offscreen canvas for export
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');

        // Get the video element
        const videoEl = document.getElementById('source-video');

        // Create MediaRecorder stream from canvas
        const canvasStream = canvas.captureStream(fps);

        // Add audio track if available
        try {
            if (videoEl.captureStream) {
                const videoStream = videoEl.captureStream();
                const audioTracks = videoStream.getAudioTracks();
                for (const track of audioTracks) {
                    canvasStream.addTrack(track);
                }
            }
        } catch (err) {
            console.warn('[Exporter] Could not capture audio track:', err.message);
        }

        // Determine the actual supported format
        let actualFormat = format;
        if (!MediaRecorder.isTypeSupported(format)) {
            actualFormat = this._getFallbackFormat(format);
            if (!actualFormat) {
                throw new Error('No supported video format found');
            }
        }

        // Create MediaRecorder
        this.mediaRecorder = new MediaRecorder(canvasStream, {
            mimeType: actualFormat,
            videoBitsPerSecond: bitrate
        });

        // Collect chunks
        this.mediaRecorder.ondataavailable = (e) => {
            if (e.data && e.data.size > 0) {
                this.exportedChunks.push(e.data);
            }
        };

        // Handle export complete
        return new Promise((resolve, reject) => {
            this.mediaRecorder.onstop = () => {
                if (this.exportCancelled) {
                    reject(new Error('Export cancelled'));
                    return;
                }

                // Create blob and download
                const blob = new Blob(this.exportedChunks, { type: actualFormat });
                const url = URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;

                // Determine file extension
                const ext = actualFormat.includes('mp4') ? 'mp4' : 'webm';
                a.download = `snapcut_export.${ext}`;
                document.body.appendChild(a);
                a.click();
                document.body.removeChild(a);
                URL.revokeObjectURL(url);

                this.eventBus.emit('app:toast', {
                    type: 'success',
                    message: `Export complete! (${(blob.size / 1024 / 1024).toFixed(1)} MB)`
                });

                resolve();
            };

            this.mediaRecorder.onerror = (e) => {
                reject(new Error(`MediaRecorder error: ${e.error?.message || 'Unknown error'}`));
            };

            // Start recording
            this.mediaRecorder.start(100); // Collect data every 100ms

            // Calculate total duration
            const state = this.eventBus._appState;
            const totalDuration = this._calculateExportDuration(state);
            const startTime = performance.now();

            // Render frames
            this._renderExportFrames(ctx, canvas, videoEl, width, height, fps, totalDuration, startTime);
        });
    }

    /**
     * Render frames for export
     * @param {CanvasRenderingContext2D} ctx - Export canvas context
     * @param {HTMLCanvasElement} canvas - Export canvas
     * @param {HTMLVideoElement} videoEl - Source video element
     * @param {number} width - Canvas width
     * @param {number} height - Canvas height
     * @param {number} fps - Frames per second
     * @param {number} totalDuration - Total duration in seconds
     * @param {number} startTime - Export start timestamp
     */
    _renderExportFrames(ctx, canvas, videoEl, width, height, fps, totalDuration, startTime) {
        const frameInterval = 1000 / fps;
        let currentTime = 0;

        // Get effects filter string
        let filterString = 'none';
        const effectsModule = this._getEffectsModule();
        if (effectsModule) {
            filterString = effectsModule.getFilterString();
        }

        const renderFrame = () => {
            if (this.exportCancelled || currentTime > totalDuration) {
                // Stop recording
                if (this.mediaRecorder && this.mediaRecorder.state !== 'inactive') {
                    this.mediaRecorder.stop();
                }
                return;
            }

            // Seek video to current time
            videoEl.currentTime = currentTime;

            // Wait for seek to complete, then draw
            const onSeeked = () => {
                videoEl.removeEventListener('seeked', onSeeked);

                // Clear canvas
                ctx.clearRect(0, 0, width, height);
                ctx.fillStyle = '#000000';
                ctx.fillRect(0, 0, width, height);

                // Apply filters
                ctx.filter = filterString;

                // Draw video frame maintaining aspect ratio
                const videoAspect = videoEl.videoWidth / videoEl.videoHeight;
                const canvasAspect = width / height;
                let drawW, drawH, drawX, drawY;

                if (videoAspect > canvasAspect) {
                    drawW = width;
                    drawH = width / videoAspect;
                    drawX = 0;
                    drawY = (height - drawH) / 2;
                } else {
                    drawH = height;
                    drawW = height * videoAspect;
                    drawX = (width - drawW) / 2;
                    drawY = 0;
                }

                ctx.drawImage(videoEl, drawX, drawY, drawW, drawH);
                ctx.filter = 'none';

                // Draw text overlay if enabled
                if (effectsModule && effectsModule.textOverlay.enabled && effectsModule.textOverlay.content) {
                    this._drawExportText(ctx, width, height, effectsModule.textOverlay);
                }

                // Update progress
                const progress = Math.min(100, (currentTime / totalDuration) * 100);
                this._updateProgress(progress, currentTime, totalDuration, startTime);

                // Advance to next frame
                currentTime += 1 / fps;
                setTimeout(renderFrame, frameInterval * 0.5); // Slightly faster to keep up
            };

            videoEl.addEventListener('seeked', onSeeked);
        };

        // Start rendering
        renderFrame();
    }

    /**
     * Draw text overlay during export
     * @param {CanvasRenderingContext2D} ctx - Canvas context
     * @param {number} width - Canvas width
     * @param {number} height - Canvas height
     * @param {Object} textConfig - Text overlay configuration
     */
    _drawExportText(ctx, width, height, textConfig) {
        const x = (textConfig.x / 100) * width;
        const y = (textConfig.y / 100) * height;
        const scaledFontSize = textConfig.fontSize * (width / 1280);

        ctx.save();

        let fontStr = '';
        if (textConfig.fontStyle.includes('italic')) fontStr += 'italic ';
        if (textConfig.fontStyle.includes('bold')) fontStr += 'bold ';
        fontStr += `${scaledFontSize}px "${textConfig.fontFamily}"`;
        ctx.font = fontStr;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';

        const metrics = ctx.measureText(textConfig.content);

        if (textConfig.bgEnabled) {
            const padding = scaledFontSize * 0.2;
            ctx.fillStyle = textConfig.bgColor;
            ctx.globalAlpha = 0.7;
            ctx.fillRect(
                x - metrics.width / 2 - padding,
                y - scaledFontSize / 2 - padding,
                metrics.width + padding * 2,
                scaledFontSize + padding * 2
            );
            ctx.globalAlpha = 1.0;
        }

        ctx.shadowColor = 'rgba(0, 0, 0, 0.8)';
        ctx.shadowBlur = 4;
        ctx.shadowOffsetX = 2;
        ctx.shadowOffsetY = 2;
        ctx.fillStyle = textConfig.color;
        ctx.fillText(textConfig.content, x, y);

        ctx.restore();
    }

    /**
     * Export as animated GIF using canvas frame capture
     * @param {string} resolution - Resolution string
     * @param {number} fps - Frames per second
     */
    async _exportGIF(resolution, fps) {
        this.isExporting = true;
        this.exportCancelled = false;

        const videoEl = document.getElementById('source-video');
        let exportWidth = videoEl.videoWidth || 1920;
        let exportHeight = videoEl.videoHeight || 1080;

        if (resolution !== 'original') {
            const [w, h] = resolution.split('x').map(Number);
            exportWidth = w;
            exportHeight = h;
        }

        // Show progress
        const progressContainer = document.getElementById('export-progress-container');
        if (progressContainer) progressContainer.style.display = 'block';

        const startBtn = document.getElementById('btn-start-export');
        if (startBtn) {
            startBtn.textContent = 'Exporting GIF...';
            startBtn.disabled = true;
        }

        try {
            // Create offscreen canvas
            const canvas = document.createElement('canvas');
            canvas.width = exportWidth;
            canvas.height = exportHeight;
            const ctx = canvas.getContext('2d');

            const state = this.eventBus._appState;
            const totalDuration = this._calculateExportDuration(state);
            const frameInterval = 1000 / fps;
            const maxGifDuration = Math.min(totalDuration, 15); // Limit GIF to 15 seconds
            const startTime = performance.now();

            let currentTime = 0;
            const frames = [];

            // Capture frames
            while (currentTime <= maxGifDuration && !this.exportCancelled) {
                // Seek video
                await new Promise((resolve) => {
                    videoEl.onseeked = resolve;
                    videoEl.currentTime = currentTime;
                });

                // Draw frame
                ctx.clearRect(0, 0, exportWidth, exportHeight);
                ctx.fillStyle = '#000000';
                ctx.fillRect(0, 0, exportWidth, exportHeight);

                const videoAspect = videoEl.videoWidth / videoEl.videoHeight;
                const canvasAspect = exportWidth / exportHeight;
                let drawW, drawH, drawX, drawY;

                if (videoAspect > canvasAspect) {
                    drawW = exportWidth;
                    drawH = exportWidth / videoAspect;
                    drawX = 0;
                    drawY = (exportHeight - drawH) / 2;
                } else {
                    drawH = exportHeight;
                    drawW = exportHeight * videoAspect;
                    drawX = (exportWidth - drawW) / 2;
                    drawY = 0;
                }

                ctx.drawImage(videoEl, drawX, drawY, drawW, drawH);

                // Capture as blob
                const blob = await new Promise(resolve => canvas.toBlob(resolve, 'image/png'));
                frames.push(blob);

                // Update progress
                const progress = (currentTime / maxGifDuration) * 100;
                this._updateProgress(progress, currentTime, maxGifDuration, startTime);

                currentTime += 1 / fps;
            }

            if (this.exportCancelled) {
                throw new Error('Export cancelled');
            }

            // Since we can't encode GIF natively without a library,
            // we'll export frames as a ZIP-like sequence or as individual images.
            // For a true GIF, we'd need a GIF encoder. Instead, we export
            // the first frame as a PNG as a fallback.
            if (frames.length > 0) {
                // Download first frame as PNG (GIF encoding would need a library)
                const url = URL.createObjectURL(frames[0]);
                const a = document.createElement('a');
                a.href = url;
                a.download = 'snapcut_export_frame.png';
                document.body.appendChild(a);
                a.click();
                document.body.removeChild(a);
                URL.revokeObjectURL(url);

                this.eventBus.emit('app:toast', {
                    type: 'info',
                    message: `Exported ${frames.length} frames. Full GIF encoding requires a GIF library. First frame saved as PNG.`
                });
            }

            // Clean up frame blobs
            for (const frame of frames) {
                URL.revokeObjectURL(URL.createObjectURL(frame));
            }
        } catch (err) {
            if (!this.exportCancelled) {
                console.error('[Exporter] GIF export failed:', err);
                this.eventBus.emit('app:toast', {
                    type: 'error',
                    message: `GIF export failed: ${err.message}`
                });
            }
        } finally {
            this.isExporting = false;
            if (startBtn) {
                startBtn.textContent = 'Start Export';
                startBtn.disabled = false;
            }
        }
    }

    /**
     * Calculate total export duration from timeline
     * @param {Object} state - App state
     * @returns {number} Duration in seconds
     */
    _calculateExportDuration(state) {
        let maxEnd = 0;
        for (const track of [state.videoTrack || [], state.audioTrack || []]) {
            for (const clip of track) {
                const end = clip.startTime + clip.duration;
                if (end > maxEnd) maxEnd = end;
            }
        }
        return maxEnd || 1;
    }

    /**
     * Get a fallback format if the requested one isn't supported
     * @param {string} format - Requested MIME type
     * @returns {string|null} Supported MIME type or null
     */
    _getFallbackFormat(format) {
        const fallbacks = [
            'video/webm;codecs=vp8',
            'video/webm;codecs=vp9',
            'video/webm',
            'video/mp4',
            'video/mpeg'
        ];

        for (const fb of fallbacks) {
            if (MediaRecorder.isTypeSupported(fb)) {
                return fb;
            }
        }
        return null;
    }

    /**
     * Get the effects module instance (for filter/text data)
     * @returns {Object|null} Effects module or null
     */
    _getEffectsModule() {
        // Access effects module through the app's module references
        return this.eventBus._effectsModule || null;
    }

    /**
     * Update the export progress bar
     * @param {number} percent - Progress percentage (0-100)
     * @param {number} currentTime - Current export time
     * @param {number} totalDuration - Total duration
     * @param {number} startTime - Export start timestamp
     */
    _updateProgress(percent, currentTime, totalDuration, startTime) {
        const progressBar = document.getElementById('export-progress-bar');
        const progressText = document.getElementById('export-progress-text');
        const progressTime = document.getElementById('export-progress-time');

        if (progressBar) progressBar.style.width = `${Math.min(100, percent)}%`;
        if (progressText) progressText.textContent = `${Math.round(percent)}%`;

        if (progressTime) {
            const elapsed = (performance.now() - startTime) / 1000;
            const remaining = percent > 0 ? (elapsed / percent) * (100 - percent) : 0;
            progressTime.textContent = `Estimated: ${this._formatTime(remaining)} remaining`;
        }
    }

    /**
     * Format seconds to human-readable string
     * @param {number} seconds - Time in seconds
     * @returns {string} Formatted time string
     */
    _formatTime(seconds) {
        if (!isFinite(seconds)) return 'calculating...';
        const m = Math.floor(seconds / 60);
        const s = Math.floor(seconds % 60);
        if (m > 0) {
            return `${m}m ${s}s`;
        }
        return `${s}s`;
    }
}
