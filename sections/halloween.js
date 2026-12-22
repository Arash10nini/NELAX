
// NELAX - SECTION 07 - HALLOWEEN HOTEL

Nelax.registerSection("halloween", (content, section) => {

    content.innerHTML = `
        <div class="halloween-stage">
            <canvas class="halloween-canvas"
                aria-label="Halloween character playground">
            </canvas>

            <div class="halloween-heading">
                HALLOWEEN HOTEL
            </div>

            <button class="halloween-reset">RESET</button>
        </div>
    `;

    const stage = content.querySelector(".halloween-stage");
    const canvas = content.querySelector("canvas");
    const ctx = canvas.getContext("2d");

    let W = 0, H = 0, floor = 0;
    let actors = [], sparks = [];
    let held = null, pointerId = null;
    let mx = 0, my = 0, offsetX = 0, offsetY = 0;
    let clock = 0, last = 0, frame = null;
    let visible = false, nextType = 0;

    const types = [
        "vampire", "slime", "werewolf",
        "invisible", "mummy"
    ];

    const colors = [
        "#c35aff", "#6fe69c", "#e4a268",
        "#8edaff", "#ffe0a0"
    ];

    const clamp = (v, a, b) =>
        Math.max(a, Math.min(b, v));

    function spawn(type, initial = false) {
        const left = Math.random() < 0.5;

        actors.push({
            type,
            color: colors[types.indexOf(type)],
            x: initial
                ? W * (0.12 + types.indexOf(type) * 0.18)
                : (left ? -35 : W + 35),
            y: floor - 27,
            vx: 0,
            vy: 0,
            entering: !initial,
            target: W * (0.12 + Math.random() * 0.76),
            angle: 0,
            phase: Math.random() * 6
        });
    }

    function reset() {
        actors = [];
        sparks = [];
        held = null;
        pointerId = null;
        nextType = 0;
        types.forEach(type => spawn(type, true));
    }

    function resize() {
        const oldW = W, oldFloor = floor;

        W = stage.clientWidth;
        H = stage.clientHeight;
        if (!W || !H) return;

        const dpr = Math.min(devicePixelRatio || 1, 2);
        canvas.width = Math.round(W * dpr);
        canvas.height = Math.round(H * dpr);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

        floor = H * 0.86;

        if (oldW && actors.length) {
            actors.forEach(a => {
                a.x *= W / oldW;
                a.target *= W / oldW;
                a.y += floor - oldFloor;
            });
        } else {
            reset();
        }
    }

    function circle(x, y, r, color) {
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fill();
    }

    function polygon(points, color) {
        ctx.fillStyle = color;
        ctx.beginPath();
        points.forEach(([x, y], i) => {
            if (i === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
        });
        ctx.closePath();
        ctx.fill();
    }

    function line(x1, y1, x2, y2, color, width = 3) {
        ctx.strokeStyle = color;
        ctx.lineWidth = width;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.stroke();
    }

    function burst(a) {
        for (let i = 0; i < 24; i++) {
            const angle = Math.random() * Math.PI * 2;
            const speed = 60 + Math.random() * 180;

            sparks.push({
                x: a.x, y: a.y,
                vx: Math.cos(angle) * speed,
                vy: Math.sin(angle) * speed,
                life: 0.5 + Math.random() * 0.5,
                color: a.color
            });
        }

        actors.splice(actors.indexOf(a), 1);
        if (held === a) {
            held = null;
            pointerId = null;
        }

        spawn(types[nextType++ % types.length]);
    }

    function update(dt) {
        clock += dt;

        for (const a of [...actors]) {
            if (a === held) {
                const tx = clamp(mx - offsetX, 24, W - 24);
                const ty = clamp(my - offsetY, 28, floor - 27);

                a.vx = clamp((tx - a.x) / dt, -1000, 1000);
                a.vy = clamp((ty - a.y) / dt, -1000, 1000);
                a.x = tx;
                a.y = ty;
                a.entering = false;
                continue;
            }

            if (a.entering) {
                const d = a.target - a.x;
                if (Math.abs(d) < 100 * dt) {
                    a.x = a.target;
                    a.entering = false;
                } else {
                    a.x += Math.sign(d) * 100 * dt;
                }
                continue;
            }

            a.vy += 1050 * dt;
            a.x += a.vx * dt;
            a.y += a.vy * dt;
            a.vx *= Math.pow(0.3, dt);
            a.angle *= Math.pow(0.02, dt);

            if (a.x < 24 || a.x > W - 24) {
                if (Math.abs(a.vx) > 520) {
                    burst(a);
                    continue;
                }

                a.x = clamp(a.x, 24, W - 24);
                a.vx *= -0.3;
            }

            if (a.y > floor - 27) {
                if (a.vy > 720) {
                    burst(a);
                    continue;
                }

                a.y = floor - 27;
                a.vy = 0;
                a.vx *= 0.9;
            }

            if (a.y < 27) {
                a.y = 27;
                a.vy = Math.abs(a.vy) * 0.2;
            }
        }

        sparks.forEach(p => {
            p.life -= dt;
            p.vy += 250 * dt;
            p.x += p.vx * dt;
            p.y += p.vy * dt;
        });

        sparks = sparks.filter(p => p.life > 0);
    }

    function drawBackground() {
        const sky = ctx.createLinearGradient(0, 0, 0, H);
        sky.addColorStop(0, "#100b20");
        sky.addColorStop(0.65, "#342044");
        sky.addColorStop(1, "#160d23");

        ctx.fillStyle = sky;
        ctx.fillRect(0, 0, W, H);

        // ماه نارنجی
        const moonX = W * 0.78;
        const moonY = H * 0.23;
        const moonR = Math.min(W, H) * 0.12;

        ctx.save();
        ctx.shadowColor = "#ff873b";
        ctx.shadowBlur = 35;
        circle(moonX, moonY, moonR, "#ffad59");
        ctx.restore();

        // ستاره‌ها
        for (let i = 0; i < 45; i++) {
            const x = (i * 137.3 % 997) / 997 * W;
            const y = (i * 71.9 % 991) / 991 * floor * 0.7;
            circle(x, y, 1 + (i % 3) * 0.4, "#c5a3e5");
        }

        // قلعه در پس‌زمینه
        const bx = W * 0.08;
        const bw = W * 0.24;
        const bh = H * 0.24;

        ctx.fillStyle = "#21162f";
        ctx.fillRect(bx, floor - bh, bw, bh);

        polygon([
            [bx - 10, floor - bh],
            [bx + bw * 0.5, floor - bh - H * 0.13],
            [bx + bw + 10, floor - bh]
        ], "#1b1028");

        ctx.fillStyle = "#ffad48";
        ctx.fillRect(bx + bw * 0.2, floor - bh * 0.7,
            bw * 0.14, bh * 0.25);
        ctx.fillRect(bx + bw * 0.65, floor - bh * 0.7,
            bw * 0.14, bh * 0.25);

        // زمین
        ctx.fillStyle = "#21152c";
        ctx.fillRect(0, floor, W, H - floor);
        line(0, floor, W, floor, "#c16b36", 2);

        // کدوهای تزئینی
        for (let i = 0; i < 5; i++) {
            const x = W * (i + 0.5) / 5;
            const y = floor + 19;

            circle(x, y, 13, "#ef792c");
            line(x, y - 12, x + 2, y - 17, "#659044", 4);
            circle(x - 5, y - 2, 2, "#382037");
            circle(x + 5, y - 2, 2, "#382037");
            line(x - 4, y + 5, x + 4, y + 5, "#382037", 2);
        }
    }

    function drawActor(a) {
        ctx.save();
        ctx.translate(a.x, a.y);

        const bob = a.entering
            ? Math.sin(clock * 12 + a.phase) * 2 : 0;
        ctx.translate(0, bob);

        ctx.shadowColor = a.color;
        ctx.shadowBlur = 9;

        if (a.type === "slime") {
            ctx.fillStyle = "#6fe69c";
            ctx.beginPath();
            ctx.moveTo(-22, 20);
            ctx.quadraticCurveTo(-26, -23, 0, -24);
            ctx.quadraticCurveTo(26, -23, 22, 20);
            ctx.quadraticCurveTo(0, 29, -22, 20);
            ctx.fill();

            circle(-7, -3, 3, "#18352b");
            circle(7, -3, 3, "#18352b");
            line(-5, 8, 5, 8, "#18352b", 2);

        } else {
            // پاها
            line(-7, 12, -9, 25, a.color, 5);
            line(7, 12, 9, 25, a.color, 5);

            // بدن و دست‌ها
            if (a.type === "vampire") {
                polygon([
                    [-8, -7], [-23, 20], [0, 13],
                    [23, 20], [8, -7]
                ], "#a93e5c");
            }

            line(-8, 0, -16, 12, a.color, 5);
            line(8, 0, 16, 12, a.color, 5);
            line(0, -5, 0, 14, a.color, 13);

            // سر
            circle(0, -15, 12, a.color);

            if (a.type === "werewolf") {
                polygon([[-11,-22],[-13,-34],[-2,-25]], a.color);
                polygon([[11,-22],[13,-34],[2,-25]], a.color);
            }

            if (a.type === "vampire") {
                polygon([
                    [-11,-23], [0,-16], [11,-23], [0,-28]
                ], "#38213f");
            }

            if (a.type === "mummy") {
                for (let i = 0; i < 4; i++) {
                    line(-9, -22 + i * 5, 9, -20 + i * 5,
                        "#a98d65", 1.5);
                }
                for (let i = 0; i < 3; i++) {
                    line(-6, i * 5, 6, i * 5 + 2,
                        "#a98d65", 1.5);
                }
            }

            if (a.type === "invisible") {
                // کلاه و عینک بدون صورت
                circle(0, -15, 12, "#241c38");
                ctx.fillStyle = "#8edaff";
                ctx.fillRect(-14, -29, 28, 4);
                ctx.fillRect(-8, -39, 16, 12);
                circle(-6, -15, 5, "#8edaff");
                circle(6, -15, 5, "#8edaff");
                circle(-6, -15, 3, "#251b39");
                circle(6, -15, 3, "#251b39");
            } else {
                circle(-4, -15, 2, "#21162f");
                circle(4, -15, 2, "#21162f");
                line(-3, -8, 3, -8, "#39233b", 1.5);
            }
        }

        ctx.restore();
    }

    function draw() {
        ctx.clearRect(0, 0, W, H);
        drawBackground();
        actors.forEach(drawActor);

        for (const p of sparks) {
            ctx.globalAlpha = Math.min(1, p.life * 2);
            circle(p.x, p.y, 3, p.color);
        }

        ctx.globalAlpha = 1;
    }

    function position(e) {
        const r = canvas.getBoundingClientRect();
        return {
            x: e.clientX - r.left,
            y: e.clientY - r.top
        };
    }

    canvas.addEventListener("pointerdown", e => {
        if (held) return;
        const p = position(e);

        for (let i = actors.length - 1; i >= 0; i--) {
            const a = actors[i];

            if (Math.abs(p.x - a.x) < 26 &&
                Math.abs(p.y - a.y) < 31) {

                held = a;
                pointerId = e.pointerId;
                mx = p.x;
                my = p.y;
                offsetX = p.x - a.x;
                offsetY = p.y - a.y;
                a.vx = a.vy = 0;
                canvas.setPointerCapture(e.pointerId);
                e.preventDefault();
                break;
            }
        }
    });

    canvas.addEventListener("pointermove", e => {
        if (!held || e.pointerId !== pointerId) return;
        const p = position(e);
        mx = p.x;
        my = p.y;
    });

    function release(e) {
        if (e.pointerId !== pointerId) return;
        held = null;
        pointerId = null;
    }

    canvas.addEventListener("pointerup", release);
    canvas.addEventListener("pointercancel", release);
    canvas.addEventListener("lostpointercapture", release);

    content.querySelector(".halloween-reset")
        .addEventListener("click", reset);

    function animate(t) {
        frame = null;
        if (!visible) return;

        const dt = last ? Math.min((t - last) / 1000, 0.04) : 0;
        last = t;

        if (dt > 0) update(dt);
        draw();
        frame = requestAnimationFrame(animate);
    }

    const observer = new ResizeObserver(resize);
    observer.observe(stage);

    const visibility = new IntersectionObserver(entries => {
        visible = entries[0].isIntersecting;
        last = 0;

        if (visible && frame === null) {
            frame = requestAnimationFrame(animate);
        } else if (!visible) {
            if (frame !== null) cancelAnimationFrame(frame);
            frame = null;
            held = null;
            pointerId = null;
        }
    });

    resize();
    visibility.observe(stage);
});
