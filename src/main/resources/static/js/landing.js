
document.addEventListener("DOMContentLoaded", function () {

    // MOBILE NAVIGATION
    const menuToggle = document.getElementById("menuToggle");
    const navLinks = document.getElementById("navLinks");

    if (menuToggle && navLinks) {

        menuToggle.addEventListener("click", function () {
            navLinks.classList.toggle("show");

            menuToggle.textContent =
                navLinks.classList.contains("show") ? "✕" : "☰";
        });

        navLinks.querySelectorAll("a").forEach(link => {
            link.addEventListener("click", function () {
                navLinks.classList.remove("show");
                menuToggle.textContent = "☰";
            });
        });
    }


    // FOOTER YEAR
    const currentYear = document.getElementById("currentYear");

    if (currentYear) {
        currentYear.textContent = new Date().getFullYear();
    }


    // EDITOR DEMO
    const demoRun = document.getElementById("demoRun");
    const demoOutput = document.getElementById("demoOutput");

    if (demoRun && demoOutput) {

        demoRun.addEventListener("click", function () {

            demoRun.textContent = "⏳ Running...";
            demoRun.disabled = true;

            setTimeout(function () {

                demoOutput.textContent = "100";

                const status = document.querySelector(".output-box small");

                if (status) {
                    status.textContent = "Demo completed successfully.";
                }

                demoRun.textContent = "✓ Executed";
                demoRun.disabled = false;

                setTimeout(function () {
                    demoRun.textContent = "▶ Run Code";
                }, 1800);

            }, 700);
        });
    }


    // NAVBAR ACTIVE SECTION
    const sections = document.querySelectorAll("main section[id]");
    const navItems = document.querySelectorAll(".nav-links a");

    function updateActiveLink() {

        let currentSection = "home";

        sections.forEach(section => {

            const sectionTop = section.offsetTop - 130;

            if (window.scrollY >= sectionTop) {
                currentSection = section.getAttribute("id");
            }
        });

        navItems.forEach(link => {

            link.classList.remove("active");

            const href = link.getAttribute("href");

            if (href === "#" + currentSection) {
                link.classList.add("active");
            }
        });
    }

    window.addEventListener("scroll", updateActiveLink);
    updateActiveLink();


    // REVEAL ANIMATIONS
    const revealElements = document.querySelectorAll(
        ".feature-card, .stat-item, .step, .language-item"
    );

    if ("IntersectionObserver" in window) {

        const observer = new IntersectionObserver(function (entries) {

            entries.forEach(entry => {

                if (entry.isIntersecting) {
                    entry.target.classList.add("visible");
                    observer.unobserve(entry.target);
                }

            });

        }, {
            threshold: 0.12
        });

        revealElements.forEach(element => {
            element.classList.add("reveal");
            observer.observe(element);
        });
    }

});
