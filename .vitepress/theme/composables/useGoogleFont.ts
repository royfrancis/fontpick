import { inBrowser } from 'vitepress'
import { findFont, specimenWeights } from './fonts'

const loaded = new Set<string>()

function inject(href: string) {
  if (!inBrowser || loaded.has(href)) return
  loaded.add(href)
  const link = document.createElement('link')
  link.rel = 'stylesheet'
  link.href = href
  document.head.appendChild(link)
}

const encode = (family: string) => encodeURIComponent(family).replace(/%20/g, '+')

/** Google Fonts CSS URL for just the weights a specimen uses (body, bold, heading, plus italics where they exist). */
export function specimenUrl(family: string, heading: number, bodyWeight: number, italic = false): string | undefined {
  const font = findFont(family)
  if (!font) return
  const { body, bold, heading: h } = specimenWeights(font, heading, bodyWeight)
  const upright = [...new Set([body, bold, h])].sort((a, b) => a - b)
  const italics = [...new Set(italic ? [body, bold, h] : [body, bold])].filter((w) => font.i.includes(w)).sort((a, b) => a - b)
  const axis = !font.w.length
    ? `:ital,wght@${font.i.map((w) => `1,${w}`).join(';')}`
    : italics.length
      ? `:ital,wght@${[...upright.map((w) => `0,${w}`), ...italics.map((w) => `1,${w}`)].join(';')}`
      : font.w.length > 1 || font.w[0] !== 400
        ? `:wght@${upright.join(';')}`
        : ''
  return `https://fonts.googleapis.com/css2?family=${encode(family)}${axis}&display=swap`
}

export function loadSpecimen(family: string, heading: number, body: number, italic = false) {
  const href = specimenUrl(family, heading, body, italic)
  if (href) inject(href)
}

/** Every upright weight (and italic ones on request), for the weight ladder. */
export function loadAllWeights(family: string, italic = false) {
  const font = findFont(family)
  if (!font || font.w.length < 2) return
  const axis =
    italic && font.i.length
      ? `:ital,wght@${[...font.w.map((w) => `0,${w}`), ...font.i.map((w) => `1,${w}`)].join(';')}`
      : `:wght@${font.w.join(';')}`
  inject(`https://fonts.googleapis.com/css2?family=${encode(family)}${axis}&display=swap`)
}

/** Tiny subset containing just the family name, used to show each search result in its own face. */
export function loadPreview(family: string) {
  inject(`https://fonts.googleapis.com/css2?family=${encode(family)}&text=${encodeURIComponent(family)}&display=swap`)
}
