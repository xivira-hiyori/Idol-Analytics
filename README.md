# 🌸 Takaneko Analytics

Dashboard analitik performa dan tren TikTok berbasis web yang dirancang untuk memantau akun resmi **Takane no Nadeshiko**, para member, serta akun TikTok publik lainnya. Aplikasi ini mengekstrak metrik video historis, menghitung *moving average* dan *engagement rate*, serta memvisualisasikan pertumbuhan *followers* harian.

## ✨ Fitur Utama

- **Multi-Account & Custom Lookup:** Daftar akun grup dan member yang sudah terkonfigurasi, ditambah fitur pencarian cepat untuk *username* TikTok publik mana pun.
- **Hybrid Data Extraction:** Menggabungkan `yt-dlp` untuk menarik metadata & statistik video, serta **Playwright (Headless Chromium)** dengan pemblokiran aset gambar/media untuk mengambil jumlah *followers* secara cepat.
- **Analisis Tren & Metrik:** Menghitung otomatis *Moving Average* (rata-rata bergerak 5 video), *Engagement Rate* `(Likes + Komentar + Share) / Views`, serta perbandingan tren *views* antar periode.
- **Keamanan Terintegrasi:** Dilengkapi sanitasi input *username* berbasis Regex, proteksi *Path Traversal*, penyimpanan file atomik, validasi *Origin* anti-CSRF, dan header *Content Security Policy* (CSP).

## 🛠️ Tech Stack

- **Backend:** Python 3.10+, Flask, Gunicorn
- **Scraping Engine:** `yt-dlp`, Playwright (Headless Chromium)
- **Frontend:** HTML5, CSS3 (Glassmorphism UI), Vanilla JavaScript (ES6+)
- **Visualisasi Data:** Chart.js

## 📁 Struktur Direktori

```text
takaneko-analytics/
├── static/
│   ├── css/
│   │   └── style.css          # Styling responsif & tema glassmorphism
│   └── js/
│       └── app.js             # Manajemen state, pagination, & render Chart.js
├── templates/
│   └── index.html             # Template utama dashboard
├── data_history/
│   └── .gitkeep               # Direktori penyimpanan cache JSON lokal
├── app.py                     # Server Flask, API endpoints, scraper & middleware
├── config.json                # Konfigurasi daftar akun default
├── Dockerfile                 # Konfigurasi container untuk cloud deployment
├── requirements.txt           # Daftar dependensi Python
└── README.md                  # Dokumentasi proyek
