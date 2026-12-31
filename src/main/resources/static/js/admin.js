
"use strict";

const API = {
    session: "/api/auth/session",
    dashboard: "/api/admin/dashboard",
    users: "/api/admin/users",
    logout: "/api/auth/logout"
};

const $ = (selector) => document.querySelector(selector);

let dashboardData = null;
let refreshTimer = null;
let toastTimer = null;

document.addEventListener("DOMContentLoaded", init);

async function init() {
    createParticles();
    updateClock();
    setInterval(updateClock, 1000);

    setupSidebar();
    setupTilt();
    setupSearch();
    setupRefresh();
    setupLogout();

    const authorized = await checkSession();

    if (!authorized) return;

    await loadDashboard();

    // Refresh live data every 30 seconds.
    refreshTimer = setInterval(loadDashboard, 30000);
}

async function apiFetch(url, options = {}) {
    const response = await fetch(url, {
        credentials: "same-origin",
        ...options,
        headers: {
            "Accept": "application/json",
            ...(options.headers || {})
        }
    });

    if (response.status === 401) {
        showToast("Session expired. Please login again.");
        setTimeout(() => location.replace("/landing.html"), 900);
        throw new Error("UNAUTHORIZED");
    }

    if (response.status === 403) {
        showToast("Access denied. Admin permission required.");
        setTimeout(() => location.replace("/index.html"), 1400);
        throw new Error("FORBIDDEN");
    }

    if (!response.ok) {
        throw new Error("Server error: " + response.status);
    }

    return response.json();
}

async function checkSession() {
    try {
        const data = await apiFetch(API.session);

        if (!data.success) {
            location.replace("/landing.html");
            return false;
        }

        const name = data.fullName || "Administrator";
        const initial = name.trim().charAt(0).toUpperCase() || "A";

        $("#welcomeName").textContent = name + "!";
        $("#sidebarAdminName").textContent = name;
        $("#topAdminName").textContent = name;
        $("#topAvatar").textContent = initial;
        $(".avatar").textContent = initial;

        return true;

    } catch (error) {
        if (error.message !== "FORBIDDEN" &&
            error.message !== "UNAUTHORIZED") {
            showToast("Unable to verify login session.");
        }
        return false;
    }
}

async function loadDashboard() {
    const refreshButton = $("#refreshButton");
    refreshButton.classList.add("loading");

    try {
        const data = await apiFetch(API.dashboard);
        dashboardData = data;

        updateStatistics(data);
        renderRegistrationChart(data.monthlyRegistrations || []);
        renderRoles(data.roles || {}, data.totalUsers || 0);
        renderRecentUsers(data.recentUsers || []);

        const time = new Date();
        $("#lastUpdated").textContent =
            "Updated " + time.toLocaleTimeString();

        $("#databaseStatus").textContent = "● Connected";
        $("#databaseStatus").className = "status-online";

    } catch (error) {
        if (error.message !== "UNAUTHORIZED" &&
            error.message !== "FORBIDDEN") {
            showToast("Dashboard data could not be loaded.");
            $("#databaseStatus").textContent = "● Connection error";
            $("#databaseStatus").className = "status-unknown";
        }
    } finally {
        refreshButton.classList.remove("loading");
    }
}

function updateStatistics(data) {
    animateNumber($("#totalUsers"), Number(data.totalUsers || 0));
    animateNumber($("#activeUsers"), Number(data.activeUsers || 0));

    setOptionalMetric(
        "totalCourses",
        data.totalCourses,
        "coursesHint",
        "Database not connected"
    );

    setOptionalMetric(
        "totalExecutions",
        data.totalExecutions,
        "executionsHint",
        "Execution analytics not connected"
    );
}

function setOptionalMetric(id, value, hintId, fallback) {
    const element = document.getElementById(id);
    const hint = document.getElementById(hintId);

    if (value === null || value === undefined) {
        element.textContent = "—";
        hint.textContent = fallback;
    } else {
        animateNumber(element, Number(value));
        hint.textContent = "Live database value";
    }
}

function animateNumber(element, target) {
    if (!element || !Number.isFinite(target)) return;

    const start = Number(element.dataset.value || 0);
    const duration = 650;
    const startTime = performance.now();

    function frame(now) {
        const progress = Math.min((now - startTime) / duration, 1);
        const eased = 1 - Math.pow(1 - progress, 3);
        const value = Math.round(start + (target - start) * eased);

        element.textContent = value.toLocaleString("en-IN");

        if (progress < 1) requestAnimationFrame(frame);
        else element.dataset.value = String(target);
    }

    requestAnimationFrame(frame);
}

function renderRecentUsers(users) {
    const tbody = $("#recentUsers");
    tbody.replaceChildren();

    if (!users.length) {
        const row = document.createElement("tr");
        const cell = document.createElement("td");
        cell.colSpan = 4;
        cell.className = "empty-cell";
        cell.textContent = "No registered users found.";
        row.appendChild(cell);
        tbody.appendChild(row);
        return;
    }

    users.forEach(user => {
        const row = document.createElement("tr");

        const userCell = document.createElement("td");
        const userBox = document.createElement("div");
        userBox.className = "user-cell";

        const avatar = document.createElement("span");
        avatar.className = "user-avatar";
        avatar.textContent =
            (user.fullName || "?").trim().charAt(0).toUpperCase();

        const name = document.createElement("span");
        name.textContent = user.fullName || "Unknown User";

        userBox.append(avatar, name);
        userCell.appendChild(userBox);

        const emailCell = document.createElement("td");
        emailCell.textContent = user.email || "—";

        const roleCell = document.createElement("td");
        const badge = document.createElement("span");
        badge.className = "role-badge";
        badge.textContent = user.role || "USER";
        roleCell.appendChild(badge);

        const dateCell = document.createElement("td");
        dateCell.textContent = formatDate(user.createdAt);

        row.append(userCell, emailCell, roleCell, dateCell);
        tbody.appendChild(row);
    });
}

function renderRegistrationChart(records) {
    const canvas = $("#registrationChart");
    const empty = $("#chartEmpty");
    const ctx = canvas.getContext("2d");

    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    const ratio = window.devicePixelRatio || 1;

    canvas.width = width * ratio;
    canvas.height = height * ratio;
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx.clearRect(0, 0, width, height);

    if (!records.length) {
        empty.hidden = false;
        return;
    }

    empty.hidden = true;

    const values = records.map(item => Number(item.count || 0));
    const max = Math.max(5, ...values);
    const left = 32;
    const right = 10;
    const top = 15;
    const bottom = 27;

    const chartWidth = width - left - right;
    const chartHeight = height - top - bottom;

    ctx.font = "10px Inter, sans-serif";
    ctx.textAlign = "right";
    ctx.textBaseline = "middle";

    for (let i = 0; i <= 4; i++) {
        const value = max * (4 - i) / 4;
        const y = top + chartHeight * i / 4;

        ctx.strokeStyle = "rgba(119, 157, 200, .14)";
        ctx.beginPath();
        ctx.moveTo(left, y);
        ctx.lineTo(width - right, y);
        ctx.stroke();

        ctx.fillStyle = "#8298b7";
        ctx.fillText(Math.round(value), left - 8, y);
    }

    const slot = chartWidth / records.length;
    const barWidth = Math.min(25, slot * 0.55);

    records.forEach((item, index) => {
        const value = values[index];
        const barHeight = chartHeight * value / max;
        const x = left + index * slot + (slot - barWidth) / 2;
        const y = top + chartHeight - barHeight;

        const gradient = ctx.createLinearGradient(0, y, 0, y + barHeight);
        gradient.addColorStop(0, "#a77bff");
        gradient.addColorStop(1, "#04d8e8");

        ctx.fillStyle = gradient;
        roundedRect(ctx, x, y, barWidth, Math.max(2, barHeight), 4);
        ctx.fill();

        ctx.fillStyle = "#91a8c9";
        ctx.textAlign = "center";
        ctx.textBaseline = "top";
        ctx.fillText(item.month || "", x + barWidth / 2, height - 19);
    });
}

function roundedRect(ctx, x, y, width, height, radius) {
    const r = Math.min(radius, width / 2, height / 2);

    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + width, y, x + width, y + height, r);
    ctx.arcTo(x + width, y + height, x, y + height, r);
    ctx.arcTo(x, y + height, x, y, r);
    ctx.arcTo(x, y, x + width, y, r);
    ctx.closePath();
}

function renderRoles(roles, total) {
    const users = Number(roles.USER || 0);
    const admins = Number(roles.ADMIN || 0);

    $("#roleTotal").textContent = Number(total).toLocaleString("en-IN");
    $("#roleUsers").textContent = users.toLocaleString("en-IN");
    $("#roleAdmins").textContent = admins.toLocaleString("en-IN");

    const userPercent = total ? users / total * 100 : 0;

    $("#roleDonut").style.background =
        `conic-gradient(#08d9ff 0% ${userPercent}%, #a77bff ${userPercent}% 100%)`;
}

function formatDate(value) {
    if (!value) return "—";

    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return value;

    return date.toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric"
    });
}

function updateClock() {
    const now = new Date();

    $("#currentDate").textContent = now.toLocaleDateString("en-IN", {
        weekday: "short",
        day: "2-digit",
        month: "short",
        year: "numeric"
    });

    $("#currentTime").textContent = now.toLocaleTimeString("en-IN", {
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit"
    });
}

function setupSidebar() {
    const sidebar = $("#sidebar");

    $("#menuButton").addEventListener("click", () => {
        sidebar.classList.toggle("open");
    });

    $("#closeSidebar").addEventListener("click", () => {
        sidebar.classList.remove("open");
    });

    document.addEventListener("click", event => {
        if (window.innerWidth <= 760 &&
            sidebar.classList.contains("open") &&
            !sidebar.contains(event.target) &&
            !$("#menuButton").contains(event.target)) {
            sidebar.classList.remove("open");
        }
    });
}

function setupTilt() {
    if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) {
        return;
    }

    document.querySelectorAll(".tilt-card").forEach(card => {
        card.addEventListener("mousemove", event => {
            const rect = card.getBoundingClientRect();
            const x = (event.clientX - rect.left) / rect.width;
            const y = (event.clientY - rect.top) / rect.height;

            const rotateY = (x - 0.5) * 5;
            const rotateX = (0.5 - y) * 5;

            card.style.transform =
                `perspective(900px) rotateX(${rotateX}deg) rotateY(${rotateY}deg) translateY(-2px)`;
        });

        card.addEventListener("mouseleave", () => {
            card.style.transform = "";
        });
    });
}

function setupSearch() {
    $("#globalSearch").addEventListener("input", event => {
        const query = event.target.value.toLowerCase();

        document.querySelectorAll("#recentUsers tr").forEach(row => {
            row.style.display =
                row.textContent.toLowerCase().includes(query) ? "" : "none";
        });
    });

    document.addEventListener("keydown", event => {
        if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
            event.preventDefault();
            $("#globalSearch").focus();
        }
    });
}

function setupRefresh() {
    $("#refreshButton").addEventListener("click", loadDashboard);

    window.addEventListener("resize", () => {
        if (dashboardData) {
            renderRegistrationChart(
                dashboardData.monthlyRegistrations || []
            );
        }
    });
}

function setupLogout() {
    $("#logoutButton").addEventListener("click", async () => {
        try {
            await fetch(API.logout, {
                method: "POST",
                credentials: "same-origin"
            });
        } finally {
            clearInterval(refreshTimer);
            location.replace("/landing.html");
        }
    });
}

function createParticles() {
    const container = $("#particles");

    for (let i = 0; i < 30; i++) {
        const particle = document.createElement("span");
        particle.className = "particle";
        particle.style.left = Math.random() * 100 + "%";
        particle.style.animationDuration = (9 + Math.random() * 15) + "s";
        particle.style.animationDelay = (-Math.random() * 15) + "s";
        particle.style.opacity = String(.2 + Math.random() * .5);
        container.appendChild(particle);
    }
}

function showToast(message) {
    const toast = $("#toast");
    toast.textContent = message;
    toast.classList.add("show");

    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
        toast.classList.remove("show");
    }, 3000);
}



// LOAD ADMIN PROFILE PHOTO ON DASHBOARD
async function loadAdminDashboardPhoto() {

    try {

        const response = await fetch("/api/admin/profile", {
            method: "GET",
            credentials: "same-origin",
            cache: "no-store"
        });

        if (!response.ok) {
            return;
        }

        const result = await response.json();

        if (!result.success || !result.data) {
            return;
        }

        const profile = result.data;
        const imageUrl = profile.profileImage;

        if (!imageUrl) {
            return;
        }

        const image = new Image();

        const photoURL = new URL(
            imageUrl,
            window.location.origin
        );

        photoURL.searchParams.set("_refresh", Date.now());

        image.src = photoURL.href;
        image.alt = "Admin Profile";

        image.onload = function () {

            // Top-right dashboard avatar
            const topAvatar = document.getElementById("topAvatar");

            // Sidebar bottom admin avatar
            const sidebarAvatar = document.querySelector(
                ".admin-mini .avatar"
            );

            [topAvatar, sidebarAvatar].forEach(avatar => {

                if (!avatar) return;

                const img = image.cloneNode();

                img.style.width = "100%";
                img.style.height = "100%";
                img.style.objectFit = "cover";
                img.style.borderRadius = "50%";
                img.style.display = "block";

                avatar.innerHTML = "";
                avatar.appendChild(img);

            });

        };

        image.onerror = function () {
            console.error("Dashboard profile photo could not load.");
        };

    } catch (error) {

        console.error("Admin photo loading error:", error);

    }
}

loadAdminDashboardPhoto();
