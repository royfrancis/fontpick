import { findFont, fontStack, specimenWeights } from './fonts'
import { specimenUrl } from './useGoogleFont'
import { STEPS, stepSize } from './type-scale'

/** Ready-to-paste CSS for a card: font import, type scale variables and the heading/body rules it previews. */
export function cardCss(card: { font: string; size: number; scale: number; weight: number; body: number }): string {
  const w = specimenWeights(findFont(card.font), card.weight, card.body)
  const url = specimenUrl(card.font, card.weight, card.body)
  const steps = STEPS.map((n) => `  --step-${n}: ${stepSize(card.size, card.scale, n)}px;`).join('\n')
  return [
    url ? `@import url('${url}');\n` : `/* "${card.font}" isn't in the bundled font list; check it exists on Google Fonts */\n`,
    `:root {\n${steps}\n}\n`,
    `body {\n  font-family: ${fontStack(card.font)};\n  font-size: var(--step-0);\n  font-weight: ${w.body};\n  line-height: 1.7;\n}\n`,
    `strong {\n  font-weight: ${w.bold};\n}\n`,
    `h1, h2, h3 {\n  font-weight: ${w.heading};\n  line-height: 1.2;\n}\n`,
    `h1 { font-size: var(--step-4); }\nh2 { font-size: var(--step-2); }\nh3 { font-size: var(--step-1); }\n`
  ].join('\n')
}
