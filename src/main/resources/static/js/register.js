"use strict";

document.addEventListener("DOMContentLoaded", () => {
    const $ = (selector) => document.querySelector(selector);

    const form = $("#registerForm");
    const fullName = $("#fullName");
    const email = $("#email");
    const phoneNumber = $("#phoneNumber");
    if (phoneNumber) {
        phoneNumber.removeAttribute("maxlength");

        phoneNumber.addEventListener("input", function () {
            this.value = this.value.replace(/\D/g, "");
            if (this.value.length > 10) {
                this.value = this.value.substring(0, 10);
            }
        });
    }
    const password = $("#password");
    const confirmPassword = $("#confirmPassword");
    const terms = $("#terms");

    const message = $("#formMessage");
    const createButton = $("#createButton");
    const registerContent = $("#registerContent");
    const successPanel = $("#successPanel");
    const successText = $("#successText");
    const year = $("#currentYear");

    const REGISTER_API = "/api/auth/register";

    if (year) {
        year.textContent = new Date().getFullYear();
    }

    document.querySelectorAll(".toggle-password").forEach((button) => {
        button.addEventListener("click", () => {
            const target = document.getElementById(button.dataset.target);
            if (!target) return;

            const show = target.type === "password";
            target.type = show ? "text" : "password";
            button.textContent = show ? "◎" : "◉";
            button.setAttribute(
                "aria-label",
                show ? "Hide password" : "Show password"
            );
        });
    });

    function showMessage(text, type = "error") {
        if (!message) return;
        message.textContent = text;
        message.classList.toggle("success", type === "success");
    }

    [fullName, email, phoneNumber, password, confirmPassword]
        .forEach((input) => {
            input?.addEventListener("input", () => {
                showMessage("");
                input.setCustomValidity("");

                if (
                    input === confirmPassword &&
                    password.value !== confirmPassword.value
                ) {
                    confirmPassword.setCustomValidity(
                        "Passwords do not match."
                    );
                }
            });
        });

    form?.addEventListener("submit", async (event) => {
        event.preventDefault();
        showMessage("");

        const nameValue = fullName.value.trim();
        const emailValue = email.value.trim();
        const phoneValue = phoneNumber.value.trim();

        if (nameValue.length < 2) {
            showMessage("Please enter your full name.");
            fullName.focus();
            return;
        }

        if (!/^[6-9]\d{9}$/.test(phoneValue)) {
            showMessage("Enter a valid 10-digit Indian mobile number.");
            phoneNumber.focus();
            return;
        }

        if (password.value.length < 8 || password.value.length > 72) {
            showMessage("Password must contain 8–72 characters.");
            password.focus();
            return;
        }

        if (password.value !== confirmPassword.value) {
            showMessage("Passwords do not match.");
            confirmPassword.focus();
            return;
        }

        if (!terms.checked) {
            showMessage("Please agree to the Terms and Privacy Policy.");
            terms.focus();
            return;
        }

        if (!form.reportValidity()) return;

        const buttonLabel = createButton.querySelector(".button-label");
        createButton.disabled = true;

        if (buttonLabel) buttonLabel.textContent = "CREATING ACCOUNT...";

        try {
            const response = await fetch(REGISTER_API, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    "Accept": "application/json"
                },
                body: JSON.stringify({
                    fullName: nameValue,
                    email: emailValue,
                    phoneNumber: phoneValue,
                    password: password.value
                })
            });

            const contentType =
                response.headers.get("content-type") || "";

            let result = {};

            if (contentType.includes("application/json")) {
                result = await response.json();
            } else {
                result = { message: await response.text() };
            }

            if (!response.ok) {
                showMessage(
                    result.message ||
                    `Registration failed (${response.status}).`
                );
                return;
            }

            if (registerContent) registerContent.hidden = true;
            if (successPanel) successPanel.hidden = false;

            if (successText) {
                successText.textContent =
                    result.message || "Account created successfully.";
            }

            form.reset();
        } catch (error) {
            console.error("Registration request failed.");
            showMessage(
                "Cannot connect to the server. Check Spring Boot."
            );
        } finally {
            createButton.disabled = false;
            if (buttonLabel) {
                buttonLabel.textContent = "CREATE ACCOUNT";
            }
        }
    });

    console.info("NexTrace registration page initialized.");
});