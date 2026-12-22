
// ========================================
// NELAX - CORE ENGINE
// موتور اصلی سایت
// ========================================

const Nelax = (() => {

    const world = document.getElementById("nelax-world");

    const colors = [
        "#36baff",
        "#a66cff",
        "#ff4fa3",
        "#ff9945",
        "#35e5ff",
        "#ff4265"
    ];

    const sections = [];

    let nextIndex = 0;
    let started = false;
    let ticking = false;

    // ثبت یک ایده جدید
    function registerSection(id, setup) {

        if (sections.some(item => item.id === id)) {
            return;
        }

        sections.push({ id, setup });
    }

    // ساخت یک بخش
    function createSection(index) {

        const section = document.createElement("section");

        section.className = "nelax-section";
        section.dataset.index = index;

        const color = colors[index % colors.length];

        section.style.setProperty(
            "--section-color",
            color
        );

        const content = document.createElement("div");

        content.className = "nelax-content";

        const divider = document.createElement("div");

        divider.className = "neon-divider";
        divider.setAttribute("aria-hidden", "true");

        section.appendChild(content);
        section.appendChild(divider);

        world.appendChild(section);

        // اجرای کد مخصوص هر بخش
        const definition = sections[index];

        if (definition) {

            section.dataset.sectionId = definition.id;

            try {
                definition.setup(content, section);
            } catch (error) {
                console.error(
                    "Nelax section error:",
                    definition.id,
                    error
                );
            }
        }

        return section;
    }

    // اضافه کردن بخش بعدی
    function appendSection() {

        createSection(nextIndex);

        nextIndex++;
    }

    // بررسی فاصله کاربر تا انتهای سایت
    function checkScroll() {

        const distance =
            document.documentElement.scrollHeight
            - window.scrollY
            - window.innerHeight;

        // قبل از رسیدن به انتها، بخش جدید بساز
        if (distance < 1000) {

            appendSection();
            appendSection();
        }

        ticking = false;
    }

    function onScroll() {

        if (!ticking) {

            ticking = true;

            requestAnimationFrame(checkScroll);
        }
    }

    // شروع سایت
    function start() {

        if (started) return;

        started = true;

        const initialCount = Math.max(
            3,
            sections.length
        );

        for (let i = 0; i < initialCount; i++) {
            appendSection();
        }

        window.addEventListener(
            "scroll",
            onScroll,
            { passive: true }
        );

        window.addEventListener(
            "resize",
            onScroll
        );

        checkScroll();
    }

    return {
        registerSection,
        start
    };

})();

// صبر می‌کنیم تا فایل‌های بخش‌ها بارگذاری شوند
document.addEventListener(
    "DOMContentLoaded",
    () => Nelax.start()
);

const credit = document.createElement("div");
credit.className = "nelax-credit";
credit.textContent = "made by: ARASH";
document.body.appendChild(credit);
