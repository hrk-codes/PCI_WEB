import * as T from 'three'
import { Reflector } from 'three/addons/objects/Reflector.js'
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js'
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js'
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js'
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js'
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js'
import { buildConductor, conductorMaterials, type ConductorKind } from '@/lib/conductor-models'
import { createStudioEnvironment } from '@/lib/studio'
import { drift, easeInOut, lerp, span } from './util'

/**
 * The client film's set (pci-clients, 50 s): a dark cable studio in the exhibition film's gallery look. A charcoal
 * seamless with soft light panels, a polished black mirror floor, and PCI's own conductors (the site's models,
 * lib/conductor-models.ts) lying long across the floor, each turning slowly on its axis so the lay of the strands
 * travels; PCI-orange light lines run beside them with a current pulsing along. The camera glides the whole film
 * and leans in a little at each screen change. The logo cards are drawn over this in 2-D by film.js.
 * Deterministic: every frame depends only on setTime(t).
 */
export const CLIENTS_SECONDS = 50
/** screen changes (s): the camera leans in a touch on each */
export const SCREEN_AT = [6.667, 15.833, 23.333, 30, 36.667]   // b8, 19, 28, 36, 44

/** The client film on its own canvas. */
export function createClientStudio(canvas: HTMLCanvasElement, width: number, height: number) {
  const renderer = new T.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true, powerPreference: 'high-performance' })
  renderer.setPixelRatio(1)
  renderer.setSize(width, height, false)
  renderer.shadowMap.enabled = false
  const set = createClientSet(renderer, width, height, { duration: CLIENTS_SECONDS, screens: SCREEN_AT })
  const resize = (w: number, h: number) => { renderer.setSize(w, h, false); set.resize(w, h) }
  return { setTime: set.setTime, resize, duration: CLIENTS_SECONDS, dispose: set.dispose }
}

/**
 * The set on a renderer it shares (the exhibition film's): its own camera and finish, rendered to the renderer's
 * canvas. `duration` is the length of the camera's glide; `screens` the times (s) it leans in a little further.
 */
export function createClientSet(renderer: T.WebGLRenderer, width: number, height: number, { duration, screens }: { duration: number, screens: number[] }) {
  const scene = new T.Scene()
  const camera = new T.PerspectiveCamera(34, width / height, .1, 900)
  // A lean finish (the exhibition look without its ambient occlusion and depth of field, which this sharp set does
  // not need and which cost most of a software-rendered 4K frame): bloom on the orange lines, then a grade.
  const composer = new EffectComposer(renderer)
  composer.setPixelRatio(1)
  composer.addPass(new RenderPass(scene, camera))
  const bloom = new UnrealBloomPass(new T.Vector2(width / 2, height / 2), .3, .5, 1.25)
  composer.addPass(bloom)
  const grade = new ShaderPass({
    uniforms: { tDiffuse: { value: null }, time: { value: 0 }, aspect: { value: width / height } },
    vertexShader: 'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `uniform sampler2D tDiffuse;uniform float time;uniform float aspect;varying vec2 vUv;
      float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
      void main(){vec2 c=vUv-.5;float r2=dot(c*vec2(aspect,1.),c*vec2(aspect,1.));
        vec3 col=texture2D(tDiffuse,vUv).rgb;
        float l=dot(col,vec3(.2126,.7152,.0722));
        col=mix(col*vec3(.93,1.,1.05),col,smoothstep(.0,.35,l));
        col=mix(col,col*vec3(1.025,1.,.975),smoothstep(.35,1.,l));
        col*=mix(1.,.66,smoothstep(.25,1.05,r2));
        col+=(hash(vUv*vec2(1920.,1080.)+fract(time*7.31))-.5)*.014*(.35+l);
        gl_FragColor=vec4(col,1.);}`,
  })
  composer.addPass(grade)
  composer.addPass(new OutputPass())
  const env = createStudioEnvironment(renderer)
  scene.environment = env.texture
  scene.environmentIntensity = .6

  // The seamless: charcoal, light panels far behind (the depth of field melts them into soft pillars), a warm line
  // at the horizon.
  const backdropMat = new T.ShaderMaterial({
    side: T.BackSide, depthWrite: false,
    vertexShader: 'varying vec3 vDir;void main(){vDir=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec3 vDir;
      void main(){vec3 d=normalize(vDir);
        vec3 c=mix(vec3(.012,.014,.018),vec3(.03,.034,.04),smoothstep(-.25,.02,d.y));
        c=mix(c,vec3(.014,.016,.02),smoothstep(.05,.5,d.y));
        float az=atan(d.x,-d.z);
        float panel=smoothstep(.035,.0,abs(fract(az*2.2+.5)-.5)-.028)*smoothstep(-.06,.02,d.y)*smoothstep(.46,.22,d.y);
        c+=vec3(.55,.6,.66)*panel*.11*smoothstep(1.5,.2,abs(az));
        c+=vec3(.95,.5,.16)*exp(-pow((d.y+.004)/.012,2.))*.08*smoothstep(1.7,.2,abs(az));
        c+=vec3(.5,.56,.62)*pow(max(d.y,0.),6.)*.1;
        gl_FragColor=vec4(c,1.);}`,
  })
  scene.add(new T.Mesh(new T.SphereGeometry(400, 64, 32), backdropMat))
  // the far ends of the lanes melt into the dark
  scene.fog = new T.Fog(0x05070a, 26, 56)

  // The floor: a mirror under a tinted lacquer, polished black stone.
  const mirror = new Reflector(new T.PlaneGeometry(300, 300), { textureWidth: width / 4, textureHeight: height / 4, color: 0x6b737c, clipBias: .003 })
  mirror.rotation.x = -Math.PI / 2; scene.add(mirror)
  const lacquer = new T.Mesh(new T.PlaneGeometry(300, 300).rotateX(-Math.PI / 2), new T.MeshPhysicalMaterial({ color: 0x07090c, roughness: .4, metalness: .1, transparent: true, opacity: .7, clearcoat: .8, clearcoatRoughness: .3 }))
  lacquer.position.y = .004; scene.add(lacquer)

  // The conductors: long lengths of the site's own models, cut ends stepped so every layer shows.
  const metals = conductorMaterials()
  Object.values(metals).forEach(m => { if (m instanceof T.MeshStandardMaterial && m.metalness > .85) { m.roughness = Math.max(m.roughness, .2); m.envMapIntensity = 1 }
    if (m instanceof T.MeshPhysicalMaterial) { m.clearcoat = 0; m.roughness = Math.max(.12, m.roughness - .03) }   // the clearcoat layer costs a software render dear and barely shows on wire
  })
  // Six lengths laid side by side in lanes running away from the camera, their stepped ends toward us at staggered
  // depths, each turning slowly on its own axis so the lay of its strands travels.
  type Lay = { kind: ConductorKind, x: number, z: number, spin: number, phase: number }
  const LEN = 52
  const LAYS: Lay[] = [
    { kind: 'aacsr', x: -11, z: -6, spin: -.11, phase: .7 },
    { kind: 'acsr', x: -6.6, z: 1.5, spin: .16, phase: 0 },
    { kind: 'tacsr', x: -2.2, z: -9, spin: -.1, phase: 2.1 },
    { kind: 'aaac', x: 2.2, z: -3, spin: .13, phase: 1.3 },
    { kind: 'acss', x: 6.6, z: 3, spin: -.14, phase: .4 },
    { kind: 'acar', x: 11, z: -4.5, spin: .12, phase: 2.6 },
  ]
  const conductors = LAYS.map(l => {
    const built = buildConductor(l.kind, metals, { length: LEN, wire: .24, step: .6, segmentsPerUnit: 2 })
    const spinner = new T.Group(); spinner.add(built.group)
    const holder = new T.Group(); holder.add(spinner)
    holder.position.set(l.x, built.radius + .01, l.z)
    scene.add(holder)
    return { ...l, spinner, holder, radius: built.radius, dispose: built.dispose }
  })

  // The light lines: PCI-orange strips on the floor between the lanes, a current pulsing along them toward us.
  const pulseUniforms = { time: { value: 0 } }
  const lineMat = new T.ShaderMaterial({
    uniforms: pulseUniforms, toneMapped: false, transparent: true, depthWrite: false,
    vertexShader: 'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `uniform float time;varying vec2 vUv;
      void main(){float z=vUv.y*90.;
        float p=0.;for(int i=0;i<3;i++){float c=fract((z+time*9.+float(i)*30.)/90.)*90.;p+=exp(-pow((c-45.)/1.8,2.));}
        float fade=smoothstep(0.,.45,vUv.y)*smoothstep(1.,.93,vUv.y);
        float edge=1.-pow(abs(vUv.x-.5)*2.,2.);
        vec3 col=vec3(1.,.45,.05)*(1.3+6.*p);
        gl_FragColor=vec4(col,fade*edge*(.8+.2*p));}`,
  })
  const lines = [-13.2, -8.8, -4.4, 0, 4.4, 8.8, 13.2].map((x, i) => {
    const g = new T.PlaneGeometry(.16, 90, 1, 1).rotateX(-Math.PI / 2)
    const m = new T.Mesh(g, lineMat)
    m.position.set(x, .012, -45 + 8 + (i % 2) * 3)
    scene.add(m)
    return m
  })

  // Light: an overhead spot, a cool key, a cool rim, a warm low light behind for orange edges on the metal.
  const spot = new T.SpotLight(0xfff3e6, 70, 70, .7, .85, 1.2); spot.position.set(0, 20, 4); spot.target.position.set(0, 0, -10)
  const key = new T.DirectionalLight(0xf2f5ff, 1.5); key.position.set(-8, 9, 10)
  const rim = new T.DirectionalLight(0xa9cbff, 2.0); rim.position.set(10, 5, -10)
  const fill = new T.HemisphereLight(0xa8bccf, 0x0a0c10, .28)
  scene.add(spot, spot.target, key, rim, fill)

  const target = new T.Vector3()
  function resize(w: number, h: number) {
    camera.aspect = w / h
    camera.updateProjectionMatrix()
    composer.setSize(w, h)
    bloom.setSize(w / 2, h / 2)
    grade.uniforms.aspect.value = w / h
  }
  resize(width, height)

  function setTime(seconds: number) {
    const t = Math.min(Math.max(seconds, 0), duration)
    renderer.toneMapping = T.NeutralToneMapping
    renderer.toneMappingExposure = .82
    conductors.forEach(c => { c.spinner.rotation.z = c.phase + c.spin * t })
    pulseUniforms.time.value = t
    // One slow glide forward down the lanes, drifting a little sideways; on each screen change the camera eases a
    // little further in, so every screen arrives with a small move.
    const u = span(t, 0, duration)
    let lean = 0
    screens.forEach(s => { lean += easeInOut(span(t, s - .7, s + 1.6)) })
    camera.fov = 40
    camera.position.set(Math.sin(u * Math.PI) * -1.6 + lerp(-.8, .8, u) + drift(t * .2, 3) * .05, lerp(5.6, 4.6, easeInOut(u)), lerp(17, 11, u) - lean * .9)
    target.set(lerp(-.4, .4, u), 0, camera.position.z - 26)
    camera.up.set(0, 1, 0); camera.lookAt(target)
    camera.updateProjectionMatrix()
    grade.uniforms.time.value = t
    composer.render()
  }
  return { setTime, resize, dispose() { env.dispose(); conductors.forEach(c => c.dispose()); lines.forEach(l => l.geometry.dispose()); lineMat.dispose() } }
}
