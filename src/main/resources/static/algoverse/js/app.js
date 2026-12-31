
/* ==========================================================
   ALGOVERSE - UNIVERSAL CUSTOM INPUT APPLICATION
   Custom Input | DSA Operations | Playback | 3D Visualization
========================================================== */

import { initEngine, renderStep } from "./engine.js";

import {
    generateSortingSteps,
    generateSearchSteps,
    algorithmInfo
} from "./algorithms.js";

import {
    generateStructureSteps,
    topicOperations,
    operationLabels,
    parseCustomInput
} from "./structures.js";

/* ==========================================================
   DOM ELEMENTS
========================================================== */

const $ = id => document.getElementById(id);

const elements = {
    visualTitle: $("visualTitle"),
    visualDescription: $("visualDescription"),
    visualPanelTitle: $("visualPanelTitle"),
    visualPanelSubtitle: $("visualPanelSubtitle"),
    topicTag: $("topicTag"),
    visualStage: $("visualStage"),

    operationTitle: $("operationTitle"),
    operationControls: $("operationControls"),
    operation: $("operation"),
    algorithmBox: $("algorithmBox"),
    algorithmSelect: $("algorithmSelect"),
    heapTypeBox: $("heapTypeBox"),
    heapType: $("heapType"),
    inputLabel: $("inputLabel"),
    inputValue: $("inputValue"),
    executeBtn: $("executeBtn"),

    arrayInput: $("arrayInput"),
    setArrayBtn: $("setArrayBtn"),
    inputArrayPanel: $("inputArrayPanel"),
    dataTitle: $("dataTitle"),

    liveData: $("liveData"),
    liveTitle: $("liveTitle"),
    stepList: $("stepList"),
    stepDescription: $("stepDescription"),
    stepNumber: $("stepNumber"),
    stepStatus: $("stepStatus"),
    stepCounter: $("stepCounter"),

    runBtn: $("runBtn"),
    pauseBtn: $("pauseBtn"),
    previousBtn: $("previousBtn"),
    nextBtn: $("nextBtn"),
    resetBtn: $("resetBtn"),
    speed: $("speed"),
    speedValue: $("speedValue"),

    codePreview: $("codePreview"),
    output: $("output"),
    themeBtn: $("themeBtn")
};

/* ==========================================================
   TOPIC INFORMATION
========================================================== */

const topicDetails = {
    array: {
        title: "Array Visualization",
        description: "Enter your own array values and perform operations.",
        operations: topicOperations.array
    },

    "linked-list": {
        title: "Linked List Visualization",
        description: "Create your own linked list and explore its nodes.",
        operations: topicOperations["linked-list"]
    },

    stack: {
        title: "Stack Visualization",
        description: "Explore LIFO operations using your own values.",
        operations: topicOperations.stack
    },

    queue: {
        title: "Queue Visualization",
        description: "Explore FIFO operations using your own values.",
        operations: topicOperations.queue
    },

    heap: {
        title: "Heap Visualization",
        description: "Build a Min Heap or Max Heap using your own values.",
        operations: topicOperations.heap
    },

    tree: {
        title: "Binary Search Tree Visualization",
        description: "Build a Binary Search Tree from your entered values.",
        operations: topicOperations.tree
    },

    graph: {
        title: "Graph Visualization",
        description: "Create your own graph using nodes and edges.",
        operations: topicOperations.graph
    },

    sorting: {
        title: "Sorting Visualization",
        description: "Sort your own values using different algorithms.",
        algorithms: true
    },

    searching: {
        title: "Searching Visualization",
        description: "Search your own array using Linear or Binary Search.",
        searching: true
    },

    traversal: {
        title: "Graph Traversal Visualization",
        description: "Explore BFS and DFS using your own graph.",
        traversal: true
    },

    dynamic: {
        title: "Dynamic Programming Visualization",
        description: "Explore Fibonacci using your chosen input.",
        dynamic: true
    }
};

/* ==========================================================
   APPLICATION STATE
========================================================== */

let currentType = "sorting";
let currentData = [];
let graphData = null;

let steps = [];
let stepIndex = 0;

let playbackTimer = null;
let playing = false;

const MAX_ITEMS = 30;

/* ==========================================================
   HELPER FUNCTIONS
========================================================== */

function setText(element, value) {
    if (element) {
        element.textContent = value;
    }
}

function setHTML(element, value) {
    if (element) {
        element.innerHTML = value;
    }
}

function toggleHidden(element, hidden) {
    if (element) {
        element.classList.toggle("hidden", hidden);
    }
}

function setInputPlaceholder(value) {
    if (elements.arrayInput) {
        elements.arrayInput.placeholder = value;
    }
}

function setInputPanelTitle(value) {
    setText(elements.dataTitle, value);
    setText(elements.liveTitle, value);
}

function stopPlayback() {
    playing = false;

    if (playbackTimer) {
        clearInterval(playbackTimer);
        playbackTimer = null;
    }
}

function showError(error) {
    const message = error?.message || String(error);

    setText(elements.stepDescription, message);
    setText(elements.stepStatus, "Operation failed");
    setText(elements.output, message);

    console.error("AlgoVerse:", error);
}

/* ==========================================================
   INPUT PARSING
========================================================== */

function parseNumericInput(input) {
    if (!input || !input.trim()) {
        throw new Error("Please enter your values first.");
    }

    const values = input
        .split(/[\s,]+/)
        .map(value => value.trim())
        .filter(Boolean)
        .map(Number);

    if (!values.length || values.some(value => !Number.isFinite(value))) {
        throw new Error("Enter valid numbers separated by commas.");
    }

    if (values.length > MAX_ITEMS) {
        throw new Error(
            `Maximum ${MAX_ITEMS} values are currently supported for this 3D visualization.`
        );
    }

    return values;
}

function parseGraphInput(input) {
    if (!input || !input.trim()) {
        throw new Error("Enter graph nodes and edges.");
    }

    // The existing parser expects Nodes and Edges on separate lines.
    // This also accepts a single-line input separated by semicolons.
    const normalized = input
        .replace(/;\s*(Nodes|Edges)\s*:/gi, "\n$1:")
        .replace(/\s+(Edges)\s*:/i, "\n$1:");

    const parsed = parseCustomInput("graph", normalized);

    if (!parsed?.nodes?.length) {
        throw new Error("Please enter at least one graph node.");
    }

    if (parsed.nodes.length > MAX_ITEMS) {
        throw new Error(`Maximum ${MAX_ITEMS} graph nodes are supported.`);
    }

    return parsed;
}

/* ==========================================================
   BUILD INITIAL TREE
========================================================== */

function buildInitialTree(values) {
    let tree = [];

    values.forEach(value => {
        const result = generateStructureSteps(
            "tree",
            tree,
            "insert",
            String(value)
        );

        tree = result.result;
    });

    return tree;
}

/* ==========================================================
   BUILD INITIAL HEAP
========================================================== */

function buildInitialHeap(values) {
    let heap = [];

    const heapType = elements.heapType?.value || "min";

    values.forEach(value => {
        const result = generateStructureSteps(
            "heap",
            heap,
            "insert",
            String(value),
            heapType
        );

        heap = result.result;
    });

    return heap;
}

/* ==========================================================
   LOAD USER INPUT ACCORDING TO TOPIC
========================================================== */

function loadCustomInput() {
    if (!elements.arrayInput) {
        throw new Error("Input box was not found in index.html.");
    }

    const rawInput = elements.arrayInput.value.trim();

    if (!rawInput) {
        throw new Error("Please enter your own values.");
    }

    graphData = null;

    if (currentType === "graph" || currentType === "traversal") {
        graphData = parseGraphInput(rawInput);
        currentData = [...graphData.nodes];
    }

    else if (currentType === "dynamic") {
        throw new Error(
            "For Fibonacci, enter N in the operation input box."
        );
    }

    else {
        const values = parseNumericInput(rawInput);

        if (currentType === "tree") {
            currentData = buildInitialTree(values);
        }

        else if (currentType === "heap") {
            currentData = buildInitialHeap(values);
        }

        else {
            currentData = [...values];
        }
    }

    stopPlayback();

    steps = [];
    stepIndex = 0;

    renderStep(currentType === "traversal" ? "graph" : currentType, {
        values: currentData,
        active: [],
        sorted: [],
        message: "Your custom input has been loaded."
    });

    updateLiveData(currentData);

    setText(
        elements.stepDescription,
        "Your custom data is ready. Choose an operation and click Execute."
    );

    setText(elements.stepStatus, "Custom input loaded");

    setText(
        elements.output,
        "Your input has been loaded successfully."
    );

    setText(
        elements.codePreview,
        `${topicDetails[currentType].title}\n\n` +
        `Custom input loaded.\n` +
        `Number of items: ${currentData.length}`
    );
}

/* ==========================================================
   LIVE DATA DISPLAY
========================================================== */

function updateLiveData(values, active = [], sorted = []) {
    if (!elements.liveData) return;

    elements.liveData.innerHTML = "";

    if (!values || !values.length) {
        elements.liveData.textContent = "No data loaded.";
        return;
    }

    values.forEach((value, index) => {
        const chip = document.createElement("span");

        chip.className = "data-chip";
        chip.textContent = value === null ? "Empty" : String(value);

        if (active.includes(index)) {
            chip.style.borderColor = "#c34cff";
            chip.style.background = "#40146b";
        }

        if (sorted.includes(index)) {
            chip.style.borderColor = "#00d99a";
            chip.style.background = "#073d32";
        }

        elements.liveData.appendChild(chip);
    });
}

/* ==========================================================
   TOPIC USER INTERFACE
========================================================== */

function updateTopicUI() {
    const detail = topicDetails[currentType];

    if (!detail) return;

    setText(elements.visualTitle, detail.title);
    setText(elements.visualDescription, detail.description);
    setText(elements.visualPanelTitle, detail.title);
    setText(elements.visualPanelSubtitle, "Interactive 3D Visualization");

    setText(
        elements.topicTag,
        currentType.toUpperCase().replace("-", " ")
    );

    document.querySelectorAll(".topic-btn").forEach(button => {
        button.classList.toggle(
            "active",
            button.dataset.type === currentType
        );
    });

    const isSorting = currentType === "sorting";
    const isSearching = currentType === "searching";
    const isTraversal = currentType === "traversal";
    const isDynamic = currentType === "dynamic";

    const isStructure =
        !isSorting &&
        !isSearching &&
        !isTraversal &&
        !isDynamic;

    // Use the same custom input panel for all supported data structures.
    toggleHidden(elements.inputArrayPanel, isDynamic);

    toggleHidden(
        elements.algorithmBox,
        !isSorting && !isSearching
    );

    toggleHidden(
        elements.operationControls,
        !isStructure && !isTraversal
    );

    toggleHidden(
        elements.heapTypeBox,
        currentType !== "heap"
    );

    if (isSorting) {
        setText(elements.operationTitle, "Choose Algorithm");

        if (elements.algorithmSelect) {
            elements.algorithmSelect.innerHTML = `
                <option value="bubble">Bubble Sort</option>
                <option value="selection">Selection Sort</option>
                <option value="insertion">Insertion Sort</option>
                <option value="merge">Merge Sort</option>
                <option value="quick">Quick Sort</option>
                <option value="heap">Heap Sort</option>
            `;
        }

        toggleHidden(elements.inputValue?.parentElement, true);
    }

    else if (isSearching) {
        setText(elements.operationTitle, "Choose Search");

        if (elements.algorithmSelect) {
            elements.algorithmSelect.innerHTML = `
                <option value="linear">Linear Search</option>
                <option value="binary">Binary Search</option>
            `;
        }

        toggleHidden(elements.inputValue?.parentElement, false);
        setText(elements.inputLabel, "Target Value");
    }

    else if (isStructure || isTraversal) {
        setText(elements.operationTitle, "Choose Operation");

        if (elements.operation) {
            elements.operation.innerHTML = "";

            const operations = isTraversal
                ? ["bfs", "dfs"]
                : detail.operations;

            operations.forEach(operation => {
                const option = document.createElement("option");

                option.value = operation;
                option.textContent =
                    operationLabels[operation] || operation;

                elements.operation.appendChild(option);
            });
        }

        updateInputVisibility();
    }

    else if (isDynamic) {
        setText(elements.operationTitle, "Dynamic Programming");

        toggleHidden(elements.inputValue?.parentElement, false);

        setText(elements.inputLabel, "Fibonacci N");

        if (elements.inputValue) {
            elements.inputValue.value = "8";
        }
    }

    // Change input instructions based on selected topic.
    const placeholders = {
        array: "Example: 10, 20, 30, 40, 50",
        sorting: "Example: 45, 12, 89, 23, 5, 67",
        searching: "Example: 10, 20, 30, 40, 50",
        "linked-list": "Example: 10, 20, 30, 40, 50",
        stack: "Example: 10, 20, 30, 40, 50",
        queue: "Example: 10, 20, 30, 40, 50",
        heap: "Example: 50, 30, 70, 20, 40",
        tree: "Example: 50, 30, 70, 20, 40, 60, 90",
        graph: "Nodes: A,B,C,D; Edges: A-B,A-C,B-D",
        traversal: "Nodes: A,B,C,D; Edges: A-B,A-C,B-D"
    };

    setInputPlaceholder(
        placeholders[currentType] || "Enter your custom values"
    );

    setInputPanelTitle(
        currentType === "graph" || currentType === "traversal"
            ? "Enter Graph Nodes and Edges"
            : "Enter Your Custom Values"
    );
}

/* ==========================================================
   OPERATION INPUT VISIBILITY
========================================================== */

function updateInputVisibility() {
    if (!elements.operation) return;

    const operation = elements.operation.value;

    const noValue = [
        "pop",
        "peek",
        "clear",
        "dequeue",
        "front",
        "bfs",
        "dfs"
    ];

    toggleHidden(
        elements.inputValue?.parentElement,
        noValue.includes(operation)
    );

    let label = "Value";

    if (operation === "delete") {
        label = currentType === "array" ? "Index" : "Value";
    }

    else if (operation === "search") {
        label = "Search Value";
    }

    else if (operation === "update") {
        label = "New Value";
    }

    else if (
        ["push", "enqueue", "insert"].includes(operation)
    ) {
        label = "Enter Value";
    }

    setText(elements.inputLabel, label);
}

/* ==========================================================
   DYNAMIC PROGRAMMING
========================================================== */

function createDynamicSteps(n) {
    if (!Number.isInteger(n) || n < 1 || n > 25) {
        throw new Error("Enter Fibonacci N between 1 and 25.");
    }

    const values = [0, 1];
    const result = [];

    for (let i = 2; i < n; i++) {
        values[i] = values[i - 1] + values[i - 2];
    }

    for (let i = 0; i < n; i++) {
        result.push({
            values: values.slice(0, i + 1),
            active: [i],
            sorted: [],
            message: `Calculate Fibonacci(${i}) = ${values[i]}.`,
            operation: "calculate"
        });
    }

    return result;
}

/* ==========================================================
   EXECUTE SELECTED ALGORITHM / OPERATION
========================================================== */

function executeOperation() {
    stopPlayback();

    try {
        let generated = [];

        if (currentType === "sorting") {
            if (!currentData.length) {
                throw new Error("Load your custom array first.");
            }

            generated = generateSortingSteps(
                currentData,
                elements.algorithmSelect.value
            );

            const info = algorithmInfo[elements.algorithmSelect.value];

            if (info) {
                setText(
                    elements.codePreview,
                    `${info.name}\n\n` +
                    `Time Complexity: ${info.complexity}\n` +
                    `Space Complexity: ${info.space}\n\n` +
                    `${info.description}\n\n${info.code}`
                );
            }
        }

        else if (currentType === "searching") {
            if (!currentData.length) {
                throw new Error("Load your custom array first.");
            }

            const target = Number(elements.inputValue.value);

            if (!Number.isFinite(target)) {
                throw new Error("Enter a valid target number.");
            }

            generated = generateSearchSteps(
                currentData,
                target,
                elements.algorithmSelect.value
            );

            setText(
                elements.codePreview,
                `${elements.algorithmSelect.value.toUpperCase()} SEARCH\n\n` +
                (
                    elements.algorithmSelect.value === "binary"
                        ? "Binary Search requires a sorted array.\nTime Complexity: O(log n)"
                        : "Linear Search checks elements one by one.\nTime Complexity: O(n)"
                )
            );
        }

        else if (currentType === "dynamic") {
            generated = createDynamicSteps(
                Number(elements.inputValue.value)
            );

            setText(
                elements.codePreview,
                "FIBONACCI - DYNAMIC PROGRAMMING\n\n" +
                "dp[0] = 0\n" +
                "dp[1] = 1\n" +
                "dp[i] = dp[i-1] + dp[i-2]\n\n" +
                "Time Complexity: O(n)\nSpace Complexity: O(n)"
            );
        }

        else {
            if (!currentData.length) {
                throw new Error("Load your custom input first.");
            }

            const operation = elements.operation.value;

            const structureType =
                currentType === "traversal" ? "graph" : currentType;

            const result = generateStructureSteps(
                structureType,
                currentData,
                operation,
                elements.inputValue?.value || "",
                elements.heapType?.value || "min",
                graphData
            );

            generated = result.steps;
            currentData = result.result;

            setText(
                elements.codePreview,
                `${topicDetails[currentType].title}\n\n` +
                `Operation: ${operationLabels[operation] || operation}\n` +
                `Steps: ${generated.length}\n` +
                `Visualization: ${structureType}`
            );
        }

        if (!generated || !generated.length) {
            throw new Error("No visualization steps were generated.");
        }

        steps = generated;
        stepIndex = 0;

        renderCurrentStep();

        setText(
            elements.output,
            `Visualization generated successfully.\nTotal steps: ${steps.length}`
        );

    } catch (error) {
        showError(error);
    }
}

/* ==========================================================
   RENDER CURRENT STEP
========================================================== */

function renderCurrentStep() {
    if (!steps.length) return;

    const step = steps[stepIndex];

    const renderType =
        currentType === "traversal" ? "graph" : currentType;

    renderStep(renderType, step, graphData);

    setText(elements.stepNumber, `Step ${stepIndex + 1}`);
    setText(elements.stepStatus, step.message);
    setText(elements.stepCounter, `Step ${stepIndex + 1} of ${steps.length}`);
    setText(elements.stepDescription, step.message);

    updateLiveData(
        step.values || [],
        step.active || [],
        step.sorted || []
    );

    if (elements.stepList) {
        elements.stepList.innerHTML = "";

        steps.forEach((item, index) => {
            const row = document.createElement("div");

            row.className =
                "step-item" +
                (index === stepIndex ? " active" : "");

            const number = document.createElement("span");
            number.className = "step-num";
            number.textContent = index + 1;

            const description = document.createElement("span");
            description.textContent = item.message;

            row.append(number, description);

            row.addEventListener("click", () => {
                stopPlayback();
                stepIndex = index;
                renderCurrentStep();
            });

            elements.stepList.appendChild(row);
        });
    }

    if (elements.previousBtn) {
        elements.previousBtn.disabled = stepIndex === 0;
    }

    if (elements.nextBtn) {
        elements.nextBtn.disabled = stepIndex === steps.length - 1;
    }
}

/* ==========================================================
   PLAYBACK CONTROLS
========================================================== */

function nextStep() {
    if (stepIndex < steps.length - 1) {
        stepIndex++;
        renderCurrentStep();
    } else {
        stopPlayback();
        setText(elements.stepStatus, "Visualization completed.");
    }
}

function previousStep() {
    stopPlayback();

    if (stepIndex > 0) {
        stepIndex--;
        renderCurrentStep();
    }
}

function startPlayback() {
    if (!steps.length) {
        executeOperation();

        if (!steps.length) return;
    }

    if (stepIndex >= steps.length - 1) {
        stepIndex = 0;
    }

    stopPlayback();
    playing = true;

    const speed = Number(elements.speed?.value || 1);
    const delay = 900 / speed;

    playbackTimer = setInterval(() => {
        if (!playing) return;

        if (stepIndex >= steps.length - 1) {
            stopPlayback();
            setText(elements.stepStatus, "Visualization completed.");
            return;
        }

        nextStep();
    }, delay);
}

function resetPlayback() {
    stopPlayback();

    if (!steps.length) return;

    stepIndex = 0;
    renderCurrentStep();

    setText(elements.output, "Visualization reset.");
}

/* ==========================================================
   TOPIC SWITCHING
========================================================== */

function switchTopic(type) {
    if (!topicDetails[type]) return;

    stopPlayback();

    currentType = type;

    // Do not load hardcoded sample values.
    // The user must provide their own input.
    currentData = [];
    graphData = null;

    steps = [];
    stepIndex = 0;

    updateTopicUI();

    updateLiveData([]);

    setText(
        elements.stepDescription,
        "Enter your own values and click Apply Input."
    );

    setText(elements.stepStatus, "Waiting for custom input");

    setText(elements.output, "Waiting for your input...");

    setText(
        elements.codePreview,
        "Enter your custom data to begin."
    );

    if (elements.stepList) {
        elements.stepList.innerHTML = "";
    }

    renderStep(
        type === "traversal" ? "graph" : type,
        {
            values: [],
            active: [],
            sorted: [],
            message: "Waiting for custom input."
        }
    );
}

/* ==========================================================
   EVENT LISTENERS
========================================================== */

document.querySelectorAll(".topic-btn").forEach(button => {
    button.addEventListener("click", () => {
        switchTopic(button.dataset.type);
    });
});

elements.algorithmSelect?.addEventListener("change", () => {
    if (currentType === "sorting") {
        const info = algorithmInfo[elements.algorithmSelect.value];

        if (info) {
            setText(elements.visualPanelTitle, info.name);
        }
    }
});

elements.operation?.addEventListener(
    "change",
    updateInputVisibility
);

elements.executeBtn?.addEventListener(
    "click",
    executeOperation
);

// Existing input button now loads the user's custom input.
elements.setArrayBtn?.addEventListener(
    "click",
    loadCustomInput
);

elements.runBtn?.addEventListener(
    "click",
    startPlayback
);

elements.pauseBtn?.addEventListener(
    "click",
    stopPlayback
);

elements.previousBtn?.addEventListener(
    "click",
    previousStep
);

elements.nextBtn?.addEventListener("click", () => {
    stopPlayback();
    nextStep();
});

elements.resetBtn?.addEventListener(
    "click",
    resetPlayback
);

elements.speed?.addEventListener("input", () => {
    setText(
        elements.speedValue,
        Number(elements.speed.value).toFixed(1) + "x"
    );

    if (playing) {
        startPlayback();
    }
});

elements.themeBtn?.addEventListener("click", () => {
    document.body.classList.toggle("light");
});

/* ==========================================================
   INITIALIZE APPLICATION
========================================================== */

try {
    if (!elements.visualStage) {
        throw new Error("3D visualization stage was not found.");
    }

    initEngine(elements.visualStage);

    switchTopic("sorting");

    setText(
        elements.output,
        "AlgoVerse is ready. Enter your own values to begin."
    );

} catch (error) {
    console.error("AlgoVerse initialization error:", error);

    setText(
        elements.stepDescription,
        "3D engine could not initialize: " + error.message
    );
}
