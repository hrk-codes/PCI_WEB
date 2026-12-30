import styles from './cable-journey.module.css'

const strands = [-3, -2, -1, 0, 1, 2, 3]
const feed = 'M465 146 C520 146 535 114 586 114'
const foldedFeed = 'M515 118 H593 A43 43 0 0 1 593 204 H81 A55 55 0 0 0 81 314'
const span = 'M643 114 C726 114 790 102 843 78 Q952 122 1061 78 Q1132 110 1200 94'

/** Each highlight follows the same path as the underlying wire, at any scale. */
function Wire({ path, delay }: { path: string; delay: number }) {
  return <>
    <path d={path}/>
    <path className={styles.trace} d={path} pathLength={1} style={{animationDelay: delay + 's'}}/>
  </>
}

function StrandingLine() {
  return <g className={styles.factory}>
    <g className={styles.filaments}>
      {strands.map(i => (
        <Wire key={i} path={`M0 ${146 + i * 23} C83 ${146 + i * 23} 109 ${146 + i * 3} 189 ${146 + i * 3}`} delay={Math.abs(i) * .08}/>
      ))}
    </g>
    <g className={styles.steel}>
      <path d="M180 121 H191 L213 133 V159 L191 171 H180 Z M191 121 V171"/>
      <path d="M213 138 H360 M213 154 H360"/>
      <svg x="213" y="138" width="147" height="16" overflow="hidden">
        <g className={styles.twist}>
          {Array.from({length:16}, (_, i) => (
            <path key={i} d={`M${i * 12 - 28} 0 q12 6 14 16`}/>
          ))}
        </g>
      </svg>
      <path className={styles.trace} pathLength={1} d="M212 146 H359" style={{animationDelay:'1.25s'}}/>
    </g>
    <g className={styles.machine}>
      <path d="M352 123 H369 V169 H352 Z M369 112 H415 V180 H369 Z M415 120 L447 131 V161 L415 172 M447 134 H465 V158 H447"/>
      <path d="M378 112 V94 L364 70 H420 L406 94 V112 M378 94 H406 M377 180 V196 H407 V180 M364 196 H420"/>
      <path d="M379 122 V130 M387 122 V130 M395 122 V130 M403 122 V130"/>
    </g>
    <path className={styles.steel} d="M352 141 H403 L442 146 L403 151 H352"/>
    <path className={styles.orange} d="M392 99 V110 M415 132 L441 140 H465 M415 160 L441 152 H465"/>
  </g>
}

function Drum() {
  return <g>
    <g className={styles.machine}>
      <path d="M674 90 H574 A56 87 0 0 0 574 264 H683 M574 90 A56 87 0 0 1 613 114 M574 264 A56 87 0 0 0 613 240"/>
      <path d="M575 90 A56 87 0 0 0 575 264" transform="translate(-9 0)"/>
      <path d="M576 103 A47 74 0 0 0 576 251"/>
    </g>
    <g className={styles.windings} clipPath="url(#behind-drum-face)">
      <path d="M641 114 H578 A39 63 0 0 0 578 240 H641"/>
      {Array.from({length:10}, (_, i) => (
        <path key={i} d={`M${586 + i * 8} 114 a39 63 0 0 0 0 126`} style={{animationDelay: (3.8 + i * .13) + 's'}}/>
      ))}
    </g>
    <g transform="translate(683 177) scale(.65 1)">
      <circle className={styles.machine} cx="-13" r="87"/>
      <circle className={styles.steel} r="87"/>
      <circle className={styles.machine} r="77"/>
      <g className={styles.spokes}>
        {Array.from({length:8}, (_, i) => (
          <g key={i} transform={`rotate(${i * 45})`}>
            <path className={styles.steel} d="M-3 -24 L-7 -76 M3 -24 L7 -76"/>
            <circle className={styles.machine} cy="-63" r="3" transform="rotate(22.5)"/>
          </g>
        ))}
        <path className={styles.orange} d="M0 -82 A82 82 0 0 1 58 -58"/>
      </g>
      <circle className={styles.steel} r="24"/>
      <circle className={styles.orange} r="13"/>
    </g>
  </g>
}

function Tower({ x }: { x: number }) {
  return <g transform={`translate(${x} 0)`}>
    <path className={styles.braces} d="M-10 60 L13 102 H-13 L10 60 M-13 102 L18 148 H-18 L13 102 M-18 148 L25 200 H-25 L18 148 M-25 200 L34 264 M25 200 L-34 264 M-7 36 L10 60 M7 36 L-10 60"/>
    <path className={styles.steel} d="M-34 264 L-13 102 L-7 36 L0 22 L7 36 L13 102 L34 264 M-42 264 H-26 M26 264 H42 M-7 36 H7"/>
    <path className={styles.steel} d="M-7 36 L-44 60 M7 36 L44 60 M-58 60 H58 L11 72 M-58 60 L-11 72 M-47 102 H47 L14 113 M-47 102 L-14 113"/>
    <path className={styles.machine} d="M-53 60 V78 M53 60 V78 M-42 102 V120 M42 102 V120"/>
    {[-1, 1].map(side => <g key={side} transform={`scale(${side} 1)`}>
      <path className={styles.steel} d="M50 66 h6 M50 71 h6 M39 108 h6 M39 113 h6"/>
      <circle className={styles.orange} cx="53" cy="78" r="3"/>
    </g>)}
  </g>
}

export function CableJourney() {
  return <svg className={styles.scene} data-cable-journey="" viewBox="0 0 1200 280" preserveAspectRatio="xMinYMin meet"
    role="img" aria-label="Fine wires twist into one conductor. It is insulated, wound onto a drum and strung between two towers.">
    <defs>
      <clipPath id="behind-drum-face">
        <path d="M500 0 H1200 V280 H500 Z M618 177 a56 87 0 1 0 112 0 a56 87 0 1 0 -112 0" clipRule="evenodd"/>
      </clipPath>
    </defs>
    <g className={styles.layout}>
      <StrandingLine/>
      <g className={styles.network}>
        <path className={styles.ground} d="M510 264 H1199"/>
        <path className={styles.braces} d="M896 22 Q1005 68 1114 22 Q1157 40 1200 41 M854 120 Q963 175 1072 120 Q1136 151 1200 138 M938 120 Q1047 175 1156 120 Q1178 131 1200 134 M949 78 Q1058 129 1167 78 L1200 90"/>
        <Tower x={896}/>
        <Tower x={1114}/>
        <Drum/>
        <g className={styles.line} clipPath="url(#behind-drum-face)">
          <path className={styles.guide} d={span}/>
          <path className={styles.stringing} d={span} pathLength={1}/>
          <path className={styles.trace} d={span} pathLength={1} style={{animationDelay:'5s'}}/>
        </g>
      </g>
      <g className={styles.insulation}>
        <g className={styles.wide}>
          <Wire path={feed} delay={2.55}/>
        </g>
        <g className={styles.narrow}>
          <Wire path={foldedFeed} delay={2.55}/>
        </g>
      </g>
    </g>
  </svg>
}
