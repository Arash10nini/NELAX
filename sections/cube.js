
// ========================================
// NELAX - SECTION 01
// Floating interactive neon cube
// ========================================

Nelax.registerSection("cube", (content, section) => {

    // ساخت ظاهر مکعب
    content.innerHTML = `
        <div class="cube-aura"></div>

        <div class="cube-shadow"></div>

        <div class="cube-scene">
            <div class="cube-float">
                <div class="cube-object">

                    <div class="cube-face cube-front">
    <span class="cube-logo">NELAX</span>
</div>
                    <div class="cube-face cube-back"></div>
                    <div class="cube-face cube-right"></div>
                    <div class="cube-face cube-left"></div>
                    <div class="cube-face cube-top"></div>
                    <div class="cube-face cube-bottom"></div>

                </div>
            </div>
        </div>
    `;

    const cube = content.querySelector(".cube-object");

    // زاویه اولیه
    let rotateX = -20;
    let rotateY = 30;

    // زاویه هدف
    let targetX = -20;
    let targetY = 30;

    const reduceMotion = window.matchMedia(
        "(prefers-reduced-motion: reduce)"
    ).matches;

    // حرکت موس یا لمس
    function moveCube(event) {

        const rect = section.getBoundingClientRect();

        const x =
            (event.clientX - rect.left) / rect.width;

        const y =
            (event.clientY - rect.top) / rect.height;

        targetY = 30 + (x - 0.5) * 140;

        targetX = -20 - (y - 0.5) * 110;
    }

    // بازگشت به زاویه اولیه
    function resetCube() {

        targetX = -20;
        targetY = 30;
    }

    section.addEventListener(
        "pointermove",
        moveCube
    );

    section.addEventListener(
        "pointerleave",
        resetCube
    );

    section.addEventListener(
        "pointercancel",
        resetCube
    );

    // چرخش نرم و تدریجی
    function animate() {

        if (reduceMotion) {

            rotateX = targetX;
            rotateY = targetY;

        } else {

            rotateX += (targetX - rotateX) * 0.08;

            rotateY += (targetY - rotateY) * 0.08;
        }

        cube.style.transform = `
            rotateX(${rotateX}deg)
            rotateY(${rotateY}deg)
        `;

        requestAnimationFrame(animate);
    }

    animate();
});
