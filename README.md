<p align="center">
  <a href="README.md">简体中文</a> | <a href="README.zh-TW.md">繁體中文</a> | <a href="README.en.md">English</a>
</p>

<h1 align="center">
  <img src="assets/icon.svg" alt="SnapCut" width="48" height="48"><br>
  SnapCut
</h1>

<p align="center">
  <strong>🎬 轻量级 Web 视频剪辑引擎</strong><br>
  零依赖 · 多轨时间线 · 滤镜特效 · 文字叠加 · 一键导出
</p>

<p align="center">
  <img src="https://img.shields.io/badge/version-1.0.0-blue" alt="Version">
  <img src="https://img.shields.io/badge/license-MIT-green" alt="License">
  <img src="https://img.shields.io/badge/dependencies-zero-orange" alt="Zero Dependencies">
  <img src="https://img.shields.io/badge/browser-Chrome%20%7C%20Firefox%20%7C%20Edge-yellow" alt="Browser Support">
</p>

---

## 🎉 项目介绍

**SnapCut** 是一款完全在浏览器中运行的轻量级视频剪辑引擎，**无需安装任何软件、无需后端服务器、零外部依赖**。只需打开网页，即可开始剪辑你的视频。

### 💡 灵感来源

受到 GitHub 热门开源视频编辑器（如 OpenCut）的启发，SnapCut 专注于**极致轻量化**和**零门槛使用体验**。我们相信视频剪辑不应该需要下载几个 GB 的软件——浏览器就是你最好的剪辑工具。

### 🌟 自研差异化亮点

- **真正的零依赖** — 纯 HTML/CSS/JavaScript，不依赖任何框架或库
- **即开即用** — 无需安装、无需注册、无需后端，浏览器直接运行
- **隐私优先** — 所有视频处理在本地完成，文件不会上传到任何服务器
- **专业级暗色主题** — 仿 DaVinci Resolve / Premiere Pro 风格的深色 UI
- **完整编辑能力** — 分割、修剪、滤镜、文字叠加、转场效果一应俱全
- **多格式导出** — 支持 WebM (VP8/VP9)、MP4、GIF 格式导出

---

## ✨ 核心特性

| 特性 | 描述 |
|------|------|
| 🎬 **多轨时间线** | 视频轨 + 音频轨，可视化片段管理，拖拽排列 |
| ✂️ **精准剪辑** | 在播放头位置分割片段，拖拽边缘精确修剪 |
| 🎨 **7 种滤镜** | 亮度、对比度、饱和度、色相、模糊、灰度、棕褐色 |
| 📝 **文字叠加** | 自定义字体、大小、颜色、位置的文字标题叠加 |
| 🔄 **转场效果** | 淡入、淡出、溶解等转场特效 |
| 📤 **多格式导出** | WebM (VP8/VP9)、MP4、GIF，可选分辨率和码率 |
| 💾 **项目管理** | 保存/加载 .snapcut 项目文件，自动保存到 localStorage |
| ⌨️ **快捷键** | Space 播放/暂停、Ctrl+Z 撤销、S 分割、Delete 删除 |
| 🖱️ **拖放导入** | 直接拖放视频/音频文件到编辑器 |
| 🌙 **专业暗色主题** | 深色 UI 设计，长时间使用不疲劳 |
| 📱 **响应式布局** | 适配不同屏幕尺寸 |
| 🔒 **完全离线** | 无需网络连接即可使用全部功能 |

---

## 🚀 快速开始

### 环境要求

- 现代浏览器（Chrome 90+、Firefox 90+、Edge 90+、Safari 15+）
- 本地 HTTP 服务器（用于 ES Module 支持）

### 安装步骤

```bash
# 方式一：直接克隆
git clone https://github.com/gitstq/SnapCut.git
cd SnapCut

# 方式二：下载 ZIP
# 从 GitHub Releases 页面下载并解压
```

### 本地启动

```bash
# 方式一：Python 内置服务器
python3 -m http.server 8080

# 方式二：Node.js
npx serve .

# 方式三：VS Code Live Server
# 安装 Live Server 扩展，右键 index.html → Open with Live Server
```

然后在浏览器中打开 `http://localhost:8080` 即可开始使用。

### 一键运行

```bash
git clone https://github.com/gitstq/SnapCut.git && cd SnapCut && python3 -m http.server 8080
```

---

## 📖 详细使用指南

### 基本工作流

1. **导入媒体** — 点击工具栏「Import」按钮或直接拖放视频/音频文件到编辑器
2. **预览素材** — 导入后视频自动添加到时间线，可在预览窗口播放
3. **编辑剪辑** — 使用分割、修剪、删除等工具编辑片段
4. **添加效果** — 在属性面板中调整滤镜、添加文字叠加
5. **导出成品** — 点击「Export」按钮，选择格式和参数，开始导出

### 键盘快捷键

| 快捷键 | 功能 |
|--------|------|
| `Space` | 播放 / 暂停 |
| `S` | 在播放头位置分割片段 |
| `Delete` | 删除选中的片段 |
| `Ctrl+Z` | 撤销 |
| `Ctrl+Shift+Z` | 重做 |
| `Ctrl+I` | 导入媒体文件 |
| `Ctrl+S` | 保存项目 |
| `←` / `→` | 逐帧前进/后退 |
| `+` / `-` | 时间线放大/缩小 |
| `F` | 切换全屏 |

### 滤镜参数说明

| 滤镜 | 范围 | 默认值 | 说明 |
|------|------|--------|------|
| 亮度 (Brightness) | 0-200% | 100% | 调整画面明暗 |
| 对比度 (Contrast) | 0-200% | 100% | 调整画面对比度 |
| 饱和度 (Saturation) | 0-200% | 100% | 调整色彩鲜艳程度 |
| 色相 (Hue) | 0-360° | 0° | 调整色彩偏移 |
| 模糊 (Blur) | 0-20px | 0px | 高斯模糊效果 |
| 灰度 (Grayscale) | 0-100% | 0% | 黑白效果 |
| 棕褐色 (Sepia) | 0-100% | 0% | 复古效果 |

### 导出参数

| 参数 | 选项 | 说明 |
|------|------|------|
| 格式 | WebM (VP8), WebM (VP9), MP4 | 输出视频格式 |
| 分辨率 | 原始, 1080p, 720p, 480p | 输出分辨率 |
| 码率 | 低 / 中 / 高 | 视频质量 |
| 帧率 | 24 / 30 / 60 fps | 输出帧率 |

---

## 💡 设计思路与迭代规划

### 设计理念

SnapCut 的核心理念是 **"浏览器即剪辑台"**。我们追求的是：

- **极简主义** — 去除一切不必要的复杂性，让用户专注于创作
- **零摩擦体验** — 无需安装、无需注册、无需等待，打开即用
- **隐私至上** — 所有数据留在用户本地，绝不上传任何服务器
- **渐进增强** — 核心功能零依赖实现，未来可选择性集成 AI 能力

### 技术选型原因

| 技术 | 选择原因 |
|------|----------|
| Vanilla JS | 零依赖、极致轻量、无框架锁定、加载速度最快 |
| CSS Variables | 灵活的主题系统，易于定制和扩展 |
| Canvas API | 浏览器原生视频渲染和特效处理能力 |
| MediaRecorder API | 浏览器原生视频录制/导出能力 |
| ES Modules | 现代模块化开发，代码组织清晰 |

### 后续迭代计划

- [ ] 🔮 **AI 智能字幕** — 集成 Web Speech API 自动生成字幕
- [ ] 🎵 **音频波形可视化** — 时间线显示音频波形
- [ ] 📐 **关键帧动画** — 支持属性关键帧插值
- [ ] 🎨 **更多滤镜** — 添加 LUT 色彩查找表支持
- [ ] 📱 **移动端适配** — 触摸手势操作优化
- [ ] 🔌 **插件系统** — 支持第三方滤镜和转场插件
- [ ] 🌐 **多语言 UI** — 界面国际化支持
- [ ] 🖼️ **图片序列** — 支持图片序列导入和动画制作

---

## 📦 部署指南

### 静态文件部署

SnapCut 是纯静态项目，可部署到任何静态文件服务器：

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

### Docker 部署

```dockerfile
FROM nginx:alpine
COPY . /usr/share/nginx/html/
EXPOSE 80
```

```bash
docker build -t snapcut . && docker run -p 8080:80 snapcut
```

### 兼容环境

| 环境 | 最低版本 |
|------|----------|
| Chrome | 90+ |
| Firefox | 90+ |
| Edge | 90+ |
| Safari | 15+ |

> ⚠️ **注意**：MP4 导出格式依赖浏览器原生支持，部分浏览器可能仅支持 WebM 格式。GIF 导出功能在所有现代浏览器中均可使用。

---

## 🤝 贡献指南

我们欢迎所有形式的贡献！无论是提交 Bug、改进文档还是添加新功能。

### 提交 PR 规范

请遵循 [Angular 提交规范](https://github.com/angular/angular/blob/master/CONTRIBUTING.md)：

```
feat: 新增功能
fix: 修复问题
docs: 文档更新
style: 代码格式调整
refactor: 代码重构
perf: 性能优化
test: 测试相关
chore: 构建/工具相关
```

### Issue 反馈

提交 Issue 时请包含：
- 📋 问题描述
- 🖥️ 操作系统和浏览器信息
- 🔄 复现步骤
- 📸 截图（如有）

---

## 📄 开源协议

本项目基于 [MIT License](LICENSE) 开源。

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
