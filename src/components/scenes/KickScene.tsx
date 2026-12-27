import { formatNumber } from '../../lib/format'
import { cameraWindow, type KickRun } from '../../lib/simulate'
import { BallArt } from '../../library/parts'
import { City, Goal, Stadium } from '../../library/scenery'
import { INK, Note, type SceneProps } from './shared'

const GROUND = 206
const SKY = 170

export function KickScene({ run, progress, width, started, part }: SceneProps<KickRun>) {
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
      {stadium.x < width && stadium.w > 12 && <Stadium x={stadium.x} ground={GROUND} width={stadium.w} />}
      {city.x < width && city.w > 12 && <City x={city.x} ground={GROUND} width={city.w} />}
      <path d={`M0 ${GROUND}H${width}`} stroke={INK} strokeWidth="2.5" />
      <path d={`M${px(0)} ${GROUND}v12`} stroke={INK} strokeWidth="2.5" />
      <Goal x={goalX} ground={GROUND} height={goalHeight} label={run.goalLabel ?? `goal, ${run.goal} m`} />
      <polyline points={trail.map((p) => `${px(p.x)},${py(p.y) - 10}`).join(' ')} fill="none" stroke={INK} strokeWidth="2.5" strokeDasharray="6 5" opacity=".55" />
      <BallArt id={part} x={px(ball.x)} y={py(ball.y) - 10} />
      {started && progress === 1 && !run.quiet && <Note x={px(ball.x)} y={34} width={width}>{`lands at ${formatNumber(ball.x)} m`}</Note>}
    </>
  )
}
