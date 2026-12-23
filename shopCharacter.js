// The character in the Shop section who wears the T-shirts. Built from the simple shapes in the
// sketch (a wide shirt with a round logo, flared shorts, striped arms, big boots) on a stand
// that turns. Rendered small and scaled up for the same pixel look as the film sphere.
import * as THREE from 'three';

const PIXEL_SIZE = 3;
const INK = 0x1b1230;
const SKIN = 0x7a463a;
const FRICTION = 3;         // how quickly a spin slows down
const SWAY = 0.55;          // how far it swings to each side before anyone touches it, in radians

// a box whose top and bottom can be different sizes, standing on y = 0
function block(topW, topD, bottomW, bottomD, height) {
    const geometry = new THREE.BoxGeometry(1, height, 1);
    const p = geometry.attributes.position;
    for (let i = 0; i < p.count; i++) {
        const top = p.getY(i) > 0;
        p.setX(i, p.getX(i) * (top ? topW : bottomW));
        p.setZ(i, p.getZ(i) * (top ? topD : bottomD));
    }
    geometry.translate(0, height / 2, 0);
    geometry.computeVertexNormals();
    return geometry;
}

function pixelTexture(size, draw) {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = size;
    draw(canvas.getContext('2d'), size);
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.magFilter = THREE.NearestFilter;
    texture.minFilter = THREE.NearestFilter;
    texture.generateMipmaps = false;
    return texture;
}

export function createCharacter(stage) {
    const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: false });
    renderer.setPixelRatio(1 / PIXEL_SIZE);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.domElement.setAttribute('aria-hidden', 'true');
    stage.prepend(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(28, 1, 0.1, 50);
    scene.add(new THREE.AmbientLight(0xffffff, 1.3));
    const sun = new THREE.DirectionalLight(0xffffff, 2.2);
    sun.position.set(-3, 4, 5);
    scene.add(sun);

    const steps = new THREE.DataTexture(new Uint8Array([120, 190, 255]), 3, 1, THREE.RedFormat);
    steps.needsUpdate = true;
    const paint = (color, extra) => new THREE.MeshToonMaterial({ color, gradientMap: steps, ...extra });
    const ink = new THREE.MeshBasicMaterial({ color: INK, side: THREE.BackSide });

    const figure = new THREE.Group();
    scene.add(figure);

    // adds a shape with an ink outline around it
    function add(parent, geometry, material, x = 0, y = 0, z = 0) {
        const mesh = new THREE.Mesh(geometry, material);
        mesh.position.set(x, y, z);
        geometry.computeBoundingBox();
        const size = geometry.boundingBox.getSize(new THREE.Vector3());
        const middle = geometry.boundingBox.getCenter(new THREE.Vector3());
        const outline = new THREE.Mesh(geometry, ink);
        for (const axis of ['x', 'y', 'z']) {
            const s = (size[axis] + 0.07) / size[axis];
            outline.scale[axis] = s;
            outline.position[axis] = middle[axis] * (1 - s);
        }
        mesh.add(outline);
        parent.add(mesh);
        return mesh;
    }

    /* ---------- the body ---------- */
    const skin = paint(SKIN);
    const shorts = paint(0x4a6fa5);
    const boots = paint(0xe0a13c);
    const cuffs = paint(0xf3c766);

    add(figure, block(1.9, 1.7, 2.5, 2.3, 0.3), paint(0x8a5a3b));   // the stand
    for (const side of [-1, 1]) {
        const x = side * 0.36;
        const shoe = new THREE.SphereGeometry(0.34, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2);
        shoe.scale(0.95, 1.05, 1.55);
        add(figure, shoe, boots, x, 0.32, 0.14);
        add(figure, block(0.62, 0.66, 0.4, 0.42, 0.36), cuffs, x, 0.62);
        add(figure, block(0.38, 0.4, 0.32, 0.34, 0.9), skin, x, 0.9);
    }
    add(figure, block(0.8, 0.52, 1.42, 0.86, 0.85), shorts, 0, 1.45);
    add(figure, block(0.3, 0.3, 0.3, 0.3, 0.3), skin, 0, 3.15);

    const head = add(figure, block(0.6, 0.52, 0.82, 0.62, 0.72), skin, 0, 3.34);
    const eye = new THREE.MeshBasicMaterial({ color: INK });
    for (const side of [-1, 1]) {
        const e = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.17, 0.05), eye);
        e.position.set(side * 0.16, 0.38, 0.29);
        head.add(e);
    }

    /* ---------- the shirt ---------- */
    const cloth = paint(0xffffff);
    const trim = paint(0xffffff);
    const SHIRT = { top: [0.82, 0.5], bottom: [1.3, 0.82], height: 1.05 };
    const shirt = add(figure, block(...SHIRT.top, ...SHIRT.bottom, SHIRT.height), cloth, 0, 2.17);

    const stripes = pixelTexture(16, (ctx, n) => {
        ctx.fillStyle = '#7a463a';
        ctx.fillRect(0, 0, n, n);
        ctx.fillStyle = '#1b1230';
        for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if ((x + y) % 8 < 2) ctx.fillRect(x, y, 1, 1);
    });
    const striped = paint(0xffffff, { map: stripes });
    for (const side of [-1, 1]) {
        const arm = new THREE.Group();
        arm.position.set(side * 0.44, 3.12, 0);
        arm.rotation.z = side * 0.36;
        figure.add(arm);
        add(arm, block(0.3, 0.34, 0.46, 0.46, 0.46), trim, 0, -0.44);
        add(arm, block(0.2, 0.22, 0.16, 0.18, 0.85), striped, 0, -1.25);
        add(arm, new THREE.IcosahedronGeometry(0.17, 0), skin, 0, -1.38);
    }

    // the logo lies flat on the sloping front of the shirt
    const logo = new THREE.Mesh(
        new THREE.PlaneGeometry(0.56, 0.56),
        new THREE.MeshBasicMaterial({ transparent: true, alphaTest: 0.5, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }),
    );
    logo.rotation.x = -Math.atan((SHIRT.bottom[1] - SHIRT.top[1]) / 2 / SHIRT.height);
    logo.position.set(0, SHIRT.height * 0.52, (SHIRT.top[1] * 0.52 + SHIRT.bottom[1] * 0.48) / 2 + 0.012);
    shirt.add(logo);

    let wearing = 0;
    function wear(item) {
        const turn = ++wearing;
        cloth.color.set(item.color);
        trim.color.set(item.trim);
        const put = (draw) => {
            logo.material.map?.dispose();
            logo.material.map = pixelTexture(32, draw);
            logo.material.needsUpdate = true;
        };
        put((ctx, n) => {
            const r = n / 2;
            ctx.fillStyle = item.ink;
            for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
                const d = Math.hypot(x + 0.5 - r, y + 0.5 - r);
                if (d < r && d > r - 5) ctx.fillRect(x, y, 1, 1);
            }
        });
        if (!item.logo) return;
        const img = new Image();
        img.onload = () => { if (turn === wearing) put((ctx, n) => ctx.drawImage(img, 0, 0, n, n)); };
        img.src = item.logo;
    }

    /* ---------- turning ---------- */
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let angle = calm ? 0.35 : 0;
    let swayTime = 0;
    let speed = 0;
    let idle = !calm;
    let goal = null;     // where the arrow buttons are turning to
    let drag = null;

    stage.addEventListener('pointerdown', (e) => {
        if (e.target.closest('button')) return;
        drag = { x: e.clientX, t: e.timeStamp };
        idle = false;
        goal = null;
        speed = 0;
        stage.setPointerCapture(e.pointerId);
        stage.classList.add('is-dragging');
    });
    stage.addEventListener('pointermove', (e) => {
        if (!drag) return;
        const move = (e.clientX - drag.x) * 0.011;
        const dt = Math.max(1, e.timeStamp - drag.t) / 1000;
        angle += move;
        speed = THREE.MathUtils.clamp(move / dt, -10, 10);
        drag = { x: e.clientX, t: e.timeStamp };
    });
    const drop = (e) => {
        if (!drag) return;
        if (calm || e.timeStamp - drag.t > 80) speed = 0;   // held still before letting go
        drag = null;
        stage.classList.remove('is-dragging');
    };
    stage.addEventListener('pointerup', drop);
    stage.addEventListener('pointercancel', drop);

    function turn(direction) {
        idle = false;
        speed = 0;
        goal = (goal ?? angle) + direction * (Math.PI / 4);
        if (calm) angle = goal;
    }
    stage.addEventListener('keydown', (e) => {
        if (e.key === 'ArrowLeft') turn(-1);
        else if (e.key === 'ArrowRight') turn(1);
        else return;
        e.preventDefault();
    });

    /* ---------- drawing ---------- */
    function resize() {
        const w = stage.clientWidth;
        const h = stage.clientHeight;
        if (!w || !h) return;
        renderer.setSize(w, h);
        camera.aspect = w / h;
        const t = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
        const distance = Math.max(2.35 / t, 1.75 / (t * camera.aspect)) + 0.8;
        camera.position.set(0, 2.05 + distance * 0.16, distance);
        camera.lookAt(0, 2.02, 0);
        camera.updateProjectionMatrix();
    }
    new ResizeObserver(resize).observe(stage);
    resize();

    let raf = 0;
    let last = 0;
    function frame(now) {
        raf = requestAnimationFrame(frame);
        const dt = Math.min((now - last) / 1000, 0.05);
        last = now;
        if (idle) angle = Math.sin((swayTime += dt) * 0.8) * SWAY;
        else if (goal !== null) angle += (goal - angle) * (1 - Math.exp(-10 * dt));
        else if (!drag) {
            angle += speed * dt;
            speed *= Math.exp(-FRICTION * dt);
        }
        figure.rotation.y = angle;
        renderer.render(scene, camera);
    }
    // only draw while it can be seen
    new IntersectionObserver(([entry]) => {
        cancelAnimationFrame(raf);
        if (!entry.isIntersecting) return;
        last = performance.now();
        raf = requestAnimationFrame(frame);
    }).observe(stage);

    return { wear, turn };
}
