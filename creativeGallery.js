// Placeholder 3D gallery for a Creative Studio folder.
// Walk with WASD / arrow keys, drag to look around. Pictures hang in frames on the walls,
// writing hangs as framed pages, and music sits on the stage at the far end (click to play).
//
// To remove the gallery: delete this file. Folders on the board then show a short message instead.

import * as THREE from 'three';

const ROOM = { halfWidth: 7, halfLength: 12, height: 5 };
const EYE = 1.6;
const SPEED = 4;            // units per second
const PIXEL_SIZE = 2;       // render at half resolution for the same pixel look as the site

export function openGallery({ title = 'Portfolio', files = [] } = {}) {
    /* ---------- overlay ---------- */
    const overlay = document.createElement('div');
    overlay.className = 'gallery';
    overlay.tabIndex = -1;
    overlay.setAttribute('role', 'dialog');
    overlay.setAttribute('aria-modal', 'true');
    overlay.setAttribute('aria-label', `${title} gallery`);
    overlay.innerHTML = `
        <div class="gallery-hud">
            <strong class="gallery-title"></strong>
            <span>WASD to walk · drag to look · click music on the stage to play · Esc to leave</span>
            <button type="button" class="gallery-close">Leave gallery</button>
        </div>
        <p class="gallery-now-playing" hidden></p>`;
    overlay.querySelector('.gallery-title').textContent = title;
    document.body.append(overlay);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const renderer = new THREE.WebGLRenderer({ antialias: false });
    renderer.setPixelRatio(1 / PIXEL_SIZE);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    overlay.prepend(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x1a1420);
    scene.fog = new THREE.Fog(0x1a1420, 14, 30);
    const camera = new THREE.PerspectiveCamera(70, 1, 0.1, 60);
    camera.rotation.order = 'YXZ';
    camera.position.set(0, EYE, ROOM.halfLength - 1.5);

    /* ---------- room ---------- */
    scene.add(new THREE.HemisphereLight(0xfff4e0, 0x3a2a40, 1.1));
    const ceilingLight = new THREE.PointLight(0xfff0d0, 30, 30);
    ceilingLight.position.set(0, ROOM.height - 0.3, 0);
    scene.add(ceilingLight);

    const W = ROOM.halfWidth * 2;
    const L = ROOM.halfLength * 2;
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(W, L), new THREE.MeshLambertMaterial({ map: floorTexture(W, L) }));
    floor.rotation.x = -Math.PI / 2;
    scene.add(floor);

    const wallMat = new THREE.MeshLambertMaterial({ color: 0xe9e1d3 });
    const wall = (w, x, z, ry) => {
        const m = new THREE.Mesh(new THREE.PlaneGeometry(w, ROOM.height), wallMat);
        m.position.set(x, ROOM.height / 2, z);
        m.rotation.y = ry;
        scene.add(m);
    };
    wall(L, -ROOM.halfWidth, 0, Math.PI / 2);
    wall(L, ROOM.halfWidth, 0, -Math.PI / 2);
    wall(W, 0, ROOM.halfLength, Math.PI);
    wall(W, 0, -ROOM.halfLength, 0);
    const ceiling = new THREE.Mesh(new THREE.PlaneGeometry(W, L), new THREE.MeshLambertMaterial({ color: 0x2a2230 }));
    ceiling.rotation.x = Math.PI / 2;
    ceiling.position.y = ROOM.height;
    scene.add(ceiling);

    /* ---------- art on the walls ---------- */
    const wallItems = files.filter((f) => f.kind === 'image' || f.kind === 'text');
    const hung = wallItems.length ? wallItems : [
        { kind: 'placeholder', name: 'Your art here', hue: 20 },
        { kind: 'placeholder', name: 'Your art here', hue: 200 },
        { kind: 'placeholder', name: 'Your writing here', hue: 120 },
        { kind: 'placeholder', name: 'Your art here', hue: 280 },
    ];
    // alternate left and right walls, front to back, stopping short of the stage
    const spacing = 3.2;
    hung.forEach((file, i) => {
        const side = i % 2 === 0 ? -1 : 1;
        const z = ROOM.halfLength - 8 - Math.floor(i / 2) * spacing;   // first pair is in view from the door
        if (z < -ROOM.halfLength + 4.5) return;   // no more wall left before the stage
        const frame = makeFrame(file);
        frame.position.set(side * (ROOM.halfWidth - 0.06), 2.1, z);
        frame.rotation.y = side === -1 ? Math.PI / 2 : -Math.PI / 2;
        scene.add(frame);
        const spot = new THREE.SpotLight(0xfff2dc, 12, 6, 0.5, 0.6);
        spot.position.set(side * (ROOM.halfWidth - 2), ROOM.height - 0.2, z);
        spot.target = frame;
        scene.add(spot);
    });

    /* ---------- the stage for music ---------- */
    const stageZ = -ROOM.halfLength + 2;
    const stage = new THREE.Mesh(new THREE.BoxGeometry(9, 0.6, 3.6), new THREE.MeshLambertMaterial({ color: 0x5a3826 }));
    stage.position.set(0, 0.3, stageZ);
    scene.add(stage);
    const curtain = new THREE.Mesh(new THREE.PlaneGeometry(10, ROOM.height), new THREE.MeshLambertMaterial({ map: curtainTexture() }));
    curtain.position.set(0, ROOM.height / 2, -ROOM.halfLength + 0.05);
    scene.add(curtain);
    const stageLight = new THREE.SpotLight(0xffd9f0, 40, 14, 0.6, 0.5);
    stageLight.position.set(0, ROOM.height - 0.2, stageZ + 4);
    stageLight.target = stage;
    scene.add(stageLight);

    const tracks = files.filter((f) => f.kind === 'audio');
    const clickable = [];
    if (tracks.length) {
        tracks.slice(0, 5).forEach((track, i, all) => {
            const x = (i - (all.length - 1) / 2) * 1.8;
            const speaker = makeSpeaker(track.name);
            speaker.position.set(x, 0.6, stageZ);
            speaker.userData.track = track;
            scene.add(speaker);
            clickable.push(speaker);
        });
    } else {
        const sign = makeSign('Your music here');
        sign.position.set(0, 1.4, stageZ);
        scene.add(sign);
    }

    /* ---------- music ---------- */
    const audio = new Audio();
    const nowPlaying = overlay.querySelector('.gallery-now-playing');
    let playing = null;
    function toggleTrack(obj) {
        const track = obj.userData.track;
        if (playing === obj && !audio.paused) {
            audio.pause();
            nowPlaying.hidden = true;
            return;
        }
        playing = obj;
        audio.src = track.src;
        audio.play().then(() => {
            nowPlaying.textContent = `♪ ${track.name}`;
            nowPlaying.hidden = false;
        }).catch(() => {
            nowPlaying.textContent = `Can't play ${track.name}. Add it to the folder again.`;
            nowPlaying.hidden = false;
        });
    }

    /* ---------- controls ---------- */
    const keys = new Set();
    let yaw = 0;
    let pitch = 0;
    let look = null;
    const MOVE_KEYS = ['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'];

    function onKeyDown(e) {
        const k = e.key.toLowerCase();
        if (k === 'escape') { close(); return; }
        if (MOVE_KEYS.includes(k)) {
            keys.add(k);
            e.preventDefault();
        }
    }
    function onKeyUp(e) { keys.delete(e.key.toLowerCase()); }
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', () => keys.clear());

    const canvas = renderer.domElement;
    canvas.addEventListener('pointerdown', (e) => {
        look = { x: e.clientX, y: e.clientY, moved: 0 };
        canvas.setPointerCapture(e.pointerId);
    });
    canvas.addEventListener('pointermove', (e) => {
        if (!look) return;
        const dx = e.clientX - look.x;
        const dy = e.clientY - look.y;
        look.moved += Math.abs(dx) + Math.abs(dy);
        look.x = e.clientX;
        look.y = e.clientY;
        yaw -= dx * 0.004;
        pitch = THREE.MathUtils.clamp(pitch - dy * 0.004, -1.2, 1.2);
    });
    canvas.addEventListener('pointerup', (e) => {
        const wasClick = look && look.moved < 6;
        look = null;
        if (!wasClick) return;
        const ray = new THREE.Raycaster();
        const r = canvas.getBoundingClientRect();
        ray.setFromCamera(new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1), camera);
        const hit = ray.intersectObjects(clickable, true)[0];
        if (!hit) return;
        let obj = hit.object;
        while (obj && !obj.userData.track) obj = obj.parent;
        if (obj) toggleTrack(obj);
    });

    overlay.querySelector('.gallery-close').addEventListener('click', close);

    /* ---------- loop ---------- */
    function resize() {
        const w = overlay.clientWidth;
        const h = overlay.clientHeight;
        renderer.setSize(w, h);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
    }
    window.addEventListener('resize', resize);
    resize();

    const clock = new THREE.Clock();
    const forward = new THREE.Vector3();
    const right = new THREE.Vector3();
    let raf = 0;
    function frame() {
        raf = requestAnimationFrame(frame);
        const dt = Math.min(clock.getDelta(), 0.05);
        camera.rotation.set(pitch, yaw, 0);

        forward.set(-Math.sin(yaw), 0, -Math.cos(yaw));
        right.set(Math.cos(yaw), 0, -Math.sin(yaw));
        const step = SPEED * dt;
        if (keys.has('w') || keys.has('arrowup')) camera.position.addScaledVector(forward, step);
        if (keys.has('s') || keys.has('arrowdown')) camera.position.addScaledVector(forward, -step);
        if (keys.has('a') || keys.has('arrowleft')) camera.position.addScaledVector(right, -step);
        if (keys.has('d') || keys.has('arrowright')) camera.position.addScaledVector(right, step);
        // stay inside the room and in front of the stage
        camera.position.x = THREE.MathUtils.clamp(camera.position.x, -ROOM.halfWidth + 0.6, ROOM.halfWidth - 0.6);
        camera.position.z = THREE.MathUtils.clamp(camera.position.z, stageZ + 2.4, ROOM.halfLength - 0.6);

        renderer.render(scene, camera);
    }
    frame();
    overlay.focus();

    function close() {
        cancelAnimationFrame(raf);
        audio.pause();
        window.removeEventListener('keydown', onKeyDown);
        window.removeEventListener('keyup', onKeyUp);
        window.removeEventListener('resize', resize);
        scene.traverse((o) => {
            o.geometry?.dispose();
            const mats = Array.isArray(o.material) ? o.material : o.material ? [o.material] : [];
            for (const m of mats) { m.map?.dispose(); m.dispose(); }
        });
        renderer.dispose();
        overlay.remove();
        document.body.style.overflow = prevOverflow;
    }
}

/* ---------- pieces ---------- */

function canvasTexture(canvas) {
    const t = new THREE.CanvasTexture(canvas);
    t.colorSpace = THREE.SRGBColorSpace;
    t.magFilter = THREE.NearestFilter;
    return t;
}

function floorTexture(w, l) {
    const c = document.createElement('canvas');
    c.width = 64;
    c.height = 64;
    const ctx = c.getContext('2d');
    for (let y = 0; y < 8; y++) {
        for (let x = -1; x < 2; x++) {   // boards, offset every other row
            const bx = x * 32 + (y % 2) * 16;
            ctx.fillStyle = (x + y) % 2 ? '#7a5236' : '#6a4630';
            ctx.fillRect(bx, y * 8, 32, 8);
            ctx.fillStyle = '#4a3020';
            ctx.fillRect(bx, y * 8, 1, 8);
        }
        ctx.fillRect(0, y * 8, 64, 1);
    }
    const t = canvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(w / 2, l / 2);
    return t;
}

function curtainTexture() {
    const c = document.createElement('canvas');
    c.width = 64;
    c.height = 32;
    const ctx = c.getContext('2d');
    for (let x = 0; x < 64; x++) {
        const shade = 0.6 + 0.4 * Math.abs(Math.sin(x / 2.5));
        ctx.fillStyle = `rgb(${Math.round(150 * shade)}, ${Math.round(28 * shade)}, ${Math.round(48 * shade)})`;
        ctx.fillRect(x, 0, 1, 32);
    }
    return canvasTexture(c);
}

function pageCanvas(text, heading) {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 320;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#fbf6ea';
    ctx.fillRect(0, 0, c.width, c.height);
    ctx.fillStyle = '#2b1d14';
    ctx.font = 'bold 18px Georgia, serif';
    ctx.fillText(heading.slice(0, 22), 16, 32);
    ctx.font = '13px Georgia, serif';
    const words = text.split(/\s+/);
    let line = '';
    let y = 58;
    for (const word of words) {
        if (ctx.measureText(`${line} ${word}`).width > c.width - 32) {
            ctx.fillText(line, 16, y);
            line = word;
            y += 18;
            if (y > c.height - 16) break;
        } else {
            line = line ? `${line} ${word}` : word;
        }
    }
    if (y <= c.height - 16) ctx.fillText(line, 16, y);
    return c;
}

function placeholderCanvas(name, hue) {
    const c = document.createElement('canvas');
    c.width = 32;
    c.height = 24;
    const ctx = c.getContext('2d');
    ctx.fillStyle = `hsl(${hue}, 45%, 70%)`;
    ctx.fillRect(0, 0, 32, 24);
    ctx.fillStyle = `hsl(${hue}, 40%, 45%)`;
    ctx.fillRect(0, 16, 32, 8);                 // hills
    ctx.fillRect(4, 12, 10, 4);
    ctx.fillRect(18, 10, 10, 6);
    ctx.fillStyle = '#fff3b0';
    ctx.fillRect(24, 3, 4, 4);                   // sun
    return c;
}

// a picture (or page) in a wooden frame; faces +z, centred on its origin
function makeFrame(file) {
    const group = new THREE.Group();
    const material = new THREE.MeshLambertMaterial({ color: 0xffffff });
    const picture = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), material);
    picture.position.z = 0.06;
    const border = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 0.1), new THREE.MeshLambertMaterial({ color: 0x8a5a3b }));
    group.add(border, picture);

    function size(aspect) {
        const h = aspect > 1 ? 1.6 / aspect : 1.6;
        const w = h * aspect;
        picture.scale.set(w, h, 1);
        border.scale.set(w + 0.24, h + 0.24, 1);
    }

    if (file.kind === 'image') {
        size(1);
        new THREE.TextureLoader().load(file.src, (tex) => {
            tex.colorSpace = THREE.SRGBColorSpace;
            material.map = tex;
            material.needsUpdate = true;
            size(tex.image.width / tex.image.height);
        });
    } else if (file.kind === 'text') {
        material.map = canvasTexture(pageCanvas(file.text || '', file.name));
        size(256 / 320);
    } else {
        material.map = canvasTexture(placeholderCanvas(file.name, file.hue));
        size(32 / 24);
        const label = makeSign(file.name, 0.18);
        label.position.set(0, -1.05, 0.06);
        group.add(label);
    }
    return group;
}

function makeSign(text, height = 0.4) {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 48;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#2b1d14';
    ctx.fillRect(0, 0, c.width, c.height);
    ctx.fillStyle = '#f5d84a';
    ctx.font = 'bold 24px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text.slice(0, 18), c.width / 2, c.height / 2);
    const m = new THREE.Mesh(
        new THREE.PlaneGeometry(height * (256 / 48), height),
        new THREE.MeshBasicMaterial({ map: canvasTexture(c) }),
    );
    return m;
}

// a speaker box with the track name above it
function makeSpeaker(name) {
    const group = new THREE.Group();
    const box = new THREE.Mesh(new THREE.BoxGeometry(0.9, 1.3, 0.7), new THREE.MeshLambertMaterial({ color: 0x241c22 }));
    box.position.y = 0.65;
    const coneMat = new THREE.MeshLambertMaterial({ color: 0x6a5a70 });
    const big = new THREE.Mesh(new THREE.CircleGeometry(0.3, 12), coneMat);
    big.position.set(0, 0.5, 0.36);
    const small = new THREE.Mesh(new THREE.CircleGeometry(0.14, 10), coneMat);
    small.position.set(0, 1.0, 0.36);
    const label = makeSign(name, 0.22);
    label.position.set(0, 1.55, 0);
    group.add(box, big, small, label);
    return group;
}
