// Comics section: the looping book sprite expands into a comic you can flip through.
// The pages themselves are listed in comicPages.js.
import { comic } from './comicPages.js';

const opener = document.getElementById('comic-open');
const reader = document.getElementById('comic-reader');
const zoom = document.getElementById('comic-zoom');
const book = document.getElementById('comic-book');
const counter = document.getElementById('comic-counter');
const prevButton = document.getElementById('comic-prev');
const nextButton = document.getElementById('comic-next');

const ZOOM_MS = 450;
const onePage = window.matchMedia('(max-width: 700px)');   // phones show one page at a time
const calm = window.matchMedia('(prefers-reduced-motion: reduce)');

/* ---------- Pages ---------- */

// Every printed side in order. Side 0 is the front cover, odd sides land on the left,
// even sides on the right, and each leaf of paper is a pair: (0,1), (2,3), (4,5)...
const sides = [
    { ...comic.cover, kind: 'cover', label: 'Cover', text: comic.title },
    { kind: 'blank' },
    ...comic.pages.map((page, i) => ({ ...page, kind: 'page', number: i + 1, label: `Page ${i + 1}` })),
];
if (sides.length % 2) sides.push({ kind: 'blank' });
sides.push({ kind: 'blank' }, { ...comic.backCover, kind: 'cover', label: 'Back cover', text: 'The end' });

const PANELS = 4;   // how many different placeholder panel layouts the stylesheet has

function placeholder(side) {
    const box = document.createElement('div');
    if (side.kind === 'cover') {
        box.className = 'comic-cover-art';
        box.textContent = side.text;
        return box;
    }
    box.className = `comic-panels comic-panels--${side.number % PANELS}`;
    for (let i = 0; i < 4; i++) box.append(document.createElement('span'));
    return box;
}

function buildSide(side, face) {
    const node = document.createElement('div');
    node.className = `comic-side comic-side--${face} comic-side--${side.kind}`;
    if (side.kind === 'blank') return node;
    if (side.image) {
        const img = document.createElement('img');
        img.src = side.image;
        img.alt = side.alt || side.label;
        img.draggable = false;
        img.addEventListener('error', () => img.replaceWith(placeholder(side)));
        node.append(img);
    } else {
        node.append(placeholder(side));
    }
    if (side.number) {
        const number = document.createElement('span');
        number.className = 'comic-page-number';
        number.textContent = side.number;
        node.append(number);
    }
    return node;
}

const leaves = [];
for (let i = 0; i < sides.length; i += 2) {
    const leaf = document.createElement('div');
    leaf.className = 'comic-leaf';
    sides[i].node = buildSide(sides[i], 'front');
    sides[i + 1].node = buildSide(sides[i + 1], 'back');
    leaf.append(sides[i].node, sides[i + 1].node);
    book.append(leaf);
    leaves.push(leaf);
}

/* ---------- Turning ---------- */

const LAST = sides.length - 1;
let current = 0;   // the side being read (on a wide screen, either side of the open spread)

// the sides on show: one on a phone, otherwise the two facing pages
function visibleSides() {
    if (onePage.matches) return [current];
    const right = Math.ceil(current / 2) * 2;
    return [right - 1, right].filter((s) => s >= 0 && s <= LAST);
}

function neighbour(step) {
    let s;
    if (onePage.matches) {
        s = current + step;
        while (sides[s]?.kind === 'blank') s += step;   // no need to stop on empty paper
    } else {
        s = (Math.ceil(current / 2) + step) * 2;
        if (s === LAST + 1) s = LAST;                   // fully turned: only the back cover is left
    }
    return s >= 0 && s <= LAST ? s : null;
}

function show(side) {
    current = side;
    const turned = Math.ceil(side / 2);
    leaves.forEach((leaf, i) => {
        const isTurned = i < turned;
        leaf.classList.toggle('is-turned', isTurned);
        // stack the paper: the leaf nearest the reader is on top on both sides of the spine
        leaf.style.setProperty('--depth', `${isTurned ? i : leaves.length - i}px`);
    });

    // centre whatever is on show: a closed book or a single page is half as wide as a spread
    const single = onePage.matches || turned === 0 || turned === leaves.length;
    book.style.setProperty('--shift', single ? (side % 2 ? '25%' : '-25%') : '0%');

    const shown = visibleSides();
    sides.forEach((s, i) => s.node.setAttribute('aria-hidden', String(!shown.includes(i))));
    const numbers = shown.map((i) => sides[i].number).filter(Boolean);
    counter.textContent = numbers.length
        ? `${numbers.length > 1 ? 'Pages' : 'Page'} ${numbers.join('–')} of ${comic.pages.length}`
        : shown.map((i) => sides[i].label).find(Boolean) || '';
    prevButton.disabled = neighbour(-1) === null;
    nextButton.disabled = neighbour(1) === null;
}

function turn(step) {
    const side = neighbour(step);
    if (side === null || closing) return;
    clearTimeout(openTimer);
    show(side);
}

/* ---------- Opening and closing ---------- */

let closing = false;
let openTimer = 0;

// where the big closed book has to be to sit exactly on the little sprite
function spriteTransform() {
    const from = opener.getBoundingClientRect();
    const to = zoom.getBoundingClientRect();
    const x = from.left + from.width * 0.52 - (to.left + to.width / 2);
    const y = from.top + from.height * 0.39 - (to.top + to.height / 2);
    return `translate(${x}px, ${y}px) scale(${from.width / to.width})`;
}

function animateZoom(frames) {
    const ms = calm.matches ? 0 : ZOOM_MS;
    return zoom.animate(frames.map((transform) => ({ transform })), { duration: ms, easing: 'steps(12, end)', fill: 'backwards' });
}

function openBook() {
    if (reader.open) return;
    closing = false;
    show(0);
    reader.showModal();
    animateZoom([spriteTransform(), 'none']);
    openTimer = setTimeout(() => show(2), calm.matches ? 0 : ZOOM_MS + 100);   // then open to page 1
}

function closeBook() {
    if (closing || !reader.open) return;
    closing = true;
    clearTimeout(openTimer);
    show(0);
    reader.classList.add('is-closing');
    animateZoom(['none', spriteTransform()]).onfinish = () => reader.close();
}

reader.addEventListener('close', () => {
    clearTimeout(openTimer);
    closing = false;
    reader.classList.remove('is-closing');
});
reader.addEventListener('cancel', (e) => {   // Esc
    e.preventDefault();
    closeBook();
});

opener.addEventListener('click', openBook);
document.getElementById('comic-close').addEventListener('click', closeBook);
prevButton.addEventListener('click', () => turn(-1));
nextButton.addEventListener('click', () => turn(1));

reader.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowRight') turn(1);
    else if (e.key === 'ArrowLeft') turn(-1);
    else return;
    e.preventDefault();
});

// click the right side of the book to go on and the left side to go back, or swipe;
// a click on the dark area around the book closes it
let press = null;
reader.addEventListener('pointerdown', (e) => {
    press = e.target.closest('button') ? null : { x: e.clientX, onBook: book.contains(e.target) };
});
reader.addEventListener('pointercancel', () => { press = null; });
reader.addEventListener('pointerup', (e) => {
    if (!press) return;
    const { x, onBook } = press;
    const moved = e.clientX - x;
    press = null;
    if (Math.abs(moved) > 40) turn(moved < 0 ? 1 : -1);
    else if (onBook) turn(e.clientX > window.innerWidth / 2 ? 1 : -1);
    else closeBook();
});

onePage.addEventListener('change', () => show(current));
show(0);
