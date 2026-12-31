
const ALGOX_CONFIG = {
    executeUrl: "http://localhost:8090/api/algox/execute",

    languages: {
        java: "java",
        python: "python",
        cpp: "cpp",
        javascript: "javascript"
    }
};

async function executeAlgoXCode(language, code, input = "") {

    const selectedLanguage = ALGOX_CONFIG.languages[language];

    if (!selectedLanguage) {
        throw new Error("Unsupported programming language.");
    }

    if (!code || !code.trim()) {
        throw new Error("Please write some code first.");
    }

    try {
        const response = await fetch(ALGOX_CONFIG.executeUrl, {
            method: "POST",

            headers: {
                "Content-Type": "application/json"
            },

            body: JSON.stringify({
                language: selectedLanguage,
                code: code,
                stdin: input
            })
        });

        const result = await response.json();

        if (!response.ok) {
            throw new Error(
                result.error || "Code execution failed."
            );
        }

        return {
            success: result.run?.code === 0,
            stdout: result.run?.stdout || "",
            stderr: result.run?.stderr || "",
            compileOutput: result.compile?.output || "",
            signal: result.run?.signal || null,
            exitCode: result.run?.code ?? null,
            raw: result
        };

    } catch (error) {
        console.error("AlgoX Execution Error:", error);
        throw error;
    }
}
