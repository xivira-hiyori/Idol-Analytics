# 🌸 Takaneko Analytics
<img width="959" height="472" alt="Screenshot 2026-11-28 061808" src="https://github.com/user-attachments/assets/74d032b8-777e-4ae1-809c-470e42860bc6" />

[![Live Demo](https://img.shields.io/badge/Live_Demo-Render-ff6b9e?style=for-the-badge&logo=render&logoColor=white)](https://idol-analytics.onrender.com/)

Aplikasi web dashboard untuk melacak performa video, *engagement rate*, dan pertumbuhan *followers* TikTok **Takane no Nadeshiko** (Grup & Member) secara *real-time* maupun historis.

🔗 **Live Website:** [https://idol-analytics.onrender.com/](https://idol-analytics.onrender.com/)

> **Catatan:** Karena di-host menggunakan layanan *free tier* Render, server akan masuk mode *sleep* jika tidak diakses selama 15 menit. Saat pertama kali dibuka kembali, harap tunggu sekitar 30–50 detik hingga server aktif.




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
```

## 🚀 Cara Menjalankan di Lokal
Prasyarat
Python 3.10 atau versi lebih baru

Git

Langkah Instalasi
Clone repositori ini

Bash
git clone [https://github.com/xivira-hiyori/takaneko-analytics.git](https://github.com/xivira-hiyori/takaneko-analytics.git)
cd takaneko-analytics
Buat dan aktifkan Virtual Environment

Bash
# Windows
python -m venv venv
venv\Scripts\activate

# macOS / Linux
python3 -m venv venv
source venv/bin/activate
Install dependensi Python & browser Chromium

Bash
pip install -r requirements.txt
playwright install chromium
Jalankan server aplikasi

Bash
python app.py
Buka browser dan akses http://127.0.0.1:5000.

⚠️ Disclaimer
Proyek ini dibuat untuk tujuan edukasi dan analisis pribadi. 
Harap gunakan secara bijak dan patuhi Ketentuan Layanan (Terms of Service) TikTok.

## Catatan Deployment (Docker / Render)

- **Sinkronisasi Versi Playwright:** Versi `playwright` di `requirements.txt` dikunci ke `1.48.0` agar sesuai dengan binary Chromium bawaan base image `mcr.microsoft.com/playwright/python:v1.48.0-noble`.
- **Fallback Follower Scraper:** Pengambilan jumlah *followers* menggunakan *lightweight HTTP request* terlebih dahulu untuk menghemat RAM container, dengan *fallback* ke Headless Chromium (`--no-sandbox`, `--disable-dev-shm-usage`).
- **Penyimpanan Data:** Pada layanan *free tier* seperti Render, direktori `data_history/` bersifat sementara (*ephemeral*) dan akan kembali ke kondisi awal saat *container restart*.

## Pembaruan Arsitektur & Fitur Terbaru

### 1. Penyimpanan Permanen (Hybrid PostgreSQL + Local JSON)
- **Cloud / Production (Render):** Menggunakan database **PostgreSQL** (Neon / Supabase) dengan tipe kolom `JSONB` melalui environment variable `DATABASE_URL`. Riwayat harian *followers* dan performa video tidak akan hilang meskipun *container* mengalami *sleep* atau *re-deploy*.
- **Local Development:** Jika `DATABASE_URL` tidak diatur, aplikasi otomatis menyimpan data ke direktori lokal `data_history/`.

### 2. Analisis Performa Otomatis (`insights`)
- **Hari Upload Terbaik (*Best Upload Day*):** Menghitung rata-rata *views* berdasarkan hari publikasi (`Senin`–`Minggu`).
- **Delta Pertumbuhan Follower:** Menghitung selisih kenaikan/penurunan jumlah *followers* antar-snapshot harian secara otomatis.
- **Deteksi Video Viral Outlier:** Mengidentifikasi video dengan performa di atas 1,8x rata-rata *views* akun.

### 3. Konfigurasi Zona Waktu & Cache
- Seluruh pencatatan tanggal snapshot dan *timestamp* pembaruan menggunakan zona waktu **WIB (`Asia/Jakarta`)**.
- Endpoint `/api/*` dilengkapi header `Cache-Control: no-store` untuk mencegah browser menyajikan data lama (*stale cache*).

### Setup Environment Variable (Render)
Tambahkan variabel berikut pada menu **Environment** di dashboard Render:
| Key | Keterangan |
| :--- | :--- |
| `DATABASE_URL` | *Connection string* PostgreSQL (contoh: `postgresql://user:pass@host/db?sslmode=require`) |
| `ALLOWED_ORIGIN` | *(Opsional)* Domain custom jika menggunakan domain sendiri |
