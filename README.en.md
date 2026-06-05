<p align="center">
  <a href="README.md">简体中文</a> | <a href="README.zh-TW.md">繁體中文</a> | <a href="README.en.md">English</a>
</p>

<h1 align="center">
  <img src="assets/icon.svg" alt="SnapCut" width="48" height="48"><br>
  SnapCut
</h1>

<p align="center">
  <strong>🎬 Lightweight Web Video Editor</strong><br>
  Zero Dependencies · Multi-Track Timeline · Filters · Text Overlay · One-Click Export
</p>

<p align="center">
  <img src="https://img.shields.io/badge/version-1.0.0-blue" alt="Version">
  <img src="https://img.shields.io/badge/license-MIT-green" alt="License">
  <img src="https://img.shields.io/badge/dependencies-zero-orange" alt="Zero Dependencies">
  <img src="https://img.shields.io/badge/browser-Chrome%20%7C%20Firefox%20%7C%20Edge-yellow" alt="Browser Support">
</p>

---

## 🎉 About SnapCut

**SnapCut** is a lightweight video editing engine that runs entirely in your browser — **no software installation, no backend server, zero external dependencies**. Just open a webpage and start editing your videos.

### 💡 Inspiration

Inspired by trending open-source video editors on GitHub (such as OpenCut), SnapCut focuses on **extreme lightweight design** and **zero-barrier user experience**. We believe video editing shouldn't require downloading gigabytes of software — your browser is all you need.

### 🌟 Differentiation Highlights

- **Truly Zero Dependencies** — Pure HTML/CSS/JavaScript, no frameworks or libraries
- **Ready to Use** — No installation, no registration, no backend — runs directly in the browser
- **Privacy First** — All video processing happens locally; files are never uploaded to any server
- **Professional Dark Theme** — DaVinci Resolve / Premiere Pro inspired deep dark UI
- **Complete Editing Suite** — Split, trim, filters, text overlays, transitions — all included
- **Multi-Format Export** — Support for WebM (VP8/VP9), MP4, and GIF format export

---

## ✨ Core Features

| Feature | Description |
|---------|-------------|
| 🎬 **Multi-Track Timeline** | Video + audio tracks with visual clip management and drag-to-arrange |
| ✂️ **Precision Editing** | Split clips at playhead, drag edges for precise trimming |
| 🎨 **7 Filters** | Brightness, contrast, saturation, hue, blur, grayscale, sepia |
| 📝 **Text Overlay** | Custom font, size, color, and position for title overlays |
| 🔄 **Transitions** | Fade in, fade out, dissolve effects |
| 📤 **Multi-Format Export** | WebM (VP8/VP9), MP4, GIF with resolution and bitrate options |
| 💾 **Project Management** | Save/load .snapcut project files, auto-save to localStorage |
| ⌨️ **Keyboard Shortcuts** | Space play/pause, Ctrl+Z undo, S split, Delete remove |
| 🖱️ **Drag & Drop Import** | Drag and drop video/audio files directly into the editor |
| 🌙 **Professional Dark Theme** | Deep dark UI design for comfortable extended use |
| 📱 **Responsive Layout** | Adapts to different screen sizes |
| 🔒 **Fully Offline** | All features work without an internet connection |

---

## 🚀 Quick Start

### Requirements

- Modern browser (Chrome 90+, Firefox 90+, Edge 90+, Safari 15+)
- Local HTTP server (required for ES Module support)

### Installation

```bash
# Option 1: Clone the repository
git clone https://github.com/gitstq/SnapCut.git
cd SnapCut

# Option 2: Download ZIP
# Download and extract from the GitHub Releases page
```

### Local Development

```bash
# Option 1: Python built-in server
python3 -m http.server 8080

# Option 2: Node.js
npx serve .

# Option 3: VS Code Live Server
# Install the Live Server extension, right-click index.html → Open with Live Server
```

Then open `http://localhost:8080` in your browser to start editing.

### One-Line Quick Start

```bash
git clone https://github.com/gitstq/SnapCut.git && cd SnapCut && python3 -m http.server 8080
```

---

## 📖 Detailed Usage Guide

### Basic Workflow

1. **Import Media** — Click the "Import" button in the toolbar or drag & drop video/audio files
2. **Preview Clips** — Imported videos are automatically added to the timeline; play them in the preview window
3. **Edit Clips** — Use split, trim, and delete tools to edit your clips
4. **Add Effects** — Adjust filters and add text overlays in the properties panel
5. **Export** — Click the "Export" button, select format and parameters, and start exporting

### Keyboard Shortcuts

| Shortcut | Action |
|----------|--------|
| `Space` | Play / Pause |
| `S` | Split clip at playhead |
| `Delete` | Delete selected clip |
| `Ctrl+Z` | Undo |
| `Ctrl+Shift+Z` | Redo |
| `Ctrl+I` | Import media files |
| `Ctrl+S` | Save project |
| `←` / `→` | Step frame forward/backward |
| `+` / `-` | Zoom timeline in/out |
| `F` | Toggle fullscreen |

### Filter Parameters

| Filter | Range | Default | Description |
|--------|-------|---------|-------------|
| Brightness | 0-200% | 100% | Adjust image brightness |
| Contrast | 0-200% | 100% | Adjust image contrast |
| Saturation | 0-200% | 100% | Adjust color intensity |
| Hue | 0-360° | 0° | Shift color hue |
| Blur | 0-20px | 0px | Gaussian blur effect |
| Grayscale | 0-100% | 0% | Black and white effect |
| Sepia | 0-100% | 0% | Vintage/retro effect |

### Export Parameters

| Parameter | Options | Description |
|-----------|---------|-------------|
| Format | WebM (VP8), WebM (VP9), MP4 | Output video format |
| Resolution | Original, 1080p, 720p, 480p | Output resolution |
| Bitrate | Low / Medium / High | Video quality |
| Frame Rate | 24 / 30 / 60 fps | Output frame rate |

---

## 💡 Design Philosophy & Roadmap

### Design Philosophy

SnapCut's core philosophy is **"Your Browser Is Your Editing Suite"**. We strive for:

- **Minimalism** — Remove all unnecessary complexity; let users focus on creation
- **Zero Friction** — No installation, no registration, no waiting — open and use
- **Privacy First** — All data stays on the user's local machine; never uploaded to any server
- **Progressive Enhancement** — Core features with zero dependencies; optional AI integration in the future

### Technology Choices

| Technology | Why We Chose It |
|------------|-----------------|
| Vanilla JS | Zero dependencies, ultra-lightweight, no framework lock-in, fastest load time |
| CSS Variables | Flexible theming system, easy to customize and extend |
| Canvas API | Browser-native video rendering and effects processing |
| MediaRecorder API | Browser-native video recording/export capabilities |
| ES Modules | Modern modular development, clean code organization |

### Roadmap

- [ ] 🔮 **AI-Powered Subtitles** — Integrate Web Speech API for automatic subtitle generation
- [ ] 🎵 **Audio Waveform Visualization** — Display audio waveforms on the timeline
- [ ] 📐 **Keyframe Animation** — Support property keyframe interpolation
- [ ] 🎨 **More Filters** — Add LUT (Look-Up Table) color grading support
- [ ] 📱 **Mobile Optimization** — Touch gesture interaction optimization
- [ ] 🔌 **Plugin System** — Support third-party filter and transition plugins
- [ ] 🌐 **Multi-Language UI** — Interface internationalization
- [ ] 🖼️ **Image Sequences** — Support image sequence import and animation creation

---

## 📦 Deployment Guide

### Static File Deployment

SnapCut is a pure static project and can be deployed to any static file server:

```bash
# Nginx
cp -r SnapCut/* /usr/share/nginx/html/

# Apache
cp -r SnapCut/* /var/www/html/

# Vercel
cd SnapCut && vercel

# Netlify
cd SnapCut && netlify deploy --prod

# GitHub Pages
cd SnapCut && git subtree push --prefix . origin gh-pages
```

### Docker Deployment

```dockerfile
FROM nginx:alpine
COPY . /usr/share/nginx/html/
EXPOSE 80
```

```bash
docker build -t snapcut . && docker run -p 8080:80 snapcut
```

### Browser Compatibility

| Browser | Minimum Version |
|---------|-----------------|
| Chrome | 90+ |
| Firefox | 90+ |
| Edge | 90+ |
| Safari | 15+ |

> ⚠️ **Note**: MP4 export format depends on native browser support. Some browsers may only support WebM format. GIF export is available in all modern browsers.

---

## 🤝 Contributing

We welcome contributions of all kinds! Whether it's submitting a bug report, improving documentation, or adding new features.

### Commit Convention

Please follow the [Angular Commit Convention](https://github.com/angular/angular/blob/master/CONTRIBUTING.md):

```
feat: new feature
fix: bug fix
docs: documentation update
style: code formatting
refactor: code refactoring
perf: performance optimization
test: test-related
chore: build/tooling
```

### Submitting Issues

When submitting an issue, please include:
- 📋 Problem description
- 🖥️ Operating system and browser information
- 🔄 Steps to reproduce
- 📸 Screenshots (if applicable)

---

## 📄 License

This project is licensed under the [MIT License](LICENSE).

```
MIT License

Copyright (c) 2025 SnapCut Contributors

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.
```

---

<p align="center">
  Made with ❤️ by <a href="https://github.com/gitstq">gitstq</a>
</p>
