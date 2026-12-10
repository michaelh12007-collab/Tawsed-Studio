// 5 Dollar Films: a 3D sphere wrapped in old film strips.
// Each strip is one category from films.js and scrolls horizontally around the sphere.
import { filmCategories } from './films.js';

const FRAME_H = 256;       // texture height of a strip (and width of a square piece)
const MIN_FRAMES = 3;      // strips with fewer films are padded with "Coming soon"
const CORE_RADIUS = 0.75;  // the purple sphere
const BAND_RADIUS = 1.25;  // strips float this far out from the centre
const PIECE_SPACING = 2.2; // room each piece takes around a ring, in piece widths (bigger = fewer, wider gaps)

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

/* ---------- 3D scene ---------- */

function initSphere(THREE) {
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    const canvas = renderer.domElement;
    canvas.setAttribute('aria-hidden', 'true');
    stage.prepend(canvas);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 100);

    scene.add(new THREE.AmbientLight(0xffffff, 0.65));
    const keyLight = new THREE.DirectionalLight(0xfff1d6, 1.8);
    keyLight.position.set(3, 2, 4);
    scene.add(keyLight);
    const rimLight = new THREE.DirectionalLight(0xc89bff, 1.2);
    rimLight.position.set(-4, -1, -3);
    scene.add(rimLight);

    const globe = new THREE.Group();
    scene.add(globe);

    const core = new THREE.Mesh(
        new THREE.SphereGeometry(CORE_RADIUS, 64, 48),
        new THREE.MeshStandardMaterial({
            color: 0x7b3fd1,
            emissive: 0x2e0f5c,
            roughness: 0.45,
            metalness: 0.1,
        }),
    );
    globe.add(core);

    // Lay the strips out as latitude bands between the poles.
    const THETA_MIN = 0.1 * Math.PI;
    const THETA_MAX = 0.9 * Math.PI;
    const slot = (THETA_MAX - THETA_MIN) / categories.length;
    const bandLen = Math.min(slot * 0.92, 0.12 * Math.PI);
    const bandHeight = BAND_RADIUS * bandLen;   // a square piece is this wide too
    const pxPerUnit = FRAME_H / bandHeight;
    const anisotropy = renderer.capabilities.getMaxAnisotropy();

    const bands = categories.map((cat, i) => {
        const thetaStart = THETA_MIN + i * slot + (slot - bandLen) / 2;
        const thetaMid = thetaStart + bandLen / 2;
        const frames = Math.max(cat.films.length, MIN_FRAMES);
        // how many pieces fit around this ring with a gap between each
        const circumference = 2 * Math.PI * BAND_RADIUS * Math.sin(thetaMid);
        const piecesAround = Math.floor(circumference / (bandHeight * PIECE_SPACING));
        const repeat = Math.max(1, Math.floor(piecesAround / frames));
        const slotPx = (circumference / (frames * repeat)) * pxPerUnit;

        const band = { cat, frames, repeat, slotPx, thetaMid, glow: 0, vel: 0 };
        const stripCanvas = makeStripCanvas(cat, frames, slotPx, () => {
            if (band.texture) band.texture.needsUpdate = true;
        });

        const texture = new THREE.CanvasTexture(stripCanvas);
        texture.colorSpace = THREE.SRGBColorSpace;
        texture.wrapS = THREE.RepeatWrapping;
        texture.repeat.set(repeat, 1);
        texture.anisotropy = anisotropy;

        const material = new THREE.MeshStandardMaterial({
            map: texture,
            alphaTest: 0.5,
            side: THREE.DoubleSide,
            roughness: 0.6,
            metalness: 0.05,
            emissive: new THREE.Color(0xffd9a0),
            emissiveMap: texture,
            emissiveIntensity: 0,
        });
        const mesh = new THREE.Mesh(
            new THREE.SphereGeometry(BAND_RADIUS, 192, 2, 0, Math.PI * 2, thetaStart, bandLen),
            material,
        );
        mesh.userData.bandIndex = i;
        mesh.rotation.y = i * 0.7;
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
        const fit = 1.5;
        baseZ = Math.max(fit / t, fit / (t * camera.aspect)) + 0.4;
        camera.updateProjectionMatrix();
    }
    new ResizeObserver(resize).observe(stage);
    resize();
    camZ = baseZ;

    /* focus: tilt the chosen strip to face the camera and zoom in */
    let tilt = 0.25;
    let targetTilt = 0.25;
    onFocusChange = (index) => {
        if (index !== null) targetTilt = Math.PI / 2 - bands[index].thetaMid;
    };

    /* picking */
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    const hitTargets = [core, ...bands.map((b) => b.mesh)];

    function pick(e) {
        const r = canvas.getBoundingClientRect();
        pointer.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
        raycaster.setFromCamera(pointer, camera);
        const hit = raycaster.intersectObjects(hitTargets, false)[0];
        if (!hit || hit.object === core) return null;
        const band = bands[hit.object.userData.bandIndex];
        const u = ((hit.uv.x * band.repeat) % 1) * band.frames;
        const k = Math.min(band.frames - 1, Math.floor(u));
        // ignore the empty gap between pieces
        const offset = Math.abs((u - k) - 0.5) * band.slotPx;
        if (offset > pieceWidth(band.slotPx) / 2) return null;
        return { band, k };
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

    /* drag a strip to scroll it, drag the sphere to turn it, click to pick */
    const DRAG_SPEED = 0.006;
    let dragging = false;
    let dragBand = null;
    let moved = false;
    let downX = 0;
    let downY = 0;
    let lastX = 0;
    let lastY = 0;
    let spinVel = 0;

    canvas.addEventListener('pointerdown', (e) => {
        if (e.button !== 0) return;
        dragging = true;
        moved = false;
        downX = lastX = e.clientX;
        downY = lastY = e.clientY;
        const p = pick(e);
        dragBand = p ? p.band : null;
        if (dragBand) dragBand.vel = 0;
        else spinVel = 0;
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
            stage.classList.add('is-dragging');
            hideTooltip();
            hint.classList.add('is-hidden');
        }
        if (moved) {
            if (dragBand) {
                dragBand.mesh.rotation.y += dx * DRAG_SPEED;
                dragBand.vel = dx * DRAG_SPEED;
            } else {
                globe.rotation.y += dx * DRAG_SPEED;
                spinVel = dx * DRAG_SPEED;
            }
            targetTilt = THREE.MathUtils.clamp(targetTilt + dy * 0.005, -1.1, 1.1);
        }
    });

    function endDrag() {
        dragging = false;
        dragBand = null;
        stage.classList.remove('is-dragging');
    }

    // sideways trackpad swipe / shift+wheel scrolls the strip under the pointer
    canvas.addEventListener('wheel', (e) => {
        const dx = e.deltaX || (e.shiftKey ? e.deltaY : 0);
        if (Math.abs(dx) <= Math.abs(e.shiftKey ? 0 : e.deltaY)) return; // vertical: let the page scroll
        const p = pick(e);
        const band = p ? p.band : focusIndex !== null ? bands[focusIndex] : null;
        if (!band) return;
        e.preventDefault();
        band.mesh.rotation.y -= dx * 0.003;
        band.vel = 0;
    }, { passive: false });

    // arrow keys scroll the selected category's strip
    document.addEventListener('keydown', (e) => {
        if (focusIndex === null || (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight')) return;
        if (e.target.closest('input, textarea, select, [contenteditable]')) return;
        e.preventDefault();
        bands[focusIndex].vel += e.key === 'ArrowRight' ? 0.03 : -0.03;
    });

    canvas.addEventListener('pointerup', (e) => {
        if (!dragging) return;
        endDrag();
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
    canvas.addEventListener('pointercancel', endDrag);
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
        tilt += (targetTilt - tilt) * ease(5);
        globe.rotation.x = tilt;

        const wantZ = focusIndex !== null ? Math.min(baseZ, 2.7) : baseZ;
        camZ += (wantZ - camZ) * ease(4);
        camera.position.z = camZ;

        for (const b of bands) {
            const active = b === hoverBand || b.cat.index === focusIndex;
            b.glow += ((active ? 1 : 0) - b.glow) * ease(6);
            b.material.emissiveIntensity = b.glow * 0.3;
            // strips stay still unless scrolled; a flick glides to a stop
            if (b !== dragBand && b.vel !== 0) {
                b.mesh.rotation.y += b.vel;
                b.vel *= Math.exp(-4 * dt);
                if (Math.abs(b.vel) < 1e-5) b.vel = 0;
            }
        }

        renderer.render(scene, camera);
    }

    // only render while the section is on screen
    new IntersectionObserver(([entry]) => {
        clock.getDelta();
        renderer.setAnimationLoop(entry.isIntersecting ? frame : null);
    }).observe(stage);
}
