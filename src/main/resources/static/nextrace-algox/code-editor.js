
"use strict";

/* =====================================================
   NEXTRACE ALG0X CODE STUDIO
   Complete Code Editor + Web Studio + Piston
===================================================== */

const $ = id => document.getElementById(id);

let editor = null;
let htmlEditor = null;
let cssEditor = null;
let jsEditor = null;

let runtimes = [];
let activeFile = "main.py";
let activeMode = "program";
let currentTheme = "vs-dark";

const STORAGE_KEY = "nextrace_workspace_v3";

/* =====================================================
   STARTER FILES
===================================================== */

const starterFiles = {
    "main.py": {
        language: "python",
        code: 'name = input("Enter your name: ")\nprint("Hello,", name)'
    },

    "Main.java": {
        language: "java",
        code: `public class Main {
    public static void main(String[] args) {
        System.out.println("Hello NexTrace!");
    }
}`
    },

    "main.c": {
        language: "c",
        code: `#include <stdio.h>

int main() {
    printf("Hello NexTrace!\\n");
    return 0;
}`
    },

    "main.cpp": {
        language: "c++",
        code: `#include <iostream>
using namespace std;

int main() {
    cout << "Hello NexTrace!" << endl;
    return 0;
}`
    },

    "main.js": {
        language: "javascript",
        code: 'console.log("Hello NexTrace!");'
    }
};

let files = JSON.parse(JSON.stringify(starterFiles));

const webFiles = {
    html: `<h1>Hello NexTrace!</h1>
<p>Welcome to Web Studio.</p>
<button onclick="sayHello()">Click Me</button>`,

    css: `body {
    font-family: Arial, sans-serif;
    padding: 30px;
    background: #f5f7ff;
}

h1 {
    color: #315eea;
}

button {
    padding: 10px 20px;
    cursor: pointer;
}`,

    js: `function sayHello() {
    console.log("Button clicked!");
    alert("Welcome to NexTrace!");
}

console.log("NexTrace Web Studio Ready!");`
};

/* =====================================================
   COMMON HELPERS
===================================================== */

function setText(id, value) {
    const element = $(id);
    if (element) element.textContent = value;
}

function setStatus(message) {
    setText("executionStatus", message);
}

function showTerminal(name) {
    document.querySelectorAll(".terminal-tab").forEach(tab => {
        tab.classList.toggle("active", tab.dataset.panel === name);
    });

    document.querySelectorAll(".terminal-panel").forEach(panel => {
        panel.classList.toggle(
            "active",
            panel.id === name + "Panel"
        );
    });
}

function appendConsole(message) {
    const box = $("webConsole");
    if (!box) return;

    if (
        box.textContent === "Web console ready." ||
        box.textContent === "Building preview..." ||
        box.textContent === "Web preview loaded successfully."
    ) {
        box.textContent = "";
    }

    box.textContent += (box.textContent ? "\n" : "") + message;
    box.scrollTop = box.scrollHeight;
}

function safeJson(value) {
    try {
        if (typeof value === "string") return value;
        return JSON.stringify(value);
    } catch {
        return String(value);
    }
}

/* =====================================================
   LANGUAGE HELPERS
===================================================== */

function monacoLanguage(language) {
    const map = {
        "c++": "cpp",
        "c#": "csharp",
        "f#": "fsharp",
        javascript: "javascript",
        python: "python",
        java: "java",
        typescript: "typescript",
        php: "php",
        ruby: "ruby",
        go: "go",
        rust: "rust",
        sql: "sql",
        html: "html",
        css: "css",
        shell: "shell",
        bash: "shell",
        json: "json",
        kotlin: "kotlin",
        swift: "swift",
        dart: "dart",
        lua: "lua",
        fortran: "fortran"
    };

    return map[String(language).toLowerCase()] || "plaintext";
}

function getExtension(language) {
    const extensions = {
        python: "py",
        java: "java",
        c: "c",
        "c++": "cpp",
        javascript: "js",
        typescript: "ts",
        php: "php",
        ruby: "rb",
        go: "go",
        rust: "rs",
        kotlin: "kt",
        swift: "swift",
        csharp: "cs",
        dart: "dart",
        lua: "lua",
        perl: "pl",
        r: "r",
        fortran: "f90",
        d: "d",
        shell: "sh",
        sql: "sql"
    };

    return extensions[language] || "txt";
}

function getStarterCode(language) {
    const samples = {
        python: 'print("Hello NexTrace")',

        java: `public class Main {
    public static void main(String[] args) {
        System.out.println("Hello NexTrace");
    }
}`,

        c: `#include <stdio.h>
int main() {
    printf("Hello NexTrace");
    return 0;
}`,

        "c++": `#include <iostream>
int main() {
    std::cout << "Hello NexTrace";
    return 0;
}`,

        javascript: 'console.log("Hello NexTrace");',
        php: '<?php\necho "Hello NexTrace";\n?>',
        ruby: 'puts "Hello NexTrace"',
        go: `package main
import "fmt"
func main() {
    fmt.Println("Hello NexTrace")
}`,
        rust: `fn main() {
    println!("Hello NexTrace");
}`,
        sql: 'SELECT "Hello NexTrace" AS message;'
    };

    return samples[language] || `// Write your ${language} program here`;
}

function fileIcon(name) {
    const ext = name.split(".").pop().toLowerCase();

    const icons = {
        py: "🐍",
        java: "☕",
        js: "🟨",
        html: "🟠",
        css: "🔵",
        c: "C",
        cpp: "C++",
        php: "🐘",
        sql: "▤",
        json: "{}",
        txt: "📄"
    };

    return icons[ext] || "📄";
}

/* =====================================================
   WORKSPACE SAVE / RESTORE
===================================================== */

function saveWorkspace(showMessage = true) {
    if (editor && files[activeFile]) {
        files[activeFile].code = editor.getValue();
    }

    const data = {
        files,
        activeFile,
        webFiles: {
            html: htmlEditor ? htmlEditor.getValue() : webFiles.html,
            css: cssEditor ? cssEditor.getValue() : webFiles.css,
            js: jsEditor ? jsEditor.getValue() : webFiles.js
        }
    };

    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(data));

        if (showMessage) {
            setStatus("● Workspace saved in browser");
        }

        return true;
    } catch (error) {
        console.error("Workspace save failed:", error);
        setStatus("Workspace save failed");
        return false;
    }
}

function restoreWorkspace() {
    try {
        const saved = localStorage.getItem(STORAGE_KEY);
        if (!saved) return;

        const data = JSON.parse(saved);

        if (data.files && typeof data.files === "object") {
            files = data.files;
        }

        if (!files || Object.keys(files).length === 0) {
            files = JSON.parse(JSON.stringify(starterFiles));
        }

        if (data.activeFile && files[data.activeFile]) {
            activeFile = data.activeFile;
        } else {
            activeFile = Object.keys(files)[0];
        }

        if (data.webFiles) {
            Object.assign(webFiles, data.webFiles);
        }

    } catch (error) {
        console.error("Workspace restore failed:", error);
        files = JSON.parse(JSON.stringify(starterFiles));
        activeFile = "main.py";
    }
}

/* =====================================================
   FILE EXPLORER
===================================================== */

function renderFiles() {
    const list = $("fileList");
    if (!list) return;

    list.innerHTML = "";

    Object.keys(files).forEach(name => {
        const item = document.createElement("button");

        item.type = "button";
        item.className =
            "file-item" + (name === activeFile ? " active" : "");

        item.textContent = fileIcon(name) + " " + name;

        item.addEventListener("click", () => openFile(name));

        list.appendChild(item);
    });
}

function updateFileInfo() {
    setText("activeFile", activeFile);
    setText("tabName", activeFile);
    setText("breadcrumbFile", activeFile);
    setText("fileIcon", fileIcon(activeFile));

    setText(
        "editorLanguage",
        files[activeFile]?.language || "Plain Text"
    );
}

function openFile(name) {
    if (!files[name] || !editor) return;

    if (files[activeFile]) {
        files[activeFile].code = editor.getValue();
    }

    activeFile = name;

    editor.setValue(files[name].code);

    monaco.editor.setModelLanguage(
        editor.getModel(),
        monacoLanguage(files[name].language)
    );

    updateFileInfo();
    renderFiles();
    saveWorkspace(false);
}

function createNewFile() {
    const name = prompt("Enter filename, for example main.py");

    if (!name) return;

    if (!/^[a-zA-Z0-9_.-]+\.[a-zA-Z0-9]+$/.test(name)) {
        alert("Please enter a valid filename.");
        return;
    }

    if (files[name]) {
        alert("File already exists.");
        return;
    }

    const extensions = {
        py: "python",
        java: "java",
        c: "c",
        cpp: "c++",
        js: "javascript",
        html: "html",
        css: "css",
        ts: "typescript",
        php: "php",
        rb: "ruby",
        go: "go",
        rs: "rust",
        sql: "sql",
        json: "json",
        txt: "plaintext"
    };

    const ext = name.split(".").pop().toLowerCase();
    const language = extensions[ext] || "plaintext";

    files[name] = {
        language,
        code: getStarterCode(language)
    };

    openFile(name);
    renderFiles();
    saveWorkspace(false);
}

function deleteCurrentFile() {
    if (Object.keys(files).length <= 1) {
        alert("At least one file is required.");
        return;
    }

    if (!confirm("Delete " + activeFile + "?")) return;

    delete files[activeFile];

    activeFile = Object.keys(files)[0];

    openFile(activeFile);
    renderFiles();
    saveWorkspace(false);
}

/* =====================================================
   MONACO INITIALIZATION
===================================================== */

function initMonaco() {
    if (typeof require === "undefined") {
        setText(
            "output",
            "Monaco loader failed. Check your internet connection."
        );
        setStatus("Monaco loading failed");
        return;
    }

    require.config({
        paths: {
            vs: "https://cdnjs.cloudflare.com/ajax/libs/monaco-editor/0.52.2/min/vs"
        }
    });

    require(["vs/editor/editor.main"], function () {
        restoreWorkspace();

        const options = {
            theme: currentTheme,
            automaticLayout: true,
            fontSize: 14,
            fontFamily: "Consolas, monospace",
            minimap: { enabled: false },
            scrollBeyondLastLine: false,
            smoothScrolling: true,
            tabSize: 4,
            wordWrap: "on",
            padding: { top: 15 },
            suggestOnTriggerCharacters: true,
            quickSuggestions: true
        };

        editor = monaco.editor.create($("editor"), {
            ...options,
            value: files[activeFile].code,
            language: monacoLanguage(files[activeFile].language)
        });

        htmlEditor = monaco.editor.create($("htmlEditor"), {
            ...options,
            value: webFiles.html,
            language: "html"
        });

        cssEditor = monaco.editor.create($("cssEditor"), {
            ...options,
            value: webFiles.css,
            language: "css"
        });

        jsEditor = monaco.editor.create($("jsEditor"), {
            ...options,
            value: webFiles.js,
            language: "javascript"
        });

        editor.onDidChangeCursorPosition(event => {
            setText(
                "cursorPosition",
                `Ln ${event.position.lineNumber}, Col ${event.position.column}`
            );
        });

        editor.onDidChangeModelContent(() => {
            if (files[activeFile]) {
                files[activeFile].code = editor.getValue();
            }
            saveWorkspace(false);
        });

        [htmlEditor, cssEditor, jsEditor].forEach(instance => {
            instance.onDidChangeModelContent(() => {
                saveWorkspace(false);
            });
        });

        document.querySelector("#editor .loading")?.remove();

        updateFileInfo();
        renderFiles();

        setStatus("Editor Ready");

        loadRuntimes();

        // Initial web preview
        runPreview();
    });
}

/* =====================================================
   PISTON RUNTIMES
===================================================== */

async function loadRuntimes() {
    try {
        const response = await fetch("/api/piston/runtimes");

        if (!response.ok) {
            throw new Error("Runtime API HTTP " + response.status);
        }

        const data = await response.json();

        if (!Array.isArray(data)) {
            throw new Error("Invalid runtime response");
        }

        runtimes = data;

        const select = $("languageSelect");

        if (select) {
            select.innerHTML = "";

            runtimes.forEach(runtime => {
                const option = document.createElement("option");

                option.value = runtime.language;
                option.textContent =
                    `${runtime.language} (${runtime.version})`;

                select.appendChild(option);
            });

            const preferred = [
                "python",
                "java",
                "c",
                "c++",
                "javascript"
            ];

            const selected = preferred.find(language =>
                runtimes.some(runtime => runtime.language === language)
            );

            if (selected) {
                select.value = selected;
                changeLanguage();
            }
        }

        setText(
            "connectionStatus",
            `● ${runtimes.length} runtimes available`
        );

    } catch (error) {
        setText("connectionStatus", "● Runtime connection failed");
        setText("output", "Runtime Error: " + error.message);
    }
}

/* =====================================================
   CHANGE PROGRAMMING LANGUAGE
===================================================== */

function changeLanguage() {
    if (!editor || !$("languageSelect")) return;

    const language = $("languageSelect").value;

    const runtime = runtimes.find(
        item => item.language === language
    );

    if (!runtime) return;

    const extension = getExtension(language);

    const filename = language === "java"
        ? "Main.java"
        : `main.${extension}`;

    if (!files[filename]) {
        files[filename] = {
            language,
            code: getStarterCode(language)
        };
    }

    openFile(filename);
    setText("editorLanguage", language);
}

/* =====================================================
   RUN PROGRAM THROUGH SPRING BOOT / PISTON
===================================================== */

async function runCode() {
    if (!editor) return;

    const file = files[activeFile];

    if (!file) return;

    const runtime = runtimes.find(
        item => item.language === file.language
    );

    if (!runtime) {
        alert("This language runtime is not installed in Piston.");
        return;
    }

    if (file.language === "java" && activeFile !== "Main.java") {
        setText("output", "For this Java starter program, use Main.java.");
        showTerminal("output");
        return;
    }

    const runButton = $("runBtn");

    if (runButton) runButton.disabled = true;

    setStatus("Executing...");
    setText("output", "Running program...");
    showTerminal("output");

    try {
        const response = await fetch("/api/piston/execute", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                language: runtime.language,
                version: runtime.version,
                files: [{
                    name: activeFile,
                    content: editor.getValue()
                }],
                stdin: $("stdin")?.value || ""
            })
        });

        const responseText = await response.text();

        let data;

        try {
            data = JSON.parse(responseText);
        } catch {
            throw new Error("Server returned an invalid response.");
        }

        if (!response.ok) {
            throw new Error(
                data.message || `HTTP Error ${response.status}`
            );
        }


        const compile = data.compile || {};
        const run = data.run || {};

        const result = [
            compile.output || compile.stdout,
            compile.stderr,
            run.output || run.stdout,
            run.stderr
        ].filter(Boolean).join("\n").trim();
        setText(
            "output",
            result || "Program executed successfully. No output."
        );

        const success = run.code === 0;

        setStatus(
            success
                ? "● Execution Successful"
                : `● Exit Code: ${run.code ?? "Unknown"}`
        );

        setText(
            "problems",
            success
                ? "No problems detected."
                : run.stderr || compile.stderr || "Program failed."
        );

    } catch (error) {
        setText("output", "Execution Error:\n" + error.message);
        setStatus("● Execution Failed");
        setText("problems", error.message);

    } finally {
        if (runButton) runButton.disabled = false;
    }
}

/* =====================================================
   WEB STUDIO - LIVE PREVIEW
===================================================== */

function runPreview() {
    if (!htmlEditor || !cssEditor || !jsEditor) {
        console.error("Web Studio editors are not ready.");
        return;
    }

    const frame = $("previewFrame");

    if (!frame) {
        setText("webConsole", "ERROR: previewFrame not found.");
        return;
    }

    const html = htmlEditor.getValue();
    const css = cssEditor.getValue();
    const js = jsEditor.getValue();

    setText("previewStatus", "Updating preview...");
    setText("webConsole", "Building preview...");

    // Prevent user code from prematurely closing style/script tags.
    const safeCss = css.replace(/<\/style/gi, "<\\/style");
    const safeJs = js.replace(/<\/script/gi, "<\\/script");

    const previewDocument = `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">

    <style>
        ${safeCss}
    </style>
</head>

<body>

    ${html}

    <script>
    (function () {

        function sendToParent(type, args) {
            const message = Array.from(args).map(function(value) {
                if (typeof value === "object" && value !== null) {
                    try {
                        return JSON.stringify(value);
                    } catch(error) {
                        return String(value);
                    }
                }

                return String(value);
            }).join(" ");

            parent.postMessage({
                source: "nextrace-preview",
                type: type,
                message: message
            }, "*");
        }

        const originalLog = console.log.bind(console);
        const originalError = console.error.bind(console);
        const originalWarn = console.warn.bind(console);

        console.log = function() {
            sendToParent("log", arguments);
            originalLog.apply(console, arguments);
        };

        console.error = function() {
            sendToParent("error", arguments);
            originalError.apply(console, arguments);
        };

        console.warn = function() {
            sendToParent("warn", arguments);
            originalWarn.apply(console, arguments);
        };

        window.onerror = function(message, source, line) {
            sendToParent("error", [
                message + " (Line " + line + ")"
            ]);
        };

        window.onunhandledrejection = function(event) {
            sendToParent("error", [
                event.reason
            ]);
        };

        sendToParent("log", ["NexTrace preview initialized"]);

    })();
    <\/script>

    <script>
        ${safeJs}
    <\/script>

</body>
</html>`;

    // Do not inspect frame.contentDocument here.
    // The sandboxed iframe is intentionally isolated.
    frame.onload = function() {
        setText("previewStatus", "Preview updated");
        setText("webConsole", "Web preview loaded successfully.");
    };

    frame.srcdoc = previewDocument;

    showTerminal("webconsole");
}

/* =====================================================
   PREVIEW CONSOLE MESSAGES
===================================================== */

window.addEventListener("message", function(event) {
    const frame = $("previewFrame");

    if (!frame || event.source !== frame.contentWindow) {
        return;
    }

    const data = event.data;

    if (!data || data.source !== "nextrace-preview") {
        return;
    }

    const prefixes = {
        log: "[LOG] ",
        error: "[ERROR] ",
        warn: "[WARN] "
    };

    appendConsole(
        (prefixes[data.type] || "") + data.message
    );
});

/* =====================================================
   MODE SWITCHING
===================================================== */

function switchMode(mode) {
    activeMode = mode;

    const web = mode === "web";

    $("programMode")?.classList.toggle("hidden", web);
    $("webMode")?.classList.toggle("hidden", !web);

    $("programModeBtn")?.classList.toggle("active", !web);
    $("webModeBtn")?.classList.toggle("active", web);

    if ($("runBtn")) {
        $("runBtn").textContent =
            web ? "▶ Run Preview" : "▶ Run";
    }

    if (web) {
        // Allow the browser to lay out the visible editors first.
        requestAnimationFrame(() => {
            htmlEditor?.layout();
            cssEditor?.layout();
            jsEditor?.layout();
            runPreview();
        });
    } else {
        requestAnimationFrame(() => {
            editor?.layout();
        });
    }
}

/* =====================================================
   DOWNLOAD CURRENT FILE
===================================================== */

function downloadCurrentFile() {
    if (!editor) return;

    const content = editor.getValue();

    const blob = new Blob(
        [content],
        { type: "text/plain;charset=utf-8" }
    );

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = activeFile;

    document.body.appendChild(link);
    link.click();
    link.remove();

    URL.revokeObjectURL(url);
}

/* =====================================================
   THEME SWITCH
===================================================== */

function toggleTheme() {
    currentTheme =
        currentTheme === "vs-dark" ? "vs" : "vs-dark";

    document.body.classList.toggle(
        "light",
        currentTheme === "vs"
    );

    if (window.monaco) {
        monaco.editor.setTheme(currentTheme);
    }
}

/* =====================================================
   FULLSCREEN
===================================================== */

async function toggleFullscreen() {
    try {
        const target = activeMode === "web"
            ? $("webMode")
            : $("editor");

        if (!document.fullscreenElement) {
            await target.requestFullscreen();
        } else {
            await document.exitFullscreen();
        }
    } catch (error) {
        setStatus("Fullscreen unavailable");
    }
}

document.addEventListener("fullscreenchange", function() {
    editor?.layout();
    htmlEditor?.layout();
    cssEditor?.layout();
    jsEditor?.layout();
});

/* =====================================================
   EDITOR SETTINGS
===================================================== */

function setupSettings() {
    $("fontSize")?.addEventListener("change", function() {
        const size = Number(this.value);

        if (size < 10 || size > 30) return;

        [editor, htmlEditor, cssEditor, jsEditor].forEach(instance => {
            instance?.updateOptions({
                fontSize: size
            });
        });
    });

    $("minimapToggle")?.addEventListener("change", function() {
        editor?.updateOptions({
            minimap: {
                enabled: this.checked
            }
        });
    });

    $("wrapToggle")?.addEventListener("change", function() {
        const value = this.checked ? "on" : "off";

        [editor, htmlEditor, cssEditor, jsEditor].forEach(instance => {
            instance?.updateOptions({
                wordWrap: value
            });
        });
    });
}

/* =====================================================
   SIDEBAR NAVIGATION
===================================================== */

function setupSidebar() {
    document.querySelectorAll(".activity-btn").forEach(button => {
        button.addEventListener("click", function() {
            const view = this.dataset.view;

            document.querySelectorAll(".activity-btn").forEach(item => {
                item.classList.toggle("active", item === this);
            });

            $("explorerView")?.classList.toggle(
                "hidden",
                view !== "explorer"
            );

            $("searchView")?.classList.toggle(
                "hidden",
                view !== "search"
            );

            $("settingsView")?.classList.toggle(
                "hidden",
                view !== "settings"
            );

            setText("sidebarTitle", view.toUpperCase());
        });
    });
}

/* =====================================================
   SEARCH IN FILES
===================================================== */

function setupSearch() {
    $("searchInput")?.addEventListener("input", function() {
        const query = this.value.toLowerCase();
        const results = $("searchResults");

        if (!results) return;

        results.innerHTML = "";

        if (!query) return;

        Object.entries(files).forEach(([name, file]) => {
            if (!file.code.toLowerCase().includes(query)) {
                return;
            }

            const item = document.createElement("button");

            item.className = "file-item";
            item.textContent = name + " — Match found";

            item.addEventListener("click", () => {
                openFile(name);
            });

            results.appendChild(item);
        });
    });
}

/* =====================================================
   EVENT LISTENERS
===================================================== */

function setupEvents() {

    $("newFileBtn")?.addEventListener(
        "click",
        createNewFile
    );

    $("deleteFileBtn")?.addEventListener(
        "click",
        deleteCurrentFile
    );

    $("newFolderBtn")?.addEventListener("click", function() {
        alert("Folder creation is not supported in this browser workspace version.");
    });

    $("saveBtn")?.addEventListener("click", function() {
        saveWorkspace(true);
    });

    $("downloadBtn")?.addEventListener(
        "click",
        downloadCurrentFile
    );

    $("themeBtn")?.addEventListener(
        "click",
        toggleTheme
    );

    $("fullscreenBtn")?.addEventListener(
        "click",
        toggleFullscreen
    );

    $("languageSelect")?.addEventListener(
        "change",
        changeLanguage
    );

    $("programModeBtn")?.addEventListener("click", function() {
        switchMode("program");
    });

    $("webModeBtn")?.addEventListener("click", function() {
        switchMode("web");
    });

    $("runBtn")?.addEventListener("click", function() {
        if (activeMode === "web") {
            runPreview();
        } else {
            runCode();
        }
    });

    $("previewBtn")?.addEventListener(
        "click",
        runPreview
    );

    document.querySelectorAll(".terminal-tab").forEach(tab => {
        tab.addEventListener("click", function() {
            showTerminal(this.dataset.panel);
        });
    });

    $("clearTerminalBtn")?.addEventListener("click", function() {
        setText("output", "");
        setText("problems", "No problems detected.");
        setText("webConsole", "");
    });

    setupSettings();
    setupSidebar();
    setupSearch();
}

/* =====================================================
   APPLICATION START
===================================================== */

document.addEventListener("DOMContentLoaded", function() {
    setupEvents();
    initMonaco();
});
