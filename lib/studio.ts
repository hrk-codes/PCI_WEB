import * as T from 'three'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'

/**
 * Product-photography reflections for the cable and conductor models: the bright neutral room three.js provides,
 * plus two tall strip softboxes and an overhead panel. Drawn metal then shows crisp highlights running along each
 * strand instead of an even grey. Shared by the live product viewer and the offline renders.
 */
function studioRoom() {
  const room = new RoomEnvironment()
  const panels: T.Mesh[] = []
  const panel = (w: number, h: number, colour: number, strength: number, position: [number, number, number]) => {
    const mesh = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({color:new T.Color(colour).multiplyScalar(strength), side:T.DoubleSide}))
    mesh.position.set(...position)
    mesh.lookAt(0, 0, 0)
    room.add(mesh); panels.push(mesh)
  }
  panel(.9, 9, 0xfff3e6, 9, [-8.5, 1.5, 3])    // warm strip, front left
  panel(.9, 9, 0xe3efff, 8, [8.5, 1, -2.5])     // cool strip, back right
  panel(7, 2.4, 0xffffff, 4, [0, 9, 2])          // overhead softbox
  return {room, dispose() { panels.forEach(mesh => { mesh.geometry.dispose(); (mesh.material as T.Material).dispose() }); room.dispose() }}
}

export function createStudioEnvironment(renderer: T.WebGLRenderer, studio = studioRoom()) {
  const pmrem = new T.PMREMGenerator(renderer)
  const target = pmrem.fromScene(studio.room, .03)
  studio.dispose()
  pmrem.dispose()
  return target
}

/**
 * The same reflections, with the room's shaders compiled in the background first. On an older graphics card that
 * compilation otherwise holds the whole page for about a second.
 */
export async function prepareStudioEnvironment(renderer: T.WebGLRenderer) {
  const studio = studioRoom()
  // Compiled for the kind of target and tone mapping the reflections are drawn with, or it would be done twice.
  const target = new T.WebGLRenderTarget(1, 1, {type:T.HalfFloatType, colorSpace:T.LinearSRGBColorSpace})
  const toneMapping = renderer.toneMapping
  renderer.toneMapping = T.NoToneMapping
  renderer.setRenderTarget(target)
  const compiling = renderer.compileAsync(studio.room, new T.PerspectiveCamera(90, 1, .1, 100))
  renderer.setRenderTarget(null)
  renderer.toneMapping = toneMapping
  await compiling.catch(() => { /* compiled on first use instead */ })
  target.dispose()
  return () => createStudioEnvironment(renderer, studio)
}
