<script setup lang="ts">
import { computed, nextTick, ref, useId, watch } from 'vue'
import { findFont, fontStack, searchFonts } from '../composables/fonts'
import { loadPreview } from '../composables/useGoogleFont'

const props = defineProps<{ modelValue: string; label?: string }>()
const emit = defineEmits<{ 'update:modelValue': [family: string] }>()

const open = ref(false)
const query = ref('')
const active = ref(0)
const input = ref<HTMLInputElement>()
const list = ref<HTMLElement>()

const results = computed(() => searchFonts(query.value, 30))
const listId = `fs-${useId()}`

watch(results, (rows) => {
  active.value = 0
  if (open.value) rows.forEach((r) => loadPreview(r.f))
})

function show() {
  open.value = true
  query.value = ''
  results.value.forEach((r) => loadPreview(r.f))
  nextTick(() => input.value?.select())
}

function hide() {
  open.value = false
  query.value = ''
}

function choose(family: string) {
  emit('update:modelValue', family)
  hide()
  input.value?.blur()
}

function move(delta: number) {
  if (!open.value) return show()
  const n = results.value.length
  if (!n) return
  active.value = (active.value + delta + n) % n
  nextTick(() => list.value?.querySelector('[aria-selected="true"]')?.scrollIntoView({ block: 'nearest' }))
}

function onEnter() {
  const hit = results.value[active.value]
  if (open.value && hit) choose(hit.f)
}

const shown = computed(() => (open.value ? query.value : props.modelValue))
const unknown = computed(() => !findFont(props.modelValue))
</script>

<template>
  <div class="fs">
    <svg class="fs-icon" viewBox="0 0 20 20" width="16" height="16" aria-hidden="true">
      <circle cx="8.5" cy="8.5" r="5.5" fill="none" stroke="currentColor" stroke-width="1.6" />
      <path d="m13 13 4 4" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" />
    </svg>
    <input
      ref="input"
      class="fs-input"
      type="text"
      role="combobox"
      autocomplete="off"
      spellcheck="false"
      :aria-label="label ?? 'Search Google Fonts'"
      :aria-expanded="open"
      :aria-controls="listId"
      :aria-activedescendant="open && results.length ? `${listId}-${active}` : undefined"
      :placeholder="open ? 'Search Google Fonts…' : 'Pick a font'"
      :value="shown"
      :class="{ unknown }"
      @focus="show"
      @input="query = ($event.target as HTMLInputElement).value"
      @blur="hide"
      @keydown.down.prevent="move(1)"
      @keydown.up.prevent="move(-1)"
      @keydown.enter.prevent="onEnter"
      @keydown.esc.prevent="hide(); input?.blur()"
    />
    <ul v-if="open" :id="listId" ref="list" class="fs-list" role="listbox">
      <li
        v-for="(font, i) in results"
        :id="`${listId}-${i}`"
        :key="font.f"
        role="option"
        class="fs-option"
        :class="{ active: i === active }"
        :aria-selected="i === active"
        @mousedown.prevent="choose(font.f)"
        @mousemove="active = i"
      >
        <span class="fs-name" :style="{ fontFamily: fontStack(font.f) }">{{ font.f }}</span>
        <span class="fs-cat">{{ font.c }}</span>
      </li>
      <li v-if="!results.length" class="fs-empty">No fonts match “{{ query }}”</li>
    </ul>
  </div>
</template>

<style scoped>
.fs {
  position: relative;
  flex: 1 1 200px;
  min-width: 0;
}
.fs-icon {
  position: absolute;
  left: 10px;
  top: 50%;
  transform: translateY(-50%);
  color: var(--vp-c-text-3);
  pointer-events: none;
}
.fs-input {
  width: 100%;
  height: 36px;
  padding: 0 10px 0 32px;
  font: 500 14px/1 var(--vp-font-family-base);
  color: var(--vp-c-text-1);
  background: var(--vp-c-bg);
  border: 1px solid var(--vp-c-divider);
  border-radius: 8px;
  outline: none;
  transition: border-color 0.15s, box-shadow 0.15s;
}
.fs-input:hover {
  border-color: var(--vp-c-text-3);
}
.fs-input:focus {
  border-color: var(--vp-c-brand-1);
  box-shadow: 0 0 0 3px var(--vp-c-brand-soft);
}
.fs-input.unknown {
  color: var(--vp-c-danger-1);
}
.fs-list {
  position: absolute;
  z-index: 30;
  top: calc(100% + 6px);
  left: 0;
  right: 0;
  min-width: 260px;
  max-height: 320px;
  overflow-y: auto;
  margin: 0;
  padding: 4px;
  list-style: none;
  background: var(--vp-c-bg-elv);
  border: 1px solid var(--vp-c-divider);
  border-radius: 10px;
  box-shadow: var(--vp-shadow-3);
}
.fs-option {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 12px;
  padding: 7px 10px;
  border-radius: 6px;
  cursor: pointer;
}
.fs-option.active {
  background: var(--vp-c-brand-soft);
}
.fs-name {
  font-size: 17px;
  line-height: 1.3;
  color: var(--vp-c-text-1);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.fs-cat {
  flex: none;
  font-size: 11px;
  color: var(--vp-c-text-3);
}
.fs-empty {
  padding: 10px;
  font-size: 13px;
  color: var(--vp-c-text-2);
}
</style>
