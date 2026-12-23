// Video Game section: the Earth and its moons each hold a game. Hovering one shows its sign and
// changes the background and the tree to match; clicking takes you to the game.
// The games are listed in games.js and the scenery is drawn by gameScenery.js.
import { games } from './games.js';
import { drawScenery, drawCloud, drawPlanet, drawTree } from './gameScenery.js';

const $ = (id) => document.getElementById(id);
const scene = $('game-scene');
const earth = $('game-earth');
const sign = $('game-sign');
const board = $('game-board');
const tree = $('game-tree');
const orbits = $('game-orbits');
const pointerLine = $('game-pointer');
const skies = [...scene.querySelectorAll('.game-sky')];
const clouds = [...scene.querySelectorAll('.game-cloud')];
const SVG = 'http://www.w3.org/2000/svg';
const MOONS = { 'moon-top': 11, 'moon-bottom': 15 };   // sizes in art pixels

const make = (tag, className, text) => {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text) node.textContent = text;
    return node;
};

const loadImage = (src) => new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
});
const pictures = new Map();   // each picture is only loaded once
const picture = (src) => {
    if (!pictures.has(src)) pictures.set(src, loadImage(src));
    return pictures.get(src);
};

/* ---------- Planets and board slots ---------- */

const spots = [];   // every button that stands for a game: { node, game, planet }

// once a sign is showing, brushing past another planet on the way to the sign shouldn't change it
const HOVER_MS = 150;
let hoverTimer = 0;

function addSpot(node, game, planet) {
    spots.push({ node, game, planet });
    node.setAttribute('aria-label', `${game.title}${game.free ? ', free to play' : ''}`);
    let wasPicked = false;
    node.addEventListener('pointerenter', (e) => {
        if (e.pointerType !== 'mouse') return;
        clearTimeout(hoverTimer);
        hoverTimer = setTimeout(() => pick(game, planet), picked ? HOVER_MS : 0);
    });
    node.addEventListener('pointerleave', () => clearTimeout(hoverTimer));
    node.addEventListener('focus', () => pick(game, planet));
    // a mouse has already picked the game by hovering, so its click goes straight there;
    // on a touch screen the first tap shows the sign and the second one goes
    node.addEventListener('pointerdown', () => { wasPicked = picked?.game === game; });
    node.addEventListener('click', (e) => {
        const go = e.detail === 0 || wasPicked;
        pick(game, planet);
        if (go && game.url) window.location.href = game.url;
    });
}

const byPlace = (place) => games.find((g) => g.place === place);
const main = byPlace('earth') || games[0];
addSpot(earth, main, earth);

for (const [place, size] of Object.entries(MOONS)) {
    const game = byPlace(place);
    if (!game) continue;
    const moon = make('button', `game-moon game-${place}`);
    moon.type = 'button';
    moon.dataset.size = size;
    const canvas = make('canvas');
    canvas.width = canvas.height = size;
    drawPlanet(canvas.getContext('2d'), size, game.theme, size);
    moon.append(canvas);
    if (game.free) moon.append(make('span', 'game-moon-label', 'Free to play'));
    scene.append(moon);
    addSpot(moon, game, moon);
}

// a game's picture: its screenshot, or a small view of its scenery
function preview(game) {
    const canvas = make('canvas', 'game-preview');
    canvas.width = 80;
    canvas.height = 45;
    drawScenery(canvas.getContext('2d'), 80, 45, game.theme);
    if (game.image) {
        picture(game.image).then((img) => {
            if (!img) return;
            img.alt = '';
            const shot = img.cloneNode();
            shot.className = 'game-preview game-preview--photo';
            canvas.replaceWith(shot);
        });
    }
    return canvas;
}

games.slice(0, 6).forEach((game) => {
    const slot = make('button', 'game-slot');
    slot.type = 'button';
    slot.append(preview(game));
    board.append(slot);
    // games without a planet of their own land on the Earth
    addSpot(slot, game, spots.find((s) => s.game === game)?.planet || earth);
});

/* ---------- Picking a game ---------- */

let picked = null;   // { game, planet } once something has been hovered
let skyIndex = 0;
let paint = 0;

function pick(game, planet) {
    if (picked?.game === game) return;
    picked = { game, planet };
    for (const s of spots) s.node.classList.toggle('is-picked', s.game === game);

    const body = make(game.url ? 'a' : 'div', 'game-sign-body');
    if (game.url) body.href = game.url;
    if (game.free) body.append(make('span', 'game-tag', 'Free to play'));
    body.append(preview(game), make('strong', 'game-sign-title', game.title));
    if (game.text) body.append(make('span', 'game-sign-text', game.text));
    body.append(make('span', 'game-sign-go', game.url ? 'Play' : 'Coming soon'));
    sign.replaceChildren(body);
    scene.classList.add('has-sign');
    paintTheme(game.theme);
    drawPointer();
}

async function paintTheme(theme) {
    const turn = ++paint;
    const [backdrop, treeImage] = await Promise.all([
        theme.background ? picture(theme.background) : null,
        picture(theme.tree || 'images/game/tree.png'),
    ]);
    if (turn !== paint) return;   // another game was picked while the pictures loaded

    skyIndex = 1 - skyIndex;
    const sky = skies[skyIndex];
    const { cols, rows } = art;
    sky.width = cols;
    sky.height = rows;
    const ctx = sky.getContext('2d');
    if (backdrop) {
        const s = Math.max(cols / backdrop.width, rows / backdrop.height);
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(backdrop, (cols - backdrop.width * s) / 2, (rows - backdrop.height * s) / 2, backdrop.width * s, backdrop.height * s);
    } else {
        drawScenery(ctx, cols, rows, theme, art.cliff);
    }
    skies.forEach((s, i) => s.classList.toggle('is-on', i === skyIndex));

    if (treeImage) drawTree(tree.getContext('2d', { willReadFrequently: true }), treeImage, theme.tree ? null : theme.leaves);
    for (const c of clouds) {
        const cloud = c.getContext('2d');
        cloud.clearRect(0, 0, c.width, c.height);
        drawCloud(cloud, Math.round(c.width / 2), c.height, 5, theme.cloud);
    }
}

/* ---------- Layout ---------- */

const art = { px: 6, cols: 0, rows: 0, cliff: 0 };   // px = screen size of one art pixel
let geo = null;

function layout() {
    const w = scene.clientWidth;
    const h = scene.clientHeight;
    const phone = w < 700;
    art.px = phone ? 4 : 6;
    art.cols = Math.ceil(w / art.px);
    art.rows = Math.ceil(h / art.px);
    art.cliff = 12;
    const e = phone ? 6 : Math.max(8, Math.min(13, Math.round(w / 105)));   // one Earth pixel
    const r = e * 10.5;
    geo = { cx: Math.round(w * 0.42), cy: Math.round(h * (phone ? 0.58 : 0.6)), r, inner: [r * 2.3, r * (phone ? 1.65 : 1.42)], outer: [r * 3.6, r * (phone ? 2.1 : 1.95)] };

    scene.style.setProperty('--px', `${art.px}px`);
    scene.style.setProperty('--e', `${e}px`);
    scene.style.setProperty('--cliff', `${art.cliff * art.px}px`);
    scene.style.setProperty('--cx', `${geo.cx}px`);
    scene.style.setProperty('--cy', `${geo.cy}px`);

    // the moons sit in gaps in the orbits, as angles measured from the bottom of the ring
    const at = ([rx, ry], angle) => ({ x: geo.cx + Math.sin(angle) * rx, y: geo.cy + Math.cos(angle) * ry });
    const topAngle = Math.PI + (phone ? 0.75 : -0.12);   // off to the left on phones, clear of the sign's line
    const top = at(geo.inner, topAngle);
    const bottom = at(geo.outer, -0.1);
    for (const [name, p] of [['moon-top', top], ['moon-bottom', bottom]]) {
        const moon = scene.querySelector(`.game-${name}`);
        if (!moon) continue;
        moon.style.left = `${p.x}px`;
        moon.style.top = `${p.y}px`;
    }
    const arc = (ring, from, to) => {
        const a = at(ring, from);
        const b = at(ring, to);
        return `M${a.x},${a.y} A${ring[0]},${ring[1]} 0 ${to - from > Math.PI ? 1 : 0} 0 ${b.x},${b.y}`;
    };
    const topGap = (MOONS['moon-top'] / 2 + 3) * art.px / geo.inner[0];
    const bottomGap = (MOONS['moon-bottom'] / 2 + 3) * art.px / geo.outer[0];
    orbits.querySelector('path').setAttribute('d', [
        arc(geo.inner, topAngle - 2 * Math.PI + topGap, topAngle - topGap),
        arc(geo.outer, -1.35, -0.1 - bottomGap),
        arc(geo.outer, -0.1 + bottomGap, 1.1),
    ].join(' '));
    drawPointer();
}

// the line from the sign to the planet it belongs to
function drawPointer() {
    if (!picked) return;
    const s = scene.getBoundingClientRect();
    const from = sign.getBoundingClientRect();
    const to = (picked.planet === earth ? earth : picked.planet.querySelector('canvas')).getBoundingClientRect();
    const x = to.left + to.width / 2 - s.left;
    const y = to.top + to.height / 2 - s.top;
    const sx = Math.min(Math.max(x, from.left - s.left + 6), from.right - s.left - 6);
    const sy = Math.min(Math.max(y, from.top - s.top + 6), from.bottom - s.top - 6);
    const gap = Math.hypot(sx - x, sy - y) || 1;
    const edge = to.width * 0.46;
    pointerLine.replaceChildren(...['game-pointer-edge', 'game-pointer-fill'].map((cls) => {
        const line = document.createElementNS(SVG, 'line');
        line.setAttribute('class', cls);
        line.setAttribute('x1', sx);
        line.setAttribute('y1', sy);
        line.setAttribute('x2', x + ((sx - x) / gap) * edge);
        line.setAttribute('y2', y + ((sy - y) / gap) * edge);
        return line;
    }));
}

for (const c of clouds) {
    c.width = 34;
    c.height = 14;
}
layout();
paintTheme(main.theme);

let size = `${scene.clientWidth}x${scene.clientHeight}`;
new ResizeObserver(() => {
    const now = `${scene.clientWidth}x${scene.clientHeight}`;
    if (now === size) return;
    size = now;
    layout();
    paintTheme((picked?.game || main).theme);
}).observe(scene);
new ResizeObserver(drawPointer).observe(sign);
