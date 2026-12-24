<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import config from '../../../fontpick.config'
import { clampSize, useFontStore } from '../composables/useFontStore'
import type { PageId } from '../composables/useFontStore'
import { formatScale, SCALES, SIZE_MAX, SIZE_MIN } from '../composables/type-scale'
import { toneStyle } from '../composables/palette'
import { applyPageContent, view } from '../composables/useView'
import { ensureMarkdown } from '../composables/useMarkdown'
import { hideToast, showToast, toast } from '../composables/useToast'
import Dropdown from './Dropdown.vue'
import FontCard from './FontCard.vue'

const props = defineProps<{ page: PageId }>()

const store = useFontStore(props.page)
const { state } = store
const page = config.pages[props.page]
const copied = ref(false)

// The toolbar wraps on narrow screens, so its height is measured for the card headers that stick below it
const toolbar = ref<HTMLElement>()
const toolbarHeight = ref(0)
let toolbarObserver: ResizeObserver | undefined

applyPageContent(props.page, page.view)

// Fonts used by more than one card on this page (names compared ignoring case)
const duplicates = computed(() => {
  const counts = new Map<string, number>()
  for (const c of state.cards) counts.set(c.font.toLowerCase(), (counts.get(c.font.toLowerCase()) ?? 0) + 1)
  return new Set([...counts].filter(([, n]) => n > 1).map(([font]) => font))
})

const starredCount = computed(() => state.cards.filter((c) => c.starred).length)

// Number of view options switched on, shown on the View button
const viewCount = computed(
  () => [view.headline, view.article, view.characters, view.languages, view.code, view.ladder, view.user, view.starredOnly, view.sort, view.neutral].filter(Boolean).length
)

// Alphabetical order is a view only: the underlying card order is kept, so unchecking restores it
const ordered = computed(() =>
  view.sort ? [...state.cards].sort((a, b) => a.font.localeCompare(b.font, undefined, { sensitivity: 'base' })) : state.cards
)
const visible = computed(() => (view.starredOnly ? ordered.value.filter((c) => c.starred) : ordered.value))

/** Jump to a card from its badge. */
function reveal(card: { id: string }) {
  document.getElementById(`card-${card.id}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
}

function onKey(event: KeyboardEvent) {
  if (event.key === 'Escape' && view.focus) view.focus = false
}

watch(() => view.user, (on) => on && ensureMarkdown())

onMounted(() => {
  // The filter belongs to the page, so it starts off
  view.starredOnly = false
  view.focus = false
  store.init()
  if (view.user) ensureMarkdown()
  window.addEventListener('keydown', onKey)
  toolbarObserver = new ResizeObserver(() => {
    toolbarHeight.value = toolbar.value?.getBoundingClientRect().height ?? 0
  })
  if (toolbar.value) toolbarObserver.observe(toolbar.value)
})
onBeforeUnmount(() => {
  window.removeEventListener('keydown', onKey)
  toolbarObserver?.disconnect()
  hideToast()
})

function add() {
  view.starredOnly = false
  store.add()
}

function remove(id: string) {
  const font = state.cards.find((c) => c.id === id)?.font
  const undo = store.remove(id)
  if (undo) showToast(`Removed ${font}`, undo)
}

function reset() {
  showToast(starredCount.value ? 'Reset to defaults, stars cleared' : 'Reset to defaults', store.reset())
}

function clear() {
  if (!state.cards.length) return
  const n = state.cards.length
  showToast(`Cleared ${n} ${n === 1 ? 'font' : 'fonts'}`, store.clear())
}

function applyScale(event: Event) {
  const select = event.target as HTMLSelectElement
  const value = Number(select.value)
  state.cards.forEach((c) => (c.scale = value))
  select.value = ''
}

function applySize(event: Event) {
  const input = event.target as HTMLInputElement
  if (input.value === '') return
  const value = clampSize(Number(input.value))
  state.cards.forEach((c) => (c.size = value))
  input.value = ''
}

async function share() {
  try {
    await navigator.clipboard.writeText(store.shareUrl())
    copied.value = true
    setTimeout(() => (copied.value = false), 1800)
  } catch {
    window.prompt('Copy this link', store.shareUrl())
  }
}
</script>

<template>
  <div class="fp" :class="{ focus: view.focus }" :style="{ '--fp-toolbar-height': `${toolbarHeight}px` }">
    <div v-if="view.focus" class="veil" aria-hidden="true" @click="view.focus = false"></div>
    <div class="intro">
      <h1>{{ page.title }}</h1>
      <p>{{ page.description }}</p>
    </div>

    <ul v-if="visible.length" class="badges" aria-label="Fonts on this page">
      <li v-for="card in visible" :key="card.id" class="badge" :class="{ starred: card.starred }" :style="toneStyle(card.tone, view.neutral)">
        <button type="button" class="badge-name" :title="`Go to ${card.font}`" @click="reveal(card)">
          <svg v-if="card.starred" viewBox="0 0 20 20" width="11" height="11" fill="currentColor" aria-hidden="true">
            <path d="m10 2.8 2.2 4.6 5 .7-3.6 3.5.9 5-4.5-2.4-4.5 2.4.9-5L2.8 8.1l5-.7L10 2.8Z" />
          </svg>
          {{ card.font }}
        </button>
        <button type="button" class="badge-x" :title="`Remove ${card.font}`" :aria-label="`Remove ${card.font}`" @click="remove(card.id)">
          <svg viewBox="0 0 12 12" width="9" height="9" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true">
            <path d="m2 2 8 8M10 2 2 10" />
          </svg>
        </button>
      </li>
    </ul>

    <div ref="toolbar" class="toolbar" role="group" aria-label="Page tools">
      <Dropdown label="View options">
        <template #trigger="{ open, toggle }">
          <button type="button" class="btn" aria-haspopup="true" :aria-expanded="open" @click="toggle">
            View
            <span v-if="viewCount" class="count">{{ viewCount }}</span>
            <svg class="caret" viewBox="0 0 12 12" width="10" height="10" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m2.5 4.5 3.5 3.5 3.5-3.5" /></svg>
          </button>
        </template>
        <span class="menu-label">Card content</span>
        <label class="opt"><input v-model="view.headline" type="checkbox" /> Headline</label>
        <label class="opt"><input v-model="view.article" type="checkbox" /> Article</label>
        <label class="opt"><input v-model="view.characters" type="checkbox" /> Characters</label>
        <label class="opt"><input v-model="view.languages" type="checkbox" /> Languages</label>
        <label class="opt"><input v-model="view.code" type="checkbox" /> Code</label>
        <label class="opt"><input v-model="view.ladder" type="checkbox" /> Weights</label>
        <label class="opt"><input v-model="view.user" type="checkbox" /> User</label>
        <span class="menu-label">Cards</span>
        <label class="opt"><input v-model="view.starredOnly" type="checkbox" /> Starred only ({{ starredCount }})</label>
        <label class="opt"><input v-model="view.sort" type="checkbox" /> Sort A–Z</label>
        <label class="opt"><input v-model="view.neutral" type="checkbox" /> Neutral cards</label>
        <div class="field columns" role="group" aria-label="Columns">
          <span>Columns</span>
          <span class="seg">
            <button v-for="n in [2, 3]" :key="n" type="button" :class="{ on: view.columns === n }" :aria-pressed="view.columns === n" @click="view.columns = n">{{ n }}</button>
          </span>
        </div>
      </Dropdown>

      <Dropdown label="Apply to all cards">
        <template #trigger="{ open, toggle }">
          <button type="button" class="btn" aria-haspopup="true" :aria-expanded="open" @click="toggle">
            Apply to all
            <svg class="caret" viewBox="0 0 12 12" width="10" height="10" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m2.5 4.5 3.5 3.5 3.5-3.5" /></svg>
          </button>
        </template>
        <div class="field">
          <label for="all-scale">Scale</label>
          <select id="all-scale" @change="applyScale">
            <option value="" selected disabled>Choose…</option>
            <option v-for="s in SCALES" :key="s.value" :value="s.value">{{ formatScale(s.value) }}</option>
          </select>
        </div>
        <div class="field">
          <label for="all-size">Size</label>
          <input id="all-size" type="number" :min="SIZE_MIN" :max="SIZE_MAX" placeholder="px" @change="applySize" />
        </div>
      </Dropdown>

      <span class="spacer"></span>

      <button
        type="button"
        class="btn icon"
        :disabled="!state.cards.length"
        :aria-label="copied ? 'Link copied' : 'Share this page'"
        :title="copied ? 'Link copied' : state.cards.length ? `Copy a link to this page with its ${state.cards.length} ${state.cards.length === 1 ? 'font' : 'fonts'}` : 'Add some fonts to share them'"
        @click="share"
      >
        <svg v-if="copied" viewBox="0 0 20 20" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <path d="m4 10.5 4 4 8-9" />
        </svg>
        <svg v-else viewBox="0 0 20 20" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <path d="M8.5 11.5a3.5 3.5 0 0 0 5 0l2.5-2.5a3.5 3.5 0 0 0-5-5l-1 1M11.5 8.5a3.5 3.5 0 0 0-5 0L4 11a3.5 3.5 0 0 0 5 5l1-1" />
        </svg>
      </button>
      <button
        type="button"
        class="btn focus-btn"
        :class="{ on: view.focus, icon: !view.focus }"
        :aria-pressed="view.focus"
        :aria-label="view.focus ? 'Exit focus' : 'Focus'"
        title="Dim everything except the cards (Esc to exit)"
        @click="view.focus = !view.focus"
      >
        <svg viewBox="0 0 20 20" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <path d="M2 10s3-5.5 8-5.5S18 10 18 10s-3 5.5-8 5.5S2 10 2 10Z" />
          <circle cx="10" cy="10" r="2.3" />
        </svg>
        <template v-if="view.focus">Exit focus</template>
      </button>
      <button type="button" class="btn primary" @click="add">
        <svg viewBox="0 0 20 20" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">
          <path d="M10 4v12M4 10h12" />
        </svg>
        Add card
      </button>
      <Dropdown align="end" label="More actions">
        <template #trigger="{ open, toggle }">
          <button type="button" class="btn icon" aria-label="More actions" title="More actions" aria-haspopup="true" :aria-expanded="open" @click="toggle">
            <svg viewBox="0 0 20 20" width="15" height="15" fill="currentColor" aria-hidden="true">
              <circle cx="4.5" cy="10" r="1.6" />
              <circle cx="10" cy="10" r="1.6" />
              <circle cx="15.5" cy="10" r="1.6" />
            </svg>
          </button>
        </template>
        <template #default="{ close }">
          <button type="button" class="menu-item" @click="reset(); close()">Reset to defaults</button>
          <button type="button" class="menu-item" :disabled="!state.cards.length" title="Remove all fonts from this page" @click="clear(); close()">Clear all fonts</button>
        </template>
      </Dropdown>
    </div>

    <div v-if="view.user" class="user-box">
      <label for="user-text">Your text <span>Markdown supported</span></label>
      <textarea
        id="user-text"
        v-model="view.userText"
        rows="3"
        spellcheck="false"
        placeholder="Type or paste your own text, Markdown allowed. It is shown at the bottom of every card."
      ></textarea>
    </div>

    <div class="grid" :class="{ three: view.columns === 3 }">
      <FontCard
        v-for="card in visible"
        :key="card.id"
        :card="card"
        :duplicate="duplicates.has(card.font.toLowerCase())"
        @font="store.setFont(card, $event)"
        @duplicate="store.duplicate(card.id)"
        @remove="remove(card.id)"
      />
    </div>
    <div v-if="toast.message" class="toast" role="status" aria-live="polite">
      <span>{{ toast.message }}</span>
      <button v-if="toast.undo" type="button" @click="toast.undo?.(); hideToast()">Undo</button>
    </div>
    <p v-if="!visible.length" class="empty">
      {{ view.starredOnly ? 'No starred fonts yet. Click ★ on a card to save it.' : 'No cards yet. Use “Add card” to start comparing.' }}
    </p>
  </div>
</template>

<style scoped>
.fp {
  --fp-toolbar-top: var(--vp-nav-height);
  max-width: 1440px;
  margin: 0 auto;
  padding: 0 24px 80px;
}
.toolbar {
  position: sticky;
  top: var(--fp-toolbar-top);
  z-index: 20;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  margin: 0 -24px 28px;
  padding: 12px 24px;
  background: var(--vp-c-bg);
  border-bottom: 1px solid var(--vp-c-divider);
}
.spacer {
  flex: 1;
}
h1 {
  margin: 0;
  font-size: 28px;
  line-height: 1.2;
  letter-spacing: -0.02em;
  border: 0;
  padding: 0;
}
.intro {
  margin: 20px 0 24px;
}
.intro p {
  margin: 6px 0 0;
  color: var(--vp-c-text-2);
  font-size: 15px;
}
.menu-label {
  display: block;
  padding: 6px 8px 4px;
  font-size: 11px;
  font-weight: 600;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  color: var(--vp-c-text-3);
}
.menu-label:not(:first-child) {
  margin-top: 6px;
  border-top: 1px solid var(--vp-c-divider);
  padding-top: 10px;
}
.opt,
.menu-item {
  display: flex;
  align-items: center;
  gap: 8px;
  width: 100%;
  padding: 7px 8px;
  font: 500 13px/1.2 var(--vp-font-family-base);
  color: var(--vp-c-text-1);
  text-align: left;
  background: none;
  border: 0;
  border-radius: 6px;
  cursor: pointer;
  white-space: nowrap;
}
.opt:hover,
.menu-item:hover:not(:disabled) {
  background: var(--vp-c-default-soft);
}
.menu-item:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}
.opt input {
  width: 15px;
  height: 15px;
  margin: 0;
  accent-color: var(--vp-c-brand-1);
  cursor: pointer;
}
.field {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 4px 8px;
  font-size: 13px;
  font-weight: 500;
  color: var(--vp-c-text-2);
}
.field select,
.field input {
  height: 34px;
  font: 500 13px/1 var(--vp-font-family-base);
  color: var(--vp-c-text-1);
  background: var(--vp-c-bg);
  border: 1px solid var(--vp-c-divider);
  border-radius: 8px;
  outline: none;
}
.field select {
  padding: 0 6px;
}
.field input {
  width: 80px;
  padding: 0 8px;
}
.field select:focus,
.field input:focus {
  border-color: var(--vp-c-brand-1);
  box-shadow: 0 0 0 3px var(--vp-c-brand-soft);
}
.seg {
  display: flex;
  gap: 2px;
  padding: 2px;
  background: var(--vp-c-default-soft);
  border-radius: 8px;
}
.seg button {
  width: 32px;
  height: 26px;
  font: 600 13px/1 var(--vp-font-family-base);
  color: var(--vp-c-text-2);
  background: none;
  border: 0;
  border-radius: 6px;
  cursor: pointer;
}
.seg button:hover {
  color: var(--vp-c-text-1);
}
.seg button.on {
  color: var(--vp-button-brand-text);
  background: var(--vp-button-brand-bg);
}
.seg button:focus-visible {
  outline: 2px solid var(--vp-c-brand-1);
  outline-offset: 2px;
}
.btn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  height: 34px;
  padding: 0 14px;
  font: 600 13px/1 var(--vp-font-family-base);
  color: var(--vp-c-text-1);
  background: var(--vp-c-bg);
  border: 1px solid var(--vp-c-divider);
  border-radius: 8px;
  cursor: pointer;
  transition: border-color 0.15s, background-color 0.15s;
}
.btn:hover {
  border-color: var(--vp-c-text-3);
}
.btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}
.btn:disabled:hover {
  border-color: var(--vp-c-divider);
}
.btn.icon {
  justify-content: center;
  width: 34px;
  padding: 0;
}
.btn .caret {
  color: var(--vp-c-text-3);
}
.count {
  min-width: 18px;
  padding: 2px 5px;
  font-size: 11px;
  line-height: 1;
  text-align: center;
  color: var(--vp-c-brand-1);
  background: var(--vp-c-brand-soft);
  border-radius: 999px;
}
.veil {
  position: fixed;
  inset: 0;
  z-index: 100;
  background: rgba(10, 10, 16, 0.8);
  backdrop-filter: blur(1.5px);
  cursor: zoom-out;
}
.dark .veil {
  background: rgba(0, 0, 0, 0.82);
}
/* Above the veil: every card, and the toolbar holding the button that turns focus off */
.fp.focus {
  --card-z: 101;
  /* The shade the veil gives the page, as an opaque colour for areas lifted above it */
  --fp-dim: color-mix(in srgb, #0a0a10 80%, var(--vp-c-bg));
  --fp-dim-line: color-mix(in srgb, #0a0a10 80%, var(--vp-c-divider));
}
.dark .fp.focus {
  --fp-dim: color-mix(in srgb, #000 82%, var(--vp-c-bg));
  --fp-dim-line: color-mix(in srgb, #000 82%, var(--vp-c-divider));
}
.fp.focus .toolbar {
  z-index: 102;
  background: var(--fp-dim);
  border-bottom-color: var(--fp-dim-line);
}
/* Only the background is muted: the title and description stay legible on top of it */
.fp.focus .intro {
  position: relative;
  z-index: 102;
  background: var(--fp-dim);
}
.fp.focus .intro h1 {
  color: var(--vp-c-white);
}
.fp.focus .intro p {
  color: rgba(255, 255, 255, 0.72);
}
.fp.focus .badges {
  position: relative;
  z-index: 102;
}
.focus-btn.on {
  color: var(--vp-button-brand-text);
  background: var(--vp-button-brand-bg);
  border-color: transparent;
}
.btn.primary {
  color: var(--vp-button-brand-text);
  background: var(--vp-button-brand-bg);
  border-color: transparent;
}
.btn.primary:hover {
  background: var(--vp-button-brand-hover-bg);
}
.grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(min(100%, 460px), 1fr));
  gap: 20px;
}
/* Three columns only where they fit; otherwise the grid above applies and the choice is hidden */
@media (min-width: 1360px) {
  .grid.three {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }
}
@media (max-width: 1359.98px) {
  .field.columns {
    display: none;
  }
}
.user-box {
  display: grid;
  gap: 6px;
  margin-bottom: 24px;
}
.user-box label {
  font-size: 12px;
  font-weight: 600;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  color: var(--vp-c-text-3);
}
.user-box label span {
  margin-left: 6px;
  font-weight: 500;
  letter-spacing: 0;
  text-transform: none;
  opacity: 0.8;
}
.user-box textarea {
  width: 100%;
  padding: 10px 12px;
  font: 400 14px/1.5 var(--vp-font-family-base);
  color: var(--vp-c-text-1);
  background: var(--vp-c-bg);
  border: 1px solid var(--vp-c-divider);
  border-radius: 8px;
  outline: none;
  resize: vertical;
}
.user-box textarea:focus {
  border-color: var(--vp-c-brand-1);
  box-shadow: 0 0 0 3px var(--vp-c-brand-soft);
}
.badges {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin: 0 0 24px;
  padding: 0;
  list-style: none;
}
.badge {
  display: inline-flex;
  align-items: center;
  background: var(--card-light);
  border: 1px solid var(--vp-c-divider);
  border-radius: 999px;
  font-size: 12px;
  font-weight: 500;
  line-height: 1;
}
.dark .badge {
  background: var(--card-dark);
}
.badge-name,
.badge-x {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  color: var(--vp-c-text-1);
  background: none;
  border: 0;
  cursor: pointer;
  font: inherit;
}
.badge-name {
  padding: 6px 4px 6px 11px;
  border-radius: 999px 0 0 999px;
}
.badge-name svg {
  color: var(--fp-star);
}
.badge-x {
  justify-content: center;
  width: 24px;
  align-self: stretch;
  color: var(--vp-c-text-2);
  border-radius: 0 999px 999px 0;
}
.badge-name:hover {
  text-decoration: underline;
}
.badge-x:hover {
  color: var(--vp-c-danger-1);
  background: var(--vp-c-danger-soft);
}
.badge-name:focus-visible,
.badge-x:focus-visible {
  outline: 2px solid var(--vp-c-brand-1);
  outline-offset: -2px;
}
.toast {
  position: fixed;
  left: 50%;
  bottom: 24px;
  z-index: 200;
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 10px 14px 10px 18px;
  font-size: 13px;
  font-weight: 500;
  color: var(--vp-c-bg);
  background: var(--vp-c-text-1);
  border-radius: 10px;
  box-shadow: var(--vp-shadow-3);
  transform: translateX(-50%);
  animation: toast-in 0.18s ease-out;
}
.toast button {
  padding: 4px 8px;
  font: 600 13px/1 var(--vp-font-family-base);
  color: #6fc2a3;
  background: none;
  border: 0;
  border-radius: 6px;
  cursor: pointer;
}
/* The toast inverts in dark mode, so the accent needs the dark green there */
.dark .toast button {
  color: #1b4d3e;
}
.toast button:hover {
  text-decoration: underline;
}
@keyframes toast-in {
  from {
    opacity: 0;
    transform: translate(-50%, 8px);
  }
}
@media (prefers-reduced-motion: reduce) {
  .toast {
    animation: none;
  }
}
.empty {
  padding: 64px 0;
  text-align: center;
  color: var(--vp-c-text-2);
}
/* Below this width the theme pins its own "Return to top" bar to the top, so the toolbar sits directly under it */
@media (max-width: 959px) {
  .fp {
    --fp-toolbar-top: 48px;
  }
}
@media (max-width: 640px) {
  .fp {
    padding: 0 16px 64px;
  }
  .toolbar {
    justify-content: center;
    margin: 0 -16px 20px;
    padding: 10px 16px;
  }
  .spacer {
    display: none;
  }
  .badges {
    justify-content: center;
  }
}
</style>
