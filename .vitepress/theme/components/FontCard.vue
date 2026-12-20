<script setup lang="ts">
import { computed, watchEffect } from 'vue'
import type { Card } from '../composables/useFontStore'
import { clampSize } from '../composables/useFontStore'
import { findFont, uprightWeights } from '../composables/fonts'
import { formatScale, SCALES, SIZE_MAX, SIZE_MIN, WEIGHT_NAMES } from '../composables/type-scale'
import { loadSpecimen } from '../composables/useGoogleFont'
import { toneStyle } from '../composables/palette'
import FontSearch from './FontSearch.vue'
import FontSample from './FontSample.vue'

const props = defineProps<{ card: Card; duplicate?: boolean }>()
const emit = defineEmits<{ font: [family: string]; duplicate: []; remove: [] }>()

const weights = computed(() => uprightWeights(findFont(props.card.font)))
const known = computed(() => !!findFont(props.card.font))

watchEffect(() => loadSpecimen(props.card.font, props.card.weight))

function onSize(event: Event) {
  const input = event.target as HTMLInputElement
  if (input.value === '') return
  props.card.size = clampSize(Number(input.value))
}
</script>

<template>
  <section :id="`card-${card.id}`" class="card" :class="{ dup: duplicate }" :title="duplicate ? 'This font is used by more than one card' : undefined" :style="toneStyle(card.tone)" :aria-label="`${card.font} specimen`">
    <header class="bar">
      <div class="row">
        <FontSearch :model-value="card.font" @update:model-value="emit('font', $event)" />
        <div class="actions">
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
        </div>
      </div>
      <div class="row controls">
        <label class="ctl">
          <span>Scale</span>
          <select v-model.number="card.scale">
            <option v-for="s in SCALES" :key="s.value" :value="s.value">{{ formatScale(s.value) }} · {{ s.name }}</option>
          </select>
        </label>
        <label class="ctl">
          <span>Size</span>
          <span class="unit">
            <input type="number" :min="SIZE_MIN" :max="SIZE_MAX" step="1" inputmode="numeric" :value="card.size" @change="onSize" />
            <i>px</i>
          </span>
        </label>
        <label class="ctl">
          <span>Weight</span>
          <select v-model.number="card.weight">
            <option v-for="w in weights" :key="w" :value="w">{{ w }} · {{ WEIGHT_NAMES[w] ?? '' }}</option>
          </select>
        </label>
      </div>
    </header>
    <p v-if="!known" class="warn">“{{ card.font }}” isn’t in the bundled font list. Showing it only if Google Fonts has it.</p>
    <div class="body">
      <FontSample :family="card.font" :size="card.size" :scale="card.scale" :weight="card.weight" />
    </div>
  </section>
</template>

<style scoped>
.card {
  min-width: 0;
  /* Anchored badges and the sticky top bar: keep the card clear of both when scrolled into view */
  scroll-margin-top: calc(var(--vp-nav-height) + 72px);
  /* Own stacking context: keeps inner z-indexes contained and lets one card be lifted as a whole */
  position: relative;
  z-index: var(--card-z, 0);
  background: var(--card-light);
  border: 1px solid var(--vp-c-divider);
  border-radius: 14px;
  box-shadow: var(--vp-shadow-1);
  display: flex;
  flex-direction: column;
}
/* The open font search overlaps the cards below, so the card being used goes on top */
.card:focus-within {
  z-index: calc(var(--card-z, 0) + 10);
}
.dark .card {
  background: var(--card-dark);
}
/* Same font on more than one card */
.card.dup {
  outline: 1px solid var(--vp-c-danger-1);
  outline-offset: 0;
}
.bar {
  position: relative;
  display: grid;
  gap: 14px;
  padding: 16px 18px;
  background: var(--fp-bar-bg);
  border-bottom: 1px solid var(--vp-c-divider);
  border-radius: 14px 14px 0 0;
}
.row {
  display: flex;
  align-items: center;
  gap: 8px;
}
.controls {
  flex-wrap: wrap;
  gap: 10px 18px;
}
.actions {
  display: flex;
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
.ctl {
  display: flex;
  align-items: center;
  gap: 8px;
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
.warn {
  margin: 0;
  padding: 8px 14px;
  font-size: 12px;
  color: var(--vp-c-warning-1);
  background: var(--vp-c-warning-soft);
}
.body {
  flex: 1;
  padding: 32px 32px 40px;
  min-width: 0;
}
</style>
