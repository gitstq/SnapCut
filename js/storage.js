/**
 * SnapCut - Storage Module
 * Handles project save/load as JSON, auto-save to localStorage,
 * and project file import/export with .snapcut extension.
 */

// Unique ID generator for clips and other entities
let _idCounter = 0;
export function generateId() {
    return `clip_${Date.now()}_${++_idCounter}`;
}

/**
 * EventBus - Simple publish/subscribe event system
 * Enables decoupled communication between modules.
 */
export class EventBus {
    constructor() {
        /** @type {Map<string, Set<Function>>} */
        this.listeners = new Map();
    }

    /**
     * Subscribe to an event
     * @param {string} event - Event name
     * @param {Function} callback - Handler function
     * @returns {Function} Unsubscribe function
     */
    on(event, callback) {
        if (!this.listeners.has(event)) {
            this.listeners.set(event, new Set());
        }
        this.listeners.get(event).add(callback);
        // Return unsubscribe function for convenience
        return () => this.off(event, callback);
    }

    /**
     * Subscribe to an event, only fire once
     * @param {string} event - Event name
     * @param {Function} callback - Handler function
     */
    once(event, callback) {
        const wrapper = (...args) => {
            callback(...args);
            this.off(event, wrapper);
        };
        this.on(event, wrapper);
    }

    /**
     * Unsubscribe from an event
     * @param {string} event - Event name
     * @param {Function} callback - Handler to remove
     */
    off(event, callback) {
        if (this.listeners.has(event)) {
            this.listeners.get(event).delete(callback);
        }
    }

    /**
     * Emit an event with data
     * @param {string} event - Event name
     * @param {*} data - Data to pass to handlers
     */
    emit(event, data) {
        if (this.listeners.has(event)) {
            for (const cb of this.listeners.get(event)) {
                try {
                    cb(data);
                } catch (err) {
                    console.error(`[EventBus] Error in handler for "${event}":`, err);
                }
            }
        }
    }

    /**
     * Remove all listeners for a specific event (or all events)
     * @param {string} [event] - Event name (omit to clear all)
     */
    clear(event) {
        if (event) {
            this.listeners.delete(event);
        } else {
            this.listeners.clear();
        }
    }
}

/**
 * Storage - Project persistence manager
 * Handles saving/loading projects to localStorage and as downloadable files.
 */
export class Storage {
    /**
     * @param {EventBus} eventBus - Shared event bus for inter-module communication
     */
    constructor(eventBus) {
        this.eventBus = eventBus;
        this.storageKey = 'snapcut_autosave';
        this.autoSaveInterval = null;
        this.projectName = 'Untitled Project';

        // Listen for state changes that should trigger auto-save
        this.eventBus.on('project:modified', () => this.markDirty());
        this.eventBus.on('project:nameChanged', (name) => {
            this.projectName = name;
        });
    }

    /**
     * Start the auto-save timer (every 30 seconds)
     */
    startAutoSave() {
        if (this.autoSaveInterval) clearInterval(this.autoSaveInterval);
        this.autoSaveInterval = setInterval(() => {
            this.autoSave();
        }, 30000);
    }

    /**
     * Stop the auto-save timer
     */
    stopAutoSave() {
        if (this.autoSaveInterval) {
            clearInterval(this.autoSaveInterval);
            this.autoSaveInterval = null;
        }
    }

    /**
     * Mark project as dirty (triggers visual indicator)
     */
    markDirty() {
        this._dirty = true;
        const indicator = document.getElementById('autosave-indicator');
        if (indicator) indicator.classList.remove('visible');
    }

    /**
     * Auto-save current project state to localStorage
     */
    autoSave() {
        try {
            const state = this.eventBus.emit('project:getState');
            // We need to get state synchronously via a different approach
            // Store a flag that the project is dirty
            if (this._dirty && this._currentState) {
                const json = JSON.stringify(this._currentState);
                localStorage.setItem(this.storageKey, json);

                // Show autosave indicator
                const indicator = document.getElementById('autosave-indicator');
                if (indicator) {
                    indicator.classList.add('visible');
                    setTimeout(() => indicator.classList.remove('visible'), 2000);
                }

                this._dirty = false;
                this.eventBus.emit('storage:autosaved', {});
            }
        } catch (err) {
            console.error('[Storage] Auto-save failed:', err);
        }
    }

    /**
     * Update the cached state for auto-save
     * @param {Object} state - Current project state
     */
    setCurrentState(state) {
        this._currentState = state;
    }

    /**
     * Save current project state to localStorage
     * @param {Object} state - Full project state object
     */
    saveToLocalStorage(state) {
        try {
            this._currentState = state;
            const json = JSON.stringify(state);
            localStorage.setItem(this.storageKey, json);
            this._dirty = false;
            this.eventBus.emit('storage:saved', { target: 'localStorage' });
            return true;
        } catch (err) {
            console.error('[Storage] Save to localStorage failed:', err);
            this.eventBus.emit('storage:error', { message: 'Failed to save to localStorage' });
            return false;
        }
    }

    /**
     * Load project state from localStorage
     * @returns {Object|null} Project state or null if not found
     */
    loadFromLocalStorage() {
        try {
            const json = localStorage.getItem(this.storageKey);
            if (!json) return null;
            const state = JSON.parse(json);
            this._currentState = state;
            return state;
        } catch (err) {
            console.error('[Storage] Load from localStorage failed:', err);
            return null;
        }
    }

    /**
     * Export project state as a downloadable .snapcut file
     * @param {Object} state - Full project state object
     */
    exportProjectFile(state) {
        try {
            this._currentState = state;
            const projectData = {
                version: '1.0.0',
                name: this.projectName,
                createdAt: state.createdAt || new Date().toISOString(),
                modifiedAt: new Date().toISOString(),
                state: state
            };
            const json = JSON.stringify(projectData, null, 2);
            const blob = new Blob([json], { type: 'application/json' });
            const url = URL.createObjectURL(blob);

            const a = document.createElement('a');
            a.href = url;
            a.download = `${this.projectName.replace(/\s+/g, '_')}.snapcut`;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            URL.revokeObjectURL(url);

            this.eventBus.emit('storage:exported', { name: this.projectName });
            return true;
        } catch (err) {
            console.error('[Storage] Export project failed:', err);
            this.eventBus.emit('storage:error', { message: 'Failed to export project' });
            return false;
        }
    }

    /**
     * Import project from a .snapcut or .json file
     * @param {File} file - The project file to import
     * @returns {Promise<Object>} Resolved with project state
     */
    importProjectFile(file) {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = (e) => {
                try {
                    const data = JSON.parse(e.target.result);
                    let state;

                    // Handle both wrapped project format and raw state format
                    if (data.version && data.state) {
                        state = data.state;
                        this.projectName = data.name || 'Imported Project';
                    } else {
                        state = data;
                        this.projectName = file.name.replace(/\.(snapcut|json)$/, '');
                    }

                    this._currentState = state;
                    this.eventBus.emit('storage:imported', { name: this.projectName });
                    resolve(state);
                } catch (err) {
                    console.error('[Storage] Import project failed:', err);
                    reject(new Error('Invalid project file format'));
                }
            };
            reader.onerror = () => reject(new Error('Failed to read file'));
            reader.readAsText(file);
        });
    }

    /**
     * Clear auto-saved data from localStorage
     */
    clearAutoSave() {
        try {
            localStorage.removeItem(this.storageKey);
        } catch (err) {
            console.error('[Storage] Clear auto-save failed:', err);
        }
    }
}

/**
 * Create a default empty project state
 * @returns {Object} Default project state
 */
export function createDefaultState() {
    return {
        version: '1.0.0',
        createdAt: new Date().toISOString(),
        modifiedAt: new Date().toISOString(),
        projectName: 'Untitled Project',
        mediaFiles: [],       // Array of imported media file references
        videoTrack: [],        // Video clips on the video track
        audioTrack: [],        // Audio clips on the audio track
        currentTime: 0,       // Current playhead position in seconds
        duration: 0,           // Total timeline duration
        zoom: 100,             // Timeline zoom level (pixels per second)
        snapEnabled: true,     // Snap to grid enabled
        selectedClipId: null,  // Currently selected clip ID
        effects: {
            brightness: 100,
            contrast: 100,
            saturate: 100,
            hue: 0,
            blur: 0,
            grayscale: 0,
            sepia: 0
        },
        textOverlay: {
            enabled: false,
            content: '',
            fontSize: 48,
            fontFamily: 'Arial',
            fontStyle: 'normal',
            color: '#ffffff',
            x: 50,
            y: 80,
            bgEnabled: false,
            bgColor: '#000000'
        },
        transitions: {
            in: { type: 'none', duration: 500 },
            out: { type: 'none', duration: 500 }
        }
    };
}
