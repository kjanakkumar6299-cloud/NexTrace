
(() => {
    "use strict";

    const starterCode = {
        java: `import java.util.*;

public class Main {
    public static void main(String[] args) {
        int[] arr = {5, 1, 4, 2, 8};

        // Write your solution here

        System.out.println(Arrays.toString(arr));
    }
}`,
        python: `arr = [5, 1, 4, 2, 8]

# Write your solution here

print(arr)`,
        cpp: `#include <iostream>
using namespace std;

int main() {
    int arr[] = {5, 1, 4, 2, 8};
    int n = 5;

    // Write your solution here

    for(int i = 0; i < n; i++)
        cout << arr[i] << " ";

    return 0;
}`,
        javascript: `let arr = [5, 1, 4, 2, 8];

// Write your solution here

console.log(arr);`
    };

    const $ = id => document.getElementById(id);

    const languageSelect = $("languageSelect");
    const output = $("executionOutput");
    const status = $("editorStatus");
    const editorElement = $("codeEditor");

    if (!languageSelect || !output || !status || !editorElement) {
        console.error("AlgoX: Required HTML elements are missing.");
        return;
    }

    let editor = null;
    let currentLanguage = "java";
    let originalCode = starterCode.java;

    window.savedAlgoXCode = window.savedAlgoXCode || {};

    function showOutput(message, isError = false) {
        $("outputPanel")?.classList.remove("hidden");
        $("testCasesPanel")?.classList.add("hidden");

        output.textContent = message;
        output.style.color = isError ? "#ff718c" : "#d9fbe9";

        document.querySelectorAll(".editor-tab").forEach(tab => {
            tab.classList.toggle(
                "active",
                tab.dataset.editorTab === "output"
            );
        });
    }

    function setStatus(message) {
        status.textContent = message;
    }

    function initializeEditor() {
        if (!window.require) {
            setStatus("Monaco Editor could not load. Check internet connection.");
            return;
        }

        require.config({
            paths: {
                vs: "https://cdnjs.cloudflare.com/ajax/libs/monaco-editor/0.45.0/min/vs"
            }
        });

        require(["vs/editor/editor.main"], function () {
            editor = monaco.editor.create(editorElement, {
                value: originalCode,
                language: "java",
                theme: "vs-dark",
                automaticLayout: true,
                fontSize: 14,
                fontFamily: "Consolas, monospace",
                minimap: { enabled: false },
                scrollBeyondLastLine: false,
                roundedSelection: true,
                padding: { top: 15 },
                lineNumbers: "on",
                renderLineHighlight: "all",
                tabSize: 4
            });

            setStatus("Editor ready • Java");
        });
    }

    // Language selection
    languageSelect.addEventListener("change", function () {
        const nextLanguage = this.value;

        if (!editor || !starterCode[nextLanguage]) return;

        window.savedAlgoXCode[currentLanguage] = editor.getValue();

        currentLanguage = nextLanguage;

        const nextCode =
            window.savedAlgoXCode[nextLanguage] ||
            starterCode[nextLanguage];

        originalCode = nextCode;

        editor.setValue(nextCode);

        monaco.editor.setModelLanguage(
            editor.getModel(),
            nextLanguage === "cpp" ? "cpp" : nextLanguage
        );

        setStatus("Language changed to " + nextLanguage);
    });

    // Run Code
    $("runButton").addEventListener("click", async function () {
        if (!editor) {
            showOutput("Editor is not ready.", true);
            return;
        }

        const code = editor.getValue();

        if (!code.trim()) {
            showOutput("Please write some code first.", true);
            return;
        }

        const button = this;

        button.disabled = true;
        button.textContent = "Running...";

        setStatus("Connecting to AlgoX backend...");
        showOutput("Executing your code...");

        try {
            const result = await executeAlgoXCode(
                currentLanguage,
                code
            );

            if (result.compileOutput) {
                showOutput(
                    "COMPILATION OUTPUT\n\n" + result.compileOutput,
                    true
                );
            } else if (result.stderr) {
                showOutput(
                    "ERROR\n\n" + result.stderr +
                    (result.stdout
                        ? "\n\nOUTPUT\n" + result.stdout
                        : ""),
                    true
                );
            } else {
                showOutput(
                    result.stdout || "Program executed. No output.",
                    !result.success
                );
            }

            setStatus(
                result.success
                    ? "Execution completed successfully"
                    : "Execution finished with errors"
            );

        } catch (error) {
            showOutput(
                "Execution failed:\n" +
                (error.message || "Backend server unavailable.") +
                "\n\nCheck that the Spring Boot application is running on port 8090 and Piston is running on port 2000.",
                true
            );

            setStatus("Execution server unavailable");

        } finally {
            button.disabled = false;
            button.innerHTML = '<i data-lucide="play"></i> Run';

            if (window.lucide) lucide.createIcons();
        }
    });

    // Submit Code
    $("submitButton").addEventListener("click", async function () {
        if (!editor) return;

        const code = editor.getValue();

        if (!code.trim()) {
            showOutput("Please write some code first.", true);
            return;
        }

        const button = this;

        button.disabled = true;
        button.textContent = "Submitting...";

        setStatus("Checking code execution...");

        try {
            const result = await executeAlgoXCode(
                currentLanguage,
                code
            );

            if (result.success) {
                showOutput(
                    "Code executed successfully.\n\n" +
                    (result.stdout || "No output.") +
                    "\n\nNote: This is an execution result, not an Accepted verdict. Hidden test cases and backend submission checking are not connected yet."
                );

                setStatus("Execution successful • Test validation pending");

            } else {
                showOutput(
                    result.stderr ||
                    result.compileOutput ||
                    "Execution failed.",
                    true
                );

                setStatus("Submission execution failed");
            }

        } catch (error) {
            showOutput(
                "Submission failed: " + error.message,
                true
            );

            setStatus("Submission service unavailable");

        } finally {
            button.disabled = false;
            button.innerHTML = '<i data-lucide="check"></i> Submit';

            if (window.lucide) lucide.createIcons();
        }
    });

    // Reset Code
    $("resetButton").addEventListener("click", function () {
        if (!editor) return;

        editor.setValue(starterCode[currentLanguage]);
        originalCode = starterCode[currentLanguage];

        showOutput("Editor reset to starter code.");
        setStatus("Code reset successfully");
    });

    // Copy Code
    $("copyCode").addEventListener("click", async function () {
        if (!editor) return;

        try {
            await navigator.clipboard.writeText(editor.getValue());
            setStatus("Code copied to clipboard");
        } catch {
            setStatus("Could not copy code");
        }
    });

    // Fullscreen Editor
    $("editorFullscreen").addEventListener("click", function () {
        editorElement.classList.toggle("fullscreen-editor");

        if (editor) editor.layout();
    });

    // Editor Font Settings
    $("editorSettings").addEventListener("click", function () {
        if (!editor) return;

        const currentSize = editor.getOption(
            monaco.editor.EditorOption.fontSize
        );

        editor.updateOptions({
            fontSize: currentSize >= 18 ? 14 : currentSize + 2
        });
    });

    // Question Tabs
    document.querySelectorAll("[data-qtab]").forEach(tab => {
        tab.addEventListener("click", function () {
            document.querySelectorAll("[data-qtab]").forEach(item =>
                item.classList.remove("active")
            );

            this.classList.add("active");

            ["problem", "solution", "discussion"].forEach(name => {
                $(name + "Content")?.classList.toggle(
                    "hidden",
                    name !== this.dataset.qtab
                );
            });
        });
    });

    // Editor Tabs
    document.querySelectorAll("[data-editor-tab]").forEach(tab => {
        tab.addEventListener("click", function () {
            document.querySelectorAll("[data-editor-tab]").forEach(item =>
                item.classList.remove("active")
            );

            this.classList.add("active");

            $("codeEditor").classList.toggle(
                "hidden",
                this.dataset.editorTab !== "code"
            );

            $("testCasesPanel")?.classList.toggle(
                "hidden",
                this.dataset.editorTab !== "tests"
            );

            $("outputPanel")?.classList.toggle(
                "hidden",
                this.dataset.editorTab !== "output"
            );

            if (editor) editor.layout();
        });
    });

    // Visualization Views
    document.querySelectorAll("[data-view]").forEach(tab => {
        tab.addEventListener("click", function () {
            document.querySelectorAll("[data-view]").forEach(item =>
                item.classList.remove("active")
            );

            this.classList.add("active");

            const view = this.dataset.view;

            $("visualView")?.classList.toggle(
                "hidden",
                view !== "visual"
            );

            $("alternateView")?.classList.toggle(
                "hidden",
                view === "visual"
            );

            const messages = {
                steps: "Step-by-step execution trace is shown in the 3D Visualizer. Use Next and Previous to explore each step.",
                animation: "Animation mode: use Play, Pause and Speed controls in the visualization panel.",
                complexity: "Bubble Sort complexity: Best O(n) with early exit, Average O(n²), Worst O(n²), Space O(1).",
                dryrun: "Dry Run: [5,1,4,2,8] → compare adjacent values → swap when left value is greater → repeat passes until sorted."
            };

            if ($("alternateView")) {
                $("alternateView").textContent = messages[view] || "";
            }
        });
    });

    initializeEditor();

    if (window.lucide) lucide.createIcons();

})();
