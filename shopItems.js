// What the Shop section sells.

// Token packs.
//   price    in dollars
//   tokens   how many tokens the pack gives; shown on the bar once it is set (for example 100)
//   link     the checkout page for this pack, for example a Stripe payment link.
//            While it is empty, Purchase says that checkout isn't open yet.
//   art      your handwritten price; without it the price is typed
//   letter   your handwritten letter beside the bar (they spell THANK)
export const packs = [
    { price: 1, tokens: null, link: '', art: 'images/shop/price-1.png', letter: 'images/shop/letter-t.png' },
    { price: 5, tokens: null, link: '', art: 'images/shop/price-5.png', letter: 'images/shop/letter-h.png' },
    { price: 10, tokens: null, link: '', art: 'images/shop/price-10.png', letter: 'images/shop/letter-a.png' },
    { price: 20, tokens: null, link: '', art: 'images/shop/price-20.png', letter: 'images/shop/letter-n.png' },
    { price: 100, tokens: null, link: '', art: 'images/shop/price-100.png', letter: 'images/shop/letter-k.png' },
];

// The picture inside the circle on the character's top piece (square, images/shop/...).
// While it is empty the circle stays plain, as in the sketch.
export const characterLogo = '';

// T-shirts to try on the character.
//   color    the shirt
//   logo     a square picture for the front (images/shop/...); without one, a circle in `ink` is drawn
//            (leave both empty for a plain shirt)
export const shirts = [
    { name: 'Shirt 1', color: '#ffffff', logo: '', ink: '' },
    { name: 'Shirt 2', color: '#2f2a4a', logo: '', ink: '#ffe14a' },
    { name: 'Shirt 3', color: '#2f9e63', logo: '', ink: '#fff8e8' },
    { name: 'Shirt 4', color: '#d8485f', logo: '', ink: '#1b1230' },
];
