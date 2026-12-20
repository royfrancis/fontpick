import { reactive } from 'vue'

/**
 * Which parts of each card are visible. Shared by every page and card, kept for the length of the
 * visit (navigating between pages keeps it) but deliberately not written to localStorage:
 * only starred fonts are saved.
 */
export const view = reactive({
  /** Byline and body of the post, below the headline and lead */
  article: false,
  /** Character set specimen */
  characters: false,
  /** Pangrams in other languages */
  languages: false,
  /** Weight ladder: the family at every upright weight */
  ladder: false,
  /** Plain white/dark cards instead of the tinted palette */
  neutral: false,
  /** Only show starred cards */
  starredOnly: false,
  /** Sort cards alphabetically by font name */
  sort: false,
  /** Dim everything except the cards */
  focus: false,
  /** Show the user's own text at the bottom of every card */
  user: false,
  /** The user's own text, as Markdown. Kept for the visit only, like the other view settings */
  userText:
    '## Heading\n\nThe quick brown **fox** jumps over the *lazy* dog. Pack my box with five dozen [liquor jugs](https://example.com).\n\n- Lists, `code` and > quotes work too\n- So do ~~strikethrough~~ and links'
})
