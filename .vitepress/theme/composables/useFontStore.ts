import { inBrowser } from 'vitepress'
import { reactive, watch } from 'vue'
import config from '../../../fontpick.config'
import type { CardConfig } from '../../../fontpick.config'
import { closest, SCALES, SIZE_MAX, SIZE_MIN } from './type-scale'
import { findFont, FONTS, uprightWeights } from './fonts'
import { PALETTE, toneFor } from './palette'
import { view } from './useView'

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

// Share links: #star=<base64url({ [page]: Packed })>. The old v1 `#s=` links held every
// card, not a selection of stars, so they are dropped rather than starred.
const HASH_KEY = 'star'
const LEGACY_HASH_KEY = 's'
const PAGES = Object.keys(config.pages) as PageId[]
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

// Compact saved/shared form: [[font, size, scale, weight, italic, body], ...]. Only starred cards are ever packed.
// `italic` (1 or 0) and `body` were added later, so older saved and shared rows simply lack them.
type Packed = [string, number, number, number, number?, number?][]
const pack = (cards: Card[]): Packed => cards.map((c) => [c.font, c.size, c.scale, c.weight, c.italic ? 1 : 0, c.body])
const unpack = (rows: unknown): Card[] => {
  if (!Array.isArray(rows)) return []
  return rows
    .filter((r): r is Packed[number] => Array.isArray(r) && typeof r[0] === 'string' && r[0].length > 0 && r[0].length < 100)
    .map(([font, size, scale, weight, italic, body]) => makeCard({ font, size, scale, weight, body, italic: italic === 1 }, true))
}

function toBase64Url(text: string) {
  const bytes = new TextEncoder().encode(text)
  return btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}
function fromBase64Url(text: string) {
  const bin = atob(text.replace(/-/g, '+').replace(/_/g, '/'))
  return new TextDecoder().decode(Uint8Array.from(bin, (c) => c.charCodeAt(0)))
}

/** Starred cards per page from a share link, plus whether the hash is one of ours (old or new). */
function readHash(): { shared: Partial<Record<PageId, Card[]>>; present: boolean } {
  const params = new URLSearchParams(location.hash.slice(1))
  const present = params.has(HASH_KEY) || params.has(LEGACY_HASH_KEY)
  const shared: Partial<Record<PageId, Card[]>> = {}
  try {
    const value = params.get(HASH_KEY)
    const payload = value ? JSON.parse(fromBase64Url(value)) : null
    if (payload && typeof payload === 'object') for (const id of PAGES) shared[id] = unpack(payload[id])
  } catch {
    /* malformed link: ignore */
  }
  return { shared, present }
}

function readStorage(page: PageId): Card[] {
  try {
    const raw = localStorage.getItem(storageKey(page))
    return raw ? unpack(JSON.parse(raw)) : []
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

  const persist = () => writeStorage(page, starred())

  /** Call once from onMounted. Defaults first, then this browser's starred cards, then a shared link. */
  function init() {
    if (!inBrowser || state.ready) return
    let cards = overlay(fromConfig(), readStorage(page))
    const { shared, present } = readHash()
    if (present) {
      // Stars for the other pages go straight into their storage, ready for when they are opened
      for (const id of PAGES) {
        if (id === page || !shared[id]?.length) continue
        writeStorage(id, overlay(readStorage(id), shared[id]!))
      }
      if (shared[page]?.length) {
        cards = overlay(cards, shared[page]!)
        view.starredOnly = true
      }
      history.replaceState(history.state, '', `${location.pathname}${location.search}`)
    }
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
    state.cards.splice(0, state.cards.length, ...fromConfig())
    return () => state.cards.splice(0, state.cards.length, ...before)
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

  /** Link that restores every starred card, on every page. */
  function shareUrl() {
    const payload: Partial<Record<PageId, Packed>> = {}
    for (const id of PAGES) {
      const cards = id === page ? starred() : readStorage(id)
      if (cards.length) payload[id] = pack(cards)
    }
    const hash = new URLSearchParams({ [HASH_KEY]: toBase64Url(JSON.stringify(payload)) }).toString()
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
