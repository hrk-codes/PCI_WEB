/**
 * The milestone runner's body as a pure function: joint angles in, SVG transforms out. The server uses it to draw the
 * runner standing at the finish, and the browser calls it on every frame of the run.
 */
const rad = Math.PI / 180
const thighLength = 34, shinLength = 33, footDrop = 7

// One stride at eight even moments, from the foot landing. Angles in degrees, forward positive; the knee bends back.
const thighs = [28, 8, -12, -28, -14, 18, 46, 45]
const knees = [12, 30, 22, 18, 76, 106, 88, 40]

/** Smooth, endlessly repeating curve through evenly spaced values. */
function cycle(values: number[], phase: number) {
  const n = values.length, p = (((phase % 1) + 1) % 1) * n, i = Math.floor(p), t = p - i
  const [a, b, c, d] = [-1, 0, 1, 2].map(k => values[(i + k + n) % n])
  return b + .5 * t * (c - a + t * (2 * a - 5 * b + 4 * c - d + t * (3 * (b - c) + d - a)))
}
const mix = (a: number, b: number, k: number) => a + (b - a) * k
const turn = (degrees: number) => `rotate(${degrees.toFixed(2)})`

function leg(phase: number, stand: number, standAngle: number) {
  const thigh = mix(cycle(thighs, phase), standAngle, stand), knee = mix(cycle(knees, phase), 3, stand)
  const shin = thigh - knee, foot = shin * mix(.55, 0, stand)
  return {
    thigh: turn(-thigh), shin: turn(knee), foot: turn(shin - foot),
    depth: Math.cos(thigh * rad) * thighLength + Math.cos(shin * rad) * shinLength + footDrop,
  }
}

/** The flag streams back from the pole; the wave grows towards its free end. */
function flag(time: number, wind: number) {
  const width = 62, height = 38, steps = 12
  const point = (i: number, y: number) => {
    const s = i / steps
    return `${(-s * width * mix(.94, 1, wind)).toFixed(1)} ${(y + Math.sin(time * 9 - s * 5.4) * 5.5 * s ** .8 + (1 - wind) * s * 5).toFixed(1)}`
  }
  const along = Array.from({ length: steps + 1 }, (_, i) => i)
  return `M${along.map(i => point(i, 0)).join('L')}L${along.reverse().map(i => point(i, height)).join('L')}Z`
}

/**
 * `phase` counts strides, `stand` blends from running (0) to standing (1), `cheer` raises the free arm, `hop` lifts the
 * whole body, `time` (seconds) waves the flag.
 */
export function runnerPose({ phase, stand, cheer, hop, time }: { phase: number; stand: number; cheer: number; hop: number; time: number }) {
  const near = leg(phase, stand, 5), far = leg(phase + .5, stand, -6)
  const step = ((phase % .5) + .5) % .5
  const flight = step > .36 ? Math.sin((step - .36) / .14 * Math.PI) * 6 * (1 - stand) : 0
  const lean = mix(10, 0, stand)
  // The free arm swings against the near leg. The other one holds the flag high and gives a little with each step.
  const swing = mix(cycle(thighs, phase + .5) * .95 - 6, mix(-8, -122, cheer), stand)
  const elbow = mix(88, mix(14, -34, cheer), stand)
  const hold = mix(104 + Math.sin(phase * Math.PI * 4) * 4, 88, stand), bend = mix(44, 62, stand)
  const wave = Math.sin(time * 9 - 2.7) * 3.4
  return {
    body: `translate(0 ${(-Math.max(near.depth, far.depth) - flight - hop).toFixed(2)})`,
    torso: turn(lean),
    head: turn(-lean * .7),
    nearThigh: near.thigh, nearShin: near.shin, nearFoot: near.foot,
    farThigh: far.thigh, farShin: far.shin, farFoot: far.foot,
    nearArm: turn(-swing), nearForearm: turn(-elbow),
    flagArm: turn(-hold), flagForearm: turn(-bend),
    pole: turn(hold + bend - lean + mix(7, 3, stand) + Math.sin(phase * Math.PI * 4 + 1) * 2 * (1 - stand)),
    letters: `translate(-31 ${(26.4 + wave + stand).toFixed(2)}) rotate(${(-Math.cos(time * 9 - 2.7) * 7).toFixed(2)})`,
    cloth: flag(time, 1 - stand * .45),
  }
}
export type RunnerPart = keyof ReturnType<typeof runnerPose>
