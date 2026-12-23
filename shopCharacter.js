// The character in the Shop section who wears the T-shirts. Its shape is traced from the sketch:
// every piece below is a list of points measured on the drawing, so from the front it has the
// same outline. Rendered small and scaled up for the same pixel look as the film sphere.
import * as THREE from 'three';

const PIXEL_SIZE = 3;
const INK = 0x1b1230;
const OUTLINE = 15;         // thickness of the ink line, in sketch units
const FRICTION = 3;         // how quickly a spin slows down
const SWAY = 0.3;           // how far it swings to each side before anyone touches it, in radians

// Sketch units: x runs right and y runs down, as on the paper. Each piece is a stack of edges
// from top to bottom: [left x, left y, right x, right y, thickness front to back, shift forward].
const PIECES = {
    logoBlock: [[262, 80, 412, 70, 130], [168, 338, 500, 302, 260]],
    shirt: [[302, 384, 446, 377, 130], [85, 796, 458, 768, 320]],
    legs: [
        [205, 840, 440, 804, 170], [207, 882, 475, 850, 190], [226, 1130, 495, 1130, 205],
        [227, 1132, 540, 1132, 205], [236, 1300, 610, 1296, 220], [240, 1345, 612, 1340, 220],
    ],
    leftAnkle: [[196, 1334, 400, 1326, 230], [214, 1428, 398, 1428, 220]],
    leftBoot: [[136, 1430, 402, 1430, 290], [130, 1592, 404, 1584, 330]],
    rightCuff: [[470, 1322, 676, 1308, 270], [553, 1446, 661, 1446, 160]],
    rightBoot: [[551, 1448, 690, 1450, 170], [508, 1486, 712, 1484, 210], [484, 1534, 742, 1532, 263], [475, 1592, 780, 1598, 330]],
    base: [[104, 1598, 792, 1602, 560], [42, 1722, 906, 1736, 760]],
    arm: [[202, 886, 224, 886, 40, 118], [216, 1118, 270, 1116, 70, 128]],
    hand: [[212, 1118, 278, 1116, 90, 128], [214, 1150, 276, 1152, 96, 128], [232, 1186, 266, 1184, 70, 128]],
};
const LOGO = { x: 332, y: 212, r: 70 };    // the circle on the top piece
const SCALE = 1 / 400;
const CENTRE = 474;                        // the middle of the base, which it turns around
const FLOOR = 1736;
const toX = (x) => (x - CENTRE) * SCALE;
const toY = (y) => (FLOOR - y) * SCALE;

// turns a stack of edges into a solid; `grow` makes a slightly bigger copy for the outline
function solid(edges, grow = 0, flip = 1) {
    const rings = edges.map(([lx, ly, rx, ry, depth, shift = 0], i) => {
        const lift = i === 0 ? -grow : i === edges.length - 1 ? grow : 0;
        const l = [toX(lx - grow), toY(ly + lift)];
        const r = [toX(rx + grow), toY(ry + lift)];
        const front = (shift * flip + depth / 2 + grow) * SCALE;
        const back = (shift * flip - depth / 2 - grow) * SCALE;
        return [[...l, front], [...r, front], [...r, back], [...l, back]];
    });
    const points = [];
    const quad = (a, b, c, d) => points.push(a, b, c, a, c, d);
    for (let i = 0; i < rings.length - 1; i++) {
        const upper = rings[i];
        const lower = rings[i + 1];
        for (let j = 0; j < 4; j++) quad(lower[j], lower[(j + 1) % 4], upper[(j + 1) % 4], upper[j]);
    }
    const last = rings[rings.length - 1];
    quad(...rings[0]);
    quad(last[3], last[2], last[1], last[0]);

    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(points.flat(), 3));
    geometry.setAttribute('uv', new THREE.Float32BufferAttribute(points.flatMap(([x, y, z]) => [(x + z) * 2, y * 2]), 2));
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

export function createCharacter(stage, logo = '') {
    const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: false });
    renderer.setPixelRatio(1 / PIXEL_SIZE);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.domElement.setAttribute('aria-hidden', 'true');
    stage.prepend(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(28, 1, 0.1, 50);
    // flat colour, pushed back a touch so the ink lines on the edges always show
    const paint = (color, extra) => new THREE.MeshBasicMaterial({ color, polygonOffset: true, polygonOffsetFactor: 2, polygonOffsetUnits: 2, ...extra });
    const line = new THREE.LineBasicMaterial({ color: INK });
    const ink = new THREE.MeshBasicMaterial({ color: INK, side: THREE.BackSide });

    const figure = new THREE.Group();
    scene.add(figure);

    /* ---------- the pieces ---------- */
    function add(name, material, flip = 1, outline = OUTLINE) {
        const mesh = new THREE.Mesh(solid(PIECES[name], 0, flip), material);
        mesh.add(new THREE.LineSegments(new THREE.EdgesGeometry(mesh.geometry, 25), line));
        mesh.add(new THREE.Mesh(solid(PIECES[name], outline, flip), ink));
        figure.add(mesh);
        return mesh;
    }

    const stripes = pixelTexture(16, (ctx, n) => {
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, n, n);
        ctx.fillStyle = '#1b1230';
        for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if ((x + y) % 8 < 3) ctx.fillRect(x, y, 1, 1);
    });
    stripes.wrapS = stripes.wrapT = THREE.RepeatWrapping;
    const striped = paint(0xffffff, { map: stripes });
    const cloth = paint(0xffffff);
    const paper = paint(0xffffff);   // black and white, like the drawing; only the shirts have colour

    add('logoBlock', paper);
    add('shirt', cloth);
    add('legs', paper);
    add('leftAnkle', paper);
    add('leftBoot', paper);
    add('rightCuff', paper);
    add('rightBoot', paper);
    add('base', paper);
    for (const side of [1, -1]) {   // the arm you see in the sketch, and its twin on the far side
        add('arm', striped, side, 5);
        add('hand', striped, side, 5);
    }

    // a flat picture lying on the sloping front (or back) of a piece
    function decal([top, bottom], x, y, size, side) {
        const height = (bottom[1] + bottom[3] - top[1] - top[3]) / 2;
        const t = (y - (top[1] + top[3]) / 2) / height;
        const depth = (top[4] + (bottom[4] - top[4]) * t) / 2;
        const mesh = new THREE.Mesh(
            new THREE.PlaneGeometry(size * SCALE, size * SCALE),
            new THREE.MeshBasicMaterial({ transparent: true, alphaTest: 0.5 }),
        );
        mesh.position.set(toX(x), toY(y), side * (depth + 5) * SCALE);
        mesh.rotation.order = 'YXZ';
        mesh.rotation.y = side === 1 ? 0 : Math.PI;
        mesh.rotation.x = -Math.atan((bottom[4] - top[4]) / 2 / height);
        figure.add(mesh);
        return mesh;
    }
    function print(meshes, size, draw) {
        const texture = pixelTexture(size, draw);
        meshes[0].material.map?.dispose();
        for (const { material } of meshes) {
            material.map = texture;
            material.needsUpdate = true;
        }
    }
    const loadPicture = (src, done) => {
        const img = new Image();
        img.onload = () => done(img);
        img.src = src;
    };
    // a circle: filled with `fill` when given, with a rim of `rim`
    const circle = (fill, rim, width) => (ctx, n) => {
        const r = n / 2;
        for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
            const d = Math.hypot(x + 0.5 - r, y + 0.5 - r);
            const colour = d > r - width ? rim : fill;
            if (d >= r || !colour) continue;
            ctx.fillStyle = colour;
            ctx.fillRect(x, y, 1, 1);
        }
    };

    // the logo circle on the top piece, front and back
    const badge = [1, -1].map((side) => decal(PIECES.logoBlock, LOGO.x, LOGO.y, LOGO.r * 2, side));
    print(badge, 32, circle('#ffffff', '#1b1230', 3));
    if (logo) loadPicture(logo, (img) => print(badge, 64, (ctx, n) => ctx.drawImage(img, 0, 0, n, n)));

    // the design on the shirt, front and back
    const design = [1, -1].map((side) => decal(PIECES.shirt, 325, 620, 150, side));

    let wearing = 0;
    function wear(item) {
        const turn = ++wearing;
        cloth.color.set(item.color);
        print(design, 32, circle('', item.ink, 6));
        if (item.logo) loadPicture(item.logo, (img) => { if (turn === wearing) print(design, 64, (ctx, n) => ctx.drawImage(img, 0, 0, n, n)); });
    }

    /* ---------- turning ---------- */
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let angle = calm ? 0.2 : 0;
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
        camera.position.set(0, 2.1 + distance * 0.05, distance);
        camera.lookAt(0, 2.1, 0);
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
