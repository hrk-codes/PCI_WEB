export const clamp01 = (x: number) => Math.min(1, Math.max(0, x))
export const lerp = (a: number, b: number, p: number) => a + (b - a) * p
export const span = (t: number, a: number, b: number) => clamp01((t - a) / (b - a))
export const ease = (x: number) => { const t = clamp01(x); return t * t * (3 - 2 * t) }
export const easeInOut = (x: number) => { const t = clamp01(x); return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2 }
export const easeOut = (x: number) => 1 - Math.pow(1 - clamp01(x), 3)
/** Seeded random numbers (mulberry32): the film never uses Math.random, so every frame renders the same way. */
export function mulberry(seed: number) {
  let a = seed >>> 0
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
}
/** Smooth deterministic wobble for handheld-free camera drift. */
export function drift(t: number, seed = 0) { return Math.sin(t * 1.3 + seed * 12.9898) * .6 + Math.sin(t * .71 + seed * 78.233) * .4 }
