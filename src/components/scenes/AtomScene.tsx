import type { AtomRun } from '../../lib/charges'
import { atomKind, shells } from '../../library/atoms'
import { chargeMark } from '../../library/ions'
import { clamp, ease, HEIGHT, INK, type SceneProps } from './shared'

const RADII = [54, 80, 102, 120]
const GOLDEN = Math.PI * (3 - Math.sqrt(5))

/** Simple shell model. The nucleus is drawn far too big, otherwise nobody would see it. */
export function AtomScene({ run, progress, width, started }: SceneProps<AtomRun>) {
  const cx = width / 2
  const cy = HEIGHT / 2
  const count = run.protons + run.neutrons
  // Protons and neutrons mixed evenly.
  const isProton = (i: number) => Math.floor(((i + 1) * run.protons) / count) > Math.floor((i * run.protons) / count)
  const arrive = (i: number, total: number, from: number, to: number) => ease(clamp((progress - from - ((to - from) * 0.6 * i) / total) / ((to - from) * 0.4), 0, 1))
  const electrons = shells(run.electrons).flatMap((n, shell) => Array.from({ length: n }, (_, i) => ({ shell, angle: (2 * Math.PI * i) / n - Math.PI / 2 + shell * 0.4 })))
  const built = atomKind(run.protons)
  if (!started)
    return (
      <>
        {RADII.slice(0, 3).map((r) => <circle key={r} cx={cx} cy={cy} r={r} fill="none" stroke={INK} strokeDasharray="4 5" opacity=".35" />)}
        <text x={cx} y={cy + 14} fontSize="42" textAnchor="middle" fontFamily="var(--font-hand)" fill={INK}>?</text>
      </>
    )
  return (
    <>
      {shells(run.electrons).map((_, i) => <circle key={i} cx={cx} cy={cy} r={RADII[i]} fill="none" stroke={INK} opacity=".35" />)}
      {Array.from({ length: count }, (_, i) => {
        const p = arrive(i, count, 0, 0.45)
        const r = 5.4 * Math.sqrt(i)
        const x = cx + r * Math.cos(i * GOLDEN)
        const y = cy + r * Math.sin(i * GOLDEN)
        const proton = isProton(i)
        return (
          <g key={i} opacity={p === 0 ? 0 : 1} transform={`translate(${-20 + (x + 20) * p} ${cy + (y - cy) * p})`}>
            <circle r="6.5" fill={proton ? '#ef8f86' : '#cfd8e6'} stroke={INK} strokeWidth="1.3" />
            {proton && <path d="M-3 0h6M0-3v6" stroke={INK} strokeWidth="1.6" />}
          </g>
        )
      })}
      {electrons.map(({ shell, angle }, i) => {
        const p = arrive(i, electrons.length, 0.4, 0.85)
        const turn = angle + (1 - progress) * 3
        const x = cx + RADII[shell] * Math.cos(turn)
        const y = cy + RADII[shell] * Math.sin(turn)
        return (
          <g key={i} opacity={p === 0 ? 0 : 1} transform={`translate(${width + 20 + (x - width - 20) * p} ${cy + (y - cy) * p})`}>
            <circle r="6" fill="#8fb4f0" stroke={INK} strokeWidth="1.3" />
            <path d="M-3 0h6" stroke={INK} strokeWidth="1.6" />
          </g>
        )
      })}
      {progress === 1 && <text x="14" y="40" fontSize="34" fontFamily="var(--font-hand)" fill={INK}>{built.symbol + chargeMark(run.protons - run.electrons)}</text>}
    </>
  )
}
