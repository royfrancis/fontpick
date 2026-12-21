/**
 * fontpick defaults.
 *
 * Each page (`sans` → "/", `serif` → "/serif", `print` → "/print", `mono` → "/mono") has its own default `cards` and `suggestions`.
 * A card leaves out anything it doesn't need and falls back to `defaults`. Any Google Fonts family name works.
 *
 * Visitors' starred cards are saved in their browser and shown on top of these defaults.
 * Cards that aren't starred are never saved, so edits here always show up on the next load.
 */
export interface CardConfig {
  /** Google Fonts family name */
  font: string
  /** Base (body) font size in px */
  size?: number
  /** Type scale ratio: 1.067 | 1.125 | 1.2 | 1.25 | 1.333 | 1.414 | 1.5 | 1.618 */
  scale?: number
  /** Heading weight. Defaults to the closest available weight to 700 */
  weight?: number
  /** Body text weight. Defaults to the closest available weight to 400 */
  body?: number
}

/** Parts of a card that the View menu can switch on or off */
export type ContentOption = 'headline' | 'article' | 'characters' | 'languages' | 'code' | 'ladder' | 'user'

export interface PageConfig {
  title: string
  description: string
  /** Card content shown when the page opens, overriding the built-in defaults (headline only) */
  view?: Partial<Record<ContentOption, boolean>>
  cards: CardConfig[]
  /** Families suggested (in order) by "Add card" */
  suggestions: string[]
}

export interface SiteConfig {
  defaults: { size: number; scale: number }
  pages: { sans: PageConfig; serif: PageConfig; print: PageConfig; mono: PageConfig }
}

const sans = [
  'Inter',
  'Open Sans',
  'Poppins',
  'Montserrat',
  'Epilogue',
  'DM Sans',
  'Inclusive Sans',
  'Instrument Sans',
  'Manrope',
  'Plus Jakarta Sans',
  'PT Sans',
  'Raleway',
  'Rethink Sans',
  'Rubik',
  'Space Grotesk',
  'Albert Sans',
  'Geist',
  'Mulish',
  'IBM Plex Sans',
  'Alegreya Sans',
  'Nunito',
  'Public Sans',
  'Gidole',
  'Barlow',
  'Work Sans',
  'Lato',
  'Sen',
  'Figtree',
  'Google Sans',
  'Urbanist',
  'Sora',
  'Funnel Sans',
  'Red Hat Display',
  'Jost',
  'Encode Sans',
  'Oxygen',
  'Schibsted Grotesk'
]

const serif = [
  'Eczar',
  'Merriweather',
  'Alegreya',
  'Fraunces',
  'Playfair Display',
  'Neuton',
  'Newsreader',
  'Bitter',
  'Aleo',
  'Gloock'
]

const print = [
  'Spectral',
  'Rosario',
  'Rosarivo',
  'Vollkorn',
  'Crimson Text'
]

const mono = [
  'Fira Code',
  'Fira Mono',
  'IBM Plex Mono',
  'JetBrains Mono',
  'Inconsolata',
  'Noto Sans Mono',
  'Oxygen Mono',
  'PT Mono',
  'Roboto Mono',
  'Source Code Pro',
  'Space Mono',
  'Spline Sans Mono',
  'Ubuntu Mono',
  'Victor Mono'
]

const config: SiteConfig = {
  defaults: { size: 16, scale: 1.25 },
  pages: {
    sans: {
      title: 'Sans serif fonts',
      description: 'Compare clean, modern sans serif typefaces for screen.',
      cards: sans.map((font) => ({ font })),
      suggestions: ['Roboto', 'Source Sans 3', 'Outfit', 'Lexend', 'Noto Sans', 'Hanken Grotesk']
    },
    serif: {
      title: 'Serif fonts',
      description: 'Compare serif typefaces for long-form reading and editorial design.',
      cards: serif.map((font) => ({ font })),
      suggestions: ['Lora', 'Source Serif 4', 'Playfair Display', 'Libre Baskerville', 'Crimson Pro', 'EB Garamond']
    },
    print: {
      title: 'Print fonts',
      description: 'Compare typefaces with a long tradition in books, magazines and print.',
      cards: print.map((font) => ({ font })),
      suggestions: ['EB Garamond', 'Cormorant Garamond', 'Libre Baskerville', 'Lora', 'Source Serif 4', 'Crimson Pro']
    },
    mono: {
      title: 'Monospaced fonts',
      description: 'Compare fixed-width typefaces for code, terminals and technical text.',
      view: { headline: false, code: true },
      cards: mono.map((font) => ({ font })),
      suggestions: ['DM Mono', 'Geist Mono', 'Red Hat Mono', 'Courier Prime', 'Anonymous Pro', 'Overpass Mono']
    }
  }
}

export default config
