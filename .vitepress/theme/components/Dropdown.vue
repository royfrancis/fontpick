<script setup lang="ts">
import { onBeforeUnmount, ref, watch } from 'vue'

withDefaults(defineProps<{ align?: 'start' | 'end'; label?: string }>(), { align: 'start' })

const open = ref(false)
const root = ref<HTMLElement>()

function toggle() {
  open.value = !open.value
}

function close() {
  open.value = false
}

function onPointer(event: PointerEvent) {
  if (!root.value?.contains(event.target as Node)) close()
}

function onKey(event: KeyboardEvent) {
  if (event.key === 'Escape') close()
}

watch(open, (on) => {
  const method = on ? 'addEventListener' : 'removeEventListener'
  document[method]('pointerdown', onPointer)
  document[method]('keydown', onKey)
})

onBeforeUnmount(() => {
  document.removeEventListener('pointerdown', onPointer)
  document.removeEventListener('keydown', onKey)
})
</script>

<template>
  <div ref="root" class="dd">
    <slot name="trigger" :open="open" :toggle="toggle" />
    <div v-if="open" class="dd-panel" :class="align" role="group" :aria-label="label">
      <slot :close="close" />
    </div>
  </div>
</template>

<style scoped>
.dd {
  position: relative;
}
.dd-panel {
  position: absolute;
  top: calc(100% + 6px);
  z-index: 30;
  min-width: 220px;
  padding: 8px;
  background: var(--vp-c-bg-elv);
  border: 1px solid var(--vp-c-divider);
  border-radius: 10px;
  box-shadow: var(--vp-shadow-3);
}
.dd-panel.start {
  left: 0;
}
.dd-panel.end {
  right: 0;
}
</style>
