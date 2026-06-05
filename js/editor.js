/**
 * SnapCut - Editor Module
 * Cut/trim/split operations with undo/redo support.
 * Uses the Command pattern for reversible edit operations.
 */

/**
 * Command - Base class for undoable edit operations
 */
class Command {
    /**
     * Execute the command
     */
    execute() {
        throw new Error('Command.execute() must be implemented');
    }

    /**
     * Undo the command
     */
    undo() {
        throw new Error('Command.undo() must be implemented');
    }

    /**
     * Get a human-readable description of this command
     * @returns {string}
     */
    getDescription() {
        return 'Edit operation';
    }
}

/**
 * SplitCommand - Split a clip at a given time position
 */
class SplitCommand extends Command {
    /**
     * @param {import('./storage.js').EventBus} eventBus
     * @param {string} trackType - 'video' or 'audio'
     * @param {string} clipId - ID of the clip to split
     * @param {number} splitTime - Time position to split at (seconds)
     */
    constructor(eventBus, trackType, clipId, splitTime) {
        super();
        this.eventBus = eventBus;
        this.trackType = trackType;
        this.clipId = clipId;
        this.splitTime = splitTime;
        this.newClipId = null;
        this.originalClip = null;
    }

    execute() {
        const track = this.eventBus._appState
            ? this.eventBus._appState[this.trackType === 'video' ? 'videoTrack' : 'audioTrack']
            : [];

        const clipIndex = track.findIndex(c => c.id === this.clipId);
        if (clipIndex === -1) return false;

        const clip = track[clipIndex];
        const clipEnd = clip.startTime + clip.duration;

        // Check if split point is within the clip
        if (this.splitTime <= clip.startTime || this.splitTime >= clipEnd) {
            return false;
        }

        // Store original clip for undo
        this.originalClip = { ...clip };

        // Calculate split point relative to clip start
        const relativeSplit = this.splitTime - clip.startTime;
        const firstDuration = relativeSplit;
        const secondDuration = clip.duration - relativeSplit;

        // Modify the original clip (first half)
        clip.duration = firstDuration;
        clip.trimEnd = (clip.trimEnd || 0) + secondDuration;

        // Create new clip (second half)
        const newClip = {
            ...clip,
            id: this.eventBus._generateId ? this.eventBus._generateId() : `clip_${Date.now()}`,
            startTime: this.splitTime,
            duration: secondDuration,
            trimStart: (clip.trimStart || 0) + firstDuration
        };

        this.newClipId = newClip.id;

        // Insert new clip after the original
        track.splice(clipIndex + 1, 0, newClip);

        this.eventBus.emit('editor:split', {
            trackType: this.trackType,
            originalClipId: this.clipId,
            newClipId: this.newClipId
        });

        return true;
    }

    undo() {
        const track = this.eventBus._appState
            ? this.eventBus._appState[this.trackType === 'video' ? 'videoTrack' : 'audioTrack']
            : [];

        // Remove the new clip
        const newClipIndex = track.findIndex(c => c.id === this.newClipId);
        if (newClipIndex !== -1) {
            track.splice(newClipIndex, 1);
        }

        // Restore the original clip
        const clipIndex = track.findIndex(c => c.id === this.clipId);
        if (clipIndex !== -1 && this.originalClip) {
            Object.assign(track[clipIndex], this.originalClip);
        }

        this.eventBus.emit('editor:undo', {
            trackType: this.trackType,
            clipId: this.clipId
        });
    }

    getDescription() {
        return `Split clip at ${this.splitTime.toFixed(2)}s`;
    }
}

/**
 * DeleteCommand - Delete a clip from a track
 */
class DeleteCommand extends Command {
    /**
     * @param {import('./storage.js').EventBus} eventBus
     * @param {string} trackType - 'video' or 'audio'
     * @param {string} clipId - ID of the clip to delete
     */
    constructor(eventBus, trackType, clipId) {
        super();
        this.eventBus = eventBus;
        this.trackType = trackType;
        this.clipId = clipId;
        this.deletedClip = null;
        this.deletedIndex = -1;
    }

    execute() {
        const state = this.eventBus._appState;
        if (!state) return false;

        const trackKey = this.trackType === 'video' ? 'videoTrack' : 'audioTrack';
        const track = state[trackKey];
        const index = track.findIndex(c => c.id === this.clipId);

        if (index === -1) return false;

        // Store clip data for undo
        this.deletedClip = { ...track[index] };
        this.deletedIndex = index;

        // Remove clip
        track.splice(index, 1);

        this.eventBus.emit('editor:delete', {
            trackType: this.trackType,
            clipId: this.clipId
        });

        return true;
    }

    undo() {
        const state = this.eventBus._appState;
        if (!state || !this.deletedClip) return false;

        const trackKey = this.trackType === 'video' ? 'videoTrack' : 'audioTrack';
        const track = state[trackKey];

        // Re-insert clip at original position
        track.splice(this.deletedIndex, 0, this.deletedClip);

        this.eventBus.emit('editor:undo', {
            trackType: this.trackType,
            clipId: this.clipId
        });

        return true;
    }

    getDescription() {
        return 'Delete clip';
    }
}

/**
 * DuplicateCommand - Duplicate a clip on the same track
 */
class DuplicateCommand extends Command {
    /**
     * @param {import('./storage.js').EventBus} eventBus
     * @param {string} trackType - 'video' or 'audio'
     * @param {string} clipId - ID of the clip to duplicate
     */
    constructor(eventBus, trackType, clipId) {
        super();
        this.eventBus = eventBus;
        this.trackType = trackType;
        this.clipId = clipId;
        this.newClipId = null;
    }

    execute() {
        const state = this.eventBus._appState;
        if (!state) return false;

        const trackKey = this.trackType === 'video' ? 'videoTrack' : 'audioTrack';
        const track = state[trackKey];
        const index = track.findIndex(c => c.id === this.clipId);

        if (index === -1) return false;

        const original = track[index];

        // Create duplicate placed right after the original
        const duplicate = {
            ...original,
            id: this.eventBus._generateId ? this.eventBus._generateId() : `clip_${Date.now()}`,
            name: `${original.name || 'Clip'} (copy)`,
            startTime: original.startTime + original.duration
        };

        this.newClipId = duplicate.id;

        // Insert after the original
        track.splice(index + 1, 0, duplicate);

        this.eventBus.emit('editor:duplicate', {
            trackType: this.trackType,
            originalClipId: this.clipId,
            newClipId: this.newClipId
        });

        return true;
    }

    undo() {
        const state = this.eventBus._appState;
        if (!state) return false;

        const trackKey = this.trackType === 'video' ? 'videoTrack' : 'audioTrack';
        const track = state[trackKey];

        const index = track.findIndex(c => c.id === this.newClipId);
        if (index !== -1) {
            track.splice(index, 1);
        }

        this.eventBus.emit('editor:undo', {
            trackType: this.trackType,
            clipId: this.clipId
        });

        return true;
    }

    getDescription() {
        return 'Duplicate clip';
    }
}

/**
 * TrimCommand - Trim a clip's start or end
 */
class TrimCommand extends Command {
    /**
     * @param {import('./storage.js').EventBus} eventBus
     * @param {string} trackType - 'video' or 'audio'
     * @param {string} clipId - ID of the clip to trim
     * @param {'start'|'end'} edge - Which edge to trim
     * @param {number} newStartTime - New start time on timeline
     * @param {number} newDuration - New clip duration
     */
    constructor(eventBus, trackType, clipId, edge, newStartTime, newDuration) {
        super();
        this.eventBus = eventBus;
        this.trackType = trackType;
        this.clipId = clipId;
        this.edge = edge;
        this.newStartTime = newStartTime;
        this.newDuration = newDuration;
        this.oldStartTime = 0;
        this.oldDuration = 0;
        this.oldTrimStart = 0;
        this.oldTrimEnd = 0;
    }

    execute() {
        const state = this.eventBus._appState;
        if (!state) return false;

        const trackKey = this.trackType === 'video' ? 'videoTrack' : 'audioTrack';
        const track = state[trackKey];
        const clip = track.find(c => c.id === this.clipId);

        if (!clip) return false;

        // Store old values for undo
        this.oldStartTime = clip.startTime;
        this.oldDuration = clip.duration;
        this.oldTrimStart = clip.trimStart || 0;
        this.oldTrimEnd = clip.trimEnd || 0;

        // Apply trim
        if (this.edge === 'start') {
            const diff = this.newStartTime - clip.startTime;
            clip.trimStart = (clip.trimStart || 0) + diff;
            clip.startTime = this.newStartTime;
            clip.duration = clip.duration - diff;
        } else {
            clip.duration = this.newDuration;
            const durationDiff = this.oldDuration - this.newDuration;
            clip.trimEnd = (clip.trimEnd || 0) + durationDiff;
        }

        this.eventBus.emit('editor:trim', {
            trackType: this.trackType,
            clipId: this.clipId,
            edge: this.edge
        });

        return true;
    }

    undo() {
        const state = this.eventBus._appState;
        if (!state) return false;

        const trackKey = this.trackType === 'video' ? 'videoTrack' : 'audioTrack';
        const track = state[trackKey];
        const clip = track.find(c => c.id === this.clipId);

        if (!clip) return false;

        clip.startTime = this.oldStartTime;
        clip.duration = this.oldDuration;
        clip.trimStart = this.oldTrimStart;
        clip.trimEnd = this.oldTrimEnd;

        this.eventBus.emit('editor:undo', {
            trackType: this.trackType,
            clipId: this.clipId
        });

        return true;
    }

    getDescription() {
        return `Trim clip ${this.edge}`;
    }
}

/**
 * MoveCommand - Move a clip to a new position on the timeline
 */
class MoveCommand extends Command {
    /**
     * @param {import('./storage.js').EventBus} eventBus
     * @param {string} trackType - 'video' or 'audio'
     * @param {string} clipId - ID of the clip to move
     * @param {number} newStartTime - New start time on timeline
     */
    constructor(eventBus, trackType, clipId, newStartTime) {
        super();
        this.eventBus = eventBus;
        this.trackType = trackType;
        this.clipId = clipId;
        this.newStartTime = newStartTime;
        this.oldStartTime = 0;
    }

    execute() {
        const state = this.eventBus._appState;
        if (!state) return false;

        const trackKey = this.trackType === 'video' ? 'videoTrack' : 'audioTrack';
        const track = state[trackKey];
        const clip = track.find(c => c.id === this.clipId);

        if (!clip) return false;

        this.oldStartTime = clip.startTime;
        clip.startTime = Math.max(0, this.newStartTime);

        this.eventBus.emit('editor:move', {
            trackType: this.trackType,
            clipId: this.clipId
        });

        return true;
    }

    undo() {
        const state = this.eventBus._appState;
        if (!state) return false;

        const trackKey = this.trackType === 'video' ? 'videoTrack' : 'audioTrack';
        const track = state[trackKey];
        const clip = track.find(c => c.id === this.clipId);

        if (!clip) return false;

        clip.startTime = this.oldStartTime;

        this.eventBus.emit('editor:undo', {
            trackType: this.trackType,
            clipId: this.clipId
        });

        return true;
    }

    getDescription() {
        return 'Move clip';
    }
}

/**
 * Editor - Main editing operations controller with undo/redo
 */
export class Editor {
    /**
     * @param {import('./storage.js').EventBus} eventBus - Shared event bus
     */
    constructor(eventBus) {
        this.eventBus = eventBus;

        // Undo/redo stacks
        this.undoStack = [];
        this.redoStack = [];
        this.maxUndoLevels = 50;

        // Current selection
        this.selectedClipId = null;
        this.selectedTrackType = null;

        // Bind toolbar buttons
        this._bindControls();
    }

    /**
     * Bind editor controls to toolbar buttons
     */
    _bindControls() {
        document.getElementById('btn-split')?.addEventListener('click', () => this.splitAtPlayhead());
        document.getElementById('btn-delete')?.addEventListener('click', () => this.deleteSelected());
        document.getElementById('btn-duplicate')?.addEventListener('click', () => this.duplicateSelected());
        document.getElementById('btn-undo')?.addEventListener('click', () => this.undo());
        document.getElementById('btn-redo')?.addEventListener('click', () => this.redo());
    }

    /**
     * Execute a command and add it to the undo stack
     * @param {Command} command - The command to execute
     * @returns {boolean} Whether the command succeeded
     */
    executeCommand(command) {
        const success = command.execute();
        if (success) {
            this.undoStack.push(command);
            this.redoStack = []; // Clear redo stack on new action

            // Trim undo stack if too long
            if (this.undoStack.length > this.maxUndoLevels) {
                this.undoStack.shift();
            }

            this._updateUndoRedoButtons();
            this.eventBus.emit('editor:commandExecuted', {
                description: command.getDescription()
            });
            this.eventBus.emit('project:modified', {});
        }
        return success;
    }

    /**
     * Undo the last command
     */
    undo() {
        if (this.undoStack.length === 0) return;

        const command = this.undoStack.pop();
        command.undo();
        this.redoStack.push(command);

        this._updateUndoRedoButtons();
        this.eventBus.emit('editor:undoPerformed', {
            description: command.getDescription()
        });
        this.eventBus.emit('project:modified', {});
    }

    /**
     * Redo the last undone command
     */
    redo() {
        if (this.redoStack.length === 0) return;

        const command = this.redoStack.pop();
        command.execute();
        this.undoStack.push(command);

        this._updateUndoRedoButtons();
        this.eventBus.emit('editor:redoPerformed', {
            description: command.getDescription()
        });
        this.eventBus.emit('project:modified', {});
    }

    /**
     * Split the selected clip (or first clip at playhead) at the current playhead position
     */
    splitAtPlayhead() {
        const state = this.eventBus._appState;
        if (!state) return;

        const currentTime = state.currentTime || 0;

        // Try to find a clip at the playhead position on the video track first
        let clipToSplit = null;
        let trackType = null;

        for (const type of ['video', 'audio']) {
            const track = state[type === 'video' ? 'videoTrack' : 'audioTrack'];
            for (const clip of track) {
                const clipEnd = clip.startTime + clip.duration;
                if (currentTime > clip.startTime && currentTime < clipEnd) {
                    clipToSplit = clip;
                    trackType = type;
                    break;
                }
            }
            if (clipToSplit) break;
        }

        if (!clipToSplit) {
            this.eventBus.emit('app:toast', {
                type: 'warning',
                message: 'No clip at playhead position to split'
            });
            return;
        }

        const command = new SplitCommand(this.eventBus, trackType, clipToSplit.id, currentTime);
        this.executeCommand(command);
    }

    /**
     * Delete the currently selected clip
     */
    deleteSelected() {
        if (!this.selectedClipId || !this.selectedTrackType) {
            this.eventBus.emit('app:toast', {
                type: 'warning',
                message: 'No clip selected to delete'
            });
            return;
        }

        const command = new DeleteCommand(this.eventBus, this.selectedTrackType, this.selectedClipId);
        this.executeCommand(command);
        this.selectedClipId = null;
        this.selectedTrackType = null;
    }

    /**
     * Duplicate the currently selected clip
     */
    duplicateSelected() {
        if (!this.selectedClipId || !this.selectedTrackType) {
            this.eventBus.emit('app:toast', {
                type: 'warning',
                message: 'No clip selected to duplicate'
            });
            return;
        }

        const command = new DuplicateCommand(this.eventBus, this.selectedTrackType, this.selectedClipId);
        this.executeCommand(command);
    }

    /**
     * Trim a clip edge
     * @param {string} trackType - 'video' or 'audio'
     * @param {string} clipId - Clip ID
     * @param {'start'|'end'} edge - Which edge
     * @param {number} newStartTime - New start time on timeline
     * @param {number} newDuration - New duration
     */
    trimClip(trackType, clipId, edge, newStartTime, newDuration) {
        const command = new TrimCommand(this.eventBus, trackType, clipId, edge, newStartTime, newDuration);
        this.executeCommand(command);
    }

    /**
     * Move a clip to a new position
     * @param {string} trackType - 'video' or 'audio'
     * @param {string} clipId - Clip ID
     * @param {number} newStartTime - New start time on timeline
     */
    moveClip(trackType, clipId, newStartTime) {
        const command = new MoveCommand(this.eventBus, trackType, clipId, newStartTime);
        this.executeCommand(command);
    }

    /**
     * Select a clip
     * @param {string|null} clipId - Clip ID or null to deselect
     * @param {string} trackType - 'video' or 'audio'
     */
    selectClip(clipId, trackType) {
        this.selectedClipId = clipId;
        this.selectedTrackType = trackType;
        this.eventBus.emit('editor:selectionChanged', {
            clipId,
            trackType
        });
    }

    /**
     * Get the currently selected clip data
     * @returns {Object|null} Selected clip object or null
     */
    getSelectedClip() {
        if (!this.selectedClipId || !this.selectedTrackType) return null;

        const state = this.eventBus._appState;
        if (!state) return null;

        const trackKey = this.selectedTrackType === 'video' ? 'videoTrack' : 'audioTrack';
        const track = state[trackKey];
        return track.find(c => c.id === this.selectedClipId) || null;
    }

    /**
     * Update undo/redo button enabled states
     */
    _updateUndoRedoButtons() {
        const undoBtn = document.getElementById('btn-undo');
        const redoBtn = document.getElementById('btn-redo');
        if (undoBtn) undoBtn.disabled = this.undoStack.length === 0;
        if (redoBtn) redoBtn.disabled = this.redoStack.length === 0;
    }

    /**
     * Check if undo is available
     * @returns {boolean}
     */
    canUndo() {
        return this.undoStack.length > 0;
    }

    /**
     * Check if redo is available
     * @returns {boolean}
     */
    canRedo() {
        return this.redoStack.length > 0;
    }

    /**
     * Clear all undo/redo history
     */
    clearHistory() {
        this.undoStack = [];
        this.redoStack = [];
        this._updateUndoRedoButtons();
    }
}
