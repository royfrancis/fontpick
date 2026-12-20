/**
 * Card background colours: 20 soft, muted pastels. [hue, saturation %, lightness % in light mode].
 * In dark mode the same hues are used as deep, low-saturation tints.
 */
export const PALETTE: [number, number, number][] = [
  [350, 55, 94], // rose
  [12, 60, 93], // clay
  [28, 65, 92], // apricot
  [42, 60, 91], // sand
  [52, 62, 91], // butter
  [70, 45, 90], // pistachio
  [95, 38, 91], // sage
  [130, 32, 91], // fern
  [152, 38, 91], // mint
  [170, 40, 90], // seafoam
  [187, 45, 91], // aqua
  [200, 55, 92], // sky
  [213, 55, 93], // powder blue
  [226, 55, 94], // periwinkle
  [245, 60, 95], // lavender
  [268, 50, 94], // lilac
  [288, 40, 93], // orchid
  [305, 38, 93], // mauve
  [325, 50, 94], // blush
  [40, 12, 92] // stone
]

const SEED = 162 // picked so that neighbouring default cards on every page never share a colour

/** Stable pseudo-random palette index for a font name (no flash or SSR mismatch, unlike Math.random). */
export function toneFor(name: string): number {
  let h = (2166136261 ^ Math.imul(SEED, 2654435761)) >>> 0
  for (let i = 0; i < name.length; i++) h = Math.imul(h ^ name.charCodeAt(i), 16777619)
  h ^= h >>> 15
  h = Math.imul(h, 2246822519)
  h ^= h >>> 13
  return (h >>> 0) % PALETTE.length
}

/** Inline custom properties for a tone; the stylesheet picks the light or dark one. */
export function toneStyle(tone: number, neutral = false): Record<string, string> {
  if (neutral) return { '--card-light': '#ffffff', '--card-dark': 'hsl(240 4% 15%)' }
  const [h, s, l] = PALETTE[((tone % PALETTE.length) + PALETTE.length) % PALETTE.length]
  return {
    '--card-light': `hsl(${h} ${s}% ${l}%)`,
    '--card-dark': `hsl(${h} ${Math.round(s * 0.4)}% 15%)`
  }
}
