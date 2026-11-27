let appConfig = null;
let currentAccount = null;
let currentVideos = [];
let currentPage = 1;
let pageSize = 5;
let charts = { views: null, er: null, followers: null };

document.addEventListener("DOMContentLoaded", async () => {
    await initApp();
    setupEventListeners();
});

function escapeHTML(str) {
    const div = document.createElement("div");
    div.textContent = String(str ?? "");
    return div.innerHTML;
}

async function initApp() {
    const res = await fetch(`/api/config?t=${Date.now()}`);
    appConfig = await res.json();
    renderAccountList(appConfig.accounts);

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
    const limitVal = document.getElementById("limitVal");
    limitSlider.addEventListener("input", () => {
        limitVal.textContent = limitSlider.value;
    });

    document.getElementById("customGoBtn").addEventListener("click", () => {
        const raw = document.getElementById("customUsername").value.trim().replace(/^@/, "");
        if (!raw) return showToast("Masukkan username TikTok terlebih dahulu.");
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
}

async function triggerScrape() {
    if (!currentAccount) return;
    const limit = parseInt(document.getElementById("videoLimit").value, 10);

    toggleLoading(true, `Menarik ${limit} video dari @${currentAccount.username}...`);

    try {
        const res = await fetch("/api/scrape", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ username: currentAccount.username, limit })
        });
        const json = await res.json();

        if (!res.ok || json.status !== "ok") {
            showToast(json.message || "Gagal mengambil data.");
        } else {
            renderDashboard(json.data);
            showToast(`✨ Data @${currentAccount.username} berhasil diperbarui!`);
        }
    } catch (err) {
        showToast("Terjadi kesalahan koneksi ke server lokal.");
    } finally {
        toggleLoading(false);
    }
}

function renderDashboard(data) {
    const videos = data.videos || [];
    const snapshots = data.daily_snapshots || [];
    currentVideos = videos;
    currentPage = 1;

    const dot = document.getElementById("statusDot");
    const statusText = document.getElementById("lastUpdatedText");
    if (data.last_updated) {
        dot.classList.add("online");
        statusText.textContent = `Terakhir diperbarui: ${data.last_updated}`;
    } else {
        dot.classList.remove("online");
        statusText.textContent = "Belum ada data tersimpan";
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
    let trendHtml = "Data periode awal";
    if (mid > 0) {
        const oldAvg = videos.slice(0, mid).reduce((a, b) => a + b.views, 0) / mid;
        const newAvg = videos.slice(mid).reduce((a, b) => a + b.views, 0) / (videos.length - mid);
        if (oldAvg > 0) {
            const pct = (((newAvg - oldAvg) / oldAvg) * 100).toFixed(1);
            const cls = pct >= 0 ? "trend-up" : "trend-down";
            const sign = pct >= 0 ? "+" : "";
            trendHtml = `<span class="${cls}">${sign}${pct}%</span> vs video sebelumnya`;
        }
    }

    document.getElementById("kpiFollowers").textContent = followers > 0 ? followers.toLocaleString("id-ID") : "N/A";
    document.getElementById("kpiFollowerDelta").textContent = `${snapshots.length} hari terekam`;
    document.getElementById("kpiAvgViews").textContent = avgViews.toLocaleString("id-ID");
    document.getElementById("kpiViewsTrend").innerHTML = trendHtml;
    document.getElementById("kpiMaxViews").textContent = maxViews.toLocaleString("id-ID");
    document.getElementById("kpiAvgEr").textContent = `${avgEr}%`;
    document.getElementById("kpiFollowers").textContent = followers > 0 ? followers.toLocaleString("id-ID") : "N/A";
    document.getElementById("kpiFollowerDelta").textContent = `${snapshots.length} hari terekam`;
    document.getElementById("kpiAvgViews").textContent = avgViews.toLocaleString("id-ID");
    document.getElementById("kpiViewsTrend").innerHTML = trendHtml;
    document.getElementById("kpiMaxViews").textContent = maxViews.toLocaleString("id-ID");
    document.getElementById("kpiAvgEr").textContent = `${avgEr}%`;

    // --- TAMBAHKAN DI SINI ---
    const insights = data.insights || {};
    document.getElementById("insightBestDay").textContent = insights.best_upload_day || "-";
    document.getElementById("insightBestDayViews").textContent = `Rata-rata ${(insights.best_day_avg_views || 0).toLocaleString("id-ID")} views`;

    const delta = insights.follower_delta || 0;
    const deltaEl = document.getElementById("insightFollowerDelta");
    deltaEl.textContent = delta > 0 ? `+${delta.toLocaleString("id-ID")}` : delta.toLocaleString("id-ID");
    deltaEl.className = delta >= 0 ? "kpi-value trend-up" : "kpi-value trend-down";

    document.getElementById("insightViralCount").textContent = `${insights.viral_count || 0} Video`;
    document.getElementById("insightTopVideo").textContent = insights.top_video_title || "-";
    // -------------------------

    renderCharts(videos, snapshots);
    renderVideoTable(videos);
    renderCharts(videos, snapshots);
    renderVideoTable(videos);
}

function resetKPIs() {
    document.getElementById("kpiFollowers").textContent = "-";
    document.getElementById("kpiFollowerDelta").textContent = "Menunggu sinkronisasi";
    document.getElementById("kpiAvgViews").textContent = "-";
    document.getElementById("kpiViewsTrend").textContent = "-";
    document.getElementById("kpiMaxViews").textContent = "-";
    document.getElementById("kpiAvgEr").textContent = "-";
    function resetKPIs() {
    document.getElementById("kpiFollowers").textContent = "-";
    document.getElementById("kpiFollowerDelta").textContent = "Menunggu sinkronisasi";
    document.getElementById("kpiAvgViews").textContent = "-";
    document.getElementById("kpiViewsTrend").textContent = "-";
    document.getElementById("kpiMaxViews").textContent = "-";
    document.getElementById("kpiAvgEr").textContent = "-";

    // --- TAMBAHKAN DI SINI ---
    document.getElementById("insightBestDay").textContent = "-";
    document.getElementById("insightBestDayViews").textContent = "Rata-rata 0 views";
    const deltaEl = document.getElementById("insightFollowerDelta");
    deltaEl.textContent = "0";
    deltaEl.className = "kpi-value";
    document.getElementById("insightViralCount").textContent = "0 Video";
    document.getElementById("insightTopVideo").textContent = "-";
}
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

    const ctxViews = document.getElementById("viewsChart").getContext("2d");
    charts.views = new Chart(ctxViews, {
        type: "bar",
        data: {
            labels,
            datasets: [
                {
                    type: "line",
                    label: "Tren Rata-rata (5 Video)",
                    data: movingAvgs,
                    borderColor: "#9b87f5",
                    backgroundColor: "#9b87f5",
                    borderWidth: 3,
                    tension: 0.35,
                    pointRadius: 3
                },
                {
                    type: "bar",
                    label: "Views per Video",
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
                label: "Engagement Rate (%)",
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
                label: "Jumlah Follower",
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
        tbody.innerHTML = `<tr><td colspan="7" class="empty-state">Belum ada data video. Klik tombol <strong>"✨ Tarik & Perbarui Data"</strong> 🌸</td></tr>`;
        pageInfo.textContent = "Menampilkan 0 dari 0 video";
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
            <td><a href="${encodeURI(v.url)}" target="_blank" rel="noopener noreferrer" class="link-btn">Buka ↗</a></td>
        </tr>
    `).join("");

    pageInfo.textContent = `Menampilkan ${startIdx + 1}–${endIdx} dari ${totalItems} video`;
    pageIndicator.textContent = `${currentPage} / ${totalPages}`;
    prevBtn.disabled = currentPage <= 1;
    nextBtn.disabled = currentPage >= totalPages;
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
