// Creative Studio: a pinboard you fill from the desk below it.
// Click a tool on the desk to pin that element to the board, drag it around with the hand,
// type into it or add pictures/files, and drag it to Toss (delete) or Archive (put away).
// The board is saved in this browser (localStorage).

const room = document.getElementById('studio-room');
const cork = document.getElementById('studio-cork');
const tools = document.getElementById('studio-tools');
const tossBin = document.getElementById('studio-toss');
const archiveBin = document.getElementById('studio-archive');
const archiveCount = document.getElementById('studio-archive-count');
const archiveList = document.getElementById('studio-archive-list');
const toast = document.getElementById('studio-toast');

const STORE_KEY = 'tawsed-creative-board-v1';

/* ---------- Pixel art (placeholder art for the tools, bins and gallery button) ---------- */

const PALETTE = {
    k: '#2b1d14', w: '#fffdf5', y: '#f5d84a', Y: '#d9b82c', g: '#7bd37b', G: '#4ea65a',
    r: '#f07a6a', R: '#c9503f', b: '#8a5a3b', l: '#d8bf94', L: '#b89b6c', p: '#9b7be0',
    B: '#5b8fe0', s: '#9aa0a6', S: '#6b7076', o: '#f2a541', d: '#4b3a2e',
};

// rows of characters -> crisp SVG; '.' is transparent
function pixelArt(rows) {
    const h = rows.length;
    const w = rows[0].length;
    let rects = '';
    rows.forEach((row, y) => {
        [...row].forEach((ch, x) => {
            if (PALETTE[ch]) rects += `<rect x="${x}" y="${y}" width="1" height="1" fill="${PALETTE[ch]}"/>`;
        });
    });
    return `<svg viewBox="0 0 ${w} ${h}" shape-rendering="crispEdges" aria-hidden="true">${rects}</svg>`;
}

const ART = {
    title: [
        '............',
        '............',
        '...kkkkkkkk.',
        '..kyyyyyyyyk',
        '.kyykkyyyyyk',
        'kyykwwkyyyyk',
        'kyykwwkyyyyk',
        '.kyykkyyyyyk',
        '..kyyyyyyyyk',
        '...kkkkkkkk.',
        '............',
        '............',
    ],
    green: [
        '.....kk.....',
        '....kRRk....',
        'kkkkkkkkkkk.',
        'kgggggggggk.',
        'kgGGGGGGggk.',
        'kgggggggggk.',
        'kgGGGGGggggk',
        'kgggggggggk.',
        'kgGGGGgggk..',
        'kgggggggk...',
        'kkkkkkkk....',
        '............',
    ],
    red: [
        '.....kk.....',
        '....kBBk....',
        'kkkkkkkkkkk.',
        'krrrrrrrrrk.',
        'krRRRRRRrrk.',
        'krrrrrrrrrk.',
        'krRRRRRrrrrk',
        'krrrrrrrrrk.',
        'krRRRRrrrk..',
        'krrrrrrrk...',
        'kkkkkkkk....',
        '............',
    ],
    napkin: [
        'kkkkkkkkkkkk',
        'kwwwwwwwwwsk',
        'kwssswwwwssk',
        'kwwwwwwwssk.',
        'kwsssswwswk.',
        'kwwwwwwwwwk.',
        'kwssswwwwwk.',
        'kwwwwwwwwwk.',
        'kwsswwwwwwk.',
        'kwwwwwwwwwk.',
        'kkkkkkkkkkk.',
        '............',
    ],
    timeline: [
        '............',
        '............',
        '............',
        '.k...k....k.',
        'kyk.kpk..kgk',
        '.k...k....k.',
        'kkkkkkkkkkkk',
        '.k...k....k.',
        '............',
        '............',
        '............',
        '............',
    ],
    calendar: [
        '..k......k..',
        'kkRkkkkkkRkk',
        'kRRRRRRRRRRk',
        'kRRRRRRRRRRk',
        'kkkkkkkkkkkk',
        'kwkwkwkwkwkk',
        'kkkkkkkkkkkk',
        'kwkwkRkwkwkk',
        'kkkkkkkkkkkk',
        'kwkwkwkwkwkk',
        'kkkkkkkkkkkk',
        '............',
    ],
    contacts: [
        '....ssss....',
        '.bbbSkkSbbb.',
        '.bwwwwwwwwb.',
        '.bwkkkkkkwb.',
        '.bwwwwwwwwb.',
        '.bwkkkkkwwb.',
        '.bwwwwwwwwb.',
        '.bwkkkkkkwb.',
        '.bwwwwwwwwb.',
        '.bwkkkwwwwb.',
        '.bbbbbbbbbb.',
        '............',
    ],
    todo: [
        '............',
        'kkkkkkkkkkkk',
        'kwwwwwwwwwwk',
        'kwkkwwssssk.',
        'kwkGwwwwwwwk',
        'kwwwwwssssk.',
        'kwkkwwwwwwwk',
        'kwkkwwssssk.',
        'kwwwwwwwwwwk',
        'kkkkkkkkkkkk',
        '............',
        '............',
    ],
    card: [
        '............',
        '............',
        'kkkkkkkkkkkk',
        'kwwwwwwwwwwk',
        'kwBBwkkkkkwk',
        'kwBBwwwwwwwk',
        'kwwwwsssswwk',
        'kwwwwsssswwk',
        'kwwwwwwwwwwk',
        'kkkkkkkkkkkk',
        '............',
        '............',
    ],
    polaroid: [
        '....kRRk....',
        '.kkkkkkkkkk.',
        '.kwwwwwwwwk.',
        '.kwBBBBBBwk.',
        '.kwBBByBBwk.',
        '.kwBGBBBBwk.',
        '.kwGGGBGGwk.',
        '.kwGGGGGGwk.',
        '.kwwwwwwwwk.',
        '.kwwwwwwwwk.',
        '.kkkkkkkkkk.',
        '............',
    ],
    folder: [
        '............',
        'kkkkk.......',
        'kooook......',
        'kkkkkkkkkkkk',
        'kowwwwwwwwok',
        'koooooooooook',
        'kooooooooook',
        'kooooooooook',
        'kooooooooook',
        'kooooooooook',
        'kkkkkkkkkkkk',
        '............',
    ].map((r) => r.slice(0, 12)),
    progress: [
        '....kkkk....',
        '....kwwk....',
        '....kwwk....',
        '....kwwk....',
        '....kwwk....',
        '....kggk....',
        '....kggk....',
        '....kggk....',
        '....kggk....',
        '....kggk....',
        '....kkkk....',
        '............',
    ],
    string: [
        '............',
        '.kk.........',
        'kRRk........',
        'kRRk........',
        '.kRk........',
        '..kRk.....kk',
        '...kRk...kRRk',
        '....kRRRRkRRk',
        '.....kkkk.kk.',
        '............',
        '............',
        '............',
    ].map((r) => r.slice(0, 12)),
    toss: [
        '..kkkkkkkkkkkk..',
        '.kssssssssssssk.',
        '.kkkkkkkkkkkkkk.',
        '..kSsSsSsSsSsk..',
        '..ksSsSsSsSsSk..',
        '..kSsSsSsSsSsk..',
        '..ksSsSsSsSsSk..',
        '...kSsSsSsSsk...',
        '...ksSsSsSsSk...',
        '...kSsSsSsSsk...',
        '...ksSsSsSsSk...',
        '....kSsSsSsk....',
        '....ksSsSsSk....',
        '....kSsSsSsk....',
        '....kkkkkkkk....',
        '................',
    ],
    archive: [
        '.kkk........kkk.',
        'kllk........klLk',
        'klllk......klllk',
        '.kllkkkkkkkkllk.',
        '..kkLLLLLLLLkk..',
        '..kLLLLLLLLLLk..',
        '..kllllllllllk..',
        '..kllllkkllllk..',
        '..kllllkkllllk..',
        '..klkkkkkkkklk..',
        '..kllllllllllk..',
        '..kllllllllllk..',
        '..kllllllllllk..',
        '..kllllllllllk..',
        '..kkkkkkkkkkkk..',
        '................',
    ],
};

/* ---------- Element types ---------- */

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

function h(tag, attrs = {}, ...children) {
    const node = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs)) {
        if (v === undefined || v === null || v === false) continue;
        if (k === 'class') node.className = v;
        else if (k === 'text') node.textContent = v;
        else if (k.startsWith('on')) node.addEventListener(k.slice(2), v);
        else node.setAttribute(k, v === true ? '' : v);
    }
    node.append(...children.flat().filter((c) => c !== null && c !== undefined));
    return node;
}

// a text field bound to item.data[key]
function field(item, key, { multiline = false, placeholder = '', cls = '' } = {}) {
    const input = h(multiline ? 'textarea' : 'input', {
        class: `pin-field ${cls}`,
        placeholder,
        'aria-label': placeholder,
        spellcheck: 'false',
    });
    if (!multiline) input.type = 'text';
    input.value = item.data[key] ?? '';
    input.addEventListener('input', () => {
        item.data[key] = input.value;
        save();
    });
    return input;
}

// Each type: label (desk button), art, width (% of the board), and build(item) -> content.
const TYPES = {
    title: {
        label: 'Title', art: 'title', width: 15,
        // a title is also a project: tie pins to it with string, then pack them all into it
        build: (item) => [field(item, 'text', { placeholder: 'Project title' }), h('div', { class: 'pin-project' })],
    },
    green: {
        label: 'Green note', art: 'green', width: 14,
        build: (item) => [field(item, 'text', { multiline: true, placeholder: 'Good idea / keep' })],
    },
    red: {
        label: 'Red note', art: 'red', width: 14,
        build: (item) => [field(item, 'text', { multiline: true, placeholder: 'Fix / drop' })],
    },
    napkin: {
        label: 'Idea napkin', art: 'napkin', width: 17,
        build: (item) => [h('h4', { text: 'Ideas' }), field(item, 'text', { multiline: true, placeholder: 'Jot ideas here' })],
    },
    timeline: {
        label: 'Timeline', art: 'timeline', width: 30,
        defaults: () => ({ title: '', steps: ['', '', '', ''] }),
        build(item) {
            const steps = item.data.steps;
            return [
                field(item, 'title', { placeholder: 'Timeline name', cls: 'pin-field--title' }),
                h('ol', { class: 'pin-timeline' }, steps.map((value, i) => {
                    const input = h('input', { type: 'text', class: 'pin-field', placeholder: `Step ${i + 1}`, 'aria-label': `Step ${i + 1}` });
                    input.value = value;
                    input.addEventListener('input', () => { steps[i] = input.value; save(); });
                    return h('li', {}, input);
                })),
            ];
        },
    },
    calendar: {
        label: 'Calendar', art: 'calendar', width: 24,
        defaults: () => {
            const now = new Date();
            return { year: now.getFullYear(), month: now.getMonth(), marks: [] };
        },
        build(item) {
            const wrap = h('div', { class: 'pin-calendar' });
            function render() {
                const { year, month } = item.data;
                const first = new Date(year, month, 1).getDay();
                const days = new Date(year, month + 1, 0).getDate();
                const step = (d) => () => {
                    const m = item.data.month + d;
                    item.data.year += Math.floor(m / 12);
                    item.data.month = ((m % 12) + 12) % 12;
                    save();
                    render();
                };
                const grid = h('div', { class: 'pin-calendar-grid' },
                    ['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((d) => h('span', { class: 'pin-calendar-dow', text: d })),
                    Array.from({ length: first }, () => h('span')),
                    Array.from({ length: days }, (_, i) => {
                        const key = `${year}-${month + 1}-${i + 1}`;
                        const marked = item.data.marks.includes(key);
                        return h('button', {
                            type: 'button',
                            class: `pin-day${marked ? ' is-marked' : ''}`,
                            'aria-pressed': String(marked),
                            text: String(i + 1),
                            onclick: () => {
                                const at = item.data.marks.indexOf(key);
                                if (at >= 0) item.data.marks.splice(at, 1);
                                else item.data.marks.push(key);
                                save();
                                render();
                            },
                        });
                    }),
                );
                wrap.replaceChildren(
                    h('div', { class: 'pin-calendar-head' },
                        h('button', { type: 'button', class: 'pin-mini', 'aria-label': 'Previous month', text: '‹', onclick: step(-1) }),
                        h('strong', { text: `${MONTHS[month]} ${year}` }),
                        h('button', { type: 'button', class: 'pin-mini', 'aria-label': 'Next month', text: '›', onclick: step(1) }),
                    ),
                    grid,
                );
            }
            render();
            return [wrap];
        },
    },
    contacts: {
        label: 'Contacts', art: 'contacts', width: 17,
        build: (item) => [h('h4', { text: 'Contacts' }), field(item, 'text', { multiline: true, placeholder: 'Name — email / phone' })],
    },
    todo: {
        label: 'To-do list', art: 'todo', width: 18,
        defaults: () => ({ title: '', items: [{ text: '', done: false }] }),
        build(item) {
            const list = h('ul', { class: 'pin-todo' });
            function row(entry, focus) {
                const check = h('input', { type: 'checkbox', 'aria-label': 'Done' });
                check.checked = entry.done;
                const text = h('input', { type: 'text', class: 'pin-field', placeholder: 'Something to do', 'aria-label': 'To-do' });
                text.value = entry.text;
                check.addEventListener('change', () => { entry.done = check.checked; li.classList.toggle('is-done', entry.done); save(); });
                text.addEventListener('input', () => { entry.text = text.value; save(); });
                text.addEventListener('keydown', (e) => {
                    if (e.key === 'Enter') {
                        e.preventDefault();
                        const next = { text: '', done: false };
                        item.data.items.splice(item.data.items.indexOf(entry) + 1, 0, next);
                        li.after(row(next, true));
                        save();
                    } else if (e.key === 'Backspace' && !text.value && item.data.items.length > 1) {
                        e.preventDefault();
                        item.data.items.splice(item.data.items.indexOf(entry), 1);
                        const prev = li.previousElementSibling || li.nextElementSibling;
                        li.remove();
                        prev?.querySelector('input[type=text]')?.focus();
                        save();
                    }
                });
                const li = h('li', { class: entry.done ? 'is-done' : '' }, check, text);
                if (focus) requestAnimationFrame(() => text.focus());
                return li;
            }
            list.append(...item.data.items.map((entry) => row(entry)));
            return [field(item, 'title', { placeholder: 'To do', cls: 'pin-field--title' }), list];
        },
    },
    card: {
        label: 'Business card', art: 'card', width: 20,
        build: (item) => [
            field(item, 'name', { placeholder: 'Your name', cls: 'pin-field--title' }),
            field(item, 'role', { placeholder: 'What you do' }),
            field(item, 'contact', { placeholder: 'Email / website' }),
        ],
    },
    polaroid: {
        label: 'Polaroid', art: 'polaroid', width: 15,
        build(item) {
            const photo = h('label', { class: 'pin-photo', title: 'Click to add a picture' });
            const input = h('input', { type: 'file', accept: 'image/*', class: 'visually-hidden' });
            function show() {
                photo.replaceChildren(input, item.data.image
                    ? h('img', { src: item.data.image, alt: item.data.caption || 'Pinned picture' })
                    : h('span', { text: '+ Add picture' }));
            }
            input.addEventListener('change', async () => {
                const file = input.files[0];
                if (!file) return;
                item.data.image = await shrinkImage(file, 600);
                show();
                save();
            });
            show();
            return [photo, field(item, 'caption', { placeholder: 'Caption' })];
        },
    },
    folder: {
        label: 'Plans & portfolio', art: 'folder', width: 20,
        defaults: () => ({ title: 'Plans & Portfolio', files: [] }),
        build(item) {
            const list = h('ul', { class: 'pin-files' });
            const input = h('input', { type: 'file', multiple: true, accept: 'image/*,audio/*,.txt,.md', class: 'visually-hidden' });
            function render() {
                const files = item.data.files;
                list.replaceChildren(...(files.length
                    ? files.map((f, i) => h('li', {},
                        h('span', { class: `pin-file-kind pin-file-kind--${f.kind}`, text: f.kind === 'image' ? 'ART' : f.kind === 'audio' ? 'MUSIC' : 'TEXT' }),
                        h('span', { class: 'pin-file-name', text: f.name }),
                        h('button', { type: 'button', class: 'pin-mini', 'aria-label': `Remove ${f.name}`, text: '×', onclick: () => { files.splice(i, 1); save(); render(); } }),
                    ))
                    : [h('li', { class: 'pin-files-empty', text: 'Holds art, music and writing' })]));
            }
            input.addEventListener('change', async () => {
                for (const file of input.files) {
                    if (file.type.startsWith('image/')) {
                        item.data.files.push({ kind: 'image', name: file.name, src: await shrinkImage(file, 1024) });
                    } else if (file.type.startsWith('audio/')) {
                        // music is too big to save in the browser: it stays until the page reloads
                        item.data.files.push({ kind: 'audio', name: file.name, src: URL.createObjectURL(file), temporary: true });
                    } else {
                        item.data.files.push({ kind: 'text', name: file.name, text: (await file.text()).slice(0, 2000) });
                    }
                }
                input.value = '';
                save();
                render();
            });
            render();
            return [
                field(item, 'title', { placeholder: 'Folder name', cls: 'pin-field--title' }),
                list,
                h('div', { class: 'pin-actions' },
                    h('label', { class: 'pin-button' }, input, 'Add files'),
                    h('button', { type: 'button', class: 'pin-button pin-button--go', text: 'Open gallery', onclick: () => openFolder(item) }),
                ),
            ];
        },
    },
    progress: {
        label: 'Goal progress', art: 'progress', width: 10,
        defaults: () => ({ goal: '', value: 30 }),
        build(item) {
            const fill = h('div', { class: 'pin-progress-fill' });
            const label = h('span', { class: 'pin-progress-value' });
            const slider = h('input', { type: 'range', min: '0', max: '100', 'aria-label': 'Progress' });
            function show() {
                fill.style.height = `${item.data.value}%`;
                label.textContent = `${item.data.value}%`;
            }
            slider.value = item.data.value;
            slider.addEventListener('input', () => { item.data.value = Number(slider.value); show(); save(); });
            show();
            return [
                field(item, 'goal', { placeholder: 'Goal' }),
                h('div', { class: 'pin-progress' }, fill),
                label,
                slider,
            ];
        },
    },
};

/* ---------- State ---------- */

// items: every pin (on the board, archived, or packed inside a project title)
// links: strings tied between two pins, { a: id, b: id }
let { items, links } = load();
let topZ = items.reduce((m, it) => Math.max(m, it.z || 0), 0);
let saveTimer = 0;

function load() {
    try {
        const raw = JSON.parse(localStorage.getItem(STORE_KEY));
        if (Array.isArray(raw)) return { items: raw.filter((it) => TYPES[it.type]), links: [] };   // older saves
        if (raw && Array.isArray(raw.items)) {
            const kept = raw.items.filter((it) => TYPES[it.type]);
            const ids = new Set(kept.map((it) => it.id));
            return { items: kept, links: (raw.links || []).filter((l) => ids.has(l.a) && ids.has(l.b)) };
        }
    } catch { /* nothing saved yet */ }
    return { items: [], links: [] };
}

function save() {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(() => {
        // music files only live for this visit, so they aren't saved
        const keep = items.map((it) => it.type !== 'folder' ? it : {
            ...it, data: { ...it.data, files: it.data.files.filter((f) => !f.temporary) },
        });
        try {
            localStorage.setItem(STORE_KEY, JSON.stringify({ items: keep, links }));
        } catch {
            say('The board is too full to save in this browser. Remove some pictures.');
        }
    }, 250);
}

function shrinkImage(file, max) {
    return new Promise((resolve) => {
        const url = URL.createObjectURL(file);
        const img = new Image();
        img.onload = () => {
            const s = Math.min(1, max / Math.max(img.width, img.height));
            const c = document.createElement('canvas');
            c.width = Math.round(img.width * s);
            c.height = Math.round(img.height * s);
            c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
            URL.revokeObjectURL(url);
            resolve(c.toDataURL('image/jpeg', 0.82));
        };
        img.onerror = () => { URL.revokeObjectURL(url); resolve(''); };
        img.src = url;
    });
}

/* ---------- Pins on the board ---------- */

function createItem(type) {
    const t = TYPES[type];
    // drop new pins in a loose cascade so they don't stack exactly on top of each other
    const n = items.filter((it) => !it.archived).length;
    const item = {
        id: `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`,
        type,
        x: 6 + ((n * 9) % 60),
        y: 8 + ((n * 13) % 50),
        z: ++topZ,
        tilt: Math.round((Math.random() - 0.5) * 6),
        data: t.defaults ? t.defaults() : {},
    };
    items.push(item);
    const node = renderItem(item);
    save();
    updateBoard();
    node.querySelector('input, textarea')?.focus({ preventScroll: true });
}

function renderItem(item) {
    const t = TYPES[item.type];
    const node = h('article', {
        class: `pin pin--${item.type}`,
        'data-id': item.id,
        'aria-label': t.label,
    }, h('span', { class: 'pin-tack', 'aria-hidden': 'true' }), ...t.build(item));
    node.style.width = `${t.width}%`;
    place(node, item);
    cork.append(node);
    if (item.type === 'title') refreshProjects();
    scheduleLinks();
    return node;
}

function place(node, item) {
    node.style.left = `${item.x}%`;
    node.style.top = `${item.y}%`;
    node.style.zIndex = item.z;
    node.style.setProperty('--tilt', `${item.tilt || 0}deg`);
    scheduleLinks();
}

const nodeOf = (item) => cork.querySelector(`[data-id="${item.id}"]`);
const onBoard = (item) => !item.archived && !item.packedIn;

// keep stacking numbers small so pins never climb above the hands
function restack() {
    items.sort((a, b) => a.z - b.z).forEach((it, i) => { it.z = i + 1; });
    topZ = items.length;
    for (const it of items) {
        const node = cork.querySelector(`[data-id="${it.id}"]`);
        if (node) node.style.zIndex = it.z;
    }
}

function updateBoard() {
    const archived = items.filter((it) => it.archived);
    archiveCount.textContent = archived.length;
    cork.classList.toggle('is-empty', !items.some(onBoard));
    if (!archiveList.hidden) renderArchive();
    refreshProjects();
    scheduleLinks();
}

function removeItem(item) {
    items = items.filter((it) => it !== item);
    nodeOf(item)?.remove();
    save();
    updateBoard();
}

/* dragging: grab a pin anywhere. Text boxes count too: a press that doesn't move puts you in
   the text box to type, a press that moves drags the pin. Buttons, checkboxes, sliders and
   file pickers keep working normally. */
const INTERACTIVE = 'button, label, select, a, audio, input[type=checkbox], input[type=range], input[type=file]';
const TEXT = 'input, textarea';
const DRAG_START = 4;   // px of movement before a press on a text box becomes a drag
let drag = null;

cork.addEventListener('pointerdown', (e) => {
    const node = e.target.closest('.pin');
    if (!node || e.button !== 0) return;
    if (connecting) {   // String tool is on: clicks pick pins to tie together
        e.preventDefault();
        pickForString(items.find((it) => it.id === node.dataset.id));
        return;
    }
    if (e.target.closest(INTERACTIVE)) return;
    const text = e.target.closest(TEXT);
    if (text && document.activeElement === text) return;   // already typing: select text instead
    const item = items.find((it) => it.id === node.dataset.id);
    const r = node.getBoundingClientRect();
    if (topZ > 1500) restack();
    drag = { node, item, text, moved: false, ox: item.x, oy: item.y, sx: e.clientX, sy: e.clientY, dx: e.clientX - r.left, dy: e.clientY - r.top, id: e.pointerId };
    item.z = ++topZ;
    node.style.zIndex = item.z;
    if (!text) startDragging();
    node.setPointerCapture(e.pointerId);
    e.preventDefault();
});

function startDragging() {
    drag.moved = true;
    drag.node.classList.add('is-dragging');
    room.classList.add('is-dragging');
    if (drag.node.contains(document.activeElement)) document.activeElement.blur();
}

cork.addEventListener('pointermove', (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    if (!drag.moved) {
        if (Math.hypot(e.clientX - drag.sx, e.clientY - drag.sy) < DRAG_START) return;
        startDragging();
    }
    const c = cork.getBoundingClientRect();
    drag.item.x = ((e.clientX - drag.dx - c.left) / c.width) * 100;
    drag.item.y = ((e.clientY - drag.dy - c.top) / c.height) * 100;
    place(drag.node, drag.item);
    tossBin.classList.toggle('is-target', over(tossBin, e));
    archiveBin.classList.toggle('is-target', over(archiveBin, e));
});

function endDrag(e) {
    if (!drag || e.pointerId !== drag.id) return;
    const { node, item, text, moved, ox, oy } = drag;
    drag = null;
    if (!moved) {
        text?.focus();   // a click on a text box: start typing there
        return;
    }
    node.classList.remove('is-dragging');
    room.classList.remove('is-dragging');
    tossBin.classList.remove('is-target');
    archiveBin.classList.remove('is-target');

    // tossed or archived pins remember where they were picked up, for Undo and Put back
    const binned = e.type === 'pointerup' && (over(tossBin, e) || over(archiveBin, e));
    if (binned) {
        item.x = ox;
        item.y = oy;
    }
    if (e.type === 'pointerup' && over(tossBin, e)) {
        toss(item);
        return;
    }
    if (e.type === 'pointerup' && over(archiveBin, e)) {
        item.archived = true;
        node.remove();
        save();
        updateBoard();
        say(`${TYPES[item.type].label} put in the archive box.`);
        return;
    }
    // keep it on the cork
    const c = cork.getBoundingClientRect();
    const w = (node.offsetWidth / c.width) * 100;
    const hgt = (node.offsetHeight / c.height) * 100;
    item.x = Math.min(Math.max(item.x, 0), Math.max(0, 100 - w));
    item.y = Math.min(Math.max(item.y, 0), Math.max(0, 100 - hgt));
    place(node, item);
    save();
}
cork.addEventListener('pointerup', endDrag);
cork.addEventListener('pointercancel', endDrag);

function over(el, e) {
    const r = el.getBoundingClientRect();
    return e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom;
}

function toss(item) {
    // tossing a packed project title puts its pins back on the board first, so nothing is lost
    if (item.type === 'title') unpackProject(item, { animate: false });
    const index = items.indexOf(item);
    const cut = links.filter((l) => l.a === item.id || l.b === item.id);
    links = links.filter((l) => !cut.includes(l));
    removeItem(item);
    say(`${TYPES[item.type].label} tossed.`, {
        label: 'Undo',
        run() {
            items.splice(index, 0, item);
            links.push(...cut);
            if (onBoard(item)) renderItem(item);
            save();
            updateBoard();
        },
    });
}

/* ---------- Bins ---------- */

let toastTimer = 0;
function say(message, action) {
    clearTimeout(toastTimer);
    toast.replaceChildren(h('span', { text: message }));
    if (action) {
        toast.append(h('button', {
            type: 'button', class: 'pin-button', text: action.label,
            onclick: () => { action.run(); toast.hidden = true; },
        }));
    }
    toast.hidden = false;
    toastTimer = setTimeout(() => { toast.hidden = true; }, 6000);
}

tossBin.addEventListener('click', () => say('Drag something from the board onto the bin to toss it.'));

archiveBin.addEventListener('click', () => {
    archiveList.hidden = !archiveList.hidden;
    archiveBin.setAttribute('aria-expanded', String(!archiveList.hidden));
    if (!archiveList.hidden) renderArchive();
});

function summary(item) {
    const d = item.data;
    return d.text || d.title || d.name || d.caption || d.goal || '';
}

function renderArchive() {
    const archived = items.filter((it) => it.archived);
    archiveList.replaceChildren(
        h('h4', { text: 'Archive box' }),
        archived.length
            ? h('ul', {}, archived.map((item) => h('li', {},
                h('span', { class: 'studio-archive-name' }, h('b', { text: TYPES[item.type].label }), ` ${summary(item).slice(0, 40)}`),
                h('button', {
                    type: 'button', class: 'pin-button', text: 'Put back',
                    onclick: () => {
                        item.archived = false;
                        item.z = ++topZ;
                        renderItem(item);
                        save();
                        updateBoard();
                    },
                }),
                h('button', { type: 'button', class: 'pin-button', text: 'Toss', onclick: () => toss(item) }),
            )))
            : h('p', { text: 'Nothing archived. Drag something from the board onto the box.' }),
    );
}

/* ---------- String: connectors between pins ---------- */

const linkLayer = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
linkLayer.setAttribute('class', 'studio-links');
cork.append(linkLayer);

let connecting = false;   // the String tool is switched on
let picked = null;        // first pin chosen for a new string
let linksRaf = 0;

function scheduleLinks() {
    if (linksRaf) return;
    linksRaf = requestAnimationFrame(() => {
        linksRaf = 0;
        drawLinks();
    });
}

// where a string ties on: the pin's thumbtack
function tackPoint(node, c) {
    const r = (node.querySelector('.pin-tack') || node).getBoundingClientRect();
    return { x: r.left + r.width / 2 - c.left, y: r.top + r.height / 2 - c.top };
}

function drawLinks() {
    const c = cork.getBoundingClientRect();
    const NS = 'http://www.w3.org/2000/svg';
    const groups = [];
    for (const link of links) {
        const a = items.find((it) => it.id === link.a);
        const b = items.find((it) => it.id === link.b);
        if (!a || !b || !onBoard(a) || !onBoard(b)) continue;
        const na = nodeOf(a);
        const nb = nodeOf(b);
        if (!na || !nb) continue;
        const p = tackPoint(na, c);
        const q = tackPoint(nb, c);
        const sag = Math.min(60, Math.hypot(q.x - p.x, q.y - p.y) * 0.15);   // yarn hangs a little
        const d = `M${p.x},${p.y} Q${(p.x + q.x) / 2},${(p.y + q.y) / 2 + sag} ${q.x},${q.y}`;
        const g = document.createElementNS(NS, 'g');
        g.setAttribute('class', 'studio-link');
        g.dataset.a = link.a;
        g.dataset.b = link.b;
        for (const cls of ['studio-link-hit', 'studio-link-shadow', 'studio-link-yarn']) {
            const path = document.createElementNS(NS, 'path');
            path.setAttribute('class', cls);
            path.setAttribute('d', d);
            g.append(path);
        }
        const title = document.createElementNS(NS, 'title');
        title.textContent = 'Click to cut this string';
        g.append(title);
        groups.push(g);
    }
    linkLayer.replaceChildren(...groups);
}
new ResizeObserver(scheduleLinks).observe(cork);

// click a string to cut it
linkLayer.addEventListener('click', (e) => {
    const g = e.target.closest('.studio-link');
    if (!g) return;
    const link = links.find((l) => l.a === g.dataset.a && l.b === g.dataset.b);
    if (!link) return;
    links = links.filter((l) => l !== link);
    save();
    updateBoard();
    say('String cut.', { label: 'Undo', run() { links.push(link); save(); updateBoard(); } });
});

// while tying string, clicks on a pin only pick it (they don't press its buttons)
cork.addEventListener('click', (e) => {
    if (connecting && e.target.closest('.pin')) {
        e.preventDefault();
        e.stopPropagation();
    }
}, true);

function setConnecting(on) {
    connecting = on;
    room.classList.toggle('is-connecting', on);
    stringTool.classList.toggle('is-on', on);
    stringTool.setAttribute('aria-pressed', String(on));
    if (picked) nodeOf(picked)?.classList.remove('is-picked');
    picked = null;
    if (on) say('Click a pin, then another pin, to tie them with string. Click String again or press Esc when done.');
    else toast.hidden = true;
}

function pickForString(item) {
    if (!picked) {
        picked = item;
        nodeOf(item)?.classList.add('is-picked');
        return;
    }
    nodeOf(picked)?.classList.remove('is-picked');
    if (picked !== item) {
        const a = picked.id;
        const b = item.id;
        const existing = links.find((l) => (l.a === a && l.b === b) || (l.a === b && l.b === a));
        if (existing) links = links.filter((l) => l !== existing);   // tying the same pair again unties it
        else links.push({ a, b });
        save();
        updateBoard();
    }
    picked = null;
}

document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && connecting) setConnecting(false);
});

/* ---------- Projects: a title packs up everything tied to it ---------- */

// Pins reachable from the title along strings. Other titles are separate projects, so the
// search stops at them.
function projectMembers(title) {
    const seen = new Set([title.id]);
    const queue = [title.id];
    const members = [];
    while (queue.length) {
        const id = queue.shift();
        for (const l of links) {
            const other = l.a === id ? l.b : l.b === id ? l.a : null;
            if (!other || seen.has(other)) continue;
            seen.add(other);
            const it = items.find((x) => x.id === other);
            if (!it || !onBoard(it) || it.type === 'title') continue;
            members.push(it);
            queue.push(other);
        }
    }
    return members;
}

const packedInto = (title) => items.filter((it) => it.packedIn === title.id);

// keep links drawn while pins fly in or out of a project
function animateLinks(ms) {
    const end = performance.now() + ms;
    (function tick() {
        drawLinks();
        if (performance.now() < end) requestAnimationFrame(tick);
    })();
}

const PACK_MS = 380;

function packProject(title) {
    const members = projectMembers(title);
    if (!members.length) return;
    const tNode = nodeOf(title);
    const tr = tNode.getBoundingClientRect();
    for (const it of members) {
        const node = nodeOf(it);
        it.packedIn = title.id;
        if (!node) continue;
        const r = node.getBoundingClientRect();
        node.style.setProperty('--to-x', `${tr.left + tr.width / 2 - (r.left + r.width / 2)}px`);
        node.style.setProperty('--to-y', `${tr.top + tr.height / 2 - (r.top + r.height / 2)}px`);
        node.classList.add('is-packing', 'is-packed-away');
        setTimeout(() => node.remove(), PACK_MS);
    }
    animateLinks(PACK_MS);
    setTimeout(() => { save(); updateBoard(); }, PACK_MS + 20);
    say(`${members.length} ${members.length === 1 ? 'pin' : 'pins'} packed into "${title.data.text || 'Project'}".`);
}

function unpackProject(title, { animate = true } = {}) {
    const members = packedInto(title);
    const tNode = nodeOf(title);
    const tr = tNode?.getBoundingClientRect();
    for (const it of members) {
        it.packedIn = null;
        it.z = ++topZ;
        if (!onBoard(it)) continue;
        const node = renderItem(it);
        if (!animate || !tr) continue;
        // start shrunk on the title, then grow back out to where it was
        const r = node.getBoundingClientRect();
        node.style.setProperty('--to-x', `${tr.left + tr.width / 2 - (r.left + r.width / 2)}px`);
        node.style.setProperty('--to-y', `${tr.top + tr.height / 2 - (r.top + r.height / 2)}px`);
        node.classList.add('is-packed-away');
        void node.offsetWidth;
        node.classList.add('is-packing');
        node.classList.remove('is-packed-away');
        setTimeout(() => node.classList.remove('is-packing'), PACK_MS);
    }
    if (animate) animateLinks(PACK_MS);
    save();
    updateBoard();
}

// the controls on each title pin: pack up what's tied to it, or unpack it again
function refreshProjects() {
    for (const title of items) {
        if (title.type !== 'title') continue;
        const node = nodeOf(title);
        const box = node?.querySelector('.pin-project');
        if (!box) continue;
        const packed = packedInto(title).length;
        const loose = packed ? 0 : projectMembers(title).length;
        node.classList.toggle('is-project-packed', packed > 0);
        if (packed) {
            box.replaceChildren(
                h('span', { class: 'pin-project-count', text: `${packed} packed` }),
                h('button', { type: 'button', class: 'pin-button', text: 'Unpack', onclick: () => unpackProject(title) }),
            );
        } else if (loose) {
            box.replaceChildren(
                h('button', { type: 'button', class: 'pin-button', text: `Pack up (${loose})`, title: 'Shrink this project into its title', onclick: () => packProject(title) }),
            );
        } else {
            box.replaceChildren();
        }
    }
}

/* ---------- Desk tools ---------- */

for (const [type, t] of Object.entries(TYPES)) {
    const btn = h('button', { type: 'button', class: 'studio-tool', title: `Pin a ${t.label.toLowerCase()} to the board` });
    btn.innerHTML = pixelArt(ART[t.art]);
    btn.append(h('span', { text: t.label }));
    btn.addEventListener('click', () => createItem(type));
    tools.append(btn);
}

// the String tool switches "tie mode" on and off
const stringTool = h('button', { type: 'button', class: 'studio-tool studio-tool--string', 'aria-pressed': 'false', title: 'Tie pins together with string' });
stringTool.innerHTML = pixelArt(ART.string);
stringTool.append(h('span', { text: 'String' }));
stringTool.addEventListener('click', () => setConnecting(!connecting));
tools.append(stringTool);
for (const el of document.querySelectorAll('.studio-bin-art')) el.innerHTML = pixelArt(ART[el.dataset.art]);

/* ---------- Folder -> 3D gallery ---------- */

// The gallery lives in creativeGallery.js. To remove it, delete that file: folders then
// just show a message instead.
async function openFolder(item) {
    try {
        const { openGallery } = await import('./creativeGallery.js');
        openGallery({ title: item.data.title || 'Portfolio', files: item.data.files });
    } catch (err) {
        console.warn('Gallery unavailable:', err);
        say('The 3D gallery is not available right now.');
    }
}

/* ---------- The hands ---------- */
// Sprite sheet images/creative/hands.png: four 128px frames.
// 0 = right hand grabbing, 1 = right hand open, 2 = left hand grabbing, 3 = left hand open.
// The hand on the cursor's side follows it (palm on the cursor); the other one rests in its corner.

const SPRITE = 128;
const HANDS = {
    left: { open: 3, grab: 2, palm: [27, 92], armEnd: [10, 124], corner: 'left' },
    right: { open: 1, grab: 0, palm: [100, 92], armEnd: [118, 124], corner: 'right' },
};
const ARM_WIDTH = 19;   // sprite pixels

const svgNS = 'http://www.w3.org/2000/svg';
const arms = document.createElementNS(svgNS, 'svg');
arms.setAttribute('class', 'studio-arms');
arms.setAttribute('aria-hidden', 'true');
room.append(arms);

for (const [side, hand] of Object.entries(HANDS)) {
    hand.el = h('div', { class: `studio-hand studio-hand--${side}`, 'aria-hidden': 'true' });
    room.append(hand.el);
    hand.outline = document.createElementNS(svgNS, 'line');
    hand.fill = document.createElementNS(svgNS, 'line');
    hand.outline.setAttribute('class', 'studio-arm-outline');
    hand.fill.setAttribute('class', 'studio-arm-fill');
    arms.append(hand.outline, hand.fill);
    hand.frame = -1;
}

let pointer = null;   // {x, y} in room pixels, or null when outside

function setFrame(hand, frame) {
    if (hand.frame === frame) return;
    hand.frame = frame;
    hand.el.style.backgroundPosition = `${(frame / 3) * 100}% 0`;
}

function drawHands(target) {
    const W = room.clientWidth;
    const H = room.clientHeight;
    // the hands rest at the bottom corners of the part of the studio you can see, so they stay on screen
    const r = room.getBoundingClientRect();
    const bottom = Math.max(0, Math.min(H, window.innerHeight - r.top));
    const size = Math.round(Math.min(Math.max(W * 0.27, 160), 340));
    const k = size / SPRITE;
    const active = pointer ? (pointer.x < W / 2 ? 'left' : 'right') : null;
    const busy = !!drag || !!(target && target.closest('.pin, .studio-tool, .studio-bin, .studio-link'));

    for (const [side, hand] of Object.entries(HANDS)) {
        const following = side === active;
        let x;
        let y;
        if (following) {
            x = pointer.x - hand.palm[0] * k;
            y = pointer.y - hand.palm[1] * k;
        } else {
            x = side === 'left' ? 0 : W - size;
            y = bottom - size;
        }
        hand.el.style.width = `${size}px`;
        hand.el.style.height = `${size}px`;
        hand.el.style.transform = `translate(${x}px, ${y}px)`;
        setFrame(hand, following && busy ? hand.grab : hand.open);
        hand.el.classList.toggle('is-see-through', following && busy);

        // the arm: from the end of the sprite's forearm down to the bottom corner of the room
        const ax = x + hand.armEnd[0] * k;
        const ay = y + hand.armEnd[1] * k;
        const cx = side === 'left' ? -size * 0.1 : W + size * 0.1;
        const cy = bottom + size * 0.3;
        const show = following && ay < bottom;
        for (const line of [hand.outline, hand.fill]) {
            line.setAttribute('x1', ax);
            line.setAttribute('y1', ay);
            line.setAttribute('x2', show ? cx : ax);
            line.setAttribute('y2', show ? cy : ay);
        }
        hand.fill.setAttribute('stroke-width', ARM_WIDTH * k);
        hand.outline.setAttribute('stroke-width', (ARM_WIDTH + 2) * k);
        arms.classList.toggle(`is-see-through-${side}`, following && busy);
    }
}

let lastTarget = null;
let raf = 0;
function schedule() {
    if (raf) return;
    raf = requestAnimationFrame(() => {
        raf = 0;
        drawHands(lastTarget);
    });
}

room.addEventListener('pointermove', (e) => {
    const r = room.getBoundingClientRect();
    pointer = { x: e.clientX - r.left, y: e.clientY - r.top };
    lastTarget = e.target;
    schedule();
});
room.addEventListener('pointerleave', () => {
    if (drag) return;
    pointer = null;
    lastTarget = null;
    schedule();
});
new ResizeObserver(schedule).observe(room);
window.addEventListener('scroll', schedule, { passive: true });

/* ---------- Start ---------- */

for (const item of items) if (onBoard(item)) renderItem(item);
updateBoard();
drawHands(null);
