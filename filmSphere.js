// 5 Dollar Films: a 3D sphere wrapped in old film strips.
// Each strip is one category from films.js and scrolls horizontally around the sphere.
import { filmCategories } from './films.js';

const FRAME_W = 240;      // texture pixels per frame
const FRAME_H = 256;      // texture height of a strip
const MIN_FRAMES = 4;     // strips with fewer films are padded with "Coming soon"
const BAND_RADIUS = 1.025;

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

function seeded(seed) {
    let s = seed >>> 0;
    return () => {
        s = (s * 1664525 + 1013904223) >>> 0;
        return s / 4294967296;
    };
}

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
    const rand = seeded(cat.index * 977 + k * 131 + 7);

    ctx.save();
    roundRectPath(ctx, x, y, w, h, 6);
    ctx.clip();

    if (img) {
        ctx.filter = 'sepia(0.55) contrast(1.08) brightness(0.92)';
        const s = Math.max(w / img.width, h / img.height);
        const dw = img.width * s;
        const dh = img.height * s;
        ctx.drawImage(img, x + (w - dw) / 2, y + (h - dh) / 2, dw, dh);
        ctx.filter = 'none';
    } else {
        const g = ctx.createLinearGradient(x, y, x + w, y + h);
        g.addColorStop(0, `hsl(${cat.hue}, 38%, ${film ? 36 : 24}%)`);
        g.addColorStop(1, `hsl(${(cat.hue + 35) % 360}, 30%, ${film ? 14 : 10}%)`);
        ctx.fillStyle = g;
        ctx.fillRect(x, y, w, h);
        // a simple "scene": a glowing sun over a horizon, different in every frame
        ctx.fillStyle = `hsla(${cat.hue}, 60%, 78%, 0.2)`;
        ctx.beginPath();
        ctx.arc(x + w * (0.25 + rand() * 0.5), y + h * (0.3 + rand() * 0.2), h * (0.12 + rand() * 0.1), 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = 'rgba(0, 0, 0, 0.28)';
        ctx.fillRect(x, y + h * (0.6 + rand() * 0.1), w, h);
    }

    // vignette
    const v = ctx.createRadialGradient(x + w / 2, y + h / 2, h * 0.2, x + w / 2, y + h / 2, w * 0.75);
    v.addColorStop(0, 'rgba(0, 0, 0, 0)');
    v.addColorStop(1, 'rgba(0, 0, 0, 0.6)');
    ctx.fillStyle = v;
    ctx.fillRect(x, y, w, h);

    // grain
    for (let i = 0; i < 160; i++) {
        ctx.fillStyle = rand() < 0.5 ? 'rgba(255, 240, 220, 0.08)' : 'rgba(0, 0, 0, 0.14)';
        ctx.fillRect(x + rand() * w, y + rand() * h, 1.5, 1.5);
    }

    // scratches
    ctx.strokeStyle = 'rgba(255, 240, 220, 0.14)';
    ctx.lineWidth = 1;
    for (let i = 0; i < 2; i++) {
        const sx = x + rand() * w;
        ctx.beginPath();
        ctx.moveTo(sx, y);
        ctx.lineTo(sx + (rand() - 0.5) * 8, y + h);
        ctx.stroke();
    }

    // title bar
    ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
    ctx.fillRect(x, y + h - 46, w, 46);
    ctx.fillStyle = film ? '#f3e7cf' : 'rgba(243, 231, 207, 0.7)';
    ctx.font = `italic ${film ? 26 : 22}px Georgia, serif`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(fitText(ctx, film ? film.title : 'Coming soon', w - 20), x + 10, y + h - 23);
    ctx.restore();

    ctx.strokeStyle = 'rgba(0, 0, 0, 0.7)';
    ctx.lineWidth = 2;
    roundRectPath(ctx, x, y, w, h, 6);
    ctx.stroke();
}

function makeStripCanvas(cat, frames, onChange) {
    const canvas = document.createElement('canvas');
    canvas.width = FRAME_W * frames;
    canvas.height = FRAME_H;
    const ctx = canvas.getContext('2d');
    const images = [];

    function draw() {
        const W = canvas.width;
        ctx.clearRect(0, 0, W, FRAME_H);

        // film base with a faint sheen along the edges
        ctx.fillStyle = '#1d150f';
        ctx.fillRect(0, 0, W, FRAME_H);
        const sheen = ctx.createLinearGradient(0, 0, 0, FRAME_H);
        sheen.addColorStop(0, 'rgba(255, 220, 170, 0.08)');
        sheen.addColorStop(0.5, 'rgba(255, 220, 170, 0)');
        sheen.addColorStop(1, 'rgba(255, 220, 170, 0.08)');
        ctx.fillStyle = sheen;
        ctx.fillRect(0, 0, W, FRAME_H);

        for (let k = 0; k < frames; k++) {
            const x = k * FRAME_W;
            drawPicture(ctx, x + 14, 44, FRAME_W - 28, FRAME_H - 88, cat, k, images[k]);

            // edge print, like the markings on real film stock
            ctx.font = 'bold 12px "Courier New", monospace';
            ctx.fillStyle = 'rgba(232, 146, 58, 0.85)';
            ctx.textAlign = 'left';
            ctx.textBaseline = 'middle';
            ctx.fillText(`${cat.name.toUpperCase()} ▸ ${String(k + 1).padStart(2, '0')}`, x + 12, 35);
            ctx.fillText('TAWSED 5$ FILM', x + 12, FRAME_H - 35);
        }

        // punch sprocket holes all the way through (transparent)
        ctx.globalCompositeOperation = 'destination-out';
        const holesPerFrame = 4;
        const gap = FRAME_W / holesPerFrame;
        const hw = 24;
        const hh = 16;
        for (let h = 0; h < frames * holesPerFrame; h++) {
            const hx = h * gap + (gap - hw) / 2;
            roundRectPath(ctx, hx, 9, hw, hh, 4);
            ctx.fill();
            roundRectPath(ctx, hx, FRAME_H - 9 - hh, hw, hh, 4);
            ctx.fill();
        }
        ctx.globalCompositeOperation = 'source-over';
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
    const rimLight = new THREE.DirectionalLight(0x7f9cff, 0.8);
    rimLight.position.set(-4, -1, -3);
    scene.add(rimLight);

    const globe = new THREE.Group();
    scene.add(globe);

    const core = new THREE.Mesh(
        new THREE.SphereGeometry(1, 64, 48),
        new THREE.MeshStandardMaterial({ color: 0x15100c, roughness: 0.85, metalness: 0.15 }),
    );
    globe.add(core);
    globe.add(new THREE.Mesh(
        new THREE.SphereGeometry(1.005, 36, 18),
        new THREE.MeshBasicMaterial({ color: 0xd9b37a, wireframe: true, transparent: true, opacity: 0.07 }),
    ));

    // Lay the strips out as latitude bands between the poles.
    const THETA_MIN = 0.16 * Math.PI;
    const THETA_MAX = 0.84 * Math.PI;
    const slot = (THETA_MAX - THETA_MIN) / categories.length;
    const bandLen = Math.min(slot * 0.82, 0.1 * Math.PI);
    const frameArc = BAND_RADIUS * bandLen * (FRAME_W / FRAME_H);
    const anisotropy = renderer.capabilities.getMaxAnisotropy();
    const motionScale = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 0.15 : 1;

    const bands = categories.map((cat, i) => {
        const thetaStart = THETA_MIN + i * slot + (slot - bandLen) / 2;
        const thetaMid = thetaStart + bandLen / 2;
        const frames = Math.max(cat.films.length, MIN_FRAMES);
        const framesAround = (2 * Math.PI * BAND_RADIUS * Math.sin(thetaMid)) / frameArc;
        const repeat = Math.max(1, Math.round(framesAround / frames));

        const band = { cat, frames, repeat, thetaMid, pause: 0 };
        const stripCanvas = makeStripCanvas(cat, frames, () => {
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
            roughness: 0.5,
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

        return Object.assign(band, {
            texture,
            material,
            mesh,
            dir: i % 2 === 0 ? 1 : -1,
            speed: 0.07 + (i % 3) * 0.025,
        });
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
        const fit = 1.18;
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
        const u = (hit.uv.x * band.repeat) % 1;
        const k = Math.min(band.frames - 1, Math.floor(u * band.frames));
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

    /* drag to spin, click to pick */
    let dragging = false;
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
        spinVel = 0;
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
            globe.rotation.y += dx * 0.006;
            spinVel = dx * 0.006;
            targetTilt = THREE.MathUtils.clamp(targetTilt + dy * 0.005, -1.1, 1.1);
        }
    });

    function endDrag() {
        dragging = false;
        stage.classList.remove('is-dragging');
    }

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

        const wantZ = focusIndex !== null ? Math.min(baseZ, 2.25) : baseZ;
        camZ += (wantZ - camZ) * ease(4);
        camera.position.z = camZ;

        for (const b of bands) {
            const active = b === hoverBand || b.cat.index === focusIndex;
            b.pause += ((active ? 1 : 0) - b.pause) * ease(6);
            b.mesh.rotation.y += b.dir * b.speed * motionScale * (1 - b.pause) * dt;
            b.material.emissiveIntensity = b.pause * 0.3;
        }

        renderer.render(scene, camera);
    }

    // only render while the section is on screen
    new IntersectionObserver(([entry]) => {
        clock.getDelta();
        renderer.setAnimationLoop(entry.isIntersecting ? frame : null);
    }).observe(stage);
}
