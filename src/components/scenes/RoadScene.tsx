import { formatNumber } from '../../lib/format'
import { cameraWindow, type RoadRun } from '../../lib/simulate'
import { clamp, HEIGHT, INK, Note, RED, type SceneProps } from './shared'

const ROAD = 196

export function RoadScene({ run, progress, width, started }: SceneProps<RoadRun>) {
  const x = run.x(run.duration * progress)
  const [lo, hi] = cameraWindow(x, run.line)
  const scale = width / (hi - lo)
  const px = (metres: number) => (metres - lo) * scale
  const carLength = clamp(scale * 8, 34, 90)

  // Trees double their spacing as the camera zooms out, so the road never fills up.
  const gap = 13 * 2 ** Math.max(0, Math.ceil(Math.log2((hi - lo) / 13 / 9)))
  const trees: number[] = []
  for (let i = Math.floor(lo / gap); i * gap <= hi; i++) trees.push(i * gap + gap * 0.4)

  const lineX = px(run.line)
  const startX = px(0)
  return (
    <>
      {trees.map((m, i) => (
        <path key={i} d={`M${px(m)} 150v-20m-9 2q-6-20 9-28q15 8 9 28z`} fill="none" stroke={INK} strokeWidth="1.5" opacity=".3" />
      ))}
      <path d={`M0 150H${width}`} stroke={INK} strokeWidth="1.5" opacity=".3" />
      <path d={`M0 ${ROAD}H${width}`} stroke={INK} strokeWidth="2.5" />
      <g fontSize="14" fill={INK} textAnchor="middle">
        <path d={`M${startX} ${ROAD}v14`} stroke={INK} strokeWidth="2.5" />
        {lineX - startX > 90 && <text x={startX} y={ROAD + 30}>start</text>}
        <path d={`M${lineX} ${ROAD + 14}V84`} stroke={RED} strokeWidth="4" />
        <text x={lineX} y={ROAD + 30} fill={RED} fontWeight="700">
          {run.showLine ? `stop line, ${run.line} m` : 'stop line'}
        </text>
      </g>
      {Math.abs(x) * scale > 1 && (
        <path d={`M${startX} ${ROAD + 7}H${px(x)}`} stroke={INK} strokeWidth="3" strokeDasharray="7 5" opacity=".55" />
      )}
      <Car nose={px(x)} length={carLength} />
      {started && progress === 1 && (
        <Note x={px(x)} y={70} width={width}>{run.outcome === 'never_stops' ? 'and gone' : `${formatNumber(x)} m`}</Note>
      )}
    </>
  )
}

/** Drawn in a 90 × 40 box; the nose sits at the right edge. */
function Car({ nose, length }: { nose: number; length: number }) {
  const k = length / 90
  return (
    <g transform={`translate(${nose - length} ${ROAD - 40 * k}) scale(${k})`} stroke={INK} strokeWidth="2.5" strokeLinejoin="round">
      <path d="M2 31V18q0-4 5-5l12-2L31 1h27l13 11 14 3q4 1 4 6v10z" fill="#f6c945" />
      <path d="M25 11l8-7h9v8zM47 4h10l9 8H47z" fill="var(--color-paper)" />
      <circle cx="21" cy="32" r="7.5" fill={INK} />
      <circle cx="70" cy="32" r="7.5" fill={INK} />
    </g>
  )
}
