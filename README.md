# 📺 Multi-PiP Stream Dashboard 🚀

[![Live Demo](https://img.shields.io/badge/Live_Demo-https%3A%2F%2Fmulti--pip--dashboard.vercel.app%2F-0070f3?style=for-the-badge&logo=vercel&logoColor=white)](https://multi-pip-dashboard.vercel.app/)

> **🌐 Web App Link:** [https://multi-pip-dashboard.vercel.app/](https://multi-pip-dashboard.vercel.app/)

Aplikasi dashboard web interaktif untuk menampilkan, memantau, dan mengelola multiple Picture-in-Picture (PiP) video streams secara simultan dalam satu layar. Dilengkapi dengan dukungan **HLS Streaming (.m3u8)**, **Screen/Tab Capture**, serta **Document Picture-in-Picture API**.

---

## 🌟 Fitur Utama

### 1. 📺 Multi-PiP Pop Out Grid
- **Document Picture-in-Picture API:** Mengeluarkan beberapa video stream sekaligus menjadi jendela mengapung (*floating windows*) di desktop.
- **Fit Jendela PiP:** Menyesuaikan ukuran dan posisi jendela floating PiP secara presisi.

### 2. 📡 Support Berbagai Sumber Streaming
- **HLS (.m3u8) Support:** Integrasi dengan `hls.js` untuk memutar siaran siaran langsung HLS.
- **Screen & Tab Capture Mode:** Mengambil siaran live dari platform mana saja (YouTube Live, Twitch, Kick, Zoom, dll.) tanpa terkendala proteksi CORS / X-Frame-Options embedding.
- **Direct Video File URL:** Mendukung pemutaran file video langsung MP4/WebM.

### 3. 🎨 Layout Manager & Grid Presets
- Kustomisasi tata letak grid dengan preset **Auto**, **1 Kolom**, **2 Kolom**, **3 Kolom**, dan **4 Kolom**.
- Fleksibilitas dalam menambah (*Add Slot*) atau menghapus slot streaming sesuai kebutuhan pemantauan.

### 4. ⚡ UI Modern & Responsif
- Dibangun menggunakan **Plus Jakarta Sans** typography, kartu glassmorphism modern, animasi toast notification, dan indikator status dukungan browser.

---

## 🛠️ Teknologi Yang Digunakan

- **Frontend:** Vanilla JavaScript (ES6+), HTML5, CSS3 Custom Properties
- **Stream Engine:** Hls.js Library
- **Web APIs:** Document Picture-in-Picture API, Screen Capture API (getDisplayMedia), Web Audio API
- **Deployment:** Vercel

---

## 🚀 Cara Menjalankan Project

### 1. Menjalankan Lokal
Buka `index.html` langsung di browser, atau jalankan menggunakan web server lokal:

```bash
# Menggunakan npm
npm start

# Atau jalankan script lokal
chmod +x run-local.sh
./run-local.sh
```

Akses di browser pada: `http://localhost:3000`

---

## 🌐 Live Demo & Deployment

Aplikasi ini sudah ter-deploy secara otomatis di Vercel:
- **Production URL:** [https://multi-pip-dashboard.vercel.app/](https://multi-pip-dashboard.vercel.app/)
- **GitHub Repository:** [https://github.com/Ravizikrillah/multi-pip-dashboard](https://github.com/Ravizikrillah/multi-pip-dashboard)

---

## 📄 Lisensi
MIT License © [Ravizikrillah](https://github.com/Ravizikrillah)
