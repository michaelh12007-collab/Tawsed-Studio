// 5 Dollar Films: a 3D sphere wrapped in old film strips.
// Each strip is one category from films.js and scrolls horizontally around the sphere.
import { filmCategories } from './films.js';

const FRAME_H = 256;       // texture height of a strip (and width of a square piece)
const MIN_FRAMES = 3;      // strips with fewer films are padded with "Coming soon"
const CORE_RADIUS = 0.9;   // the purple sphere (sized to sit in the palm)
const BAND_RADIUS = 1.12;  // strips float this far out from the centre
const VISIBLE_LINES = 5;   // how many strips stand out at once; the rest shrink into the sphere
const SUNK_SIZE = (CORE_RADIUS * 0.97) / BAND_RADIUS;  // scale at which a strip hides inside the sphere

// The hand holding the sphere. Each pose is a cut-out photo (colour JPEG + alpha mask PNG).
// Visible lines from top to bottom bend these fingers. 'ring' has no photo yet, so it
// shows the open hand until images/hand/hand-ring.jpg + hand-ring-mask.png are added.
const FINGER_BY_LINE = ['index', 'middle', 'ring', 'pinky', 'thumb'];
const HAND_POSES = ['open', 'index', 'middle', 'pinky', 'thumb'];
const HAND = {
    anchorX: 0.55,      // palm centre, as a fraction of the image width
    anchorY: 0.5,       // ...and height
    aspect: 933 / 750,  // image height / width
    radiusToWidth: 0.22 // purple sphere radius as a fraction of the image width (bigger = smaller hand)
};
// The sphere sits this far below the middle of the stage (scene units) so the fingers fit above it.
const SPHERE_DROP = 0.46;
const PIECE_SPACING = 2.2; // room each piece takes around a ring, in piece widths (bigger = fewer, wider gaps)
// Pixel-art look: the 3D view renders at 1/PIXEL_SIZE resolution and is scaled up without smoothing,
// and the strip textures are drawn at 1/TEXTURE_PIXEL resolution.
const PIXEL_SIZE = 3;
const TEXTURE_PIXEL = 4;

const stage = document.getElementById('film-stage');
const nav = document.getElementById('film-category-nav');
const details = document.getElementById('film-details');
const tooltip = stage.querySelector('.film-tooltip');
const hint = stage.querySelector('.film-stage-hint');

const categories = filmCategories.map((cat, i) => ({
    ...cat,
    index: i,
    hue: Math.round((i * 360) / filmCategories.length + 20) % 360,
}));

let focusIndex = null;
let onFocusChange = () => {};

buildNav();
showCategoryList(null);

document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && focusIndex !== null) setFocus(null);
});

try {
    const THREE = await import('three');
    initSphere(THREE);
} catch (err) {
    console.error('Film sphere could not start:', err);
    stage.classList.add('film-stage--fallback');
    hint.textContent = '3D view unavailable. Browse films by category below.';
}

/* ---------- Category chips + details panel (works without WebGL) ---------- */

function buildNav() {
    categories.forEach((cat) => {
        const chip = document.createElement('button');
        chip.type = 'button';
        chip.className = 'film-chip';
        chip.textContent = cat.name;
        chip.style.setProperty('--chip-color', `hsl(${cat.hue}, 45%, 55%)`);
        chip.setAttribute('aria-pressed', 'false');
        chip.addEventListener('click', () => {
            setFocus(focusIndex === cat.index ? null : cat.index);
            showCategoryList(focusIndex);
        });
        nav.append(chip);
    });
}

function setFocus(index) {
    focusIndex = index;
    [...nav.children].forEach((chip, i) => chip.setAttribute('aria-pressed', String(i === index)));
    onFocusChange(index);
}

function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
}

function showCategoryList(index) {
    details.replaceChildren();
    if (index === null) {
        details.append(el('p', 'film-details-empty', 'Pick a category, or click a frame on the sphere.'));
        return;
    }
    const cat = categories[index];
    details.append(el('h3', '', cat.name));
    if (cat.films.length === 0) {
        details.append(el('p', 'film-meta', 'No films yet. Coming soon.'));
        return;
    }
    const list = el('ul', 'film-list');
    cat.films.forEach((film, k) => {
        const item = el('li');
        const btn = el('button', 'film-list-item', film.title);
        btn.type = 'button';
        btn.addEventListener('click', () => showFilm(index, k));
        item.append(btn);
        list.append(item);
    });
    details.append(list);
}

function showFilm(index, k) {
    const cat = categories[index];
    const film = cat.films[k];
    details.replaceChildren();

    const back = el('button', 'film-back', `← All ${cat.name}`);
    back.type = 'button';
    back.addEventListener('click', () => showCategoryList(index));
    details.append(back);

    if (!film) {
        details.append(el('h3', '', 'Coming soon'));
        details.append(el('p', 'film-meta', `More ${cat.name.toLowerCase()} are on the way.`));
        return;
    }
    if (film.thumb) {
        const img = el('img', 'film-thumb');
        img.src = film.thumb;
        img.alt = film.title;
        img.addEventListener('error', () => img.remove());
        details.append(img);
    }
    details.append(el('h3', '', film.title));
    details.append(el('p', 'film-meta', cat.name));
    if (film.description) details.append(el('p', '', film.description));
    if (film.url) {
        const link = el('a', 'film-watch', 'Watch');
        link.href = film.url;
        link.target = '_blank';
        link.rel = 'noopener';
        details.append(link);
    } else {
        details.append(el('p', 'film-meta', 'Not available to watch yet.'));
    }
}

/* ---------- Film strip textures ---------- */

function roundRectPath(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
}

function fitText(ctx, text, maxWidth) {
    if (ctx.measureText(text).width <= maxWidth) return text;
    let t = text;
    while (t.length > 1 && ctx.measureText(t + '…').width > maxWidth) t = t.slice(0, -1);
    return t + '…';
}

function drawPicture(ctx, x, y, w, h, cat, k, img) {
    const film = cat.films[k];

    ctx.save();
    roundRectPath(ctx, x, y, w, h, 8);
    ctx.clip();

    if (img) {
        const s = Math.max(w / img.width, h / img.height);
        const dw = img.width * s;
        const dh = img.height * s;
        ctx.drawImage(img, x + (w - dw) / 2, y + (h - dh) / 2, dw, dh);
    } else {
        // plain colour block per category; "Coming soon" frames are dimmer
        ctx.fillStyle = `hsl(${cat.hue}, 45%, ${film ? 55 : 32}%)`;
        ctx.fillRect(x, y, w, h);
        ctx.fillStyle = film ? '#ffffff' : 'rgba(255, 255, 255, 0.75)';
        ctx.font = `bold ${film ? 30 : 24}px Arial, Helvetica, sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(fitText(ctx, film ? film.title : 'Coming soon', w - 24), x + w / 2, y + h / 2);
    }
    ctx.restore();
}

// Each strip texture holds `frames` slots. Every slot has one square film
// piece in the middle and empty (transparent) space around it, so the
// pieces float apart instead of joining into one continuous strip.
function pieceWidth(slotPx) {
    return Math.min(FRAME_H, slotPx - 24);
}

function makeStripCanvas(cat, frames, slotPx, onChange) {
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(slotPx * frames);
    canvas.height = FRAME_H;
    const ctx = canvas.getContext('2d');
    const images = [];
    const pw = pieceWidth(slotPx);

    function draw() {
        ctx.clearRect(0, 0, canvas.width, FRAME_H);

        for (let k = 0; k < frames; k++) {
            const x = k * slotPx + (slotPx - pw) / 2;

            // dark film piece
            ctx.fillStyle = '#15121c';
            roundRectPath(ctx, x, 0, pw, FRAME_H, 10);
            ctx.fill();
            drawPicture(ctx, x + 14, 40, pw - 28, FRAME_H - 80, cat, k, images[k]);

            // punch sprocket holes through the piece (transparent)
            ctx.globalCompositeOperation = 'destination-out';
            const holes = 3;
            const gap = pw / holes;
            const hw = 28;
            const hh = 16;
            for (let h = 0; h < holes; h++) {
                const hx = x + h * gap + (gap - hw) / 2;
                roundRectPath(ctx, hx, 12, hw, hh, 5);
                ctx.fill();
                roundRectPath(ctx, hx, FRAME_H - 12 - hh, hw, hh, 5);
                ctx.fill();
            }
            ctx.globalCompositeOperation = 'source-over';
        }
    }

    cat.films.forEach((film, k) => {
        if (!film.thumb) return;
        const img = new Image();
        img.crossOrigin = 'anonymous';
        img.onload = () => {
            images[k] = img;
            draw();
            onChange();
        };
        img.src = film.thumb;
    });

    draw();
    return canvas;
}

// Shrink a strip canvas into chunky pixels: hard-edged alpha (for the sprocket holes)
// and a small colour palette, then let the GPU scale it up with nearest filtering.
function pixelate(src) {
    const out = document.createElement('canvas');
    out.width = Math.max(1, Math.round(src.width / TEXTURE_PIXEL));
    out.height = Math.max(1, Math.round(src.height / TEXTURE_PIXEL));
    const ctx = out.getContext('2d', { willReadFrequently: true });
    function update() {
        ctx.clearRect(0, 0, out.width, out.height);
        ctx.imageSmoothingEnabled = true;
        ctx.drawImage(src, 0, 0, out.width, out.height);
        const img = ctx.getImageData(0, 0, out.width, out.height);
        const d = img.data;
        for (let i = 0; i < d.length; i += 4) {
            d[i + 3] = d[i + 3] > 140 ? 255 : 0;
            for (let c = 0; c < 3; c++) d[i + c] = Math.round(d[i + c] / 32) * 32;   // posterize
        }
        ctx.putImageData(img, 0, 0);
    }
    update();
    return { canvas: out, update };
}

/* ---------- The hand behind the sphere ---------- */

// Two copies of the hand: the whole hand behind the 3D canvas (the palm the sphere sits in),
// and just the fingers in front of it, so the fingers wrap over the sphere.
function createHand(THREE, camera) {
    const layers = [
        { cls: 'film-hand film-hand--back', mask: (pose) => `images/hand/hand-${pose}-mask.png` },
        { cls: 'film-hand film-hand--front', mask: (pose) => `images/hand/hand-${pose}-fingers.png` },
    ].map(({ cls, mask }) => {
        const wrap = el('div', cls);
        wrap.setAttribute('aria-hidden', 'true');
        const imgs = {};
        for (const pose of HAND_POSES) {
            const img = el('img', 'film-hand-pose');
            img.src = `images/hand/hand-${pose}.jpg`;
            img.alt = '';
            img.decoding = 'async';
            img.style.webkitMaskImage = `url(${mask(pose)})`;
            img.style.maskImage = `url(${mask(pose)})`;
            wrap.append(img);
            imgs[pose] = img;
        }
        imgs.open.classList.add('is-active');
        return { wrap, imgs };
    });
    stage.prepend(layers[0].wrap);                  // behind the canvas
    stage.querySelector('canvas').after(layers[1].wrap); // in front of it

    let current = 'open';
    let lastKey = '';

    return {
        setPose(pose) {
            const next = HAND_POSES.includes(pose) ? pose : 'open';
            if (next === current) return;
            for (const { imgs } of layers) {
                imgs[current].classList.remove('is-active');
                imgs[next].classList.add('is-active');
            }
            current = next;
        },
        // keep the palm under the sphere's centre and scale the hand to the sphere's on-screen size
        place(camZ) {
            const w = stage.clientWidth;
            const h = stage.clientHeight;
            const t = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
            const pxPerUnit = (h / 2) / (camZ * t);      // at the sphere's distance
            const r = CORE_RADIUS;
            const radiusPx = (h / 2) * (r / Math.sqrt(camZ * camZ - r * r)) / t;
            const width = radiusPx / HAND.radiusToWidth;
            const cy = h / 2 + camera.position.y * pxPerUnit;   // sphere centre on screen
            const left = w / 2 - HAND.anchorX * width;
            const top = cy - HAND.anchorY * width * HAND.aspect;
            const key = `${left.toFixed(1)},${top.toFixed(1)},${width.toFixed(1)}`;
            if (key === lastKey) return;
            lastKey = key;
            for (const { wrap } of layers) {
                wrap.style.width = `${width}px`;
                wrap.style.transform = `translate(${left}px, ${top}px)`;
            }
        },
    };
}

/* ---------- 3D scene ---------- */

function initSphere(THREE) {
    const renderer = new THREE.WebGLRenderer({ antialias: false, alpha: true });
    renderer.setPixelRatio(1 / PIXEL_SIZE);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    const canvas = renderer.domElement;
    canvas.setAttribute('aria-hidden', 'true');
    stage.prepend(canvas);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 100);
    const hand = createHand(THREE, camera);

    scene.add(new THREE.AmbientLight(0xffffff, 0.65));
    const keyLight = new THREE.DirectionalLight(0xfff1d6, 1.8);
    keyLight.position.set(3, 2, 4);
    scene.add(keyLight);
    const rimLight = new THREE.DirectionalLight(0xc89bff, 1.2);
    rimLight.position.set(-4, -1, -3);
    scene.add(rimLight);

    // three flat shading steps instead of smooth light, like hand-shaded pixel art
    const toonSteps = new THREE.DataTexture(new Uint8Array([70, 150, 255]), 3, 1, THREE.RedFormat);
    toonSteps.minFilter = THREE.NearestFilter;
    toonSteps.magFilter = THREE.NearestFilter;
    toonSteps.needsUpdate = true;

    const globe = new THREE.Group();
    scene.add(globe);

    const core = new THREE.Mesh(
        new THREE.SphereGeometry(CORE_RADIUS, 64, 48),
        new THREE.MeshToonMaterial({ color: 0x3d1670, emissive: 0x14052a, gradientMap: toonSteps }),
    );
    globe.add(core);

    // Lay the strips out as latitude bands between the poles.
    const THETA_MIN = 0.03 * Math.PI;
    const THETA_MAX = 0.97 * Math.PI;
    const slot = (THETA_MAX - THETA_MIN) / categories.length;
    const bandLen = Math.min(slot * 0.97, 0.12 * Math.PI);
    const bandHeight = BAND_RADIUS * bandLen;   // a square piece is this wide too
    const pxPerUnit = FRAME_H / bandHeight;

    const bands = categories.map((cat, i) => {
        const thetaStart = THETA_MIN + i * slot + (slot - bandLen) / 2;
        const thetaMid = thetaStart + bandLen / 2;
        const frames = Math.max(cat.films.length, MIN_FRAMES);
        // how many pieces fit around this ring with a gap between each
        const circumference = 2 * Math.PI * BAND_RADIUS * Math.sin(thetaMid);
        const piecesAround = Math.floor(circumference / (bandHeight * PIECE_SPACING));
        const repeat = Math.max(1, Math.floor(piecesAround / frames));
        const slotPx = (circumference / (frames * repeat)) * pxPerUnit;

        // target = where the strip is heading; the mesh eases toward it every frame
        const band = { cat, frames, repeat, slotPx, thetaMid, glow: 0, vel: 0, target: i * 0.7, size: 1, shown: true };
        let pixels = null;
        const stripCanvas = makeStripCanvas(cat, frames, slotPx, () => {
            if (!band.texture) return;
            pixels.update();
            band.texture.needsUpdate = true;
        });
        pixels = pixelate(stripCanvas);

        const texture = new THREE.CanvasTexture(pixels.canvas);
        texture.magFilter = THREE.NearestFilter;
        texture.minFilter = THREE.NearestFilter;
        texture.generateMipmaps = false;
        texture.colorSpace = THREE.SRGBColorSpace;
        texture.wrapS = THREE.RepeatWrapping;
        texture.repeat.set(repeat, 1);
        const material = new THREE.MeshToonMaterial({
            map: texture,
            gradientMap: toonSteps,
            alphaTest: 0.5,     // sprocket holes and gaps stay see-through
            side: THREE.DoubleSide,
            emissive: new THREE.Color(0xffd9a0),
            emissiveMap: texture,
            emissiveIntensity: 0,
        });
        const mesh = new THREE.Mesh(
            new THREE.SphereGeometry(BAND_RADIUS, 192, 2, 0, Math.PI * 2, thetaStart, bandLen),
            material,
        );
        mesh.userData.bandIndex = i;
        mesh.rotation.y = band.target;
        globe.add(mesh);

        return Object.assign(band, { texture, material, mesh });
    });

    /* camera framing */
    let baseZ = 4;
    let camZ = 4;
    function resize() {
        const w = stage.clientWidth;
        const h = stage.clientHeight;
        if (!w || !h) return;
        renderer.setSize(w, h);
        camera.aspect = w / h;
        const t = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
        const fit = 2.05;  // leaves room for the fingers around the sphere
        baseZ = Math.max(fit / t, fit / (t * camera.aspect)) + 0.4;
        camera.updateProjectionMatrix();
    }
    new ResizeObserver(resize).observe(stage);
    resize();
    camZ = baseZ;

    /* focus: tilt the chosen strip to face the camera and zoom in */
    let tilt = 0.25;
    let targetTilt = 0.25;
    let tiltVel = 0;
    // tilting far enough to bring the top or bottom strip to the front, no further
    const TILT_MAX = Math.PI / 2 - bands[0].thetaMid;
    const TILT_MIN = Math.PI / 2 - bands[bands.length - 1].thetaMid;
    const clampTilt = (v) => THREE.MathUtils.clamp(v, TILT_MIN, TILT_MAX);
    onFocusChange = (index) => {
        tiltVel = 0;
        if (index !== null) targetTilt = Math.PI / 2 - bands[index].thetaMid;
    };

    /* picking */
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    const hitTargets = [core, ...bands.map((b) => b.mesh)];

    function pick(e, { allowGap = false } = {}) {
        const r = canvas.getBoundingClientRect();
        pointer.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
        raycaster.setFromCamera(pointer, camera);
        // skip strips that have sunk into the sphere
        const hit = raycaster.intersectObjects(hitTargets, false)
            .find((h) => h.object === core || bands[h.object.userData.bandIndex].shown);
        if (!hit || hit.object === core) return null;
        const band = bands[hit.object.userData.bandIndex];
        const u = ((hit.uv.x * band.repeat) % 1) * band.frames;
        const k = Math.min(band.frames - 1, Math.floor(u));
        // the empty gap between pieces doesn't count as a frame (but can still be dragged)
        const offset = Math.abs((u - k) - 0.5) * band.slotPx;
        if (!allowGap && offset > pieceWidth(band.slotPx) / 2) return null;
        return { band, k };
    }

    // On-screen radius of a strip's ring, in CSS pixels. Dividing a drag
    // distance by this keeps the frame under your finger moving with it.
    function ringPx(band) {
        const t = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
        const pxPerUnit = stage.clientHeight / 2 / (camZ * t);
        return Math.max(40, BAND_RADIUS * Math.sin(band.thetaMid) * pxPerUnit);
    }

    // On-screen radius of the whole sphere of strips, for vertical scrolling.
    function spherePx() {
        const t = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
        return Math.max(60, (BAND_RADIUS * stage.clientHeight) / 2 / (camZ * t));
    }

    let hoverBand = null;

    function hideTooltip() {
        tooltip.hidden = true;
    }

    function updateHover(e) {
        const p = pick(e);
        hoverBand = p ? p.band : null;
        stage.classList.toggle('is-pointing', Boolean(p));
        if (!p) return hideTooltip();

        const film = p.band.cat.films[p.k];
        tooltip.replaceChildren(el('small', '', p.band.cat.name), el('span', '', film ? film.title : 'Coming soon'));
        const r = stage.getBoundingClientRect();
        const x = e.clientX - r.left;
        tooltip.style.left = `${x}px`;
        tooltip.style.top = `${e.clientY - r.top}px`;
        tooltip.classList.toggle('flip', x > r.width - 200);
        tooltip.hidden = false;
    }

    /*
     * Dragging:
     *   - on a strip, sideways  -> scrolls that strip around the sphere
     *   - anywhere, up or down  -> scrolls the sphere up/down through the strips
     *   - on the sphere/background, sideways -> turns the whole sphere
     * Clicking (no drag) picks a frame.
     */
    const DRAG_SPEED = 0.006;   // turning the whole sphere
    const FRICTION = 0.95;      // lower = a flicked strip glides further
    const TILT_FRICTION = 3;    // vertical flicks glide a shorter way
    const MAX_FLICK = 18;       // rad/s
    let dragging = false;
    let dragBand = null;
    let dragMode = null;        // 'strip' | 'tilt' | 'globe', decided once the drag starts moving
    let moved = false;
    let downX = 0;
    let downY = 0;
    let lastX = 0;
    let lastY = 0;
    let spinVel = 0;
    let stripSamples = [];      // recent {t, v} positions, used to work out flick speed
    let tiltSamples = [];

    function record(list, t, v) {
        list.push({ t, v });
        while (list.length > 2 && t - list[0].t > 120) list.shift();
    }

    function flickSpeed(list, now) {
        if (list.length < 2) return 0;
        const first = list[0];
        const last = list[list.length - 1];
        const span = (last.t - first.t) / 1000;
        if (span <= 0.01 || now - last.t >= 80) return 0; // pointer had stopped: no flick
        return THREE.MathUtils.clamp((last.v - first.v) / span, -MAX_FLICK, MAX_FLICK);
    }

    canvas.addEventListener('pointerdown', (e) => {
        if (e.button !== 0) return;
        dragging = true;
        moved = false;
        dragMode = null;
        downX = lastX = e.clientX;
        downY = lastY = e.clientY;
        const p = pick(e, { allowGap: true });
        dragBand = p ? p.band : null;
        if (dragBand) dragBand.vel = 0;
        spinVel = 0;
        tiltVel = 0;
        stripSamples = dragBand ? [{ t: e.timeStamp, v: dragBand.target }] : [];
        tiltSamples = [{ t: e.timeStamp, v: targetTilt }];
        canvas.setPointerCapture(e.pointerId);
    });

    canvas.addEventListener('pointermove', (e) => {
        if (!dragging) {
            updateHover(e);
            return;
        }
        const dx = e.clientX - lastX;
        const dy = e.clientY - lastY;
        lastX = e.clientX;
        lastY = e.clientY;
        if (!moved && Math.hypot(e.clientX - downX, e.clientY - downY) > 5) {
            moved = true;
            const sideways = Math.abs(e.clientX - downX) > Math.abs(e.clientY - downY);
            // on a strip, lock to one direction so a scroll stays clean
            dragMode = dragBand ? (sideways ? 'strip' : 'tilt') : 'globe';
            stage.classList.add('is-dragging');
            hideTooltip();
            hint.classList.add('is-hidden');
        }
        if (!moved) return;

        if (dragMode === 'strip') {
            // follows the pointer 1:1 around the ring
            dragBand.target += dx / ringPx(dragBand);
            record(stripSamples, e.timeStamp, dragBand.target);
            return;
        }
        if (dragMode === 'globe') {
            globe.rotation.y += dx * DRAG_SPEED;
            spinVel = dx * DRAG_SPEED;
        }
        // up/down scrolls the sphere through its strips, 1:1 with the pointer
        targetTilt = clampTilt(targetTilt + dy / spherePx());
        record(tiltSamples, e.timeStamp, targetTilt);
    });

    function endDrag(e) {
        // a flick keeps gliding after you let go
        if (moved && e) {
            if (dragMode === 'strip') dragBand.vel = flickSpeed(stripSamples, e.timeStamp);
            else tiltVel = flickSpeed(tiltSamples, e.timeStamp);
        }
        dragging = false;
        dragBand = null;
        dragMode = null;
        stripSamples = [];
        tiltSamples = [];
        stage.classList.remove('is-dragging');
    }

    // Mouse wheel / trackpad over the sphere:
    //   up/down scrolls the sphere through its strips (the page takes over at the top/bottom strip)
    //   sideways (or shift+wheel) scrolls the strip under the pointer
    canvas.addEventListener('wheel', (e) => {
        const unit = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? stage.clientHeight : 1;
        const sideways = e.shiftKey || Math.abs(e.deltaX) > Math.abs(e.deltaY);

        if (!sideways) {
            const next = clampTilt(targetTilt - (e.deltaY * unit) / spherePx());
            if (Math.abs(next - targetTilt) < 1e-4) return; // at the end: let the page scroll
            e.preventDefault();
            targetTilt = next;
            tiltVel = 0;
            hint.classList.add('is-hidden');
            return;
        }

        const dx = (e.deltaX || e.deltaY) * unit;
        const p = pick(e, { allowGap: true });
        const band = p ? p.band : focusIndex !== null ? bands[focusIndex] : null;
        if (!band) return;
        e.preventDefault();
        band.target -= dx / ringPx(band);
        band.vel = 0;
    }, { passive: false });

    // With a category selected: ←/→ step its strip one frame, ↑/↓ move to the next strip
    document.addEventListener('keydown', (e) => {
        if (focusIndex === null || !e.key.startsWith('Arrow')) return;
        if (e.target.closest('input, textarea, select, [contenteditable]')) return;
        e.preventDefault();
        if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
            const next = THREE.MathUtils.clamp(focusIndex + (e.key === 'ArrowDown' ? 1 : -1), 0, bands.length - 1);
            setFocus(next);
            showCategoryList(next);
            return;
        }
        const band = bands[focusIndex];
        const step = (Math.PI * 2) / (band.frames * band.repeat);
        band.vel = 0;
        band.target += e.key === 'ArrowRight' ? step : -step;
    });

    canvas.addEventListener('pointerup', (e) => {
        if (!dragging) return;
        endDrag(e);
        if (moved) return;
        const p = pick(e);
        if (p) {
            setFocus(p.band.cat.index);
            showFilm(p.band.cat.index, p.k);
            hint.classList.add('is-hidden');
        } else if (focusIndex !== null) {
            setFocus(null);
            showCategoryList(null);
        }
    });
    canvas.addEventListener('pointercancel', () => endDrag(null));
    canvas.addEventListener('pointerleave', () => {
        if (dragging) return;
        hoverBand = null;
        stage.classList.remove('is-pointing');
        hideTooltip();
    });

    /* animation */
    const clock = new THREE.Clock();
    function frame() {
        const dt = Math.min(clock.getDelta(), 0.05);
        const ease = (rate) => 1 - Math.exp(-rate * dt);

        if (!dragging) {
            globe.rotation.y += spinVel;
            spinVel *= Math.exp(-4 * dt);
        }
        if (!dragging && tiltVel !== 0) {
            targetTilt = clampTilt(targetTilt + tiltVel * dt);
            tiltVel *= Math.exp(-TILT_FRICTION * dt);
            if (Math.abs(tiltVel) < 0.01 || targetTilt === TILT_MIN || targetTilt === TILT_MAX) tiltVel = 0;
        }
        tilt += (targetTilt - tilt) * ease(10);
        globe.rotation.x = tilt;

        const wantZ = focusIndex !== null ? baseZ * 0.8 : baseZ;
        camZ += (wantZ - camZ) * ease(4);
        camera.position.z = camZ;
        camera.position.y = SPHERE_DROP * (camZ / baseZ);   // keeps the sphere at the same spot while zooming

        // Only VISIBLE_LINES strips stand out at full size: the ones nearest the front.
        // The rest shrink down into the sphere, and grow back out as you scroll to them.
        const half = (VISIBLE_LINES - 1) / 2;
        const centre = THREE.MathUtils.clamp(
            (Math.PI / 2 - tilt - THETA_MIN) / slot - 0.5,   // strip index facing the camera
            half, Math.max(half, bands.length - 1 - half));
        const first = Math.round(centre - half);              // top visible line

        for (const b of bands) {
            const i = b.cat.index;
            const away = Math.abs(i - centre);
            const sink = THREE.MathUtils.smoothstep(away, half, half + 1);
            const wantSize = 1 - sink * (1 - SUNK_SIZE);
            b.size += (wantSize - b.size) * ease(10);
            b.mesh.scale.setScalar(b.size);
            b.shown = b.size > 0.97;

            const active = b === hoverBand || b.cat.index === focusIndex;
            b.glow += ((active ? 1 : 0) - b.glow) * ease(6);
            b.material.emissiveIntensity = b.glow * 0.3;
            // strips stay still unless scrolled; a flick glides on and slows to a stop
            if (b !== dragBand && b.vel !== 0) {
                b.target += b.vel * dt;
                b.vel *= Math.exp(-FRICTION * dt);
                if (Math.abs(b.vel) < 0.01) b.vel = 0;
            }
            // ease toward the target so motion is smooth between pointer events
            b.mesh.rotation.y += (b.target - b.mesh.rotation.y) * ease(18);
        }

        // the hand bends the finger that matches the line you're on (top line = pointer finger)
        const poseBand = hoverBand || (focusIndex !== null ? bands[focusIndex] : null);
        hand.setPose(poseBand && poseBand.shown ? FINGER_BY_LINE[poseBand.cat.index - first] : 'open');
        hand.place(camZ);

        renderer.render(scene, camera);
    }

    // only render while the section is on screen
    new IntersectionObserver(([entry]) => {
        clock.getDelta();
        renderer.setAnimationLoop(entry.isIntersecting ? frame : null);
    }).observe(stage);
}
