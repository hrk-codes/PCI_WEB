/*
 * How much live 3D a device can carry. Every scene has finished artwork underneath it, so a page is complete without
 * it; what changes is how much moves and how many pixels are drawn. A strong device gets everything.
 */

/** A modest phone or laptop, or a visitor saving data: the same scenes, with fewer pixels. */
export function lightDevice() {
  const { deviceMemory = 8, hardwareConcurrency = 8, connection } = navigator as Navigator & { deviceMemory?: number; connection?: { saveData?: boolean } }
  return deviceMemory <= 4 || hardwareConcurrency <= 4 || Boolean(connection?.saveData)
}

/**
 * The drawing context for a live scene, or null when there is no usable graphics chip: WebGL is missing, or the
 * processor would have to draw it. Live scenes froze such laptops for over ten seconds, so the artwork stays.
 */
export function graphicsContext(canvas: HTMLCanvasElement, options: WebGLContextAttributes) {
  const gl = canvas.getContext('webgl2', {...options, failIfMajorPerformanceCaveat:true})
  if (gl) {
    const info = gl.getExtension('WEBGL_debug_renderer_info')
    const chip = String(gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER))
    if (!/swiftshader|llvmpipe|softpipe|software|basic render/i.test(chip)) return gl
    gl.getExtension('WEBGL_lose_context')?.loseContext()
  }
  document.documentElement.dataset.pciGraphics = 'still'
  return null
}

/**
 * Watches the real frame rate of a running scene. Calls `slow` once when a device stays below `floor` frames a second
 * for two checks in a row, so a scene can step down instead of holding up the page. `flowing` says the scene asked for
 * this frame straight after the last one. Frames drawn on request (a turn of the wheel) say nothing about speed.
 */
export function watchFrames(slow: (fps: number) => void, floor = 24) {
  let last = 0, sum = 0, count = 0, strikes = 0, done = false
  return (now: number, flowing: boolean) => {
    const gap = now - last; last = now
    if (done || !flowing || gap > 1000) { sum = count = 0; return }
    sum += gap; count++
    if (sum < 1200) return
    const fps = count * 1000 / sum
    sum = count = 0
    strikes = fps < floor ? strikes + 1 : 0
    if (strikes >= 2) { done = true; slow(fps) }
  }
}
