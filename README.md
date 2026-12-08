# Confroman — React.js + Vite + TypeScript + SQLite PWA

Alternatif **Confrontation Manager v1.3.1.14** lintas platform (Windows & macOS) yang dibangun dengan **React 18 + Vite + TypeScript + Tailwind CSS + `vite-plugin-pwa` + `sql.js` (SQLite WASM)**.

## Cara Menjalankan & Install sebagai PWA (Windows & macOS)

Pastikan **Node.js 18+** sudah terpasang, lalu jalankan di Terminal / Command Prompt:

```bash
cd Confroman-React-PWA
npm install
npm run build
npm run preview
```

1. Buka `http://localhost:4173` di **Chrome** atau **Edge** (atau **Safari** di macOS Sonoma+).
2. Klik ikon **Install Confroman** di ujung kanan address bar (di Safari: **File → Add to Dock**).
3. Untuk mode pengembangan (hot-reload), jalankan `npm run dev`.
4. Klik **Link "Confroman" Folder** di toolbar atas (Chrome/Edge) agar file `.sqlite` dan `.confroman.json` langsung tersimpan di folder `Confroman`.
