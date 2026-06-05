/**
 * SnapCut - Effects Module
 * CSS/Canvas-based filters, text overlays, and transitions.
 * Applies real-time effects to the preview canvas.
 */

/**
 * Effects - Manages visual effects applied to video preview
 * Handles filters, text overlays, and transitions.
 */
export class Effects {
    /**
     * @param {import('./storage.js').EventBus} eventBus - Shared event bus
     */
    constructor(eventBus) {
        this.eventBus = eventBus;

        // Current filter settings
        this.filters = {
            brightness: 100,
            contrast: 100,
            saturate: 100,
            hue: 0,
            blur: 0,
            grayscale: 0,
            sepia: 0
        };

        // Text overlay settings
        this.textOverlay = {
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
        };

        // Transition settings
        this.transitions = {
            in: { type: 'none', duration: 500 },
            out: { type: 'none', duration: 500 }
        };

        // Initialize UI bindings
        this._bindFilterControls();
        this._bindTextControls();
        this._bindTransitionControls();

        // Listen for frame render events to apply effects
        this.eventBus.on('player:frameRendered', (data) => this._applyEffects(data));
    }

    /**
     * Bind filter slider controls to filter properties
     */
    _bindFilterControls() {
        const filterMap = {
            'filter-brightness': { key: 'brightness', unit: '%', valId: 'val-brightness' },
            'filter-contrast': { key: 'contrast', unit: '%', valId: 'val-contrast' },
            'filter-saturate': { key: 'saturate', unit: '%', valId: 'val-saturate' },
            'filter-hue': { key: 'hue', unit: 'deg', valId: 'val-hue' },
            'filter-blur': { key: 'blur', unit: 'px', valId: 'val-blur' },
            'filter-grayscale': { key: 'grayscale', unit: '%', valId: 'val-grayscale' },
            'filter-sepia': { key: 'sepia', unit: '%', valId: 'val-sepia' }
        };

        for (const [inputId, config] of Object.entries(filterMap)) {
            const input = document.getElementById(inputId);
            if (!input) continue;

            input.addEventListener('input', () => {
                const value = parseFloat(input.value);
                this.filters[config.key] = value;

                // Update display value
                const valEl = document.getElementById(config.valId);
                if (valEl) valEl.textContent = `${value}${config.unit}`;

                this.eventBus.emit('effects:filterChanged', { key: config.key, value });
            });
        }

        // Reset button
        const resetBtn = document.getElementById('btn-reset-filters');
        if (resetBtn) {
            resetBtn.addEventListener('click', () => this.resetFilters());
        }
    }

    /**
     * Bind text overlay controls
     */
    _bindTextControls() {
        const bindInput = (id, prop, parser) => {
            const el = document.getElementById(id);
            if (!el) return;
            el.addEventListener('input', () => {
                this.textOverlay[prop] = parser ? parser(el.value) : el.value;
                this.eventBus.emit('effects:textChanged', {});
            });
        };

        const bindCheckbox = (id, prop) => {
            const el = document.getElementById(id);
            if (!el) return;
            el.addEventListener('change', () => {
                this.textOverlay[prop] = el.checked;
                this.eventBus.emit('effects:textChanged', {});
            });
        };

        bindInput('text-content', 'content');
        bindInput('text-size', 'fontSize', (v) => parseInt(v) || 48);
        bindInput('text-color', 'color');
        bindInput('text-font', 'fontFamily');
        bindInput('text-style', 'fontStyle');
        bindInput('text-x', 'x', (v) => parseInt(v));
        bindInput('text-y', 'y', (v) => parseInt(v));
        bindInput('text-bg-color', 'bgColor');

        bindCheckbox('text-enabled', 'enabled');
        bindCheckbox('text-bg-enabled', 'bgEnabled');

        // Update slider value displays for text position
        const textX = document.getElementById('text-x');
        const textY = document.getElementById('text-y');
        if (textX) textX.addEventListener('input', () => {
            const valEl = document.getElementById('val-text-x');
            if (valEl) valEl.textContent = `${textX.value}%`;
        });
        if (textY) textY.addEventListener('input', () => {
            const valEl = document.getElementById('val-text-y');
            if (valEl) valEl.textContent = `${textY.value}%`;
        });
    }

    /**
     * Bind transition controls
     */
    _bindTransitionControls() {
        const transIn = document.getElementById('transition-in');
        const transInDur = document.getElementById('transition-in-duration');
        const transOut = document.getElementById('transition-out');
        const transOutDur = document.getElementById('transition-out-duration');

        if (transIn) {
            transIn.addEventListener('change', () => {
                this.transitions.in.type = transIn.value;
                this.eventBus.emit('effects:transitionChanged', {});
            });
        }
        if (transInDur) {
            transInDur.addEventListener('input', () => {
                this.transitions.in.duration = parseInt(transInDur.value) || 0;
                this.eventBus.emit('effects:transitionChanged', {});
            });
        }
        if (transOut) {
            transOut.addEventListener('change', () => {
                this.transitions.out.type = transOut.value;
                this.eventBus.emit('effects:transitionChanged', {});
            });
        }
        if (transOutDur) {
            transOutDur.addEventListener('input', () => {
                this.transitions.out.duration = parseInt(transOutDur.value) || 0;
                this.eventBus.emit('effects:transitionChanged', {});
            });
        }
    }

    /**
     * Apply all active effects to the rendered frame
     * Called after the video frame is drawn on canvas.
     * @param {Object} data - Frame render data from player
     */
    _applyEffects(data) {
        const { ctx, width, height } = data;
        if (!ctx) return;

        // Apply CSS-style filters via canvas context
        this._applyCanvasFilters(ctx);

        // Apply transitions
        this._applyTransitions(ctx, width, height);

        // Apply text overlay
        if (this.textOverlay.enabled && this.textOverlay.content) {
            this._drawTextOverlay(ctx, width, height);
        }
    }

    /**
     * Apply filter effects using canvas context filter property
     * @param {CanvasRenderingContext2D} ctx - Canvas context
     */
    _applyCanvasFilters(ctx) {
        const f = this.filters;
        // Build CSS filter string
        const filterStr = [
            `brightness(${f.brightness}%)`,
            `contrast(${f.contrast}%)`,
            `saturate(${f.saturate}%)`,
            `hue-rotate(${f.hue}deg)`,
            `blur(${f.blur}px)`,
            `grayscale(${f.grayscale}%)`,
            `sepia(${f.sepia}%)`
        ].join(' ');

        ctx.filter = filterStr;

        // Note: The filter is applied on the NEXT draw operation.
        // Since the video frame was already drawn, we need to re-draw
        // the canvas onto itself with the filter applied.
        // We use drawImage to copy the canvas content with filters.
        try {
            // Save current canvas content
            const imageData = ctx.getImageData(0, 0, ctx.canvas.width, ctx.canvas.height);
            // Clear and redraw with filter
            ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
            // Create a temporary canvas to hold the unfiltered image
            const tempCanvas = document.createElement('canvas');
            tempCanvas.width = ctx.canvas.width;
            tempCanvas.height = ctx.canvas.height;
            const tempCtx = tempCanvas.getContext('2d');
            tempCtx.putImageData(imageData, 0, 0);
            // Draw filtered
            ctx.drawImage(tempCanvas, 0, 0);
        } catch (err) {
            // Canvas may be tainted - skip filter application
            console.warn('[Effects] Could not apply filters:', err.message);
        }

        // Reset filter for subsequent draws
        ctx.filter = 'none';
    }

    /**
     * Apply transition effects (fade in/out)
     * @param {CanvasRenderingContext2D} ctx - Canvas context
     * @param {number} width - Canvas width
     * @param {number} height - Canvas height
     */
    _applyTransitions(ctx, width, height) {
        // Get current playback time from the player
        const currentTime = this._getCurrentTime();
        const duration = this._getDuration();
        if (duration <= 0) return;

        // Fade in transition
        if (this.transitions.in.type === 'fade' && this.transitions.in.duration > 0) {
            const fadeDur = this.transitions.in.duration / 1000; // Convert ms to seconds
            if (currentTime < fadeDur) {
                const alpha = 1 - (currentTime / fadeDur);
                ctx.fillStyle = `rgba(0, 0, 0, ${alpha})`;
                ctx.fillRect(0, 0, width, height);
            }
        }

        // Fade out transition
        if (this.transitions.out.type === 'fade' && this.transitions.out.duration > 0) {
            const fadeDur = this.transitions.out.duration / 1000;
            const remaining = duration - currentTime;
            if (remaining < fadeDur) {
                const alpha = 1 - (remaining / fadeDur);
                ctx.fillStyle = `rgba(0, 0, 0, ${alpha})`;
                ctx.fillRect(0, 0, width, height);
            }
        }
    }

    /**
     * Draw text overlay on the canvas
     * @param {CanvasRenderingContext2D} ctx - Canvas context
     * @param {number} width - Canvas width
     * @param {number} height - Canvas height
     */
    _drawTextOverlay(ctx, width, height) {
        const t = this.textOverlay;
        if (!t.content) return;

        const x = (t.x / 100) * width;
        const y = (t.y / 100) * height;

        // Scale font size relative to canvas size
        const scaledFontSize = t.fontSize * (width / 1280);

        ctx.save();

        // Set font
        let fontStr = '';
        if (t.fontStyle.includes('italic')) fontStr += 'italic ';
        if (t.fontStyle.includes('bold')) fontStr += 'bold ';
        fontStr += `${scaledFontSize}px "${t.fontFamily}"`;
        ctx.font = fontStr;

        // Text alignment
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';

        // Measure text for background
        const metrics = ctx.measureText(t.content);
        const textWidth = metrics.width;
        const textHeight = scaledFontSize;

        // Draw background if enabled
        if (t.bgEnabled) {
            const padding = scaledFontSize * 0.2;
            ctx.fillStyle = t.bgColor;
            ctx.globalAlpha = 0.7;
            ctx.fillRect(
                x - textWidth / 2 - padding,
                y - textHeight / 2 - padding,
                textWidth + padding * 2,
                textHeight + padding * 2
            );
            ctx.globalAlpha = 1.0;
        }

        // Draw text shadow for readability
        ctx.shadowColor = 'rgba(0, 0, 0, 0.8)';
        ctx.shadowBlur = 4;
        ctx.shadowOffsetX = 2;
        ctx.shadowOffsetY = 2;

        // Draw text
        ctx.fillStyle = t.color;
        ctx.fillText(t.content, x, y);

        ctx.restore();
    }

    /**
     * Get current playback time (helper)
     * @returns {number} Current time in seconds
     */
    _getCurrentTime() {
        const video = document.getElementById('source-video');
        return video ? video.currentTime : 0;
    }

    /**
     * Get media duration (helper)
     * @returns {number} Duration in seconds
     */
    _getDuration() {
        const video = document.getElementById('source-video');
        return video ? (video.duration || 0) : 0;
    }

    /**
     * Reset all filters to default values
     */
    resetFilters() {
        this.filters = {
            brightness: 100,
            contrast: 100,
            saturate: 100,
            hue: 0,
            blur: 0,
            grayscale: 0,
            sepia: 0
        };

        // Update UI sliders
        const defaults = {
            'filter-brightness': 100,
            'filter-contrast': 100,
            'filter-saturate': 100,
            'filter-hue': 0,
            'filter-blur': 0,
            'filter-grayscale': 0,
            'filter-sepia': 0
        };

        for (const [id, val] of Object.entries(defaults)) {
            const input = document.getElementById(id);
            if (input) input.value = val;
        }

        // Update value displays
        document.getElementById('val-brightness').textContent = '100%';
        document.getElementById('val-contrast').textContent = '100%';
        document.getElementById('val-saturate').textContent = '100%';
        document.getElementById('val-hue').textContent = '0deg';
        document.getElementById('val-blur').textContent = '0px';
        document.getElementById('val-grayscale').textContent = '0%';
        document.getElementById('val-sepia').textContent = '0%';

        this.eventBus.emit('effects:filtersReset', {});
    }

    /**
     * Get the current CSS filter string (for export use)
     * @returns {string} CSS filter string
     */
    getFilterString() {
        const f = this.filters;
        return [
            `brightness(${f.brightness}%)`,
            `contrast(${f.contrast}%)`,
            `saturate(${f.saturate}%)`,
            `hue-rotate(${f.hue}deg)`,
            `blur(${f.blur}px)`,
            `grayscale(${f.grayscale}%)`,
            `sepia(${f.sepia}%)`
        ].join(' ');
    }

    /**
     * Get all effects state for project saving
     * @returns {Object} Serializable effects state
     */
    getState() {
        return {
            filters: { ...this.filters },
            textOverlay: { ...this.textOverlay },
            transitions: {
                in: { ...this.transitions.in },
                out: { ...this.transitions.out }
            }
        };
    }

    /**
     * Restore effects state from saved project
     * @param {Object} state - Previously saved effects state
     */
    loadState(state) {
        if (state.filters) {
            Object.assign(this.filters, state.filters);
            // Update UI
            for (const [key, val] of Object.entries(this.filters)) {
                const input = document.getElementById(`filter-${key}`);
                if (input) input.value = val;
            }
            document.getElementById('val-brightness').textContent = `${this.filters.brightness}%`;
            document.getElementById('val-contrast').textContent = `${this.filters.contrast}%`;
            document.getElementById('val-saturate').textContent = `${this.filters.saturate}%`;
            document.getElementById('val-hue').textContent = `${this.filters.hue}deg`;
            document.getElementById('val-blur').textContent = `${this.filters.blur}px`;
            document.getElementById('val-grayscale').textContent = `${this.filters.grayscale}%`;
            document.getElementById('val-sepia').textContent = `${this.filters.sepia}%`;
        }

        if (state.textOverlay) {
            Object.assign(this.textOverlay, state.textOverlay);
            // Update UI
            const t = this.textOverlay;
            const setVal = (id, val) => { const el = document.getElementById(id); if (el) el.value = val; };
            const setChecked = (id, val) => { const el = document.getElementById(id); if (el) el.checked = val; };

            setVal('text-content', t.content);
            setVal('text-size', t.fontSize);
            setVal('text-color', t.color);
            setVal('text-font', t.fontFamily);
            setVal('text-style', t.fontStyle);
            setVal('text-x', t.x);
            setVal('text-y', t.y);
            setVal('text-bg-color', t.bgColor);
            setChecked('text-enabled', t.enabled);
            setChecked('text-bg-enabled', t.bgEnabled);
        }

        if (state.transitions) {
            if (state.transitions.in) Object.assign(this.transitions.in, state.transitions.in);
            if (state.transitions.out) Object.assign(this.transitions.out, state.transitions.out);
            const setVal = (id, val) => { const el = document.getElementById(id); if (el) el.value = val; };
            setVal('transition-in', this.transitions.in.type);
            setVal('transition-in-duration', this.transitions.in.duration);
            setVal('transition-out', this.transitions.out.type);
            setVal('transition-out-duration', this.transitions.out.duration);
        }
    }
}
