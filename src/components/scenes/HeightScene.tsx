import { formatNumber } from '../../lib/format'
import type { HeightRun } from '../../lib/simulate'
import { HEIGHT, INK, Note, RED, type SceneProps } from './shared'

export function HeightScene({ run, progress, width, started }: SceneProps<HeightRun>) {
  const t = run.duration * progress
  const y = run.y(t)
  const hi = Math.max(run.balcony * 1.6, y * 1.15)
  const lo = Math.min(-run.balcony * 0.25, y * 1.2)
  const scale = (HEIGHT - 16) / (hi - lo)
  const py = (m: number) => 8 + (hi - m) * scale
  const ground = py(0)
  const balcony = py(run.balcony)
  const ballX = width * 0.42
  const wall = width * 0.6
  const person = Math.min(scale * 1.7, 40)
  const caughtAt = run.y(run.catchTime)

  return (
    <>
      <rect x={wall} y={py(run.balcony * 1.5)} width={width * 0.28} height={ground - py(run.balcony * 1.5)} fill="var(--color-paper)" stroke={INK} strokeWidth="2" />
      <path d={`M${ballX + 16} ${balcony}H${wall}`} stroke={RED} strokeWidth="4" />
      <Person x={wall - 18} feet={balcony - 2} size={person} />
      <text x={wall + 10} y={balcony + 5} fontSize="14" fontWeight="700" fill={RED}>balcony</text>
      <path d={`M0 ${ground}H${width}`} stroke={INK} strokeWidth="2.5" />
      <Person x={ballX - 24} feet={ground} size={person} />

      <path d={`M${ballX} ${py(0)}V${py(y)}`} stroke={INK} strokeWidth="2.5" strokeDasharray="6 5" opacity=".5" />
      {started && t >= run.catchTime && (
        <>
          <circle cx={ballX} cy={py(caughtAt)} r="12" fill="none" stroke={INK} strokeWidth="1.5" strokeDasharray="3 3" />
          <Note x={ballX - 80} y={py(caughtAt) + 6} width={width}>{`${formatNumber(caughtAt)} m at ${run.catchTime} s`}</Note>
        </>
      )}
      <circle cx={ballX} cy={py(y)} r="7" fill="#f6c945" stroke={INK} strokeWidth="2.5" />
    </>
  )
}

function Person({ x, feet, size }: { x: number; feet: number; size: number }) {
  if (size < 6) return null
  const k = size / 40
  return (
    <g transform={`translate(${x} ${feet}) scale(${k})`} fill="none" stroke={INK} strokeWidth="2.5" strokeLinecap="round">
      <circle cy="-34" r="6" fill="var(--color-paper)" />
      <path d="M0-28v16M0-12l-6 12M0-12l6 12M0-23l13-6M0-23l-9 8" />
    </g>
  )
}
