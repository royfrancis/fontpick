import { inBrowser } from 'vitepress'
import { reactive, watch } from 'vue'
import config from '../../../fontpick.config'
import type { CardConfig } from '../../../fontpick.config'
import { closest, SCALES, SIZE_MAX, SIZE_MIN } from './type-scale'
import { findFont, FONTS, uprightWeights } from './fonts'
import { PALETTE, toneFor } from './palette'

export type PageId = keyof typeof config.pages

export interface Card {
  id: string
  font: string
  size: number
  scale: number
  /** Heading weight */
  weight: number
  /** Body text weight */
  body: number
  starred: boolean
  /** Whole specimen set in italic (only when the family has italics) */
  italic: boolean
  /** Index into the card colour palette. Derived from the first font, so it is stable between loads. */
  tone: number
}

// Share links: #fonts=<base64url(Packed)>, the cards of one page exactly as they are. Stars are not part of
// a link. Older `#s=` and `#star=` links are no longer read, but are still cleared from the address bar.
const HASH_KEY = 'fonts'
const LEGACY_HASH_KEYS = ['s', 'star']
const LEGACY_KEY = 'fontpick:v1'
const storageKey = (page: PageId) => `fontpick:v2:${page}`

let seq = 0
const nextId = () => `c${++seq}`

export const clampSize = (n: number) => Math.min(SIZE_MAX, Math.max(SIZE_MIN, Math.round(Number(n)) || config.defaults.size))
const validScale = (n: number) => SCALES.find((s) => Math.abs(s.value - Number(n)) < 0.0005)?.value ?? config.defaults.scale

function makeCard(partial: CardConfig & { italic?: boolean }, starred = false): Card {
  const upright = uprightWeights(findFont(partial.font))
  return {
    id: nextId(),
    font: partial.font,
    size: clampSize(partial.size ?? config.defaults.size),
    scale: validScale(partial.scale ?? config.defaults.scale),
    weight: closest(upright, Number(partial.weight) || 700),
    body: closest(upright, Number(partial.body) || 400),
    starred,
    italic: !!partial.italic,
    tone: toneFor(partial.font)
  }
}

// Compact saved/shared form: [[font, size, scale, weight, italic, body], ...]. Saved rows are starred cards, shared rows are all cards.
// `italic` (1 or 0) and `body` were added later, so older saved and shared rows simply lack them.
type Packed = [string, number, number, number, number?, number?][]
const pack = (cards: Card[]): Packed => cards.map((c) => [c.font, c.size, c.scale, c.weight, c.italic ? 1 : 0, c.body])
const unpack = (rows: unknown, starred: boolean): Card[] => {
  if (!Array.isArray(rows)) return []
  return rows
    .filter((r): r is Packed[number] => Array.isArray(r) && typeof r[0] === 'string' && r[0].length > 0 && r[0].length < 100)
    .map(([font, size, scale, weight, italic, body]) => makeCard({ font, size, scale, weight, body, italic: italic === 1 }, starred))
}

function toBase64Url(text: string) {
  const bytes = new TextEncoder().encode(text)
  return btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}
function fromBase64Url(text: string) {
  const bin = atob(text.replace(/-/g, '+').replace(/_/g, '/'))
  return new TextDecoder().decode(Uint8Array.from(bin, (c) => c.charCodeAt(0)))
}

/** The cards of a share link (none when there is no usable one), plus whether the hash is one of ours (old or new). */
function readHash(): { shared: Card[]; present: boolean } {
  const params = new URLSearchParams(location.hash.slice(1))
  const present = params.has(HASH_KEY) || LEGACY_HASH_KEYS.some((key) => params.has(key))
  let shared: Card[] = []
  try {
    const value = params.get(HASH_KEY)
    if (value) shared = unpack(JSON.parse(fromBase64Url(value)), false)
  } catch {
    /* malformed link: ignore */
  }
  return { shared, present }
}

function readStorage(page: PageId): Card[] {
  try {
    const raw = localStorage.getItem(storageKey(page))
    return raw ? unpack(JSON.parse(raw), true) : []
  } catch {
    return []
  }
}

function writeStorage(page: PageId, cards: Card[]) {
  try {
    if (cards.length) localStorage.setItem(storageKey(page), JSON.stringify(pack(cards)))
    else localStorage.removeItem(storageKey(page))
  } catch {
    /* storage unavailable (private mode, quota) */
  }
}

/** Starred cards replace the default card for the same font; any others are added after the defaults. */
function overlay(base: Card[], starred: Card[]): Card[] {
  const claimed = new Set<number>()
  for (const card of starred) {
    const i = base.findIndex((c, idx) => c.font === card.font && !claimed.has(idx))
    if (i >= 0) {
      claimed.add(i)
      base[i] = { ...card, id: base[i].id }
    } else {
      base.push(card)
    }
  }
  return base
}

function createStore(page: PageId) {
  const pageConfig = config.pages[page]
  const fromConfig = () => pageConfig.cards.map((c) => makeCard(c))
  const state = reactive<{ cards: Card[]; ready: boolean }>({ cards: fromConfig(), ready: false })

  const starred = () => state.cards.filter((c) => c.starred)

  // Opened from a share link: the page holds exactly the shared cards, so the saved stars are not the page's
  // cards. They are kept as they are, apart from the stars toggled while looking at the link.
  let fromLink = false
  // Cards starred here only because this browser had the font saved, with their settings from the link
  const untouched = new Map<string, string>()
  const sig = (card: Card) => JSON.stringify(pack([card]))

  function persist() {
    if (!fromLink) return writeStorage(page, starred())
    const saved = readStorage(page)
    const onPage = new Set(state.cards.map((c) => c.font))
    const kept = saved.filter((c) => !onPage.has(c.font))
    // A card the link set up differently is left alone until it is changed, so opening a link never edits a saved star
    const current = starred().map((c) => (untouched.get(c.id) === sig(c) ? saved.find((s) => s.font === c.font) ?? c : c))
    writeStorage(page, [...kept, ...current])
  }

  /** Call once from onMounted. A share link gives the cards exactly; otherwise defaults first, then this browser's starred cards. */
  function init() {
    if (!inBrowser || state.ready) return
    const saved = readStorage(page)
    const { shared, present } = readHash()
    let cards: Card[]
    if (shared.length) {
      fromLink = true
      cards = shared
      for (const card of cards) {
        if (!saved.some((s) => s.font === card.font)) continue
        card.starred = true
        untouched.set(card.id, sig(card))
      }
    } else {
      cards = overlay(fromConfig(), saved)
    }
    if (present) history.replaceState(history.state, '', `${location.pathname}${location.search}`)
    state.cards.splice(0, state.cards.length, ...cards)
    state.ready = true
    try {
      localStorage.removeItem(LEGACY_KEY)
    } catch {
      /* ignore */
    }
    watch(() => JSON.stringify(pack(starred())), persist)
    persist()
  }

  /** New cards go first so they are visible straight away. */
  function add() {
    const used = new Set(state.cards.map((c) => c.font))
    const font =
      pageConfig.suggestions.find((f) => !used.has(f) && findFont(f)) ?? FONTS.find((f) => !used.has(f.f))?.f ?? 'Inter'
    state.cards.unshift(makeCard({ font }))
  }

  function duplicate(id: string) {
    const i = state.cards.findIndex((c) => c.id === id)
    if (i >= 0) state.cards.splice(i + 1, 0, { ...state.cards[i], id: nextId(), starred: false, tone: (state.cards[i].tone + 7) % PALETTE.length })
  }

  /** Returns a function that puts the card back where it was. */
  function remove(id: string): (() => void) | undefined {
    const i = state.cards.findIndex((c) => c.id === id)
    if (i < 0) return
    const [card] = state.cards.splice(i, 1)
    return () => state.cards.splice(Math.min(i, state.cards.length), 0, card)
  }

  /** Back to the config defaults. This also clears every star. Returns a function that restores the previous cards. */
  function reset(): () => void {
    const before = state.cards.slice()
    const wasFromLink = fromLink
    fromLink = false
    state.cards.splice(0, state.cards.length, ...fromConfig())
    return () => {
      fromLink = wasFromLink
      state.cards.splice(0, state.cards.length, ...before)
    }
  }

  /** Remove every card. Returns a function that restores them. */
  function clear(): () => void {
    const before = state.cards.slice()
    state.cards.splice(0, state.cards.length)
    return () => state.cards.splice(0, state.cards.length, ...before)
  }

  function setFont(card: Card, font: string) {
    card.font = font
    const upright = uprightWeights(findFont(font))
    card.weight = closest(upright, card.weight)
    card.body = closest(upright, card.body)
  }

  /** Link to this page with the cards on it as they are now. */
  function shareUrl() {
    const hash = new URLSearchParams({ [HASH_KEY]: toBase64Url(JSON.stringify(pack(state.cards))) }).toString()
    return `${location.origin}${location.pathname}${location.search}#${hash}`
  }

  return { state, init, add, duplicate, remove, reset, clear, setFont, shareUrl }
}

const stores = new Map<PageId, ReturnType<typeof createStore>>()

export function useFontStore(page: PageId) {
  let store = stores.get(page)
  if (!store) stores.set(page, (store = createStore(page)))
  return store
}
