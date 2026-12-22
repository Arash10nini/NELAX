// ========================================
// NELAX - SECTION 03
// 3D PHYSICS TIMER
// ========================================

Nelax.registerSection("timer", (content, section) => {

    // ==============================
    // SETTINGS
    // تنظیمات قابل تغییر
    // ==============================

    const SETTINGS = {
        maxNumbers: 20,
        gravity: 850,
        bounce: 0.38,
        friction: 0.985,
        spawnInterval: 1,
        fontSize: 48,
        maxParticles: 12
    };

    // ==============================
    // HTML
    // ==============================

    content.innerHTML = `
        <div class="nelax-timer">

            <div class="nelax-timer-ui">

                <h2 class="nelax-timer-title">
                    PHYSICS TIMER
                </h2>

                <div class="nelax-timer-count">
                    00:00
                </div>

                <div class="nelax-timer-buttons">

                    <button type="button"
                            class="timer-start">
                        START
                    </button>

                    <button type="button"
                            class="timer-pause">
                        PAUSE
                    </button>

                    <button type="button"
                            class="timer-reset">
                        RESET
                    </button>

                </div>
            </div>

            <div class="nelax-timer-stage">
                <div class="nelax-timer-floor"></div>
            </div>

        </div>
    `;

    const stage = content.querySelector(
        ".nelax-timer-stage"
    );

    const counter = content.querySelector(
        ".nelax-timer-count"
    );

    const startButton = content.querySelector(
        ".timer-start"
    );

    const pauseButton = content.querySelector(
        ".timer-pause"
    );

    const resetButton = content.querySelector(
        ".timer-reset"
    );

    // ==============================
    // GAME STATE
    // ==============================

    let running = false;
    let elapsed = 0;
    let nextNumber = 1;

    let width = 0;
    let height = 0;

    let lastTime = 0;
    let frameId = null;
    let visible = true;

    const numbers = [];
    const particles = [];

    // ==============================
    // RANDOM HELPER
    // ==============================

    function random(min, max) {
        return min + Math.random() * (max - min);
    }

    // ==============================
    // STAGE SIZE
    // ==============================

    function resizeStage() {

        width = stage.clientWidth;
        height = stage.clientHeight;

        for (const n of numbers) {

            n.x = Math.max(
                0,
                Math.min(n.x, width - n.w)
            );

            n.y = Math.max(
                0,
                Math.min(n.y, height - n.h)
            );
        }
    }

    // ==============================
    // TIMER DISPLAY
    // ==============================

    function updateCounter() {

        const seconds = Math.floor(elapsed);

        const minutes = Math.floor(
            seconds / 60
        );

        const remaining = seconds % 60;

        counter.textContent =
            String(minutes).padStart(2, "0") +
            ":" +
            String(remaining).padStart(2, "0");
    }

    // ==============================
    // BUTTON STATE
    // ==============================

    function updateButtons() {

        startButton.disabled = running;

        pauseButton.disabled = !running;
    }

    // ==============================
    // DRAW NUMBER
    // ==============================

    function renderNumber(n) {

        n.el.style.transform = `
            translate3d(${n.x}px, ${n.y}px, 0)
            rotate(${n.angle}deg)
        `;
    }

    // ==============================
    // CREATE NUMBER
    // ==============================

    function spawnNumber(value) {

        if (width < 1 || height < 1) return;

        // حذف قدیمی‌ترین عدد
        if (numbers.length >= SETTINGS.maxNumbers) {

            const oldest = numbers.shift();

            removeNumber(oldest);
        }

        const el = document.createElement("div");

        el.className = "nelax-timer-number";

        const digit = document.createElement("span");

        digit.className = "nelax-timer-digit";

        digit.textContent = value;

        const hue = (value * 47 + 220) % 360;

        el.style.setProperty(
            "--digit-hue",
            hue
        );

        const size = Math.min(
            SETTINGS.fontSize,
            width * 0.12,
            height * 0.22
        );

        el.style.fontSize = size + "px";

        el.appendChild(digit);

        stage.appendChild(el);

        const w = el.offsetWidth;
        const h = el.offsetHeight;

        const n = {
            el: el,

            x: random(
                0,
                Math.max(0, width - w)
            ),

            y: random(
                0,
                Math.max(0, height * 0.12)
            ),

            w: w,
            h: h,

            vx: random(-75, 75),
            vy: random(0, 60),

            angle: random(-25, 25),
            spin: random(-100, 100),

            hue: hue,
            grounded: false
        };

        numbers.push(n);

        renderNumber(n);
    }

    // ==============================
    // LIGHT PARTICLES
    // ==============================

    function createParticles(n) {

        const cx = n.x + n.w / 2;
        const cy = n.y + n.h / 2;

        for (
            let i = 0;
            i < SETTINGS.maxParticles;
            i++
        ) {

            const el = document.createElement("div");

            el.className = "nelax-timer-particle";

            el.style.background =
                `hsl(${n.hue}, 100%, 70%)`;

            el.style.color =
                `hsl(${n.hue}, 100%, 70%)`;

            stage.appendChild(el);

            const angle = random(0, Math.PI * 2);
            const speed = random(50, 180);

            particles.push({
                el: el,
                x: cx,
                y: cy,
                vx: Math.cos(angle) * speed,
                vy: Math.sin(angle) * speed,
                life: 0.5
            });
        }
    }

    // ==============================
    // REMOVE NUMBER
    // ==============================

    function removeNumber(n) {

        createParticles(n);

        n.el.classList.add("is-removing");

        n.el.addEventListener(
            "animationend",
            () => n.el.remove(),
            { once: true }
        );
    }

    // ==============================
    // UPDATE PARTICLES
    // ==============================

    function updateParticles(dt) {

        for (
            let i = particles.length - 1;
            i >= 0;
            i--
        ) {

            const p = particles[i];

            p.life -= dt;

            if (p.life <= 0) {

                p.el.remove();

                particles.splice(i, 1);

                continue;
            }

            p.x += p.vx * dt;
            p.y += p.vy * dt;

            p.vy += 180 * dt;

            p.el.style.transform =
                `translate(${p.x}px, ${p.y}px)`;

            p.el.style.opacity =
                Math.min(1, p.life * 2);
        }
    }

    // ==============================
    // NUMBER COLLISIONS
    // برخورد اعداد با یکدیگر
    // ==============================

    function resolveCollisions() {

        for (let i = 0; i < numbers.length; i++) {

            for (
                let j = i + 1;
                j < numbers.length;
                j++
            ) {

                const a = numbers[i];
                const b = numbers[j];

                const dx =
                    (b.x + b.w / 2) -
                    (a.x + a.w / 2);

                const dy =
                    (b.y + b.h / 2) -
                    (a.y + a.h / 2);

                const overlapX =
                    (a.w + b.w) / 2 -
                    Math.abs(dx);

                const overlapY =
                    (a.h + b.h) / 2 -
                    Math.abs(dy);

                if (overlapX <= 0 || overlapY <= 0) {
                    continue;
                }

                // برخورد عمودی
                if (overlapY < overlapX) {

                    const sign = dy >= 0 ? 1 : -1;

                    a.y -= overlapY * 0.5 * sign;
                    b.y += overlapY * 0.5 * sign;

                    const relative = b.vy - a.vy;

                    if (relative * sign < 0) {

                        const impulse =
                            relative *
                            (1 + SETTINGS.bounce) / 2;

                        a.vy += impulse;
                        b.vy -= impulse;
                    }

                    a.vx *= 0.96;
                    b.vx *= 0.96;

                } else {

                    // برخورد افقی
                    const sign = dx >= 0 ? 1 : -1;

                    a.x -= overlapX * 0.5 * sign;
                    b.x += overlapX * 0.5 * sign;

                    const relative = b.vx - a.vx;

                    if (relative * sign < 0) {

                        const impulse =
                            relative *
                            (1 + SETTINGS.bounce) / 2;

                        a.vx += impulse;
                        b.vx -= impulse;
                    }
                }
            }
        }
    }

    // ==============================
    // PHYSICS ENGINE
    // ==============================

    function updatePhysics(dt) {

        for (const n of numbers) {

            // جاذبه
            n.vy += SETTINGS.gravity * dt;

            n.x += n.vx * dt;
            n.y += n.vy * dt;

            n.angle += n.spin * dt;

            // برخورد با دیوار چپ
            if (n.x < 0) {

                n.x = 0;

                n.vx = Math.abs(n.vx) * 0.6;
                n.spin *= -0.7;
            }

            // برخورد با دیوار راست
            if (n.x + n.w > width) {

                n.x = Math.max(0, width - n.w);

                n.vx = -Math.abs(n.vx) * 0.6;
                n.spin *= -0.7;
            }

            // برخورد با زمین
            if (n.y + n.h >= height) {

                n.y = height - n.h;

                if (n.vy > 100) {

                    n.vy =
                        -n.vy * SETTINGS.bounce;

                    n.spin *= 0.6;

                } else {

                    n.vy = 0;
                }

                n.vx *= Math.pow(
                    SETTINGS.friction,
                    dt * 60
                );

                n.spin *= 0.95;

                if (Math.abs(n.vx) < 1) {
                    n.vx = 0;
                }

                if (Math.abs(n.spin) < 1) {
                    n.spin = 0;
                }
            }
        }

        // چند مرحله برای پایداری برخوردها
        for (let i = 0; i < 3; i++) {

            resolveCollisions();

            for (const n of numbers) {

                n.x = Math.max(
                    0,
                    Math.min(n.x, width - n.w)
                );

                n.y = Math.max(
                    0,
                    Math.min(n.y, height - n.h)
                );
            }
        }

        for (const n of numbers) {
            renderNumber(n);
        }

        updateParticles(dt);
    }

    // ==============================
    // MAIN ANIMATION LOOP
    // ==============================

    function animate(time) {

        frameId = null;

        if (!running || !visible) return;

        const dt = lastTime
            ? Math.min(
                (time - lastTime) / 1000,
                0.05
            )
            : 1 / 60;

        lastTime = time;

        elapsed += dt;

        // هر ثانیه یک عدد جدید
        while (
            elapsed >=
            nextNumber * SETTINGS.spawnInterval
        ) {

            spawnNumber(nextNumber);

            nextNumber++;
        }

        updateCounter();

        // گام‌های کوچک‌تر برای برخورد بهتر
        const steps = 3;

        for (let i = 0; i < steps; i++) {

            updatePhysics(dt / steps);
        }

        frameId = requestAnimationFrame(animate);
    }

    // ==============================
    // START / PAUSE / RESET
    // ==============================

    function start() {

        if (running) return;

        running = true;
        lastTime = 0;

        updateButtons();

        if (visible) {

            frameId = requestAnimationFrame(
                animate
            );
        }
    }

    function pause() {

        running = false;
        lastTime = 0;

        if (frameId !== null) {

            cancelAnimationFrame(frameId);

            frameId = null;
        }

        updateButtons();
    }

    function reset() {

        pause();

        elapsed = 0;
        nextNumber = 1;

        numbers.length = 0;
        particles.length = 0;

        stage.querySelectorAll(
            ".nelax-timer-number, .nelax-timer-particle"
        ).forEach(el => el.remove());

        updateCounter();
    }

    // ==============================
    // BUTTON EVENTS
    // ==============================

    startButton.addEventListener(
        "click",
        start
    );

    pauseButton.addEventListener(
        "click",
        pause
    );

    resetButton.addEventListener(
        "click",
        reset
    );

    // ==============================
    // RESPONSIVE
    // ==============================

    const resizeObserver = new ResizeObserver(
        resizeStage
    );

    resizeObserver.observe(stage);

    // ==============================
    // PERFORMANCE
    // ==============================

    const visibilityObserver =
        new IntersectionObserver((entries) => {

            visible = entries[0].isIntersecting;

            lastTime = 0;

            if (!visible) {

                if (frameId !== null) {

                    cancelAnimationFrame(frameId);

                    frameId = null;
                }

            } else if (
                running &&
                frameId === null
            ) {

                frameId = requestAnimationFrame(
                    animate
                );
            }
        });

    visibilityObserver.observe(section);

    // ==============================
    // INITIALIZE
    // ==============================

    resizeStage();

    updateCounter();

    updateButtons();

});