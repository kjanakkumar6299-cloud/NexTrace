
"use strict";

document.addEventListener("DOMContentLoaded", () => {
    const $ = (selector) => document.querySelector(selector);

    const loginForm = $("#loginForm");
    const username = $("#username");
    const password = $("#password");
    const togglePassword = $("#togglePassword");
    const message = $("#formMessage");

    const formContent = $("#formContent");
    const successMessage = $("#successMessage");
    const backToLogin = $("#backToLogin");
    const forgotPassword = $("#forgotPassword");

    const orb = $(".login-orb");
    const page = $(".login-page");
    const year = $("#currentYear");

    const reducedMotion = window.matchMedia(
        "(prefers-reduced-motion: reduce)"
    ).matches;

    const desktopPointer = window.matchMedia(
        "(hover: hover) and (pointer: fine)"
    );

    // Current year
    if (year) {
        year.textContent = new Date().getFullYear();
    }

    // Show / hide password
    if (togglePassword && password) {
        togglePassword.addEventListener("click", () => {
            const showing = password.type === "text";

            password.type = showing ? "password" : "text";

            togglePassword.setAttribute(
                "aria-label",
                showing ? "Show password" : "Hide password"
            );

            togglePassword.textContent = showing ? "◉" : "◎";
        });
    }

    // Forgot password page
    if (forgotPassword) {
        forgotPassword.addEventListener("click", (event) => {
            event.preventDefault();
            window.location.href = "/forgot-password.html";
        });
    }

    // Display messages
    function showMessage(text, type = "error") {
        if (!message) return;

        message.textContent = text;
        message.style.color =
            type === "success" ? "#16803d" : "#b23d4b";
    }

    // Real login using Spring Boot backend
    if (loginForm) {
        loginForm.addEventListener("submit", async (event) => {
            event.preventDefault();

            showMessage("");

            if (!loginForm.reportValidity()) return;

            const emailValue = username?.value.trim();
            const passwordValue = password?.value;

            if (!emailValue || !passwordValue) {
                showMessage("Please enter your email and password.");
                return;
            }

            const submitButton = loginForm.querySelector(
                'button[type="submit"]'
            );

            const originalButtonText = submitButton
                ? submitButton.textContent
                : "";

            if (submitButton) {
                submitButton.disabled = true;
                submitButton.textContent = "LOGGING IN...";
            }

            try {
                const response = await fetch("/api/auth/login", {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json",
                        "Accept": "application/json"
                    },
                    body: JSON.stringify({
                        email: emailValue,
                        password: passwordValue
                    })
                });

                const contentType =
                    response.headers.get("content-type") || "";

                let result = {};

                if (contentType.includes("application/json")) {
                    result = await response.json();
                } else {
                    const text = await response.text();
                    result = { message: text };
                }

                // Never show success for an unsuccessful HTTP response.
                if (!response.ok) {
                    showMessage(
                        result.message || "Invalid email or password."
                    );
                    return;
                }

                // The backend must explicitly confirm successful login.
                if (result.success !== true) {
                    showMessage(
                        result.message ||
                        "Login was not confirmed by the server."
                    );
                    return;
                }

                showMessage("Login successful!", "success");

// Redirect according to user role.
                if (result.role === "ADMIN") {
                    window.location.href = "/admin/dashboard.html";
                } else if (result.role === "USER") {
                    window.location.href = "/index.html";
                } else {
                    showMessage("User role not received from server.");
                }
            } catch (error) {
                console.error("Login request failed:", error);

                showMessage(
                    "Cannot connect to the server. Check Spring Boot."
                );
            } finally {
                if (submitButton) {
                    submitButton.disabled = false;
                    submitButton.textContent = originalButtonText;
                }
            }
        });
    }

    // Return to login
    if (backToLogin) {
        backToLogin.addEventListener("click", () => {
            if (successMessage) successMessage.hidden = true;
            if (formContent) formContent.hidden = false;

            if (message) message.textContent = "";

            if (username) username.focus();
        });
    }

    // 3D mouse tilt animation
    if (
        orb &&
        page &&
        desktopPointer.matches &&
        !reducedMotion
    ) {
        let animationFrame = null;

        function resetTilt() {
            if (animationFrame) {
                cancelAnimationFrame(animationFrame);
                animationFrame = null;
            }

            orb.style.transform = "";
        }

        page.addEventListener("pointermove", (event) => {
            const rect = orb.getBoundingClientRect();

            if (
                event.clientX < rect.left ||
                event.clientX > rect.right ||
                event.clientY < rect.top ||
                event.clientY > rect.bottom
            ) {
                return;
            }

            const x = (event.clientX - rect.left) / rect.width;
            const y = (event.clientY - rect.top) / rect.height;

            const rotateX = (0.5 - y) * 9;
            const rotateY = (x - 0.5) * 9;

            if (animationFrame) {
                cancelAnimationFrame(animationFrame);
            }

            animationFrame = requestAnimationFrame(() => {
                orb.style.transform =
                    `translateY(-8px) ` +
                    `rotateX(${rotateX.toFixed(2)}deg) ` +
                    `rotateY(${rotateY.toFixed(2)}deg)`;

                animationFrame = null;
            });
        });

        page.addEventListener("pointerleave", resetTilt);
        window.addEventListener("blur", resetTilt);
    }

    console.info("NexTrace login page initialized.");
});
