
"use strict";

const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => [...document.querySelectorAll(selector)];

const editor = $("#codeEditor");
const languageSelect = $("#languageSelect");

let busy = false;
let traceSteps = [];
let currentStep = 0;
let playbackTimer = null;

const examples = {
    java: {
        file: "Main.java",
        badge: "JAVA",
        code: `public class Main {
    public static void main(String[] args) {
        int a = 10;
        int b = 20;
        int sum = add(a, b);
        System.out.println("Sum: " + sum);
    }

    static int add(int x, int y) {
        int result = x + y;
        return result;
    }
}`
    },
    python: {
        file: "main.py",
        badge: "PYTHON",
        code: `a = 10
b = 20
total = a + b
print("Sum:", total)`
    },
    javascript: {
        file: "main.js",
        badge: "JAVASCRIPT",
        code: `const a = 10;
const b = 20;
const sum = a + b;
console.log("Sum:", sum);`
    },
    c: {
        file: "main.c",
        badge: "C",
        code: `#include <stdio.h>

int main(void) {
    int a = 10;
    int b = 20;
    int sum = a + b;
    printf("Sum: %d\\n", sum);
    return 0;
}`
    },
    cpp: {
        file: "main.cpp",
        badge: "C++",
        code: `#include <iostream>
using namespace std;

int main() {
    int a = 10;
    int b = 20;
    int sum = a + b;
    cout << "Sum: " << sum << endl;
    return 0;
}`
    }
};

function setStatus(message, state = "READY") {
    $("#editorStatus").textContent = message;
    $("#runState").textContent = "● " + state;
}

function setMetric(id, value) {
    const element = $(id);
    if (element) element.textContent = String(value);
}

function showConsole(tab, text, className = "") {
    const target = $(`#${tab}View`);
    if (target) {
        target.textContent = text;
        target.classList.toggle("error-text", className === "error");
        target.classList.toggle("success-text", className === "success");
        target.classList.toggle("warning-text", className === "warning");
    }
    $(`.terminal-tab[data-tab="${tab}"]`)?.click();
}

function setBusy(value) {
    busy = value;
    $("#runBtn").disabled = value;
    $("#debugBtn").disabled = value;
    $("#runBtn").textContent = value ? "Working..." : "▶ Run Code";
    $("#debugBtn").textContent = value ? "Please wait..." : "⌁ Debug Java";
}

function updateEditorInfo() {
    const lines = editor.value.split("\n");
    $("#lineNumbers").textContent = lines.map((_, i) => i + 1).join("\n");

    const before = editor.value.slice(0, editor.selectionStart);
    const line = before.split("\n").length;
    const col = before.length - before.lastIndexOf("\n");

    $("#cursorStatus").textContent = `Ln ${line}, Col ${col}`;
    $("#editorStatus").textContent = `${lines.length} lines · ${editor.value.length} characters`;
}

function updateLanguage() {
    const language = languageSelect.value;
    const example = examples[language];
    if (!example) return;

    $("#fileName").textContent = example.file;
    $("#languageBadge").textContent = example.badge;
    editor.value = example.code;

    clearTrace();
    updateEditorInfo();
    showConsole("terminal", `Loaded ${example.file}.\nClick Run Code to execute it.`);
    setStatus("Example loaded");
}

function clearTrace() {
    stopPlayback();
    traceSteps = [];
    currentStep = 0;

    $("#timelineTrack").replaceChildren();
    const note = document.createElement("span");
    note.className = "empty";
    note.textContent = "Run Debug Java to generate execution events.";
    $("#timelineTrack").appendChild(note);

    $("#timelineSlider").max = "0";
    $("#timelineSlider").value = "0";
    $("#timelineSlider").disabled = true;

    $("#timelineLabel").textContent = "0 / 0";
    $("#traceBadge").textContent = "NO TRACE";
    $("#currentLineText").textContent = "Run Debug Java to collect a trace.";
    $("#functionText").textContent = "—";
    $("#variablesBody").replaceChildren();

    const row = document.createElement("tr");
    const cell = document.createElement("td");
    cell.colSpan = 3;
    cell.className = "empty";
    cell.textContent = "No trace data yet.";
    row.appendChild(cell);
    $("#variablesBody").appendChild(row);

    $("#callStack").replaceChildren();
    const empty = document.createElement("p");
    empty.className = "empty";
    empty.textContent = "Run Java Debug to inspect stack frames.";
    $("#callStack").appendChild(empty);

    setMetric("#metricEvents", 0);
    setMetric("#metricLine", "—");
}

function formatValue(value) {
    if (value === null) return "null";
    if (typeof value === "object") {
        try {
            return JSON.stringify(value);
        } catch {
            return String(value);
        }
    }
    return String(value);
}

function renderVariables(variables = {}) {
    const body = $("#variablesBody");
    body.replaceChildren();

    const entries = Object.entries(variables);
    if (!entries.length) {
        const row = document.createElement("tr");
        const cell = document.createElement("td");
        cell.colSpan = 3;
        cell.className = "empty";
        cell.textContent = "No local variables reported at this line.";
        row.appendChild(cell);
        body.appendChild(row);
        return;
    }

    entries.forEach(([name, value]) => {
        const row = document.createElement("tr");
        const nameCell = document.createElement("td");
        const valueCell = document.createElement("td");
        const typeCell = document.createElement("td");

        nameCell.textContent = name;
        valueCell.textContent = formatValue(value);
        typeCell.textContent = value === null ? "null" : typeof value;

        row.append(nameCell, valueCell, typeCell);
        body.appendChild(row);
    });
}

function renderCallStack(stack = []) {
    const container = $("#callStack");
    container.replaceChildren();

    if (!stack.length) {
        const empty = document.createElement("p");
        empty.className = "empty";
        empty.textContent = "No call-stack frames reported.";
        container.appendChild(empty);
        return;
    }

    stack.forEach((frame, index) => {
        const item = document.createElement("div");
        item.className = "stack-frame";

        const name = document.createElement("strong");
        name.textContent = frame.function || frame.method || "Unknown function";

        const detail = document.createElement("small");
        detail.textContent = `Frame ${index + 1} · Line ${frame.line ?? "?"}`;

        item.append(name, detail);
        container.appendChild(item);
    });
}

function renderTimeline() {
    const track = $("#timelineTrack");
    track.replaceChildren();

    traceSteps.forEach((step, index) => {
        if (index > 0) {
            const connector = document.createElement("span");
            connector.className = "connector";
            connector.textContent = "→";
            track.appendChild(connector);
        }

        const button = document.createElement("button");
        button.className = "event-node";
        button.textContent = `Line ${step.line}`;
        button.title = `${step.function || "function"} · line ${step.line}`;
        button.addEventListener("click", () => goToStep(index));
        track.appendChild(button);
    });

    $("#timelineSlider").min = "0";
    $("#timelineSlider").max = String(Math.max(0, traceSteps.length - 1));
    $("#timelineSlider").value = "0";
    $("#timelineSlider").disabled = traceSteps.length < 2;

    setMetric("#metricEvents", traceSteps.length);
    $("#traceBadge").textContent = `${traceSteps.length} EVENTS`;
}

function goToStep(index) {
    if (!traceSteps.length) return;

    currentStep = Math.max(0, Math.min(index, traceSteps.length - 1));
    const step = traceSteps[currentStep];

    $("#timelineSlider").value = String(currentStep);
    $("#timelineLabel").textContent = `${currentStep + 1} / ${traceSteps.length}`;
    setMetric("#metricLine", step.line);

    $("#currentLineText").textContent =
        `Line ${step.line}: ${step.sourceLine || "Runtime execution event"}`;
    $("#functionText").textContent = step.function || "main";

    renderVariables(step.variables || {});
    renderCallStack(step.callStack || []);

    const nodes = $$("#timelineTrack .event-node");
    nodes.forEach((node, i) => node.classList.toggle("active", i === currentStep));

    if (step.event === "exception") {
        setStatus(`Exception at line ${step.line}`, "ERROR");
    } else {
        $("#runState").textContent = `● TRACE ${currentStep + 1}/${traceSteps.length}`;
    }
}

function stopPlayback() {
    if (playbackTimer !== null) {
        clearInterval(playbackTimer);
        playbackTimer = null;
    }
    $("#playBtn").textContent = "▶ Play Trace";
}

function playTrace() {
    if (traceSteps.length < 2) {
        showConsole("terminal", "First click Debug Java to create a trace.");
        return;
    }

    if (playbackTimer !== null) {
        stopPlayback();
        return;
    }

    if (currentStep >= traceSteps.length - 1) goToStep(0);

    $("#playBtn").textContent = "Ⅱ Pause";
    const delay = Number($("#playbackSpeed").value) || 1200;

    playbackTimer = setInterval(() => {
        if (currentStep >= traceSteps.length - 1) {
            stopPlayback();
            return;
        }
        goToStep(currentStep + 1);
    }, delay);
}

async function postJson(url, payload) {
    const response = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
    });

    const raw = await response.text();
    let data;

    try {
        data = raw ? JSON.parse(raw) : {};
    } catch {
        throw new Error(`Server returned a non-JSON response (HTTP ${response.status}).`);
    }

    if (!response.ok) {
        throw new Error(data.error || data.message || `Request failed: HTTP ${response.status}`);
    }

    return data;
}

async function runCode() {
    if (busy) return;

    const language = languageSelect.value;
    const code = editor.value;
    const input = $("#stdinInput").value;

    if (!code.trim()) {
        showConsole("errors", "Please enter code before running.", "error");
        setStatus("Code is empty", "ERROR");
        return;
    }

    setBusy(true);
    setStatus("Sending code to execution service...", "RUNNING");
    setMetric("#metricExecution", "Running");

    showConsole("terminal", "Executing program...");
    showConsole("output", "Waiting for output...");
    showConsole("errors", "Checking compilation and runtime errors...");

    try {
        const result = await postJson("/api/debug-studio/run", {
            language, code, input
        });

        const output = result.output ?? result.stdout ?? "";
        const error = result.error ?? result.stderr ?? "";
        const compileOutput = result.compileOutput ?? "";
        const exitCode = result.exitCode ?? result.code;

        const terminalParts = [];
        if (compileOutput) terminalParts.push("COMPILER:\n" + compileOutput);
        terminalParts.push("OUTPUT:\n" + (output || "(No standard output)"));
        if (error) terminalParts.push("ERROR:\n" + error);
        if (exitCode !== undefined && exitCode !== null) {
            terminalParts.push("EXIT CODE: " + exitCode);
        }

        showConsole("terminal", terminalParts.join("\n\n"));
        showConsole("output", output || "(No standard output)", "success");

        if (error || compileOutput || result.success === false) {
            showConsole("errors", error || compileOutput || "Execution failed.", "error");
            setStatus("Execution finished with errors", "ERROR");
            setMetric("#metricExecution", "Error");
        } else {
            showConsole("errors", "No compiler or runtime errors reported.", "success");
            setStatus("Execution completed successfully", "SUCCESS");
            setMetric("#metricExecution", "Success");
        }

        // Highlight a line if the compiler reports one.
        const diagnostic = error + "\n" + compileOutput;
        const match = diagnostic.match(/(?:Main\.java|main\.py|main\.c|main\.cpp|main\.js):(\d+)/);
        if (match) {
            $("#currentLineText").textContent =
                `Reported error near line ${match[1]}. See Errors tab for details.`;
            setMetric("#metricLine", match[1]);
        }
    } catch (error) {
        showConsole("terminal", `Execution request failed:\n${error.message}`, "error");
        showConsole("errors", error.message, "error");
        setStatus("Execution request failed", "ERROR");
        setMetric("#metricExecution", "Error");
        $("#connectionStatus").textContent = "Backend request failed";
    } finally {
        setBusy(false);
    }
}

async function debugJava() {
    if (busy) return;

    const language = languageSelect.value;
    const code = editor.value;

    if (language !== "java") {
        showConsole("errors",
            "Actual step tracing is currently connected to Java only. Run supports all configured languages.",
            "warning");
        setStatus("Java required for tracing", "NOTICE");
        return;
    }

    if (!code.trim()) {
        showConsole("errors", "Please enter Java code first.", "error");
        return;
    }

    setBusy(true);
    stopPlayback();
    clearTrace();
    setStatus("Collecting Java runtime trace...", "DEBUGGING");
    setMetric("#metricExecution", "Tracing");
    showConsole("terminal", "Starting Java debugger...\nCollecting runtime events.");

    try {
        const result = await postJson("/api/debug-studio/trace", { code });

        if (result.success === false) {
            throw new Error(result.error || "Java trace failed.");
        }

        const events = result.events || result.steps || [];
        traceSteps = events
            .filter(event => !event.event || event.event === "line")
            .map(event => ({
                ...event,
                line: Number(event.line) || 1,
                function: event.function || event.method || "main",
                variables: event.variables || {},
                callStack: event.callStack || event.stack || [],
                sourceLine: editor.value.split("\n")[Number(event.line) - 1] || ""
            }));

        if (!traceSteps.length) {
            throw new Error("No line events were returned. Check Java debugger logs and source line information.");
        }

        renderTimeline();
        goToStep(0);

        const output = result.output || "(No standard output captured by trace)";
        showConsole("terminal",
            `JAVA DEBUG TRACE READY\n\nEvents: ${traceSteps.length}\n\n${output}`,
            "success");

        if (result.error) {
            showConsole("errors", result.error, "error");
        } else {
            showConsole("errors", "No debugger error reported.", "success");
        }

        setMetric("#metricExecution", "Traced");
        setStatus(`Java trace loaded · ${traceSteps.length} events`, "TRACE READY");
        $("#connectionStatus").textContent = "Backend connected";
    } catch (error) {
        showConsole("terminal", `Debugger failed:\n${error.message}`, "error");
        showConsole("errors", error.message, "error");
        setStatus("Debugger failed", "ERROR");
        setMetric("#metricExecution", "Error");
    } finally {
        setBusy(false);
    }
}

function resetStudio() {
    stopPlayback();
    clearTrace();
    updateLanguage();
    $("#stdinInput").value = "";
    setMetric("#metricExecution", "Ready");
    showConsole("terminal", "Editor reset. Choose Run Code or Debug Java.");
    showConsole("output", "");
    showConsole("errors", "");
    setStatus("Ready");
}

$("#runBtn").addEventListener("click", runCode);
$("#debugBtn").addEventListener("click", debugJava);
$("#resetBtn").addEventListener("click", resetStudio);
$("#playBtn").addEventListener("click", playTrace);

$("#prevBtn").addEventListener("click", () => goToStep(currentStep - 1));
$("#nextBtn").addEventListener("click", () => goToStep(currentStep + 1));
$("#firstBtn").addEventListener("click", () => goToStep(0));
$("#lastBtn").addEventListener("click", () => goToStep(traceSteps.length - 1));

$("#timelineSlider").addEventListener("input", event => {
    goToStep(Number(event.target.value));
});

$("#playbackSpeed").addEventListener("change", () => {
    if (playbackTimer !== null) {
        stopPlayback();
        playTrace();
    }
});

languageSelect.addEventListener("change", updateLanguage);

editor.addEventListener("input", updateEditorInfo);
editor.addEventListener("click", updateEditorInfo);
editor.addEventListener("keyup", updateEditorInfo);

editor.addEventListener("keydown", event => {
    if (event.key === "Tab") {
        event.preventDefault();
        const start = editor.selectionStart;
        const end = editor.selectionEnd;
        editor.setRangeText("    ", start, end, "end");
        updateEditorInfo();
    }

    if ((event.metaKey || event.ctrlKey) && event.key === "Enter") {
        event.preventDefault();
        runCode();
    }
});

$$(".terminal-tab").forEach(button => {
    button.addEventListener("click", () => {
        $$(".terminal-tab").forEach(tab => tab.classList.remove("active"));
        button.classList.add("active");

        ["terminal", "output", "errors", "input"].forEach(name => {
            $(`#${name}View`).classList.toggle("hidden", name !== button.dataset.tab);
        });
    });
});

updateLanguage();
$("#connectionStatus").textContent = "Ready to connect";
