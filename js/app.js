/**
 * SnapCut - Main Application Controller
 * Initializes all modules, manages application state,
 * handles file import, keyboard shortcuts, and inter-module communication.
 */

import { EventBus, Storage, generateId, createDefaultState } from './storage.js';
import { Player } from './player.js';
import { Effects } from './effects.js';
import { Editor } from './editor.js';
import { Timeline } from './timeline.js';
import { Exporter } from './exporter.js';

/**
 * App - Main application class
 * Orchestrates all modules and manages global state.
 */
class App {
    constructor() {
        // Core event bus for inter-module communication
        this.eventBus = new EventBus();

        // Expose app state and helpers on event bus for module access
        this.eventBus._appState = null;
        this.eventBus._generateId = generateId;

        // Application state
        this.state = createDefaultState();
        this.eventBus._appState = this.state;

        // Module instances (initialized in init())
        this.storage = null;
        this.player = null;
        this.effects = null;
        this.editor = null;
        this.timeline = null;
        this.exporter = null;

        // Media library
        this.mediaFiles = new Map(); // id -> { file, name, type, url, duration }

        // Toast container reference
        this.toastContainer = document.getElementById('toast-container');
    }

    /**
     * Initialize the application
     * Called when DOM is ready.
     */
    async init() {
        try {
            console.log('[SnapCut] Initializing...');

            // Initialize modules
            this.storage = new Storage(this.eventBus);
            this.player = new Player(this.eventBus);
            this.effects = new Effects(this.eventBus);
            this.editor = new Editor(this.eventBus);
            this.timeline = new Timeline(this.eventBus);
            this.exporter = new Exporter(this.eventBus);

            // Expose effects module for exporter access
            this.eventBus._effectsModule = this.effects;

            // Bind application-level event handlers
            this._bindFileImport();
            this._bindKeyboardShortcuts();
            this._bindEditorEvents();
            this._bindPlayerEvents();
            this._bindProjectControls();

            // Try to load auto-saved project
            this._loadAutoSave();

            // Start auto-save timer
            this.storage.startAutoSave();

            // Initial state sync
            this._syncState();

            console.log('[SnapCut] Ready!');
            this.showToast('SnapCut is ready. Import a video to get started.', 'info');
        } catch (err) {
            console.error('[SnapCut] Initialization failed:', err);
            this.showToast(`Initialization error: ${err.message}`, 'error');
        }
    }

    /**
     * Bind file import handlers (drag & drop + file picker)
     */
    _bindFileImport() {
        const dropZone = document.getElementById('drop-zone');
        const previewContainer = document.getElementById('preview-container');
        const fileInputMedia = document.getElementById('file-input-media');

        // Import button click
        document.getElementById('btn-import')?.addEventListener('click', () => {
            fileInputMedia?.click();
        });

        // File input change
        fileInputMedia?.addEventListener('change', (e) => {
            const files = Array.from(e.target.files);
            this._handleMediaImport(files);
            // Reset input so same file can be re-imported
            fileInputMedia.value = '';
        });

        // Drag and drop on preview container
        previewContainer?.addEventListener('dragover', (e) => {
            e.preventDefault();
            e.stopPropagation();
            dropZone?.classList.add('drag-over');
            dropZone?.classList.remove('hidden');
        });

        previewContainer?.addEventListener('dragleave', (e) => {
            e.preventDefault();
            e.stopPropagation();
            dropZone?.classList.remove('drag-over');
            // Only hide if no media is loaded
            if (this.mediaFiles.size > 0) {
                dropZone?.classList.add('hidden');
            }
        });

        previewContainer?.addEventListener('drop', (e) => {
            e.preventDefault();
            e.stopPropagation();
            dropZone?.classList.remove('drag-over');

            const files = Array.from(e.dataTransfer.files).filter(f =>
                f.type.startsWith('video/') || f.type.startsWith('audio/')
            );

            if (files.length > 0) {
                this._handleMediaImport(files);
            } else {
                this.showToast('Please drop video or audio files.', 'warning');
            }
        });

        // Also support drag and drop on the entire page
        document.body.addEventListener('dragover', (e) => {
            e.preventDefault();
        });

        document.body.addEventListener('drop', (e) => {
            e.preventDefault();
        });
    }

    /**
     * Handle imported media files
     * @param {File[]} files - Array of media files
     */
    async _handleMediaImport(files) {
        for (const file of files) {
            try {
                const mediaId = generateId();
                const url = URL.createObjectURL(file);

                // Store media reference
                this.mediaFiles.set(mediaId, {
                    id: mediaId,
                    file: file,
                    name: file.name,
                    type: file.type,
                    url: url,
                    duration: 0
                });

                // Load into player
                await this.player.loadMedia(file);

                // Get duration after loading
                const duration = this.player.getDuration();
                this.mediaFiles.get(mediaId).duration = duration;

                // Create a clip on the video track
                const clip = {
                    id: generateId(),
                    mediaId: mediaId,
                    name: file.name.replace(/\.[^/.]+$/, ''), // Remove extension
                    type: file.type.startsWith('video/') ? 'video' : 'audio',
                    startTime: 0,
                    duration: duration,
                    trimStart: 0,
                    trimEnd: 0,
                    transitionIn: { type: 'none', duration: 500 },
                    transitionOut: { type: 'none', duration: 500 }
                };

                // Add clip to appropriate track
                if (clip.type === 'video') {
                    // Place after existing clips
                    const lastEnd = this.state.videoTrack.reduce((max, c) => {
                        return Math.max(max, c.startTime + c.duration);
                    }, 0);
                    clip.startTime = lastEnd;
                    this.state.videoTrack.push(clip);

                    // Also add to audio track (video usually has audio)
                    const audioClip = {
                        ...clip,
                        id: generateId(),
                        type: 'audio'
                    };
                    this.state.audioTrack.push(audioClip);
                } else {
                    const lastEnd = this.state.audioTrack.reduce((max, c) => {
                        return Math.max(max, c.startTime + c.duration);
                    }, 0);
                    clip.startTime = lastEnd;
                    this.state.audioTrack.push(clip);
                }

                // Update state and re-render
                this.state.duration = this._calculateTotalDuration();
                this.state.mediaFiles.push({
                    id: mediaId,
                    name: file.name,
                    type: file.type
                });

                this._syncState();
                this.timeline.render();

                this.showToast(`Imported: ${file.name}`, 'success');
            } catch (err) {
                console.error('[SnapCut] Failed to import file:', err);
                this.showToast(`Failed to import ${file.name}: ${err.message}`, 'error');
            }
        }
    }

    /**
     * Bind keyboard shortcuts
     */
    _bindKeyboardShortcuts() {
        document.addEventListener('keydown', (e) => {
            // Don't capture shortcuts when typing in inputs
            const isInput = e.target.tagName === 'INPUT' ||
                           e.target.tagName === 'TEXTAREA' ||
                           e.target.tagName === 'SELECT' ||
                           e.target.isContentEditable;

            if (isInput) return;

            const ctrl = e.ctrlKey || e.metaKey;
            const shift = e.shiftKey;

            switch (true) {
                // Space - Play/Pause
                case e.code === 'Space':
                    e.preventDefault();
                    this.player.togglePlayPause();
                    break;

                // Ctrl+Z - Undo
                case ctrl && !shift && e.code === 'KeyZ':
                    e.preventDefault();
                    this.editor.undo();
                    break;

                // Ctrl+Shift+Z or Ctrl+Y - Redo
                case ctrl && shift && e.code === 'KeyZ':
                case ctrl && e.code === 'KeyY':
                    e.preventDefault();
                    this.editor.redo();
                    break;

                // Delete / Backspace - Delete selected clip
                case e.code === 'Delete' || e.code === 'Backspace':
                    e.preventDefault();
                    this.editor.deleteSelected();
                    break;

                // S - Split at playhead
                case !ctrl && e.code === 'KeyS':
                    e.preventDefault();
                    this.editor.splitAtPlayhead();
                    break;

                // Ctrl+D - Duplicate
                case ctrl && e.code === 'KeyD':
                    e.preventDefault();
                    this.editor.duplicateSelected();
                    break;

                // Ctrl+I - Import
                case ctrl && e.code === 'KeyI':
                    e.preventDefault();
                    document.getElementById('file-input-media')?.click();
                    break;

                // Ctrl+S - Save project
                case ctrl && e.code === 'KeyS':
                    e.preventDefault();
                    this._saveProject();
                    break;

                // Ctrl+E - Export
                case ctrl && e.code === 'KeyE':
                    e.preventDefault();
                    this.exporter.openModal();
                    break;

                // Left Arrow - Step back frame
                case e.code === 'ArrowLeft' && !ctrl:
                    e.preventDefault();
                    this.player.stepFrame(-1);
                    break;

                // Right Arrow - Step forward frame
                case e.code === 'ArrowRight' && !ctrl:
                    e.preventDefault();
                    this.player.stepFrame(1);
                    break;

                // Home - Skip to start
                case e.code === 'Home':
                    e.preventDefault();
                    this.player.seekTo(0);
                    break;

                // End - Skip to end
                case e.code === 'End':
                    e.preventDefault();
                    this.player.seekTo(this.player.getDuration());
                    break;

                // M - Mute toggle
                case e.code === 'KeyM':
                    e.preventDefault();
                    this.player.toggleMute();
                    break;

                // F - Fullscreen toggle
                case e.code === 'KeyF':
                    e.preventDefault();
                    this.player.toggleFullscreen();
                    break;

                // N - Snap toggle
                case e.code === 'KeyN':
                    e.preventDefault();
                    this.state.snapEnabled = !this.state.snapEnabled;
                    const snapBtn = document.getElementById('btn-snap-toggle');
                    if (snapBtn) snapBtn.classList.toggle('active', this.state.snapEnabled);
                    break;

                // +/= - Zoom in
                case e.code === 'Equal' || e.code === 'NumpadAdd':
                    e.preventDefault();
                    this.timeline.zoomIn();
                    break;

                // -/_ - Zoom out
                case e.code === 'Minus' || e.code === 'NumpadSubtract':
                    e.preventDefault();
                    this.timeline.zoomOut();
                    break;
            }
        });
    }

    /**
     * Bind editor events to app-level handlers
     */
    _bindEditorEvents() {
        // Handle clip move from timeline drag
        this.eventBus.on('editor:moveClip', (data) => {
            this.editor.moveClip(data.trackType, data.clipId, data.newStartTime);
        });

        // Handle clip trim from timeline drag
        this.eventBus.on('editor:trimClip', (data) => {
            this.editor.trimClip(data.trackType, data.clipId, data.edge, data.newStartTime, data.newDuration);
        });

        // Handle project modified events
        this.eventBus.on('project:modified', () => {
            this._syncState();
        });
    }

    /**
     * Bind player events to app-level handlers
     */
    _bindPlayerEvents() {
        // Handle media loaded - update project name
        this.eventBus.on('player:mediaLoaded', (data) => {
            if (this.state.projectName === 'Untitled Project') {
                this.state.projectName = data.name || 'Untitled Project';
                this.storage.projectName = this.state.projectName;
                this._updateProjectNameDisplay();
            }
        });

        // Handle errors
        this.eventBus.on('player:error', (data) => {
            this.showToast(data.message, 'error');
        });
    }

    /**
     * Bind project save/load controls
     */
    _bindProjectControls() {
        // Save button
        document.getElementById('btn-save')?.addEventListener('click', () => this._saveProject());

        // Load button
        document.getElementById('btn-load')?.addEventListener('click', () => {
            document.getElementById('file-input-project')?.click();
        });

        // Project file input
        document.getElementById('file-input-project')?.addEventListener('change', async (e) => {
            const file = e.target.files[0];
            if (file) {
                try {
                    await this._loadProject(file);
                } catch (err) {
                    this.showToast(`Failed to load project: ${err.message}`, 'error');
                }
                e.target.value = '';
            }
        });

        // Project name click to rename
        document.getElementById('project-name')?.addEventListener('click', () => {
            const nameEl = document.getElementById('project-name');
            const currentName = this.state.projectName;

            // Create inline edit
            const input = document.createElement('input');
            input.type = 'text';
            input.value = currentName;
            input.className = 'input';
            input.style.width = '150px';
            input.style.fontSize = '12px';

            nameEl.replaceWith(input);
            input.focus();
            input.select();

            const finishEdit = () => {
                const newName = input.value.trim() || 'Untitled Project';
                this.state.projectName = newName;
                this.storage.projectName = newName;

                // Restore display element
                const newEl = document.createElement('span');
                newEl.id = 'project-name';
                newEl.className = 'project-name';
                newEl.textContent = newName;
                input.replaceWith(newEl);

                // Re-bind click
                newEl.addEventListener('click', () => {
                    document.getElementById('project-name')?.click();
                });

                this.eventBus.emit('project:nameChanged', newName);
                this._syncState();
            };

            input.addEventListener('blur', finishEdit);
            input.addEventListener('keydown', (e) => {
                if (e.key === 'Enter') {
                    input.blur();
                } else if (e.key === 'Escape') {
                    input.value = currentName;
                    input.blur();
                }
            });
        });
    }

    /**
     * Save the current project
     */
    _saveProject() {
        this._syncState();
        const success = this.storage.exportProjectFile(this.state);
        if (success) {
            this.showToast('Project saved!', 'success');
        }
    }

    /**
     * Load a project from file
     * @param {File} file - Project file
     */
    async _loadProject(file) {
        const state = await this.storage.importProjectFile(file);

        // Restore state
        this.state = {
            ...createDefaultState(),
            ...state
        };
        this.eventBus._appState = this.state;

        // Update project name display
        this._updateProjectNameDisplay();

        // Reload effects state
        this.effects.loadState({
            filters: this.state.effects || {},
            textOverlay: this.state.textOverlay || {},
            transitions: this.state.transitions || {}
        });

        // Re-render timeline
        this.timeline.render();

        // Seek to saved time position
        if (this.state.currentTime) {
            this.player.seekTo(this.state.currentTime);
        }

        this.editor.clearHistory();
        this.showToast(`Project "${this.storage.projectName}" loaded!`, 'success');
    }

    /**
     * Load auto-saved project from localStorage
     */
    _loadAutoSave() {
        const savedState = this.storage.loadFromLocalStorage();
        if (savedState) {
            try {
                this.state = {
                    ...createDefaultState(),
                    ...savedState
                };
                this.eventBus._appState = this.state;

                // Restore effects
                this.effects.loadState({
                    filters: this.state.effects || {},
                    textOverlay: this.state.textOverlay || {},
                    transitions: this.state.transitions || {}
                });

                this._updateProjectNameDisplay();
                this.timeline.render();

                if (this.state.currentTime) {
                    this.player.seekTo(this.state.currentTime);
                }

                console.log('[SnapCut] Auto-saved project restored.');
            } catch (err) {
                console.warn('[SnapCut] Failed to restore auto-save:', err);
            }
        }
    }

    /**
     * Sync current state to storage and update all modules
     */
    _syncState() {
        // Update state with current effects
        this.state.effects = this.effects.getState().filters;
        this.state.textOverlay = this.effects.getState().textOverlay;
        this.state.transitions = this.effects.getState().transitions;
        this.state.modifiedAt = new Date().toISOString();

        // Push to storage for auto-save
        this.storage.setCurrentState(this.state);
    }

    /**
     * Update the project name display element
     */
    _updateProjectNameDisplay() {
        const nameEl = document.getElementById('project-name');
        if (nameEl) {
            nameEl.textContent = this.state.projectName;
        }
    }

    /**
     * Calculate total timeline duration
     * @returns {number} Duration in seconds
     */
    _calculateTotalDuration() {
        let maxEnd = 0;
        for (const track of [this.state.videoTrack, this.state.audioTrack]) {
            for (const clip of track) {
                const end = clip.startTime + clip.duration;
                if (end > maxEnd) maxEnd = end;
            }
        }
        return maxEnd;
    }

    /**
     * Show a toast notification
     * @param {string} message - Toast message
     * @param {'success'|'error'|'info'|'warning'} type - Toast type
     * @param {number} duration - Duration in ms (default 3000)
     */
    showToast(message, type = 'info', duration = 3000) {
        if (!this.toastContainer) return;

        const toast = document.createElement('div');
        toast.className = `toast toast-${type}`;
        toast.textContent = message;

        this.toastContainer.appendChild(toast);

        // Auto-remove after duration
        setTimeout(() => {
            toast.classList.add('toast-out');
            setTimeout(() => {
                if (toast.parentNode) {
                    toast.parentNode.removeChild(toast);
                }
            }, 300);
        }, duration);
    }

    /**
     * Clean up and destroy the application
     */
    destroy() {
        this.storage.stopAutoSave();
        this.player.destroy();

        // Revoke all media URLs
        for (const [, media] of this.mediaFiles) {
            if (media.url) {
                URL.revokeObjectURL(media.url);
            }
        }
        this.mediaFiles.clear();

        this.eventBus.clear();
    }
}

// ============================================================
// Bootstrap the application when DOM is ready
// ============================================================
document.addEventListener('DOMContentLoaded', () => {
    const app = new App();
    app.init().catch(err => {
        console.error('[SnapCut] Failed to start:', err);
    });

    // Expose app globally for debugging
    window.__snapcut = app;
});
