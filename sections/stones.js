
// ========================================
// NELAX - SECTION 06
// STONE WORLD
// ========================================

Nelax.registerSection("stones", (content, section) => {

    const SETTINGS = {
        stoneCount: 10,
        gravity: 1400,
        maxFall: 1000,
        bounce: 0.22,
        friction: 0.985,
        particleCount: 32
    };

    content.innerHTML = `
        <div class="nelax-stones">
            <div class="stones-stage">

                <canvas class="stones-canvas"
                    aria-label="محیط تعاملی سنگ‌ها">
                </canvas>

                <div class="stones-hud">
                    <h2>STONE WORLD</h2>
                    <div class="stones-count"></div>
                </div>

                <button type="button" class="stones-reset">
                    RESET
                </button>

            </div>
        </div>
    `;

    const stage = content.querySelector(".stones-stage");
    const canvas = content.querySelector(".stones-canvas");
    const ctx = canvas.getContext("2d");
    const countEl = content.querySelector(".stones-count");
    const resetBtn = content.querySelector(".stones-reset");

    let width = 0;
    let height = 0;
    let floorY = 0;

    let stones = [];
    let particles = [];
    let player;
    let held = null;

    let pointerId = null;
    let pointerX = 0;
    let pointerY = 0;
    let offsetX = 0;
    let offsetY = 0;

    let visible = false;
    let frameId = null;
    let lastTime = 0;
    let accumulator = 0;
    let gameTime = 0;
    let colorIndex = 0;

    const colors = [
        "#c68aff",
        "#47dcff",
        "#ffb84d",
        "#ff67ae",
        "#83e7b5"
    ];

    const clamp = (v, min, max) =>
        Math.max(min, Math.min(v, max));

    function updateCount() {
        countEl.textContent =
            `STONES: ${stones.length} / ${SETTINGS.stoneCount}`;
    }

    // ساخت یک سنگ با شکل و اندازه متفاوت
    function createStone(x, y, radius) {

        const points = [];
        const sides = 8;

        for (let i = 0; i < sides; i++) {

            const angle = i / sides * Math.PI * 2;
            const r = radius * (0.85 + Math.random() * 0.15);

            points.push({
                x: Math.cos(angle) * r,
                y: Math.sin(angle) * r
            });
        }

        return {
            x, y,
            r: radius,
            vx: 0,
            vy: 0,
            angle: 0,
            spin: 0,
            points,
            shade: Math.floor(75 + Math.random() * 35)
        };
    }

    // ساخت آدمک جدید
    function spawnPlayer() {
        const fromHouse = colorIndex % 2 === 0;
        const fromLeft = colorIndex % 2 === 0;
    
        // مختصات در، مطابق با تابع drawHouse
        const houseX = width * 0.10;
        const houseW = Math.min(120, width * 0.23);
        const doorX = houseX + houseW * 0.705;
    
        player = {
            x: fromHouse
                ? doorX
                : (fromLeft ? -20 : width + 20),
            targetX: width * 0.27,
            y: floorY,
            color: colors[colorIndex % colors.length],
            entering: true,
            alive: true
        };
    
        colorIndex++;
    }

    // ساخت سنگ‌های اولیه
    function resetWorld() {

        stones = [];
        particles = [];
        held = null;
        pointerId = null;
        colorIndex = 0;

        const r = Math.min(28, width * 0.052);
        const center = width * 0.76;

        // چیدمان ۱۰ سنگ در چهار ردیف
        const rows = [4, 3, 2, 1];

        rows.forEach((amount, row) => {

            for (let i = 0; i < amount; i++) {

                const x = center +
                    (i - (amount - 1) / 2) * r * 1.9;

                const y = floorY - r -
                    row * r * 1.7;

                stones.push(createStone(x, y, r));
            }
        });

        spawnPlayer();
        updateCount();
    }

    function resizeWorld() {

        const oldWidth = width;
        const oldFloor = floorY;

        width = stage.clientWidth;
        height = stage.clientHeight;

        if (!width || !height) return;

        const dpr = Math.min(window.devicePixelRatio || 1, 2);

        canvas.width = Math.round(width * dpr);
        canvas.height = Math.round(height * dpr);

        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

        floorY = height - Math.max(45, height * 0.12);

        if (oldWidth && stones.length) {

            const ratio = width / oldWidth;

            stones.forEach(s => {
                s.x *= ratio;
                s.y += floorY - oldFloor;
                s.x = clamp(s.x, s.r, width - s.r);
            });

            if (player) {
                player.x *= ratio;
                player.targetX = width * 0.27;
                player.y = floorY;
            }

            held = null;
            pointerId = null;

        } else {
            resetWorld();
        }

        draw();
    }

    // افکت کارتونی حذف آدمک
    function burstPlayer() {

        for (let i = 0; i < SETTINGS.particleCount; i++) {

            const angle = Math.random() * Math.PI * 2;
            const speed = 70 + Math.random() * 220;

            particles.push({
                x: player.x,
                y: floorY - 24,
                vx: Math.cos(angle) * speed,
                vy: Math.sin(angle) * speed - 80,
                life: 0.6 + Math.random() * 0.6,
                size: 2 + Math.random() * 4,
                color: player.color
            });
        }

        player.alive = false;
    }

    // حذف سنگ برخوردکننده و تولید سنگ جدید
    function replaceStone(index) {

        const old = stones[index];

        if (held === old) {
            held = null;
            pointerId = null;
        }

        stones.splice(index, 1);

        const r = Math.min(28, width * 0.052);

        stones.push(createStone(
            width * 0.76,
            -r * 2,
            r
        ));

        updateCount();
    }

    // برخورد دو سنگ با یکدیگر
    function collideStones(a, b) {

        let dx = b.x - a.x;
        let dy = b.y - a.y;

        let distance = Math.hypot(dx, dy);
        const minDistance = (a.r + b.r) * 0.93;

        if (distance >= minDistance) return;

        if (distance < 0.001) {
            dx = 1;
            dy = 0;
            distance = 1;
        }

        const nx = dx / distance;
        const ny = dy / distance;

        const overlap = minDistance - distance;

        const invA = a === held ? 0 : 1;
        const invB = b === held ? 0 : 1;
        const total = invA + invB;

        if (!total) return;

        a.x -= nx * overlap * invA / total;
        a.y -= ny * overlap * invA / total;

        b.x += nx * overlap * invB / total;
        b.y += ny * overlap * invB / total;

        const relative =
            (b.vx - a.vx) * nx +
            (b.vy - a.vy) * ny;

        if (relative < 0) {

            const impulse =
                -(1 + SETTINGS.bounce) * relative / total;

            a.vx -= impulse * nx * invA;
            a.vy -= impulse * ny * invA;

            b.vx += impulse * nx * invB;
            b.vy += impulse * ny * invB;
        }
    }

    // برخورد سنگ با آدمک
    function checkPlayerHit(s) {

        if (!player.alive || player.entering || s === held)
            return false;

        if (s.vy < 110) return false;

        const nearestX = clamp(
            s.x, player.x - 9, player.x + 9
        );

        const nearestY = clamp(
            s.y, floorY - 48, floorY - 2
        );

        return Math.hypot(
            s.x - nearestX,
            s.y - nearestY
        ) < s.r * 0.9;
    }

    function updatePhysics(dt) {

        gameTime += dt;

        // ورود آدمک جدید از گوشه تصویر
        if (player.alive && player.entering) {

            const delta = player.targetX - player.x;
            const step = 180 * dt;

            if (Math.abs(delta) <= step) {
                player.x = player.targetX;
                player.entering = false;
            } else {
                player.x += Math.sign(delta) * step;
            }
        }

        // حرکت سنگی که با موس گرفته شده
        if (held) {

            const tx = clamp(
                pointerX - offsetX,
                held.r, width - held.r
            );

            const ty = clamp(
                pointerY - offsetY,
                held.r, floorY - held.r
            );

            held.vx = clamp((tx - held.x) / dt, -900, 900);
            held.vy = clamp((ty - held.y) / dt, -900, 900);

            held.x = tx;
            held.y = ty;
        }

        // جاذبه و حرکت سنگ‌ها
        for (const s of stones) {

            if (s === held) continue;

            s.vy = Math.min(
                s.vy + SETTINGS.gravity * dt,
                SETTINGS.maxFall
            );

            s.x += s.vx * dt;
            s.y += s.vy * dt;
            s.angle += s.spin * dt;

            s.vx *= SETTINGS.friction;
            s.spin *= 0.99;

            if (checkPlayerHit(s)) {

                burstPlayer();
                replaceStone(stones.indexOf(s));
                spawnPlayer();
                break;
            }
        }

        // چند مرحله حل برخورد برای پایداری سنگ‌ها
        for (let pass = 0; pass < 5; pass++) {

            for (let i = 0; i < stones.length; i++) {
                for (let j = i + 1; j < stones.length; j++) {
                    collideStones(stones[i], stones[j]);
                }
            }

            for (const s of stones) {

                if (s === held) continue;

                if (s.x < s.r) {
                    s.x = s.r;
                    s.vx = Math.abs(s.vx) * 0.3;
                }

                if (s.x > width - s.r) {
                    s.x = width - s.r;
                    s.vx = -Math.abs(s.vx) * 0.3;
                }

                if (s.y + s.r >= floorY) {

                    s.y = floorY - s.r;

                    if (s.vy > 100) {
                        s.vy *= -SETTINGS.bounce;
                    } else {
                        s.vy = 0;
                    }

                    s.vx *= 0.88;
                }
            }
        }

        // حرکت ذرات نور
        for (const p of particles) {
            p.life -= dt;
            p.vy += 500 * dt;
            p.x += p.vx * dt;
            p.y += p.vy * dt;
        }

        particles = particles.filter(p => p.life > 0);
    }

    // رسم خانه در پس‌زمینه
    function drawHouse() {

        const x = width * 0.10;
        const w = Math.min(120, width * 0.23);
        const h = w * 0.72;
        const y = floorY - h;

        ctx.save();

        ctx.fillStyle = "#302b49";
        ctx.strokeStyle = "#746197";
        ctx.lineWidth = 2;

        ctx.fillRect(x, y, w, h);
        ctx.strokeRect(x, y, w, h);

        ctx.beginPath();
        ctx.moveTo(x - 8, y);
        ctx.lineTo(x + w / 2, y - w * 0.43);
        ctx.lineTo(x + w + 8, y);
        ctx.closePath();

        ctx.fillStyle = "#4d3567";
        ctx.fill();
        ctx.stroke();

        // پنجره روشن
        ctx.shadowColor = "#ffc76a";
        ctx.shadowBlur = 12;
        ctx.fillStyle = "#ffd48b";

        ctx.fillRect(
            x + w * 0.12,
            y + h * 0.23,
            w * 0.23,
            h * 0.28
        );

        ctx.shadowBlur = 0;

        // در
        ctx.fillStyle = "#171425";
        ctx.fillRect(
            x + w * 0.58,
            y + h * 0.43,
            w * 0.25,
            h * 0.57
        );

        ctx.restore();
    }

    function drawBackground() {

        // ستاره‌های ثابت
        ctx.fillStyle = "#b5a8d8";

        for (let i = 0; i < 35; i++) {

            const x = ((i * 137.5) % 1000) / 1000 * width;
            const y = ((i * 79.3) % 1000) / 1000 * floorY * 0.65;

            ctx.globalAlpha = 0.25 + (i % 4) * 0.12;
            ctx.fillRect(x, y, 2, 2);
        }

        ctx.globalAlpha = 1;

        drawHouse();

        // زمین
        ctx.fillStyle = "#191529";
        ctx.fillRect(0, floorY, width, height - floorY);

        ctx.strokeStyle = "#a66cff";
        ctx.shadowColor = "#a66cff";
        ctx.shadowBlur = 10;
        ctx.lineWidth = 2;

        ctx.beginPath();
        ctx.moveTo(0, floorY);
        ctx.lineTo(width, floorY);
        ctx.stroke();

        ctx.shadowBlur = 0;
    }

    // رسم آدمک نئونی
    function drawPlayer() {

        if (!player.alive) return;

        const x = player.x;
        const y = player.y;
        const walk = player.entering
            ? Math.sin(gameTime * 15) * 6 : 0;

        ctx.save();

        ctx.strokeStyle = player.color;
        ctx.fillStyle = player.color;
        ctx.shadowColor = player.color;
        ctx.shadowBlur = 14;
        ctx.lineWidth = 4;
        ctx.lineCap = "round";
        ctx.lineJoin = "round";

        // سر
        ctx.beginPath();
        ctx.arc(x, y - 40, 7, 0, Math.PI * 2);
        ctx.fill();

        // بدن و دست‌ها
        ctx.beginPath();
        ctx.moveTo(x, y - 31);
        ctx.lineTo(x, y - 17);
        ctx.moveTo(x - 10, y - 20);
        ctx.lineTo(x, y - 28);
        ctx.lineTo(x + 10, y - 20);
        ctx.stroke();

        // پاها
        ctx.beginPath();
        ctx.moveTo(x - 8 + walk, y - 2);
        ctx.lineTo(x, y - 17);
        ctx.lineTo(x + 8 - walk, y - 2);
        ctx.stroke();

        ctx.restore();
    }

    function drawStone(s) {

        ctx.save();
        ctx.translate(s.x, s.y);
        ctx.rotate(s.angle);

        ctx.beginPath();

        s.points.forEach((p, i) => {
            if (i === 0) ctx.moveTo(p.x, p.y);
            else ctx.lineTo(p.x, p.y);
        });

        ctx.closePath();

        const gradient = ctx.createLinearGradient(
            -s.r, -s.r, s.r, s.r
        );

        gradient.addColorStop(0, "#a6a1b8");
        gradient.addColorStop(0.5, `rgb(${s.shade},${s.shade},${s.shade + 15})`);
        gradient.addColorStop(1, "#302c40");

        ctx.fillStyle = gradient;
        ctx.fill();

        ctx.strokeStyle = s === held ? "#d7b5ff" : "#827a99";
        ctx.lineWidth = s === held ? 2 : 1;
        ctx.stroke();

        ctx.restore();
    }

    function drawSnow() {
        ctx.save();
        ctx.fillStyle = "#e4efff";
    
        for (let i = 0; i < 65; i++) {
            const speed = 18 + (i % 5) * 7;
            const radius = 1 + (i % 4) * 0.45;
    
            // حرکت آرام دانه‌های برف
            const y = (i * 73 + gameTime * speed) % floorY;
    
            const x = (
                i * 137.5 +
                Math.sin(gameTime * 0.8 + i) * 18 +
                width
            ) % width;
    
            ctx.globalAlpha = 0.25 + (i % 4) * 0.12;
    
            ctx.beginPath();
            ctx.arc(x, y, radius, 0, Math.PI * 2);
            ctx.fill();
        }
    
        ctx.restore();
    }

    function draw() {

        ctx.clearRect(0, 0, width, height);

        drawBackground();
        drawSnow();
        drawPlayer();

        for (const s of stones) {
            if (s !== held) drawStone(s);
        }

        if (held) drawStone(held);

        for (const p of particles) {

            ctx.save();
            ctx.globalAlpha = Math.min(1, p.life * 2);
            ctx.fillStyle = p.color;
            ctx.shadowColor = p.color;
            ctx.shadowBlur = 12;

            ctx.beginPath();
            ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
            ctx.fill();

            ctx.restore();
        }
    }

    // دریافت مختصات موس یا لمس
    function pointerPosition(event) {

        const rect = canvas.getBoundingClientRect();

        return {
            x: event.clientX - rect.left,
            y: event.clientY - rect.top
        };
    }

    // برداشتن سنگ
    canvas.addEventListener("pointerdown", event => {

        if (held) return;

        const pos = pointerPosition(event);

        for (let i = stones.length - 1; i >= 0; i--) {

            const s = stones[i];

            if (Math.hypot(pos.x - s.x, pos.y - s.y) <= s.r + 5) {

                event.preventDefault();

                held = s;
                pointerId = event.pointerId;

                offsetX = pos.x - s.x;
                offsetY = pos.y - s.y;

                pointerX = pos.x;
                pointerY = pos.y;

                s.vx = 0;
                s.vy = 0;

                canvas.setPointerCapture(event.pointerId);
                break;
            }
        }
    });

    // جابه‌جایی سنگ
    canvas.addEventListener("pointermove", event => {

        if (!held || event.pointerId !== pointerId) return;

        const pos = pointerPosition(event);

        pointerX = pos.x;
        pointerY = pos.y;
    });

    // رها کردن سنگ
    function releaseStone(event) {

        if (event.pointerId !== pointerId) return;

        held = null;
        pointerId = null;
    }

    canvas.addEventListener("pointerup", releaseStone);
    canvas.addEventListener("pointercancel", releaseStone);
    canvas.addEventListener("lostpointercapture", releaseStone);

    resetBtn.addEventListener("click", resetWorld);

    // حلقه اصلی بازی
    function animate(time) {

        frameId = null;

        if (!visible) return;

        const dt = lastTime
            ? Math.min((time - lastTime) / 1000, 0.05)
            : 0;

        lastTime = time;
        accumulator += dt;

        const step = 1 / 120;

        while (accumulator >= step) {
            updatePhysics(step);
            accumulator -= step;
        }

        draw();
        frameId = requestAnimationFrame(animate);
    }

    // هماهنگی با اندازه صفحه
    const resizeObserver = new ResizeObserver(resizeWorld);
    resizeObserver.observe(stage);

    // توقف فیزیک هنگام خروج از بخش
    const visibilityObserver = new IntersectionObserver(entries => {

        visible = entries[0].isIntersecting;
        lastTime = 0;
        accumulator = 0;

        if (!visible) {

            held = null;
            pointerId = null;

            if (frameId !== null) {
                cancelAnimationFrame(frameId);
                frameId = null;
            }

        } else if (frameId === null) {

            frameId = requestAnimationFrame(animate);
        }
    });

    resizeWorld();
    visibilityObserver.observe(stage);

});
