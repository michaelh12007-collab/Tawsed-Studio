# Tawsed Studio

A creative studio website for artists and developers — create, share, and manage your projects.

## Sections

- **Creative Studio** — a pinboard you fill from the desk below it: titles, green/red notes, idea napkin, timeline, calendar, contacts, to-do list, business card, polaroid, goal progress and a Plans & Portfolio folder that opens as a walk-around 3D gallery. Pixel hands follow the mouse; drag pins to Toss or Archive. The board saves in the browser.
- **Video Game** — a spinning Earth and its moons, each holding a game. Hovering one shows its sign and changes the background and tree to match; clicking goes to the game.
- **Comics** — a looping pixel book; click it and it opens into a comic you can flip through.
- **Shop** — a notebook page with token packs and a 3D character you can turn around to look at the T-shirts. Purchase needs a checkout link for each pack before it can sell anything.
- **5 Dollar Films** — a 3D film sphere plus commercials, trailers, music videos, series, shorts, tutorials and skate videos.

## Files

| File | Purpose |
| --- | --- |
| `webLayout.html` | The page layout |
| `webStyle.css` | Styles |
| `creativeStudio.js` | Creative Studio board, pins and hands |
| `creativeGallery.js` | 3D gallery for folders (placeholder; delete this file to remove it) |
| `filmSphere.js`, `films.js` | 5 Dollar Films sphere and film list |
| `gameSection.js`, `gameScenery.js`, `game.css` | Video Game section: planets, sign, board and pixel scenery |
| `games.js` | The list of games: titles, links, pictures and looks (add your games here) |
| `comicBook.js`, `comic.css` | Comics section: looping book sprite and flip book |
| `comicPages.js` | The comic's title and page images (add your art here) |
| `shop.js`, `shopCharacter.js`, `shop.css` | Shop section: token packs, shirts and the 3D character |
| `shopItems.js` | Token packs, checkout links and shirts (add yours here) |

## Running locally

Serve the folder with any static server (for example `jwebserver -d .` or `npx serve`) and open `webLayout.html`. Opening the file directly won't run the JavaScript modules.
