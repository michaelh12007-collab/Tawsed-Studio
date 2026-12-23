// Draws the pixel scenery of the Video Game section. Everything here works in art pixels;
// the canvases are scaled up in CSS without smoothing.

const noise = (n) => {
    const v = Math.sin(n * 127.1 + 311.7) * 43758.5453;
    return v - Math.floor(v);
};

// height (0-1) of the hills at x for each shape
const SHAPES = {
    mountains(x) {
        const peak = (size, offset) => {
            const i = Math.floor((x + offset) / size);
            const t = (x + offset) / size - i;
            return (1 - Math.abs(t * 2 - 1)) * (0.55 + 0.45 * noise(i + size));
        };
        return 0.3 + 0.7 * Math.max(peak(62, 0), peak(41, 17));
    },
    spikes(x) {
        const i = Math.floor(x / 19);
        const t = x / 19 - i;
        return 0.15 + Math.pow(1 - Math.abs(t * 2 - 1), 1.8) * (0.3 + 0.55 * noise(i));
    },
    dunes: (x) => 0.45 + 0.25 * Math.sin(x / 23) + 0.15 * Math.sin(x / 11 + 2),
    city(x) {
        const i = Math.floor(x / 11);
        return 0.2 + 0.7 * noise(i);
    },
};

function disc(ctx, cx, cy, r) {
    for (let y = -r; y <= r; y++) {
        const w = Math.round(Math.sqrt(r * r - y * y + r * 0.8));
        ctx.fillRect(cx - w, cy + y, w * 2 + 1, 1);
    }
}

// flat-bottomed puffy cloud, x/y is the middle of its base
export function drawCloud(ctx, x, y, s, colour) {
    ctx.save();
    ctx.beginPath();
    ctx.rect(x - s * 4, y - s * 4, s * 8, s * 4);
    ctx.clip();
    ctx.fillStyle = colour;
    disc(ctx, x - Math.round(s * 1.7), y - 1, Math.round(s * 0.9));
    disc(ctx, x - Math.round(s * 0.4), y - Math.round(s * 0.7), Math.round(s * 1.3));
    disc(ctx, x + Math.round(s * 1.3), y - 1, Math.round(s * 1.2));
    ctx.restore();
}

export function drawSky(ctx, w, h, theme) {
    const [top, middle, low] = theme.sky;
    const a = Math.round(h * 0.34);
    const b = Math.round(h * 0.6);
    ctx.fillStyle = top;
    ctx.fillRect(0, 0, w, a);
    ctx.fillStyle = middle;
    ctx.fillRect(0, a, w, b - a);
    ctx.fillStyle = low;
    ctx.fillRect(0, b, w, h - b);
    // two checkered rows soften each step
    for (const [y, upper, lower] of [[a, top, middle], [b, middle, low]]) {
        for (let x = 0; x < w; x += 2) {
            ctx.fillStyle = upper;
            ctx.fillRect(x, y, 1, 1);
            ctx.fillStyle = lower;
            ctx.fillRect(x, y - 1, 1, 1);
        }
    }
    if (!theme.stars) return;
    ctx.fillStyle = '#ffffff';
    for (let i = 0; i < (w * h) / 260; i++) ctx.fillRect(Math.floor(noise(i) * w), Math.floor(noise(i + 900) * h * 0.55), 1, 1);
}

// the whole backdrop; `cliff` is how tall the ledge in the bottom right corner is (0 for none)
export function drawScenery(ctx, w, h, theme, cliff = 0) {
    drawSky(ctx, w, h, theme);
    const cloud = Math.max(2, Math.round(Math.min(w, h) / 22));
    drawCloud(ctx, Math.round(w * 0.12), Math.round(h * 0.17), cloud, theme.cloud);
    drawCloud(ctx, Math.round(w * 0.87), Math.round(h * 0.13), Math.round(cloud * 1.5), theme.cloud);
    drawCloud(ctx, Math.round(w * 0.64), Math.round(h * 0.47), cloud, theme.cloud);

    const ridge = SHAPES[theme.shape] || SHAPES.mountains;
    const tall = h * 0.36;
    const base = Math.round(h * 0.84);
    for (let x = 0; x < w; x++) {
        const top = Math.round(base - ridge(x) * tall);
        ctx.fillStyle = theme.far;
        ctx.fillRect(x, top, 1, h - top);
        if (!theme.cap) continue;
        ctx.fillStyle = theme.cap;
        if (theme.shape === 'city') {   // lit windows
            for (let y = top + 3; y < base; y += 4) if (x % 11 % 3 === 1 && noise(x * 7 + y) > 0.55) ctx.fillRect(x, y, 1, 2);
        } else {
            const snow = Math.round(base - tall * 0.74) + (noise(x) > 0.5 ? 1 : 0) - top;
            if (snow > 0) ctx.fillRect(x, top, 1, snow);
        }
    }

    ctx.fillStyle = theme.near;
    for (let x = 0; x < w; x++) {
        const top = Math.round(h * 0.88 + Math.sin(x / 17) * h * 0.02 + Math.sin(x / 7) * h * 0.008);
        ctx.fillRect(x, top, 1, h - top);
    }

    if (!cliff) return;
    // a stepped cliff climbing to the ledge the tree stands on
    for (let x = Math.max(0, w - 46); x < w; x++) {
        const t = Math.min(1, (x - (w - 46)) / 26);
        const top = h - Math.round((Math.floor(t * 6) / 6) * cliff + noise(Math.floor(x / 3)) * 2 * (1 - t));
        ctx.fillStyle = theme.soil;
        ctx.fillRect(x, top, 1, h - top);
        ctx.fillStyle = theme.near;
        ctx.fillRect(x, top, 1, 2 + Math.round(noise(x) * 2));
    }
}

// a little planet in the colours of its game
export function drawPlanet(ctx, size, theme, seed) {
    const r = (size - 1) / 2;
    ctx.clearRect(0, 0, size, size);
    ctx.fillStyle = theme.sky[1];
    disc(ctx, r, r, r);
    ctx.globalCompositeOperation = 'source-atop';
    ctx.fillStyle = theme.near;
    for (let i = 0; i < 4; i++) disc(ctx, Math.floor(noise(seed + i) * size), Math.floor(noise(seed + i + 40) * size), Math.max(1, Math.round(size / 6)));
    ctx.fillStyle = 'rgba(0, 0, 0, 0.25)';   // shaded side
    for (let y = 0; y < size; y++) ctx.fillRect(Math.round(r + Math.sqrt(Math.max(0, r * r - (y - r) ** 2)) * 0.55), y, size, 1);
    ctx.globalCompositeOperation = 'source-over';
}

const TREE_LEAVES = { '95,228,78': 0, '23,206,0': 1, '12,107,0': 2 };   // light, middle and dark in tree.png

export function drawTree(ctx, img, leaves) {
    const { width, height } = ctx.canvas;
    ctx.clearRect(0, 0, width, height);
    ctx.drawImage(img, 0, 0, width, height);
    if (!leaves) return;
    const pixels = ctx.getImageData(0, 0, width, height);
    const d = pixels.data;
    const rgb = leaves.map((hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)));
    for (let i = 0; i < d.length; i += 4) {
        const swap = rgb[TREE_LEAVES[`${d[i]},${d[i + 1]},${d[i + 2]}`]];
        if (swap) [d[i], d[i + 1], d[i + 2]] = swap;
    }
    ctx.putImageData(pixels, 0, 0);
}
