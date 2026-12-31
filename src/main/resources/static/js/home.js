
/* =========================================================
   NexTrace — Homepage JavaScript
   File: src/main/resources/static/js/home.js
========================================================= */

"use strict";

document.addEventListener("DOMContentLoaded", () => {
    const $ = (selector, root = document) =>
        root.querySelector(selector);

    const $$ = (selector, root = document) =>
        [...root.querySelectorAll(selector)];

    const reduceMotion = window.matchMedia(
        "(prefers-reduced-motion: reduce)"
    ).matches;

    const finePointer = window.matchMedia(
        "(hover: hover) and (pointer: fine)"
    ).matches;

    /* =====================================================
       1. FOOTER YEAR
    ===================================================== */

    const year = $("#currentYear");

    if (year) {
        year.textContent = new Date().getFullYear();
    }

    /* =====================================================
       2. MOBILE NAVIGATION
    ===================================================== */

    const menuToggle = $("#menuToggle");
    const nav = $("#nav");

    function setMenu(open) {
        if (!menuToggle || !nav) return;

        nav.classList.toggle("is-open", open);
        menuToggle.classList.toggle("is-active", open);

        menuToggle.setAttribute(
            "aria-expanded",
            String(open)
        );

        menuToggle.setAttribute(
            "aria-label",
            open ? "Close navigation" : "Open navigation"
        );

        document.body.classList.toggle("nav-open", open);
    }

    if (menuToggle && nav) {
        menuToggle.addEventListener("click", () => {
            setMenu(!nav.classList.contains("is-open"));
        });

        // Close after clicking a navigation link.
        $$("a", nav).forEach((link) => {
            link.addEventListener("click", () => {
                setMenu(false);
            });
        });

        // Close when clicking outside.
        document.addEventListener("click", (event) => {
            if (
                nav.classList.contains("is-open") &&
                !nav.contains(event.target) &&
                !menuToggle.contains(event.target)
            ) {
                setMenu(false);
            }
        });

        // Close with Escape.
        document.addEventListener("keydown", (event) => {
            if (event.key === "Escape") {
                setMenu(false);
            }
        });

        // Reset when returning to desktop layout.
        window.addEventListener("resize", () => {
            if (window.innerWidth > 850) {
                setMenu(false);
            }
        });
    }

    /* =====================================================
       3. NAVBAR SCROLL EFFECT
    ===================================================== */

    const topbar = $("#topbar");
    let scrollPending = false;

    function updateHeader() {
        if (topbar) {
            topbar.classList.toggle(
                "scrolled",
                window.scrollY > 12
            );
        }

        scrollPending = false;
    }

    window.addEventListener(
        "scroll",
        () => {
            if (!scrollPending) {
                scrollPending = true;
                requestAnimationFrame(updateHeader);
            }
        },
        { passive: true }
    );

    updateHeader();

    /* =====================================================
       4. ACTIVE NAVIGATION LINK
    ===================================================== */

    const currentFile =
        location.pathname.split("/").filter(Boolean).pop()
        || "index.html";

    $$(".nav-link").forEach((link) => {
        const href = link.getAttribute("href") || "";

        const linkFile = href
            .split("#")[0]
            .split("?")[0]
            .split("/")
            .filter(Boolean)
            .pop();

        const active = linkFile === currentFile;

        link.classList.toggle("active", active);

        if (active) {
            link.setAttribute("aria-current", "page");
        } else {
            link.removeAttribute("aria-current");
        }
    });

    /* =====================================================
       5. GALAXY PARTICLE ANIMATION
       Uses the existing canvas: #cosmos
    ===================================================== */

    const canvas = $("#cosmos");
    const ctx = canvas
        ? canvas.getContext("2d", { alpha: true })
        : null;

    if (canvas && ctx && !reduceMotion) {
        let width = 0;
        let height = 0;
        let dpr = 1;
        let particles = [];
        let raf = 0;
        let lastDraw = 0;

        const frameInterval = 1000 / 30;

        const pointer = {
            x: -1000,
            y: -1000
        };

        function particleCount() {
            return Math.min(
                72,
                Math.max(
                    28,
                    Math.floor(
                        (window.innerWidth * window.innerHeight) / 22000
                    )
                )
            );
        }

        function createParticle(randomY = true) {
            return {
                x: Math.random() * width,
                y: randomY
                    ? Math.random() * height
                    : height + 8,

                vx: (Math.random() - 0.5) * 0.18,
                vy: 0.12 + Math.random() * 0.25,

                radius: 0.5 + Math.random() * 1.2,
                alpha: 0.18 + Math.random() * 0.45,

                hue: Math.random() > 0.78 ? 265 : 190,
                phase: Math.random() * Math.PI * 2
            };
        }

        function resizeCanvas() {
            dpr = Math.min(
                window.devicePixelRatio || 1,
                1.5
            );

            width = Math.max(1, window.innerWidth);
            height = Math.max(1, window.innerHeight);

            canvas.width = Math.round(width * dpr);
            canvas.height = Math.round(height * dpr);

            canvas.style.width = `${width}px`;
            canvas.style.height = `${height}px`;

            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

            particles = Array.from(
                { length: particleCount() },
                () => createParticle(true)
            );
        }

        function draw(time) {
            raf = 0;

            if (document.hidden) return;

            if (time - lastDraw < frameInterval) {
                raf = requestAnimationFrame(draw);
                return;
            }

            lastDraw = time;

            ctx.clearRect(0, 0, width, height);

            // Move and draw particles.
            for (const p of particles) {
                p.x += p.vx;
                p.y -= p.vy;

                // Gentle pointer interaction.
                const dx = pointer.x - p.x;
                const dy = pointer.y - p.y;

                if (dx * dx + dy * dy < 14000) {
                    p.x -= dx * 0.0001;
                    p.y -= dy * 0.0001;
                }

                // Recycle particles that leave the screen.
                if (
                    p.y < -8 ||
                    p.x < -10 ||
                    p.x > width + 10
                ) {
                    Object.assign(p, createParticle(false));
                }

                const pulse =
                    0.72 +
                    Math.sin(time * 0.001 + p.phase) * 0.28;

                ctx.beginPath();

                ctx.arc(
                    p.x,
                    p.y,
                    p.radius,
                    0,
                    Math.PI * 2
                );

                ctx.fillStyle =
                    `hsla(${p.hue}, 100%, 77%, ${p.alpha * pulse})`;

                ctx.fill();
            }

            // Connect nearby particles on larger screens.
            if (width > 620) {
                for (let i = 0; i < particles.length; i++) {
                    for (let j = i + 1; j < particles.length; j++) {
                        const a = particles[i];
                        const b = particles[j];

                        const dx = a.x - b.x;
                        const dy = a.y - b.y;
                        const distanceSquared = dx * dx + dy * dy;

                        if (distanceSquared < 90 * 90) {
                            const distance = Math.sqrt(distanceSquared);
                            const alpha =
                                (1 - distance / 90) * 0.11;

                            ctx.beginPath();
                            ctx.moveTo(a.x, a.y);
                            ctx.lineTo(b.x, b.y);

                            ctx.strokeStyle =
                                `rgba(91, 186, 255, ${alpha})`;

                            ctx.lineWidth = 0.6;
                            ctx.stroke();
                        }
                    }
                }
            }

            raf = requestAnimationFrame(draw);
        }

        function startCanvas() {
            if (!raf && !document.hidden) {
                raf = requestAnimationFrame(draw);
            }
        }

        function stopCanvas() {
            if (raf) {
                cancelAnimationFrame(raf);
            }

            raf = 0;
        }

        window.addEventListener(
            "pointermove",
            (event) => {
                pointer.x = event.clientX;
                pointer.y = event.clientY;
            },
            { passive: true }
        );

        window.addEventListener(
            "pointerout",
            (event) => {
                if (!event.relatedTarget) {
                    pointer.x = -1000;
                    pointer.y = -1000;
                }
            },
            { passive: true }
        );

        window.addEventListener(
            "resize",
            resizeCanvas,
            { passive: true }
        );

        document.addEventListener(
            "visibilitychange",
            () => {
                if (document.hidden) {
                    stopCanvas();
                } else {
                    startCanvas();
                }
            }
        );

        resizeCanvas();
        startCanvas();
    }

    /* =====================================================
       6. HERO 3D TILT
       Uses CSS variables instead of overwriting animations.
    ===================================================== */

    const heroStage = $("#heroStage");
    const codePanel = heroStage
        ? $(".code-panel", heroStage)
        : null;

    if (
        heroStage &&
        codePanel &&
        finePointer &&
        !reduceMotion
    ) {
        let tiltFrame = 0;
        let tiltX = 0;
        let tiltY = 0;

        heroStage.addEventListener(
            "pointermove",
            (event) => {
                const rect = heroStage.getBoundingClientRect();

                const x =
                    (event.clientX - rect.left) / rect.width;

                const y =
                    (event.clientY - rect.top) / rect.height;

                tiltX = (0.5 - y) * 5;
                tiltY = (x - 0.5) * 7;

                if (!tiltFrame) {
                    tiltFrame = requestAnimationFrame(() => {
                        codePanel.style.setProperty(
                            "--tilt-x",
                            `${tiltX.toFixed(2)}deg`
                        );

                        codePanel.style.setProperty(
                            "--tilt-y",
                            `${tiltY.toFixed(2)}deg`
                        );

                        tiltFrame = 0;
                    });
                }
            }
        );

        heroStage.addEventListener("pointerleave", () => {
            codePanel.style.setProperty("--tilt-x", "0deg");
            codePanel.style.setProperty("--tilt-y", "0deg");
        });
    }

    /* =====================================================
       7. FEATURE CARD 3D TILT
    ===================================================== */

    if (finePointer && !reduceMotion) {
        $$(".feature-card").forEach((card) => {
            let frame = 0;

            card.addEventListener(
                "pointermove",
                (event) => {
                    const rect = card.getBoundingClientRect();

                    const x =
                        (event.clientX - rect.left) / rect.width;

                    const y =
                        (event.clientY - rect.top) / rect.height;

                    const rotateX = (0.5 - y) * 4;
                    const rotateY = (x - 0.5) * 5;

                    if (frame) {
                        cancelAnimationFrame(frame);
                    }

                    frame = requestAnimationFrame(() => {
                        card.style.transform =
                            `perspective(900px) ` +
                            `rotateX(${rotateX.toFixed(2)}deg) ` +
                            `rotateY(${rotateY.toFixed(2)}deg) ` +
                            `translateY(-3px)`;

                        card.style.setProperty(
                            "--pointer-x",
                            `${x * 100}%`
                        );

                        card.style.setProperty(
                            "--pointer-y",
                            `${y * 100}%`
                        );

                        frame = 0;
                    });
                }
            );

            card.addEventListener("pointerleave", () => {
                if (frame) {
                    cancelAnimationFrame(frame);
                }

                card.style.transform = "";
            });
        });
    }

    /* =====================================================
       8. SCROLL REVEAL ANIMATION
    ===================================================== */

    const revealTargets = $$(
        ".feature-card, .section-heading, .tech-list > span, .final-cta"
    );

    if (
        revealTargets.length &&
        !reduceMotion &&
        "IntersectionObserver" in window
    ) {
        document.documentElement.classList.add("js-motion");

        const observer = new IntersectionObserver(
            (entries, obs) => {
                entries.forEach((entry) => {
                    if (entry.isIntersecting) {
                        entry.target.classList.add("is-visible");
                        obs.unobserve(entry.target);
                    }
                });
            },
            {
                threshold: 0.12,
                rootMargin: "0px 0px -30px 0px"
            }
        );

        revealTargets.forEach((element, index) => {
            element.setAttribute("data-reveal", "");

            element.style.transitionDelay =
                `${(index % 4) * 65}ms`;

            observer.observe(element);
        });
    }

    /* =====================================================
       9. STACK VALUE ACCESSIBILITY
       This is a static demo value, not live JVM memory data.
    ===================================================== */

    const stackValue = $("#stackValue");

    if (stackValue) {
        stackValue.setAttribute(
            "aria-label",
            `Demo value ${stackValue.textContent.trim()}`
        );
    }

    /* =====================================================
       10. BUTTON PRESS FEEDBACK
    ===================================================== */

    $$(
        ".button, .nav-register"
    ).forEach((button) => {
        button.addEventListener("pointerdown", () => {
            button.classList.add("is-pressed");
        });

        ["pointerup", "pointercancel", "pointerleave"].forEach(
            (eventName) => {
                button.addEventListener(eventName, () => {
                    button.classList.remove("is-pressed");
                });
            }
        );
    });

    console.info("NexTrace homepage initialized successfully.");
});

