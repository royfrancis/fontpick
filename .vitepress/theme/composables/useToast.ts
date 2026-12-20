import { reactive } from 'vue'

/** One message at a time, bottom of the screen. An `undo` callback adds an Undo button. */
export const toast = reactive<{ message: string; undo: (() => void) | null }>({ message: '', undo: null })

let timer: ReturnType<typeof setTimeout> | undefined

export function hideToast() {
  clearTimeout(timer)
  toast.message = ''
  toast.undo = null
}

export function showToast(message: string, undo?: () => void, ms = undo ? 7000 : 2200) {
  clearTimeout(timer)
  toast.message = message
  toast.undo = undo ?? null
  timer = setTimeout(hideToast, ms)
}
