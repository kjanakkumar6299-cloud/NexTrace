"use strict";

/* =========================================
   MEMORYVERSE 2 - QUIZ ARENA
   Backend: Spring Boot port 8090
   ========================================= */

const QUIZ_API_BASE = "http://localhost:8090";

function quizApiUrl(path) {
    return `${QUIZ_API_BASE}${path}`;
}

/* =========================================
   LANGUAGE DATA
   ========================================= */

const languages = [
    {
        name: "Java",
        icon: "☕",
        tag: "OOP",
        category: "programming",
        color: "#ff9b5e",
        description: "Master classes, objects, loops and Java fundamentals."
    },
    {
        name: "Python",
        icon: "Py",
        tag: "BEGINNER",
        category: "programming",
        color: "#68bfff",
        description: "Practice Python syntax, data types and logic."
    },
    {
        name: "C Programming",
        icon: "C",
        tag: "SYSTEM",
        category: "programming",
        color: "#78aaff",
        description: "Explore pointers, memory and C fundamentals."
    },
    {
        name: "C++",
        icon: "C++",
        tag: "OOP",
        category: "programming",
        color: "#8b9dff",
        description: "Test your knowledge of C++ and object-oriented code."
    },
    {
        name: "JavaScript",
        icon: "JS",
        tag: "WEB",
        category: "web",
        color: "#f7df65",
        description: "Challenge yourself with modern JavaScript concepts."
    },
    {
        name: "TypeScript",
        icon: "TS",
        tag: "WEB",
        category: "web",
        color: "#70aaff",
        description: "Practice types, interfaces and TypeScript logic."
    },
    {
        name: "D",
        icon: "D",
        tag: "SYSTEM",
        category: "programming",
        color: "#ff8a9e",
        description: "Explore D language syntax and programming concepts."
    },
    {
        name: "Fortran",
        icon: "F",
        tag: "SCIENCE",
        category: "programming",
        color: "#a99aff",
        description: "Test your knowledge of Fortran fundamentals."
    },
    {
        name: "SQL",
        icon: "DB",
        tag: "DATABASE",
        category: "database",
        color: "#63e6be",
        description: "Practice queries, tables and database concepts."
    },
    {
        name: "HTML",
        icon: "5",
        tag: "WEB",
        category: "web",
        color: "#ff8e69",
        description: "Learn elements, attributes and page structure."
    },
    {
        name: "CSS",
        icon: "3",
        tag: "WEB",
        category: "web",
        color: "#8d9aff",
        description: "Test layouts, selectors and responsive design."
    },
    {
        name: "PHP",
        icon: "PHP",
        tag: "BACKEND",
        category: "programming",
        color: "#b8a1ff",
        description: "Practice PHP syntax and server-side basics."
    },
    {
        name: "C#",
        icon: "C#",
        tag: "OOP",
        category: "programming",
        color: "#b78aff",
        description: "Explore C# types, classes and .NET concepts."
    },
    {
        name: "Spring Boot",
        icon: "SB",
        tag: "BACKEND",
        category: "programming",
        color: "#8bdb8c",
        description: "Test Spring Boot and REST API fundamentals."
    },
    {
        name: "DSA",
        icon: "⌘",
        tag: "LOGIC",
        category: "concepts",
        color: "#59e6ff",
        description: "Improve your problem-solving and algorithm skills."
    },
    {
        name: "Programming Basics",
        icon: "</>",
        tag: "CORE",
        category: "concepts",
        color: "#ff75d4",
        description: "Practice variables, loops, conditions and logic."
    }
];

/* =========================================
   DOM ELEMENTS
   ========================================= */

const languageGrid = document.getElementById("languageGrid");
const languageSearch = document.getElementById("languageSearch");
const filterList = document.getElementById("filterList");
const visibleCount = document.getElementById("visibleCount");
const emptyState = document.getElementById("emptyState");

const quizModal = document.getElementById("quizModal");
const quizSetup = document.getElementById("quizSetup");
const quizPlay = document.getElementById("quizPlay");
const quizResult = document.getElementById("quizResult");

const selectedIcon = document.getElementById("selectedIcon");
const quizTitle = document.getElementById("quizTitle");
const difficultySelect = document.getElementById("difficultySelect");
const questionCount = document.getElementById("questionCount");

const startQuizBtn = document.getElementById("startQuizBtn");
const closeModal = document.getElementById("closeModal");
const nextQuestionBtn = document.getElementById("nextQuestionBtn");
const retryQuizBtn = document.getElementById("retryQuizBtn");
const backToLanguagesBtn = document.getElementById("backToLanguagesBtn");

const quizLanguageLabel = document.getElementById("quizLanguageLabel");
const quizTimer = document.getElementById("quizTimer");
const quizProgress = document.getElementById("quizProgress");
const questionNumber = document.getElementById("questionNumber");
const questionDifficulty = document.getElementById("questionDifficulty");
const questionText = document.getElementById("questionText");
const answerList = document.getElementById("answerList");
const quizScore = document.getElementById("quizScore");
const toast = document.getElementById("toast");

/* =========================================
   STATE
   ========================================= */

let activeFilter = "all";
let selectedLanguage = null;

let currentQuestions = [];
let currentQuestionIndex = 0;
let userAnswers = [];

let score = 0;
let answered = false;
let quizSubmitted = false;

let secondsLeft = 30;
let timerInterval = null;
let toastTimeout = null;

/* =========================================
   SAFE HTML
   ========================================= */

function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, character => {
        const map = {
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#039;"
        };

        return map[character];
    });
}

/* =========================================
   LANGUAGE CARDS
   ========================================= */

function renderLanguages() {
    if (!languageGrid || !languageSearch) return;

    const searchValue = languageSearch.value
        .trim()
        .toLowerCase();

    const filtered = languages.filter(language => {
        const matchesSearch =
            language.name.toLowerCase().includes(searchValue) ||
            language.description.toLowerCase().includes(searchValue) ||
            language.tag.toLowerCase().includes(searchValue);

        const matchesFilter =
            activeFilter === "all" ||
            language.category === activeFilter;

        return matchesSearch && matchesFilter;
    });

    languageGrid.innerHTML = "";

    filtered.forEach((language, index) => {
        const card = document.createElement("article");

        card.className = "language-card";
        card.tabIndex = 0;
        card.setAttribute("role", "button");
        card.setAttribute(
            "aria-label",
            `Start ${language.name} quiz`
        );

        card.style.setProperty(
            "--card-color",
            language.color
        );

        card.style.animationDelay =
            `${Math.min(index * 45, 350)}ms`;

        card.innerHTML = `
            <div class="card-top">
                <div class="language-icon">
                    ${escapeHTML(language.icon)}
                </div>

                <span class="card-tag">
                    ${escapeHTML(language.tag)}
                </span>
            </div>

            <h3>${escapeHTML(language.name)}</h3>

            <p>${escapeHTML(language.description)}</p>

            <div class="card-bottom">
                <span>START CHALLENGE</span>
                <span class="card-arrow">↗</span>
            </div>
        `;

        card.addEventListener("click", () => {
            openQuizSetup(language);
        });

        card.addEventListener("keydown", event => {
            if (event.key === "Enter" || event.key === " ") {
                event.preventDefault();
                openQuizSetup(language);
            }
        });

        languageGrid.appendChild(card);
    });

    if (visibleCount) {
        visibleCount.textContent = filtered.length;
    }

    if (emptyState) {
        emptyState.classList.toggle(
            "hidden",
            filtered.length > 0
        );
    }

    enableCardTilt();
}

/* =========================================
   SEARCH AND FILTER
   ========================================= */

if (languageSearch) {
    languageSearch.addEventListener("input", renderLanguages);
}

if (filterList) {
    filterList.addEventListener("click", event => {
        const button = event.target.closest(".filter-chip");

        if (!button) return;

        activeFilter = button.dataset.filter || "all";

        document.querySelectorAll(".filter-chip").forEach(chip => {
            chip.classList.toggle(
                "active",
                chip === button
            );
        });

        renderLanguages();
    });
}

const exploreBtn = document.getElementById("exploreBtn");

if (exploreBtn) {
    exploreBtn.addEventListener("click", () => {
        document.getElementById("languages")?.scrollIntoView({
            behavior: "smooth"
        });
    });
}

/* =========================================
   KEYBOARD SHORTCUTS
   ========================================= */

document.addEventListener("keydown", event => {
    const searchShortcut =
        (event.metaKey || event.ctrlKey) &&
        event.key.toLowerCase() === "k";

    if (searchShortcut && languageSearch) {
        event.preventDefault();
        languageSearch.focus();
        languageSearch.select();
    }

    if (
        event.key === "Escape" &&
        quizModal &&
        !quizModal.classList.contains("hidden")
    ) {
        closeQuizModal();
    }
});

/* =========================================
   QUIZ SETUP
   ========================================= */

function openQuizSetup(language) {
    selectedLanguage = language;

    if (selectedIcon) {
        selectedIcon.textContent = language.icon;
        selectedIcon.style.color = language.color;
        selectedIcon.style.borderColor =
            `${language.color}55`;
        selectedIcon.style.background =
            `${language.color}15`;
    }

    if (quizTitle) {
        quizTitle.textContent = `${language.name} Quiz`;
    }

    quizSetup?.classList.remove("hidden");
    quizPlay?.classList.add("hidden");
    quizResult?.classList.add("hidden");

    quizModal?.classList.remove("hidden");
    document.body.style.overflow = "hidden";
}

function closeQuizModal() {
    stopTimer();

    quizModal?.classList.add("hidden");
    document.body.style.overflow = "";
}

if (closeModal) {
    closeModal.addEventListener("click", closeQuizModal);
}

if (quizModal) {
    quizModal.addEventListener("click", event => {
        if (event.target === quizModal) {
            closeQuizModal();
        }
    });
}

/* =========================================
   START QUIZ
   GET QUESTIONS FROM SPRING BOOT
   ========================================= */

if (startQuizBtn) {
    startQuizBtn.addEventListener("click", startQuiz);
}

async function startQuiz() {
    if (!selectedLanguage) {
        showToast("Please select a language first.");
        return;
    }

    const requestedCount = Math.min(
        50,
        Math.max(
            1,
            Number(questionCount?.value) || 10
        )
    );

    const language = selectedLanguage.name;
    const difficulty = difficultySelect?.value || "Easy";

    if (startQuizBtn) {
        startQuizBtn.disabled = true;
    }

    showToast("Loading questions from database...");

    try {
        const params = new URLSearchParams({
            language: language,
            difficulty: difficulty,
            limit: String(requestedCount)
        });

        const url = quizApiUrl(
            `/api/quiz/questions?${params.toString()}`
        );

        const response = await fetch(url, {
            method: "GET",
            headers: {
                "Accept": "application/json"
            },
            cache: "no-store"
        });

        if (!response.ok) {
            let message = "Unable to load quiz questions.";

            try {
                const errorData = await response.json();

                if (errorData.message) {
                    message = errorData.message;
                }
            } catch (_) {
                // Response was not JSON.
            }

            throw new Error(message);
        }

        const data = await response.json();

        if (!Array.isArray(data) || data.length === 0) {
            showToast(
                `No ${difficulty} questions available for ${language}.`
            );
            return;
        }

        currentQuestions = shuffleArray(data).map(item => ({
            id: item.id,
            q: item.question,
            options: [
                item.optionA,
                item.optionB,
                item.optionC,
                item.optionD
            ]
        }));

        currentQuestionIndex = 0;

        userAnswers = new Array(
            currentQuestions.length
        ).fill("");

        score = 0;
        answered = false;
        quizSubmitted = false;

        quizSetup?.classList.add("hidden");
        quizResult?.classList.add("hidden");
        quizPlay?.classList.remove("hidden");

        if (quizLanguageLabel) {
            quizLanguageLabel.textContent =
                language.toUpperCase();
        }

        if (currentQuestions.length < requestedCount) {
            showToast(
                `Loaded ${currentQuestions.length} available questions.`
            );
        }

        renderQuestion();

    } catch (error) {
        console.error("Quiz load error:", error);

        showToast(
            error.message ||
            "Could not connect to quiz server."
        );

    } finally {
        if (startQuizBtn) {
            startQuizBtn.disabled = false;
        }
    }
}

/* =========================================
   RENDER QUESTION
   ========================================= */

function renderQuestion() {
    stopTimer();

    if (
        currentQuestionIndex >=
        currentQuestions.length
    ) {
        showResult();
        return;
    }

    answered = false;

    const question =
        currentQuestions[currentQuestionIndex];

    if (questionNumber) {
        questionNumber.textContent =
            `QUESTION ${currentQuestionIndex + 1} / ${currentQuestions.length}`;
    }

    if (questionDifficulty) {
        questionDifficulty.textContent =
            (difficultySelect?.value || "Easy").toUpperCase();
    }

    if (questionText) {
        questionText.textContent = question.q;
    }

    if (quizScore) {
        quizScore.textContent =
            `Answered: ${userAnswers.filter(Boolean).length}`;
    }

    const progress =
        (currentQuestionIndex /
            currentQuestions.length) * 100;

    if (quizProgress) {
        quizProgress.style.width = `${progress}%`;
    }

    if (!answerList) return;

    answerList.innerHTML = "";

    if (nextQuestionBtn) {
        nextQuestionBtn.disabled = true;

        nextQuestionBtn.innerHTML =
            currentQuestionIndex ===
            currentQuestions.length - 1
                ? 'Submit Quiz <span>→</span>'
                : 'Next Question <span>→</span>';
    }

    const letters = ["A", "B", "C", "D"];

    question.options.forEach((option, index) => {
        const button = document.createElement("button");

        button.className = "answer-option";
        button.type = "button";

        button.innerHTML = `
            <span class="answer-letter">
                ${letters[index]}
            </span>

            <span>${escapeHTML(option)}</span>
        `;

        button.addEventListener("click", () => {
            chooseAnswer(index);
        });

        answerList.appendChild(button);
    });

    startTimer();
}

/* =========================================
   SELECT ANSWER
   ========================================= */

function chooseAnswer(selectedIndex) {
    if (answered) return;

    if (
        selectedIndex < 0 ||
        selectedIndex > 3
    ) {
        return;
    }

    answered = true;
    stopTimer();

    const letters = ["A", "B", "C", "D"];

    userAnswers[currentQuestionIndex] =
        letters[selectedIndex];

    const options =
        answerList.querySelectorAll(".answer-option");

    options.forEach((button, index) => {
        button.disabled = true;

        if (index === selectedIndex) {
            button.classList.add("selected");
        }
    });

    if (quizScore) {
        quizScore.textContent =
            `Answered: ${userAnswers.filter(Boolean).length}`;
    }

    showToast("Answer selected.");

    if (nextQuestionBtn) {
        nextQuestionBtn.disabled = false;
    }
}

/* =========================================
   NEXT QUESTION
   ========================================= */

if (nextQuestionBtn) {
    nextQuestionBtn.addEventListener("click", () => {
        if (!answered) return;

        currentQuestionIndex++;
        renderQuestion();
    });
}

/* =========================================
   TIMER
   ========================================= */

function startTimer() {
    stopTimer();

    secondsLeft = 30;
    updateTimerDisplay();

    timerInterval = setInterval(() => {
        secondsLeft--;

        updateTimerDisplay();

        if (secondsLeft <= 0) {
            stopTimer();
            handleTimeUp();
        }
    }, 1000);
}

function stopTimer() {
    if (timerInterval !== null) {
        clearInterval(timerInterval);
        timerInterval = null;
    }
}

function updateTimerDisplay() {
    const formatted =
        String(secondsLeft).padStart(2, "0");

    if (quizTimer) {
        quizTimer.textContent = `⏱ 00:${formatted}`;

        quizTimer.classList.toggle(
            "timer-danger",
            secondsLeft <= 8
        );
    }
}

function handleTimeUp() {
    if (answered) return;

    answered = true;
    userAnswers[currentQuestionIndex] = "";

    const options =
        answerList.querySelectorAll(".answer-option");

    options.forEach(button => {
        button.disabled = true;
    });

    showToast("Time's up! No answer selected.");

    if (nextQuestionBtn) {
        nextQuestionBtn.disabled = false;

        nextQuestionBtn.innerHTML =
            currentQuestionIndex ===
            currentQuestions.length - 1
                ? 'Submit Quiz <span>→</span>'
                : 'Next Question <span>→</span>';
    }
}

/* =========================================
   SUBMIT QUIZ TO BACKEND
   ========================================= */

async function showResult() {
    stopTimer();

    if (quizSubmitted) return;

    quizSubmitted = true;

    quizPlay?.classList.add("hidden");
    quizResult?.classList.remove("hidden");

    const total = currentQuestions.length;

    setText("resultPercent", "…");
    setText("resultCorrect", "…");
    setText("resultWrong", "…");
    setText("resultTotal", total);

    const resultTitle =
        document.getElementById("resultTitle");

    const resultMessage =
        document.getElementById("resultMessage");

    if (resultTitle) {
        resultTitle.textContent =
            "Checking your answers...";
    }

    if (resultMessage) {
        resultMessage.textContent =
            "Your score is being calculated securely.";
    }

    if (quizProgress) {
        quizProgress.style.width = "100%";
    }

    try {
        const answers = currentQuestions.map(
            (question, index) => ({
                questionId: question.id,
                selectedOption: userAnswers[index] || ""
            })
        );

        const response = await fetch(
            quizApiUrl("/api/quiz/submit"),
            {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    "Accept": "application/json"
                },
                body: JSON.stringify({
                    answers: answers
                })
            }
        );

        if (!response.ok) {
            let message = "Could not submit your answers.";

            try {
                const errorData = await response.json();

                if (errorData.message) {
                    message = errorData.message;
                }
            } catch (_) {
                // Response was not JSON.
            }

            throw new Error(message);
        }

        const result = await response.json();

        score = Number(result.score) || 0;

        const resultTotal =
            Number(result.total) || total;

        const percentage =
            Number(result.percentage) || 0;

        const wrong = resultTotal - score;

        setText(
            "resultPercent",
            `${Math.round(percentage)}%`
        );

        setText("resultCorrect", score);
        setText("resultWrong", wrong);
        setText("resultTotal", resultTotal);

        if (resultTitle && resultMessage) {
            if (percentage >= 80) {
                resultTitle.textContent =
                    "Code Master!";

                resultMessage.textContent =
                    "Excellent performance. Keep pushing your coding skills!";

            } else if (percentage >= 50) {
                resultTitle.textContent =
                    "Good Progress!";

                resultMessage.textContent =
                    "You're getting better. Practice a little more and level up!";

            } else {
                resultTitle.textContent =
                    "Keep Practicing!";

                resultMessage.textContent =
                    "Every challenge makes you stronger. Try again and improve your score!";
            }
        }

        // Naye quiz result ke liye import flag reset karo
        sessionStorage.removeItem("memoryverseQuizResultImported");

// Existing result save code
        sessionStorage.setItem("memoryverseQuizResult", JSON.stringify({
            result: result,
            questions: currentQuestions,
            answers: userAnswers
        }));

        window.location.href = "/quiz/result.html";
        return;

    } catch (error) {
        console.error("Quiz submit error:", error);

        if (resultTitle) {
            resultTitle.textContent =
                "Result unavailable";
        }

        if (resultMessage) {
            resultMessage.textContent =
                `${error.message || "Unable to connect to the quiz server."} Please check your connection and try again.`;
        }

        setText("resultPercent", "—");
        setText("resultCorrect", "—");
        setText("resultWrong", "—");

        renderAnswerReview([]);
    }
}

/* =========================================
   ANSWER REVIEW
   ========================================= */

function renderAnswerReview(results) {
    let review =
        document.getElementById("quizAnswerReview");

    if (!review) {
        review = document.createElement("div");

        review.id = "quizAnswerReview";
        review.className = "quiz-answer-review";

        quizResult?.appendChild(review);
    }

    if (!review) return;

    review.innerHTML = "";

    const heading = document.createElement("h3");
    heading.textContent = "Answer Review";

    review.appendChild(heading);

    if (!results.length) {
        const message = document.createElement("p");

        message.textContent =
            "Answer review is not available.";

        review.appendChild(message);
        return;
    }

    results.forEach((item, index) => {
        const question = currentQuestions.find(
            q => String(q.id) === String(item.questionId)
        );

        const card = document.createElement("article");
        card.className = "quiz-review-item";

        const title = document.createElement("h4");

        title.textContent =
            `${index + 1}. ${question ? question.q : "Question"}`;

        card.appendChild(title);

        const selected = document.createElement("p");

        selected.textContent =
            `Your answer: ${item.selectedOption || "Not answered"}`;

        card.appendChild(selected);

        const correct = document.createElement("p");

        correct.textContent =
            `Correct answer: ${item.correctOption}`;

        card.appendChild(correct);

        const status = document.createElement("p");

        status.textContent =
            item.correct ? "Correct" : "Incorrect";

        status.className =
            item.correct
                ? "review-correct"
                : "review-wrong";

        card.appendChild(status);

        if (item.explanation) {
            const explanation =
                document.createElement("p");

            explanation.textContent =
                `Explanation: ${item.explanation}`;

            card.appendChild(explanation);
        }

        review.appendChild(card);
    });
}

/* =========================================
   RETRY QUIZ
   ========================================= */

if (retryQuizBtn) {
    retryQuizBtn.addEventListener("click", () => {
        startQuiz();
    });
}

/* =========================================
   BACK TO LANGUAGES
   ========================================= */

if (backToLanguagesBtn) {
    backToLanguagesBtn.addEventListener("click", () => {
        closeQuizModal();

        document.getElementById("languages")?.scrollIntoView({
            behavior: "smooth"
        });
    });
}

/* =========================================
   UTILITY FUNCTIONS
   ========================================= */

function setText(id, value) {
    const element = document.getElementById(id);

    if (element) {
        element.textContent = value;
    }
}

function shuffleArray(array) {
    const result = [...array];

    for (let i = result.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));

        [result[i], result[j]] =
            [result[j], result[i]];
    }

    return result;
}

function showToast(message) {
    if (!toast) {
        console.info("Quiz:", message);
        return;
    }

    toast.textContent = message;
    toast.classList.add("show");

    clearTimeout(toastTimeout);

    toastTimeout = setTimeout(() => {
        toast.classList.remove("show");
    }, 2200);
}

/* =========================================
   3D CARD TILT
   ========================================= */

function enableCardTilt() {
    const cards =
        document.querySelectorAll(".language-card");

    const canHover = window.matchMedia(
        "(hover: hover) and (pointer: fine)"
    ).matches;

    if (!canHover) return;

    cards.forEach(card => {
        card.addEventListener("mousemove", event => {
            const rect =
                card.getBoundingClientRect();

            const x = event.clientX - rect.left;
            const y = event.clientY - rect.top;

            const centerX = rect.width / 2;
            const centerY = rect.height / 2;

            const rotateY =
                ((x - centerX) / centerX) * 7;

            const rotateX =
                ((centerY - y) / centerY) * 7;

            card.style.transform =
                `perspective(900px) rotateX(${rotateX}deg) rotateY(${rotateY}deg) translateY(-4px)`;
        });

        card.addEventListener("mouseleave", () => {
            card.style.transform = "";
        });
    });
}

/* =========================================
   HERO 3D PARALLAX
   ========================================= */

const visualCard =
    document.getElementById("visualCard");

const heroVisual =
    document.querySelector(".hero-visual");

const canUseParallax = window.matchMedia(
    "(hover: hover) and (pointer: fine)"
).matches;

if (canUseParallax && visualCard && heroVisual) {
    heroVisual.addEventListener("mousemove", event => {
        const rect =
            event.currentTarget.getBoundingClientRect();

        const x =
            (event.clientX - rect.left) /
            rect.width - 0.5;

        const y =
            (event.clientY - rect.top) /
            rect.height - 0.5;

        visualCard.style.transform =
            `rotateY(${-12 + x * 18}deg) rotateX(${8 - y * 14}deg)`;
    });

    heroVisual.addEventListener("mouseleave", () => {
        visualCard.style.transform = "";
    });
}

/* =========================================
   FLOATING PARTICLES
   ========================================= */

function createParticles() {
    const container =
        document.getElementById("particles");

    if (!container) return;

    const particleCount =
        window.innerWidth < 600 ? 18 : 35;

    container.innerHTML = "";

    for (let i = 0; i < particleCount; i++) {
        const particle =
            document.createElement("span");

        particle.className = "particle";

        particle.style.left =
            `${Math.random() * 100}%`;

        particle.style.top =
            `${Math.random() * 100}%`;

        particle.style.animationDuration =
            `${8 + Math.random() * 14}s`;

        particle.style.animationDelay =
            `${Math.random() * -20}s`;

        const size =
            1 + Math.random() * 3;

        particle.style.width = `${size}px`;
        particle.style.height = `${size}px`;

        container.appendChild(particle);
    }
}

/* =========================================
   INITIALIZE PAGE
   ========================================= */

setText("year", new Date().getFullYear());
setText("languageCount", `${languages.length}+`);

renderLanguages();
enableCardTilt();
createParticles();