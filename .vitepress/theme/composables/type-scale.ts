export interface ScaleOption {
  value: number
  name: string
}

export const SCALES: ScaleOption[] = [
  { value: 1.067, name: 'Minor second' },
  { value: 1.125, name: 'Major second' },
  { value: 1.2, name: 'Minor third' },
  { value: 1.25, name: 'Major third' },
  { value: 1.333, name: 'Perfect fourth' },
  { value: 1.414, name: 'Augmented fourth' },
  { value: 1.5, name: 'Perfect fifth' },
  { value: 1.618, name: 'Golden ratio' }
]

export const SIZE_MIN = 8
export const SIZE_MAX = 32

/** Font size in px at a step of the scale (0 = base, 1 = base * ratio, -1 = base / ratio). */
export function stepSize(base: number, ratio: number, step: number): number {
  return Math.round(base * Math.pow(ratio, step) * 100) / 100
}

export const STEPS = [-1, 0, 1, 2, 3, 4] as const

/** CSS custom properties `--step--1 … --step-4` (px) for a base size and ratio. */
export function stepVars(base: number, ratio: number): Record<string, string> {
  return Object.fromEntries(STEPS.map((n) => [`--step-${n}`, `${stepSize(base, ratio, n)}px`]))
}

export function formatScale(value: number): string {
  return value.toFixed(3)
}

export const WEIGHT_NAMES: Record<number, string> = {
  100: 'Thin',
  200: 'ExtraLight',
  300: 'Light',
  400: 'Regular',
  500: 'Medium',
  600: 'SemiBold',
  700: 'Bold',
  800: 'ExtraBold',
  900: 'Black'
}

export function closest(available: number[], target: number): number {
  if (!available.length) return target
  return available.reduce((best, w) => (Math.abs(w - target) < Math.abs(best - target) ? w : best))
}
