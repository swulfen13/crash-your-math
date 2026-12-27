import { formatNumber } from '../../lib/format'
import type { FallRun } from '../../lib/problemRun'
import { BallArt } from '../../library/parts'
import { HEIGHT, INK, Note, RED, type SceneProps } from './shared'

export function FallScene({ run, progress, width, started, part }: SceneProps<FallRun>) {
  const t = run.duration * progress
  const y = run.y(t)
  const top = Math.max(run.from, run.ghost?.(0) ?? 0)
  const hi = Math.max(top * 1.15, y * 1.1)
  const lo = Math.min(-top * 0.2, y * 1.15)
  const scale = (HEIGHT - 24) / (hi - lo)
  const py = (m: number) => 16 + (hi - m) * scale
  const ground = py(0)
  const roof = py(run.from)
  const wall = width * 0.3
  const x = wall + 44

  return (
    <>
      <rect x={wall - width * 0.18} y={roof} width={width * 0.18} height={ground - roof} fill="var(--color-paper)" stroke={INK} strokeWidth="2.5" />
      <path d={`M0 ${ground}H${width}`} stroke={RED} strokeWidth="4" />
      <text x={width - 10} y={ground - 8} textAnchor="end" fontSize="14" fontWeight="700" fill={RED}>ground</text>
      <path d={`M${x} ${roof - 9}V${py(y) - 9}`} stroke={INK} strokeWidth="2.5" strokeDasharray="6 5" opacity=".5" />
      {run.ghost && (
        <>
          <g opacity=".35"><BallArt id={part} x={x + 90} y={py(run.ghost(t)) - 9} /></g>
          <text x={x + 90} y={Math.max(py(run.ghost(0)) - 26, 14)} textAnchor="middle" fontSize="14" fill={INK}>as given</text>
        </>
      )}
      <BallArt id={part} x={x} y={py(y) - 9} />
      {started && progress === 1 && !run.quiet && run.outcome !== 'lands' && (
        <Note x={x + 130} y={py(y)} width={width}>{y < 0 ? `${formatNumber(-y)} m too deep` : `still ${formatNumber(y)} m up`}</Note>
      )}
    </>
  )
}
