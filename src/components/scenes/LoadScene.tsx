import type { GaugeRun } from '../../lib/problemRun'
import { LoadArt } from '../../library/parts'
import { clamp, ease, HEIGHT, INK, RED, type SceneProps } from './shared'

const FLOOR = 224

/** Three ways to show one amount against the right one: a scale, a spring and a shelf. */
export function LoadScene({ run, progress, width, started, part }: SceneProps<GaugeRun>) {
  const now = started ? run.ratio * ease(progress) : 0
  const label = run.markLabel ?? (run.art === 'balance' ? 'right amount' : 'here')
  if (run.art === 'balance') return <Balance now={now} width={width} part={part} label={label} who={run.quiet ? 'now' : (run.who ?? 'yours')} />
  if (run.art === 'spring') return <Spring now={now} width={width} part={part} label={label} />
  return <Lift now={now} width={width} part={part} label={label} />
}

interface View {
  now: number
  width: number
  part: string
  label: string
  who?: string
}

function Balance({ now, width, part, label, who }: View) {
  const cx = width / 2
  const arm = Math.min(width * 0.3, 170)
  // Level at 1. The tilt grows with the difference and ends at the stop.
  const tilt = clamp((now - 1) / (Math.abs(now) + 1), -1, 1) * 0.42
  const pan = (side: -1 | 1) => ({ x: cx + side * arm * Math.cos(tilt), y: 78 + side * arm * Math.sin(tilt) })
  const [left, right] = [pan(-1), pan(1)]
  const size = clamp(Math.cbrt(Math.abs(now)), 0, 1.9)
  const hang = (p: { x: number; y: number }) => <path d={`M${p.x} ${p.y}L${p.x - 42} ${p.y + 78}H${p.x + 42}z`} fill="none" stroke={INK} strokeWidth="2" />
  return (
    <>
      <path d={`M${cx - 46} ${FLOOR}H${cx + 46}M${cx} ${FLOOR}V78`} stroke={INK} strokeWidth="5" strokeLinecap="round" />
      <path d={`M${left.x} ${left.y}L${right.x} ${right.y}`} stroke={INK} strokeWidth="5" strokeLinecap="round" />
      <circle cx={cx} cy="78" r="7" fill="var(--color-paper)" stroke={INK} strokeWidth="3" />
      {hang(left)}
      {hang(right)}
      <LoadArt id={part} x={left.x} y={left.y + 77} scale={0.8} />
      {size > 0.05 && <LoadArt id={part} x={right.x} y={right.y + 77} scale={0.8 * size} />}
      <text x={left.x} y={left.y + 98} fontSize="14" fontWeight="700" textAnchor="middle" fill={RED}>{label}</text>
      <text x={right.x} y={right.y + 98} fontSize="14" fontWeight="700" textAnchor="middle" fill={INK}>{who}</text>
    </>
  )
}

function Spring({ now, width, part, label }: View) {
  const cx = width / 2
  const rest = 46
  // The mark sits at 60 px of stretch. Long springs shrink the picture instead of leaving it.
  const scale = Math.min(60, 124 / Math.max(now, 1))
  const end = 12 + rest + Math.max(now * scale, -26)
  const mark = 12 + rest + scale
  const coils = 9
  const path = Array.from({ length: coils * 2 }, (_, i) => `L${cx + (i % 2 ? 14 : -14)} ${16 + ((end - 20) * (i + 0.5)) / (coils * 2)}`).join('')
  return (
    <>
      <path d={`M${cx - 80} 10H${cx + 80}`} stroke={INK} strokeWidth="6" />
      <path d={`M${cx} 10V16${path}L${cx} ${end}`} fill="none" stroke={INK} strokeWidth="2.5" strokeLinejoin="round" />
      <g transform={`translate(0 ${end})`}><LoadArt id={part} x={cx} y={48} scale={1} /></g>
      <path d={`M${cx + 40} ${mark}h54`} stroke={RED} strokeWidth="3.5" />
      <path d={`M${cx} ${end}h36`} stroke={INK} strokeWidth="1.5" strokeDasharray="4 4" />
      <text x={cx + 100} y={mark + 5} fontSize="14" fontWeight="700" fill={RED}>{label}</text>
    </>
  )
}

function Lift({ now, width, part, label }: View) {
  const cx = width * 0.42
  const scale = Math.min(110, 165 / Math.max(now, 1))
  const y = FLOOR - Math.max(now, -0.12) * scale
  const shelf = FLOOR - scale
  return (
    <>
      <path d={`M0 ${FLOOR}H${width}`} stroke={INK} strokeWidth="2.5" />
      <path d={`M${cx + 44} ${shelf}H${width - 20}M${width - 34} ${shelf}V${FLOOR}`} stroke={RED} strokeWidth="4" />
      <text x={(cx + 44 + width - 20) / 2} y={shelf - 8} fontSize="14" fontWeight="700" textAnchor="middle" fill={RED}>{label}</text>
      <path d={`M${cx} 0V${y - 40}`} stroke={INK} strokeWidth="2.5" />
      <LoadArt id={part} x={cx} y={y} scale={0.85} />
    </>
  )
}
