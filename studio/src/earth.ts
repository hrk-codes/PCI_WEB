import * as T from 'three'
import { createStudioEnvironment } from '@/lib/studio'
import { buildPciMark, MARK_INTRO_SECONDS } from '@/lib/pci-mark'
import { reachHub, reachStates, reachExports } from '@/content/reach'
import type { Look } from '@/lib/hero-film/look'
import { clamp01, ease, easeInOut, lerp, span, mulberry } from './util'

/**
 * The photoreal Earth used three times: the opening descent onto Dankuni, the reach (arcs from the works to PCI's
 * client locations) and the finale (the cable-drawn PCI mark over the planet at sunrise).
 * Units are kilometres; the Earth is centred at the origin with lat/lon placed as on the site's globe.
 * Imagery: NASA Blue Marble / Earth at night (public domain) for the globe, Sentinel-2 cloudless 2016 (EOX, CC BY 4.0)
 * mosaics for India, Bengal and Dankuni, blended in by latitude/longitude in the surface shader.
 */
export const R = 6371
export const DANKUNI = { lat: reachHub.lat, lon: reachHub.lon }
const rad = Math.PI / 180
export function earthDir(lat: number, lon: number, target = new T.Vector3()) {
  const p = lat * rad, l = lon * rad
  return target.set(Math.cos(p) * Math.sin(l), Math.sin(p), Math.cos(p) * Math.cos(l))
}

export type Mosaic = { z: number, x0: number, y0: number, n: number }
export type EarthAssets = { day: T.Texture, night: T.Texture, mosaics: { tex: T.Texture, m: Mosaic }[] }

export async function loadEarthAssets(base: string): Promise<EarthAssets> {
  const loader = new T.TextureLoader()
  const load = (f: string) => loader.loadAsync(`${base}/${f}`).then(tex => { tex.colorSpace = T.SRGBColorSpace; tex.anisotropy = 8; return tex })
  const info: Record<string, Mosaic> = await fetch(`${base}/mosaics.json`).then(r => r.json())
  const names = ['s2_z6', 's2_z9', 's2_z12', 's2_z14']
  const [day, night, ...mos] = await Promise.all([load('day8k.jpg'), load('night8k.jpg'), ...names.map(n => load(`${n}.jpg`))])
  mos.forEach(t => { t.wrapS = t.wrapT = T.ClampToEdgeWrapping })
  return { day, night, mosaics: mos.map((tex, i) => ({ tex, m: info[names[i]] })) }
}

// Simplex noise (Ashima Arts / Stefan Gustavson, MIT) for clouds and haze.
const NOISE = `
vec3 mod289(vec3 x){return x-floor(x*(1./289.))*289.;}vec4 mod289(vec4 x){return x-floor(x*(1./289.))*289.;}
vec4 permute(vec4 x){return mod289(((x*34.)+1.)*x);}vec4 taylorInvSqrt(vec4 r){return 1.79284291400159-.85373472095314*r;}
float snoise(vec3 v){const vec2 C=vec2(1./6.,1./3.);const vec4 D=vec4(0.,.5,1.,2.);
vec3 i=floor(v+dot(v,C.yyy));vec3 x0=v-i+dot(i,C.xxx);vec3 g=step(x0.yzx,x0.xyz);vec3 l=1.-g;vec3 i1=min(g.xyz,l.zxy);vec3 i2=max(g.xyz,l.zxy);
vec3 x1=x0-i1+C.xxx;vec3 x2=x0-i2+C.yyy;vec3 x3=x0-D.yyy;i=mod289(i);
vec4 p=permute(permute(permute(i.z+vec4(0.,i1.z,i2.z,1.))+i.y+vec4(0.,i1.y,i2.y,1.))+i.x+vec4(0.,i1.x,i2.x,1.));
float n_=.142857142857;vec3 ns=n_*D.wyz-D.xzx;vec4 j=p-49.*floor(p*ns.z*ns.z);vec4 x_=floor(j*ns.z);vec4 y_=floor(j-7.*x_);
vec4 x=x_*ns.x+ns.yyyy;vec4 y=y_*ns.x+ns.yyyy;vec4 h=1.-abs(x)-abs(y);vec4 b0=vec4(x.xy,y.xy);vec4 b1=vec4(x.zw,y.zw);
vec4 s0=floor(b0)*2.+1.;vec4 s1=floor(b1)*2.+1.;vec4 sh=-step(h,vec4(0.));vec4 a0=b0.xzyw+s0.xzyw*sh.xxyy;vec4 a1=b1.xzyw+s1.xzyw*sh.zzww;
vec3 p0=vec3(a0.xy,h.x);vec3 p1=vec3(a0.zw,h.y);vec3 p2=vec3(a1.xy,h.z);vec3 p3=vec3(a1.zw,h.w);
vec4 norm=taylorInvSqrt(vec4(dot(p0,p0),dot(p1,p1),dot(p2,p2),dot(p3,p3)));p0*=norm.x;p1*=norm.y;p2*=norm.z;p3*=norm.w;
vec4 m=max(.6-vec4(dot(x0,x0),dot(x1,x1),dot(x2,x2),dot(x3,x3)),0.);m=m*m;
return 42.*dot(m*m,vec4(dot(p0,x0),dot(p1,x1),dot(p2,x2),dot(p3,x3)));}
float fbm(vec3 p){float a=.5,s=0.;for(int i=0;i<6;i++){s+=a*snoise(p);p*=2.03;a*=.5;}return s;}
`

/** Cloud cover in [0,1] for a unit direction (shared by the cloud shell and the cloud shadows on the ground). */
const CLOUDS = `
uniform vec3 clearDir; uniform float cloudTime;
float cloudCover(vec3 d){
  vec3 q=vec3(d.x,d.y*1.8,d.z)*2.6+vec3(cloudTime*.004,0.,cloudTime*.002);
  vec3 warp=vec3(fbm(q*.5),fbm(q*.5+7.1),fbm(q*.5+3.7));
  float w=fbm(q+warp*1.1)*.8+.25*fbm(q*6.1+warp);
  float c=smoothstep(.02,.5,w)*.88;
  // A clear sky over the works so the descent ends on a sunny site.
  c*=smoothstep(.012,.06,distance(d,clearDir));
  return c;
}
`

const SURFACE_VS = `
varying vec3 vN; varying vec3 vW;
void main(){ vN=normalize(position); vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }
`

const SURFACE_FS = `
uniform sampler2D dayTex, nightTex, m0, m1, m2, m3;
uniform vec4 b0, b1, b2, b3;        // mosaic tile ranges: x0, y0, n, 2^z
uniform vec3 sunDir;                // world space, toward the sun
uniform mat3 earthRot;              // object -> world rotation of the globe
uniform vec3 camPos;
uniform float nightGain, haze, mosaicGain;
varying vec3 vN; varying vec3 vW;
${NOISE}
${CLOUDS}
const float PI=3.141592653589793;
float edgeW(vec2 uv){ float e=min(min(uv.x,1.-uv.x),min(uv.y,1.-uv.y)); return smoothstep(0.,.22,e); }
vec2 merc(float lat,float lon,vec4 b){
  float N=b.w; float fx=(lon+PI)/(2.*PI)*N; float fy=(1.-log(tan(lat)+1./cos(lat))/PI)*.5*N;
  return vec2((fx-b.x)/b.z, 1.-(fy-b.y)/b.z);
}
vec3 layer(vec3 base,sampler2D t,vec4 b,float lat,float lon,float topCut){
  vec2 uv=merc(lat,lon,b); if(uv.x<0.||uv.x>1.||uv.y<0.||uv.y>1.) return base;
  vec3 s=texture2D(t,uv).rgb*mosaicGain;
  float g=dot(s,vec3(.3333)); s=max(mix(vec3(g),s,1.25),0.); s=pow(s,vec3(1.08))*1.08;
  // topCut drops a mosaic's top rows (uv.y near 1): EOX's 2016 z9 tiles carry a lighter acquisition strip there.
  return mix(base,s,edgeW(uv)*smoothstep(topCut,topCut-.08,uv.y));
}
void main(){
  vec3 n=normalize(vN);
  float lat=asin(clamp(n.y,-1.,1.)), lon=atan(n.x,n.z);
  vec3 col=texture2D(dayTex,vec2((lon+PI)/(2.*PI),(lat+PI*.5)/PI)).rgb;
  col=layer(col,m0,b0,lat,lon,1.2); col=layer(col,m1,b1,lat,lon,.86); col=layer(col,m2,b2,lat,lon,1.2); col=layer(col,m3,b3,lat,lon,1.2);
  vec3 N=normalize(earthRot*n);
  vec3 V=normalize(camPos-vW);
  float ndl=dot(N,sunDir);
  float day=smoothstep(-.08,.22,ndl);
  // Water: Blue Marble oceans are dark and blue-dominant; give them a sun glint.
  float water=smoothstep(.015,.06,col.b-max(col.r,col.g)*.92)*smoothstep(.25,.05,dot(col,vec3(.33)));
  vec3 H=normalize(sunDir+V);
  float spec=pow(max(dot(N,H),0.),120.)*water*1.6+pow(max(dot(N,H),0.),18.)*water*.08;
  // Cloud shadows soften the ground a little.
  float shade=1.-.35*cloudCover(normalize(n+sunDir*.004));
  vec3 lit=col*(day*1.35*max(ndl,0.)*.85+day*.12)*shade + vec3(1.,.93,.82)*spec*day;
  // City lights on the night side, warm sodium tone.
  vec3 lights=texture2D(nightTex,vec2((lon+PI)/(2.*PI),(lat+PI*.5)/PI)).rgb;
  float lum=dot(lights,vec3(.3,.5,.2));
  lit+=vec3(1.,.62,.28)*pow(lum,1.6)*nightGain*(1.-smoothstep(-.18,.06,ndl));
  // Atmosphere: blue scattering toward the limb and aerial haze when the camera is low.
  float fres=pow(1.-max(dot(N,V),0.),3.);
  vec3 sky=vec3(.32,.55,1.);
  lit+=sky*fres*(.15+.85*smoothstep(-.2,.35,ndl))*.55;
  float dist=length(camPos-vW);
  float aerial=(1.-exp(-dist*haze))*smoothstep(-.1,.3,ndl);
  lit=mix(lit,sky*.55*(.4+.6*max(ndl,0.)),aerial*.55);
  gl_FragColor=vec4(lit,1.);
}
`

const CLOUD_FS = `
uniform vec3 sunDir; uniform mat3 earthRot; uniform vec3 camPos; uniform float cloudAlpha;
varying vec3 vN; varying vec3 vW;
${NOISE}
${CLOUDS}
void main(){
  vec3 n=normalize(vN); vec3 N=normalize(earthRot*n);
  float c=cloudCover(n);
  float ndl=dot(N,sunDir);
  float lit=smoothstep(-.12,.25,ndl);
  vec3 col=mix(vec3(.05,.07,.12),vec3(1.,.98,.95),lit*(.55+.45*max(ndl,0.)));
  // Sunset tint along the terminator.
  col=mix(col,vec3(1.,.62,.38),smoothstep(.25,0.,abs(ndl-.04))*.6*lit);
  gl_FragColor=vec4(col*1.05,c*cloudAlpha);
}
`

const ATMO_FS = `
uniform vec3 sunDir; uniform vec3 camPos; uniform float atmoGain;
varying vec3 vN; varying vec3 vW;
void main(){
  vec3 N=normalize(vW); vec3 V=normalize(camPos-vW);
  float rim=pow(clamp(1.-abs(dot(N,V)),0.,1.),5.);
  float ndl=dot(N,sunDir);
  vec3 col=mix(vec3(.3,.55,1.),vec3(1.,.6,.35),.6*smoothstep(.3,0.,ndl)*smoothstep(-.3,0.,ndl));
  float light=smoothstep(-.35,.25,ndl);
  gl_FragColor=vec4(col*rim*light*atmoGain,1.);
}
`

/** A screen-filling veil of cloud the camera flies through (density 0..1). */
const VEIL_FS = `
uniform float density, veilTime; uniform vec2 aspect;
varying vec2 vUv;
${NOISE}
void main(){
  vec2 p=(vUv-.5)*aspect;
  // Inside a cloud: mostly an even white haze, with soft, large billows drifting through it.
  float n=fbm(vec3(p*1.05,veilTime*.35))*.5+.5;
  float a=density*(.5+.5*smoothstep(.2,.85,n));
  gl_FragColor=vec4(vec3(1.,.985,.97)*1.18,a);
}
`

export function createEarthShot(renderer: T.WebGLRenderer, assets: EarthAssets) {
  const scene = new T.Scene()
  scene.background = new T.Color(0x000000)
  const env = createStudioEnvironment(renderer)
  scene.environment = env.texture
  scene.environmentIntensity = .35

  // Stars: seeded points on a far sphere.
  {
    const rnd = mulberry(2013), n = 5000, pos = new Float32Array(n * 3), col = new Float32Array(n * 3)
    for (let i = 0; i < n; i++) {
      const u = rnd() * 2 - 1, a = rnd() * Math.PI * 2, s = Math.sqrt(1 - u * u)
      pos.set([Math.cos(a) * s * 90000, u * 90000, Math.sin(a) * s * 90000], i * 3)
      const b = Math.pow(rnd(), 6) * 1.6 + .05, w = rnd()
      col.set([b * (.85 + .15 * w), b * .92, b * (1.05 - .15 * w)], i * 3)
    }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('color', new T.BufferAttribute(col, 3))
    scene.add(new T.Points(g, new T.PointsMaterial({ size: 1.6, sizeAttenuation: false, vertexColors: true, fog: false, depthWrite: false })))
  }

  const earth = new T.Group(); scene.add(earth)
  const sunDir = new T.Vector3(1, .2, .3).normalize()
  const camPos = new T.Vector3()
  const earthRot = new T.Matrix3()
  const clearDir = earthDir(DANKUNI.lat, DANKUNI.lon)
  const shared = { sunDir: { value: sunDir }, camPos: { value: camPos }, earthRot: { value: earthRot }, clearDir: { value: clearDir }, cloudTime: { value: 0 } }
  const b = (m: Mosaic) => new T.Vector4(m.x0, m.y0, m.n, 2 ** m.z)
  const ms = assets.mosaics
  const surfaceMat = new T.ShaderMaterial({
    vertexShader: SURFACE_VS, fragmentShader: SURFACE_FS,
    uniforms: { ...shared, dayTex: { value: assets.day }, nightTex: { value: assets.night },
      m0: { value: ms[0].tex }, m1: { value: ms[1].tex }, m2: { value: ms[2].tex }, m3: { value: ms[3].tex },
      b0: { value: b(ms[0].m) }, b1: { value: b(ms[1].m) }, b2: { value: b(ms[2].m) }, b3: { value: b(ms[3].m) },
      nightGain: { value: 2.2 }, haze: { value: 0 }, mosaicGain: { value: 1.12 } },
  })
  const surface = new T.Mesh(new T.SphereGeometry(R, 512, 256), surfaceMat)
  earth.add(surface)
  const cloudMat = new T.ShaderMaterial({ vertexShader: SURFACE_VS, fragmentShader: CLOUD_FS, transparent: true, depthWrite: false, side: T.DoubleSide,
    uniforms: { ...shared, cloudAlpha: { value: .92 } } })
  const clouds = new T.Mesh(new T.SphereGeometry(R + 9, 384, 192), cloudMat)
  earth.add(clouds)
  const atmoMat = new T.ShaderMaterial({ vertexShader: SURFACE_VS, fragmentShader: ATMO_FS, transparent: true, depthWrite: false, side: T.BackSide, blending: T.AdditiveBlending,
    uniforms: { ...shared, atmoGain: { value: 1.6 } } })
  const atmo = new T.Mesh(new T.SphereGeometry(R * 1.022, 256, 128), atmoMat)
  scene.add(atmo)

  // Lights for the 3D objects in this scene (beacon, arcs, mark).
  const key = new T.DirectionalLight(0xfff0e0, 3); scene.add(key, key.target)
  const fill = new T.HemisphereLight(0x9cbcff, 0x101820, .5); scene.add(fill)

  // ------------------------------------------------------------------ beacon: the P's cut cable end over the works
  // Proportions follow the logo's cable end (lib/pci-logo-geometry.ts cableEnd): orange sheath, cream insulation and
  // seven strands, here standing upright over Dankuni. Units km; deliberately monumental so it reads from altitude.
  const beacon = new T.Group(); earth.add(beacon)
  const orange = new T.MeshPhysicalMaterial({ color: 0xfd8b01, roughness: .32, clearcoat: .6, clearcoatRoughness: .2, emissive: 0x3a1600, emissiveIntensity: .6 })
  const cream = new T.MeshStandardMaterial({ color: 0xf3ead8, roughness: .45 })
  const copper = new T.MeshPhysicalMaterial({ color: 0xd8875a, metalness: 1, roughness: .22, emissive: 0xff7a2a, emissiveIntensity: 0 })
  const BH = 3.4, BR = .3
  const cutFace = new T.MeshStandardMaterial({ color: 0xf0b48a, metalness: 1, roughness: .12, emissive: 0xff8a3d, emissiveIntensity: .15 })
  const sheath = new T.Mesh(new T.CylinderGeometry(BR, BR * 1.06, BH, 64, 1, false), orange); sheath.position.y = BH / 2; beacon.add(sheath)
  const ins = new T.Mesh(new T.CylinderGeometry(BR * .72, BR * .72, .08, 48), cream); ins.position.y = BH + .04; beacon.add(ins)
  const strands: T.Mesh[] = []
  for (let k = 0; k < 7; k++) {
    const a = k / 6 * Math.PI * 2, r = k === 6 ? 0 : BR * .36
    const s = new T.Mesh(new T.CylinderGeometry(BR * .17, BR * .17, .26, 24), copper)
    s.position.set(Math.cos(a) * r, BH + .13, Math.sin(a) * r)
    s.rotation.set(Math.sin(a) * .18 * (r ? 1 : 0), 0, -Math.cos(a) * .18 * (r ? 1 : 0))
    // A flat, freshly cut face, as on a real cable end (not rounded caps).
    const face = new T.Mesh(new T.CircleGeometry(BR * .165, 32).rotateX(-Math.PI / 2), cutFace); face.position.y = .131; s.add(face)
    beacon.add(s); strands.push(s)
  }
  const glow = new T.PointLight(0xffa052, 0, 30, 1.2); glow.position.y = BH + .4; beacon.add(glow)
  // A soft shaft of light above the cut end.
  const shaftMat = new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide,
    uniforms: { strength: { value: 0 } },
    vertexShader: 'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: 'uniform float strength;varying vec2 vUv;void main(){float a=pow(1.-vUv.y,2.2)*(1.-pow(abs(vUv.x-.5)*2.,2.));gl_FragColor=vec4(vec3(1.,.62,.3)*a*strength,1.);}' })
  const shaft = new T.Mesh(new T.CylinderGeometry(.45, .2, 9, 48, 1, true), shaftMat); shaft.visible = false; beacon.add(shaft)
  // Ground ripple where the beacon lands.
  const rippleMat = new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending,
    uniforms: { r: { value: 0 }, strength: { value: 0 } },
    vertexShader: 'varying vec2 vP;void main(){vP=position.xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: 'uniform float r,strength;varying vec2 vP;void main(){float d=length(vP);float a=exp(-pow((d-r)*7.,2.))*strength*.5+exp(-d*d*3.)*strength*.35;gl_FragColor=vec4(vec3(1.,.55,.22)*a,1.);}' })
  const ripple = new T.Mesh(new T.PlaneGeometry(14, 14).rotateX(-Math.PI / 2), rippleMat); ripple.position.y = .02; beacon.add(ripple)
  // Orient the beacon: local +Y along the surface normal at Dankuni.
  {
    const n = earthDir(DANKUNI.lat, DANKUNI.lon)
    beacon.position.copy(n).multiplyScalar(R)
    beacon.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), n)
  }

  // ------------------------------------------------------------------ reach arcs from the works
  const destinations = [...reachStates.map(s => ({ lat: s.lat, lon: s.lon, abroad: false })), ...reachExports.map(s => ({ lat: s.lat, lon: s.lon, abroad: true }))]
  const arcMat = new T.MeshBasicMaterial({ color: 0xffa04a, toneMapped: false, transparent: true, opacity: .95 })
  const dotMat = new T.MeshBasicMaterial({ color: 0xffc27a, toneMapped: false })
  const hub = earthDir(DANKUNI.lat, DANKUNI.lon)
  const arcs = destinations.map((d, i) => {
    const to = earthDir(d.lat, d.lon)
    const ang = hub.angleTo(to)
    const lift = R * (.012 + ang * .28)
    const pts: T.Vector3[] = []
    for (let k = 0; k <= 64; k++) {
      const s = k / 64
      const p = new T.Vector3().copy(hub).lerp(to, s).normalize()
      pts.push(p.multiplyScalar(R + 4 + Math.sin(Math.PI * s) * lift))
    }
    const geo = new T.TubeGeometry(new T.CatmullRomCurve3(pts), 96, d.abroad ? 9 : 6, 6, false)
    const mesh = new T.Mesh(geo, arcMat); earth.add(mesh)
    const dot = new T.Mesh(new T.SphereGeometry(d.abroad ? 26 : 18, 16, 12), dotMat); dot.position.copy(to).multiplyScalar(R + 4); earth.add(dot)
    return { mesh, dot, total: geo.index!.count, abroad: d.abroad, order: i }
  })
  const hubDot = new T.Mesh(new T.SphereGeometry(30, 24, 16), dotMat); hubDot.position.copy(hub).multiplyScalar(R + 4); earth.add(hubDot)

  // ------------------------------------------------------------------ the PCI mark for the finale
  const mark = buildPciMark()
  mark.materials.grey.color.set(0xc9d0d5); mark.materials.grey.metalness = .55; mark.materials.grey.roughness = .3
  const markRig = new T.Group(); markRig.add(mark.group); scene.add(markRig)
  const markKey = new T.DirectionalLight(0xffe6cc, 2.6); const markRim = new T.DirectionalLight(0x9cc6ff, 2)
  scene.add(markKey, markKey.target, markRim, markRim.target)
  const glint = new T.PointLight(0xfff1e0, 0, 400, 1.4); scene.add(glint)

  // ------------------------------------------------------------------ cloud veil (flying through the cloud layer)
  const veilMat = new T.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false,
    uniforms: { density: { value: 0 }, veilTime: { value: 0 }, aspect: { value: new T.Vector2(16 / 9, 1) } },
    vertexShader: 'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: VEIL_FS })
  const veil = new T.Mesh(new T.PlaneGeometry(2, 2), veilMat); veil.frustumCulled = false; veil.renderOrder = 10; scene.add(veil)

  const tmp = new T.Vector3(), tmp2 = new T.Vector3(), up = new T.Vector3(), east = new T.Vector3(), north = new T.Vector3()
  const surfacePoint = (lat: number, lon: number, out = new T.Vector3()) => earthDir(lat, lon, out).applyQuaternion(earth.quaternion).multiplyScalar(R)

  function setCommon(camera: T.PerspectiveCamera, look: Look, t: number) {
    camPos.copy(camera.position)
    earth.updateMatrixWorld(true)
    earthRot.setFromMatrix4(earth.matrixWorld)
    shared.cloudTime.value = t
    key.position.copy(sunDir).multiplyScalar(R * 3); key.target.position.set(0, 0, 0)
    veilMat.uniforms.aspect.value.set(camera.aspect, 1)
    look.setAo(.01, 0)
    look.setFlare(.5, .5, 0)
  }
  function hideAll() {
    beacon.visible = false; arcs.forEach(a => { a.mesh.visible = false; a.dot.visible = false }); hubDot.visible = false
    markRig.visible = false; glint.intensity = 0; veilMat.uniforms.density.value = 0
  }

  /** Local frame at a surface point: up (normal), east and north, in world space. */
  function frameAt(lat: number, lon: number) {
    earthDir(lat, lon, up).applyQuaternion(earth.quaternion)
    east.set(0, 1, 0).cross(up).normalize()
    north.copy(up).cross(east).normalize()
  }

  /** 0–12 s: from orbit, through the clouds, down to the beacon over the works, then into its cut end. */
  function descent(t: number, camera: T.PerspectiveCamera, look: Look) {
    hideAll()
    // India turns into view and settles by beat 6 (4.5 s).
    earth.rotation.set(0, -.62 * (1 - easeInOut(t / 4.5)), 0)
    sunDir.set(.62, .28, .73).normalize()                  // late-afternoon sun over Bengal
    atmo.visible = true
    surfaceMat.uniforms.nightGain.value = 2.2
    cloudMat.uniforms.cloudAlpha.value = .92
    const p = easeInOut(clamp01(t / 10.4))
    // Ground target drifts from central India to Dankuni.
    const glide = easeInOut(clamp01((t - 1) / 5.8))      // on Dankuni before the sharpest imagery is needed
    const lat = lerp(19.5, DANKUNI.lat, glide), lon = lerp(80.5, DANKUNI.lon, glide)
    frameAt(lat, lon)
    const target = surfacePoint(lat, lon, tmp2)
    // Distance runs in log space: a steady dolly from 19,000 km to 11 km.
    const d = 19000 * Math.pow(11 / 19000, p)
    const tilt = lerp(0, 62, easeInOut(clamp01((t - 5.5) / 4.5))) * rad
    camera.position.copy(target).addScaledVector(up, Math.cos(tilt) * d).addScaledVector(north, -Math.sin(tilt) * d)
    camera.up.copy(north)
    camera.fov = 34
    camera.near = Math.max(.02, d * .02); camera.far = 200000
    // Aim slightly above the target late on, so the beacon sits a little right of centre with room for the caption.
    camera.lookAt(target)
    // Beacon rises at beat 12 (9 s).
    const rise = ease(span(t, 9, 9.9))
    if (t > 8.95) {
      beacon.visible = true
      beacon.scale.set(1, Math.max(.001, rise), 1)
      shaftMat.uniforms.strength.value = .55 * rise
      rippleMat.uniforms.r.value = 3.2 * ease(span(t, 9, 11)); rippleMat.uniforms.strength.value = .7 * (1 - ease(span(t, 9.4, 11.2))) * rise
      glow.intensity = 25 * rise
      copper.emissiveIntensity = .25 * rise
    }
    // Dive into the cut end (10.6–12 s): the strands fill the frame and glow toward the cut.
    const dive = easeInOut(span(t, 10.4, 12))
    if (dive > 0) {
      const tip = tmp.copy(up).multiplyScalar(R + BH + .2).add(new T.Vector3())
      const tipWorld = beacon.localToWorld(new T.Vector3(0, BH + .2, 0))
      const from = camera.position.clone()
      const close = tipWorld.clone().addScaledVector(up, .95).addScaledVector(north, -.22)
      camera.position.lerpVectors(from, close, dive)
      const aim = target.clone().lerp(tipWorld, ease(dive * 1.4))
      camera.near = lerp(camera.near, .005, dive)
      camera.lookAt(aim)
      copper.emissiveIntensity = lerp(.25, .38, dive)
      glow.intensity = lerp(25, 0, ease(Math.min(1, dive * 3.5)))   // gone before the cream insulation can bloom
      void tip
    }
    // Through the cloud layer around beat 8 (6 s).
    veilMat.uniforms.density.value = Math.exp(-Math.pow((t - 6.1) / .45, 2)) * .82
    veilMat.uniforms.veilTime.value = t
    surfaceMat.uniforms.haze.value = 1 / 4000 * (1 - p) + 1 / 260 * p
    atmoMat.uniforms.atmoGain.value = 1.6
    setCommon(camera, look, t)
    look.setDepthOfField(d, 0, .001)
    look.setBloom(.45, 1.1, .5)
  }

  /** The reach: night side over India, arcs drawn from the works to every client location. `t` is local (0–4.5 s). */
  function reach(t: number, camera: T.PerspectiveCamera, look: Look, dur = 4.5) {
    const q = dur / 4.5
    hideAll()
    earth.rotation.set(0, 0, 0)
    sunDir.set(-.55, .15, -.82).normalize()               // the sun behind the planet: India at night
    surfaceMat.uniforms.nightGain.value = 3.2
    cloudMat.uniforms.cloudAlpha.value = .55
    const c = surfacePoint(DANKUNI.lat - 4, DANKUNI.lon - 10, tmp2)
    frameAt(DANKUNI.lat - 4, DANKUNI.lon - 10)
    const d = lerp(9000, 13500, easeInOut(t / dur))
    const orbit = lerp(-.25, .1, easeInOut(t / dur))
    camera.position.copy(c).addScaledVector(up, d * Math.cos(.35)).addScaledVector(east, d * Math.sin(orbit)).addScaledVector(north, -d * Math.sin(.35))
    camera.up.copy(north); camera.fov = 34; camera.near = 20; camera.far = 200000
    camera.lookAt(c)
    hubDot.visible = true
    arcs.forEach((a, i) => {
      // India first, then the world, one arc every half beat-ish.
      const start = (a.abroad ? 1.6 + (i - reachStates.length) * .18 : .1 + i * .07) * q
      const k = easeInOut(span(t, start, start + .9 * q))
      a.mesh.visible = k > 0; a.dot.visible = k > .98
      a.mesh.geometry.setDrawRange(0, Math.floor(a.total * k / 3) * 3)
    })
    surfaceMat.uniforms.haze.value = 0
    atmoMat.uniforms.atmoGain.value = 1.2
    setCommon(camera, look, t + 50)
    look.setDepthOfField(d, 0, .001)
    look.setBloom(.8, .7, .6)
  }

  /** The finale: arcs fold back into the works, the mark draws itself over the Earth as the sun rises behind the limb. */
  function finale(t: number, camera: T.PerspectiveCamera, look: Look) {
    hideAll()
    earth.rotation.set(0, 0, 0)
    // High above the Bay of Bengal looking north over India: the curve of the Earth sits low in frame and the sun
    // comes up just behind it. Horizon dip from altitude h is acos(R / (R + h)).
    const h = 1800 + 250 * easeInOut(span(t, 0, 6))
    frameAt(DANKUNI.lat - 9, DANKUNI.lon - 1)
    const base = surfacePoint(DANKUNI.lat - 9, DANKUNI.lon - 1, tmp)
    camera.position.copy(base).addScaledVector(up, h)
    const dip = Math.acos(R / (R + h))
    const pitch = -(dip - 11 * rad)                        // horizon 11 degrees below the centre: room for the end card
    const fwd = new T.Vector3().copy(north).multiplyScalar(Math.cos(pitch)).addScaledVector(up, Math.sin(pitch)).normalize()
    camera.up.copy(up); camera.fov = 30; camera.near = 2; camera.far = 200000
    camera.lookAt(tmp2.copy(camera.position).add(fwd))
    // Sunrise: the sun climbs from just below the limb to just above it.
    const rise = easeInOut(span(t, .2, 3.6))
    const sunPitch = -dip + lerp(-2.6, 1.4, rise) * rad
    const flat = new T.Vector3().copy(north).applyAxisAngle(up, -17 * rad)  // rises right of the mark, not behind the P
    sunDir.copy(flat).multiplyScalar(Math.cos(sunPitch)).addScaledVector(up, Math.sin(sunPitch)).normalize()
    surfaceMat.uniforms.nightGain.value = 3
    cloudMat.uniforms.cloudAlpha.value = .75
    atmoMat.uniforms.atmoGain.value = .7
    surfaceMat.uniforms.haze.value = 0
    // Arcs fold back into the works during the first beat.
    // The mark, in front of the camera above the limb, drawn by its cable.
    markRig.visible = true
    mark.pose(Math.min(MARK_INTRO_SECONDS, (t + .35) * 1.35))   // already drawing on the cut
    const md = 600
    camera.updateMatrixWorld()
    const right = new T.Vector3().setFromMatrixColumn(camera.matrixWorld, 0)
    const camUp = new T.Vector3().setFromMatrixColumn(camera.matrixWorld, 1)
    markRig.position.copy(camera.position).addScaledVector(fwd, md).addScaledVector(camUp, md * .12)
    markRig.quaternion.copy(camera.quaternion)
    const width = 2 * md * Math.tan(T.MathUtils.degToRad(camera.fov / 2)) * camera.aspect
    const scale = width * .3 / 165
    markRig.scale.setScalar(scale)
    const settle = ease(span(t, .2, 2.8))
    mark.group.rotation.set(.14 * (1 - settle), -.4 * (1 - settle), 0)
    markKey.position.copy(markRig.position).addScaledVector(camUp, 300).addScaledVector(right, -250).addScaledVector(fwd, -400)
    markKey.target.position.copy(markRig.position)
    markKey.intensity = 2.2
    markRim.position.copy(markRig.position).addScaledVector(fwd, 500).addScaledVector(camUp, 120).addScaledVector(right, 80)
    markRim.target.position.copy(markRig.position)
    markRim.color.set(0xffc48a); markRim.intensity = 1.5 + 2 * rise   // the sunrise rims the mark
    const sweep = span(t, 3.4, 4.5)
    glint.distance = 0; glint.decay = 2
    glint.intensity = Math.sin(Math.PI * sweep) * 2.2e4 * scale * scale
    glint.position.copy(markRig.position).addScaledVector(right, lerp(-.55, .55, sweep) * width * .34).addScaledVector(camUp, 20 * scale).addScaledVector(fwd, -30 * scale)
    setCommon(camera, look, t + 60)
    const sp = camera.position.clone().addScaledVector(sunDir, 60000).project(camera)
    look.setFlare(sp.x * .5 + .5, sp.y * .5 + .5, sp.z < 1 ? .45 * rise : 0)
    look.setDepthOfField(md, 0, .001)
    look.setBloom(.5, 1.2, .55)
  }

  return {
    scene, descent, reach, finale,
    dispose() { env.dispose() },
  }
}
