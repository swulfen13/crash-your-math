import type { GaugeRun } from '../../lib/problemRun'
import { clamp, ease, HEIGHT, INK, RED, type SceneProps } from './shared'

/** A battery and a lamp. Brightness and the moving charges follow the current. */
export function LampScene({ run, progress, width, started }: SceneProps<GaugeRun>) {
  const now = started ? run.ratio * ease(clamp(progress / 0.55, 0, 1)) : 0
  const broken = !run.quiet && run.ratio > 1.5 && progress > 0.6
  const [x0, x1, y0, y1] = [Math.max(width * 0.16, 44), width - Math.max(width * 0.16, 44), 78, 214]
  const cx = width / 2
  const glow = broken ? 0 : clamp(Math.sqrt(Math.abs(now)), 0, 2)
  const length = 2 * (x1 - x0 + y1 - y0)
  // Charges walk around the loop. More current means they walk faster.
  const walked = broken || !started ? 0 : clamp(run.ratio, -4, 4) * progress * 260
  const spot = (d: number): [number, number] => {
    const s = ((d % length) + length) % length
    const [w, h] = [x1 - x0, y1 - y0]
    if (s < w) return [x0 + s, y0]
    if (s < w + h) return [x1, y0 + s - w]
    if (s < 2 * w + h) return [x1 - (s - w - h), y1]
    return [x0, y1 - (s - 2 * w - h)]
  }
  return (
    <>
      {glow > 0.03 && <circle cx={cx} cy={y0 - 18} r={16 + glow * 32} fill="#ffd95e" opacity={clamp(0.16 + glow * 0.32, 0, 0.8)} />}
      <path d={`M${x0} ${y0}H${x1}V${y1}H${x0}z`} fill="none" stroke={INK} strokeWidth="2.5" />
      {Array.from({ length: 16 }, (_, i) => {
        const [x, y] = spot((i * length) / 16 + walked)
        return <circle key={i} cx={x} cy={y} r="5" fill="#8fb4f0" stroke={INK} strokeWidth="1.3" />
      })}
      <circle cx={cx} cy={y0 - 18} r="23" fill={broken ? '#c3c9d6' : `rgba(255, 217, 94, ${clamp(glow, 0, 1)})`} stroke={INK} strokeWidth="2.5" />
      <path d={broken ? `M${cx - 8} ${y0 + 3}L${cx - 9} ${y0 - 18}l5-7M${cx + 8} ${y0 + 3}L${cx + 9} ${y0 - 18}l-4 6` : `M${cx - 8} ${y0 + 3}L${cx - 9} ${y0 - 18}l5-7 4 8 4-8 5 7L${cx + 8} ${y0 + 3}`} fill="none" stroke={INK} strokeWidth="2" />
      {broken && <path d={`M${cx - 34} ${y0 - 44}l-9-9M${cx + 34} ${y0 - 44}l9-9M${cx} ${y0 - 52}v-12`} stroke={RED} strokeWidth="3" />}
      <rect x={cx - 14} y={y0 + 1} width="28" height="12" fill="#c3c9d6" stroke={INK} strokeWidth="2" />
      <rect x={cx - 44} y={y1 - 17} width="88" height="34" fill="var(--color-paper)" stroke={INK} strokeWidth="2.5" />
      <rect x={cx + 14} y={y1 - 17} width="30" height="34" fill="#e8a27c" stroke={INK} strokeWidth="2.5" />
      <text x={cx - 28} y={y1 + 7} fontSize="20" textAnchor="middle" fill={INK}>−</text>
      <text x={cx + 29} y={y1 + 7} fontSize="20" textAnchor="middle" fill={INK}>+</text>
      <Meter x={x0 + 4} now={now} label={run.markLabel ?? 'right'} />
    </>
  )
}

/** Small gauge in the corner, because brightness alone is hard to compare. */
function Meter({ x, now, label }: { x: number; now: number; label: string }) {
  const full = Math.max(2.2, now * 1.15)
  const tall = 88
  const base = 192
  return (
    <g>
      <rect x={x + 12} y={base - tall} width="14" height={tall} fill="var(--color-paper)" stroke={INK} strokeWidth="1.8" />
      <rect x={x + 12} y={base - (tall * clamp(now, 0, full)) / full} width="14" height={(tall * clamp(now, 0, full)) / full} fill="#ffd95e" stroke={INK} strokeWidth="1.8" />
      <path d={`M${x + 7} ${base - tall / full}h24`} stroke={RED} strokeWidth="3" />
      <text x={x + 36} y={Math.min(base - tall / full + 5, HEIGHT - 10)} fontSize="13" fontWeight="700" fill={RED}>{label}</text>
    </g>
  )
}
