<p align="center">
  <a href="README.md">简体中文</a> | <a href="README.zh-TW.md">繁體中文</a> | <a href="README.en.md">English</a>
</p>

<h1 align="center">
  <img src="assets/icon.svg" alt="SnapCut" width="48" height="48"><br>
  SnapCut
</h1>

<p align="center">
  <strong>🎬 輕量級 Web 影片剪輯引擎</strong><br>
  零依賴 · 多軌時間軸 · 濾鏡特效 · 文字疊加 · 一鍵匯出
</p>

<p align="center">
  <img src="https://img.shields.io/badge/version-1.0.0-blue" alt="Version">
  <img src="https://img.shields.io/badge/license-MIT-green" alt="License">
  <img src="https://img.shields.io/badge/dependencies-zero-orange" alt="Zero Dependencies">
  <img src="https://img.shields.io/badge/browser-Chrome%20%7C%20Firefox%20%7C%20Edge-yellow" alt="Browser Support">
</p>

---

## 🎉 專案介紹

**SnapCut** 是一款完全在瀏覽器中運行的輕量級影片剪輯引擎，**無需安裝任何軟體、無需後端伺服器、零外部依賴**。只需開啟網頁，即可開始剪輯你的影片。

### 💡 靈感來源

受到 GitHub 熱門開源影片剪輯器（如 OpenCut）的啟發，SnapCut 專注於**極致輕量化**和**零門檻使用體驗**。我們相信影片剪輯不應該需要下載幾個 GB 的軟體——瀏覽器就是你最好的剪輯工具。

### 🌟 自研差異化亮點

- **真正的零依賴** — 純 HTML/CSS/JavaScript，不依賴任何框架或函式庫
- **即開即用** — 無需安裝、無需註冊、無需後端，瀏覽器直接運行
- **隱私優先** — 所有影片處理在本地完成，檔案不會上傳到任何伺服器
- **專業級暗色主題** — 仿 DaVinci Resolve / Premiere Pro 風格的深色 UI
- **完整編輯能力** — 分割、修剪、濾鏡、文字疊加、轉場效果一應俱全
- **多格式匯出** — 支援 WebM (VP8/VP9)、MP4、GIF 格式匯出

---

## ✨ 核心特性

| 特性 | 描述 |
|------|------|
| 🎬 **多軌時間軸** | 影片軌 + 音訊軌，視覺化片段管理，拖曳排列 |
| ✂️ **精準剪輯** | 在播放頭位置分割片段，拖曳邊緣精確修剪 |
| 🎨 **7 種濾鏡** | 亮度、對比度、飽和度、色相、模糊、灰度、棕褐色 |
| 📝 **文字疊加** | 自訂字型、大小、顏色、位置的文字標題疊加 |
| 🔄 **轉場效果** | 淡入、淡出、溶解等轉場特效 |
| 📤 **多格式匯出** | WebM (VP8/VP9)、MP4、GIF，可選解析度和位元率 |
| 💾 **專案管理** | 儲存/載入 .snapcut 專案檔案，自動儲存到 localStorage |
| ⌨️ **快捷鍵** | Space 播放/暫停、Ctrl+Z 撤銷、S 分割、Delete 刪除 |
| 🖱️ **拖放匯入** | 直接拖放影片/音訊檔案到編輯器 |
| 🌙 **專業暗色主題** | 深色 UI 設計，長時間使用不疲勞 |
| 📱 **響應式佈局** | 適配不同螢幕尺寸 |
| 🔒 **完全離線** | 無需網路連線即可使用全部功能 |

---

## 🚀 快速開始

### 環境需求

- 現代瀏覽器（Chrome 90+、Firefox 90+、Edge 90+、Safari 15+）
- 本地 HTTP 伺服器（用於 ES Module 支援）

### 安裝步驟

```bash
# 方式一：直接複製
git clone https://github.com/gitstq/SnapCut.git
cd SnapCut

# 方式二：下載 ZIP
# 從 GitHub Releases 頁面下載並解壓縮
```

### 本地啟動

```bash
# 方式一：Python 內建伺服器
python3 -m http.server 8080

# 方式二：Node.js
npx serve .

# 方式三：VS Code Live Server
# 安裝 Live Server 擴充套件，右鍵 index.html → Open with Live Server
```

然後在瀏覽器中開啟 `http://localhost:8080` 即可開始使用。

### 一鍵運行

```bash
git clone https://github.com/gitstq/SnapCut.git && cd SnapCut && python3 -m http.server 8080
```

---

## 📖 詳細使用指南

### 基本工作流程

1. **匯入媒體** — 點擊工具列「Import」按鈕或直接拖放影片/音訊檔案到編輯器
2. **預覽素材** — 匯入後影片自動新增到時間軸，可在預覽視窗播放
3. **編輯剪輯** — 使用分割、修剪、刪除等工具編輯片段
4. **新增效果** — 在屬性面板中調整濾鏡、新增文字疊加
5. **匯出成品** — 點擊「Export」按鈕，選擇格式和參數，開始匯出

### 鍵盤快捷鍵

| 快捷鍵 | 功能 |
|--------|------|
| `Space` | 播放 / 暫停 |
| `S` | 在播放頭位置分割片段 |
| `Delete` | 刪除選中的片段 |
| `Ctrl+Z` | 撤銷 |
| `Ctrl+Shift+Z` | 重做 |
| `Ctrl+I` | 匯入媒體檔案 |
| `Ctrl+S` | 儲存專案 |
| `←` / `→` | 逐幀前進/後退 |
| `+` / `-` | 時間軸放大/縮小 |
| `F` | 切換全螢幕 |

### 濾鏡參數說明

| 濾鏡 | 範圍 | 預設值 | 說明 |
|------|------|--------|------|
| 亮度 (Brightness) | 0-200% | 100% | 調整畫面明暗 |
| 對比度 (Contrast) | 0-200% | 100% | 調整畫面對比度 |
| 飽和度 (Saturation) | 0-200% | 100% | 調整色彩鮮豔程度 |
| 色相 (Hue) | 0-360° | 0° | 調整色彩偏移 |
| 模糊 (Blur) | 0-20px | 0px | 高斯模糊效果 |
| 灰度 (Grayscale) | 0-100% | 0% | 黑白效果 |
| 棕褐色 (Sepia) | 0-100% | 0% | 復古效果 |

### 匯出參數

| 參數 | 選項 | 說明 |
|------|------|------|
| 格式 | WebM (VP8), WebM (VP9), MP4 | 輸出影片格式 |
| 解析度 | 原始, 1080p, 720p, 480p | 輸出解析度 |
| 位元率 | 低 / 中 / 高 | 影片品質 |
| 幀率 | 24 / 30 / 60 fps | 輸出幀率 |

---

## 💡 設計思路與迭代規劃

### 設計理念

SnapCut 的核心理念是 **「瀏覽器即剪輯台」**。我們追求的是：

- **極簡主義** — 去除一切不必要的複雜性，讓使用者專注於創作
- **零摩擦體驗** — 無需安裝、無需註冊、無需等待，開啟即用
- **隱私至上** — 所有資料留在使用者本地，絕不上傳任何伺服器
- **漸進增強** — 核心功能零依賴實現，未來可選擇性整合 AI 能力

### 技術選型原因

| 技術 | 選擇原因 |
|------|----------|
| Vanilla JS | 零依賴、極致輕量、無框架鎖定、載入速度最快 |
| CSS Variables | 靈活的主題系統，易於定制和擴展 |
| Canvas API | 瀏覽器原生影片渲染和特效處理能力 |
| MediaRecorder API | 瀏覽器原生影片錄製/匯出能力 |
| ES Modules | 現代模組化開發，程式碼組織清晰 |

### 後續迭代計畫

- [ ] 🔮 **AI 智能字幕** — 整合 Web Speech API 自動產生字幕
- [ ] 🎵 **音訊波形視覺化** — 時間軸顯示音訊波形
- [ ] 📐 **關鍵幀動畫** — 支援屬性關鍵幀插值
- [ ] 🎨 **更多濾鏡** — 新增 LUT 色彩查找表支援
- [ ] 📱 **行動端適配** — 觸控手勢操作最佳化
- [ ] 🔌 **外掛系統** — 支援第三方濾鏡和轉場外掛
- [ ] 🌐 **多語言 UI** — 介面國際化支援
- [ ] 🖼️ **圖片序列** — 支援圖片序列匯入和動畫製作

---

## 📦 打包與部署指南

### 靜態檔案部署

SnapCut 是純靜態專案，可部署到任何靜態檔案伺服器：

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

### 相容環境

| 環境 | 最低版本 |
|------|----------|
| Chrome | 90+ |
| Firefox | 90+ |
| Edge | 90+ |
| Safari | 15+ |

> ⚠️ **注意**：MP4 匯出格式依賴瀏覽器原生支援，部分瀏覽器可能僅支援 WebM 格式。GIF 匯出功能在所有現代瀏覽器中均可使用。

---

## 🤝 貢獻指南

我們歡迎所有形式的貢獻！無論是提交 Bug、改進文件還是新增功能。

### 提交 PR 規範

請遵循 [Angular 提交規範](https://github.com/angular/angular/blob/master/CONTRIBUTING.md)：

```
feat: 新增功能
fix: 修復問題
docs: 文件更新
style: 程式碼格式調整
refactor: 程式碼重構
perf: 效能最佳化
test: 測試相關
chore: 建構/工具相關
```

### Issue 回饋

提交 Issue 時請包含：
- 📋 問題描述
- 🖥️ 作業系統和瀏覽器資訊
- 🔄 重現步驟
- 📸 截圖（如有）

---

## 📄 開源協議

本專案基於 [MIT License](LICENSE) 開源。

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
