# ByteBakehouse room

A walkable three.js version of the portfolio.

- `npm install`, then `npm run dev` to work on it
- `npm run build` writes a static site to `dist/`
- Pushing to `main` publishes it as the homepage `/` of version 2; the version 1 site lives at `/v1/` (see `.github/workflows/pages.yml`)

Text, links, Spotify artist, guitar finishes and LED colours are all in `src/config.js`.
The room and furniture are in `src/room.js`, posters in `src/art.js`, guitars in `src/guitars.js` (outlines traced from the photos in `src/guitar-shapes.js`).
Click the saucer to switch its neon, the astronaut for stars on the ceiling and the lighter tower to spin it.
Link straight to a spot with `#sofa`, `#tv`, `#laptop`, `#guitars`, `#shelf`, `#ufo`, `#tele`, `#lp` or `#es335`.
