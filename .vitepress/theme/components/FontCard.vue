<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watchEffect } from 'vue'
import type { Card } from '../composables/useFontStore'
import { clampSize } from '../composables/useFontStore'
import { findFont, fontStack, uprightWeights } from '../composables/fonts'
import { view } from '../composables/useView'
import { formatScale, SCALES, SIZE_MAX, SIZE_MIN, WEIGHT_NAMES } from '../composables/type-scale'
import { loadAllWeights, loadSpecimen } from '../composables/useGoogleFont'
import { toneStyle } from '../composables/palette'
import { cardCss } from '../composables/css-export'
import { showToast } from '../composables/useToast'
import Dropdown from './Dropdown.vue'
import FontSearch from './FontSearch.vue'
import FontSample from './FontSample.vue'

const props = defineProps<{ card: Card; duplicate?: boolean }>()
const emit = defineEmits<{ font: [family: string]; duplicate: []; remove: [] }>()

const weights = computed(() => uprightWeights(findFont(props.card.font)))
const known = computed(() => !!findFont(props.card.font))
const hasItalic = computed(() => !!findFont(props.card.font)?.i.length)
const italic = computed(() => props.card.italic && hasItalic.value)

// Only ask Google for this card's font once it is near the viewport
const root = ref<HTMLElement>()
const near = ref(false)
let observer: IntersectionObserver | undefined
onMounted(() => {
  if (!('IntersectionObserver' in window) || !root.value) return void (near.value = true)
  observer = new IntersectionObserver(
    ([entry]) => {
      if (!entry.isIntersecting) return
      near.value = true
      observer?.disconnect()
    },
    { rootMargin: '600px 0px' }
  )
  observer.observe(root.value)
})
onBeforeUnmount(() => observer?.disconnect())
watchEffect(() => near.value && loadSpecimen(props.card.font, props.card.weight, props.card.body, italic.value))
watchEffect(() => near.value && view.ladder && loadAllWeights(props.card.font, italic.value))

// The title is the font's name in its own face; clicking it swaps in the search
const editing = ref(false)
const titleBtn = ref<HTMLButtonElement>()
function doneEditing() {
  if (!editing.value) return
  editing.value = false
  nextTick(() => titleBtn.value?.focus())
}

async function copyCss() {
  try {
    await navigator.clipboard.writeText(cardCss(props.card))
    showToast(`CSS for ${props.card.font} copied`)
  } catch {
    showToast('Could not copy to the clipboard')
  }
}

function onSize(event: Event) {
  const input = event.target as HTMLInputElement
  if (input.value === '') return
  props.card.size = clampSize(Number(input.value))
}
</script>

<template>
  <section :id="`card-${card.id}`" ref="root" class="card" :class="{ dup: duplicate }" :title="duplicate ? 'This font is used by more than one card' : undefined" :style="toneStyle(card.tone, view.neutral)" :aria-label="`${card.font} specimen`">
    <header class="bar">
      <div class="row">
        <FontSearch v-if="editing" autofocus :model-value="card.font" @update:model-value="emit('font', $event)" @close="doneEditing" />
        <button
          v-else
          ref="titleBtn"
          type="button"
          class="title"
          :class="{ unknown: !known }"
          :style="{ fontFamily: fontStack(card.font), fontWeight: card.weight }"
          title="Change font"
          @click="editing = true"
        >
          <span class="name">{{ card.font }}</span>
          <svg viewBox="0 0 20 20" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="m5 8 5 5 5-5" />
          </svg>
        </button>
        <div class="actions">
          <button type="button" class="icon" title="Copy CSS" aria-label="Copy CSS" @click="copyCss">
            <svg viewBox="0 0 20 20" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">
              <path d="m7 6-4 4 4 4M13 6l4 4-4 4M11.5 4l-3 12" />
            </svg>
          </button>
          <button
            type="button"
            class="icon star"
            :class="{ on: card.starred }"
            :title="card.starred ? 'Starred: saved in this browser' : 'Star to save this font'"
            :aria-label="card.starred ? 'Remove star' : 'Star this font'"
            :aria-pressed="card.starred"
            @click="card.starred = !card.starred"
          >
            <svg viewBox="0 0 20 20" width="17" height="17" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" :fill="card.starred ? 'currentColor' : 'none'">
              <path d="m10 2.8 2.2 4.6 5 .7-3.6 3.5.9 5-4.5-2.4-4.5 2.4.9-5L2.8 8.1l5-.7L10 2.8Z" />
            </svg>
          </button>
          <button type="button" class="icon" title="Duplicate card" aria-label="Duplicate card" @click="emit('duplicate')">
            <svg viewBox="0 0 20 20" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round">
              <rect x="7" y="7" width="9" height="9" rx="2" />
              <path d="M13 7V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2h2" />
            </svg>
          </button>
          <button type="button" class="icon" title="Remove card" aria-label="Remove card" @click="emit('remove')">
            <svg viewBox="0 0 20 20" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round">
              <path d="m5 5 10 10M15 5 5 15" />
            </svg>
          </button>
          <Dropdown align="end" label="Type settings">
            <template #trigger="{ open, toggle }">
              <button type="button" class="icon" title="Type settings" aria-label="Type settings" aria-haspopup="true" :aria-expanded="open" @click="toggle">
                <svg viewBox="0 0 20 20" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-hidden="true">
                  <path d="M3 5.5h8M15 5.5h2M3 14.5h2M9 14.5h8" />
                  <circle cx="13" cy="5.5" r="2" />
                  <circle cx="7" cy="14.5" r="2" />
                </svg>
              </button>
            </template>
            <div class="settings">
              <label class="ctl">
                <span>Size</span>
                <span class="unit">
                  <input type="number" :min="SIZE_MIN" :max="SIZE_MAX" step="1" inputmode="numeric" :value="card.size" @change="onSize" />
                  <i>px</i>
                </span>
              </label>
              <label class="ctl">
                <span>Scale</span>
                <select v-model.number="card.scale">
                  <option v-for="s in SCALES" :key="s.value" :value="s.value">{{ formatScale(s.value) }} · {{ s.name }}</option>
                </select>
              </label>
              <label class="ctl">
                <span>Body</span>
                <select v-model.number="card.body">
                  <option v-for="w in weights" :key="w" :value="w">{{ w }} · {{ WEIGHT_NAMES[w] ?? '' }}</option>
                </select>
              </label>
              <label class="ctl">
                <span>Heading</span>
                <select v-model.number="card.weight">
                  <option v-for="w in weights" :key="w" :value="w">{{ w }} · {{ WEIGHT_NAMES[w] ?? '' }}</option>
                </select>
              </label>
              <div class="ctl">
                <span>Italic</span>
                <button
                  type="button"
                  class="ital"
                  :class="{ on: italic }"
                  :disabled="!hasItalic"
                  :aria-pressed="italic"
                  :title="hasItalic ? 'Set the specimen in italic' : 'This family has no italic'"
                  @click="card.italic = !card.italic"
                >
                  I
                </button>
              </div>
            </div>
          </Dropdown>
        </div>
      </div>
    </header>
    <p v-if="!known" class="warn">“{{ card.font }}” isn’t in the bundled font list. Showing it only if Google Fonts has it.</p>
    <div class="body">
      <FontSample :family="card.font" :size="card.size" :scale="card.scale" :weight="card.weight" :body="card.body" :italic="card.italic" />
    </div>
  </section>
</template>

<style scoped>
.card {
  min-width: 0;
  /* Anchored badges and the pinned Show bar: keep the card clear of both when scrolled into view */
  scroll-margin-top: calc(var(--vp-nav-height) + 72px);
  /* Own stacking context: keeps inner z-indexes contained and lets one card be lifted as a whole */
  position: relative;
  z-index: var(--card-z, 0);
  --card-bg: var(--card-light);
  --card-radius: 14px;
  background: var(--card-bg);
  border: 1px solid var(--vp-c-divider);
  border-radius: var(--card-radius);
  /* The sticky header stops at this padding, clear of the rounded bottom corners */
  padding-bottom: var(--card-radius);
  box-shadow: var(--vp-shadow-1);
  display: flex;
  flex-direction: column;
}
/* The open font search overlaps the cards below, so the card being used goes on top */
.card:focus-within {
  z-index: calc(var(--card-z, 0) + 10);
}
.dark .card {
  --card-bg: var(--card-dark);
}
/* Same font on more than one card */
.card.dup {
  --dup-glow: inset 0 0 18px color-mix(in srgb, var(--vp-c-danger-1) 35%, transparent);
  outline: 1px solid var(--vp-c-danger-1);
  outline-offset: 0;
  box-shadow: var(--vp-shadow-1), var(--dup-glow);
}
.bar {
  /* Stays below the toolbar until the card ends; tucked 1px under it so no gap shows at fractional sizes */
  position: sticky;
  top: calc(var(--fp-toolbar-top) + var(--fp-toolbar-height) - 1px);
  z-index: 1;
  display: grid;
  /* Let rows shrink below their content width so a long font name is truncated instead of pushing the buttons out */
  grid-template-columns: minmax(0, 1fr);
  gap: 14px;
  padding: 16px 18px;
  /* The tint is translucent, so the card colour goes under it to hide the content scrolling past */
  background: linear-gradient(var(--fp-bar-bg), var(--fp-bar-bg)), var(--card-bg);
  border-bottom: 1px solid var(--vp-c-divider);
  border-radius: var(--card-radius) var(--card-radius) 0 0;
}
/* The opaque header covers the card's glow, so it is redrawn here under the tint, without a bottom edge */
.card.dup .bar {
  background: var(--card-bg);
}
.card.dup .bar::before {
  content: '';
  position: absolute;
  inset: 0 0 -36px;
  z-index: -1;
  clip-path: inset(0 0 36px);
  border-radius: inherit;
  box-shadow: inset 0 0 0 100vmax var(--fp-bar-bg), var(--dup-glow);
  pointer-events: none;
}
.row {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
}
.title {
  display: flex;
  align-items: center;
  flex: 1 1 200px;
  gap: 8px;
  min-width: 0;
  padding: 2px 8px 2px 0;
  font-size: 22px;
  line-height: 1.3;
  color: var(--vp-c-text-1);
  text-align: left;
  background: none;
  border: 0;
  border-radius: 8px;
  cursor: pointer;
}
.title .name {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.title svg {
  flex: none;
  color: var(--vp-c-text-3);
}
.title:hover svg {
  color: var(--vp-c-text-1);
}
.title:focus-visible {
  outline: 2px solid var(--vp-c-brand-1);
  outline-offset: 2px;
}
.title.unknown {
  color: var(--vp-c-danger-1);
}
.actions {
  display: flex;
  flex: none;
  gap: 2px;
}
.icon {
  display: grid;
  place-items: center;
  width: 32px;
  height: 32px;
  color: var(--vp-c-text-2);
  background: none;
  border: 0;
  border-radius: 8px;
  cursor: pointer;
}
.icon:hover {
  color: var(--vp-c-text-1);
  background: var(--vp-c-default-soft);
}
.icon.star.on,
.icon.star.on:hover {
  color: var(--fp-star);
}
.settings {
  display: grid;
  gap: 10px;
  padding: 2px 4px;
}
.ctl {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  font-size: 12px;
  font-weight: 500;
  color: var(--vp-c-text-2);
}
select,
.unit input {
  height: 30px;
  font: 500 13px/1 var(--vp-font-family-base);
  color: var(--vp-c-text-1);
  background: var(--vp-c-bg);
  border: 1px solid var(--vp-c-divider);
  border-radius: 7px;
  outline: none;
}
select {
  padding: 0 6px;
  cursor: pointer;
}
select:hover,
.unit input:hover {
  border-color: var(--vp-c-text-3);
}
select:focus,
.unit input:focus {
  border-color: var(--vp-c-brand-1);
  box-shadow: 0 0 0 3px var(--vp-c-brand-soft);
}
.unit {
  position: relative;
  display: inline-flex;
  align-items: center;
}
.unit input {
  width: 74px;
  padding: 0 28px 0 8px;
  font-variant-numeric: tabular-nums;
}
.unit i {
  position: absolute;
  right: 8px;
  font-style: normal;
  font-size: 11px;
  color: var(--vp-c-text-3);
  pointer-events: none;
}
.ital {
  width: 30px;
  height: 30px;
  font: italic 600 15px/1 Georgia, serif;
  color: var(--vp-c-text-2);
  background: var(--vp-c-bg);
  border: 1px solid var(--vp-c-divider);
  border-radius: 7px;
  cursor: pointer;
}
.ital:hover:not(:disabled) {
  border-color: var(--vp-c-text-3);
}
.ital.on {
  color: var(--vp-button-brand-text);
  background: var(--vp-button-brand-bg);
  border-color: transparent;
}
.ital:disabled {
  opacity: 0.4;
  cursor: not-allowed;
}
.warn {
  margin: 0;
  padding: 8px 14px;
  font-size: 12px;
  color: var(--vp-c-warning-1);
  background: var(--vp-c-warning-soft);
}
.body {
  flex: 1;
  padding: 32px 32px calc(40px - var(--card-radius));
  min-width: 0;
}
/* Narrow screens: the name sits centred above its buttons */
@media (max-width: 640px) {
  .row {
    flex-wrap: wrap;
    justify-content: center;
  }
  .title,
  .row :deep(.fs) {
    flex-basis: 100%;
  }
  .title {
    justify-content: center;
    padding-right: 0;
  }
}
</style>
