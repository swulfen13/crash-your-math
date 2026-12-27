import type { SaltRun } from '../../lib/charges'
import { elements } from '../../library/elements'
import { ionLabel } from '../../library/ions'
import { clamp, ease, HEIGHT, INK, RED, type SceneProps } from './shared'

const MID = HEIGHT / 2

/** Plus charges come from above, minus charges from below. Each pair cancels out; what is left stays. */
export function SaltScene({ run, progress, width, started }: SceneProps<SaltRun>) {
  const [plus, minus] = [run.counts[0] * run.cation.charge, -run.counts[1] * run.anion.charge]
  const pairs = Math.min(plus, minus)
  const move = ease(clamp((progress - 0.1) / 0.5, 0, 1))
  const vanish = clamp((progress - 0.62) / 0.12, 0, 1)
  const join = run.charge === 0 ? ease(clamp((progress - 0.78) / 0.22, 0, 1)) : 0
  const most = Math.max(plus, minus)
  const size = Math.min((width - 20) / most / 2.3, 9)
  const place = (i: number, n: number) => 10 + ((width - 20) * (i + 0.5)) / n
  // The leftover charges hang in the air and tremble.
  const shake = run.charge === 0 || progress === 1 ? 0 : clamp((progress - 0.62) * 8, 0, 1)

  const row = (ion: SaltRun['cation'], count: number, side: -1 | 1) => {
    const r = Math.min((width - 20) / count / 2.4, 25)
    return Array.from({ length: count }, (_, i) => {
      const x = place(i, count)
      const y = MID + side * (82 - join * (82 - r - 2))
      return (
        <g key={i} transform={`translate(${x + Math.sin(progress * 60 + i) * shake * 2} ${y})`}>
          <circle r={r} fill={elements[ion.element].fill} stroke={INK} strokeWidth="2" />
          <text y={r * 0.3} fontSize={Math.max(r * (ion.formula.length > 2 ? 0.62 : 0.85), 8)} textAnchor="middle" fill={INK}>{ionLabel(ion)}</text>
        </g>
      )
    })
  }
  const tokens = (total: number, each: number, count: number, side: -1 | 1) =>
    Array.from({ length: total }, (_, i) => {
      const from = place(Math.floor(i / each), count) + ((i % each) - (each - 1) / 2) * size * 2.2
      const left = i >= pairs
      const x = from + (place(i, most) - from) * move
      const y = MID + side * (82 - 34 - move * (48 - size - 1))
      return (
        <g key={i} transform={`translate(${x} ${y})`} opacity={left ? 1 : 1 - vanish}>
          <circle r={size} fill="var(--color-paper)" stroke={left && vanish > 0 ? RED : INK} strokeWidth={left && vanish > 0 ? 2.5 : 1.5} />
          <path d={`M${-size * 0.5} 0h${size}${side < 0 ? `M0 ${-size * 0.5}v${size}` : ''}`} stroke={left && vanish > 0 ? RED : INK} strokeWidth="2" />
        </g>
      )
    })

  if (!started)
    return (
      <>
        <text x={width / 2} y={MID - 30} fontSize="30" textAnchor="middle" fill={INK}>{ionLabel(run.cation)}</text>
        <text x={width / 2} y={MID + 12} fontSize="30" textAnchor="middle" fontFamily="var(--font-hand)" fill={INK}>?</text>
        <text x={width / 2} y={MID + 54} fontSize="30" textAnchor="middle" fill={INK}>{ionLabel(run.anion)}</text>
      </>
    )
  return (
    <>
      {tokens(plus, run.cation.charge, run.counts[0], -1)}
      {tokens(minus, -run.anion.charge, run.counts[1], 1)}
      {row(run.cation, run.counts[0], -1)}
      {row(run.anion, run.counts[1], 1)}
    </>
  )
}
