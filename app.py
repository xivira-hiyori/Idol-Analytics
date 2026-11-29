import os
import re
import json
import urllib.request
from datetime import datetime
from zoneinfo import ZoneInfo
from urllib.parse import urlparse
from flask import Flask, render_template, jsonify, request, abort
import yt_dlp
from playwright.sync_api import sync_playwright

try:
    import psycopg2
    from psycopg2.extras import Json
except ImportError:
    psycopg2 = None

app = Flask(__name__)

# Konfigurasi Keamanan Dasar
app.config["JSON_AS_ASCII"] = False
app.config["MAX_CONTENT_LENGTH"] = 1 * 1024 * 1024  # Batas payload max 1MB

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
DATA_DIR = os.path.realpath(os.path.join(BASE_DIR, "data_history"))
CONFIG_PATH = os.path.join(BASE_DIR, "config.json")
DATABASE_URL = os.environ.get("DATABASE_URL", "").strip()
WIB = ZoneInfo("Asia/Jakarta")

os.makedirs(DATA_DIR, exist_ok=True)

DEFAULT_CONFIG = {
    "app_name": "Takaneko Analytics 🌸",
    "subtitle": "Takane no Nadeshiko Performance & Trend Tracker",
    "default_video_limit": 30,
    "accounts": [
        {"id": "official", "name": "Takaneko Official", "username": "takanenofficial", "badge": "Official Group", "icon": "🌸", "color": "#ff6b9e"},
        {"id": "himeri", "name": "Himeri Momiyama", "username": "momichan_hime", "badge": "Captain", "icon": "💙", "color": "#2b58de"},
        {"id": "momona", "name": "Momona Matsumoto", "username": "momona.1012", "badge": "Member", "icon": "🎀", "color": "#ffb7c5"},
        {"id": "nao", "name": "Nao Kizuki", "username": "nao_kizuki", "badge": "Member", "icon": "💛", "color": "#ffd32a"},
        {"id": "su", "name": "Su Suzumi", "username": "suu._.suu", "badge": "Member", "icon": "🩵", "color": "#74b9ff"},
        {"id": "momoko", "name": "Momoko Hashimoto", "username": "momoko_hashimoto", "badge": "Member", "icon": "🩷", "color": "#ff6b81"},
        {"id": "saara", "name": "Saara Hazuki", "username": "saara_hazuki", "badge": "Member", "icon": "🤍", "color": "#dfe6e9"},
        {"id": "erisa", "name": "Erisa Higashiyama", "username": "erisahigasiyama", "badge": "Member", "icon": "🧡", "color": "#ff9f43"},
        {"id": "hina", "name": "Hina Hinahata", "username": "hinatama_18", "badge": "Member", "icon": "💜", "color": "#a55eea"}
    ]
}

USERNAME_PATTERN = re.compile(r"^[a-zA-Z0-9._]{1,30}$")


# ================= DATABASE HELPER (POSTGRESQL / NEON / SUPABASE) =================

def get_db_connection():
    if not DATABASE_URL or not psycopg2:
        return None
    return psycopg2.connect(DATABASE_URL, connect_timeout=10)


def init_db():
    """Membuat tabel penyimpanan JSONB otomatis jika belum ada."""
    conn = get_db_connection()
    if not conn:
        return
    try:
        with conn:
            with conn.cursor() as cur:
                cur.execute("""
                    CREATE TABLE IF NOT EXISTS account_analytics (
                        username VARCHAR(50) PRIMARY KEY,
                        payload JSONB NOT NULL,
                        updated_at TIMESTAMPTZ DEFAULT NOW()
                    );
                """)
        print("[OK] Database PostgreSQL terhubung & tabel siap.", flush=True)
    except Exception as e:
        print(f"[Error] Gagal inisialisasi DB: {e}", flush=True)
    finally:
        conn.close()


init_db()


# ================= VALIDASI & STORAGE =================

def sanitize_username(raw_username: str) -> str:
    if not isinstance(raw_username, str):
        return ""
    cleaned = raw_username.strip().lstrip("@")
    if not USERNAME_PATTERN.match(cleaned):
        return ""
    return cleaned


def load_config():
    if not os.path.exists(CONFIG_PATH) or os.path.getsize(CONFIG_PATH) == 0:
        with open(CONFIG_PATH, "w", encoding="utf-8") as f:
            json.dump(DEFAULT_CONFIG, f, ensure_ascii=False, indent=2)
        return DEFAULT_CONFIG
    with open(CONFIG_PATH, "r", encoding="utf-8") as f:
        return json.load(f)


def get_safe_history_path(username: str) -> str:
    safe_user = sanitize_username(username)
    if not safe_user:
        raise ValueError("Username tidak valid")
    target_path = os.path.realpath(os.path.join(DATA_DIR, f"{safe_user}_data.json"))
    if not target_path.startswith(DATA_DIR + os.sep):
        raise PermissionError("Akses path ditolak")
    return target_path


def load_saved_data(username: str):
    safe_user = sanitize_username(username)
    default_struct = {
        "username": safe_user,
        "daily_snapshots": [],
        "videos": [],
        "insights": {},
        "last_updated": None
    }

    # 1. Baca dari PostgreSQL jika DATABASE_URL aktif
    conn = get_db_connection()
    if conn:
        try:
            with conn.cursor() as cur:
                cur.execute("SELECT payload FROM account_analytics WHERE username = %s;", (safe_user,))
                row = cur.fetchone()
                if row and row[0]:
                    return row[0]
            return default_struct
        except Exception as e:
            print(f"[Error] Gagal baca DB untuk @{safe_user}: {e}", flush=True)
        finally:
            conn.close()

    # 2. Fallback ke file JSON lokal (saat testing di laptop)
    path = get_safe_history_path(safe_user)
    if os.path.exists(path) and os.path.getsize(path) > 0:
        try:
            with open(path, "r", encoding="utf-8") as f:
                return json.load(f)
        except json.JSONDecodeError:
            pass
    return default_struct


def save_data(username: str, payload: dict):
    safe_user = sanitize_username(username)

    # 1. Simpan permanen ke PostgreSQL jika DATABASE_URL aktif
    conn = get_db_connection()
    if conn:
        try:
            with conn:
                with conn.cursor() as cur:
                    cur.execute("""
                        INSERT INTO account_analytics (username, payload, updated_at)
                        VALUES (%s, %s, NOW())
                        ON CONFLICT (username)
                        DO UPDATE SET payload = EXCLUDED.payload, updated_at = NOW();
                    """, (safe_user, Json(payload)))
            print(f"[OK] Data @{safe_user} tersimpan permanen ke PostgreSQL.", flush=True)
            return
        except Exception as e:
            print(f"[Error] Gagal simpan ke DB untuk @{safe_user}: {e}", flush=True)
        finally:
            conn.close()

    # 2. Fallback simpan ke file lokal
    path = get_safe_history_path(safe_user)
    tmp_path = path + ".tmp"
    with open(tmp_path, "w", encoding="utf-8") as f:
        json.dump(payload, f, ensure_ascii=False, indent=2)
    os.replace(tmp_path, path)


# ================= SCRAPER & ANALYTICS =================

def fetch_followers_headless(username: str) -> int:
    """Mengambil followerCount secara ringan dulu, lalu fallback ke Playwright."""
    url = f"https://www.tiktok.com/@{username}"

    try:
        req = urllib.request.Request(
            url,
            headers={
                "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
                "Accept-Language": "en-US,en;q=0.9",
            }
        )
        with urllib.request.urlopen(req, timeout=15) as resp:
            html = resp.read().decode("utf-8", errors="ignore")
            match = re.search(r'"followerCount"\s*:\s*(\d+)', html)
            if match:
                count = int(match.group(1))
                print(f"[OK] Lightweight follower lookup @{username}: {count}", flush=True)
                return count
    except Exception as e:
        print(f"[Info] Lightweight lookup gagal @{username}: {e}", flush=True)

    try:
        with sync_playwright() as p:
            browser = p.chromium.launch(
                headless=True,
                args=["--no-sandbox", "--disable-dev-shm-usage"]
            )
            context = browser.new_context(
                user_agent="Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
                locale="en-US"
            )
            page = context.new_page()
            page.route("**/*", lambda route: route.abort() if route.request.resource_type in ["image", "media", "font"] else route.continue_())
            page.goto(url, wait_until="domcontentloaded", timeout=20000)
            page.wait_for_timeout(1500)

            raw_json = page.evaluate("""() => {
                const el = document.getElementById('__UNIVERSAL_DATA_FOR_REHYDRATION__');
                return el ? el.textContent : null;
            }""")
            browser.close()

            if raw_json:
                match = re.search(r'"followerCount"\s*:\s*(\d+)', raw_json)
                if match:
                    count = int(match.group(1))
                    print(f"[OK] Playwright follower lookup @{username}: {count}", flush=True)
                    return count
    except Exception as e:
        print(f"[Error] Headless follower lookup gagal @{username}: {e}", flush=True)

    return 0


def compute_insights(videos: list, snapshots: list) -> dict:
    """Fitur Analisis Tambahan: Pertumbuhan Follower & Hari Upload Terbaik."""
    if not videos:
        return {}

    days_id = ["Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu", "Minggu"]
    day_stats = {}

    for v in videos:
        try:
            dt = datetime.strptime(v["date"], "%Y-%m-%d")
            day_name = days_id[dt.weekday()]
            day_stats.setdefault(day_name, []).append(v["views"])
        except ValueError:
            continue

    best_day = "-"
    best_day_avg = 0
    for day_name, v_list in day_stats.items():
        avg = sum(v_list) / len(v_list)
        if avg > best_day_avg:
            best_day_avg = round(avg)
            best_day = day_name

    avg_views = sum(v["views"] for v in videos) / len(videos)
    viral_videos = [v for v in videos if v["views"] >= avg_views * 1.8]
    top_video = max(videos, key=lambda x: x["views"])

    follower_delta = 0
    if len(snapshots) >= 2:
        prev_f = snapshots[-2].get("followers", 0)
        curr_f = snapshots[-1].get("followers", 0)
        if prev_f > 0 and curr_f > 0:
            follower_delta = curr_f - prev_f

    return {
        "best_upload_day": best_day,
        "best_day_avg_views": best_day_avg,
        "viral_count": len(viral_videos),
        "top_video_title": top_video["title"],
        "top_video_views": top_video["views"],
        "follower_delta": follower_delta
    }


def scrape_tiktok_profile(username: str, max_videos: int = 30):
    url = f"https://www.tiktok.com/@{username}"
    ydl_opts = {
        "quiet": True,
        "no_warnings": True,
        "extract_flat": "in_playlist",
        "playlistend": max_videos,
        "ignoreerrors": True,
        "socket_timeout": 20,
        "http_headers": {
            "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
            "Referer": "https://www.tiktok.com/",
            "Accept-Language": "en-US,en;q=0.9"
        }
    }

    videos = []
    followers = 0

    with yt_dlp.YoutubeDL(ydl_opts) as ydl:
        info = ydl.extract_info(url, download=False)
        if not info:
            return None

        followers = int(info.get("channel_follower_count") or info.get("follower_count") or 0)
        entries = info.get("entries", [])

        for entry in entries:
            if not entry:
                continue

            if followers == 0:
                followers = int(entry.get("channel_follower_count") or entry.get("follower_count") or 0)

            upload_raw = entry.get("upload_date")
            if upload_raw:
                dt = datetime.strptime(upload_raw, "%Y%m%d")
            else:
                ts = entry.get("timestamp")
                dt = datetime.fromtimestamp(ts, tz=WIB) if ts else datetime.now(WIB)

            views = int(entry.get("view_count") or 0)
            likes = int(entry.get("like_count") or 0)
            comments = int(entry.get("comment_count") or 0)
            shares = int(entry.get("repost_count") or 0)
            er = round(((likes + comments + shares) / views) * 100, 2) if views > 0 else 0.0

            raw_title = str(entry.get("title") or entry.get("description") or "Tanpa Caption")
            clean_title = raw_title.replace("\n", " ").strip()
            if len(clean_title) > 75:
                clean_title = clean_title[:72] + "..."

            vid_id = re.sub(r"[^0-9]", "", str(entry.get("id") or ""))
            safe_url = f"https://www.tiktok.com/@{username}/video/{vid_id}" if vid_id else f"https://www.tiktok.com/@{username}"

            videos.append({
                "id": vid_id,
                "date": dt.strftime("%Y-%m-%d"),
                "timestamp": dt.timestamp(),
                "title": clean_title,
                "views": views,
                "likes": likes,
                "comments": comments,
                "shares": shares,
                "er": er,
                "url": safe_url
            })

    if followers == 0:
        followers = fetch_followers_headless(username)

    videos.sort(key=lambda x: x["timestamp"])

    for i in range(len(videos)):
        window = videos[max(0, i - 4): i + 1]
        avg_v = sum(v["views"] for v in window) / len(window)
        videos[i]["moving_avg"] = round(avg_v)

    return {"followers": followers, "videos": videos}


# ================= MIDDLEWARE KEAMANAN =================

@app.after_request
def apply_security_headers(response):
    response.headers["X-Content-Type-Options"] = "nosniff"
    response.headers["X-Frame-Options"] = "DENY"
    response.headers["Referrer-Policy"] = "strict-origin-when-cross-origin"
    if request.path.startswith("/api/"):
        response.headers["Cache-Control"] = "no-store, no-cache, must-revalidate, max-age=0"
    response.headers["Content-Security-Policy"] = (
        "default-src 'self'; "
        "script-src 'self' https://cdn.jsdelivr.net; "
        "style-src 'self' https://fonts.googleapis.com; "
        "font-src 'self' https://fonts.gstatic.com; "
        "img-src 'self' data:; "
        "connect-src 'self';"
    )
    return response


@app.before_request
def verify_local_origin():
    if request.method in ("POST", "PUT", "DELETE"):
        origin = request.headers.get("Origin", "")
        if origin:
            parsed_origin = urlparse(origin)
            origin_host = parsed_origin.netloc
            allowed_hosts = {"127.0.0.1:5000", "localhost:5000", request.host}
            custom_origin = os.environ.get("ALLOWED_ORIGIN", "").strip()
            if custom_origin:
                allowed_hosts.add(urlparse(custom_origin).netloc or custom_origin)
            if origin_host not in allowed_hosts:
                abort(403, description="Origin tidak diizinkan.")


# ================= ROUTES =================

@app.route("/")
def index():
    config = load_config()
    return render_template("index.html", config=config)


@app.route("/api/config", methods=["GET"])
def api_config():
    return jsonify(load_config())


@app.route("/api/data/<username>", methods=["GET"])
def api_get_data(username):
    safe_user = sanitize_username(username)
    if not safe_user:
        return jsonify({"status": "error", "message": "Format username tidak valid."}), 400
    saved = load_saved_data(safe_user)
    return jsonify({"status": "ok", "data": saved})


@app.route("/api/leaderboard", methods=["GET"])
def api_leaderboard():
    """Mengambil ringkasan metrik semua member aktif untuk perbandingan."""
    config = load_config()
    ranking = []

    for acc in config.get("accounts", []):
        if acc.get("id") == "official":
            continue  # Fokus perbandingan individu 8 member

        uname = sanitize_username(acc.get("username", ""))
        if not uname:
            continue

        saved = load_saved_data(uname)
        videos = saved.get("videos", [])
        snapshots = saved.get("daily_snapshots", [])
        insights = saved.get("insights", {})

        latest_snap = snapshots[-1] if snapshots else {}
        followers = latest_snap.get("followers", 0)
        avg_views = round(sum(v["views"] for v in videos) / len(videos)) if videos else 0
        avg_er = round(sum(v["er"] for v in videos) / len(videos), 2) if videos else 0.0

        ranking.append({
            "id": acc.get("id"),
            "name": acc.get("name"),
            "username": uname,
            "icon": acc.get("icon", "🎀"),
            "color": acc.get("color", "#ff6b9e"),
            "followers": followers,
            "follower_delta": insights.get("follower_delta", 0),
            "avg_views": avg_views,
            "avg_er": avg_er,
            "video_count": len(videos),
            "last_updated": saved.get("last_updated")
        })

    # Urutkan default berdasarkan Avg Views tertinggi
    ranking.sort(key=lambda x: x["avg_views"], reverse=True)
    return jsonify({"status": "ok", "leaderboard": ranking})


@app.route("/api/scrape", methods=["POST"])
def api_scrape():
    if not request.is_json:
        return jsonify({"status": "error", "message": "Header Content-Type harus application/json."}), 415

    body = request.get_json(silent=True) or {}
    safe_user = sanitize_username(body.get("username", ""))
    if not safe_user:
        return jsonify({"status": "error", "message": "Username hanya boleh berisi huruf, angka, titik, atau underscore."}), 400

    try:
        limit = int(body.get("limit", 30))
        limit = max(5, min(limit, 60))
    except (TypeError, ValueError):
        limit = 30

    result = scrape_tiktok_profile(safe_user, max_videos=limit)
    if not result or not result["videos"]:
        return jsonify({
            "status": "error",
            "message": f"Gagal menarik data @{safe_user}. Pastikan akun publik atau coba beberapa saat lagi."
        }), 404

    saved = load_saved_data(safe_user)
    now_wib = datetime.now(WIB)
    today_str = now_wib.strftime("%Y-%m-%d")
    now_iso = now_wib.strftime("%d %b %Y, %H:%M WIB")

    # Proteksi agar angka follower tidak tertimpa 0 jika scrape sesaat gagal
    final_followers = result["followers"]
    if final_followers == 0 and saved.get("daily_snapshots"):
        last_valid = [s["followers"] for s in saved["daily_snapshots"] if s.get("followers", 0) > 0]
        if last_valid:
            final_followers = last_valid[-1]

    total_recent_views = sum(v["views"] for v in result["videos"])
    avg_er = round(sum(v["er"] for v in result["videos"]) / len(result["videos"]), 2)

    snapshots = [s for s in saved.get("daily_snapshots", []) if s["date"] != today_str]
    snapshots.append({
        "date": today_str,
        "followers": final_followers,
        "recent_views_sum": total_recent_views,
        "avg_er": avg_er
    })
    snapshots.sort(key=lambda x: x["date"])

    insights = compute_insights(result["videos"], snapshots)

    updated_payload = {
        "username": safe_user,
        "last_updated": now_iso,
        "daily_snapshots": snapshots,
        "videos": result["videos"],
        "insights": insights
    }
    save_data(safe_user, updated_payload)

    return jsonify({"status": "ok", "data": updated_payload})


if __name__ == "__main__":
    port = int(os.environ.get("PORT", 5000))
    print(f"🌸 Takaneko Analytics berjalan aman di port: {port}", flush=True)
    app.run(host="0.0.0.0", port=port, debug=False)
