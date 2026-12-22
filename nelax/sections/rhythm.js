
// ========================================
// NELAX - SECTION 04
// NEON RHYTHM GAME
// ========================================

Nelax.registerSection("rhythm", (content, section) => {

    // تنظیمات بازی
    const SETTINGS = {
        spawnInterval: 0.8,
        travelTime: 2,
        hitWindow: 0.18,
        perfectWindow: 0.08,
        speedIncrease: 0.015,
        minInterval: 0.35
    };

    const arrows = ["←", "↓", "↑", "→"];

    const keys = [
        "ArrowLeft",
        "ArrowDown",
        "ArrowUp",
        "ArrowRight"
    ];

    // ساخت ظاهر بازی
    content.innerHTML = `
        <div class="nelax-rhythm">

            <h2>NEON RHYTHM</h2>

            <div class="rhythm-stats">

                <div class="rhythm-stat">
                    SCORE
                    <strong class="rhythm-score">0</strong>
                </div>

                <div class="rhythm-stat">
                    COMBO
                    <strong class="rhythm-combo">0</strong>
                </div>

                <div class="rhythm-stat">
                    MISS
                    <strong class="rhythm-misses">0</strong>
                </div>

            </div>

            <div class="rhythm-controls">

                <button type="button" class="rhythm-start">
                    START
                </button>

                <button type="button" class="rhythm-pause">
                    PAUSE
                </button>

                <button type="button" class="rhythm-reset">
                    RESET
                </button>

            </div>

            <div class="rhythm-stage">

                ${arrows.map((arrow, i) => `
                    <div class="rhythm-lane" data-dir="${i}">
                        <button
                            type="button"
                            class="rhythm-key"
                            aria-label="${["Left", "Down", "Up", "Right"][i]}"
                        >${arrow}</button>
                    </div>
                `).join("")}

                <div class="rhythm-hit-line"></div>

            </div>

            <div class="rhythm-feedback" aria-live="polite">
                READY
            </div>

        </div>
    `;

    // پیدا کردن عناصر
    const stage = content.querySelector(".rhythm-stage");

    const lanes = [
        ...content.querySelectorAll(".rhythm-lane")
    ];

    const buttons = [
        ...content.querySelectorAll(".rhythm-key")
    ];

    const startBtn = content.querySelector(".rhythm-start");
    const pauseBtn = content.querySelector(".rhythm-pause");
    const resetBtn = content.querySelector(".rhythm-reset");

    const scoreEl = content.querySelector(".rhythm-score");
    const comboEl = content.querySelector(".rhythm-combo");
    const missesEl = content.querySelector(".rhythm-misses");
    const feedback = content.querySelector(".rhythm-feedback");

    // وضعیت بازی
    let running = false;
    let visible = false;

    let elapsed = 0;
    let nextSpawn = 0;
    let lastTime = 0;
    let frameId = null;

    let score = 0;
    let combo = 0;
    let misses = 0;
    let spawned = 0;

    const notes = [];

    // زمان روشن شدن دکمه‌ها
    const keyTimers = [];

    // نمایش امتیاز
    function updateStats() {
        scoreEl.textContent = score;
        comboEl.textContent = combo;
        missesEl.textContent = misses;
    }

    function showFeedback(message, color) {
        feedback.textContent = message;
        feedback.style.color = color;
    }

    function updateButtons() {
        startBtn.disabled = running;
        pauseBtn.disabled = !running;
    }

    // ساخت فلش جدید
    function spawnNote() {

        const dir = Math.floor(Math.random() * 4);

        const el = document.createElement("div");

        el.className = "rhythm-note";
        el.textContent = arrows[dir];

        lanes[dir].appendChild(el);

        // زمان رسیدن فلش به دکمه
        const due = elapsed + SETTINGS.travelTime;

        notes.push({
            dir: dir,
            el: el,
            due: due
        });

        spawned++;

        // افزایش تدریجی سرعت تولید فلش‌ها
        const interval = Math.max(
            SETTINGS.minInterval,
            SETTINGS.spawnInterval -
            spawned * SETTINGS.speedIncrease
        );

        nextSpawn = elapsed + interval;
    }

    // حذف یک فلش
    function removeNote(index) {

        const note = notes[index];

        if (!note) return;

        note.el.remove();
        notes.splice(index, 1);
    }

    // روشن شدن دکمه
    function flashKey(dir, type) {

        const btn = buttons[dir];

        clearTimeout(keyTimers[dir]);

        btn.classList.remove("is-hit", "is-miss");
        btn.classList.add(type);

        keyTimers[dir] = setTimeout(() => {
            btn.classList.remove("is-hit", "is-miss");
        }, 160);
    }

    // ثبت خطا
    function miss(dir) {

        misses++;
        combo = 0;

        updateStats();
        showFeedback("MISS", "#ff4265");

        flashKey(dir, "is-miss");
    }

    // فشار دادن یک جهت
    function hit(dir) {

        if (!running || !visible) return;

        let bestIndex = -1;
        let bestDistance = Infinity;

        // پیدا کردن نزدیک‌ترین فلش به زمان ضربه
        for (let i = 0; i < notes.length; i++) {

            const note = notes[i];

            if (note.dir !== dir) continue;

            const distance = Math.abs(
                note.due - elapsed
            );

            if (
                distance <= SETTINGS.hitWindow &&
                distance < bestDistance
            ) {
                bestIndex = i;
                bestDistance = distance;
            }
        }

        if (bestIndex === -1) {
            miss(dir);
            return;
        }

        // ضربه دقیق یا خوب
        const perfect =
            bestDistance <= SETTINGS.perfectWindow;

        score += perfect ? 100 : 50;
        combo++;

        const note = notes[bestIndex];

        // افکت نورانی حذف فلش
        note.el.style.boxShadow =
            "0 0 30px white, 0 0 45px var(--arrow-color)";

        note.el.style.opacity = "0";

        note.el.style.transition =
            "opacity 0.15s, box-shadow 0.15s";

        const hitElement = note.el;

        setTimeout(() => {
            hitElement.remove();
        }, 160);

        notes.splice(bestIndex, 1);

        flashKey(dir, "is-hit");

        showFeedback(
            perfect ? "PERFECT!" : "GOOD!",
            perfect ? "#4dffb8" : "#45baff"
        );

        updateStats();
    }

    // حرکت فلش‌ها
    function updateNotes() {

        const stageHeight = stage.clientHeight;

        // مرکز دکمه‌های پایین
        const targetY = stageHeight - 38;

        for (let i = notes.length - 1; i >= 0; i--) {

            const note = notes[i];

            const remaining = note.due - elapsed;

            // محاسبه موقعیت فلش از بالا به پایین
            const progress =
                1 - remaining / SETTINGS.travelTime;

            const y =
                -44 + progress * (targetY + 44);

            note.el.style.transform =
                `translate(-50%, ${y - 22}px)`;

            // اگر فلش از زمان ضربه عبور کند
            if (remaining < -SETTINGS.hitWindow) {

                miss(note.dir);
                removeNote(i);
            }
        }
    }

    // حلقه اصلی بازی
    function animate(time) {

        frameId = null;

        if (!running || !visible) return;

        const dt = lastTime
            ? Math.min((time - lastTime) / 1000, 0.05)
            : 0;

        lastTime = time;

        elapsed += dt;

        if (elapsed >= nextSpawn) {
            spawnNote();
        }

        updateNotes();

        frameId = requestAnimationFrame(animate);
    }

    // شروع بازی
    function start() {

        if (running) return;

        running = true;
        lastTime = 0;

        updateButtons();
        showFeedback("GO!", "#4dffb8");

        if (visible && frameId === null) {
            frameId = requestAnimationFrame(animate);
        }
    }

    // توقف بازی
    function pause() {

        running = false;
        lastTime = 0;

        if (frameId !== null) {
            cancelAnimationFrame(frameId);
            frameId = null;
        }

        updateButtons();
        showFeedback("PAUSED", "#ffb43b");
    }

    // شروع مجدد
    function reset() {

        pause();

        elapsed = 0;
        nextSpawn = 0;
        spawned = 0;

        score = 0;
        combo = 0;
        misses = 0;

        notes.forEach(note => note.el.remove());
        notes.length = 0;

        stage.querySelectorAll(".rhythm-note")
            .forEach(el => el.remove());

        buttons.forEach((btn, i) => {
            clearTimeout(keyTimers[i]);
            btn.classList.remove("is-hit", "is-miss");
        });

        updateStats();
        showFeedback("READY", "#ffffff");
    }

    // کنترل با کیبورد
    window.addEventListener("keydown", event => {

        const dir = keys.indexOf(event.key);

        if (dir === -1 || !running || !visible) {
            return;
        }

        event.preventDefault();

        // جلوگیری از امتیاز گرفتن با نگه داشتن کلید
        if (event.repeat) return;

        hit(dir);
    });

    // کنترل با لمس یا کلیک
    buttons.forEach((btn, i) => {

        btn.addEventListener("click", () => {
            hit(i);
        });

    });

    startBtn.addEventListener("click", start);
    pauseBtn.addEventListener("click", pause);
    resetBtn.addEventListener("click", reset);

    // توقف بازی هنگام خروج از بخش
    const observer = new IntersectionObserver(entries => {

        visible = entries[0].isIntersecting;

        if (!visible && running) {
            pause();
        }

    }, {
        threshold: 0
    });

    observer.observe(section);

    updateStats();
    updateButtons();

});
