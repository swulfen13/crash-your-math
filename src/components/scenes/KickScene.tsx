import { formatNumber } from '../../lib/format'
import { cameraWindow, type KickRun } from '../../lib/simulate'
import { INK, Note, RED, type SceneProps } from './shared'

const GROUND = 206
const SKY = 170

export function KickScene({ run, progress, width, started }: SceneProps<KickRun>) {
  const ball = run.at(run.duration * progress)
  const [lo, hi] = cameraWindow(ball.x, run.goal)
  const scale = Math.min(width / (hi - lo), SKY / Math.max(ball.y, 1))
  const left = (width - (hi - lo) * scale) / 2
  const px = (m: number) => left + (m - lo) * scale
  const py = (m: number) => GROUND - m * scale

  const trail = Array.from({ length: 41 }, (_, i) => run.at((run.duration * progress * i) / 40))
  const goalHeight = Math.max(4 * scale, 14)
  const goalX = px(run.goal)
  const place = (from: number, to: number) => ({ x: px(from), w: (to - from) * scale })
  const stadium = place(75, 230)
  const city = place(420, 1500)

  return (
    <>
      {/* Only comes into view when a ball flies much too far. */}
      {stadium.x < width && stadium.w > 12 && (
        <g stroke={INK} strokeWidth="1.5" fill="var(--color-paper)">
          <path opacity=".45" d={`M${stadium.x} ${GROUND}l${stadium.w * 0.08} ${-stadium.w * 0.24}q${stadium.w * 0.42} ${stadium.w * 0.1} ${stadium.w * 0.84} 0l${stadium.w * 0.08} ${stadium.w * 0.24}z`} />
          {stadium.w > 90 && <text x={stadium.x + stadium.w / 2} y={GROUND - 8} textAnchor="middle" fontSize="13" fill={INK} stroke="none">stadium</text>}
        </g>
      )}
      {city.x < width && city.w > 12 && (
        <g opacity=".45" stroke={INK} strokeWidth="1.5" fill="var(--color-paper)">
          {[0.5, 0.9, 0.6, 1, 0.7, 0.4].map((h, i) => (
            <rect key={i} x={city.x + (city.w * i) / 6} y={GROUND - city.w * 0.12 * h} width={city.w / 7} height={city.w * 0.12 * h} />
          ))}
        </g>
      )}
      <path d={`M0 ${GROUND}H${width}`} stroke={INK} strokeWidth="2.5" />
      <path d={`M${px(0)} ${GROUND}v12`} stroke={INK} strokeWidth="2.5" />
      <g stroke={RED} strokeWidth="3" fill="none">
        <path d={`M${goalX} ${GROUND}v${-goalHeight}h${goalHeight * 0.45}l${goalHeight * 0.35} ${goalHeight}`} />
      </g>
      <text x={goalX} y={GROUND + 28} fontSize="14" fontWeight="700" textAnchor="middle" fill={RED}>goal, {run.goal} m</text>
      <polyline points={trail.map((p) => `${px(p.x)},${py(p.y) - 6}`).join(' ')} fill="none" stroke={INK} strokeWidth="2.5" strokeDasharray="6 5" opacity=".55" />
      <circle cx={px(ball.x)} cy={py(ball.y) - 7} r="7" fill="#f6c945" stroke={INK} strokeWidth="2.5" />
      {started && progress === 1 && <Note x={px(ball.x)} y={34} width={width}>{`lands at ${formatNumber(ball.x)} m`}</Note>}
    </>
  )
}
