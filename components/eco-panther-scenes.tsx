import { TruckDrive } from './eco-panther-drive'
import styles from './eco-panther-story.module.css'

/** The drawings of the ECO Panther story: a windy night, two conductors cut across, two thermometers, and the morning. */

function Turbine({ x, y, size, turn = 0 }: { x: number; y: number; size: number; turn?: number }) {
  return <g transform={`translate(${x} ${y}) scale(${size})`}>
    <path className={styles.mast} d="M-3 0L-6.500 250H6.500L3 0Z"/>
    <g transform={`rotate(${turn})`}><g className={styles.blades}>
      {[0, 120, 240].map(angle => <path key={angle} transform={`rotate(${angle})`} d="M-3 -4C-9 -26 -8 -44 -1 -118C4 -70 5 -30 3 -4Z"/>)}
    </g></g>
    <circle className={styles.hub} r="7"/>
  </g>
}

function Pylon({ x, y, size }: { x: number; y: number; size: number }) {
  return <g className={styles.pylon} transform={`translate(${x} ${y}) scale(${size})`}>
    <path d="M-34 0L-13 -108L-7 -196L0 -222L7 -196L13 -108L34 0M-13 -108H13M-24 -54H24M-13 -108L24 -54L-34 0M13 -108L-24 -54L34 0M-10 -150L13 -108M10 -150L-13 -108M-7 -196L10 -150M7 -196L-10 -150"/>
    <path d="M-7 -196L-52 -180H52L7 -196M-10 -150L-60 -134H60L10 -150M-52 -180V-168M52 -180V-168M-60 -134V-122M60 -134V-122"/>
  </g>
}

/** Conductors hung between pylons: a shallow curve from one insulator to the next. */
const span = (points: [number, number][], sag: number) => points.map(([x, y], i) => {
  if (!i) return `M${x} ${y}`
  const [px, py] = points[i - 1]
  return `Q${(px + x) / 2} ${(py + y) / 2 + sag} ${x} ${y}`
}).join('')

/** The line fades in from the left, so it never runs behind the text or starts in mid-air. */
function LineFade({ id, from, to, color }: { id: string; from: number; to: number; color: string }) {
  return <defs><linearGradient id={id} gradientUnits="userSpaceOnUse" x1={from} x2={to} y1="0" y2="0"><stop stopColor={color} stopOpacity="0"/><stop offset="1" stopColor={color}/></linearGradient></defs>
}

const night = [{ x: 640, y: 690, size: .78 }, { x: 1030, y: 640, size: 1 }, { x: 1500, y: 700, size: 1.24 }]
const strung = (pylons: typeof night, side: number, height: number, start: [number, number], end: [number, number]): [number, number][] =>
  [start, ...pylons.map(({ x, y, size }): [number, number] => [x + side * size, y + height * size]), end]

export function NightScene() {
  return <svg className={styles.night} viewBox="0 0 1600 780" preserveAspectRatio="xMaxYMax slice" aria-hidden="true" focusable="false">
    <LineFade id="eco-night-line" from={500} to={720} color="#ff8f63"/>
    <circle className={styles.glow} cx="1180" cy="210" r="190"/>
    <circle className={styles.moon} cx="1180" cy="210" r="74"/>
    <g className={styles.stars}>{[[120, 90], [330, 160], [520, 70], [700, 190], [820, 96], [960, 150], [1010, 60], [1340, 90], [1420, 220], [1530, 130], [220, 260], [610, 270]].map(([x, y], i) => <circle key={x} cx={x} cy={y} r={i % 3 ? 1.8 : 2.8}/>)}</g>
    <path className={styles.far} d="M0 590C180 520 330 560 520 500C700 446 840 520 1010 462C1190 402 1340 470 1600 396V780H0Z"/>
    <Turbine x={858} y={300} size={.72} turn={14}/>
    <Turbine x={1290} y={226} size={.92} turn={52}/>
    <Turbine x={1476} y={262} size={.7} turn={88}/>
    <path className={styles.mid} d="M0 664C230 600 420 660 650 600C860 546 1040 620 1230 560C1390 510 1490 560 1600 528V780H0Z"/>
    {night.map(pylon => <Pylon key={pylon.x} {...pylon}/>)}
    <g className={styles.live} stroke="url(#eco-night-line)">
      <path d={span(strung(night, -52, -168, [180, 640], [1700, 470]), 58)}/>
      <path d={span(strung(night, 60, -122, [240, 690], [1700, 530]), 58)}/>
    </g>
    <path className={styles.near} d="M0 716C260 664 470 730 760 680C1020 636 1240 726 1600 676V780H0Z"/>
  </svg>
}

const round = (n: number) => Number(n.toFixed(2))
const at = (radius: number, angle: number) => `${round(Math.cos(angle) * radius)} ${round(Math.sin(angle) * radius)}`
/** Shaped wires of one layer: equal sectors between two radii, with a hairline gap. */
const shaped = (count: number, inner: number, outer: number) => Array.from({ length: count }, (_, i) => {
  const from = (i / count) * Math.PI * 2 - Math.PI / 2, to = from + Math.PI * 2 / count, gap = .9
  return `M${at(inner, from + gap / inner)}L${at(outer, from + gap / outer)}A${outer} ${outer} 0 0 1 ${at(outer, to - gap / outer)}L${at(inner, to - gap / inner)}A${inner} ${inner} 0 0 0 ${at(inner, from + gap / inner)}Z`
})
/** Round wires of one layer: six more than the layer inside it, one wire diameter further out. */
const wires = (layer: number, radius: number) => Array.from({ length: layer * 6 || 1 }, (_, i) => {
  const angle = (i / (layer * 6 || 1)) * Math.PI * 2 + layer * .3
  return [round(Math.cos(angle) * layer * radius * 2), round(Math.sin(angle) * layer * radius * 2)]
})

export function CutConductors() {
  return <figure className={styles.comparison} aria-labelledby="eco-drawing">
    <div className="wrap">
      <div className={styles.pair}>
        <div>
          <svg viewBox="-103 -103 206 206" role="img" aria-label="Cross section of a conductor made only of round wires, with gaps between them.">
            <circle className={styles.rim} r="101"/>
            {[0, 1, 2, 3].map(layer => <g key={layer} className={layer < 2 ? styles.core : styles.wire}>{wires(layer, 14.3).map(([x, y]) => <circle key={`${x} ${y}`} cx={x} cy={y} r="13.6"/>)}</g>)}
          </svg>
          <h3>Round wires</h3>
          <p>They touch at points, and the space between them stays empty.</p>
        </div>
        <div>
          <svg viewBox="-103 -103 206 206" role="img" aria-label="Cross section of ECO Panther conductor: seven round wires in the centre, then two layers of trapezoidal wires, 8 and 12, fitted closely together.">
            <circle className={styles.rim} r="101"/>
            <g className={`${styles.wire} ${styles.outer}`}>{shaped(12, 67.5, 99.5).map(d => <path key={d} d={d}/>)}</g>
            <g className={`${styles.wire} ${styles.inner}`}>{shaped(8, 35, 66).map(d => <path key={d} d={d}/>)}</g>
            <g className={styles.core}>{[0, 1].map(layer => wires(layer, 11.4).map(([x, y]) => <circle key={`${x} ${y}`} cx={x} cy={y} r="10.9"/>))}</g>
          </svg>
          <h3>ECO Panther</h3>
          <p>Seven round wires in the centre, then 8 and 12 trapezoidal wires that close the gaps.</p>
        </div>
      </div>
      <figcaption id="eco-drawing">Two conductors of the same diameter, cut across. Illustrative, not to scale.</figcaption>
    </div>
  </figure>
}

export function Thermometers() {
  const tubes = [{ x: 105, name: 'ACSR', limit: 75 }, { x: 265, name: 'ECO Panther', limit: 95 }], level = (degrees: number) => 330 - degrees * 2.8
  return <svg className={styles.thermometers} viewBox="0 0 370 460" role="img" aria-label="Highest operating temperature: ACSR 75 °C, ECO Panther 95 °C.">
    {tubes.map(({ x, name, limit }, i) => <g key={name} className={i ? styles.hot : styles.warm}>
      <path className={styles.tube} d={`M${x - 20} 338V50A20 20 0 0 1 ${x + 20} 50V338A34 34 0 1 1 ${x - 20} 338Z`}/>
      <path className={styles.mercury} d={`M${x - 9} 344V${level(limit)}A9 9 0 0 1 ${x + 9} ${level(limit)}V344A23 23 0 1 1 ${x - 9} 344Z`}/>
      {[0, 25, 50, 75, 100].map(mark => <path key={mark} className={styles.tick} d={`M${x + 27} ${level(mark)}H${x + 37}`}/>)}
      <text className={styles.degrees} x={x - 30} y={level(limit) + 9} textAnchor="end">{limit}°</text>
      <text className={styles.name} x={x} y="436" textAnchor="middle">{name}</text>
    </g>)}
  </svg>
}

function Drum({ x }: { x: number }) {
  return <g transform={`translate(${x} -84)`}>
    <circle className={styles.drum} r="40"/>
    <circle className={styles.wound} r="29"/>
    <circle className={styles.wound} r="21"/>
    <circle className={styles.wound} r="13"/>
    <circle className={styles.drumHub} r="6"/>
  </g>
}
function Wheel({ x }: { x: number }) {
  return <g transform={`translate(${x} -14)`}><circle className={styles.tyre} r="15"/><g data-wheel><circle className={styles.rimHub} r="7"/><path className={styles.spokes} d="M-7 0H7M0 -7V7"/></g></g>
}

const morning = [{ x: 930, y: 440, size: .74 }, { x: 1210, y: 420, size: .9 }, { x: 1530, y: 452, size: 1.1 }]

export function MorningScene() {
  return <TruckDrive><svg className={styles.morning} viewBox="0 0 1600 580" preserveAspectRatio="xMidYMax slice" role="img" aria-label="Morning on the wind farm: a truck carries three drums of conductor along the road towards turbines and pylons.">
    <LineFade id="eco-morning-line" from={740} to={900} color="#d64a17"/>
    <circle className={styles.sunGlow} cx="1060" cy="372" r="230"/>
    <circle className={styles.sun} cx="1060" cy="372" r="96"/>
    <path className={styles.far} d="M0 420C200 350 380 402 580 350C780 300 960 382 1140 334C1320 288 1450 340 1600 300V580H0Z"/>
    <Turbine x={708} y={148} size={.78} turn={24}/>
    <Turbine x={1380} y={104} size={.9} turn={70}/>
    <Turbine x={470} y={214} size={.6} turn={100}/>
    <path className={styles.mid} d="M0 470C240 412 460 462 700 420C930 380 1150 440 1330 398C1450 372 1530 392 1600 380V580H0Z"/>
    {morning.map(pylon => <Pylon key={pylon.x} {...pylon}/>)}
    <g className={styles.live} stroke="url(#eco-morning-line)">
      <path d={span(strung(morning, -52, -168, [700, 400], [1700, 270]), 42)}/>
      <path d={span(strung(morning, 60, -122, [760, 428], [1700, 330]), 42)}/>
    </g>
    <path className={styles.near} d="M0 496C300 474 700 500 1000 482C1260 468 1440 484 1600 474V580H0Z"/>
    <path className={styles.road} d="M0 528H1600V566H0Z"/>
    <path className={styles.lane} d="M0 547H1600"/>
    <g transform="translate(0 548)"><g data-truck transform="translate(450 0)">
      <g data-body>
      <Drum x={52}/><Drum x={138}/><Drum x={224}/>
      <path className={styles.bed} d="M0 -44H282V-28H0Z"/>
      <path className={styles.cab} d="M288 -28V-104C288 -110 292 -114 298 -114H338C344 -114 348 -112 351 -106L370 -68V-28Z"/>
      <path className={styles.glass} d="M306 -100H336L352 -68H306Z"/>
      <path className={styles.bed} d="M282 -28H374V-18H8V-28Z"/>
      </g>
      {[44, 80, 206, 242, 330].map(x => <Wheel key={x} x={x}/>)}
    </g></g>
  </svg></TruckDrive>
}
