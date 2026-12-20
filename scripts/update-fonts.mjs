// Regenerates the bundled Google Fonts catalogue used by the family search.
// Usage: npm run fonts:update [metadata.json]
// Optionally set GOOGLE_FONTS_API_KEY to use the official API, or pass a saved copy of
// https://fonts.google.com/metadata/fonts to work offline.
import { readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

const OUT = fileURLToPath(new URL('../.vitepress/theme/data/fonts.json', import.meta.url))
const key = process.env.GOOGLE_FONTS_API_KEY

const CATEGORY = {
  'Sans Serif': 'sans-serif',
  Serif: 'serif',
  Display: 'display',
  Handwriting: 'handwriting',
  Monospace: 'monospace',
  'sans-serif': 'sans-serif',
  serif: 'serif',
  display: 'display',
  handwriting: 'handwriting',
  monospace: 'monospace'
}

// Normalise to { f: family, c: category, w: upright weights, i: italic weights }
function fromMetadata(json) {
  return json.familyMetadataList.map((m) => {
    const w = new Set()
    const i = new Set()
    for (const variant of Object.keys(m.fonts)) {
      const n = parseInt(variant, 10)
      ;(variant.endsWith('i') ? i : w).add(n)
    }
    return { f: m.family, c: CATEGORY[m.category] ?? 'sans-serif', w: [...w].sort((a, b) => a - b), i: [...i].sort((a, b) => a - b), p: m.popularity }
  })
}

function fromApi(json) {
  return json.items.map((m, idx) => {
    const w = new Set()
    const i = new Set()
    for (const v of m.variants) {
      const italic = v.includes('italic')
      const raw = v.replace('italic', '').replace('regular', '')
      const n = raw ? parseInt(raw, 10) : 400
      ;(italic ? i : w).add(n)
    }
    return { f: m.family, c: CATEGORY[m.category] ?? 'sans-serif', w: [...w].sort((a, b) => a - b), i: [...i].sort((a, b) => a - b), p: idx }
  })
}

async function load() {
  const file = process.argv[2]
  if (file) return fromMetadata(JSON.parse(readFileSync(file, 'utf8').replace(/^\)\]\}'/, '')))
  if (key) {
    const res = await fetch(`https://www.googleapis.com/webfonts/v1/webfonts?sort=popularity&key=${key}`)
    if (!res.ok) throw new Error(`Google Fonts API: ${res.status}`)
    return fromApi(await res.json())
  }
  const res = await fetch('https://fonts.google.com/metadata/fonts')
  if (!res.ok) throw new Error(`Google Fonts metadata: ${res.status}`)
  const text = (await res.text()).replace(/^\)\]\}'/, '')
  return fromMetadata(JSON.parse(text))
}

const fonts = (await load())
  .filter((f) => f.w.length || f.i.length)
  .sort((a, b) => a.p - b.p)
  .map(({ p, ...rest }) => rest)

writeFileSync(OUT, JSON.stringify(fonts))
console.log(`Wrote ${fonts.length} families to ${OUT}`)
