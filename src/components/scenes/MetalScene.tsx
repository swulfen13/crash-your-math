import type { MetalRun } from '../../lib/charges'
import { elements } from '../../library/elements'
import { ionLabel } from '../../library/ions'
import { clamp, ease, HEIGHT, INK, RED, type SceneProps } from './shared'

/** Spots in a block, row by row. */
function block(count: number, from: number, to: number) {
  const cols = Math.ceil(Math.sqrt((count * (to - from)) / (HEIGHT - 50)))
  const rows = Math.ceil(count / cols)
  const cell = Math.min((to - from) / cols, (HEIGHT - 50) / rows, 72)
  const x0 = (from + to - cell * cols) / 2
  const y0 = (HEIGHT + 20 - cell * rows) / 2
  return { r: cell * 0.36, at: (i: number) => ({ x: x0 + cell * ((i % cols) + 0.5), y: y0 + cell * (Math.floor(i / cols) + 0.5) }) }
}

/** Electrons jump from the metal on the left to the ions on the right. */
export function MetalScene({ run, progress, width, started }: SceneProps<MetalRun>) {
  const { metal, ion } = run
  const middle = width / 2
  const left = block(run.counts[0], 8, middle - 34)
  const right = block(run.counts[1], middle + 34, width - 8)
  const moves = run.outcome !== 'no_reaction'
  const lost = run.given - run.needed
  const flight = (i: number) => (moves ? ease(clamp((progress - 0.1 - (0.4 * i) / run.given) / 0.3, 0, 1)) : 0)
  const landed = (i: number) => flight(i) === 1
  const every = (from: number, n: number) => Array.from({ length: n }, (_, k) => from + k)

  const ball = (key: string, spot: { x: number; y: number }, r: number, label: string, element: string, bad = false) => (
    <g key={key} transform={`translate(${spot.x} ${spot.y})`}>
      <circle r={r} fill={elements[element].fill} stroke={bad ? RED : INK} strokeWidth={bad ? 3 : 2} />
      <text y={r * 0.32} fontSize={r * 0.85} textAnchor="middle" fill={bad ? RED : INK}>{label}</text>
    </g>
  )
  const around = (spot: { x: number; y: number }, r: number, k: number, n: number) => {
    const angle = -Math.PI / 2 + (k - (n - 1) / 2) * 0.75
    return { x: spot.x + Math.cos(angle) * r * 1.15, y: spot.y + Math.sin(angle) * r * 1.15 }
  }

  return (
    <>
      <rect x={middle + 24} y="0" width={middle} height={HEIGHT} fill="#8fc6e8" opacity=".25" />
      <text x={middle / 2 - 10} y="22" fontSize="14" textAnchor="middle" fill={INK}>metal</text>
      <text x={middle * 1.5 + 12} y="22" fontSize="14" textAnchor="middle" fill={INK}>ions in water</text>
      {Array.from({ length: run.counts[0] }, (_, i) => {
        const gone = every(i * metal.charge, metal.charge).every(landed)
        return ball(`m${i}`, left.at(i), left.r, gone ? ionLabel(metal) : metal.formula, metal.element)
      })}
      {Array.from({ length: run.counts[1] }, (_, i) => {
        const full = every(i * ion.charge, ion.charge).every((e) => e < run.given && landed(e))
        return ball(`i${i}`, right.at(i), right.r, full ? ion.formula : ionLabel(ion), ion.element, moves && progress === 1 && !full)
      })}
      {started && Array.from({ length: run.given }, (_, e) => {
        const start = around(left.at(Math.floor(e / metal.charge)), left.r, e % metal.charge, metal.charge)
        const spare = e - run.needed
        const end = spare < 0
          ? around(right.at(Math.floor(e / ion.charge)), right.r, e % ion.charge, ion.charge)
          : { x: middle - 4 + (spare % 2 ? 12 : -12) * (lost > 1 ? 1 : 0), y: 46 + ((Math.floor(spare / 2) + 0.5) * (HEIGHT - 60)) / Math.ceil(lost / 2) }
        const p = flight(e)
        const red = spare >= 0 && p === 1
        return (
          <g key={e} transform={`translate(${start.x + (end.x - start.x) * p} ${start.y + (end.y - start.y) * p - Math.sin(Math.PI * p) * 24})`}>
            <circle r="6" fill="var(--color-paper)" stroke={red ? RED : INK} strokeWidth={red ? 2.5 : 1.5} />
            <path d="M-3 0h6" stroke={red ? RED : INK} strokeWidth="1.8" />
          </g>
        )
      })}
    </>
  )
}
