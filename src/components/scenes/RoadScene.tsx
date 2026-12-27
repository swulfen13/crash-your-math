import { formatNumber } from '../../lib/format'
import { cameraWindow, type RoadRun } from '../../lib/simulate'
import { StopLine, Tree } from '../../library/scenery'
import { VehicleArt } from '../../library/parts'
import { clamp, INK, Note, type SceneProps } from './shared'

const ROAD = 196

export function RoadScene({ run, progress, width, started, part }: SceneProps<RoadRun>) {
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
      {trees.map((m, i) => <Tree key={i} x={px(m)} ground={150} />)}
      <path d={`M0 150H${width}`} stroke={INK} strokeWidth="1.5" opacity=".3" />
      <path d={`M0 ${ROAD}H${width}`} stroke={INK} strokeWidth="2.5" />
      <path d={`M${startX} ${ROAD}v14`} stroke={INK} strokeWidth="2.5" />
      {lineX - startX > 90 && <text x={startX} y={ROAD + 30} fontSize="14" textAnchor="middle" fill={INK}>start</text>}
      <StopLine x={lineX} ground={ROAD} label={run.lineLabel ?? (run.showLine ? `stop line, ${run.line} m` : 'stop line')} />
      {Math.abs(x) * scale > 1 && (
        <path d={`M${startX} ${ROAD + 7}H${px(x)}`} stroke={INK} strokeWidth="3" strokeDasharray="7 5" opacity=".55" />
      )}
      {run.ghost && <g opacity=".3"><VehicleArt id={part} nose={px(run.ghost(run.duration * progress))} ground={ROAD} length={carLength} /></g>}
      <VehicleArt id={part} nose={px(x)} ground={ROAD} length={carLength} />
      {started && progress === 1 && !run.quiet && (
        <Note x={px(x)} y={70} width={width}>{run.outcome === 'never_stops' ? 'and gone' : `${formatNumber(x)} m`}</Note>
      )}
    </>
  )
}
