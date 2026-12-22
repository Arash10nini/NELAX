// ========================================
// NELAX - SECTION 02
// Interactive Neon Snake
// ========================================

Nelax.registerSection("snake", (content, section) => {

    content.innerHTML = `
        <canvas
            class="nelax-snake-canvas"
            aria-label="مار نئونی متحرک">
        </canvas>

        <div class="nelax-snake-hint">
            موس را حرکت بده
        </div>
    `;

    const canvas = content.querySelector(
        ".nelax-snake-canvas"
    );

    const ctx = canvas.getContext("2d");

    // تنظیمات قابل تغییر مار
    const SETTINGS = {
        segments: 45,
        spacing: 5,
        headRadius: 12,
        followSpeed: 0.12,
        colorSpeed: 360,
        glow: 18
    };

    let width = 0;
    let height = 0;

    let targetX = 0;
    let targetY = 0;

    let hue = 200;

    let running = false;
    let frameId = null;
    let lastTime = 0;

    const body = [];

    // تنظیم اندازه بوم نقاشی
    function resizeCanvas() {

        const rect = content.getBoundingClientRect();

        const oldWidth = width;
        const oldHeight = height;

        width = rect.width;
        height = rect.height;

        const dpr = Math.min(
            window.devicePixelRatio || 1,
            2
        );

        canvas.width = Math.round(width * dpr);
        canvas.height = Math.round(height * dpr);

        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

        // ساخت بدن اولیه مار
        if (body.length === 0) {

            targetX = width / 2;
            targetY = height / 2;

            for (let i = 0; i < SETTINGS.segments; i++) {

                body.push({
                    x: targetX - i * SETTINGS.spacing,
                    y: targetY,
                    hue: 200
                });
            }

        } else if (oldWidth && oldHeight) {

            // هماهنگی مار با تغییر اندازه صفحه
            const sx = width / oldWidth;
            const sy = height / oldHeight;

            for (const point of body) {
                point.x *= sx;
                point.y *= sy;
            }

            targetX *= sx;
            targetY *= sy;
        }
    }

    // دریافت موقعیت موس یا انگشت
    function moveTarget(event) {

        const rect = canvas.getBoundingClientRect();

        targetX = Math.max(
            0,
            Math.min(width, event.clientX - rect.left)
        );

        targetY = Math.max(
            0,
            Math.min(height, event.clientY - rect.top)
        );

        // تغییر رنگ با توجه به موقعیت روی صفحه
        hue = (
            (targetX / Math.max(width, 1)) *
            SETTINGS.colorSpeed
            + (targetY / Math.max(height, 1)) * 90
        ) % 360;
    }

    // حرکت بدن مار
    function updateSnake(dt) {

        const follow = 1 - Math.pow(
            1 - SETTINGS.followSpeed,
            dt * 60
        );

        const head = body[0];

        head.x += (targetX - head.x) * follow;
        head.y += (targetY - head.y) * follow;

        // تغییر نرم رنگ سر
        const hueDiff =
            ((hue - head.hue + 540) % 360) - 180;

        head.hue = (head.hue + hueDiff * follow + 360) % 360;

        // هر قسمت بدن از قسمت جلویی پیروی می‌کند
        for (let i = 1; i < body.length; i++) {

            const previous = body[i - 1];
            const current = body[i];

            const dx = previous.x - current.x;
            const dy = previous.y - current.y;

            const distance = Math.hypot(dx, dy);

            if (distance > SETTINGS.spacing) {

                const ratio =
                    SETTINGS.spacing / distance;

                current.x = previous.x - dx * ratio;
                current.y = previous.y - dy * ratio;
            }

            // انتقال تدریجی رنگ در طول بدن
            const diff =
                ((previous.hue - current.hue + 540) % 360) - 180;

            current.hue =
                (current.hue + diff * 0.25 + 360) % 360;
        }
    }

    // رسم یک دایره
    function drawCircle(x, y, radius, color, glow) {

        ctx.beginPath();

        ctx.arc(
            x,
            y,
            radius,
            0,
            Math.PI * 2
        );

        ctx.fillStyle = color;
        ctx.shadowColor = color;
        ctx.shadowBlur = glow;

        ctx.fill();
    }

    // رسم مار
    function drawSnake() {

        ctx.clearRect(0, 0, width, height);

        ctx.save();

        // رسم از دم به سمت سر
        for (let i = body.length - 1; i >= 0; i--) {

            const point = body[i];

            const progress = 1 - i / body.length;

            const radius = Math.max(
                1.5,
                SETTINGS.headRadius *
                Math.pow(progress, 0.65)
            );

            const color =
                `hsl(${point.hue}, 95%, 60%)`;

            drawCircle(
                point.x,
                point.y,
                radius,
                color,
                SETTINGS.glow
            );
        }

        // نور کوچک روی سر مار
        const head = body[0];

        drawCircle(
            head.x,
            head.y,
            SETTINGS.headRadius * 0.55,
            `hsl(${head.hue}, 100%, 85%)`,
            8
        );

        ctx.restore();
    }

    // حلقه انیمیشن
    function animate(time) {

        if (!running) return;

        const dt = lastTime
            ? Math.min((time - lastTime) / 1000, 0.05)
            : 1 / 60;

        lastTime = time;

        updateSnake(dt);
        drawSnake();

        frameId = requestAnimationFrame(animate);
    }

    // شروع انیمیشن
    function startAnimation() {

        if (running) return;

        running = true;
        lastTime = 0;

        frameId = requestAnimationFrame(animate);
    }

    // توقف انیمیشن
    function stopAnimation() {

        running = false;

        if (frameId !== null) {
            cancelAnimationFrame(frameId);
        }

        frameId = null;
    }

    // رویدادهای موس و لمس
    canvas.addEventListener(
        "pointermove",
        moveTarget
    );

    canvas.addEventListener(
        "pointerdown",
        moveTarget
    );

    // هماهنگی با اندازه صفحه
    const resizeObserver = new ResizeObserver(() => {
        resizeCanvas();
        drawSnake();
    });

    resizeObserver.observe(content);

    // اجرای انیمیشن فقط هنگام دیده شدن بخش مار
    const visibilityObserver = new IntersectionObserver(
        (entries) => {

            for (const entry of entries) {

                if (entry.isIntersecting) {
                    startAnimation();
                } else {
                    stopAnimation();
                }
            }
        },
        { threshold: 0 }
    );

    resizeCanvas();
    drawSnake();

    visibilityObserver.observe(section);
});