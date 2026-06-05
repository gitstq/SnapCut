/**
 * SnapCut - Timeline Module
 * Multi-track timeline editor with clip visualization,
 * drag-to-move, edge-trim, playhead scrubbing, zoom, and snap.
 */

/**
 * Timeline - Visual timeline editor for arranging and editing clips
 */
export class Timeline {
    /**
     * @param {import('./storage.js').EventBus} eventBus - Shared event bus
     */
    constructor(eventBus) {
        this.eventBus = eventBus;

        // DOM references
        this.scrollContainer = document.getElementById('timeline-scroll');
        this.rulerCanvas = document.getElementById('ruler-canvas');
        this.rulerCtx = this.rulerCanvas ? this.rulerCanvas.getContext('2d') : null;
        this.playheadEl = document.getElementById('playhead');
        this.trackVideoContent = document.getElementById('track-video-content');
        this.trackAudioContent = document.getElementById('track-audio-content');

        // Timeline state
        this.zoom = 100; // pixels per second
        this.minZoom = 10;
        this.maxZoom = 500;
        this.snapEnabled = true;
        this.snapThreshold = 8; // pixels

        // Interaction state
        this.isDraggingPlayhead = false;
        this.isDraggingClip = false;
        this.isTrimming = false;
        this.trimEdge = null; // 'left' or 'right'
        this.dragClipId = null;
        this.dragTrackType = null;
        this.dragStartX = 0;
        this.dragStartTime = 0;
        this.dragClipOriginalStart = 0;

        // Track visibility
        this.trackVisible = { video: true, audio: true };

        // Initialize
        this._bindEvents();
        this._bindZoomControls();
        this._bindSnapToggle();
        this._bindPanelTabs();

        // Listen for external updates
        this.eventBus.on('editor:split', () => this.render());
        this.eventBus.on('editor:delete', () => this.render());
        this.eventBus.on('editor:duplicate', () => this.render());
        this.eventBus.on('editor:trim', () => this.render());
        this.eventBus.on('editor:move', () => this.render());
        this.eventBus.on('editor:undo', () => this.render());
        this.eventBus.on('editor:redoPerformed', () => this.render());
        this.eventBus.on('editor:undoPerformed', () => this.render());
        this.eventBus.on('editor:commandExecuted', () => this.render());
        this.eventBus.on('editor:selectionChanged', (data) => this._highlightSelectedClip(data.clipId));
        this.eventBus.on('player:timeUpdate', (data) => this.updatePlayhead(data.time));
        this.eventBus.on('player:seek', (data) => this.updatePlayhead(data.time));

        // Initial render
        this.render();
    }

    /**
     * Bind mouse/touch events for timeline interactions
     */
    _bindEvents() {
        // Playhead dragging
        const playheadHandle = this.playheadEl?.querySelector('.playhead-handle');
        if (playheadHandle) {
            playheadHandle.addEventListener('mousedown', (e) => this._startPlayheadDrag(e));
        }

        // Click on ruler to seek
        const ruler = document.getElementById('timecode-ruler');
        if (ruler) {
            ruler.addEventListener('mousedown', (e) => this._seekFromRuler(e));
        }

        // Click on track background to seek
        const trackVideo = document.getElementById('track-video');
        const trackAudio = document.getElementById('track-audio');
        if (trackVideo) trackVideo.addEventListener('mousedown', (e) => this._seekFromTrack(e));
        if (trackAudio) trackAudio.addEventListener('mousedown', (e) => this._seekFromTrack(e));

        // Global mouse move/up for drag operations
        window.addEventListener('mousemove', (e) => this._onMouseMove(e));
        window.addEventListener('mouseup', (e) => this._onMouseUp(e));

        // Touch support
        window.addEventListener('touchmove', (e) => {
            if (this.isDraggingPlayhead || this.isDraggingClip || this.isTrimming) {
                e.preventDefault();
                this._onMouseMove(e.touches[0]);
            }
        }, { passive: false });

        window.addEventListener('touchend', () => this._onMouseUp({}));
    }

    /**
     * Bind zoom controls
     */
    _bindZoomControls() {
        document.getElementById('btn-zoom-in')?.addEventListener('click', () => this.zoomIn());
        document.getElementById('btn-zoom-out')?.addEventListener('click', () => this.zoomOut());
        document.getElementById('btn-zoom-fit')?.addEventListener('click', () => this.zoomToFit());

        // Mouse wheel zoom on timeline
        this.scrollContainer?.addEventListener('wheel', (e) => {
            if (e.ctrlKey || e.metaKey) {
                e.preventDefault();
                if (e.deltaY < 0) {
                    this.zoomIn();
                } else {
                    this.zoomOut();
                }
            }
        }, { passive: false });
    }

    /**
     * Bind snap toggle button
     */
    _bindSnapToggle() {
        const btn = document.getElementById('btn-snap-toggle');
        if (btn) {
            btn.addEventListener('click', () => {
                this.snapEnabled = !this.snapEnabled;
                btn.classList.toggle('active', this.snapEnabled);
            });
        }
    }

    /**
     * Bind properties panel tab switching
     */
    _bindPanelTabs() {
        document.querySelectorAll('.panel-tab').forEach(tab => {
            tab.addEventListener('click', () => {
                // Deactivate all tabs
                document.querySelectorAll('.panel-tab').forEach(t => t.classList.remove('active'));
                document.querySelectorAll('.panel-content').forEach(c => c.classList.remove('active'));

                // Activate clicked tab
                tab.classList.add('active');
                const tabId = tab.getAttribute('data-tab');
                const content = document.getElementById(`tab-${tabId}`);
                if (content) content.classList.add('active');
            });
        });
    }

    /**
     * Render all tracks and clips
     */
    render() {
        const state = this.eventBus._appState;
        if (!state) return;

        this.zoom = state.zoom || this.zoom;
        this.snapEnabled = state.snapEnabled !== undefined ? state.snapEnabled : this.snapEnabled;

        // Calculate total timeline width
        const duration = this._calculateDuration(state);
        const totalWidth = Math.max(this.scrollContainer?.clientWidth || 800, duration * this.zoom + 200);

        // Render video track
        this._renderTrack('video', state.videoTrack || [], totalWidth);

        // Render audio track
        this._renderTrack('audio', state.audioTrack || [], totalWidth);

        // Render ruler
        this._renderRuler(duration, totalWidth);

        // Update playhead position
        this.updatePlayhead(state.currentTime || 0);

        // Update timecode display
        const tcEl = document.getElementById('timeline-timecode');
        if (tcEl) tcEl.textContent = this.formatTimecode(state.currentTime || 0);
    }

    /**
     * Calculate total timeline duration from all tracks
     * @param {Object} state - App state
     * @returns {number} Duration in seconds
     */
    _calculateDuration(state) {
        let maxEnd = 0;

        const checkTrack = (track) => {
            for (const clip of track) {
                const end = clip.startTime + clip.duration;
                if (end > maxEnd) maxEnd = end;
            }
        };

        checkTrack(state.videoTrack || []);
        checkTrack(state.audioTrack || []);

        return maxEnd;
    }

    /**
     * Render clips on a specific track
     * @param {string} trackType - 'video' or 'audio'
     * @param {Array} clips - Array of clip objects
     * @param {number} totalWidth - Total timeline width in pixels
     */
    _renderTrack(trackType, clips, totalWidth) {
        const container = trackType === 'video'
            ? this.trackVideoContent
            : this.trackAudioContent;

        if (!container) return;

        // Set minimum width
        container.style.width = `${totalWidth}px`;

        // Clear existing clips
        container.innerHTML = '';

        // Create clip elements
        for (const clip of clips) {
            const clipEl = this._createClipElement(clip, trackType);
            container.appendChild(clipEl);
        }
    }

    /**
     * Create a DOM element for a timeline clip
     * @param {Object} clip - Clip data object
     * @param {string} trackType - 'video' or 'audio'
     * @returns {HTMLElement} Clip DOM element
     */
    _createClipElement(clip, trackType) {
        const el = document.createElement('div');
        el.className = `clip clip-${trackType}`;
        el.dataset.clipId = clip.id;
        el.dataset.trackType = trackType;

        // Position and size based on timeline coordinates
        const left = clip.startTime * this.zoom;
        const width = Math.max(20, clip.duration * this.zoom);

        el.style.left = `${left}px`;
        el.style.width = `${width}px`;

        // Clip label
        const label = document.createElement('span');
        label.className = 'clip-label';
        label.textContent = clip.name || 'Clip';
        el.appendChild(label);

        // Trim handles
        const handleLeft = document.createElement('div');
        handleLeft.className = 'clip-handle clip-handle-left';
        handleLeft.dataset.edge = 'left';
        el.appendChild(handleLeft);

        const handleRight = document.createElement('div');
        handleRight.className = 'clip-handle clip-handle-right';
        handleRight.dataset.edge = 'right';
        el.appendChild(handleRight);

        // Transition indicators (if applicable)
        if (clip.transitionIn && clip.transitionIn.type !== 'none') {
            const transIn = document.createElement('div');
            transIn.className = 'clip-transition clip-transition-in';
            transIn.style.width = `${clip.transitionIn.duration / 1000 * this.zoom}px`;
            el.appendChild(transIn);
        }

        if (clip.transitionOut && clip.transitionOut.type !== 'none') {
            const transOut = document.createElement('div');
            transOut.className = 'clip-transition clip-transition-out';
            transOut.style.width = `${clip.transitionOut.duration / 1000 * this.zoom}px`;
            el.appendChild(transOut);
        }

        // Audio waveform visualization (simplified)
        if (trackType === 'audio') {
            this._drawWaveform(el, clip);
        }

        // Click to select
        el.addEventListener('mousedown', (e) => {
            // Check if clicking on a trim handle
            if (e.target.classList.contains('clip-handle')) {
                this._startTrim(e, clip.id, trackType, e.target.dataset.edge);
                return;
            }

            // Select clip
            this.eventBus.emit('editor:selectionChanged', {
                clipId: clip.id,
                trackType: trackType
            });

            // Start drag to move
            this._startClipDrag(e, clip.id, trackType);
        });

        // Mark as selected if it matches current selection
        if (clip.id === this.eventBus._appState?.selectedClipId) {
            el.classList.add('selected');
        }

        return el;
    }

    /**
     * Draw a simple waveform visualization inside an audio clip
     * @param {HTMLElement} el - Clip DOM element
     * @param {Object} clip - Clip data
     */
    _drawWaveform(el, clip) {
        const canvas = document.createElement('canvas');
        canvas.className = 'clip-waveform';
        canvas.width = Math.max(20, clip.duration * this.zoom);
        canvas.height = 40;

        const ctx = canvas.getContext('2d');
        const w = canvas.width;
        const h = canvas.height;
        const mid = h / 2;

        // Generate pseudo-random waveform based on clip ID
        const seed = this._hashCode(clip.id);
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.3)';
        ctx.lineWidth = 1;
        ctx.beginPath();

        for (let x = 0; x < w; x++) {
            const noise = Math.sin(x * 0.1 + seed) * 0.3 +
                          Math.sin(x * 0.3 + seed * 2) * 0.2 +
                          Math.sin(x * 0.7 + seed * 3) * 0.15 +
                          (this._pseudoRandom(x + seed) - 0.5) * 0.35;
            const amplitude = Math.abs(noise) * mid * 0.8;
            ctx.moveTo(x, mid - amplitude);
            ctx.lineTo(x, mid + amplitude);
        }

        ctx.stroke();
        el.appendChild(canvas);
    }

    /**
     * Simple hash code for pseudo-random generation
     * @param {string} str - Input string
     * @returns {number} Hash code
     */
    _hashCode(str) {
        let hash = 0;
        for (let i = 0; i < str.length; i++) {
            const char = str.charCodeAt(i);
            hash = ((hash << 5) - hash) + char;
            hash |= 0;
        }
        return hash;
    }

    /**
     * Simple pseudo-random number generator (seeded)
     * @param {number} seed - Seed value
     * @returns {number} Random value 0-1
     */
    _pseudoRandom(seed) {
        const x = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
        return x - Math.floor(x);
    }

    /**
     * Render the timecode ruler
     * @param {number} duration - Total duration in seconds
     * @param {number} totalWidth - Total width in pixels
     */
    _renderRuler(duration, totalWidth) {
        if (!this.rulerCanvas || !this.rulerCtx) return;

        const container = document.getElementById('timecode-ruler');
        if (!container) return;

        const dpr = window.devicePixelRatio || 1;
        const displayWidth = container.clientWidth;
        const displayHeight = container.clientHeight;

        this.rulerCanvas.width = totalWidth * dpr;
        this.rulerCanvas.height = displayHeight * dpr;
        this.rulerCanvas.style.width = `${totalWidth}px`;
        this.rulerCanvas.style.height = `${displayHeight}px`;

        const ctx = this.rulerCtx;
        ctx.scale(dpr, dpr);
        ctx.clearRect(0, 0, totalWidth, displayHeight);

        // Determine tick interval based on zoom level
        let majorInterval, minorInterval;
        if (this.zoom >= 200) {
            majorInterval = 1;    // 1 second
            minorInterval = 0.25;  // 0.25 second
        } else if (this.zoom >= 100) {
            majorInterval = 2;
            minorInterval = 0.5;
        } else if (this.zoom >= 50) {
            majorInterval = 5;
            minorInterval = 1;
        } else if (this.zoom >= 20) {
            majorInterval = 10;
            minorInterval = 2;
        } else {
            majorInterval = 30;
            minorInterval = 5;
        }

        // Draw ticks
        ctx.fillStyle = '#aaa';
        ctx.font = '10px monospace';
        ctx.textAlign = 'center';

        const totalSeconds = Math.ceil(duration + 10);
        for (let t = 0; t <= totalSeconds; t += minorInterval) {
            const x = t * this.zoom;
            if (x > totalWidth) break;

            const isMajor = t % majorInterval === 0;

            // Tick line
            ctx.strokeStyle = isMajor ? '#888' : '#555';
            ctx.lineWidth = isMajor ? 1 : 0.5;
            ctx.beginPath();
            ctx.moveTo(x, isMajor ? 0 : displayHeight * 0.6);
            ctx.lineTo(x, displayHeight);
            ctx.stroke();

            // Timecode label on major ticks
            if (isMajor) {
                ctx.fillStyle = '#ccc';
                ctx.fillText(this.formatTimecodeShort(t), x, displayHeight * 0.5);
            }
        }
    }

    /**
     * Format time in MM:SS or HH:MM:SS short format
     * @param {number} seconds - Time in seconds
     * @returns {string} Short timecode
     */
    formatTimecodeShort(seconds) {
        if (!isFinite(seconds) || seconds < 0) seconds = 0;
        const h = Math.floor(seconds / 3600);
        const m = Math.floor((seconds % 3600) / 60);
        const s = Math.floor(seconds % 60);

        if (h > 0) {
            return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
        }
        return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
    }

    /**
     * Format full timecode HH:MM:SS.mmm
     * @param {number} seconds - Time in seconds
     * @returns {string} Full timecode
     */
    formatTimecode(seconds) {
        if (!isFinite(seconds) || seconds < 0) seconds = 0;
        const h = Math.floor(seconds / 3600);
        const m = Math.floor((seconds % 3600) / 60);
        const s = Math.floor(seconds % 60);
        const ms = Math.floor((seconds % 1) * 1000);
        return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}.${String(ms).padStart(3, '0')}`;
    }

    /**
     * Update playhead position
     * @param {number} time - Time in seconds
     */
    updatePlayhead(time) {
        if (!this.playheadEl) return;
        const x = time * this.zoom;
        this.playheadEl.style.left = `${x}px`;

        // Update timeline timecode display
        const tcEl = document.getElementById('timeline-timecode');
        if (tcEl) tcEl.textContent = this.formatTimecode(time);
    }

    /**
     * Start dragging the playhead
     * @param {MouseEvent} e - Mouse event
     */
    _startPlayheadDrag(e) {
        e.preventDefault();
        e.stopPropagation();
        this.isDraggingPlayhead = true;
        this._onMouseMove(e);
    }

    /**
     * Start dragging a clip to move it
     * @param {MouseEvent} e - Mouse event
     * @param {string} clipId - Clip ID
     * @param {string} trackType - Track type
     */
    _startClipDrag(e, clipId, trackType) {
        e.stopPropagation();
        this.isDraggingClip = true;
        this.dragClipId = clipId;
        this.dragTrackType = trackType;
        this.dragStartX = e.clientX;
        this.dragStartTime = this._getTimeFromX(e);

        const state = this.eventBus._appState;
        const track = state[trackType === 'video' ? 'videoTrack' : 'audioTrack'];
        const clip = track.find(c => c.id === clipId);
        this.dragClipOriginalStart = clip ? clip.startTime : 0;
    }

    /**
     * Start trimming a clip edge
     * @param {MouseEvent} e - Mouse event
     * @param {string} clipId - Clip ID
     * @param {string} trackType - Track type
     * @param {string} edge - 'left' or 'right'
     */
    _startTrim(e, clipId, trackType, edge) {
        e.preventDefault();
        e.stopPropagation();
        this.isTrimming = true;
        this.trimEdge = edge;
        this.dragClipId = clipId;
        this.dragTrackType = trackType;
        this.dragStartX = e.clientX;
    }

    /**
     * Handle mouse move during drag operations
     * @param {MouseEvent} e - Mouse event
     */
    _onMouseMove(e) {
        if (this.isDraggingPlayhead) {
            const time = this._getTimeFromX(e);
            this.updatePlayhead(time);
            this.eventBus.emit('timeline:seek', time);

            // Update state
            if (this.eventBus._appState) {
                this.eventBus._appState.currentTime = time;
            }
        }

        if (this.isDraggingClip) {
            const state = this.eventBus._appState;
            if (!state) return;

            const track = state[this.dragTrackType === 'video' ? 'videoTrack' : 'audioTrack'];
            const clip = track.find(c => c.id === this.dragClipId);
            if (!clip) return;

            const deltaX = e.clientX - this.dragStartX;
            const deltaTime = deltaX / this.zoom;
            let newStart = this.dragClipOriginalStart + deltaTime;

            // Snap to zero
            if (this.snapEnabled) {
                newStart = this._snapTime(newStart);
            }

            // Clamp to >= 0
            newStart = Math.max(0, newStart);

            // Update clip position visually (live preview)
            const clipEl = this.trackVideoContent?.querySelector(`[data-clip-id="${this.dragClipId}"]`) ||
                          this.trackAudioContent?.querySelector(`[data-clip-id="${this.dragClipId}"]`);
            if (clipEl) {
                clipEl.style.left = `${newStart * this.zoom}px`;
            }
        }

        if (this.isTrimming) {
            const state = this.eventBus._appState;
            if (!state) return;

            const track = state[this.dragTrackType === 'video' ? 'videoTrack' : 'audioTrack'];
            const clip = track.find(c => c.id === this.dragClipId);
            if (!clip) return;

            const time = this._getTimeFromX(e);
            const minDuration = 0.1; // Minimum clip duration

            if (this.trimEdge === 'left') {
                const newStart = Math.max(0, Math.min(time, clip.startTime + clip.duration - minDuration));
                const newDuration = clip.startTime + clip.duration - newStart;

                // Update visual
                const clipEl = this.trackVideoContent?.querySelector(`[data-clip-id="${this.dragClipId}"]`) ||
                              this.trackAudioContent?.querySelector(`[data-clip-id="${this.dragClipId}"]`);
                if (clipEl) {
                    clipEl.style.left = `${newStart * this.zoom}px`;
                    clipEl.style.width = `${newDuration * this.zoom}px`;
                }
            } else {
                const newDuration = Math.max(minDuration, time - clip.startTime);

                // Update visual
                const clipEl = this.trackVideoContent?.querySelector(`[data-clip-id="${this.dragClipId}"]`) ||
                              this.trackAudioContent?.querySelector(`[data-clip-id="${this.dragClipId}"]`);
                if (clipEl) {
                    clipEl.style.width = `${newDuration * this.zoom}px`;
                }
            }
        }
    }

    /**
     * Handle mouse up to end drag operations
     * @param {MouseEvent} e - Mouse event
     */
    _onMouseUp(e) {
        if (this.isDraggingPlayhead) {
            this.isDraggingPlayhead = false;
        }

        if (this.isDraggingClip) {
            const state = this.eventBus._appState;
            if (state) {
                const track = state[this.dragTrackType === 'video' ? 'videoTrack' : 'audioTrack'];
                const clip = track.find(c => c.id === this.dragClipId);
                if (clip) {
                    // Get the final visual position
                    const clipEl = this.trackVideoContent?.querySelector(`[data-clip-id="${this.dragClipId}"]`) ||
                                  this.trackAudioContent?.querySelector(`[data-clip-id="${this.dragClipId}"]`);
                    const newStart = clipEl ? parseFloat(clipEl.style.left) / this.zoom : clip.startTime;

                    if (Math.abs(newStart - this.dragClipOriginalStart) > 0.01) {
                        this.eventBus.emit('editor:moveClip', {
                            trackType: this.dragTrackType,
                            clipId: this.dragClipId,
                            newStartTime: newStart
                        });
                    }
                }
            }
            this.isDraggingClip = false;
            this.dragClipId = null;
            this.dragTrackType = null;
        }

        if (this.isTrimming) {
            const state = this.eventBus._appState;
            if (state) {
                const track = state[this.dragTrackType === 'video' ? 'videoTrack' : 'audioTrack'];
                const clip = track.find(c => c.id === this.dragClipId);
                if (clip) {
                    const clipEl = this.trackVideoContent?.querySelector(`[data-clip-id="${this.dragClipId}"]`) ||
                                  this.trackAudioContent?.querySelector(`[data-clip-id="${this.dragClipId}"]`);
                    if (clipEl) {
                        const newStart = parseFloat(clipEl.style.left) / this.zoom;
                        const newDuration = parseFloat(clipEl.style.width) / this.zoom;

                        this.eventBus.emit('editor:trimClip', {
                            trackType: this.dragTrackType,
                            clipId: this.dragClipId,
                            edge: this.trimEdge,
                            newStartTime: newStart,
                            newDuration: newDuration
                        });
                    }
                }
            }
            this.isTrimming = false;
            this.trimEdge = null;
            this.dragClipId = null;
            this.dragTrackType = null;
        }
    }

    /**
     * Seek to position from ruler click
     * @param {MouseEvent} e - Mouse event
     */
    _seekFromRuler(e) {
        const time = this._getTimeFromX(e);
        this.updatePlayhead(time);
        this.eventBus.emit('timeline:seek', time);
        if (this.eventBus._appState) {
            this.eventBus._appState.currentTime = time;
        }
    }

    /**
     * Seek to position from track click
     * @param {MouseEvent} e - Mouse event
     */
    _seekFromTrack(e) {
        // Only seek if not clicking on a clip
        if (e.target.classList.contains('clip') || e.target.closest('.clip')) return;

        const time = this._getTimeFromX(e);
        this.updatePlayhead(time);
        this.eventBus.emit('timeline:seek', time);
        if (this.eventBus._appState) {
            this.eventBus._appState.currentTime = time;
        }
    }

    /**
     * Convert mouse X position to timeline time
     * @param {MouseEvent} e - Mouse event
     * @returns {number} Time in seconds
     */
    _getTimeFromX(e) {
        const rect = this.scrollContainer.getBoundingClientRect();
        const x = e.clientX - rect.left + this.scrollContainer.scrollLeft;
        return Math.max(0, x / this.zoom);
    }

    /**
     * Snap time to nearest snap point (playhead, clip edges, zero)
     * @param {number} time - Time in seconds
     * @returns {number} Snapped time
     */
    _snapTime(time) {
        if (!this.snapEnabled) return time;

        const snapPoints = [0]; // Always snap to zero

        // Add playhead position
        if (this.eventBus._appState) {
            snapPoints.push(this.eventBus._appState.currentTime || 0);
        }

        // Add clip edges
        const state = this.eventBus._appState;
        if (state) {
            for (const track of [state.videoTrack || [], state.audioTrack || []]) {
                for (const clip of track) {
                    snapPoints.push(clip.startTime);
                    snapPoints.push(clip.startTime + clip.duration);
                }
            }
        }

        // Find nearest snap point within threshold
        const thresholdPixels = this.snapThreshold;
        const thresholdTime = thresholdPixels / this.zoom;

        let nearest = time;
        let minDist = Infinity;

        for (const point of snapPoints) {
            const dist = Math.abs(time - point);
            if (dist < minDist && dist < thresholdTime) {
                minDist = dist;
                nearest = point;
            }
        }

        return nearest;
    }

    /**
     * Highlight the selected clip visually
     * @param {string|null} clipId - Selected clip ID
     */
    _highlightSelectedClip(clipId) {
        // Remove selection from all clips
        document.querySelectorAll('.clip.selected').forEach(el => {
            el.classList.remove('selected');
        });

        // Add selection to the target clip
        if (clipId) {
            const el = document.querySelector(`.clip[data-clip-id="${clipId}"]`);
            if (el) el.classList.add('selected');
        }

        // Update properties panel
        this._updatePropertiesPanel(clipId);
    }

    /**
     * Update the properties panel with selected clip info
     * @param {string|null} clipId - Selected clip ID
     */
    _updatePropertiesPanel(clipId) {
        const noSelectionHint = document.getElementById('no-selection-hint');
        const clipNameInput = document.getElementById('clip-name');
        const clipStartInput = document.getElementById('clip-start');
        const clipEndInput = document.getElementById('clip-end');
        const clipDurationInput = document.getElementById('clip-duration');

        if (!clipId) {
            if (noSelectionHint) noSelectionHint.style.display = 'block';
            if (clipNameInput) clipNameInput.value = '';
            if (clipStartInput) clipStartInput.value = '';
            if (clipEndInput) clipEndInput.value = '';
            if (clipDurationInput) clipDurationInput.value = '';
            return;
        }

        const state = this.eventBus._appState;
        if (!state) return;

        // Find clip in both tracks
        let clip = (state.videoTrack || []).find(c => c.id === clipId) ||
                   (state.audioTrack || []).find(c => c.id === clipId);

        if (!clip) return;

        if (noSelectionHint) noSelectionHint.style.display = 'none';
        if (clipNameInput) clipNameInput.value = clip.name || 'Clip';
        if (clipStartInput) clipStartInput.value = this.formatTimecode(clip.startTime);
        if (clipEndInput) clipEndInput.value = this.formatTimecode(clip.startTime + clip.duration);
        if (clipDurationInput) clipDurationInput.value = this.formatTimecode(clip.duration);

        // Bind name editing
        if (clipNameInput && !clipNameInput._bound) {
            clipNameInput._bound = true;
            clipNameInput.addEventListener('change', () => {
                clip.name = clipNameInput.value;
                this.render();
                this.eventBus.emit('project:modified', {});
            });
        }
    }

    /**
     * Zoom in
     */
    zoomIn() {
        this.zoom = Math.min(this.maxZoom, this.zoom * 1.3);
        if (this.eventBus._appState) this.eventBus._appState.zoom = this.zoom;
        this.render();
    }

    /**
     * Zoom out
     */
    zoomOut() {
        this.zoom = Math.max(this.minZoom, this.zoom / 1.3);
        if (this.eventBus._appState) this.eventBus._appState.zoom = this.zoom;
        this.render();
    }

    /**
     * Zoom to fit all content
     */
    zoomToFit() {
        const state = this.eventBus._appState;
        if (!state) return;

        const duration = this._calculateDuration(state);
        if (duration <= 0) return;

        const containerWidth = this.scrollContainer?.clientWidth || 800;
        this.zoom = Math.max(this.minZoom, Math.min(this.maxZoom, (containerWidth - 50) / duration));
        if (this.eventBus._appState) this.eventBus._appState.zoom = this.zoom;
        this.render();
    }

    /**
     * Get current zoom level
     * @returns {number} Zoom (pixels per second)
     */
    getZoom() {
        return this.zoom;
    }
}
