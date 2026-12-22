
/* =====================================
   NELAX - SECTION 05
   NEON PLAYER V2
===================================== */

Nelax.registerSection("player", (content, section) => {

    const SETTINGS = {
        gravity: 1500,
        speed: 250,
        acceleration: 1800,
        friction: 2000,
        jump: 620,
        maxFall: 900,

        playerWidth: 24,
        playerHeight: 48,

        cursorWidth: 20,
        cursorHeight: 32,

        floorHeight: 18
    };

    content.innerHTML = `
        <div class="nelax-player">

            <h2>NEON PLAYER</h2>

            <p class="player-description">
                حرکت: A و D | پرش: W یا Space
                <br>
                آدمک می‌تواند روی اشاره‌گر موس بایستد.
            </p>

            <div class="player-stage" tabindex="0">

                <canvas class="player-canvas"></canvas>

                <div class="player-touch-controls">

                    <button type="button"
                            class="player-jump"
                            aria-label="پرش">
                        ↑
                    </button>

                    <div class="player-joystick">
                        <div class="player-stick"></div>
                    </div>

                </div>

            </div>

            <div class="player-controls">
                <button type="button" class="player-reset">
                    RESET
                </button>
            </div>

        </div>
    `;

    const stage = content.querySelector(".player-stage");
    const canvas = content.querySelector(".player-canvas");
    const ctx = canvas.getContext("2d");

    const joystick = content.querySelector(".player-joystick");
    const stick = content.querySelector(".player-stick");
    const jumpBtn = content.querySelector(".player-jump");
    const resetBtn = content.querySelector(".player-reset");
    
// =====================================
// FULLSCREEN - INTERACTIVE OBJECTS
// =====================================

// انتقال عنوان به داخل محیط فیزیک
const playerTitle = content.querySelector("h2");

stage.appendChild(playerTitle);

// انتقال دکمه ریست به داخل محیط فیزیک
const playerControls =
    content.querySelector(".player-controls");

stage.appendChild(playerControls);

// اجسامی که آدمک می‌تواند روی آن‌ها بایستد
const solidObjects = [
    playerTitle,
    resetBtn
];

// دریافت موقعیت واقعی اجسام در محیط بازی
function getObjectSurfaces() {

    const stageRect = stage.getBoundingClientRect();

    return solidObjects.map(element => {

        const rect = element.getBoundingClientRect();

        return {
            x: rect.left - stageRect.left,
            y: rect.top - stageRect.top,
            w: rect.width,
            h: rect.height
        };

    });
}

    let width = 0;
    let height = 0;
    let floorY = 0;

    let visible = false;
    let frameId = null;
    let lastTime = 0;
    let accumulator = 0;
    let gameTime = 0;

    let joystickX = 0;
    let joystickId = null;

    const keys = {
        left: false,
        right: false
    };

    const player = {
        x: 40,
        y: 0,
        w: SETTINGS.playerWidth,
        h: SETTINGS.playerHeight,
        vx: 0,
        vy: 0,
        grounded: false,
        onCursor: false,
        facing: 1
    };

    const cursor = {
        x: 0,
        y: 0,
        targetX: 0,
        targetY: 0,
        active: false
    };

    function clamp(value, min, max) {
        return Math.max(min, Math.min(value, max));
    }

    // اندازه محیط بازی
    function resizeGame() {

        width = stage.clientWidth;
        height = stage.clientHeight;

        if (width < 1 || height < 1) return;

        const dpr = Math.min(
            window.devicePixelRatio || 1,
            2
        );

        canvas.width = Math.round(width * dpr);
        canvas.height = Math.round(height * dpr);

        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

        floorY = height - SETTINGS.floorHeight;

        player.x = clamp(
            player.x, 0, width - player.w
        );

        player.y = clamp(
            player.y, 0, floorY - player.h
        );

        cursor.active = false;
        player.onCursor = false;

        draw();
    }

    // پاک کردن ورودی‌ها
    function clearInput() {

        keys.left = false;
        keys.right = false;

        joystickX = 0;
        joystickId = null;

        stick.style.transform =
            "translate(-50%, -50%)";
    }

    // بازنشانی آدمک
    function resetPlayer() {

        player.x = Math.min(40, width - player.w);
        player.y = floorY - player.h;

        player.vx = 0;
        player.vy = 0;

        player.grounded = true;
        player.onCursor = false;
        player.facing = 1;

        cursor.active = false;

        clearInput();
        draw();
    }

    // پرش
    function jump() {

        if (!player.grounded) return;

        player.vy = -SETTINGS.jump;
        player.grounded = false;
        player.onCursor = false;
    }

    // سکوی نامرئی دقیقاً روی نوک اشاره‌گر
    function cursorSurface() {

        return {
            x: cursor.x - 5,
            y: cursor.y,
            w: SETTINGS.cursorWidth
        };
    }

    // موتور فیزیک
    function updatePhysics(dt) {

        gameTime += dt;

        // حرکت نرم اشاره‌گر
        if (cursor.active) {

            const oldX = cursor.x;
            const oldY = cursor.y;

            const smooth = 1 - Math.exp(-22 * dt);

            cursor.x +=
                (cursor.targetX - cursor.x) * smooth;

            cursor.y +=
                (cursor.targetY - cursor.y) * smooth;

            // حرکت آدمک همراه اشاره‌گر
            if (player.onCursor) {

                player.x += cursor.x - oldX;
                player.y += cursor.y - oldY;
            }
        }

        if (!cursor.active) {
            player.onCursor = false;
        }

        let input =
            Number(keys.right) -
            Number(keys.left);

        if (Math.abs(joystickX) > 0.08) {
            input = joystickX;
        }

        // شتاب و اصطکاک
        if (input !== 0) {

            const target = input * SETTINGS.speed;

            player.vx += clamp(
                target - player.vx,
                -SETTINGS.acceleration * dt,
                SETTINGS.acceleration * dt
            );

            player.facing = input > 0 ? 1 : -1;

        } else {

            const slow = SETTINGS.friction * dt;

            if (Math.abs(player.vx) <= slow) {
                player.vx = 0;
            } else {
                player.vx -=
                    Math.sign(player.vx) * slow;
            }
        }

        const oldBottom = player.y + player.h;

        player.x += player.vx * dt;

        // جلوگیری از خروج از محیط
        player.x = clamp(
            player.x,
            0,
            width - player.w
        );

        // جاذبه
        player.vy += SETTINGS.gravity * dt;

        player.vy = Math.min(
            player.vy,
            SETTINGS.maxFall
        );

        player.y += player.vy * dt;

        player.grounded = false;
        player.onCursor = false;

        // برخورد با زمین
        
// =====================================
// COLLISION SYSTEM
// =====================================

// برخورد با زمین
if (player.y + player.h >= floorY) {

    player.y = floorY - player.h;
    player.vy = 0;
    player.grounded = true;
}

// برخورد با نوشته و دکمه ریست
const surfaces = getObjectSurfaces();

let landing = null;

for (const surface of surfaces) {

    const overlapX =
        player.x + player.w > surface.x &&
        player.x < surface.x + surface.w;

    const crossedTop =
        oldBottom <= surface.y + 2 &&
        player.y + player.h >= surface.y;

    if (
        player.vy >= 0 &&
        overlapX &&
        crossedTop
    ) {

        if (!landing || surface.y < landing.y) {
            landing = surface;
        }
    }
}

// فرود آدمک روی نوشته یا دکمه
if (landing) {

    player.y = landing.y - player.h;
    player.vy = 0;
    player.grounded = true;
}

// برخورد با نوک اشاره‌گر موس
if (cursor.active && player.vy >= 0) {

    const surface = cursorSurface();

    const overlap =
        player.x + player.w > surface.x &&
        player.x < surface.x + surface.w;

    const crossed =
        oldBottom <= surface.y + 3 &&
        player.y + player.h >= surface.y;

    if (overlap && crossed) {

        player.y = surface.y - player.h;
        player.vy = 0;

        player.grounded = true;
        player.onCursor = true;
    }
}


        // جلوگیری از خروج از بالای محیط
        if (player.y < 0) {

            player.y = 0;

            if (player.vy < 0) {
                player.vy = 0;
            }
        }
    }

    // رسم زمین
    function drawFloor() {

        ctx.save();

        ctx.strokeStyle = "#b36aff";
        ctx.shadowColor = "#b36aff";
        ctx.shadowBlur = 12;
        ctx.lineWidth = 2;

        ctx.beginPath();
        ctx.moveTo(0, floorY);
        ctx.lineTo(width, floorY);
        ctx.stroke();

        ctx.shadowBlur = 0;

        ctx.fillStyle = "#b36aff18";

        ctx.fillRect(
            0,
            floorY,
            width,
            SETTINGS.floorHeight
        );

        ctx.restore();
    }

    // رسم اشاره‌گر کوچک موس
    function drawCursor() {

        if (!cursor.active) return;

        const x = cursor.x;
        const y = cursor.y;

        ctx.save();

        ctx.shadowColor = "#47e5ff";
        ctx.shadowBlur = 12;

        ctx.fillStyle = "#e1fbff";
        ctx.strokeStyle = "#47e5ff";
        ctx.lineWidth = 1.5;
        ctx.lineJoin = "round";

        ctx.beginPath();

        ctx.moveTo(x, y);
        ctx.lineTo(x + 4, y + 26);
        ctx.lineTo(x + 10, y + 19);
        ctx.lineTo(x + 16, y + 30);
        ctx.lineTo(x + 21, y + 27);
        ctx.lineTo(x + 15, y + 17);
        ctx.lineTo(x + 24, y + 16);

        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        ctx.restore();
    }

    // رسم آدمک
    function drawPlayer() {

        const p = player;

        const cx = p.x + p.w / 2;
        const bottom = p.y + p.h;

        const moving = Math.abs(p.vx) > 15;

        const walk = moving
            ? Math.sin(gameTime * 15) * 6
            : 0;

        ctx.save();

        ctx.strokeStyle = "#e4caff";
        ctx.fillStyle = "#d7a5ff";

        ctx.shadowColor = "#b36aff";
        ctx.shadowBlur = 14;

        ctx.lineWidth = 4;
        ctx.lineCap = "round";
        ctx.lineJoin = "round";

        // سر
        ctx.beginPath();
        ctx.arc(
            cx, p.y + 8, 7,
            0, Math.PI * 2
        );
        ctx.fill();

        // چشم
        ctx.shadowBlur = 0;
        ctx.fillStyle = "#ffffff";

        ctx.beginPath();
        ctx.arc(
            cx + p.facing * 3,
            p.y + 7,
            1.8,
            0,
            Math.PI * 2
        );
        ctx.fill();

        ctx.shadowBlur = 12;

        // بدن
        ctx.beginPath();
        ctx.moveTo(cx, p.y + 17);
        ctx.lineTo(cx, p.y + 32);
        ctx.stroke();

        // دست‌ها
        ctx.beginPath();
        ctx.moveTo(cx - 10, p.y + 25 - walk * 0.4);
        ctx.lineTo(cx, p.y + 20);
        ctx.lineTo(cx + 10, p.y + 25 + walk * 0.4);
        ctx.stroke();

        // پاها
        ctx.beginPath();
        ctx.moveTo(cx - 8 + walk, bottom - 2);
        ctx.lineTo(cx, p.y + 32);
        ctx.lineTo(cx + 8 - walk, bottom - 2);
        ctx.stroke();

        ctx.restore();
    }

    function draw() {

        ctx.clearRect(0, 0, width, height);

        drawFloor();
        drawCursor();
        drawPlayer();
    }

    // حلقه اجرای فیزیک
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

    // کنترل کیبورد
    stage.addEventListener("keydown", event => {

        const code = event.code;

        if (![
            "KeyA", "KeyD", "KeyW", "Space"
        ].includes(code)) return;

        event.preventDefault();

        if (code === "KeyA") keys.left = true;
        if (code === "KeyD") keys.right = true;

        if (
            (code === "KeyW" || code === "Space") &&
            !event.repeat
        ) {
            jump();
        }
    });

    window.addEventListener("keyup", event => {

        if (event.code === "KeyA") keys.left = false;
        if (event.code === "KeyD") keys.right = false;
    });

    // فعال کردن کیبورد
    stage.addEventListener("pointerdown", event => {

        if (event.pointerType === "mouse") {
            stage.focus({ preventScroll: true });
        }
    });

    // حرکت اشاره‌گر موس
    stage.addEventListener("pointermove", event => {

        if (event.pointerType !== "mouse") return;

        const rect = stage.getBoundingClientRect();

        const x = clamp(
            event.clientX - rect.left,
            0,
            width - SETTINGS.cursorWidth
        );

        const y = clamp(
            event.clientY - rect.top,
            0,
            floorY - SETTINGS.cursorHeight
        );

        // جلوگیری از انتقال ناگهانی آدمک
        if (!cursor.active) {
            cursor.x = x;
            cursor.y = y;
        }

        cursor.targetX = x;
        cursor.targetY = y;
        cursor.active = true;
    });

    stage.addEventListener("pointerleave", () => {

        cursor.active = false;
        player.onCursor = false;
    
    });

    // کنترل جوی‌استیک
    function moveJoystick(event) {

        const rect = joystick.getBoundingClientRect();

        let dx =
            event.clientX - (rect.left + rect.width / 2);

        let dy =
            event.clientY - (rect.top + rect.height / 2);

        const max = 27;
        const distance = Math.hypot(dx, dy);

        if (distance > max) {

            dx = dx / distance * max;
            dy = dy / distance * max;
        }

        joystickX = dx / max;

        stick.style.transform =
            `translate(calc(-50% + ${dx}px),
                       calc(-50% + ${dy}px))`;
    }

    joystick.addEventListener("pointerdown", event => {

        event.preventDefault();

        joystickId = event.pointerId;
        joystick.setPointerCapture(event.pointerId);

        moveJoystick(event);
    });

    joystick.addEventListener("pointermove", event => {

        if (event.pointerId !== joystickId) return;

        moveJoystick(event);
    });

    function releaseJoystick(event) {

        if (event.pointerId !== joystickId) return;

        joystickId = null;
        joystickX = 0;

        stick.style.transform =
            "translate(-50%, -50%)";
    }

    joystick.addEventListener("pointerup", releaseJoystick);
    joystick.addEventListener("pointercancel", releaseJoystick);
    joystick.addEventListener("lostpointercapture", releaseJoystick);

    jumpBtn.addEventListener("pointerdown", event => {

        event.preventDefault();
        jump();
    });

    resetBtn.addEventListener("click", resetPlayer);

    stage.addEventListener("blur", clearInput);
    window.addEventListener("blur", clearInput);

    // تنظیم اندازه محیط
    const resizeObserver = new ResizeObserver(resizeGame);

    resizeObserver.observe(stage);

    // توقف فیزیک هنگام خارج شدن از بخش
    const visibilityObserver = new IntersectionObserver(
        entries => {

            visible = entries[0].isIntersecting;

            lastTime = 0;
            accumulator = 0;

            if (!visible) {

                clearInput();

                cursor.active = false;
                player.onCursor = false;

                if (frameId !== null) {
                    cancelAnimationFrame(frameId);
                    frameId = null;
                }

            } else if (frameId === null) {

                frameId = requestAnimationFrame(animate);
            }
        }
    );

    visibilityObserver.observe(stage);

    resizeGame();
    resetPlayer();

});
