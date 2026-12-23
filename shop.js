// Shop section: token packs on the left of the notebook page, the shirt fitting on the right.
// The packs and shirts are listed in shopItems.js; the 3D character is in shopCharacter.js.
import { packs, shirts } from './shopItems.js';

const packList = document.getElementById('shop-packs');
const form = document.getElementById('shop-tokens');
const status = document.getElementById('shop-status');
const shirtList = document.getElementById('shop-shirts');
const stage = document.getElementById('shop-stage');

const make = (tag, className, text) => {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text) node.textContent = text;
    return node;
};

/* ---------- Token packs ---------- */

// handwriting is stored at half the size it is shown
function handwriting(src, className) {
    const img = make('img', className);
    img.addEventListener('load', () => { img.style.width = `calc(${img.naturalWidth}px * var(--pen))`; });
    img.src = src;
    img.alt = '';
    return img;
}

let chosen = 0;

const rows = packs.map((pack, i) => {
    const row = make('label', 'shop-pack');
    row.style.setProperty('--row', i);
    const radio = make('input', 'shop-pack-radio');
    radio.type = 'radio';
    radio.name = 'pack';
    radio.checked = i === chosen;
    radio.setAttribute('aria-label', `$${pack.price}${pack.tokens ? ` for ${pack.tokens} tokens` : ''}`);
    radio.addEventListener('change', () => choose(i));

    const bar = make('span', 'shop-pack-bar');
    bar.append(pack.art ? handwriting(pack.art, 'shop-pack-price') : make('span', 'shop-pack-price', `$${pack.price}`));
    if (pack.tokens) bar.append(make('span', 'shop-pack-tokens', `${pack.tokens} tokens`));
    row.append(radio, bar);
    if (pack.letter) row.append(handwriting(pack.letter, 'shop-pack-letter'));
    packList.append(row);
    return row;
});

// the bigger the pack, the more of THANK lights up
function choose(i) {
    chosen = i;
    rows.forEach((row, n) => {
        row.classList.toggle('is-chosen', n === i);
        row.classList.toggle('is-lit', n <= i);
    });
    status.textContent = '';
}
choose(0);

form.addEventListener('submit', (e) => {
    e.preventDefault();
    const pack = packs[chosen];
    if (pack.link) window.location.href = pack.link;
    else status.textContent = `Checkout isn't open yet, so the $${pack.price} pack can't be bought.`;
});

/* ---------- Shirts on the character ---------- */

let character = null;
let worn = 0;

const swatches = shirts.map((shirt, i) => {
    const button = make('button', 'shop-shirt');
    button.type = 'button';
    button.style.setProperty('--shirt', shirt.color);
    button.style.setProperty('--trim', shirt.trim);
    button.style.setProperty('--logo', shirt.ink);
    button.append(make('span', 'shop-shirt-icon'), make('span', '', shirt.name));
    button.addEventListener('click', () => wear(i));
    shirtList.append(button);
    return button;
});

function wear(i) {
    worn = i;
    swatches.forEach((s, n) => s.setAttribute('aria-pressed', String(n === i)));
    character?.wear(shirts[i]);
}
wear(0);

// the 3D character is only loaded once the shop is nearly on screen
new IntersectionObserver(async ([entry], observer) => {
    if (!entry.isIntersecting) return;
    observer.disconnect();
    try {
        const { createCharacter } = await import('./shopCharacter.js');
        character = createCharacter(stage);
        character.wear(shirts[worn]);
    } catch (err) {
        console.error('The shop character could not start:', err);
        stage.classList.add('is-missing');
    }
}, { rootMargin: '400px' }).observe(stage);

document.getElementById('shop-turn-left').addEventListener('click', () => character?.turn(-1));
document.getElementById('shop-turn-right').addEventListener('click', () => character?.turn(1));
