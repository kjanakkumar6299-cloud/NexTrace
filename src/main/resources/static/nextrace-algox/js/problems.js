
"use strict";

(() => {
    const API_URL = "/api/algox/problems";
    const STATS_URL = "/api/algox/problems/stats";
    const PAGE_SIZE = 20;

    let currentPage = 0;
    let totalPages = 0;
    let searchTimer = null;
    let activeRequest = null;

    const $ = id => document.getElementById(id);

    const searchInput = $("searchInput");
    const difficultyFilter = $("difficultyFilter");
    const topicFilter = $("topicFilter");
    const problemList = $("problemList");

    function formatNumber(value) {
        return Number(value || 0).toLocaleString("en-IN");
    }

    function refreshIcons() {
        if (window.lucide) {
            window.lucide.createIcons();
        }
    }

    function showLoading() {
        problemList.innerHTML = `
            <div class="loading-state">
                <div class="loader"></div>
                <p>Loading coding challenges...</p>
            </div>
        `;
    }

    function showMessage(message) {
        problemList.replaceChildren();

        const box = document.createElement("div");
        box.className = "empty-state";
        box.textContent = message;

        problemList.appendChild(box);
    }

    // LOAD STATISTICS

    async function loadStats() {
        try {
            const response = await fetch(STATS_URL);

            if (!response.ok) {
                throw new Error(`Statistics API error: ${response.status}`);
            }

            const stats = await response.json();

            $("totalCount").textContent = formatNumber(stats.total);
            $("easyCount").textContent = formatNumber(stats.easy);
            $("mediumCount").textContent = formatNumber(stats.medium);
            $("hardCount").textContent = formatNumber(stats.hard);

        } catch (error) {
            console.error("Statistics error:", error);
        }
    }

    // PARSE TOPICS

    function parseTags(tags) {
        if (!tags) return [];

        try {
            const parsed = typeof tags === "string"
                ? JSON.parse(tags)
                : tags;

            return Array.isArray(parsed)
                ? parsed.filter(tag => typeof tag === "string")
                : [];

        } catch {
            return [];
        }
    }

    // CREATE PROBLEM CARD

    function createProblemCard(problem, index) {
        const card = document.createElement("article");
        card.className = "problem-card";
        card.style.animationDelay = `${Math.min(index * 35, 250)}ms`;

        const info = document.createElement("div");
        info.className = "problem-info";

        const number = document.createElement("div");
        number.className = "problem-number";
        number.textContent = `PROBLEM #${problem.id}`;

        const title = document.createElement("a");
        title.className = "problem-title";
        title.href = `problem.html?id=${encodeURIComponent(problem.id)}`;
        title.textContent = problem.title || "Untitled Problem";

        const meta = document.createElement("div");
        meta.className = "problem-meta";

        const level = (problem.difficulty || "Unknown").toLowerCase();
        const allowedLevels = ["easy", "medium", "hard"];

        const difficulty = document.createElement("span");
        difficulty.className = `difficulty ${
            allowedLevels.includes(level) ? level : "unknown"
        }`;
        difficulty.textContent = problem.difficulty || "Unknown";

        meta.appendChild(difficulty);

        parseTags(problem.tags).slice(0, 3).forEach(tag => {
            const topic = document.createElement("span");
            topic.className = "topic-tag";
            topic.textContent = tag;
            meta.appendChild(topic);
        });

        info.append(number, title, meta);

        const solve = document.createElement("a");
        solve.className = "solve-button";
        solve.href = `problem.html?id=${encodeURIComponent(problem.id)}`;
        solve.appendChild(document.createTextNode("Solve"));

        const arrow = document.createElement("i");
        arrow.setAttribute("data-lucide", "arrow-up-right");
        solve.appendChild(arrow);

        card.append(info, solve);

        return card;
    }

    // DISPLAY QUESTIONS

    function renderProblems(problems) {
        problemList.replaceChildren();

        if (!problems || problems.length === 0) {
            showMessage("No questions found. Try changing your search or filters.");
            return;
        }

        const fragment = document.createDocumentFragment();

        problems.forEach((problem, index) => {
            fragment.appendChild(createProblemCard(problem, index));
        });

        problemList.appendChild(fragment);
        refreshIcons();
    }

    // PAGINATION

    function updatePagination(data) {
        totalPages = Number(data.totalPages || 0);

        const total = Number(data.totalElements || 0);
        const page = Number(data.number || 0);

        $("pageInfo").textContent = totalPages
            ? `Page ${page + 1} of ${totalPages}`
            : "Page 0";

        $("previousPage").disabled = currentPage <= 0;
        $("nextPage").disabled =
            totalPages === 0 || currentPage >= totalPages - 1;

        $("resultCount").textContent =
            `${formatNumber(total)} questions found`;
    }

    // FETCH QUESTIONS

    async function loadProblems() {
        if (activeRequest) {
            activeRequest.abort();
        }

        activeRequest = new AbortController();
        showLoading();

        const params = new URLSearchParams({
            search: searchInput.value.trim(),
            difficulty: difficultyFilter.value,
            topic: topicFilter.value,
            page: currentPage,
            size: PAGE_SIZE
        });

        try {
            const response = await fetch(`${API_URL}?${params}`, {
                signal: activeRequest.signal
            });

            if (!response.ok) {
                throw new Error(`Problems API error: ${response.status}`);
            }

            const data = await response.json();

            renderProblems(data.content || []);
            updatePagination(data);

            $("filterStatus").textContent =
                "Database results updated";

        } catch (error) {
            if (error.name === "AbortError") return;

            console.error("Problems loading error:", error);

            showMessage(
                "Unable to load questions. Check whether Spring Boot is running."
            );

            $("resultCount").textContent = "Loading failed";
        }
    }

    // LIVE SEARCH

    searchInput.addEventListener("input", () => {
        clearTimeout(searchTimer);

        searchTimer = setTimeout(() => {
            currentPage = 0;
            loadProblems();
        }, 400);
    });

    // DIFFICULTY FILTER

    difficultyFilter.addEventListener("change", () => {
        currentPage = 0;
        loadProblems();
    });

    // TOPIC FILTER

    topicFilter.addEventListener("change", () => {
        currentPage = 0;
        loadProblems();
    });

    // RESET FILTERS

    $("resetFilters").addEventListener("click", () => {
        searchInput.value = "";
        difficultyFilter.value = "All";
        topicFilter.value = "All";

        currentPage = 0;
        loadProblems();
    });

    // PREVIOUS PAGE

    $("previousPage").addEventListener("click", () => {
        if (currentPage > 0) {
            currentPage--;
            loadProblems();

            window.scrollTo({
                top: 0,
                behavior: "smooth"
            });
        }
    });

    // NEXT PAGE

    $("nextPage").addEventListener("click", () => {
        if (currentPage < totalPages - 1) {
            currentPage++;
            loadProblems();

            window.scrollTo({
                top: 0,
                behavior: "smooth"
            });
        }
    });

    // MOBILE SIDEBAR

    $("menuToggle").addEventListener("click", () => {
        $("sidebar").classList.toggle("open");
    });

    document.querySelectorAll(".side-link").forEach(link => {
        link.addEventListener("click", () => {
            $("sidebar").classList.remove("open");
        });
    });

    // SEARCH SHORTCUT: CTRL/CMD + K

    document.addEventListener("keydown", event => {
        if (
            (event.metaKey || event.ctrlKey) &&
            event.key.toLowerCase() === "k"
        ) {
            event.preventDefault();
            searchInput.focus();
        }

        if (event.key === "Escape") {
            $("sidebar").classList.remove("open");
        }
    });

    // START PAGE

    refreshIcons();
    loadStats();
    loadProblems();

})();
