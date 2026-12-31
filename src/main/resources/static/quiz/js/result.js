
(() => {
    "use strict";

    const $ = (id) => document.getElementById(id);

    const STORAGE_KEY = "memoryverseQuizResult";

    /*
      Expected saved data from quiz.js:

      sessionStorage.setItem(STORAGE_KEY, JSON.stringify({
          result: result,
          questions: currentQuestions,
          answers: userAnswers
      }));
    */

    let savedData = null;

    try {
        savedData = JSON.parse(
            sessionStorage.getItem(STORAGE_KEY) || "null"
        );
    } catch (error) {
        console.warn("Unable to read quiz result.", error);
    }

    /*
      Sample data is used only when no quiz result
      has been saved yet. This lets you preview the UI.
    */

    const sampleQuestions = [
        {
            id: 1,
            question: "Which data structure does NOT allow duplicate elements?",
            options: [
                "Array",
                "Linked List",
                "HashSet",
                "ArrayList"
            ],
            selected: "C",
            correct: "C",
            explanation:
                "HashSet does not store duplicate elements. It ensures all elements are unique."
        },
        {
            id: 2,
            question: "Which keyword is used for class inheritance in Java?",
            options: [
                "implements",
                "extends",
                "inherits",
                "super"
            ],
            selected: "A",
            correct: "B",
            explanation:
                "The extends keyword is used for class inheritance in Java."
        },
        {
            id: 3,
            question: "Which method is the entry point of a Java program?",
            options: [
                "start()",
                "run()",
                "main()",
                "init()"
            ],
            selected: "C",
            correct: "C",
            explanation:
                "The main method is the standard entry point of a Java application."
        },
        {
            id: 4,
            question: "Which language is primarily used for styling web pages?",
            options: [
                "HTML",
                "CSS",
                "Java",
                "SQL"
            ],
            selected: "B",
            correct: "B",
            explanation:
                "CSS is used to style and layout HTML web pages."
        },
        {
            id: 5,
            question: "Which keyword creates an object in Java?",
            options: [
                "class",
                "new",
                "this",
                "object"
            ],
            selected: "B",
            correct: "B",
            explanation:
                "The new keyword creates an object and allocates memory for it."
        },
        {
            id: 6,
            question: "Which data type stores true or false?",
            options: [
                "int",
                "char",
                "boolean",
                "String"
            ],
            selected: "C",
            correct: "C",
            explanation:
                "The boolean data type stores either true or false."
        },
        {
            id: 7,
            question: "Which SQL command retrieves data?",
            options: [
                "INSERT",
                "UPDATE",
                "SELECT",
                "DELETE"
            ],
            selected: "C",
            correct: "C",
            explanation:
                "SELECT is used to retrieve records from a database table."
        },
        {
            id: 8,
            question: "Which loop executes while a condition is true?",
            options: [
                "while",
                "switch",
                "break",
                "return"
            ],
            selected: "A",
            correct: "A",
            explanation:
                "The while loop repeatedly executes its block while the condition is true."
        },
        {
            id: 9,
            question: "Which collection stores key-value pairs in Java?",
            options: [
                "ArrayList",
                "HashMap",
                "HashSet",
                "Stack"
            ],
            selected: "B",
            correct: "B",
            explanation:
                "HashMap stores data as key-value pairs."
        },
        {
            id: 10,
            question: "Which HTML tag creates a hyperlink?",
            options: [
                "<p>",
                "<div>",
                "<a>",
                "<h1>"
            ],
            selected: "C",
            correct: "C",
            explanation:
                "The anchor tag <a> is used to create hyperlinks."
        }
    ];

    const apiResult = savedData?.result || savedData?.response || savedData || {};

    const sourceQuestions =
        Array.isArray(savedData?.questions)
            ? savedData.questions
            : Array.isArray(apiResult?.questions)
                ? apiResult.questions
                : [];

    const sourceReview =
        Array.isArray(apiResult?.results)
            ? apiResult.results
            : Array.isArray(apiResult?.review)
                ? apiResult.review
                : Array.isArray(savedData?.results)
                    ? savedData.results
                    : [];

    const answerStore =
        savedData?.answers ??
        apiResult?.answers ??
        {};

    function getValue(object, keys, fallback = "") {
        for (const key of keys) {
            if (
                object &&
                object[key] !== undefined &&
                object[key] !== null &&
                object[key] !== ""
            ) {
                return object[key];
            }
        }

        return fallback;
    }

    function normalizeLetter(value) {
        if (value === undefined || value === null || value === "") {
            return "";
        }

        const text = String(value).trim();

        const match = text.match(
            /^(?:option\s*)?([A-D])(?:[.)\s:]|$)/i
        );

        if (match) {
            return match[1].toUpperCase();
        }

        return text.toUpperCase();
    }

    function getStoredAnswer(question, index) {
        const id = getValue(
            question,
            ["id", "questionId", "question_id"],
            index
        );

        if (Array.isArray(answerStore)) {
            return answerStore[index] ?? "";
        }

        if (answerStore && typeof answerStore === "object") {
            return (
                answerStore[id] ??
                answerStore[String(id)] ??
                answerStore[index] ??
                answerStore[String(index)] ??
                ""
            );
        }

        return "";
    }

    function getOptions(question) {
        if (Array.isArray(question?.options)) {
            return question.options.map((option, index) => {
                if (typeof option === "string") {
                    return {
                        letter: "ABCD"[index] || String(index + 1),
                        text: option
                    };
                }

                return {
                    letter: normalizeLetter(
                        getValue(
                            option,
                            ["letter", "key", "label"],
                            "ABCD"[index] || String(index + 1)
                        )
                    ),
                    text: String(
                        getValue(
                            option,
                            ["text", "value", "option", "content"],
                            ""
                        )
                    )
                };
            });
        }

        return ["A", "B", "C", "D"]
            .map((letter) => ({
                letter,
                text: String(
                    getValue(question, [
                        `option${letter}`,
                        `option_${letter.toLowerCase()}`,
                        `option${letter.toLowerCase()}`,
                        letter.toLowerCase()
                    ], "")
                )
            }))
            .filter(option => option.text.trim());
    }

    function getQuestionText(question) {
        return String(
            getValue(question, [
                "questionText",
                "question",
                "title",
                "text",
                "content"
            ], "Question text unavailable")
        );
    }

    function normalizeQuestions() {
        /*
          If actual result is available, use it.
          Otherwise use sample questions for preview.
        */

        if (!sourceReview.length && !sourceQuestions.length) {
            return sampleQuestions.map((question, index) => ({
                ...question,
                index
            }));
        }

        const source = sourceReview.length
            ? sourceReview
            : sourceQuestions;

        return source.map((entry, index) => {
            const review = sourceReview.length ? entry || {} : {};

            let question =
                review.questionData ||
                review.questionObject ||
                null;

            if (typeof question === "string") {
                question = null;
            }

            const questionId = getValue(
                review,
                ["questionId", "question_id", "id"],
                null
            );

            if (!question && questionId !== null) {
                question = sourceQuestions.find(q =>
                    String(
                        getValue(q, ["id", "questionId", "question_id"], "")
                    ) === String(questionId)
                );
            }

            if (!question) {
                question = sourceQuestions[index] || {};
            }

            const selectedRaw = getValue(
                review,
                [
                    "selectedOption",
                    "userAnswer",
                    "yourAnswer",
                    "answer",
                    "selected"
                ],
                getStoredAnswer(question, index)
            );

            const correctRaw = getValue(
                review,
                [
                    "correctOption",
                    "correctAnswer",
                    "answerKey",
                    "correct_answer"
                ],
                getValue(
                    question,
                    [
                        "correctOption",
                        "correctAnswer",
                        "correct_answer",
                        "answer"
                    ],
                    ""
                )
            );

            const selected = normalizeLetter(selectedRaw);
            const correct = normalizeLetter(correctRaw);

            const explicitCorrect = getValue(
                review,
                ["isCorrect", "correct", "right"],
                undefined
            );

            const isCorrect =
                typeof explicitCorrect === "boolean"
                    ? explicitCorrect
                    : selected === correct && Boolean(correct);

            const options = getOptions(question);

            function answerText(value) {
                const letter = normalizeLetter(value);

                const found = options.find(
                    option => option.letter === letter
                );

                if (found) {
                    return `${found.letter}. ${found.text}`;
                }

                return value ? String(value) : "Not answered";
            }

            return {
                index,
                id: questionId ?? getValue(question, ["id"], index),

                question: getQuestionText(question),
                options,

                selected,
                correct,
                isCorrect,

                selectedText: answerText(selectedRaw),
                correctText: answerText(correctRaw),

                explanation: String(
                    getValue(
                        review,
                        ["explanation", "solution", "details"],
                        getValue(
                            question,
                            ["explanation", "solution", "details"],
                            "Review the correct answer and practice this concept again."
                        )
                    )
                )
            };
        });
    }

    const reviewItems = normalizeQuestions();

    const calculatedCorrect = reviewItems.filter(
        item => item.isCorrect
    ).length;

    const totalQuestions = reviewItems.length;

    const correctCount = calculatedCorrect;
    const wrongCount = totalQuestions - correctCount;

    const percentage = totalQuestions
        ? Math.round((correctCount / totalQuestions) * 100)
        : 0;

    function setText(id, value) {
        const element = $(id);

        if (element) {
            element.textContent = value;
        }
    }

    /* =========================
       SUMMARY
    ========================= */

    function renderSummary() {
        setText("scorePercent", `${percentage}%`);

        setText("totalCount", totalQuestions);
        setText("correctCount", correctCount);
        setText("wrongCount", wrongCount);

        setText("accuracyCount", `${percentage}%`);
        setText("progressPercent", `${percentage}%`);

        setText("allFilterCount", `(${totalQuestions})`);
        setText("correctFilterCount", `(${correctCount})`);
        setText("wrongFilterCount", `(${wrongCount})`);

        const ring = $("scoreRing");

        if (ring) {
            ring.style.setProperty(
                "--score",
                `${percentage}%`
            );
        }

        const progress = $("progressFill");

        if (progress) {
            requestAnimationFrame(() => {
                progress.style.width = `${percentage}%`;
            });
        }

        let greeting = "Keep Going!";
        let feedback = "Every practice session helps you improve.";

        if (percentage >= 90) {
            greeting = "Excellent Work!";
            feedback = "Outstanding! You have a strong grasp of this topic.";
        } else if (percentage >= 75) {
            greeting = "Great Job!";
            feedback = "You have a strong understanding of the topic.";
        } else if (percentage >= 50) {
            greeting = "Good Effort!";
            feedback = "Review the answers below and keep practicing.";
        } else {
            greeting = "Keep Practicing!";
            feedback = "Review the explanations and try another quiz.";
        }

        setText("resultGreeting", greeting);

        setText(
            "resultDescription",
            `You scored ${correctCount} out of ${totalQuestions} questions correctly.`
        );

        setText("resultFeedback", feedback);
    }

    /* =========================
       OPTION CARD
    ========================= */

    function createOption(item, option) {
        const element = document.createElement("div");

        element.className = "review-option";

        const isCorrect = option.letter === item.correct;

        const selectedWrong =
            option.letter === item.selected &&
            !item.isCorrect;

        if (isCorrect) {
            element.classList.add("correct-option");
        }

        if (selectedWrong) {
            element.classList.add("selected-wrong");
        }

        const letter = document.createElement("span");

        letter.className = "option-letter";
        letter.textContent = option.letter;

        const text = document.createElement("span");

        text.textContent = option.text;

        element.append(letter, text);

        if (isCorrect) {
            const check = document.createElement("span");

            check.className = "option-check";
            check.textContent = "✓";

            element.append(check);
        }

        return element;
    }

    /* =========================
       ANSWER BOX
    ========================= */

    function createAnswerBox(label, symbol, value, className) {
        const box = document.createElement("div");

        box.className = `answer-box ${className}`;

        const labelElement = document.createElement("div");

        labelElement.className = "meta-label";

        const icon = document.createElement("span");

        icon.className = "meta-symbol";
        icon.textContent = symbol;

        const labelText = document.createElement("span");

        labelText.textContent = label;

        labelElement.append(icon, labelText);

        const valueElement = document.createElement("div");

        valueElement.className = "meta-value";
        valueElement.textContent = value;

        box.append(labelElement, valueElement);

        return box;
    }

    /* =========================
       QUESTION CARD
    ========================= */

    function createQuestionCard(item) {
        const card = document.createElement("article");

        card.className = `review-card ${
            item.isCorrect ? "correct" : "wrong"
        }`;

        /* Heading */

        const heading = document.createElement("div");

        heading.className = "review-card-head";

        const number = document.createElement("span");

        number.className = "question-badge";

        number.textContent =
            `Q${String(item.index + 1).padStart(2, "0")}`;

        const question = document.createElement("h3");

        question.className = "review-question";
        question.textContent = item.question;

        const status = document.createElement("span");

        status.className = "status-badge";

        status.textContent = item.isCorrect
            ? "✓ CORRECT"
            : "× INCORRECT";

        heading.append(number, question, status);

        card.append(heading);

        /* Options */

        if (item.options.length) {
            const options = document.createElement("div");

            options.className = "review-options";

            item.options.forEach(option => {
                options.append(
                    createOption(item, option)
                );
            });

            card.append(options);
        }

        /* Answer and explanation */

        const meta = document.createElement("div");

        meta.className = "review-meta";

        meta.append(
            createAnswerBox(
                "Your Answer",
                "↗",
                item.selectedText,
                "your-box"
            ),

            createAnswerBox(
                "Correct Answer",
                "▤",
                item.correctText,
                "correct-box"
            )
        );

        const explanation = document.createElement("div");

        explanation.className = "explanation-box";

        const explanationLabel = document.createElement("div");

        explanationLabel.className = "meta-label";

        const bulb = document.createElement("span");

        bulb.className = "meta-symbol";
        bulb.textContent = "💡";

        const explanationTitle = document.createElement("span");

        explanationTitle.textContent = "Explanation";

        explanationLabel.append(bulb, explanationTitle);

        const explanationText = document.createElement("div");

        explanationText.className = "meta-value";
        explanationText.textContent = item.explanation;

        explanation.append(
            explanationLabel,
            explanationText
        );

        meta.append(explanation);

        card.append(meta);

        return card;
    }

    /* =========================
       FILTER AND RENDER
    ========================= */

    function renderReview(filter = "all") {
        const list = $("reviewList");

        if (!list) {
            return;
        }

        list.replaceChildren();

        const filtered = reviewItems.filter(item => {
            if (filter === "correct") {
                return item.isCorrect;
            }

            if (filter === "wrong") {
                return !item.isCorrect;
            }

            return true;
        });

        if (!filtered.length) {
            const empty = document.createElement("div");

            empty.className = "empty-review";
            empty.textContent = "No questions in this filter.";

            list.append(empty);
            return;
        }

        filtered.forEach((item, index) => {
            const card = createQuestionCard(item);

            card.style.animationDelay = `${index * 70}ms`;

            list.append(card);
        });
    }

    document.querySelectorAll(".filter-btn").forEach(button => {
        button.addEventListener("click", () => {
            document.querySelectorAll(".filter-btn").forEach(btn => {
                btn.classList.remove("active");
            });

            button.classList.add("active");

            renderReview(
                button.dataset.filter || "all"
            );
        });
    });

    /* Start page */

    renderSummary();
    renderReview("all");

})();
