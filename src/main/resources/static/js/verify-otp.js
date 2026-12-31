(() => {
    "use strict";

    const form = document.getElementById("verifyOtpForm");
    const digits = Array.from(document.querySelectorAll(".otp-digit"));
    const message = document.getElementById("otpMessage");
    const verifyButton = document.getElementById("verifyButton");
    const resendButton = document.getElementById("resendButton");
    const countdown = document.getElementById("resendCountdown");
    const maskedPhone = document.getElementById("maskedPhone");

    // Compatible with common keys used by the forgot-password page.
    function getStoredPhone() {
        const keys = ["resetPhoneNumber", "phoneNumber", "forgotPasswordPhone"];
        for (const key of keys) {
            const value = sessionStorage.getItem(key) || localStorage.getItem(key);
            if (value && value.trim()) return value.trim();
        }
        return "";
    }

    const phoneNumber = getStoredPhone();

    function maskPhone(phone) {
        const digitsOnly = phone.replace(/\D/g, "");
        if (digitsOnly.length < 5) return phone;
        const lastFive = digitsOnly.slice(-5);
        return "+91 XXXXX " + lastFive.slice(-5);
    }

    if (phoneNumber) {
        maskedPhone.textContent = maskPhone(phoneNumber);
    } else {
        maskedPhone.textContent = "your registered mobile number";
        showMessage(
            "Phone number not found. Return to Forgot Password and enter your registered number.",
            false
        );
        resendButton.disabled = true;
    }

    function showMessage(text, success) {
        message.textContent = text || "";
        message.classList.toggle("success", Boolean(success));
    }

    function getOtp() {
        return digits.map(input => input.value).join("");
    }

    digits.forEach((input, index) => {
        input.addEventListener("input", () => {
            input.value = input.value.replace(/\D/g, "").slice(-1);
            if (input.value && index < digits.length - 1) {
                digits[index + 1].focus();
            }
            showMessage("", false);
        });

        input.addEventListener("keydown", event => {
            if (event.key === "Backspace" && !input.value && index > 0) {
                digits[index - 1].focus();
            }
            if (event.key === "ArrowLeft" && index > 0) {
                digits[index - 1].focus();
            }
            if (event.key === "ArrowRight" && index < digits.length - 1) {
                digits[index + 1].focus();
            }
        });

        input.addEventListener("paste", event => {
            const pasted = (event.clipboardData || window.clipboardData)
                .getData("text").replace(/\D/g, "").slice(0, 6);
            if (!pasted) return;
            event.preventDefault();
            pasted.split("").forEach((digit, i) => {
                if (digits[i]) digits[i].value = digit;
            });
            digits[Math.min(pasted.length, 5)].focus();
        });
    });

    form.addEventListener("submit", async event => {
        event.preventDefault();
        const otp = getOtp();

        if (!phoneNumber) {
            showMessage("Please return to Forgot Password and enter your registered number.", false);
            return;
        }

        if (!/^\d{6}$/.test(otp)) {
            showMessage("Please enter all 6 digits of your OTP.", false);
            const firstEmpty = digits.find(input => !input.value);
            (firstEmpty || digits[0]).focus();
            return;
        }

        verifyButton.disabled = true;
        verifyButton.classList.add("loading");
        showMessage("Verifying your OTP...", true);

        try {
            const response = await fetch("/api/auth/verify-otp", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ phoneNumber, otp })
            });

            const result = await response.json().catch(() => ({}));

            if (!response.ok || result.success !== true || !result.token) {
                throw new Error(result.message || "Invalid or expired OTP. Please try again.");
            }

            sessionStorage.setItem("resetToken", result.token);
            sessionStorage.setItem("resetPhoneNumber", phoneNumber);
            showMessage("OTP verified successfully. Redirecting...", true);
            window.location.href = "/reset-password.html";
        } catch (error) {
            showMessage(error.message || "Could not verify OTP. Please try again.", false);
            verifyButton.disabled = false;
            verifyButton.classList.remove("loading");
        }
    });

    let resendTimer = null;
    function startCountdown(seconds) {
        clearInterval(resendTimer);
        let remaining = seconds;
        resendButton.disabled = true;
        countdown.textContent = `Available in ${remaining}s`;

        resendTimer = setInterval(() => {
            remaining -= 1;
            if (remaining <= 0) {
                clearInterval(resendTimer);
                countdown.textContent = "";
                resendButton.disabled = !phoneNumber;
            } else {
                countdown.textContent = `Available in ${remaining}s`;
            }
        }, 1000);
    }

    resendButton.addEventListener("click", async () => {
        if (!phoneNumber || resendButton.disabled) return;

        resendButton.disabled = true;
        showMessage("Requesting a new OTP...", true);

        try {
            const response = await fetch("/api/auth/forgot-password", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ phoneNumber })
            });

            const result = await response.json().catch(() => ({}));

            if (!response.ok || result.success !== true) {
                throw new Error(result.message || "Could not resend OTP. Please try again later.");
            }

            digits.forEach(input => input.value = "");
            digits[0].focus();
            showMessage(result.message || "New test OTP generated. Check the IntelliJ console.", true);
            startCountdown(60);
        } catch (error) {
            showMessage(error.message || "Could not resend OTP.", false);
            resendButton.disabled = false;
        }
    });

    // Start fresh with the first box ready for typing.
    digits[0].focus();
})();
