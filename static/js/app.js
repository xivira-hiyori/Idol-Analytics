let appConfig = null;
let currentAccount = null;
let currentVideos = [];
let currentDashboardData = null;
let currentPage = 1;
let pageSize = 5;
let charts = { views: null, er: null, followers: null };
let currentLang = localStorage.getItem("takaneko_lang") || "id";
let leaderboardData = [];

const TRANSLATIONS = {
    id: {
        sidebar_members: "Daftar Member & Grup",
        sidebar_custom: "Cek Username Lain",
        sidebar_limit: "Tarik Video Historis:",
        btn_refresh: "✨ Tarik & Perbarui Data",
        status_unsynced: "Belum ada data tersimpan",
        status_updated: "Terakhir diperbarui:",
        kpi_followers: "Followers Tercatat",
        kpi_followers_wait: "Menunggu sinkronisasi",
        kpi_days_recorded: "{n} hari terekam",
        kpi_avg_views: "Rata-rata Views / Video",
        kpi_views_max: "Views Tertinggi",
        kpi_views_max_sub: "Pada rentang video ditarik",
        kpi_er: "Engagement Rate",
        kpi_er_sub: "(Likes+Komen+Share) / Views",
        insight_best_day: "Hari Upload Terbaik",
        insight_best_day_sub: "Rata-rata {n} views",
        insight_growth: "Pertumbuhan Follower",
        insight_growth_sub: "Dibanding hari sebelumnya",
        insight_viral: "Video Viral Outlier",
        insight_viral_count: "{n} Video",
        chart_views_title: "📈 Pergerakan Views Video (Beberapa Minggu Terakhir)",
        chart_views_sub: "Batang pink menunjukkan views tiap video; garis ungu menunjukkan tren rata-rata (Moving Average).",
        chart_er_title: "💌 Tren Engagement Rate (%)",
        chart_er_sub: "Interaksi penggemar per tayangan",
        chart_fol_title: "📅 Riwayat Follower Harian",
        chart_fol_sub: "Tercatat setiap klik tombol perbarui",
        lb_title: "🏆 Peringkat Semua Member",
        lb_sub: "Perbandingan performa 8 member aktif berdasarkan data tersimpan",
        lb_sort_views: "Urutkan: Avg Views",
        lb_sort_followers: "Urutkan: Followers",
        lb_sort_er: "Urutkan: Engagement Rate",
        lb_th_rank: "#",
        lb_th_member: "Member",
        lb_th_followers: "Followers",
        lb_th_avg_views: "Avg Views",
        lb_th_avg_er: "Avg ER",
        lb_th_video: "Video",
        lb_empty: "Belum ada data member tersimpan 🌸",
        table_title: "🎀 Rincian Video Terakhir",
        table_sub: "Klik tombol buka untuk melihat video asli di TikTok",
        sort_newest: "Urutkan: Terbaru",
        sort_views: "Urutkan: Views Tertinggi",
        sort_er: "Urutkan: Engagement Tertinggi",
        th_date: "Tanggal",
        th_caption: "Caption Video",
        th_views: "Views",
        th_likes: "Likes",
        th_comments: "Komen",
        th_action: "Aksi",
        btn_open: "Buka ↗",
        btn_view: "Lihat",
        page_prev: "◀ Sebelumnya",
        page_next: "Selanjutnya ▶",
        page_info: "Menampilkan {start}–{end} dari {total} video",
        page_empty: "Menampilkan 0 dari 0 video",
        empty_table: 'Belum ada data video. Klik tombol <strong>"✨ Tarik & Perbarui Data"</strong> 🌸',
        loading_msg: "Menarik {limit} video dari @{user}...",
        loading_sub: "Proses ini memakan waktu 5–15 detik tergantung jumlah video.",
        toast_success: "✨ Data @{user} berhasil diperbarui!",
        toast_empty_user: "Masukkan username TikTok terlebih dahulu.",
        toast_conn_err: "Terjadi kesalahan koneksi ke server.",
        trend_initial: "Data periode awal",
        trend_vs_prev: "vs video sebelumnya",
        days: {
            "Senin": "Senin", "Selasa": "Selasa", "Rabu": "Rabu",
            "Kamis": "Kamis", "Jumat": "Jumat", "Sabtu": "Sabtu", "Minggu": "Minggu"
        }
    },
    en: {
        sidebar_members: "Members & Group",
        sidebar_custom: "Check Other Username",
        sidebar_limit: "Fetch Historical Videos:",
        btn_refresh: "✨ Fetch & Update Data",
        status_unsynced: "No saved data yet",
        status_updated: "Last updated:",
        kpi_followers: "Recorded Followers",
        kpi_followers_wait: "Waiting for sync",
        kpi_days_recorded: "{n} days recorded",
        kpi_avg_views: "Average Views / Video",
        kpi_views_max: "Highest Views",
        kpi_views_max_sub: "Within fetched video range",
        kpi_er: "Engagement Rate",
        kpi_er_sub: "(Likes+Comments+Shares) / Views",
        insight_best_day: "Best Upload Day",
        insight_best_day_sub: "Average {n} views",
        insight_growth: "Follower Growth",
        insight_growth_sub: "Compared to previous day",
        insight_viral: "Viral Outlier Videos",
        insight_viral_count: "{n} Videos",
        chart_views_title: "📈 Video Views Trend (Recent Weeks)",
        chart_views_sub: "Pink bars show views per video; purple line shows the 5-video Moving Average.",
        chart_er_title: "💌 Engagement Rate Trend (%)",
        chart_er_sub: "Fan interaction per view",
        chart_fol_title: "📅 Daily Follower History",
        chart_fol_sub: "Recorded on each update click",
        lb_title: "🏆 All Members Ranking",
        lb_sub: "Performance comparison across 8 active members based on saved data",
        lb_sort_views: "Sort: Avg Views",
        lb_sort_followers: "Sort: Followers",
        lb_sort_er: "Sort: Engagement Rate",
        lb_th_rank: "Rank",
        lb_th_member: "Member",
        lb_th_followers: "Followers",
        lb_th_avg_views: "Avg Views",
        lb_th_avg_er: "Avg ER",
        lb_th_video: "Videos",
        lb_empty: "No saved member data yet 🌸",
        table_title: "🎀 Recent Videos Breakdown",
        table_sub: "Click Open to watch the original video on TikTok",
        sort_newest: "Sort: Newest",
        sort_views: "Sort: Highest Views",
        sort_er: "Sort: Highest Engagement",
        th_date: "Date",
        th_caption: "Video Caption",
        th_views: "Views",
        th_likes: "Likes",
        th_comments: "Comments",
        th_action: "Action",
        btn_open: "Open ↗",
        btn_view: "View",
        page_prev: "◀ Previous",
        page_next: "Next ▶",
        page_info: "Showing {start}–{end} of {total} videos",
        page_empty: "Showing 0 of 0 videos",
        empty_table: 'No video data yet. Click <strong>"✨ Fetch & Update Data"</strong> 🌸',
        loading_msg: "Fetching {limit} videos from @{user}...",
        loading_sub: "This process takes 5–15 seconds depending on video count.",
        toast_success: "✨ @{user} data updated successfully!",
        toast_empty_user: "Please enter a TikTok username first.",
        toast_conn_err: "Connection error to the server.",
        trend_initial: "Initial period data",
        trend_vs_prev: "vs previous videos",
        days: {
            "Senin": "Monday", "Selasa": "Tuesday", "Rabu": "Wednesday",
            "Kamis": "Thursday", "Jumat": "Friday", "Sabtu": "Saturday", "Minggu": "Sunday"
        }
    },
    ja: {
        sidebar_members: "メンバー・グループ一覧",
        sidebar_custom: "他のユーザーを検索",
        sidebar_limit: "取得する動画数:",
        btn_refresh: "✨ データを取得・更新",
        status_unsynced: "保存データなし",
        status_updated: "最終更新:",
        kpi_followers: "フォロワー数",
        kpi_followers_wait: "同期待ち",
        kpi_days_recorded: "{n}日分の記録",
        kpi_avg_views: "平均再生数 / 動画",
        kpi_views_max: "最高再生数",
        kpi_views_max_sub: "取得した動画期間内",
        kpi_er: "エンゲージメント率",
        kpi_er_sub: "(いいね+コメント+シェア) / 再生数",
        insight_best_day: "ベスト投稿曜日",
        insight_best_day_sub: "平均 {n} 回再生",
        insight_growth: "フォロワー増減",
        insight_growth_sub: "前回記録との比較",
        insight_viral: "バズ動画 (平均1.8倍以上)",
        insight_viral_count: "{n} 本",
        chart_views_title: "📈 動画再生数の推移（直近数週間）",
        chart_views_sub: "ピンクの棒グラフは各動画の再生数、紫の線は移動平均（5本）を示します。",
        chart_er_title: "💌 エンゲージメント率の推移 (%)",
        chart_er_sub: "再生あたりのファン反応率",
        chart_fol_title: "📅 日別フォロワー履歴",
        chart_fol_sub: "更新ボタンを押すたびに記録",
        lb_title: "🏆 全メンバーランキング",
        lb_sub: "保存データに基づく現役メンバー8名のパフォーマンス比較",
        lb_sort_views: "並び替え: 平均再生数",
        lb_sort_followers: "並び替え: フォロワー数",
        lb_sort_er: "並び替え: エンゲージメント率",
        lb_th_rank: "順位",
        lb_th_member: "メンバー",
        lb_th_followers: "フォロワー",
        lb_th_avg_views: "平均再生数",
        lb_th_avg_er: "平均ER",
        lb_th_video: "動画数",
        lb_empty: "保存されたメンバーデータがありません 🌸",
        table_title: "🎀 最新動画の詳細一覧",
        table_sub: "「開く」をクリックするとTikTokで元の動画を視聴できます",
        sort_newest: "並び替え: 新着順",
        sort_views: "並び替え: 再生数順",
        sort_er: "並び替え: エンゲージメント順",
        th_date: "投稿日",
        th_caption: "動画キャプション",
        th_views: "再生数",
        th_likes: "いいね",
        th_comments: "コメント",
        th_action: "操作",
        btn_open: "開く ↗",
        btn_view: "詳細",
        page_prev: "◀ 前へ",
        page_next: "次へ ▶",
        page_info: "{total}本中 {start}–{end}本を表示",
        page_empty: "0本中 0本を表示",
        empty_table: '動画データがありません。左の<strong>「✨ データを取得・更新」</strong>をクリックしてください 🌸',
        loading_msg: "@{user} から {limit} 本の動画を取得中...",
        loading_sub: "動画数に応じて5〜15秒ほどかかります。",
        toast_success: "✨ @{user} のデータを更新しました！",
        toast_empty_user: "TikTokのユーザー名を入力してください。",
        toast_conn_err: "サーバーとの接続エラーが発生しました。",
        trend_initial: "初期データ",
        trend_vs_prev: "過去の動画比",
        days: {
            "Senin": "月曜日", "Selasa": "火曜日", "Rabu": "水曜日",
            "Kamis": "木曜日", "Jumat": "金曜日", "Sabtu": "土曜日", "Minggu": "日曜日"
        }
    }
};

function t(key, vars = {}) {
    const dict = TRANSLATIONS[currentLang] || TRANSLATIONS.id;
    let text = dict[key] || TRANSLATIONS.id[key] || key;
    Object.keys(vars).forEach(k => {
        text = text.replace(`{${k}}`, vars[k]);
    });
    return text;
}

document.addEventListener("DOMContentLoaded", async () => {
    const langSelect = document.getElementById("langSelect");
    if (langSelect) {
        langSelect.value = currentLang;
        langSelect.addEventListener("change", (e) => {
            currentLang = e.target.value;
            localStorage.setItem("takaneko_lang", currentLang);
            applyStaticTranslations();
            if (currentDashboardData) renderDashboard(currentDashboardData);
            renderLeaderboardTable(leaderboardData);
        });
    }
    applyStaticTranslations();
    await initApp();
    setupEventListeners();
});

function applyStaticTranslations() {
    const labels = document.querySelectorAll(".sidebar .section-label");
    if (labels[0]) labels[0].textContent = t("sidebar_members");
    if (labels[1]) labels[1].textContent = t("sidebar_custom");

    const limitLabel = document.querySelector('label[for="videoLimit"]');
    if (limitLabel) {
        const val = document.getElementById("limitVal")?.textContent || "30";
        limitLabel.innerHTML = `${t("sidebar_limit")} <strong id="limitVal">${val}</strong>`;
    }

    const refreshBtn = document.getElementById("refreshBtn");
    if (refreshBtn) refreshBtn.textContent = t("btn_refresh");

    const kpiLabels = document.querySelectorAll(".kpi-label");
    if (kpiLabels[0]) kpiLabels[0].textContent = t("kpi_followers");
    if (kpiLabels[1]) kpiLabels[1].textContent = t("kpi_avg_views");
    if (kpiLabels[2]) kpiLabels[2].textContent = t("kpi_views_max");
    if (kpiLabels[3]) kpiLabels[3].textContent = t("kpi_er");
    if (kpiLabels[4]) kpiLabels[4].textContent = t("insight_best_day");
    if (kpiLabels[5]) kpiLabels[5].textContent = t("insight_growth");
    if (kpiLabels[6]) kpiLabels[6].textContent = t("insight_viral");

    const kpiSubs = document.querySelectorAll(".kpi-grid .kpi-sub");
    if (kpiSubs[2]) kpiSubs[2].textContent = t("kpi_views_max_sub");
    if (kpiSubs[3]) kpiSubs[3].textContent = t("kpi_er_sub");

    const insightSubs = document.querySelectorAll(".insight-grid .kpi-sub");
    if (insightSubs[1]) insightSubs[1].textContent = t("insight_growth_sub");

    const chartHeaders = document.querySelectorAll(".charts-grid .card-header");
    if (chartHeaders[0]) {
        chartHeaders[0].querySelector("h3").textContent = t("chart_views_title");
        chartHeaders[0].querySelector("p").textContent = t("chart_views_sub");
    }
    if (chartHeaders[1]) {
        chartHeaders[1].querySelector("h3").textContent = t("chart_er_title");
        chartHeaders[1].querySelector("p").textContent = t("chart_er_sub");
    }
    if (chartHeaders[2]) {
        chartHeaders[2].querySelector("h3").textContent = t("chart_fol_title");
        chartHeaders[2].querySelector("p").textContent = t("chart_fol_sub");
    }

    // Terjemahan bagian All Members Ranking
    const lbTitle = document.getElementById("lbTitle");
    const lbSub = document.getElementById("lbSub");
    if (lbTitle) lbTitle.textContent = t("lb_title");
    if (lbSub) lbSub.textContent = t("lb_sub");

    const lbSortOpts = document.querySelectorAll("#lbSortSelect option");
    if (lbSortOpts[0]) lbSortOpts[0].textContent = t("lb_sort_views");
    if (lbSortOpts[1]) lbSortOpts[1].textContent = t("lb_sort_followers");
    if (lbSortOpts[2]) lbSortOpts[2].textContent = t("lb_sort_er");

    const lbThs = document.querySelectorAll("#leaderboardTable thead th");
    if (lbThs[0]) lbThs[0].textContent = t("lb_th_rank");
    if (lbThs[1]) lbThs[1].textContent = t("lb_th_member");
    if (lbThs[2]) lbThs[2].textContent = t("lb_th_followers");
    if (lbThs[3]) lbThs[3].textContent = t("lb_th_avg_views");
    if (lbThs[4]) lbThs[4].textContent = t("lb_th_avg_er");
    if (lbThs[5]) lbThs[5].textContent = t("lb_th_video");
    if (lbThs[6]) lbThs[6].textContent = t("th_action");

    // Terjemahan bagian Recent Videos Breakdown
    const videoSection = document.getElementById("videoTableBody")?.closest(".table-card");
    const tableHeader = videoSection?.querySelector(".table-header");
    if (tableHeader) {
        tableHeader.querySelector("h3").textContent = t("table_title");
        tableHeader.querySelector("p").textContent = t("table_sub");
    }

    const sortOpts = document.querySelectorAll("#sortSelect option");
    if (sortOpts[0]) sortOpts[0].textContent = t("sort_newest");
    if (sortOpts[1]) sortOpts[1].textContent = t("sort_views");
    if (sortOpts[2]) sortOpts[2].textContent = t("sort_er");

    const ths = videoSection ? videoSection.querySelectorAll("thead th") : [];
    if (ths[0]) ths[0].textContent = t("th_date");
    if (ths[1]) ths[1].textContent = t("th_caption");
    if (ths[2]) ths[2].textContent = t("th_views");
    if (ths[3]) ths[3].textContent = t("th_likes");
    if (ths[4]) ths[4].textContent = t("th_comments");
    if (ths[6]) ths[6].textContent = t("th_action");

    const prevBtn = document.getElementById("prevPageBtn");
    const nextBtn = document.getElementById("nextPageBtn");
    if (prevBtn) prevBtn.textContent = t("page_prev");
    if (nextBtn) nextBtn.textContent = t("page_next");

    const loadingSub = document.querySelector("#loadingOverlay p");
    if (loadingSub) loadingSub.textContent = t("loading_sub");
}

function escapeHTML(str) {
    const div = document.createElement("div");
    div.textContent = String(str ?? "");
    return div.innerHTML;
}

async function initApp() {
    const res = await fetch(`/api/config?t=${Date.now()}`);
    appConfig = await res.json();
    renderAccountList(appConfig.accounts);
    await loadLeaderboard();

    if (appConfig.accounts.length > 0) {
        selectAccount(appConfig.accounts[0]);
    }
}

function renderAccountList(accounts) {
    const listEl = document.getElementById("accountList");
    listEl.innerHTML = "";

    accounts.forEach(acc => {
        const li = document.createElement("li");
        li.className = "account-item";
        li.dataset.username = acc.username;

        const memberIcon = acc.icon || "🎀";

        li.innerHTML = `
            <div class="account-item-meta">
                <span class="account-item-name">${escapeHTML(acc.name)}</span>
                <span class="account-item-user">@${escapeHTML(acc.username)}</span>
            </div>
            <span class="member-emoji">${escapeHTML(memberIcon)}</span>
        `;
        li.addEventListener("click", () => selectAccount(acc));
        listEl.appendChild(li);
    });
}

async function selectAccount(acc) {
    currentAccount = acc;

    document.querySelectorAll(".account-item").forEach(el => {
        el.classList.toggle("active", el.dataset.username === acc.username);
    });

    const avatarEl = document.getElementById("profileAvatar");
    avatarEl.textContent = acc.icon || "🎀";
    if (acc.color) {
        avatarEl.style.background = `linear-gradient(135deg, ${acc.color}33, #ffffff)`;
        avatarEl.style.borderColor = acc.color;
    }

    document.getElementById("profileName").textContent = acc.name;
    document.getElementById("profileBadge").textContent = acc.badge || "Custom";
    document.getElementById("profileHandle").textContent = `@${acc.username}`;

    const res = await fetch(`/api/data/${encodeURIComponent(acc.username)}?t=${Date.now()}`);
    const json = await res.json();
    if (json.status === "ok") {
        renderDashboard(json.data);
    }
}

function setupEventListeners() {
    const limitSlider = document.getElementById("videoLimit");
    limitSlider.addEventListener("input", () => {
        const limitVal = document.getElementById("limitVal");
        if (limitVal) limitVal.textContent = limitSlider.value;
    });

    document.getElementById("customGoBtn").addEventListener("click", () => {
        const raw = document.getElementById("customUsername").value.trim().replace(/^@/, "");
        if (!raw) return showToast(t("toast_empty_user"));
        selectAccount({ name: raw, username: raw, badge: "Custom Account", icon: "🔍", color: "#ff6b9e" });
    });

    document.getElementById("refreshBtn").addEventListener("click", triggerScrape);

    document.getElementById("sortSelect").addEventListener("change", () => {
        currentPage = 1;
        renderVideoTable(currentVideos);
    });

    document.getElementById("pageSizeSelect").addEventListener("change", (e) => {
        pageSize = parseInt(e.target.value, 10) || 5;
        currentPage = 1;
        renderVideoTable(currentVideos);
    });

    document.getElementById("prevPageBtn").addEventListener("click", () => {
        if (currentPage > 1) {
            currentPage--;
            renderVideoTable(currentVideos);
        }
    });

    document.getElementById("nextPageBtn").addEventListener("click", () => {
        const totalPages = Math.ceil(currentVideos.length / pageSize);
        if (currentPage < totalPages) {
            currentPage++;
            renderVideoTable(currentVideos);
        }
    });

    document.getElementById("lbSortSelect")?.addEventListener("change", () => {
        renderLeaderboardTable(leaderboardData);
    });
}

async function triggerScrape() {
    if (!currentAccount) return;
    const limit = parseInt(document.getElementById("videoLimit").value, 10);

    toggleLoading(true, t("loading_msg", { limit, user: currentAccount.username }));

    try {
        const res = await fetch("/api/scrape", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ username: currentAccount.username, limit })
        });
        const json = await res.json();

        if (!res.ok || json.status !== "ok") {
            showToast(json.message || t("toast_conn_err"));
        } else {
            renderDashboard(json.data);
            await loadLeaderboard();
            showToast(t("toast_success", { user: currentAccount.username }));
        }
    } catch (err) {
        showToast(t("toast_conn_err"));
    } finally {
        toggleLoading(false);
    }
}

function renderDashboard(data) {
    currentDashboardData = data;
    const videos = data.videos || [];
    const snapshots = data.daily_snapshots || [];
    currentVideos = videos;
    currentPage = 1;

    const dot = document.getElementById("statusDot");
    const statusText = document.getElementById("lastUpdatedText");
    if (data.last_updated) {
        dot.classList.add("online");
        statusText.textContent = `${t("status_updated")} ${data.last_updated}`;
    } else {
        dot.classList.remove("online");
        statusText.textContent = t("status_unsynced");
    }

    if (videos.length === 0) {
        resetKPIs();
        renderVideoTable([]);
        destroyCharts();
        return;
    }

    const latestSnap = snapshots[snapshots.length - 1] || {};
    const followers = latestSnap.followers || 0;
    const totalViews = videos.reduce((acc, v) => acc + v.views, 0);
    const avgViews = Math.round(totalViews / videos.length);
    const maxViews = Math.max(...videos.map(v => v.views));
    const avgEr = (videos.reduce((acc, v) => acc + v.er, 0) / videos.length).toFixed(2);

    const mid = Math.floor(videos.length / 2);
    let trendHtml = t("trend_initial");
    if (mid > 0) {
        const oldAvg = videos.slice(0, mid).reduce((a, b) => a + b.views, 0) / mid;
        const newAvg = videos.slice(mid).reduce((a, b) => a + b.views, 0) / (videos.length - mid);
        if (oldAvg > 0) {
            const pct = (((newAvg - oldAvg) / oldAvg) * 100).toFixed(1);
            const cls = pct >= 0 ? "trend-up" : "trend-down";
            const sign = pct >= 0 ? "+" : "";
            trendHtml = `<span class="${cls}">${sign}${pct}%</span> ${t("trend_vs_prev")}`;
        }
    }

    document.getElementById("kpiFollowers").textContent = followers > 0 ? followers.toLocaleString("id-ID") : "N/A";
    document.getElementById("kpiFollowerDelta").textContent = t("kpi_days_recorded", { n: snapshots.length });
    document.getElementById("kpiAvgViews").textContent = avgViews.toLocaleString("id-ID");
    document.getElementById("kpiViewsTrend").innerHTML = trendHtml;
    document.getElementById("kpiMaxViews").textContent = maxViews.toLocaleString("id-ID");
    document.getElementById("kpiAvgEr").textContent = `${avgEr}%`;

    const insights = data.insights || {};
    const dayMap = TRANSLATIONS[currentLang]?.days || {};
    const rawDay = insights.best_upload_day || "-";
    document.getElementById("insightBestDay").textContent = dayMap[rawDay] || rawDay;
    document.getElementById("insightBestDayViews").textContent = t("insight_best_day_sub", {
        n: (insights.best_day_avg_views || 0).toLocaleString("id-ID")
    });

    const delta = insights.follower_delta || 0;
    const deltaEl = document.getElementById("insightFollowerDelta");
    deltaEl.textContent = delta > 0 ? `+${delta.toLocaleString("id-ID")}` : delta.toLocaleString("id-ID");
    deltaEl.className = delta >= 0 ? "kpi-value trend-up" : "kpi-value trend-down";

    document.getElementById("insightViralCount").textContent = t("insight_viral_count", { n: insights.viral_count || 0 });
    document.getElementById("insightTopVideo").textContent = insights.top_video_title || "-";

    renderCharts(videos, snapshots);
    renderVideoTable(videos);
}

function resetKPIs() {
    document.getElementById("kpiFollowers").textContent = "-";
    document.getElementById("kpiFollowerDelta").textContent = t("kpi_followers_wait");
    document.getElementById("kpiAvgViews").textContent = "-";
    document.getElementById("kpiViewsTrend").textContent = "-";
    document.getElementById("kpiMaxViews").textContent = "-";
    document.getElementById("kpiAvgEr").textContent = "-";

    document.getElementById("insightBestDay").textContent = "-";
    document.getElementById("insightBestDayViews").textContent = t("insight_best_day_sub", { n: 0 });
    const deltaEl = document.getElementById("insightFollowerDelta");
    deltaEl.textContent = "0";
    deltaEl.className = "kpi-value";
    document.getElementById("insightViralCount").textContent = t("insight_viral_count", { n: 0 });
    document.getElementById("insightTopVideo").textContent = "-";
}

function destroyCharts() {
    Object.keys(charts).forEach(k => {
        if (charts[k]) {
            charts[k].destroy();
            charts[k] = null;
        }
    });
}

function renderCharts(videos, snapshots) {
    destroyCharts();

    const labels = videos.map(v => v.date);
    const viewCounts = videos.map(v => v.views);
    const movingAvgs = videos.map(v => v.moving_avg);
    const erValues = videos.map(v => v.er);

    const chartLabels = {
        id: { avg: "Tren Rata-rata (5 Video)", views: "Views per Video", er: "Engagement Rate (%)", fol: "Jumlah Follower" },
        en: { avg: "5-Video Moving Average", views: "Views per Video", er: "Engagement Rate (%)", fol: "Follower Count" },
        ja: { avg: "移動平均 (5本)", views: "動画ごとの再生数", er: "エンゲージメント率 (%)", fol: "フォロワー数" }
    }[currentLang];

    const ctxViews = document.getElementById("viewsChart").getContext("2d");
    charts.views = new Chart(ctxViews, {
        type: "bar",
        data: {
            labels,
            datasets: [
                {
                    type: "line",
                    label: chartLabels.avg,
                    data: movingAvgs,
                    borderColor: "#9b87f5",
                    backgroundColor: "#9b87f5",
                    borderWidth: 3,
                    tension: 0.35,
                    pointRadius: 3
                },
                {
                    type: "bar",
                    label: chartLabels.views,
                    data: viewCounts,
                    backgroundColor: "rgba(255, 107, 158, 0.65)",
                    borderColor: "#ff6b9e",
                    borderWidth: 1,
                    borderRadius: 8
                }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            interaction: { mode: "index", intersect: false },
            plugins: {
                tooltip: {
                    callbacks: {
                        afterTitle: (items) => videos[items[0].dataIndex]?.title || ""
                    }
                }
            },
            scales: {
                y: { beginAtZero: true, grid: { color: "rgba(0,0,0,0.04)" } },
                x: { grid: { display: false } }
            }
        }
    });

    const ctxEr = document.getElementById("erChart").getContext("2d");
    charts.er = new Chart(ctxEr, {
        type: "line",
        data: {
            labels,
            datasets: [{
                label: chartLabels.er,
                data: erValues,
                borderColor: "#ff6b9e",
                backgroundColor: "rgba(255, 107, 158, 0.15)",
                fill: true,
                tension: 0.35,
                pointRadius: 4
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            scales: {
                y: { beginAtZero: true, grid: { color: "rgba(0,0,0,0.04)" } },
                x: { grid: { display: false } }
            }
        }
    });

    const ctxFol = document.getElementById("followerChart").getContext("2d");
    charts.followers = new Chart(ctxFol, {
        type: "line",
        data: {
            labels: snapshots.map(s => s.date),
            datasets: [{
                label: chartLabels.fol,
                data: snapshots.map(s => s.followers),
                borderColor: "#38d9a9",
                backgroundColor: "rgba(56, 217, 169, 0.15)",
                fill: true,
                tension: 0.3,
                pointRadius: 5
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            scales: {
                y: { grid: { color: "rgba(0,0,0,0.04)" } },
                x: { grid: { display: false } }
            }
        }
    });
}

function renderVideoTable(videos) {
    const tbody = document.getElementById("videoTableBody");
    const pageInfo = document.getElementById("pageInfo");
    const pageIndicator = document.getElementById("pageIndicator");
    const prevBtn = document.getElementById("prevPageBtn");
    const nextBtn = document.getElementById("nextPageBtn");

    if (!videos || videos.length === 0) {
        tbody.innerHTML = `<tr><td colspan="7" class="empty-state">${t("empty_table")}</td></tr>`;
        pageInfo.textContent = t("page_empty");
        pageIndicator.textContent = "1 / 1";
        prevBtn.disabled = true;
        nextBtn.disabled = true;
        return;
    }

    const sortBy = document.getElementById("sortSelect").value;
    const sorted = [...videos];
    if (sortBy === "views") sorted.sort((a, b) => b.views - a.views);
    else if (sortBy === "er") sorted.sort((a, b) => b.er - a.er);
    else sorted.sort((a, b) => b.timestamp - a.timestamp);

    const totalItems = sorted.length;
    const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
    if (currentPage > totalPages) currentPage = totalPages;

    const startIdx = (currentPage - 1) * pageSize;
    const endIdx = Math.min(startIdx + pageSize, totalItems);
    const pageItems = sorted.slice(startIdx, endIdx);

    tbody.innerHTML = pageItems.map(v => `
        <tr>
            <td><strong>${escapeHTML(v.date)}</strong></td>
            <td class="caption-cell" title="${escapeHTML(v.title)}">${escapeHTML(v.title)}</td>
            <td>${Number(v.views).toLocaleString("id-ID")}</td>
            <td>${Number(v.likes).toLocaleString("id-ID")}</td>
            <td>${Number(v.comments).toLocaleString("id-ID")}</td>
            <td><strong>${Number(v.er)}%</strong></td>
            <td><a href="${encodeURI(v.url)}" target="_blank" rel="noopener noreferrer" class="link-btn">${t("btn_open")}</a></td>
        </tr>
    `).join("");

    pageInfo.textContent = t("page_info", { start: startIdx + 1, end: endIdx, total: totalItems });
    pageIndicator.textContent = `${currentPage} / ${totalPages}`;
    prevBtn.disabled = currentPage <= 1;
    nextBtn.disabled = currentPage >= totalPages;
}

async function loadLeaderboard() {
    try {
        const res = await fetch(`/api/leaderboard?t=${Date.now()}`);
        const json = await res.json();
        if (json.status === "ok") {
            leaderboardData = json.leaderboard || [];
            renderLeaderboardTable(leaderboardData);
        }
    } catch (err) {
        console.error("Gagal memuat leaderboard:", err);
    }
}

function renderLeaderboardTable(items) {
    const tbody = document.getElementById("leaderboardTableBody");
    if (!tbody) return;

    if (!items || items.length === 0) {
        tbody.innerHTML = `<tr><td colspan="7" class="empty-state">${t("lb_empty")}</td></tr>`;
        return;
    }

    const sortBy = document.getElementById("lbSortSelect")?.value || "avg_views";
    const sorted = [...items].sort((a, b) => (b[sortBy] || 0) - (a[sortBy] || 0));

    tbody.innerHTML = sorted.map((m, idx) => {
        const rankMedal = idx === 0 ? "🥇" : idx === 1 ? "🥈" : idx === 2 ? "🥉" : `#${idx + 1}`;
        return `
            <tr>
                <td><strong>${rankMedal}</strong></td>
                <td>${escapeHTML(m.icon)} <strong>${escapeHTML(m.name)}</strong> <span class="account-item-user">(@${escapeHTML(m.username)})</span></td>
                <td>${m.followers > 0 ? Number(m.followers).toLocaleString("id-ID") : "-"}</td>
                <td>${Number(m.avg_views).toLocaleString("id-ID")}</td>
                <td><strong>${Number(m.avg_er)}%</strong></td>
                <td>${Number(m.video_count)}</td>
                <td><button type="button" class="link-btn lb-view-btn" data-username="${escapeHTML(m.username)}">${t("btn_view")}</button></td>
            </tr>
        `;
    }).join("");

    tbody.querySelectorAll(".lb-view-btn").forEach(btn => {
        btn.addEventListener("click", () => {
            selectMemberByUsername(btn.dataset.username);
        });
    });
}

function selectMemberByUsername(username) {
    if (!appConfig) return;
    const found = appConfig.accounts.find(a => a.username === username);
    if (found) {
        selectAccount(found);
        window.scrollTo({ top: 0, behavior: "smooth" });
    }
}

function toggleLoading(show, text = "") {
    const overlay = document.getElementById("loadingOverlay");
    if (text) document.getElementById("loadingText").textContent = text;
    overlay.classList.toggle("hidden", !show);
}

function showToast(msg) {
    const toast = document.getElementById("toast");
    toast.textContent = msg;
    toast.classList.remove("hidden");
    setTimeout(() => toast.classList.add("hidden"), 4000);
}
