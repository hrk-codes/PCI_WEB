import * as T from 'three'
import { conductorMaterials } from '@/lib/conductor-models'
import { pvcGrain } from '@/lib/cable-scene-fx'
import type { Shot } from '@/lib/hero-film/studio-set'
import { drift, easeInOut, lerp, mulberry } from './util'
import { createWorksSet, weathered } from './works'

/**
 * The opening's arrival: the works hall at Dankuni, morning. After the descent from orbit the film lands inside the
 * factory: a long steel hall with sun falling through the roof lights in shafts, yellow walkway lines down the aisle,
 * a cable running out of the line on its rollers, take-up drums turning, finished drums in rows and the overhead crane
 * travelling. A slow crane down the aisle (4.5 s). Illustrative, not a drawing of PCI's actual floor; no people.
 *
 * Layout: floor at y = 0, the hall runs down -Z, aisle on x = 6 (the works set's centre line).
 */
export function createHallShot(renderer: T.WebGLRenderer): Shot {
  const set = createWorksSet(renderer, { floorY: 0, haze: .0105, envIntensity: .8, hallLength: 190, columns: true, machines: false, practicals: false })
  const { scene } = set
  scene.fog = new T.FogExp2(0x2a2c30, .0105)
  scene.background = new T.Color(0x0b0d10)
  const rnd = mulberry(203)
  const AISLE = 6, ROOF = 26

  // ------------------------------------------------------------------ walkway lines
  const yellow = weathered(0xd9a21c, { metalness: .05, roughness: .7, repeat: 8, wear: 3 })
  const lineGeo = new T.PlaneGeometry(.32, 200).rotateX(-Math.PI / 2)
  for (const x of [AISLE - 4.6, AISLE + 4.6]) { const l = new T.Mesh(lineGeo, yellow); l.position.set(x, .012, -90); scene.add(l) }
  // hatched keep-clear boxes in front of the take-up stations
  const hatch = document.createElement('canvas'); hatch.width = hatch.height = 128
  { const g = hatch.getContext('2d')!; g.fillStyle = '#000'; g.fillRect(0, 0, 128, 128); g.strokeStyle = '#fff'; g.lineWidth = 14
    for (let k = -128; k < 256; k += 40) { g.beginPath(); g.moveTo(k, 0); g.lineTo(k + 128, 128); g.stroke() }
    g.lineWidth = 10; g.strokeRect(5, 5, 118, 118) }
  const hatchTex = new T.CanvasTexture(hatch)
  const hatchMat = new T.MeshStandardMaterial({ color: 0xd9a21c, roughness: .75, alphaMap: hatchTex, transparent: true, depthWrite: false })
  for (let i = 0; i < 6; i++) { const h = new T.Mesh(new T.PlaneGeometry(4.2, 4.2).rotateX(-Math.PI / 2), hatchMat); h.position.set(AISLE + 7.6, .014, -16 - i * 20); scene.add(h) }

  // ------------------------------------------------------------------ roof lights and sun shafts
  // Sun from high behind the hall and to the right: shafts lean toward the camera and the left wall (back-lit, so
  // they glow). Each roof light is a run of panels; each panel throws one sheared prism of light down to the floor.
  const SUN = new T.Vector3(.34, 1, -.42).normalize()
  const lean = new T.Vector2(-SUN.x / SUN.y, -SUN.z / SUN.y)      // floor offset per metre of drop
  const glazing = new T.MeshBasicMaterial({ color: 0xfff1d8, toneMapped: false })
  const shaftMat = new T.ShaderMaterial({
    transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide, fog: false,
    uniforms: { strength: { value: .055 }, time: { value: 0 } },
    vertexShader: 'varying vec2 vUv;varying vec3 vW;void main(){vUv=uv;vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
    fragmentShader: `uniform float strength,time;varying vec2 vUv;varying vec3 vW;
      float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
      float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
      void main(){
        float edge=1.-pow(abs(vUv.x-.5)*2.,3.);
        float fall=pow(vUv.y,.7)*(.35+.65*smoothstep(0.,.35,vUv.y));
        float dust=.65+.35*n(vW.xz*.35+vW.y*.12+vec2(time*.08,0.))+.25*n(vW.xy*1.3-vec2(0.,time*.2));
        gl_FragColor=vec4(vec3(1.,.86,.66)*edge*fall*dust*strength,1.);}`,
  })
  const poolMat = new T.ShaderMaterial({
    transparent: true, depthWrite: false, blending: T.AdditiveBlending, fog: false,
    uniforms: { strength: { value: .12 } },
    vertexShader: 'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: 'uniform float strength;varying vec2 vUv;void main(){vec2 d=abs(vUv-.5)*2.;float a=(1.-smoothstep(.1,1.,d.x))*(1.-smoothstep(.25,1.,d.y));gl_FragColor=vec4(vec3(1.,.84,.62)*a*strength,1.);}',
  })
  const PANEL = 7, PW = 3.2
  for (const rx of [AISLE - 9, AISLE + 11]) for (let i = 0; i < 12; i++) {
    const z = -6 - i * (PANEL + 4.2)
    const g = new T.Mesh(new T.PlaneGeometry(PW, PANEL).rotateX(Math.PI / 2), glazing); g.position.set(rx, ROOF + 2.6, z); scene.add(g)
    // the prism: open box from the roof light down to the floor, sheared along the sun
    const geo = new T.CylinderGeometry(1, 1, ROOF + 2.6, 4, 1, true).rotateY(Math.PI / 4)
    geo.scale(PW / Math.SQRT2, 1, PANEL / Math.SQRT2)
    const pos = geo.attributes.position as T.BufferAttribute
    for (let k = 0; k < pos.count; k++) {
      const drop = (ROOF + 2.6) / 2 - pos.getY(k)
      pos.setX(k, pos.getX(k) + lean.x * drop); pos.setZ(k, pos.getZ(k) + lean.y * drop)
    }
    geo.computeBoundingSphere()
    const shaft = new T.Mesh(geo, shaftMat); shaft.position.set(rx, (ROOF + 2.6) / 2, z); scene.add(shaft)
    const pool = new T.Mesh(new T.PlaneGeometry(PW * 1.15, PANEL * 1.1).rotateX(-Math.PI / 2), poolMat)
    pool.position.set(rx + lean.x * (ROOF + 2.6), .02, z + lean.y * (ROOF + 2.6)); scene.add(pool)
  }
  // dust in the light
  const motesN = 900
  const motePos = new Float32Array(motesN * 3), moteBase = new Float32Array(motesN * 3)
  for (let i = 0; i < motesN; i++) {
    const rx = rnd() < .5 ? AISLE - 9 : AISLE + 11, y = rnd() * ROOF, drop = ROOF + 2.6 - y
    moteBase.set([rx + lean.x * drop + (rnd() - .5) * PW, y, -6 - Math.floor(rnd() * 5) * (PANEL + 4.2) + lean.y * drop + (rnd() - .5) * PANEL], i * 3)
  }
  const moteGeo = new T.BufferGeometry(); moteGeo.setAttribute('position', new T.BufferAttribute(motePos, 3))
  const dot = document.createElement('canvas'); dot.width = dot.height = 32
  { const g = dot.getContext('2d')!; const r = g.createRadialGradient(16, 16, 0, 16, 16, 16); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 32, 32) }
  const moteMat = new T.PointsMaterial({ size: .07, map: new T.CanvasTexture(dot), color: 0xffe2bc, transparent: true, opacity: .5, depthWrite: false, blending: T.AdditiveBlending, toneMapped: false })
  const motes = new T.Points(moteGeo, moteMat); motes.frustumCulled = false; scene.add(motes)

  // ------------------------------------------------------------------ the shell: roof sheeting, side walls, the far door
  const stripes = document.createElement('canvas'); stripes.width = 64; stripes.height = 8
  { const g = stripes.getContext('2d')!; const gr = g.createLinearGradient(0, 0, 64, 0); [0, .25, .5, .75, 1].forEach((p, k) => gr.addColorStop(p, k % 2 ? '#e8e8e8' : '#404040')); g.fillStyle = gr; g.fillRect(0, 0, 64, 8) }
  const corrugated = (colour: number, rx: number, ry: number) => {
    const m = weathered(colour, { metalness: .55, roughness: .55, repeat: 3, wear: 13 })
    const b = new T.CanvasTexture(stripes); b.wrapS = b.wrapT = T.RepeatWrapping; b.repeat.set(rx, ry); m.bumpMap = b; m.bumpScale = 2
    return m
  }
  const roof = new T.Mesh(new T.PlaneGeometry(96, 230).rotateX(Math.PI / 2), corrugated(0x6d747a, 1, 120)); roof.position.set(AISLE, ROOF + 3.3, -95); scene.add(roof)
  for (const [x, ry] of [[-40, -Math.PI / 2], [52, Math.PI / 2]] as const) {
    const wall = new T.Mesh(new T.PlaneGeometry(230, ROOF + 3.3), corrugated(0x7f8b96, 140, 1)); wall.rotation.y = ry; wall.position.set(x, (ROOF + 3.3) / 2, -95); scene.add(wall)
    // a band of high windows along each wall
    for (let i = 0; i < 16; i++) { const w = new T.Mesh(new T.PlaneGeometry(8, 2.4), glazing); w.rotation.y = ry; w.position.set(x + (x < 0 ? .05 : -.05), ROOF - 4, -2 - i * 12); scene.add(w) }
  }
  const endWall = new T.Mesh(new T.PlaneGeometry(96, ROOF + 3.3), corrugated(0x7f8b96, 60, 1)); endWall.position.set(AISLE, (ROOF + 3.3) / 2, -185); scene.add(endWall)
  // the bay door stands open on a bright morning: it glows through the haze at the end of the aisle
  const daylight = new T.MeshBasicMaterial({ color: new T.Color(0xfff0dc).multiplyScalar(1.6), toneMapped: false, fog: false })
  const door = new T.Mesh(new T.PlaneGeometry(16, 13), daylight); door.position.set(AISLE, 6.5, -184.9); scene.add(door)
  const doorGlow = new T.Mesh(new T.PlaneGeometry(40, 30), new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, fog: false,
    vertexShader: 'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: 'varying vec2 vUv;void main(){vec2 d=(vUv-vec2(.5,.33))*vec2(1.,1.4);float a=exp(-dot(d,d)*9.);gl_FragColor=vec4(vec3(1.,.9,.75)*a*.35,1.);}' }))
  doorGlow.position.set(AISLE, 9, -170); scene.add(doorGlow)

  // ------------------------------------------------------------------ the line: a cable out of the machines on its rollers
  const enamel = weathered(0x2c5f8c, { metalness: .3, roughness: .5, repeat: 2, wear: 4 })
  const steel = weathered(0x8e969c, { metalness: .85, roughness: .38, repeat: 3, wear: 5 })
  const dark = weathered(0x30353a, { metalness: .6, roughness: .55, repeat: 2, wear: 8 })
  const grain = pvcGrain(); grain.repeat.set(1, 260)
  const sheath = new T.MeshPhysicalMaterial({ color: 0x15181b, roughness: .36, clearcoat: .35, clearcoatRoughness: .4, roughnessMap: grain, bumpMap: grain, bumpScale: .25 })
  const LX = AISLE - 7.4, LY = 1.35, LZ0 = 8, LZ1 = -150
  const cable = new T.Mesh(new T.CylinderGeometry(.2, .2, LZ0 - LZ1, 24, 1).rotateX(Math.PI / 2), sheath)
  cable.position.set(LX, LY, (LZ0 + LZ1) / 2); scene.add(cable)
  const rollerGeo = new T.CylinderGeometry(.3, .3, 1.1, 32).rotateZ(Math.PI / 2)
  const legGeo = new T.BoxGeometry(.14, LY - .2, .14)
  const rollers: T.Mesh[] = []
  for (let z = LZ0 - 3; z > LZ1; z -= 6.5) {
    const r = new T.Mesh(rollerGeo, steel); r.position.set(LX, LY - .5, z); scene.add(r); rollers.push(r)
    for (const dx of [-.62, .62]) { const leg = new T.Mesh(legGeo, enamel); leg.position.set(LX + dx, (LY - .2) / 2, z); scene.add(leg) }
  }
  // machines along the line, each with a lit control panel
  const panelOn = new T.MeshBasicMaterial({ color: 0x9fe1ff, toneMapped: false })
  const lampGreen = new T.MeshBasicMaterial({ color: 0x6dff8a, toneMapped: false })
  const lampAmber = new T.MeshBasicMaterial({ color: 0xffb03a, toneMapped: false })
  const machine = (x: number, z: number, w: number, h: number, d: number, through = true) => {
    const g = new T.Group(); g.position.set(x, 0, z); scene.add(g)
    const body = new T.Mesh(new T.BoxGeometry(w, h, d), enamel); body.position.y = h / 2; g.add(body)
    const plinth = new T.Mesh(new T.BoxGeometry(w + .4, .3, d + .4), dark); plinth.position.y = .15; g.add(plinth)
    const screen = new T.Mesh(new T.PlaneGeometry(.9, .55), panelOn); screen.position.set(w / 2 + .01, h * .62, d * .25); screen.rotation.y = Math.PI / 2; g.add(screen)
    const lamp = new T.Mesh(new T.SphereGeometry(.09, 12, 8), rnd() < .5 ? lampGreen : lampAmber); lamp.position.set(w / 2 + .02, h * .62 + .5, -d * .2); g.add(lamp)
    if (through) {
      const port = new T.Mesh(new T.TorusGeometry(.42, .1, 12, 32), steel); port.position.set(0, LY, d / 2 + .02); g.add(port)
    }
    return g
  }
  machine(LX, -24, 2.6, 2.4, 5)                                     // caterpillar capstan
  machine(LX, -58, 3.2, 3.4, 7)                                     // sheathing extruder
  const hopper = new T.Mesh(new T.CylinderGeometry(1.1, .35, 1.8, 28), enamel); hopper.position.set(LX - .4, 4.3, -60); scene.add(hopper)
  machine(LX, -96, 3, 2.8, 8)                                       // cooling / spark test
  // the extruder's barrel and heater bands, running back from the head
  const barrel = new T.Mesh(new T.CylinderGeometry(.55, .55, 8, 32).rotateX(Math.PI / 2), steel); barrel.position.set(LX - 3, 2.2, -62); scene.add(barrel)
  for (let k = 0; k < 6; k++) { const band = new T.Mesh(new T.CylinderGeometry(.63, .63, .4, 32).rotateX(Math.PI / 2), dark); band.position.set(LX - 3, 2.2, -59 - k * 1.2); scene.add(band) }

  // ------------------------------------------------------------------ drums
  const conductor = conductorMaterials().aluminium.clone()
  const wraps = document.createElement('canvas'); wraps.width = 8; wraps.height = 64
  { const g = wraps.getContext('2d')!; const gr = g.createLinearGradient(0, 0, 0, 64); gr.addColorStop(0, '#202020'); gr.addColorStop(.5, '#f0f0f0'); gr.addColorStop(1, '#202020'); g.fillStyle = gr; g.fillRect(0, 0, 8, 64) }
  const wrapTex = (turns: number) => { const t = new T.CanvasTexture(wraps); t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(1, turns); return t }
  const woundMats = {
    alu: Object.assign(conductor.clone(), { bumpMap: wrapTex(26), bumpScale: 2.5, roughness: .3 }),
    black: new T.MeshPhysicalMaterial({ color: 0x17191c, roughness: .42, clearcoat: .3, bumpMap: wrapTex(16), bumpScale: 3 }),
    red: new T.MeshPhysicalMaterial({ color: 0x8e2a24, roughness: .38, clearcoat: .3, bumpMap: wrapTex(18), bumpScale: 3 }),
  }
  // wooden flanges: straight boards with dark joints, a steel hub plate, as on real cable drums
  const planks = document.createElement('canvas'); planks.width = planks.height = 256
  { const g = planks.getContext('2d')!; const pr = mulberry(77)
    for (let k = 0; k < 8; k++) { const l = 118 + pr() * 46; g.fillStyle = `rgb(${l},${l * .8},${l * .58})`; g.fillRect(k * 32, 0, 32, 256)
      for (let j = 0; j < 14; j++) { g.fillStyle = `rgba(60,40,20,${.08 + pr() * .12})`; g.fillRect(k * 32 + pr() * 30, 0, 1 + pr() * 2, 256) } }
    g.fillStyle = 'rgba(25,16,8,.9)'; for (let k = 1; k < 8; k++) g.fillRect(k * 32 - 1.5, 0, 3, 256)
    g.strokeStyle = 'rgba(30,32,34,.95)'; g.lineWidth = 18; g.beginPath(); g.arc(128, 128, 48, 0, Math.PI * 2); g.stroke() }
  const plankTex = new T.CanvasTexture(planks); plankTex.colorSpace = T.SRGBColorSpace; plankTex.anisotropy = 8
  const wood = new T.MeshStandardMaterial({ color: 0xb4a48e, map: plankTex, roughness: .86, metalness: 0 })
  const redSteel = weathered(0x4e2420, { metalness: .45, roughness: .6, repeat: 1.5, wear: 2 })
  /** A drum along X: two flanges and the wound barrel. */
  const drum = (R: number, W: number, mat: T.Material, flange: T.Material) => {
    const g = new T.Group()
    const barrelR = R * .78
    const body = new T.Mesh(new T.CylinderGeometry(barrelR, barrelR, W, 64, 1).rotateZ(Math.PI / 2), mat); g.add(body)
    for (const s of [-1, 1]) {
      const f = new T.Mesh(new T.CylinderGeometry(R, R, .16, 64).rotateZ(Math.PI / 2), flange); f.position.x = s * (W / 2 + .08); g.add(f)
      const hub = new T.Mesh(new T.CylinderGeometry(.3, .3, .3, 24).rotateZ(Math.PI / 2), dark); hub.position.x = s * (W / 2 + .2); g.add(hub)
    }
    return g
  }
  // take-up stations on the right of the aisle: drums turning on portal stands, fed over a guide pulley
  const turning: { g: T.Group, speed: number }[] = []
  for (let i = 0; i < 6; i++) {
    const z = -16 - i * 20, R = 1.9 + rnd() * .4
    const g = drum(R, 2.2, [woundMats.black, woundMats.red, woundMats.alu][i % 3], i % 2 ? redSteel : wood)
    g.rotation.y = Math.PI / 2; g.position.set(AISLE + 7.6, R + .25, z); scene.add(g)
    turning.push({ g, speed: .5 + rnd() * .3 })
    for (const s of [-1, 1]) {
      const post = new T.Mesh(new T.BoxGeometry(.5, R * 2 + 1.2, .5), enamel); post.position.set(AISLE + 7.6, R + .6, z + s * 1.9); scene.add(post)
    }
    const beam = new T.Mesh(new T.BoxGeometry(.45, .45, 4.3), enamel); beam.position.set(AISLE + 7.6, R * 2 + 1.25, z); scene.add(beam)
    const pulley = new T.Mesh(new T.TorusGeometry(.7, .12, 12, 40), steel); pulley.rotation.y = Math.PI / 2; pulley.position.set(AISLE + 7.6, R * 2 + 3.4, z + 2.6); scene.add(pulley)
    const feed = new T.Mesh(new T.CylinderGeometry(.09, .09, 1, 12), i % 3 === 2 ? woundMats.alu : woundMats.black)
    const a = new T.Vector3(AISLE + 7.6, R * 2 + 3.4 - .7, z + 2.6), b = new T.Vector3(AISLE + 7.6, R * 2 + .1, z + .4)
    feed.scale.y = a.distanceTo(b); feed.position.copy(a).add(b).multiplyScalar(.5); feed.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), b.clone().sub(a).normalize()); scene.add(feed)
  }
  // finished drums: rows against both walls, some stacked two high on the left
  const finished = (x: number, z: number, R: number, kind: number, rot = 0) => {
    const mats = [woundMats.black, woundMats.alu, woundMats.red, woundMats.black]
    const g = drum(R, 1.8, mats[kind % 4], kind % 3 ? wood : redSteel)
    g.rotation.y = rot; g.position.set(x, R, z); scene.add(g)
  }
  for (let i = 0; i < 18; i++) finished(AISLE + 16.5 + (i % 2) * 5.2, -6 - Math.floor(i / 2) * 9.5, 1.55 + (i % 3) * .15, i, Math.PI / 2)
  for (let i = 0; i < 24; i++) finished(AISLE - 18 - (i % 3) * 4.8, -2 - Math.floor(i / 3) * 9, 1.5 + (i % 2) * .2, i + 1, Math.PI / 2)

  // ------------------------------------------------------------------ overhead crane
  const craneYellow = weathered(0xd8a018, { metalness: .35, roughness: .55, repeat: 4, wear: 11 })
  const crane = new T.Group(); scene.add(crane)
  const span = 86, girderY = 20
  for (const dz of [-1.3, 1.3]) { const gird = new T.Mesh(new T.BoxGeometry(span, 1.7, .9), craneYellow); gird.position.set(6, girderY, dz); crane.add(gird) }
  for (const x of [-37, 49]) { const truck = new T.Mesh(new T.BoxGeometry(2.4, 1.4, 6.5), craneYellow); truck.position.set(x, girderY + .2, 0); crane.add(truck) }
  const trolley = new T.Mesh(new T.BoxGeometry(4.2, 1.6, 3.6), craneYellow); trolley.position.set(AISLE + 19, girderY + 1.5, 0); crane.add(trolley)
  const hookY = 12.5
  for (const dx of [-.35, .35]) { const rope = new T.Mesh(new T.CylinderGeometry(.04, .04, girderY - hookY, 8), steel); rope.position.set(AISLE + 19 + dx, (girderY + hookY) / 2, 0); crane.add(rope) }
  const block = new T.Mesh(new T.BoxGeometry(1.1, 1.3, .7), craneYellow); block.position.set(AISLE + 19, hookY - .5, 0); crane.add(block)
  const hook = new T.Mesh(new T.TorusGeometry(.42, .13, 12, 32, Math.PI * 1.4), dark); hook.position.set(AISLE + 19, hookY - 1.7, 0); hook.rotation.z = -Math.PI * .2; crane.add(hook)
  // crane rails along the column lines
  for (const x of [-37, 49]) { const rail = new T.Mesh(new T.BoxGeometry(1, .8, 200), dark); rail.position.set(x, girderY - 1.1, -90); scene.add(rail) }

  roof.castShadow = false
  scene.traverse(o => { if (o instanceof T.Mesh && o !== roof && o.material !== shaftMat && o.material !== poolMat && o.material !== glazing && o.material !== hatchMat) { o.castShadow = true; o.receiveShadow = true } })
  // the sun as the key, along the shafts, with a shadow over the near hall
  set.key.color.set(0xffdcb0); set.key.intensity = 2.6
  set.key.position.copy(SUN).multiplyScalar(60).add(new T.Vector3(AISLE, 0, -30)); set.key.target.position.set(AISLE, 0, -30); scene.add(set.key.target)
  set.key.shadow.mapSize.set(2048, 2048)
  Object.assign(set.key.shadow.camera, { left: -45, right: 45, top: 45, bottom: -45, near: 1, far: 160 }); set.key.shadow.camera.updateProjectionMatrix()
  set.key.shadow.bias = -.0004; set.key.shadow.normalBias = .04
  set.rim.color.set(0x8fb8ff); set.rim.intensity = 1.2; set.rim.position.set(-20, 14, 30)
  set.fill.intensity = .95

  const target = new T.Vector3()
  return {
    scene,
    frame(t, camera, look) {
      camera.fov = 40; camera.updateProjectionMatrix()
      // a slow crane down the aisle: from high over the hall entrance, down and forward to working height
      const u = easeInOut(t / 4.5), v = t / 4.5
      camera.position.set(lerp(AISLE + 3.2, AISLE - 1.2, u) + drift(t * .35, 61) * .08, lerp(15.5, 4.6, u) + drift(t * .4, 62) * .05, lerp(14, -20, lerp(v, u, .6)))
      target.set(lerp(AISLE - 1, AISLE - .5, u), lerp(4.5, 3.2, u), lerp(-70, -78, u))
      camera.up.set(drift(t * .25, 63) * .006, 1, 0).normalize(); camera.lookAt(target)
      // the plant runs
      const lineSpeed = 1.6
      grain.offset.y = (t * lineSpeed) / (LZ0 - LZ1) * 260
      rollers.forEach(r => { r.rotation.x = -t * lineSpeed / .3 })
      turning.forEach(({ g, speed }) => g.children.forEach(c => { c.rotation.x = t * speed }))
      crane.position.z = lerp(-100, -92, v)
      shaftMat.uniforms.time.value = t
      for (let i = 0; i < motesN; i++) motePos.set([moteBase[i * 3] + Math.sin(t * .3 + i) * .25, moteBase[i * 3 + 1] + ((t * .12 + i * .37) % 1.2) - .6, moteBase[i * 3 + 2] + Math.cos(t * .23 + i * 1.7) * .25], i * 3)
      moteGeo.attributes.position.needsUpdate = true
      look.setDepthOfField(camera.position.distanceTo(new T.Vector3(AISLE, 2, -34)), .00035, .006)
      look.setAo(1.6, .55)
      look.setBloom(.42, 1.05, .65)
      look.setFlare(.5, .5, 0)
    },
    dispose() { set.dispose(); moteGeo.dispose(); moteMat.dispose(); shaftMat.dispose(); poolMat.dispose(); hatchTex.dispose(); grain.dispose() },
  }
}
