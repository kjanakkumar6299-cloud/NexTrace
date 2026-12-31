
"use strict";

const API = {
    session: "/api/auth/session",
    users: "/api/admin/users",
    logout: "/api/auth/logout"
};

const state = {
    users: [],
    filtered: [],
    page: 1,
    pageSize: 8,
    selectedUser: null
};

const $ = selector => document.querySelector(selector);

document.addEventListener("DOMContentLoaded", init);

async function init() {
    createParticles();
    updateClock();
    setInterval(updateClock, 1000);

    setupSidebar();
    setupSearch();
    setupPagination();
    setupModal();
    setupRefresh();
    setupLogout();
    setupTilt();

    $("#exportButton").addEventListener("click", exportUsers);

    if (await checkAdminSession()) {
        await loadUsers();
    }
}

// ================= API REQUEST =================

async function request(url, options = {}) {
    const response = await fetch(url, {
        credentials: "same-origin",
        ...options,
        headers: {
            Accept: "application/json",
            ...(options.headers || {})
        }
    });

    if (response.status === 401) {
        showToast("Please login first.");
        setTimeout(() => location.replace("/landing.html"), 800);
        throw new Error("UNAUTHORIZED");
    }

    if (response.status === 403) {
        showToast("Admin permission required.");
        setTimeout(() => location.replace("/index.html"), 1000);
        throw new Error("FORBIDDEN");
    }

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
        throw new Error(
            data.message || "Request failed: " + response.status
        );
    }

    return data;
}

// ================= ADMIN SESSION =================

async function checkAdminSession() {
    try {
        const session = await request(API.session);

        if (!session.success) {
            location.replace("/landing.html");
            return false;
        }

        const name = session.fullName || "Administrator";
        const initial = name.trim().charAt(0).toUpperCase() || "A";

        $("#sidebarAdminName").textContent = name;
        $("#topAdminName").textContent = name;
        $("#sidebarAvatar").textContent = initial;
        $("#topAvatar").textContent = initial;

        return true;

    } catch (error) {
        return false;
    }
}

// ================= LOAD USERS =================

async function loadUsers() {
    const tbody = $("#usersTableBody");

    tbody.innerHTML = `
        <tr>
            <td colspan="7" class="loading-cell">
                Loading live database users...
            </td>
        </tr>
    `;

    try {
        const data = await request(API.users);

        if (!Array.isArray(data)) {
            throw new Error("Unexpected users API response.");
        }

        state.users = data;
        state.page = 1;

        updateStatistics();
        applyFilters();

        $("#lastUpdated").textContent =
            "Updated " + new Date().toLocaleTimeString();

    } catch (error) {
        if (error.message !== "UNAUTHORIZED" &&
            error.message !== "FORBIDDEN") {

            tbody.innerHTML = `
                <tr>
                    <td colspan="7" class="empty-cell">
                        Could not load users. Check backend logs and API.
                    </td>
                </tr>
            `;

            showToast(error.message || "Unable to load user records.");
        }
    }
}

// ================= STATISTICS =================

function updateStatistics() {
    const total = state.users.length;

    const admins = state.users.filter(
        user => String(user.role || "").toUpperCase() === "ADMIN"
    ).length;

    const normal = state.users.filter(
        user => String(user.role || "").toUpperCase() === "USER"
    ).length;

    const cutoff = Date.now() - 30 * 24 * 60 * 60 * 1000;

    const recentLogins = state.users.filter(user => {
        if (!user.lastLogin) return false;

        const date = new Date(user.lastLogin);

        return !Number.isNaN(date.getTime()) &&
            date.getTime() >= cutoff;
    }).length;

    $("#totalUsers").textContent = total.toLocaleString("en-IN");
    $("#normalUsers").textContent = normal.toLocaleString("en-IN");
    $("#adminUsers").textContent = admins.toLocaleString("en-IN");
    $("#recentLogins").textContent = recentLogins.toLocaleString("en-IN");
    $("#totalLabel").textContent = total + " registered accounts";
}

// ================= SEARCH AND FILTER =================

function applyFilters() {
    const query = $("#userSearch").value.trim().toLowerCase();
    const role = $("#roleFilter").value;

    state.filtered = state.users.filter(user => {

        const searchable = [
            user.fullName,
            user.email,
            user.username,
            user.phoneNumber,
            user.id
        ].join(" ").toLowerCase();

        const matchesQuery = searchable.includes(query);

        const matchesRole =
            role === "ALL" ||
            String(user.role || "USER").toUpperCase() === role;

        return matchesQuery && matchesRole;
    });

    state.page = 1;
    renderTable();
}

// ================= RENDER USERS TABLE =================

function renderTable() {
    const tbody = $("#usersTableBody");
    tbody.replaceChildren();

    const total = state.filtered.length;
    const totalPages = Math.max(1, Math.ceil(total / state.pageSize));

    state.page = Math.min(state.page, totalPages);

    const start = (state.page - 1) * state.pageSize;

    const current = state.filtered.slice(
        start,
        start + state.pageSize
    );

    if (!current.length) {
        const row = document.createElement("tr");
        const cell = document.createElement("td");

        cell.colSpan = 7;
        cell.className = "empty-cell";
        cell.textContent = "No matching users found.";

        row.appendChild(cell);
        tbody.appendChild(row);
    }

    current.forEach(user => {

        const row = document.createElement("tr");

        const idCell = document.createElement("td");
        idCell.textContent = user.id ?? "—";

        const nameCell = document.createElement("td");
        const userBox = document.createElement("div");

        userBox.className = "user-cell";

        const avatar = document.createElement("span");

        avatar.className = "user-avatar";
        avatar.textContent =
            (user.fullName || "?").trim().charAt(0).toUpperCase();

        const name = document.createElement("span");
        name.textContent = user.fullName || "Unknown";

        userBox.append(avatar, name);
        nameCell.appendChild(userBox);

        const emailCell = document.createElement("td");
        emailCell.textContent = user.email || "—";

        const phoneCell = document.createElement("td");
        phoneCell.textContent = user.phoneNumber || "—";

        const roleCell = document.createElement("td");

        const role = String(user.role || "USER").toUpperCase();

        const badge = document.createElement("span");

        badge.className = "role-badge " +
            (role === "ADMIN" ? "role-admin" : "role-user");

        badge.textContent = role;

        roleCell.appendChild(badge);

        // Blocked status indicator
        if (user.blocked === true) {
            const status = document.createElement("span");

            status.className = "user-blocked-badge";
            status.textContent = "Blocked";

            roleCell.appendChild(status);
        }

        const joinedCell = document.createElement("td");
        joinedCell.textContent = formatDate(user.createdAt);

        const actionCell = document.createElement("td");

        const button = document.createElement("button");

        button.className = "user-action-button";
        button.textContent = "View Details";
        button.type = "button";

        button.addEventListener("click", () => openUserDetails(user));

        actionCell.appendChild(button);

        row.append(
            idCell,
            nameCell,
            emailCell,
            phoneCell,
            roleCell,
            joinedCell,
            actionCell
        );

        tbody.appendChild(row);
    });

    const visibleStart = total === 0 ? 0 : start + 1;
    const visibleEnd = Math.min(start + state.pageSize, total);

    $("#paginationInfo").textContent =
        `Showing ${visibleStart}-${visibleEnd} of ${total} users`;

    $("#pageNumber").textContent =
        `${state.page} / ${totalPages}`;

    $("#previousPage").disabled = state.page <= 1;
    $("#nextPage").disabled = state.page >= totalPages;
}

// ================= SEARCH EVENTS =================

function setupSearch() {
    $("#userSearch").addEventListener("input", applyFilters);

    $("#roleFilter").addEventListener("change", applyFilters);

    $("#globalSearch").addEventListener("input", event => {
        $("#userSearch").value = event.target.value;
        applyFilters();
    });

    $("#clearFilters").addEventListener("click", () => {
        $("#userSearch").value = "";
        $("#globalSearch").value = "";
        $("#roleFilter").value = "ALL";

        applyFilters();
    });
}

// ================= PAGINATION =================

function setupPagination() {
    $("#previousPage").addEventListener("click", () => {
        if (state.page > 1) {
            state.page--;
            renderTable();
        }
    });

    $("#nextPage").addEventListener("click", () => {
        const maxPage = Math.max(
            1,
            Math.ceil(state.filtered.length / state.pageSize)
        );

        if (state.page < maxPage) {
            state.page++;
            renderTable();
        }
    });
}

// ================= USER DETAILS MODAL =================

function openUserDetails(user) {
    state.selectedUser = user;

    $("#modalAvatar").textContent =
        (user.fullName || "?").trim().charAt(0).toUpperCase();

    $("#modalName").textContent = user.fullName || "Unknown";
    $("#modalEmail").textContent = user.email || "—";
    $("#modalId").textContent = user.id ?? "—";
    $("#modalUsername").textContent = user.username || "—";
    $("#modalPhone").textContent = user.phoneNumber || "—";
    $("#modalRole").textContent = user.role || "USER";
    $("#modalJoined").textContent = formatDate(user.createdAt);
    $("#modalLogin").textContent = formatDateTime(user.lastLogin);

    renderUserStatusAction(user);

    $("#userModal").classList.add("show");
    document.body.style.overflow = "hidden";
}

// ================= BLOCK / UNBLOCK BUTTON =================

function renderUserStatusAction(user) {

    const modal = $("#userModal");

    // Create action area only once.
    let actionArea = modal.querySelector(".user-status-actions");

    if (!actionArea) {
        actionArea = document.createElement("div");
        actionArea.className = "user-status-actions";

        const modalContent = modal.querySelector(
            ".modal-content, .modal-container, .user-modal"
        ) || modal;

        modalContent.appendChild(actionArea);
    }

    actionArea.replaceChildren();

    const role = String(user.role || "USER").toUpperCase();

    // Admin accounts cannot be blocked.
    if (role === "ADMIN") {
        const message = document.createElement("p");

        message.className = "admin-protection-message";
        message.textContent = "Admin accounts cannot be blocked.";

        actionArea.appendChild(message);
        return;
    }

    const button = document.createElement("button");

    button.type = "button";

    if (user.blocked === true) {
        button.className = "user-unblock-button";
        button.textContent = "Unblock User";
        button.addEventListener("click", () => changeUserStatus(user, false));
    } else {
        button.className = "user-block-button";
        button.textContent = "Block User";
        button.addEventListener("click", () => changeUserStatus(user, true));
    }

    actionArea.appendChild(button);
}

// ================= CHANGE USER STATUS =================

async function changeUserStatus(user, shouldBlock) {

    if (!user || !user.id) {
        showToast("Invalid user information.");
        return;
    }

    const action = shouldBlock ? "block" : "unblock";

    const confirmation = shouldBlock
        ? `Are you sure you want to block ${user.fullName || "this user"}?`
        : `Are you sure you want to unblock ${user.fullName || "this user"}?`;

    if (!window.confirm(confirmation)) {
        return;
    }

    const actionArea = $("#userModal").querySelector(
        ".user-status-actions"
    );

    const button = actionArea?.querySelector("button");

    if (button) {
        button.disabled = true;
        button.textContent = shouldBlock ? "Blocking..." : "Unblocking...";
    }

    try {
        const result = await request(
            `${API.users}/${encodeURIComponent(user.id)}/${action}`,
            {
                method: "PATCH"
            }
        );

        if (!result.success) {
            throw new Error(result.message || "Unable to update user status.");
        }

        showToast(result.message || "User status updated.");

        // Reload the latest database records.
        await loadUsers();

        const updatedUser = state.users.find(
            item => String(item.id) === String(user.id)
        );

        if (updatedUser) {
            openUserDetails(updatedUser);
        } else {
            closeUserDetails();
        }

    } catch (error) {

        if (button) {
            button.disabled = false;
            button.textContent = shouldBlock
                ? "Block User"
                : "Unblock User";
        }

        if (error.message !== "UNAUTHORIZED" &&
            error.message !== "FORBIDDEN") {
            showToast(error.message || "Unable to update user status.");
        }
    }
}

// ================= CLOSE MODAL =================

function closeUserDetails() {
    $("#userModal").classList.remove("show");
    document.body.style.overflow = "";
    state.selectedUser = null;
}

function setupModal() {
    $("#closeModal").addEventListener("click", closeUserDetails);

    $("#userModal").addEventListener("click", event => {
        if (event.target === $("#userModal")) {
            closeUserDetails();
        }
    });

    document.addEventListener("keydown", event => {
        if (event.key === "Escape") {
            closeUserDetails();
        }
    });
}

// ================= REFRESH =================

function setupRefresh() {
    $("#refreshButton").addEventListener("click", loadUsers);
}

// ================= LOGOUT =================

function setupLogout() {
    $("#logoutButton").addEventListener("click", async () => {
        try {
            await fetch(API.logout, {
                method: "POST",
                credentials: "same-origin"
            });
        } finally {
            location.replace("/landing.html");
        }
    });
}

// ================= SIDEBAR =================

function setupSidebar() {
    const sidebar = $("#sidebar");

    $("#menuButton").addEventListener("click", () => {
        sidebar.classList.toggle("open");
    });

    $("#closeSidebar").addEventListener("click", () => {
        sidebar.classList.remove("open");
    });

    document.addEventListener("click", event => {
        if (
            window.innerWidth <= 760 &&
            sidebar.classList.contains("open") &&
            !sidebar.contains(event.target) &&
            !$("#menuButton").contains(event.target)
        ) {
            sidebar.classList.remove("open");
        }
    });
}

// ================= TILT EFFECT =================

function setupTilt() {
    if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) {
        return;
    }

    document.querySelectorAll(".tilt-card").forEach(card => {

        card.addEventListener("mousemove", event => {
            const rect = card.getBoundingClientRect();

            const x = (event.clientX - rect.left) / rect.width;
            const y = (event.clientY - rect.top) / rect.height;

            card.style.transform =
                `perspective(900px) rotateX(${(0.5 - y) * 5}deg) rotateY(${(x - 0.5) * 5}deg)`;
        });

        card.addEventListener("mouseleave", () => {
            card.style.transform = "";
        });
    });
}

// ================= PARTICLES =================

function createParticles() {
    const container = $("#particles");

    if (!container) return;

    for (let i = 0; i < 24; i++) {
        const particle = document.createElement("span");

        particle.className = "particle";
        particle.style.left = Math.random() * 100 + "%";

        particle.style.animationDuration =
            (10 + Math.random() * 14) + "s";

        particle.style.animationDelay =
            (-Math.random() * 15) + "s";

        container.appendChild(particle);
    }
}

// ================= CLOCK =================

function updateClock() {
    const now = new Date();
    const dateElement = $("#currentDate");

    if (dateElement) {
        dateElement.textContent = now.toLocaleDateString("en-IN", {
            weekday: "short",
            day: "2-digit",
            month: "short",
            year: "numeric"
        });
    }
}

// ================= DATE FORMATTING =================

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

function formatDateTime(value) {
    if (!value) return "Never";

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) return value;

    return date.toLocaleString("en-IN");
}

// ================= EXPORT USERS =================

function exportUsers() {
    const headers = [
        "ID",
        "Full Name",
        "Email",
        "Phone",
        "Username",
        "Role",
        "Blocked",
        "Joined At"
    ];

    const rows = state.filtered.map(user => [
        user.id,
        user.fullName,
        user.email,
        user.phoneNumber,
        user.username,
        user.role,
        user.blocked ? "Yes" : "No",
        user.createdAt
    ]);

    const escapeCSV = value =>
        '"' + String(value ?? "").replace(/"/g, '""') + '"';

    const csv = [
        headers,
        ...rows
    ].map(row => row.map(escapeCSV).join(",")).join("\r\n");

    const blob = new Blob(["\uFEFF" + csv], {
        type: "text/csv;charset=utf-8;"
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = "memoryverse-users.csv";
    link.click();

    URL.revokeObjectURL(url);

    showToast("Users CSV exported.");
}

// ================= TOAST =================

function showToast(message) {
    const toast = $("#toast");

    if (!toast) {
        alert(message);
        return;
    }

    toast.textContent = message;
    toast.classList.add("show");

    clearTimeout(showToast.timer);

    showToast.timer = setTimeout(() => {
        toast.classList.remove("show");
    }, 3000);
}
