# fontpick

[![deploy](https://github.com/royfrancis/fontpick/actions/workflows/deploy.yml/badge.svg)](https://github.com/royfrancis/fontpick/actions/workflows/deploy.yml)

Live site: <https://royfrancis.github.io/fontpick/>

A [VitePress](https://vitepress.dev) site to test, compare and visualize Google Fonts.

## Features

- Preview any Google font
- Add or remove font cards
- Curated default lists of fonts for each category
- Adjust font size and font scale
- Toggle the article, character set and language samples
- Star fonts to save them in your browser and share them
- Sort cards A–Z; every font on a page is a badge at the top, with an ✕ to remove it
- Focus mode dims the interface and showcases the cards
- Add your own text (Markdown supported) to cards

## Develop

```sh
npm install
npm run dev
npm run build && npm run preview
```

## Updating the font list

The searchable catalogue lives in `.vitepress/theme/data/fonts.json` and is committed, so builds need no network.

```sh
npm run fonts:update                    # fetches https://fonts.google.com/metadata/fonts
npm run fonts:update -- metadata.json   # or use a saved copy
GOOGLE_FONTS_API_KEY=... npm run fonts:update   # official API
```

---

2027 • Roy Francis
