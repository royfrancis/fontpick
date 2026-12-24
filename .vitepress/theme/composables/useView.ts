import { reactive } from 'vue'
import type { ContentOption } from '../../../fontpick.config'

/**
 * Which parts of each card are visible. Shared by every page and card, kept for the length of the
 * visit (navigating between pages keeps it) but deliberately not written to localStorage:
 * only starred fonts are saved.
 */
export const view = reactive({
  /** Eyebrow, headline and lead at the top of the card. The only part shown by default */
  headline: true,
  /** Byline and body of the post, below the headline and lead */
  article: false,
  /** Character set specimen */
  characters: false,
  /** Pangrams in other languages */
  languages: false,
  /** Code snippets in a few languages */
  code: false,
  /** Weight ladder: the family at every upright weight */
  ladder: false,
  /** Plain white/dark cards instead of the tinted palette */
  neutral: false,
  /** Only show starred cards */
  starredOnly: false,
  /** Sort cards alphabetically by font name */
  sort: false,
  /** Most cards side by side. Narrower screens show fewer */
  columns: 2,
  /** Dim everything except the cards */
  focus: false,
  /** Show the user's own text at the bottom of every card */
  user: false,
  /** The user's own text, as Markdown. Kept for the visit only, like the other view settings */
  userText:
    '## Heading\n\nThe quick brown **fox** jumps over the *lazy* dog. Pack my box with five dozen [liquor jugs](https://example.com).\n\n- Lists, `code` and > quotes work too\n- So do ~~strikethrough~~ and links'
})

const CONTENT: ContentOption[] = ['headline', 'article', 'characters', 'languages', 'code', 'ladder', 'user']
const contentDefaults = Object.fromEntries(CONTENT.map((key) => [key, view[key]]))
let openedPage = ''

/**
 * Sets the card content a page opens with: the built-in defaults plus the page's own overrides.
 * Runs once per page change, so the choices made on a page are kept while staying on it.
 */
export function applyPageContent(page: string, overrides: Partial<Record<ContentOption, boolean>> = {}) {
  if (page === openedPage) return
  openedPage = page
  Object.assign(view, contentDefaults, overrides)
}
