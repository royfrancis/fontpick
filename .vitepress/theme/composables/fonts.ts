import catalogue from '../data/fonts.json'
import { closest } from './type-scale'

export interface FontInfo {
  /** family */
  f: string
  /** category */
  c: 'sans-serif' | 'serif' | 'display' | 'handwriting' | 'monospace'
  /** upright weights */
  w: number[]
  /** italic weights */
  i: number[]
}

export const FONTS = catalogue as FontInfo[]

const byFamily = new Map(FONTS.map((f) => [f.f.toLowerCase(), f]))

export function findFont(family: string): FontInfo | undefined {
  return byFamily.get(family.trim().toLowerCase())
}

const GENERIC: Record<FontInfo['c'], string> = {
  'sans-serif': 'sans-serif',
  serif: 'serif',
  monospace: 'monospace',
  display: 'sans-serif',
  handwriting: 'cursive'
}

/** CSS font stack with a generic fallback matching the family's category. */
export function fontStack(family: string): string {
  return `'${family}', ${GENERIC[findFont(family)?.c ?? 'sans-serif']}`
}

export function searchFonts(query: string, limit = 40, category?: FontInfo['c']): FontInfo[] {
  const q = query.trim().toLowerCase()
  const pool = category ? FONTS.filter((f) => f.c === category) : FONTS
  if (!q) return pool.slice(0, limit)
  const starts: FontInfo[] = []
  const contains: FontInfo[] = []
  for (const font of pool) {
    const name = font.f.toLowerCase()
    if (name.startsWith(q)) starts.push(font)
    else if (name.includes(q)) contains.push(font)
    if (starts.length >= limit) break
  }
  return [...starts, ...contains].slice(0, limit)
}

/** Selectable weights; 400 for unknown or italic-only families. */
export const uprightWeights = (font: FontInfo | undefined): number[] => (font?.w.length ? font.w : [400])

/** Weights used by a specimen: the chosen body weight, bold emphasis above it and the chosen heading weight. */
export function specimenWeights(font: FontInfo | undefined, heading: number, bodyWeight = 400) {
  const upright = uprightWeights(font)
  const body = closest(upright, bodyWeight)
  const heavier = upright.filter((w) => w > body)
  const bold = heavier.length ? closest(heavier, 700) : body
  return { body, bold, heading: closest(upright, heading) }
}
