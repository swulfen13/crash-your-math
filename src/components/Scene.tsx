import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { cameraWindow, playbackSeconds, type Run } from '../lib/simulate'
import type { Task } from '../lib/tasks'

const HEIGHT = 260
const ROAD = 196
const INK = 'var(--color-ink)'
const RED = 'var(--color-margin)'

interface Props {
  task: Task
  run: Run | null
  onEnd: () => void
}

/** Draws a run. All positions come from `run`; nothing is calculated here except pixels. */
export function Scene({ task, run, onEnd }: Props) {
  const box = useRef<HTMLDivElement>(null)
  const [width, setWidth] = useState(640)
  const [progress, setProgress] = useState(0)
  const finish = useRef(onEnd)
  finish.current = onEnd

  useLayoutEffect(() => {
    const el = box.current
    if (!el || typeof ResizeObserver === 'undefined') return
    const observer = new ResizeObserver(([entry]) => setWidth(Math.max(entry.contentRect.width, 240)))
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    setProgress(0)
    if (!run) return
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      setProgress(1)
      finish.current()
      return
    }
    const length = playbackSeconds(run) * 1000
    let begin: number | null = null
    let frame = requestAnimationFrame(function tick(now) {
      begin ??= now
      const p = Math.min((now - begin) / length, 1)
      setProgress(p)
      if (p < 1) frame = requestAnimationFrame(tick)
      else finish.current()
    })
    return () => cancelAnimationFrame(frame)
  }, [run])

  const t = run ? run.duration * progress : 0
  const x = run ? run.x(t) : 0
  const speed = run ? run.speed(t) : task.v0
  const [lo, hi] = cameraWindow(x, task.line)
  const scale = width / (hi - lo)
  const px = (metres: number) => (metres - lo) * scale
  const carLength = Math.min(Math.max(scale * 8, 34), 90)

  // Trees double their spacing as the camera zooms out, so the road never fills up.
  const gap = 13 * 2 ** Math.max(0, Math.ceil(Math.log2((hi - lo) / 13 / 9)))
  const trees: number[] = []
  for (let i = Math.floor(lo / gap); i * gap <= hi; i++) trees.push(i * gap + gap * 0.4)

  const done = run !== null && progress === 1
  const lineX = px(task.line)
  const startX = px(0)
  const flagsApart = lineX - startX > 90

  return (
    <div>
      <div ref={box} className="border-2 border-ink bg-paper">
        <svg width="100%" height={HEIGHT} viewBox={`0 0 ${width} ${HEIGHT}`} className="block" role="img" aria-label="Road with a car, a start mark and a stop line">
          {trees.map((m, i) => (
            <path key={i} d={`M${px(m)} 150v-20m-9 2q-6-20 9-28q15 8 9 28z`} fill="none" stroke={INK} strokeWidth="1.5" opacity=".3" />
          ))}
          <path d={`M0 150H${width}`} stroke={INK} strokeWidth="1.5" opacity=".3" />
          <path d={`M0 ${ROAD}H${width}`} stroke={INK} strokeWidth="2.5" />

          <g fontSize="14" fill={INK} textAnchor="middle">
            <path d={`M${startX} ${ROAD}v14`} stroke={INK} strokeWidth="2.5" />
            {flagsApart && <text x={startX} y={ROAD + 30}>start</text>}
            <path d={`M${lineX} ${ROAD + 14}V84`} stroke={RED} strokeWidth="4" />
            <text x={lineX} y={ROAD + 30} fill={RED} fontWeight="700">
              {task.showLine ? `stop line, ${task.line} m` : 'stop line'}
            </text>
          </g>

          {run && Math.abs(x) * scale > 1 && (
            <path d={`M${startX} ${ROAD + 7}H${px(x)}`} stroke={INK} strokeWidth="3" strokeDasharray="7 5" opacity=".55" />
          )}
          <Car nose={px(x)} length={carLength} />
          {done && (
            <text x={Math.min(Math.max(px(x), 60), width - 60)} y="70" textAnchor="middle" fontSize="20" fontFamily="var(--font-hand)" fill={INK}>
              {run.outcome === 'never_stops' ? 'and gone' : `${formatNumber(x)} m`}
            </text>
          )}
        </svg>
      </div>
      <p className="mt-2 flex flex-wrap justify-between gap-x-6 text-soft tabular-nums">
        <span>
          Speed: <b className="text-ink">{formatNumber(speed)} m/s</b> · Time: <b className="text-ink">{formatNumber(t)} s</b>
        </span>
        <span>Car not to scale</span>
      </p>
    </div>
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

export function formatNumber(n: number): string {
  const size = Math.abs(n)
  if (size !== 0 && (size >= 1e6 || size < 0.01)) return n.toExponential(1).replace('-', '−').replace('e+', 'e')
  return n.toLocaleString('en-US', { maximumFractionDigits: size < 1 ? 2 : 1 }).replace('-', '−')
}
