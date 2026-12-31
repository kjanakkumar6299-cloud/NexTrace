
document.addEventListener("DOMContentLoaded", () => {
    const form = document.getElementById("resetPasswordForm");
    const newPassword = document.getElementById("newPassword");
    const confirmPassword = document.getElementById("confirmPassword");
    const message = document.getElementById("resetMessage");
    const button = document.getElementById("resetButton");
    const strengthBar = document.getElementById("strengthBar");
    const strengthText = document.getElementById("strengthText");
    const matchText = document.getElementById("matchText");

    if (!form || !newPassword || !confirmPassword || !message || !button) {
        console.error("Reset Password form elements are missing.");
        return;
    }

    document.querySelectorAll(".eye-button").forEach((eye) => {
        eye.addEventListener("click", () => {
            const input = document.getElementById(eye.dataset.target);
            if (!input) return;

            const showing = input.type === "text";
            input.type = showing ? "password" : "text";
            eye.textContent = showing ? "Show" : "Hide";
            eye.setAttribute(
                "aria-label",
                showing ? "Show password" : "Hide password"
            );
        });
    });

    function showMessage(text, success = false) {
        message.textContent = text;
        message.classList.toggle("success", success);
    }

    function updateStrength() {
        const value = newPassword.value;
        let score = 0;

        if (value.length >= 8) score++;
        if (/[A-Z]/.test(value)) score++;
        if (/[a-z]/.test(value)) score++;
        if (/\d/.test(value)) score++;
        if (/[^A-Za-z0-9]/.test(value)) score++;

        const widths = ["0%", "20%", "40%", "60%", "80%", "100%"];
        const colors = [
            "#e9a23b", "#e9a23b", "#e9a23b",
            "#168fe8", "#168454", "#168454"
        ];
        const labels = [
            "Use at least 8 characters.",
            "Very weak password",
            "Weak password",
            "Fair password",
            "Strong password",
            "Very strong password"
        ];

        strengthBar.style.width = widths[score];
        strengthBar.style.background = colors[score];
        strengthText.textContent = labels[score];
    }

    function updateMatch() {
        if (!confirmPassword.value) {
            matchText.textContent = "";
            matchText.className = "match-text";
            return false;
        }

        const matches = newPassword.value === confirmPassword.value;
        matchText.textContent = matches
            ? "Passwords match."
            : "Passwords do not match.";
        matchText.className = matches ? "match-text good" : "match-text bad";
        return matches;
    }

    newPassword.addEventListener("input", () => {
        updateStrength();
        updateMatch();
        showMessage("");
    });

    confirmPassword.addEventListener("input", () => {
        updateMatch();
        showMessage("");
    });

    form.addEventListener("submit", async (event) => {
        event.preventDefault();

        const token = sessionStorage.getItem("resetToken");
        const password = newPassword.value;
        const confirmation = confirmPassword.value;

        if (!token) {
            showMessage(
                "Reset session expired. Please verify your OTP again."
            );
            return;
        }

        if (password.length < 8 || password.length > 72) {
            showMessage("Password must be between 8 and 72 characters.");
            newPassword.focus();
            return;
        }

        if (password !== confirmation) {
            showMessage("Passwords do not match.");
            confirmPassword.focus();
            return;
        }

        button.disabled = true;
        button.classList.add("loading");
        button.querySelector(".button-text").textContent = "RESETTING...";
        showMessage("Updating your password...", true);

        try {
            const response = await fetch("/api/auth/reset-password", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    token: token,
                    newPassword: password
                })
            });

            const result = await response.json().catch(() => ({}));

            if (!response.ok || result.success !== true) {
                throw new Error(
                    result.message || "Could not reset your password."
                );
            }

            sessionStorage.removeItem("resetToken");
            sessionStorage.removeItem("resetPhoneNumber");

            showMessage(
                result.message || "Password reset successful. Redirecting to login...",
                true
            );

            button.querySelector(".button-text").textContent = "SUCCESS";

            setTimeout(() => {
                window.location.href = "/login.html";
            }, 1200);

        } catch (error) {
            showMessage(
                error.message || "Something went wrong. Please try again."
            );

            button.disabled = false;
            button.classList.remove("loading");
            button.querySelector(".button-text").textContent = "RESET PASSWORD";
        }
    });
});
