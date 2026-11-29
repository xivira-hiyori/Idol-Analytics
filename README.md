# 🌸 Takaneko Analytics

<img width="959" height="475" alt="image" src="https://github.com/user-attachments/assets/421b07fc-cb58-4210-bf32-34e63d0b019e" />


[![Live Demo](https://img.shields.io/badge/Live_Demo-Render-ff6b9e?style=for-the-badge&logo=render&logoColor=white)](https://idol-analytics.onrender.com/)
[![Python](https://img.shields.io/badge/Python-3.10+-3776AB?style=for-the-badge&logo=python&logoColor=white)](https://www.python.org/)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-JSONB-4169E1?style=for-the-badge&logo=postgresql&logoColor=white)](https://www.postgresql.org/)

Dashboard analitik performa dan tren TikTok berbasis web yang dirancang khusus untuk memantau akun resmi **Takane no Nadeshiko**, 8 member aktif, serta akun TikTok publik lainnya secara *real-time* maupun historis.

🔗 **Live Website:** [https://idol-analytics.onrender.com/](https://idol-analytics.onrender.com/)

> **Catatan:** Karena di-host menggunakan layanan *free tier* Render, server akan masuk mode *sleep* jika tidak diakses selama 15 menit. Saat pertama kali dibuka kembali, harap tunggu sekitar 30–50 detik hingga server aktif.

---

## ✨ Fitur Utama

- **Multi-Account & Custom Lookup:** Daftar akun grup resmi dan 8 member aktif Takane no Nadeshiko yang sudah terkonfigurasi, ditambah fitur pencarian cepat untuk *username* TikTok publik mana pun.
- **All Members Ranking (Leaderboard):** Tabel peringkat interaktif untuk membandingkan performa seluruh 8 member aktif secara berdampingan berdasarkan rata-rata *views*, jumlah *followers*, maupun *Engagement Rate*, lengkap dengan tombol navigasi cepat ke profil masing-masing member.
- **Multi-Language UI (i18n):** Mendukung 3 bahasa sekaligus (**🇮🇩 Indonesia**, **🇺🇸 English**, dan **🇯🇵 日本語**) dengan perpindahan instan di browser tanpa perlu me-reload halaman.
- **Hybrid Data Extraction:** Menggabungkan `yt-dlp` untuk menarik metadata & statistik video, *lightweight HTTP lookup* untuk hemat RAM, serta **Playwright (Headless Chromium)** sebagai *fallback* pengambilan jumlah *followers*.
- **Analisis Tren & Insights Otomatis:**
  - **Moving Average & ER:** Menghitung otomatis rata-rata bergerak 5 video, *Engagement Rate* `(Likes + Komentar + Share) / Views`, serta tren perbandingan antar periode.
  - **Hari Upload Terbaik (*Best Upload Day*):** Menganalisis hari publikasi (`Senin`–`Minggu`) dengan rata-rata *views* tertinggi.
  - **Delta Pertumbuhan Follower:** Menghitung selisih kenaikan/penurunan jumlah *followers* antar-snapshot harian secara otomatis.
  - **Deteksi Video Viral Outlier:** Mengidentifikasi video yang performanya menembus di atas 1,8x rata-rata *views* akun.
- **Penyimpanan Permanen (Hybrid PostgreSQL + Local JSON):** Menggunakan **PostgreSQL (`JSONB`)** di cloud agar riwayat harian tidak hilang saat server *sleep* atau *re-deploy*, serta otomatis memakai file JSON lokal saat dijalankan di komputer pribadi.
- **Keamanan & Akurasi Waktu:** Dilengkapi sanitasi input *username* berbasis Regex, proteksi *Path Traversal*, validasi *Origin* anti-CSRF, header *Content Security Policy* (CSP), header `Cache-Control: no-store` pada API, serta sinkronisasi zona waktu **WIB (`Asia/Jakarta`)**.

---

## 🛠️ Tech Stack

- **Backend:** Python 3.10+, Flask, Gunicorn
- **Database:** PostgreSQL (`psycopg2-binary`, `JSONB`) / Local JSON Storage
- **Scraping Engine:** `yt-dlp`, Playwright (Headless Chromium)
- **Frontend:** HTML5, CSS3 (Glassmorphism UI), Vanilla JavaScript (ES6+ & Client-side i18n)
- **Visualisasi Data:** Chart.js

---

## 📁 Struktur Direktori

```text
Idol-Analytics/
├── static/
│   ├── css/
│   │   └── style.css          # Styling responsif, grid layout & tema glassmorphism
│   └── js/
│       └── app.js             # Manajemen state, leaderboard, multi-bahasa (ID/EN/JP), pagination & Chart.js
├── templates/
│   └── index.html             # Template utama dashboard & tabel peringkat member
├── data_history/
│   └── .gitkeep               # Direktori penyimpanan cache JSON lokal (fallback)
├── app.py                     # Server Flask, API endpoints (/api/leaderboard), scraper, DB handler & middleware
├── config.json                # Konfigurasi daftar akun grup & 8 member aktif
```

## 🚀 Cara Menjalankan di Lokal

### Prasyarat
- Python 3.10 atau versi lebih baru
- Git

### Langkah Instalasi

1. **Clone repositori ini**
   ```bash
   git clone [https://github.com/xivira-hiyori/Idol-Analytics.git](https://github.com/xivira-hiyori/Idol-Analytics.git)
   cd Idol-Analytics
   ```

2. **Buat dan aktifkan Virtual Environment**
   ```bash
   # Windows
   python -m venv venv
   venv\Scripts\activate

   # macOS / Linux
   python3 -m venv venv
   source venv/bin/activate
   ```

3. **Install dependensi Python & browser Chromium**
   ```bash
   pip install -r requirements.txt
   playwright install chromium
   ```

4. **Jalankan server aplikasi**
   ```bash
   python app.py
   ```
   Buka browser dan akses `http://127.0.0.1:5000`. *(Saat dijalankan di lokal tanpa `DATABASE_URL`, data otomatis disimpan ke folder `data_history/`).*

---

## ☁️ Catatan Deployment (Docker / Render)

- **Sinkronisasi Versi Playwright:** Versi `playwright` di `requirements.txt` dikunci ke `1.48.0` agar cocok dengan binary Chromium bawaan base image `mcr.microsoft.com/playwright/python:v1.48.0-noble`.
- **Optimasi Container & Logging:** Menggunakan flag `--no-sandbox` dan `--disable-dev-shm-usage` pada Chromium untuk stabilitas RAM di Docker, serta `PYTHONUNBUFFERED=1` agar log tampil *real-time*.

### Setup Environment Variable (Render)
Tambahkan variabel berikut pada menu **Environment** di dashboard Render agar penyimpanan data permanen dan proteksi keamanan aktif:

| Key | Keterangan |
| :--- | :--- |
| `DATABASE_URL` | *Connection string* PostgreSQL (Neon / Supabase), contoh: `postgresql://user:pass@host/db?sslmode=require` |
| `ALLOWED_ORIGIN` | Domain aplikasi Anda untuk validasi anti-CSRF, contoh: `https://idol-analytics.onrender.com` |

---

## ⚠️ Disclaimer

Proyek ini dibuat untuk tujuan edukasi dan analisis pribadi. Harap gunakan secara bijak dan patuhi Ketentuan Layanan (*Terms of Service*) TikTok.
