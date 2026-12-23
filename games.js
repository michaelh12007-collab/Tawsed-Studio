// The games shown in the Video Game section, up to six (one per slot on the board).
//
//   title, text    what the sign next to the planet says
//   url            where clicking takes you; leave it empty and the sign says "Coming soon"
//   image          a 16:9 screenshot (images/game/...); without one, the game's scenery is shown
//   place          'earth' (the big planet), 'moon-top' or 'moon-bottom'; the others are only on the board
//   free           true adds a "Free to play" label
//   theme          the look of the section while this game is picked:
//       background   optional picture that replaces the drawn scenery
//       tree         optional tree picture; otherwise your tree is recoloured with `leaves`
//       leaves       [light, middle, dark]; leave it out to keep the tree's own green
//       sky          three colours, top to bottom
//       far, near    the hills at the back and at the front
//       shape        'mountains', 'dunes', 'spikes' or 'city'
//       cap          optional colour on the tips of the hills at the back
//       cloud, stars, soil   cloud colour, stars on or off, colour of the cliff
export const games = [
    {
        title: 'Game 1', text: '', url: '', image: '', place: 'earth', free: false,
        theme: { sky: ['#6ec6f5', '#a4def9', '#dff4fb'], far: '#7aa3c9', cap: '#f4fbff', near: '#3f9e4d', shape: 'mountains', cloud: '#ffffff', soil: '#6b4630' },
    },
    {
        title: 'Game 2', text: '', url: '', image: '', place: 'moon-top', free: true,
        theme: { sky: ['#6b3076', '#dc5f6c', '#ffb866'], far: '#b0533f', near: '#dd9447', shape: 'dunes', cloud: '#ffd9a8', soil: '#8a4a30', leaves: ['#ffdf6b', '#f08f2f', '#b5501c'] },
    },
    {
        title: 'Game 3', text: '', url: '', image: '', place: 'moon-bottom', free: false,
        theme: { sky: ['#0d1b3d', '#234a78', '#5f93b8'], far: '#3b5f8a', cap: '#e8f5fc', near: '#d5e9f4', shape: 'mountains', cloud: '#8fb3cf', stars: true, soil: '#4a5f7d', leaves: ['#ffffff', '#cfe6f5', '#86aecb'] },
    },
    {
        title: 'Game 4', text: '', url: '', image: '', place: '', free: true,
        theme: { sky: ['#1a0f2e', '#47255e', '#8a3f7a'], far: '#2c173f', near: '#4a5a2e', shape: 'spikes', cloud: '#6d4684', stars: true, soil: '#33203a', leaves: ['#d58cff', '#8b3fc4', '#4d1f78'] },
    },
    {
        title: 'Game 5', text: '', url: '', image: '', place: '', free: false,
        theme: { sky: ['#2a0d0d', '#7a2115', '#dd5a1f'], far: '#421713', cap: '#ff9a2e', near: '#6b2416', shape: 'spikes', cloud: '#5a2a26', soil: '#2f1512', leaves: ['#ffb020', '#e5421a', '#7d1810'] },
    },
    {
        title: 'Game 6', text: '', url: '', image: '', place: '', free: true,
        theme: { sky: ['#0b1030', '#3a2470', '#d8488f'], far: '#1d1a4a', near: '#2f6a78', shape: 'city', cap: '#ffe14a', cloud: '#7a4a9e', stars: true, soil: '#251c52', leaves: ['#9dfff0', '#21d0c3', '#0b7d86'] },
    },
];
