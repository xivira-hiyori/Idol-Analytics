# Menggunakan image resmi Playwright Python yang sudah berisi Chromium
FROM mcr.microsoft.com/playwright/python:v1.48.0-noble

ENV PYTHONUNBUFFERED=1
# Set folder kerja di dalam container
WORKDIR /app

# Salin requirements dan install library Python
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# Salin seluruh kode proyek ke container
COPY . .

# Pastikan folder data_history tersedia
RUN mkdir -p data_history

# Jalankan aplikasi menggunakan Gunicorn (timeout 120s karena proses scraping butuh 5-15 detik)
CMD ["sh", "-c", "gunicorn app:app --bind 0.0.0.0:${PORT:-5000} --timeout 120 --workers 1"]
