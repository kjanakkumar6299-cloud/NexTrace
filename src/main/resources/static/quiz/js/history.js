
"use strict";

const HISTORY_KEY = "memoryverseQuizHistory";

const $ = id => document.getElementById(id);

let historyData = [];
let filteredHistory = [];

document.addEventListener("DOMContentLoaded", initHistory);

function initHistory() {
    importLatestResult();

    historyData = loadHistory();
    filteredHistory = [...historyData];

    renderStats();
    renderAttempts();
    drawChart();

    $("historySearch").addEventListener("input", applyFilters);
    $("difficultyFilter").addEventListener("change", applyFilters);
    $("chartRange").addEventListener("change", drawChart);
    $("clearHistory").addEventListener("click", clearHistory);
}

/* LOAD HISTORY */

function loadHistory() {
    try {
        const data = JSON.parse(localStorage.getItem(HISTORY_KEY) || "[]");
        return Array.isArray(data) ? data : [];
    } catch {
        return [];
    }
}

/* IMPORT RESULT FROM RESULT PAGE */



function importLatestResult() {
    const raw = sessionStorage.getItem("memoryverseQuizResult");

    if (!raw) return;

    try {
        const saved = JSON.parse(raw);
        const result = saved.result || saved;

        const questions = Array.isArray(saved.questions)
            ? saved.questions
            : Array.isArray(result.questions)
                ? result.questions
                : [];

        const review = Array.isArray(result.results)
            ? result.results
            : Array.isArray(saved.review)
                ? saved.review
                : [];

        // Total questions: use first valid positive value
        const total = Number(
            result.totalQuestions ||
            result.total ||
            questions.length ||
            review.length ||
            0
        );

        if (total <= 0) {
            console.warn("Quiz history not saved: total questions is 0.");
            return;
        }

        const correct = Number(
            result.correct ??
            result.correctAnswers ??
            result.score ??
            review.filter(item => item && item.isCorrect === true).length ??
            0
        );

        const score = Number(
            result.percentage ??
            saved.percentage ??
            Math.round((correct / total) * 100)
        );

        const attempt = {
            id: "attempt-" + Date.now(),
            topic: saved.topic || result.topic || saved.quizTitle || "Quiz",
            difficulty: saved.difficulty || result.difficulty || "Easy",
            score: Math.max(0, Math.min(100, score)),
            correct: correct,
            total: total,
            wrong: Math.max(0, total - correct),
            date: new Date().toISOString(),
            questions: questions,
            answers: saved.answers || {},
            review: review
        };

        const data = loadHistory();

        // Prevent importing the same result twice
        const duplicate = data.some(item =>
            item.id === attempt.id ||
            (
                Number(item.total) === attempt.total &&
                Number(item.score) === attempt.score &&
                item.date &&
                Math.abs(
                    Date.now() - new Date(item.date).getTime()
                ) < 60000
            )
        );

        if (!duplicate) {
            data.unshift(attempt);
            localStorage.setItem(
                HISTORY_KEY,
                JSON.stringify(data)
            );
        }

        sessionStorage.setItem(
            "memoryverseQuizResultImported",
            "true"
        );

    } catch (error) {
        console.error("Unable to import quiz result:", error);
    }
}

/* STATISTICS */

function renderStats() {
    const totalAttempts = historyData.length;

    const totalQuestions = historyData.reduce(
        (sum, item) => sum + getTotal(item), 0
    );

    const correct = historyData.reduce(
        (sum, item) => sum + getCorrect(item), 0
    );

    const wrong = Math.max(0, totalQuestions - correct);

    const best = totalAttempts
        ? Math.max(...historyData.map(getScore))
        : 0;

    const average = totalAttempts
        ? Math.round(
            historyData.reduce((sum, item) => sum + getScore(item), 0)
            / totalAttempts
        )
        : 0;

    $("totalAttempts").textContent = totalAttempts;
    $("bestScore").textContent = best + "%";
    $("averageScore").textContent = average + "%";
    $("questionsSolved").textContent = totalQuestions;

    $("correctAnswers").textContent = correct;
    $("wrongAnswers").textContent = wrong;
    $("totalQuestions").textContent = totalQuestions;
    $("ringScore").textContent = average + "%";

    $("scoreRing").style.background =
        `conic-gradient(
            from -45deg,
            #42d9ff,
            #694aff,
            #d54bff ${average}%,
            #20264f ${average + 1}%,
            #20264f
        )`;
}

/* ATTEMPTS LIST */

function renderAttempts() {
    const list = $("historyList");
    list.innerHTML = "";

    $("historyEmpty").hidden = historyData.length > 0;
    $("noResults").hidden =
        filteredHistory.length > 0 || historyData.length === 0;

    filteredHistory.forEach((attempt, index) => {
        const score = getScore(attempt);
        const total = getTotal(attempt);
        const correct = getCorrect(attempt);
        const topic = getTopic(attempt);
        const difficulty = getDifficulty(attempt);
        const theme = scoreTheme(score);

        const card = document.createElement("article");
        card.className = "history-card";

        card.style.setProperty("--attempt-accent", theme.accent);
        card.style.setProperty("--attempt-glow", theme.glow);
        card.style.setProperty("--score-width", score + "%");
        card.style.setProperty("--score-color", theme.bar);

        card.innerHTML = `
            <div class="history-main">
                <div class="history-icon">${topicIcon(topic)}</div>

                <div class="history-info">
                    <h3>${escapeHTML(topic)}</h3>

                    <div class="history-meta">
                        <span class="history-date">${escapeHTML(formatDate(attempt.date))}</span>
                        <span class="history-count">${total} Questions</span>
                    </div>
                </div>
            </div>

            <span class="difficulty-tag ${difficulty.toLowerCase()}">
                ${escapeHTML(difficulty)}
            </span>

            <div class="attempt-score">
                <strong>${correct} / ${total}</strong>
                <span>${score}%</span>
            </div>

            <div class="score-progress">
                <span></span>
            </div>

            <div class="history-actions">
                <button class="action-btn review-btn" data-action="review">
                    <span>◎</span> Review
                </button>

                <button class="action-btn retry-btn" data-action="retry">
                    <span>⟳</span> Retry
                </button>
            </div>
        `;

        card.querySelector('[data-action="review"]').addEventListener(
            "click", () => reviewAttempt(attempt)
        );

        card.querySelector('[data-action="retry"]').addEventListener(
            "click", () => retryAttempt(attempt)
        );

        list.appendChild(card);
    });
}

/* SEARCH AND FILTER */

function applyFilters() {
    const query = $("historySearch").value.trim().toLowerCase();
    const difficulty = $("difficultyFilter").value.toLowerCase();

    filteredHistory = historyData.filter(attempt => {
        const topicMatch = getTopic(attempt).toLowerCase().includes(query);

        const difficultyMatch =
            difficulty === "all" ||
            getDifficulty(attempt).toLowerCase() === difficulty;

        return topicMatch && difficultyMatch;
    });

    renderAttempts();
}

/* GRAPH */

function drawChart() {
    const area = $("chartArea");
    const line = $("chartLine");
    const pointsGroup = $("chartPoints");
    const labels = $("chartLabels");

    let attempts = [...historyData].reverse();

    const range = $("chartRange").value;

    if (range !== "all") {
        attempts = attempts.slice(-Number(range));
    }

    const scores = attempts.map(getScore);

    pointsGroup.innerHTML = "";
    labels.innerHTML = "";

    if (!scores.length) {
        area.setAttribute("d", "");
        line.setAttribute("d", "");
        return;
    }

    const width = 700;
    const height = 170;
    const padding = 20;

    const usableWidth = width - padding * 2;
    const usableHeight = height - padding * 2;

    const coords = scores.map((score, index) => {
        const x = scores.length === 1
            ? width / 2
            : padding + index / (scores.length - 1) * usableWidth;

        const y = height - padding - score / 100 * usableHeight;

        return { x, y, score };
    });

    const path = coords.map((point, index) =>
        `${index === 0 ? "M" : "L"} ${point.x} ${point.y}`
    ).join(" ");

    const last = coords[coords.length - 1];
    const first = coords[0];

    const areaPath = path +
        ` L ${last.x} ${height - padding}` +
        ` L ${first.x} ${height - padding} Z`;

    line.setAttribute("d", path);
    area.setAttribute("d", areaPath);

    coords.forEach((point, index) => {
        const circle = document.createElementNS(
            "http://www.w3.org/2000/svg", "circle"
        );

        circle.setAttribute("cx", point.x);
        circle.setAttribute("cy", point.y);
        circle.setAttribute("r", "5");
        circle.setAttribute("class", "chart-point");

        const title = document.createElementNS(
            "http://www.w3.org/2000/svg", "title"
        );

        title.textContent = `Attempt ${index + 1}: ${point.score}%`;
        circle.appendChild(title);
        pointsGroup.appendChild(circle);

        const label = document.createElement("span");
        label.textContent = "#" + (index + 1);
        labels.appendChild(label);
    });
}

/* REVIEW */

function reviewAttempt(attempt) {
    sessionStorage.setItem(
        "memoryverseQuizResult",
        JSON.stringify({
            result: {
                score: getScore(attempt),
                correct: getCorrect(attempt),
                totalQuestions: getTotal(attempt),
                results: attempt.review || []
            },
            questions: attempt.questions || [],
            answers: attempt.answers || {},
            topic: getTopic(attempt),
            difficulty: getDifficulty(attempt)
        })
    );

    sessionStorage.removeItem("memoryverseQuizResultImported");

    window.location.href = "/quiz/result.html";
}

/* RETRY */

function retryAttempt(attempt) {
    sessionStorage.setItem(
        "memoryverseQuizRetry",
        JSON.stringify({
            topic: getTopic(attempt),
            difficulty: getDifficulty(attempt),
            questions: attempt.questions || []
        })
    );

    window.location.href = "/quiz/quiz.html";
}

/* CLEAR */

function clearHistory() {
    if (!historyData.length) {
        alert("Quiz history is already empty.");
        return;
    }

    if (!confirm("Are you sure you want to clear all quiz history?")) {
        return;
    }

    localStorage.removeItem(HISTORY_KEY);

    historyData = [];
    filteredHistory = [];

    renderStats();
    renderAttempts();
    drawChart();
}

/* HELPERS */

function getScore(item) {
    return Math.round(Math.max(0, Math.min(100, Number(
        item.score ?? item.percentage ?? item.percent ?? 0
    ))));
}

function getTotal(item) {
    return Number(
        item.total ??
        item.totalQuestions ??
        item.questions?.length ??
        item.review?.length ??
        0
    );
}

function getCorrect(item) {
    if (item.correct !== undefined) return Number(item.correct);
    if (item.correctAnswers !== undefined) return Number(item.correctAnswers);

    if (Array.isArray(item.review)) {
        return item.review.filter(answer => answer?.isCorrect === true).length;
    }

    return Math.round(getTotal(item) * getScore(item) / 100);
}

function getTopic(item) {
    return String(
        item.topic || item.title || item.quizTitle || item.subject || "Quiz"
    );
}

function getDifficulty(item) {
    const value = String(item.difficulty || "Easy").toLowerCase();

    if (value === "medium" || value === "moderate") return "Medium";
    if (value === "hard" || value === "difficult") return "Hard";

    return "Easy";
}

function scoreTheme(score) {
    if (score >= 80) {
        return {
            accent: "#37efb0",
            glow: "#37efb033",
            bar: "linear-gradient(90deg, #2bdcaa, #42e7bc)"
        };
    }

    if (score >= 60) {
        return {
            accent: "#b65cff",
            glow: "#b65cff33",
            bar: "linear-gradient(90deg, #d8bd55, #ffa83e)"
        };
    }

    return {
        accent: "#ffbf55",
        glow: "#ffbf5533",
        bar: "linear-gradient(90deg, #ff6d9c, #ff477f)"
    };
}

function topicIcon(topic) {
    const value = topic.toLowerCase();

    if (value.includes("java")) return "☕";
    if (value.includes("python")) return "🐍";
    if (value.includes("html")) return "🌐";
    if (value.includes("css")) return "🎨";
    if (value.includes("javascript") || value.includes("js")) return "🟨";
    if (value.includes("sql") || value.includes("database")) return "🗄️";
    if (value.includes("c++")) return "➕";

    return "📘";
}

function formatDate(value) {
    if (!value) return "Date unavailable";

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
        return "Date unavailable";
    }

    return date.toLocaleString("en-IN", {
        month: "short",
        day: "numeric",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit"
    });
}

function escapeHTML(value) {
    return String(value).replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    }[char]));
}
