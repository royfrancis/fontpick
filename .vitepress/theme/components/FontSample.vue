<script setup lang="ts">
import { computed } from 'vue'
import { findFont, fontStack, specimenWeights, uprightWeights } from '../composables/fonts'
import { stepVars, WEIGHT_NAMES } from '../composables/type-scale'
import { view } from '../composables/useView'
import { userHtml } from '../composables/useMarkdown'

const props = defineProps<{ family: string; size: number; scale: number; weight: number; body: number; italic?: boolean }>()

const font = computed(() => findFont(props.family))
const hasItalic = computed(() => !!font.value?.i.length)
const ladder = computed(() => (uprightWeights(font.value).length > 1 ? uprightWeights(font.value) : []))

const style = computed(() => {
  const w = specimenWeights(font.value, props.weight, props.body)
  return {
    ...stepVars(props.size, props.scale),
    '--w-body': w.body,
    '--w-bold': w.bold,
    '--w-head': w.heading,
    fontFamily: fontStack(props.family),
    fontStyle: props.italic && hasItalic.value ? 'italic' : undefined
  }
})

// Every character class a font might be judged on. Fonts that lack a script fall back to the
// generic family, which makes missing coverage easy to spot.
const charset = [
  { label: 'Uppercase', text: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ' },
  { label: 'Lowercase', text: 'abcdefghijklmnopqrstuvwxyz' },
  { label: 'Numerals', text: '0123456789 ½ ¼ ¾ ¹ ² ³ 1,234.56 $9.99 €45 £7 ¥300' },
  { label: 'Punctuation', text: '. , : ; ! ? ¡ ¿ \' " ‘ ’ “ ” ‹ › « » ( ) [ ] { } / \\ | - – — … • · @ # & * _ ~ ^ % ‰ ° † ‡ § ¶ © ® ™' },
  { label: 'Math & currency', text: '+ − × ÷ = ≠ ≈ < > ≤ ≥ ± ∞ √ ∑ π $ € £ ¥ ¢ ₹ ₩ ₽ ₺' },
  { label: 'Latin extended', text: 'ÀÁÂÃÄÅÆÇÈÉÊËÌÍÎÏÐÑÒÓÔÕÖØÙÚÛÜÝÞß àáâãäåæçèéêëìíîïðñòóôõöøùúûüýþÿ ĀĂĄĆČĎĐĒĘĚĞĪİŁŃŇŐŒŘŚŠŞŤŪŮŰŹŻŽ ąćčďđęěğıłńňőœřśšşťůűźżž' },
  { label: 'Vietnamese', text: 'ĂÂÊÔƠƯ ăâêôơư ạảấầẩẫậắằẳẵặ ẹẻẽếềểễệ ỉịọỏốồổỗộớờởỡợ ụủứừửữự ỳỵỷỹ' },
  { label: 'Cyrillic', text: 'АБВГДЕЁЖЗИЙКЛМНОПРСТУФХЦЧШЩЪЫЬЭЮЯ абвгдеёжзийклмнопрстуфхцчшщъыьэюя' },
  { label: 'Greek', text: 'ΑΒΓΔΕΖΗΘΙΚΛΜΝΞΟΠΡΣΤΥΦΧΨΩ αβγδεζηθικλμνξοπρστυφχψως ά έ ή ί ό ύ ώ' }
]

// Everyday punctuation, grouped so that related marks sit together. Marks that code fonts join into
// one ligature (a pipe next to a dash, a forward slash next to a back slash) are kept apart
const punctuation = '"\'“”‘’()[]{}<>:;!?&@#$%|/-–—=\\'

const samples = [
  { lang: 'fr', text: 'Voix ambiguë d’un cœur qui au zéphyr préfère les jattes de kiwi.' },
  { lang: 'de', text: 'Zwölf Boxkämpfer jagen Viktor quer über den großen Sylter Deich.' },
  { lang: 'es', text: 'El veloz murciélago hindú comía feliz cardillo y kiwi; la cigüeña tocaba el saxofón.' },
  { lang: 'pl', text: 'Pchnąć w tę łódź jeża lub ośm skrzyń fig.' },
  { lang: 'cs', text: 'Příliš žluťoučký kůň úpěl ďábelské ódy.' },
  { lang: 'tr', text: 'Pijamalı hasta yağız şoföre çabucak güvendi.' },
  { lang: 'sv', text: 'Yxskaftbud, ge vår WC-zonmö IQ-hjälp.' },
  { lang: 'da', text: 'Quizdeltagerne spiste jordbær med fløde, mens cirkusklovnen Walther spillede på xylofon.' },
  { lang: 'ru', text: 'Съешь же ещё этих мягких французских булок, да выпей чаю.' },
  { lang: 'el', text: 'Ξεσκεπάζω την ψυχοφθόρα βδελυγμία.' },
  { lang: 'vi', text: 'Ăn quả nhớ kẻ trồng cây.' }
]

// Short snippets in different languages with the sequences code fonts are judged on: arrows,
// comparisons, brackets and look-alike characters, then a plain block of glyphs and ligatures
const snippets = [
  {
    lang: 'JavaScript',
    code: `// Delay a call until input settles
const debounce = (fn, wait = 200) => {
  let timer
  return (...args) => {
    clearTimeout(timer)
    timer = setTimeout(() => fn(...args), wait)
  }
}`
  },
  {
    lang: 'Python',
    code: `# Group words by their first letter
from collections import defaultdict

def group_words(words: list[str]) -> dict[str, list[str]]:
    groups = defaultdict(list)
    for word in words:
        if word != "" and word[0].isalpha():
            groups[word[0].lower()].append(word)
    return groups`
  },
  {
    lang: 'Rust',
    code: `// Parse a port number, rejecting reserved ones
fn parse_port(input: &str) -> Result<u16, String> {
    match input.trim().parse::<u16>() {
        Ok(port) if port >= 1024 => Ok(port),
        Ok(_) => Err(String::from("port is reserved")),
        Err(e) => Err(format!("invalid port: {e}")),
    }
}`
  },
  {
    lang: 'Glyphs and ligatures',
    code: String.raw`oO08 iIlL1 g9qCGQ ~-+=>
oöäøO0Ø |Ll1Iit7 '!#%&/\ ()[]{}<> $¢@*^~-:;,_±|?+= agktpry
H= x= += -= <= >= ~= ^= |= %= -> &=
== != && ++ |> <> <- <= <~ /= |=> -> ->> __
[](){}<>@#
|Ll1It!
,. :;
0oöäøO`
  }
]
</script>

<template>
  <article class="post" :style="style" :class="{ 'no-italic': !hasItalic }">
    <header v-if="view.headline" class="head">
      <p class="eyebrow">Design · Typography</p>
      <h1 class="title">The quiet craft of choosing a typeface</h1>
      <p class="lead">
        Most readers never notice the letters. That is exactly the point — and exactly why they deserve our care.
      </p>
    </header>

    <template v-if="view.article">
      <p class="byline">
        <span class="avatar" aria-hidden="true">AL</span>
        <span class="who">
          <strong>Ada Lindqvist</strong>
          <span>December 20, 2026 · 6 min read</span>
        </span>
      </p>

      <div class="prose">
        <p>
          Every page begins with a decision nobody sees. Before the first headline is written, before the colours are
          chosen, someone picks the letters that will carry every <strong>word</strong> that follows. Get it right and
          the text simply <em>feels</em> trustworthy; get it wrong and readers leave without ever knowing why.
        </p>
        <p>
          I have spent twelve years setting type for magazines, apps and the occasional wedding invitation. In that
          time I’ve learned that “good” is rarely about beauty alone. It’s about fit: the right tone, at the right size,
          in the right place, for the right person — at 8:30 on a Tuesday morning, on a cracked phone screen.
        </p>

        <h2 class="h2">Start with the reader, not the font</h2>
        <p>
          A long-form essay asks for generous spacing, a calm rhythm and numerals that sit quietly in the text. A
          dashboard wants the opposite: tight, tabular figures such as 1,204 · 98.6% · $3,450.00 that line up in a
          column. Ask what the reader is doing, then ask what the type should <em>get out of the way</em> of.
        </p>

        <h3 class="h3">Three questions worth asking</h3>
        <ol class="list">
          <li><strong>Is it legible?</strong> Can you tell an uppercase “I”, a lowercase “l” and a numeral “1” apart?</li>
          <li><strong>Does it have range?</strong> Weights from light to black, and a true italic, give you room to work.</li>
          <li><strong>Will it travel?</strong> Names like Zoë, Łukasz and Søren, and prices in €, £ or ¥, must all look right.</li>
        </ol>

        <h2 class="h2">What the numbers say</h2>
        <p>
          In our last survey of 2,480 readers, 73% said they finished articles set at a comfortable size, compared with
          just 41% for cramped ones. Line length mattered too: 45–75 characters per line won, every time (p &lt; 0.01).
        </p>
        <p class="small">
          Source: internal reading study, n = 2,480. Figures are rounded. © 2026 Lindqvist
          &amp; Co.
        </p>
      </div>
    </template>

    <section v-if="view.ladder" class="glyphs" aria-label="Weights">
      <h2 class="h2">Weights</h2>
      <p v-if="!ladder.length" class="small">This family has a single weight.</p>
      <ul v-else class="ladder">
        <li v-for="w in ladder" :key="w" :style="{ fontWeight: w }">
          <span class="code">{{ w }} <small>{{ WEIGHT_NAMES[w] }}</small></span>
          <span>
            Sphinx of black quartz, judge my vow 0123456789
            <span class="punct">{{ punctuation }}</span>
          </span>
        </li>
      </ul>
    </section>

    <section v-if="view.characters" class="glyphs" aria-label="Character set">
      <h2 class="h2">Character set</h2>
      <dl class="charset">
        <div v-for="row in charset" :key="row.label" class="row">
          <dt>{{ row.label }}</dt>
          <dd>{{ row.text }}</dd>
        </div>
      </dl>
    </section>

    <section v-if="view.languages" class="glyphs" aria-label="Languages">
      <h2 class="h2">Around the world</h2>
      <ul class="samples">
        <li v-for="p in samples" :key="p.lang" :lang="p.lang">
          <span class="code">{{ p.lang }}</span>
          <span>{{ p.text }}</span>
        </li>
      </ul>
    </section>

    <section v-if="view.code" class="glyphs" aria-label="Code">
      <h2 class="h2">Code</h2>
      <div class="snippets">
        <div v-for="s in snippets" :key="s.lang" class="snippet-group">
          <p class="code">{{ s.lang }}</p>
          <pre class="snippet"><code>{{ s.code }}</code></pre>
        </div>
      </div>
    </section>

    <section v-if="view.user" class="glyphs user" aria-label="Your text">
      <p class="user-label">Your text</p>
      <div v-if="view.userText.trim()" class="user-text" v-html="userHtml"></div>
      <p v-else class="small">Type something in the box at the top of the page.</p>
    </section>
  </article>
</template>

<style scoped>
.post {
  font-size: var(--step-0);
  font-weight: var(--w-body);
  line-height: 1.7;
  color: var(--vp-c-text-1);
  overflow-wrap: anywhere;
  font-synthesis: none;
  font-variant-ligatures: common-ligatures;
}
.post :is(p, h1, h2, h3, ol, ul, dl, dd, blockquote) {
  margin: 0;
}
.post > * + *,
.head > * + * {
  margin-top: 1.4em;
}
strong {
  font-weight: var(--w-bold);
}
.no-italic em,
.no-italic blockquote {
  font-style: normal;
}

/* Header */
.eyebrow {
  font-size: var(--step--1);
  font-weight: var(--w-bold);
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: var(--vp-c-brand-1);
}
.title {
  font-size: var(--step-4);
  font-weight: var(--w-head);
  line-height: 1.1;
  letter-spacing: -0.02em;
  margin-top: 0.5em !important;
}
.lead {
  font-size: var(--step-1);
  line-height: 1.5;
  color: var(--vp-c-text-2);
  margin-top: 1em !important;
}
.byline {
  display: flex;
  align-items: center;
  gap: 0.9em;
  margin-top: 2em !important;
  padding-bottom: 1.6em;
  border-bottom: 1px solid var(--vp-c-divider);
  font-size: var(--step--1);
  line-height: 1.4;
  color: var(--vp-c-text-2);
}
.avatar {
  display: grid;
  place-items: center;
  flex: none;
  width: 2.8em;
  height: 2.8em;
  border-radius: 50%;
  font-weight: var(--w-bold);
  color: var(--vp-c-brand-1);
  background: var(--vp-c-brand-soft);
}
.who {
  display: grid;
  gap: 0.15em;
}
.who strong {
  color: var(--vp-c-text-1);
}

/* Body */
/* A readable measure, with spacing that follows the content: tight between paragraphs, open above
   headings and close below them. The extra .post keeps these ahead of the margin reset above. */
.post > .prose {
  max-width: 66ch;
  margin-top: 2.2em;
  line-height: 1.65;
}
.post .prose > * + * {
  margin-top: 0.7em;
}
.prose p {
  text-wrap: pretty;
}
.h2 {
  font-size: var(--step-2);
  font-weight: var(--w-head);
  line-height: 1.25;
  letter-spacing: -0.01em;
  text-wrap: balance;
}
.h3 {
  font-size: var(--step-1);
  font-weight: var(--w-head);
  line-height: 1.3;
  text-wrap: balance;
}
.post .prose > .h2 {
  margin-top: 1.1em;
}
.post .prose > .h3 {
  margin-top: 1em;
}
.post .prose > :is(.h2, .h3) + * {
  margin-top: 0.6em;
}
.list {
  padding-left: 1.6em;
  /* VitePress resets list-style to none */
  list-style: decimal outside;
}
.list li {
  padding-left: 0.3em;
}
.list li::marker {
  font-weight: var(--w-bold);
  color: var(--vp-c-text-3);
}
.list li + li {
  margin-top: 0.6em;
}
.pull {
  margin: 2em 0 !important;
  padding: 1.2em 0;
  border-top: 1px solid var(--vp-c-divider);
  border-bottom: 1px solid var(--vp-c-divider);
  font-size: var(--step-2);
  font-style: italic;
  line-height: 1.35;
  text-align: center;
}
.small {
  font-size: var(--step--1);
  line-height: 1.6;
  color: var(--vp-c-text-2);
}
/* The source note closes the article like a footnote */
.post .prose > .small {
  margin-top: 2.4em;
  padding-top: 1em;
  border-top: 1px solid var(--vp-c-divider);
}

/* Character set */
/* Spacing only separates a section from whatever is shown before it */
.post > * + .glyphs {
  margin-top: 3em;
}
.glyphs > .h2:first-child {
  margin-top: 0 !important;
}
.charset {
  display: grid;
  gap: 1.3em;
  margin-top: 1.2em !important;
}
.row {
  display: grid;
  gap: 0.3em;
}
dt {
  font-size: var(--step--1);
  font-weight: var(--w-bold);
  letter-spacing: 0.06em;
  text-transform: uppercase;
  color: var(--vp-c-text-3);
}
dd {
  font-size: var(--step-1);
  line-height: 1.5;
  letter-spacing: 0.02em;
  word-break: break-word;
}
.user {
  padding-top: 1.6em;
}
.user-label {
  font-size: var(--step--1);
  font-weight: var(--w-bold);
  letter-spacing: 0.06em;
  text-transform: uppercase;
  color: var(--vp-c-text-3);
}
.user-text {
  margin-top: 0.7em !important;
  font-size: var(--step-1);
  line-height: 1.5;
}
/* Rendered Markdown (v-html content is outside the scoped styles, hence :deep) */
.user-text :deep(:is(p, ul, ol, blockquote, pre, hr, table, h1, h2, h3, h4, h5, h6) + *) {
  margin-top: 0.9em;
}
.user-text :deep(h1),
.user-text :deep(h2),
.user-text :deep(h3),
.user-text :deep(h4),
.user-text :deep(h5),
.user-text :deep(h6) {
  margin-bottom: 0;
  font-weight: var(--w-head);
  line-height: 1.25;
}
.user-text :deep(h1) {
  font-size: var(--step-3);
}
.user-text :deep(h2) {
  font-size: var(--step-2);
}
.user-text :deep(h3) {
  font-size: var(--step-1);
}
.user-text :deep(h4),
.user-text :deep(h5),
.user-text :deep(h6) {
  font-size: var(--step-0);
}
.user-text :deep(:is(h1, h2, h3, h4, h5, h6):not(:first-child)) {
  margin-top: 1.4em;
}
.user-text :deep(p),
.user-text :deep(ul),
.user-text :deep(ol),
.user-text :deep(blockquote),
.user-text :deep(pre),
.user-text :deep(hr) {
  margin-bottom: 0;
}
.user-text :deep(ul),
.user-text :deep(ol) {
  padding-left: 1.5em;
}
.user-text :deep(ul) {
  list-style: disc outside;
}
.user-text :deep(ul ul) {
  list-style-type: circle;
}
.user-text :deep(ol) {
  list-style: decimal outside;
}
.user-text :deep(li + li) {
  margin-top: 0.3em;
}
.user-text :deep(a) {
  color: var(--vp-c-brand-1);
  text-decoration: underline;
  text-underline-offset: 0.18em;
}
.user-text :deep(blockquote) {
  margin-left: 0;
  padding-left: 1em;
  border-left: 3px solid var(--vp-c-divider);
  color: var(--vp-c-text-2);
}
.user-text :deep(code),
.user-text :deep(pre) {
  font-family: var(--vp-font-family-mono);
  font-size: 0.85em;
  background: var(--fp-bar-bg);
  border-radius: 6px;
}
.user-text :deep(code) {
  padding: 0.15em 0.4em;
}
.user-text :deep(pre) {
  padding: 0.8em 1em;
  overflow-x: auto;
}
.user-text :deep(pre code) {
  padding: 0;
  background: none;
}
.user-text :deep(hr) {
  border: 0;
  border-top: 1px solid var(--vp-c-divider);
}
.user-text :deep(img) {
  max-width: 100%;
  height: auto;
  border-radius: 8px;
}
.user-text :deep(table) {
  border-collapse: collapse;
}
.user-text :deep(th),
.user-text :deep(td) {
  padding: 0.35em 0.7em;
  border: 1px solid var(--vp-c-divider);
}
.ladder {
  display: grid;
  gap: 0.5em;
  padding: 0;
  margin-top: 1em !important;
  list-style: none;
  line-height: 1.4;
}
.ladder li {
  display: grid;
  grid-template-columns: 7.5em 1fr;
  gap: 0.6em;
  align-items: baseline;
  font-size: var(--step-1);
}
.ladder .punct {
  display: block;
  font-size: 0.85em;
}
.ladder .code {
  font-weight: var(--w-bold);
}
.ladder .code small {
  display: block;
  font-size: 0.8em;
  font-weight: var(--w-body);
  letter-spacing: 0;
  text-transform: none;
}
.snippets {
  display: grid;
  gap: 0.8em;
  margin-top: 1em !important;
}
.snippet-group {
  display: grid;
  gap: 0.4em;
}
/* pre and code default to the browser's monospace font: use the card's font instead */
.snippet,
.snippet code {
  font-family: inherit;
}
.snippet {
  margin: 0;
  padding: 0.9em 1.1em;
  overflow-x: auto;
  font-size: 0.9em;
  line-height: 1.6;
  tab-size: 2;
  overflow-wrap: normal;
  background: var(--fp-bar-bg);
  border-radius: 8px;
}
.samples {
  display: grid;
  gap: 0.9em;
  padding: 0;
  margin-top: 1em !important;
  list-style: none;
  line-height: 1.55;
}
.samples li {
  display: grid;
  grid-template-columns: 2.2em 1fr;
  gap: 0.6em;
  align-items: baseline;
}
.code {
  font-size: var(--step--1);
  font-weight: var(--w-bold);
  text-transform: uppercase;
  letter-spacing: 0.06em;
  color: var(--vp-c-text-3);
}
</style>
