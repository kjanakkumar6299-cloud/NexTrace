
document.addEventListener("DOMContentLoaded", () => {
    const form = document.getElementById("forgotPasswordForm");
    const phoneInput = document.getElementById("phoneNumber");
    const button = document.getElementById("generateOtpButton");
    const message = document.getElementById("forgotMessage");

    if (!form || !phoneInput || !button || !message) {
        console.error("Forgot Password page elements are missing.");
        return;
    }

    function showMessage(text, type = "error") {
        message.textContent = text;
        message.classList.toggle("success", type === "success");
    }

    // Allow digits only.
    phoneInput.addEventListener("input", () => {
        phoneInput.value = phoneInput.value
            .replace(/\D/g, "")
            .slice(0, 10);

        showMessage("");
    });

    form.addEventListener("submit", async (event) => {
        event.preventDefault();

        const phoneNumber = phoneInput.value.trim();

        if (!/^[6-9]\d{9}$/.test(phoneNumber)) {
            showMessage(
                "Please enter a valid 10-digit Indian mobile number."
            );
            phoneInput.focus();
            return;
        }

        button.disabled = true;
        button.classList.add("loading");
        button.querySelector(".button-text").textContent = "PLEASE WAIT";
        showMessage("Checking your registered mobile number...", "success");

        try {
            const response = await fetch("/api/auth/forgot-password", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    phoneNumber: phoneNumber
                })
            });

            const result = await response.json().catch(() => ({}));

            if (!response.ok || result.success !== true) {
                throw new Error(
                    result.message ||
                    "Unable to generate OTP. Check your registered mobile number."
                );
            }

            // Preserve the phone number for the OTP verification page.
            sessionStorage.setItem("resetPhoneNumber", phoneNumber);
            sessionStorage.setItem("phoneNumber", phoneNumber);

            showMessage(
                result.message || "OTP request successful. Opening verification page...",
                "success"
            );

            window.setTimeout(() => {
                window.location.href = "/verify-otp.html";
            }, 700);

        } catch (error) {
            showMessage(
                error.message || "Something went wrong. Please try again."
            );

            button.disabled = false;
            button.classList.remove("loading");
            button.querySelector(".button-text").textContent = "GENERATE OTP";
        }
    });
});
