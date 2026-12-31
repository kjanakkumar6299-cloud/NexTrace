
"use strict";

document.addEventListener("DOMContentLoaded", () => {

    // ==================================
    // CONFIGURATION
    // ==================================

    const API = {
        session: "/api/auth/session",
        profile: "/api/profile/me",
        updateProfile: "/api/profile/update",
        changePassword: "/api/profile/change-password",
        logout: "/api/auth/logout"
    };

    let profile = null;
    let dragging = false;
    let startX = 0;
    let startY = 0;
    let rotationX = 0;
    let rotationY = 0;

    const $ = (selector) => document.querySelector(selector);
    const byId = (id) => document.getElementById(id);

    const profileCard = byId("profileCard");
    const toast = byId("toast");

    // ==================================
    // TOAST
    // ==================================

    function showToast(message) {
        if (!toast) {
            console.log(message);
            return;
        }

        toast.textContent = message;
        toast.classList.add("show");

        setTimeout(() => {
            toast.classList.remove("show");
        }, 3000);
    }

    // ==================================
    // API REQUEST
    // ==================================

    async function apiRequest(url, options = {}) {

        const response = await fetch(url, {
            credentials: "same-origin",
            ...options,
            headers: {
                ...(options.headers || {}),
                ...(options.body instanceof FormData
                    ? {}
                    : { "Content-Type": "application/json" })
            }
        });

        if (!response.ok) {
            let message = "Request failed.";

            try {
                const data = await response.json();
                message = data.message || message;
            } catch (_) {}

            if (response.status === 401) {
                window.location.replace("/landing.html");
            }

            throw new Error(message);
        }

        if (response.status === 204) {
            return null;
        }

        const contentType =
            response.headers.get("content-type") || "";

        if (contentType.includes("application/json")) {
            return response.json();
        }

        return null;
    }

    // ==================================
    // CHECK LOGIN SESSION
    // ==================================

    async function checkSession() {

        try {
            const data = await apiRequest(API.session);

            if (!data || data.success !== true) {
                window.location.replace("/landing.html");
                return false;
            }

            return data;

        } catch (error) {
            console.error("Session verification failed:", error);
            window.location.replace("/landing.html");
            return false;
        }
    }

    // ==================================
    // 3D PROFILE CARD
    // ==================================

    function applyRotation() {

        if (!profileCard) return;

        profileCard.style.setProperty(
            "--rx",
            `${rotationX}deg`
        );

        profileCard.style.setProperty(
            "--ry",
            `${rotationY}deg`
        );
    }

    if (profileCard) {

        profileCard.addEventListener("pointermove", (event) => {

            if (dragging) {

                const dx = event.clientX - startX;
                const dy = event.clientY - startY;

                rotationY += dx * 0.35;
                rotationX -= dy * 0.25;

                rotationX = Math.max(
                    -25,
                    Math.min(25, rotationX)
                );

                rotationY = Math.max(
                    -45,
                    Math.min(45, rotationY)
                );

                startX = event.clientX;
                startY = event.clientY;

            } else if (event.pointerType === "mouse") {

                const rect = profileCard.getBoundingClientRect();

                const x = (event.clientX - rect.left) / rect.width;
                const y = (event.clientY - rect.top) / rect.height;

                rotationY = (x - 0.5) * 13;
                rotationX = (0.5 - y) * 13;

                profileCard.style.setProperty(
                    "--mx",
                    `${x * 100}%`
                );

                profileCard.style.setProperty(
                    "--my",
                    `${y * 100}%`
                );
            }

            applyRotation();
        });

        profileCard.addEventListener("pointerdown", (event) => {

            if (event.target.closest("button")) return;

            dragging = true;

            startX = event.clientX;
            startY = event.clientY;

            profileCard.classList.add("dragging");
            profileCard.setPointerCapture(event.pointerId);
        });

        function stopDragging() {
            dragging = false;
            profileCard.classList.remove("dragging");
        }

        profileCard.addEventListener("pointerup", stopDragging);
        profileCard.addEventListener("pointercancel", stopDragging);

        profileCard.addEventListener("pointerleave", () => {

            if (!dragging) {
                rotationX = 0;
                rotationY = 0;
                applyRotation();
            }
        });
    }

    // ==================================
    // OTHER 3D CARDS
    // ==================================

    document.querySelectorAll(".tilt-card").forEach(card => {

        if (card === profileCard) return;

        card.addEventListener("pointermove", event => {

            if (event.pointerType !== "mouse") return;

            const rect = card.getBoundingClientRect();

            const x = (event.clientX - rect.left) / rect.width;
            const y = (event.clientY - rect.top) / rect.height;

            const rx = (0.5 - y) * 7;
            const ry = (x - 0.5) * 7;

            card.style.transform =
                `perspective(800px) rotateX(${rx}deg) rotateY(${ry}deg) translateY(-3px)`;
        });

        card.addEventListener("pointerleave", () => {
            card.style.transform = "";
        });
    });

    // ==================================
    // PARTICLES
    // ==================================

    const particleContainer = byId("particles");

    if (particleContainer) {

        for (let i = 0; i < 30; i++) {

            const particle = document.createElement("span");

            particle.className = "particle";
            particle.style.left = Math.random() * 100 + "%";

            particle.style.animationDuration =
                (8 + Math.random() * 12) + "s";

            particle.style.animationDelay =
                (-Math.random() * 15) + "s";

            particle.style.opacity = Math.random() * 0.6;

            particleContainer.appendChild(particle);
        }
    }

    // ==================================
    // PROFILE DISPLAY
    // ==================================

    function setText(id, value) {

        const element = byId(id);

        if (element) {
            element.textContent =
                value ?? "Not provided";
        }
    }

    function setInput(id, value) {

        const element = byId(id);

        if (element) {
            element.value = value ?? "";
        }
    }

    function displayProfile(data) {

        profile = data;

        const name =
            data.fullName || data.name || "Developer";

        const username =
            data.username || "developer";

        setText("profileName", name);
        setText("profileUsername", "@" + username);

        setText(
            "profileBio",
            data.bio || "Developer | Code Explorer"
        );

        setText("infoName", name);
        setText("infoEmail", data.email);
        setText("infoUsername", username);
        setText("infoPhone", data.phone);
        setText("infoDob", data.dateOfBirth);
        setText("infoRole", data.role || "USER");

        setText("memberSince", data.memberSince);
        setText("submissionsCount", data.totalSubmissions);
        setText("lastLogin", data.lastLogin);

        setText(
            "accountStatus",
            data.status || "Active"
        );

        setText("problemsCount", data.problemsSolved ?? 0);
        setText("projectsCount", data.totalProjects ?? 0);
        setText("coursesCount", data.totalCourses ?? 0);

        if (data.profileImage && byId("avatarImage")) {
            byId("avatarImage").src = data.profileImage;
        }

        setInput("editName", data.fullName || data.name);
        setInput("editUsername", data.username);
        setInput("editPhone", data.phone);
        setInput("editDob", data.dateOfBirth);
        setInput("editBio", data.bio);
    }

    // ==================================
    // LOAD REAL PROFILE
    // ==================================

    async function loadProfile(sessionData) {

        try {

            const data = await apiRequest(API.profile);

            displayProfile(data);

        } catch (error) {

            console.error("Profile loading error:", error);

            // Show verified session data as fallback.
            displayProfile({
                fullName: sessionData.fullName,
                email: sessionData.email,
                role: "USER",
                status: "Active"
            });

            showToast(
                "Basic profile loaded. Complete profile API is pending."
            );
        }
    }

    // ==================================
    // TABS
    // ==================================

    const tabButtons =
        document.querySelectorAll(".tab-button");

    const tabPanels =
        document.querySelectorAll(".tab-panel");

    function openTab(tabName) {

        tabButtons.forEach(button => {

            button.classList.toggle(
                "active",
                button.dataset.tab === tabName
            );
        });

        tabPanels.forEach(panel => {

            panel.classList.toggle(
                "active",
                panel.id === tabName
            );
        });
    }

    tabButtons.forEach(button => {

        button.addEventListener("click", () => {
            openTab(button.dataset.tab);
        });
    });

    document.querySelectorAll("[data-tab-target]").forEach(button => {

        button.addEventListener("click", () => {
            openTab(button.dataset.tabTarget);
        });
    });

    // ==================================
    // MODAL CONTROLS
    // ==================================

    function openModal(id) {

        const modal = byId(id);

        if (!modal) return;

        modal.classList.add("open");
        document.body.style.overflow = "hidden";
    }

    function closeModal(id) {

        const modal = byId(id);

        if (!modal) return;

        modal.classList.remove("open");
        document.body.style.overflow = "";
    }

    const editProfileBtn = byId("editProfileBtn");
    const editInfoBtn = byId("editInfoBtn");
    const changePasswordBtn = byId("changePasswordBtn");
    const settingsPassword = byId("settingsPassword");
    const settingsEdit = byId("settingsEdit");

    if (editProfileBtn) {
        editProfileBtn.addEventListener("click", () => {

            if (!profile) {
                return showToast("Profile data unavailable.");
            }

            openModal("editModal");
        });
    }

    if (editInfoBtn) {
        editInfoBtn.addEventListener("click", () => {

            if (!profile) {
                return showToast("Profile data unavailable.");
            }

            openModal("editModal");
        });
    }

    if (changePasswordBtn) {
        changePasswordBtn.addEventListener("click", () => {
            openModal("passwordModal");
        });
    }

    if (settingsPassword) {
        settingsPassword.addEventListener("click", () => {
            openModal("passwordModal");
        });
    }

    if (settingsEdit) {
        settingsEdit.addEventListener("click", () => {

            if (!profile) {
                return showToast("Profile data unavailable.");
            }

            openModal("editModal");
        });
    }

    document.querySelectorAll("[data-close]").forEach(button => {

        button.addEventListener("click", () => {
            closeModal(button.dataset.close);
        });
    });

    document.querySelectorAll(".modal-overlay").forEach(modal => {

        modal.addEventListener("click", event => {

            if (event.target === modal) {
                closeModal(modal.id);
            }
        });
    });

    // ==================================
    // SAVE PROFILE
    // ==================================

    const profileForm = byId("profileForm");

    if (profileForm) {

        profileForm.addEventListener("submit", async event => {

            event.preventDefault();

            if (!profile) return;

            const message = byId("editMessage");

            const updatedProfile = {

                fullName: byId("editName")?.value.trim(),
                username: byId("editUsername")?.value.trim(),
                phone: byId("editPhone")?.value.trim(),
                dateOfBirth: byId("editDob")?.value,
                bio: byId("editBio")?.value.trim()
            };

            if (!updatedProfile.fullName) {

                if (message) {
                    message.textContent = "Name is required.";
                }

                return;
            }

            try {

                const result = await apiRequest(
                    API.updateProfile,
                    {
                        method: "PUT",
                        body: JSON.stringify(updatedProfile)
                    }
                );

                displayProfile(
                    result || { ...profile, ...updatedProfile }
                );

                closeModal("editModal");
                showToast("Profile updated successfully!");

            } catch (error) {

                if (message) {
                    message.textContent = error.message;
                }
            }
        });
    }

    // ==================================
    // CHANGE PASSWORD
    // ==================================

    const passwordForm = byId("passwordForm");

    if (passwordForm) {

        passwordForm.addEventListener("submit", async event => {

            event.preventDefault();

            const currentPassword =
                byId("currentPassword")?.value;

            const newPassword =
                byId("newPassword")?.value;

            const confirmPassword =
                byId("confirmPassword")?.value;

            const message = byId("passwordMessage");

            if (newPassword !== confirmPassword) {

                if (message) {
                    message.textContent = "Passwords do not match.";
                }

                return;
            }

            if (newPassword.length < 8) {

                if (message) {
                    message.textContent =
                        "Password must contain at least 8 characters.";
                }

                return;
            }

            try {

                await apiRequest(API.changePassword, {
                    method: "POST",
                    body: JSON.stringify({
                        currentPassword,
                        newPassword
                    })
                });

                if (message) {
                    message.textContent =
                        "Password changed successfully.";
                }

                passwordForm.reset();
                showToast("Password updated!");

            } catch (error) {

                if (message) {
                    message.textContent = error.message;
                }
            }
        });
    }

    // ==================================
    // PROFILE IMAGE PREVIEW
    // ==================================


    // ==================================
    // PROFILE IMAGE UPLOAD
    // ==================================

    const photoInput = byId("photoInput");
    const changePhoto = byId("changePhoto");

    if (changePhoto && photoInput) {

        changePhoto.addEventListener("click", () => {
            photoInput.click();
        });

        photoInput.addEventListener("change", async () => {

            const file = photoInput.files[0];

            if (!file) return;

            if (!["image/jpeg", "image/png"].includes(file.type)) {
                showToast("Please select a JPG or PNG image.");
                photoInput.value = "";
                return;
            }

            if (file.size > 2 * 1024 * 1024) {
                showToast("Image must be smaller than 2 MB.");
                photoInput.value = "";
                return;
            }

            const formData = new FormData();
            formData.append("file", file);

            changePhoto.disabled = true;
            showToast("Uploading profile photo...");

            try {

                const result = await apiRequest(
                    "/api/profile/photo",
                    {
                        method: "POST",
                        body: formData
                    }
                );

                if (!result || result.success !== true) {
                    throw new Error(
                        result?.message || "Photo upload failed."
                    );
                }

                if (result.profileImage && byId("avatarImage")) {
                    byId("avatarImage").src =
                        result.profileImage + "?t=" + Date.now();
                }

                profile = {
                    ...profile,
                    ...result
                };

                showToast("Profile photo uploaded successfully!");

            } catch (error) {

                console.error("Photo upload error:", error);
                showToast(error.message || "Unable to upload photo.");

            } finally {

                changePhoto.disabled = false;
                photoInput.value = "";
            }
        });
    }

    // ==================================
    // LOGOUT
    // ==================================

    async function logout() {

        try {

            await apiRequest(API.logout, {
                method: "POST"
            });

            window.location.replace("/landing.html");

        } catch (error) {

            showToast("Unable to logout. Please try again.");

            console.error("Logout error:", error);
        }
    }

    const logoutBtn = byId("logoutBtn");
    const settingsLogout = byId("settingsLogout");

    if (logoutBtn) {
        logoutBtn.addEventListener("click", logout);
    }

    if (settingsLogout) {
        settingsLogout.addEventListener("click", logout);
    }

    // ==================================
    // MOBILE SIDEBAR
    // ==================================

    const sidebar = byId("sidebar");
    const sidebarToggle = byId("sidebarToggle");

    if (sidebar && sidebarToggle) {

        sidebarToggle.addEventListener("click", () => {
            sidebar.classList.toggle("open");
        });
    }

    // ==================================
    // INITIALIZE PROFILE
    // ==================================

    async function initializeProfile() {

        const sessionData = await checkSession();

        if (!sessionData) return;

        await loadProfile(sessionData);

        console.info("NexTrace profile initialized.");
    }

    initializeProfile();

});
