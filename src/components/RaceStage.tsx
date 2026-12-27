import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { formatNumber } from '../lib/format'
import { raceClock } from '../lib/race'
import { cameraWindow, type RoadRun } from '../lib/simulate'
import { VehicleArt } from '../library/parts'
import { clamp, INK, RED } from './scenes/shared'

const LANE = 58
const TOP = 34
/** Room for the lane numbers. */
const GUTTER = 34

interface Props {
  lanes: { run: RoadRun; result: string }[]
  /** Seconds the right answer takes. */
  right: number
  part: string
  play: number | null
  onEnd: () => void
}

/** All answers on one road with one clock and one camera. */
export function RaceStage({ lanes, right, part, play, onEnd }: Props) {
  const box = useRef<HTMLDivElement>(null)
  const [width, setWidth] = useState(600)
  const [progress, setProgress] = useState(0)
  const end = useRef(onEnd)
  end.current = onEnd
  const clock = useMemo(() => raceClock(lanes.map((l) => l.run.duration), right), [lanes, right])

  useLayoutEffect(() => {
    const el = box.current
    if (!el || typeof ResizeObserver === 'undefined') return
    const observer = new ResizeObserver(([entry]) => setWidth(Math.max(entry.contentRect.width, 240)))
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    setProgress(0)
    if (play === null) return
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      setProgress(1)
      end.current()
      return
    }
    let begin: number | null = null
    let frame = requestAnimationFrame(function tick(now) {
      begin ??= now
      const p = Math.min((now - begin) / (clock.seconds * 1000), 1)
      setProgress(p)
      if (p < 1) frame = requestAnimationFrame(tick)
      else end.current()
    })
    return () => cancelAnimationFrame(frame)
  }, [play, clock])

  const time = clock.at(progress)
  const fast = progress > 0 && progress < 1 && (time - clock.at(progress - 0.01)) / (clock.seconds * 0.01) > 1.6
  const xs = lanes.map((l) => l.run.x(Math.min(time, l.run.duration)))
  const line = lanes[0].run.line
  const [lo] = cameraWindow(Math.min(...xs), line)
  const [, hi] = cameraWindow(Math.max(...xs), line)
  const car = clamp(((width - GUTTER) / (hi - lo)) * 8, 30, 72)
  // A whole car fits in front of the farthest one on the left.
  const left = GUTTER + car
  const scale = (width - left) / (hi - lo)
  const px = (metres: number) => left + (metres - lo) * scale
  const height = TOP + LANE * lanes.length + 10
  return (
    <div>
      <div ref={box} className="overflow-hidden border-2 border-ink bg-paper">
        <svg width="100%" height={height} viewBox={`0 0 ${width} ${height}`} className="block" role="img" aria-label={`Road with ${lanes.length} lanes and a line`}>
          <text x={clamp(px(0), GUTTER + 18, width)} y="20" fontSize="14" textAnchor="middle" fill={INK} opacity={px(line) - px(0) > 70 ? 1 : 0}>start</text>
          <path d={`M${px(0)} ${TOP - 6}V${height - 10}`} stroke={INK} strokeWidth="2" opacity=".4" />
          <text x={px(line)} y="20" fontSize="14" fontWeight="700" textAnchor="middle" fill={RED}>line</text>
          <path d={`M${px(line)} ${TOP - 6}V${height - 10}`} stroke={RED} strokeWidth="4" />
          {lanes.map((l, i) => {
            const ground = TOP + LANE * (i + 1) - 6
            const x = px(xs[i])
            // The result stands in front of the car, or behind it where there is no room.
            const ahead = x + 12 + l.result.length * 10 < width
            const arrived = play !== null && time >= l.run.duration * 0.999
            return (
              <g key={i}>
                <path d={`M${GUTTER} ${ground}H${width}`} stroke={INK} strokeWidth="2" />
                <path d={`M${px(0)} ${ground - 3}H${x}`} stroke={INK} strokeWidth="3" strokeDasharray="7 5" opacity=".45" />
                <VehicleArt id={part} nose={x} ground={ground} length={car} />
                <rect x="0" y={ground - LANE + 2} width={GUTTER} height={LANE} fill="var(--color-paper)" />
                <text x={GUTTER / 2} y={ground - 12} fontSize="20" fontWeight="700" textAnchor="middle" fill={INK}>{i + 1}</text>
                {arrived && (
                  <text x={ahead ? x + 10 : x - car - 10} y={ground - 14} textAnchor={ahead ? 'start' : 'end'} fontSize="20" fontFamily="var(--font-hand)" fill={INK} stroke="var(--color-paper)" strokeWidth="5" paintOrder="stroke">{l.run.outcome === 'never_stops' ? 'and gone' : l.result}</text>
                )}
              </g>
            )
          })}
        </svg>
      </div>
      <p className="mt-2 min-h-6 text-soft tabular-nums">{play === null ? '' : `Time: ${formatNumber(time)} s${fast ? ' · fast forward' : ''}`}</p>
    </div>
  )
}
