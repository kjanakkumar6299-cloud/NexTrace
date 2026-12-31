document.addEventListener("DOMContentLoaded", async () => {

    try {
        const sessionResponse = await fetch("/api/auth/session", {
            credentials: "same-origin"
        });

        const session = await sessionResponse.json();

        if (!session.success) {
            window.location.href = "/landing.html";
            return;
        }

        const response = await fetch("/api/profile/me", {
            credentials: "same-origin"
        });

        const user = await response.json();

        const name = user.fullName || user.name || "Developer";
        const image = user.profileImage;

        const nameElement = document.getElementById("globalProfileName");
        const imageElement = document.getElementById("globalProfileImage");
        const initialElement = document.getElementById("globalProfileInitial");

        if (nameElement) nameElement.textContent = name;

        if (image && imageElement) {
            imageElement.src = image;
            imageElement.style.display = "block";

            if (initialElement) initialElement.style.display = "none";
        } else if (initialElement) {
            initialElement.textContent = name.charAt(0).toUpperCase();
        }

        document.getElementById("globalProfileButton")
            ?.addEventListener("click", () => {
                document.getElementById("globalProfileMenu")
                    ?.classList.toggle("open");
            });

    } catch (error) {
        console.error("Profile loading error:", error);
    }

});