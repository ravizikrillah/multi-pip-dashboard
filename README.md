# 📺 Multi-PiP Stream Dashboard 🚀

[![Live Demo](https://img.shields.io/badge/Live_Demo-https%3A%2F%2Fmulti--pip--dashboard.vercel.app%2F-0070f3?style=for-the-badge&logo=vercel&logoColor=white)](https://multi-pip-dashboard.vercel.app/)

> **🌐 Web App Link:** [https://multi-pip-dashboard.vercel.app/](https://multi-pip-dashboard.vercel.app/)

An interactive web dashboard application designed to display, monitor, and manage multiple Picture-in-Picture (PiP) video streams simultaneously on a single screen. Built with support for **HLS Streaming (.m3u8)**, **Screen/Tab Capture**, and the **Document Picture-in-Picture API**.

---

## 🌟 Key Features

### 1. 📺 Multi-PiP Pop Out Grid
- **Document Picture-in-Picture API:** Pop out multiple video streams simultaneously into floating desktop overlay windows.
- **Fit PiP Windows:** Adjust and fit floating PiP window dimensions precisely.

### 2. 📡 Multiple Stream Sources Support
- **HLS (.m3u8) Support:** Integrated with `hls.js` for playing live HLS HTTP streams.
- **Screen & Tab Capture Mode:** Capture live streams from any platform (YouTube Live, Twitch, Kick, Zoom, etc.) bypassing CORS / X-Frame-Options embedding restrictions.
- **Direct Video File URL:** Supports direct MP4/WebM video playback.

### 3. 🎨 Layout Manager & Grid Presets
- Customizable grid layouts with **Auto**, **1 Column**, **2 Columns**, **3 Columns**, and **4 Columns** presets.
- Add or remove stream slots dynamically for customized monitoring workflows.

### 4. ⚡ Modern & Responsive UI
- Crafted using **Plus Jakarta Sans** typography, sleek glassmorphism card styling, toast notification animations, and browser capability status banners.

---

## 🛠️ Tech Stack

- **Frontend:** Vanilla JavaScript (ES6+), HTML5, CSS3 Custom Properties
- **Stream Engine:** Hls.js Library
- **Web APIs:** Document Picture-in-Picture API, Screen Capture API (`getDisplayMedia`), Web Audio API
- **Deployment:** Vercel

---

## 🚀 Getting Started

### Run Locally
Open `index.html` directly in your browser, or start a local development server:

```bash
# Using npm
npm start

# Or using the local script
chmod +x run-local.sh
./run-local.sh
```

Access in your browser at: `http://localhost:3000`

---

## 🌐 Live Demo & Deployment

Deployed on Vercel:
- **Production URL:** [https://multi-pip-dashboard.vercel.app/](https://multi-pip-dashboard.vercel.app/)
- **GitHub Repository:** [https://github.com/Ravizikrillah/multi-pip-dashboard](https://github.com/Ravizikrillah/multi-pip-dashboard)

---

## 📄 License
MIT License © [Ravizikrillah](https://github.com/Ravizikrillah)
