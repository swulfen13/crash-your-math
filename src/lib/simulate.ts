import { near } from './check'
import type { Task } from './tasks'

export type Outcome = 'stops_at_line' | 'stops_short' | 'stops_past' | 'runs_backwards' | 'never_stops' | 'never_moves'

export interface Run {
  outcome: Outcome
  /** Seconds in the world of the task. */
  duration: number
  /** Position of the car's nose in metres; the start is 0. */
  x: (t: number) => number
  /** Speed in m/s, always positive. */
  speed: (t: number) => number
}

/** Follows the student's number literally, even when the result looks impossible. */
export function simulate(task: Task, value: number): Run {
  if (!Number.isFinite(value)) throw new RangeError('value must be finite')
  const { v0, line } = task
  if (task.target === 'a' && value >= 0) return neverStops(v0, value, line * 3)

  const stop = task.target === 's' ? value : -(v0 ** 2) / (2 * value)
  if (stop === 0) return { outcome: 'never_moves', duration: 1, x: () => 0, speed: () => 0 }

  const duration = (2 * Math.abs(stop)) / v0
  const left = (t: number) => 1 - Math.min(Math.max(t / duration, 0), 1)
  return {
    outcome: stop < 0 ? 'runs_backwards' : near(stop, line) ? 'stops_at_line' : stop < line ? 'stops_short' : 'stops_past',
    duration,
    x: (t) => stop * (1 - left(t) ** 2),
    speed: (t) => v0 * left(t),
  }
}

function neverStops(v0: number, a: number, end: number): Run {
  return {
    outcome: 'never_stops',
    duration: (2 * end) / (v0 + Math.sqrt(v0 ** 2 + 2 * a * end)),
    x: (t) => v0 * t + (a * t ** 2) / 2,
    speed: (t) => v0 + a * t,
  }
}

/** How long the scene plays on screen. Normal cases run in real time. */
export function playbackSeconds(run: Run): number {
  return Math.min(Math.max(run.duration, 1), 7)
}

/** Visible stretch of road [from, to] in metres. Zooms out only when the car leaves start…line. */
export function cameraWindow(x: number, line: number): [number, number] {
  const lo = Math.min(0, x)
  const hi = Math.max(line, x)
  const pad = (hi - lo) * 0.25
  return [lo - pad, hi + pad]
}
