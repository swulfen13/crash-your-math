import type { ChargeRun } from './charges'
import { near } from './check'
import type { FallRun, GaugeRun } from './problemRun'
import type { ReactionRun } from './reaction'
import { truthOf, type NumericTask } from './tasks'

export interface RoadRun {
  kind: 'road'
  outcome: 'stops_at_line' | 'stops_short' | 'stops_past' | 'runs_backwards' | 'never_stops' | 'never_moves'
  /** Seconds in the world of the task. */
  duration: number
  line: number
  lineLabel?: string
  /** The situation as given, shown faintly for comparison. */
  ghost?: (t: number) => number
  quiet?: boolean
  /** Only when the distance is given in the task. */
  showLine: boolean
  /** Position of the car's nose in metres; the start is 0. */
  x: (t: number) => number
  /** Speed in m/s, always positive. */
  speed: (t: number) => number
}
export interface KickRun {
  kind: 'kick'
  outcome: 'lands_at_goal' | 'lands_short' | 'lands_far' | 'wrong_way' | 'never_flies'
  duration: number
  goal: number
  goalLabel?: string
  quiet?: boolean
  range: number
  speed: number
  at: (t: number) => { x: number; y: number }
}
export interface HeightRun {
  kind: 'height'
  outcome: 'caught' | 'too_low' | 'too_high' | 'flies_to_space' | 'underground'
  duration: number
  balcony: number
  catchTime: number
  y: (t: number) => number
}
export interface VolumeRun {
  kind: 'volume'
  outcome: 'fits' | 'too_little' | 'too_much' | 'overflows' | 'less_than_nothing'
  duration: number
  volume: number
  needed: number
  capacity: number
  markLabel?: string
  quiet?: boolean
  /** Dissolved particles to draw. */
  dots?: number
}
export type Run = RoadRun | KickRun | HeightRun | VolumeRun | FallRun | GaugeRun | ReactionRun | ChargeRun
export type Outcome = Run['outcome']

/** Follows the student's number literally, even when the result looks impossible. */
export function simulate(task: NumericTask, value: number): Exclude<Run, ReactionRun | FallRun | GaugeRun | ChargeRun> {
  if (!Number.isFinite(value)) throw new RangeError('value must be finite')
  switch (task.scene) {
    case 'road':
      return drive(task, value)
    case 'kick':
      return kick(task, value)
    case 'height':
      return throwUp(task, value)
    case 'volume':
      return pour(task, value)
    default:
      throw new Error(`${task.scene} is only used by free notes`)
  }
}

function drive(task: NumericTask, value: number): RoadRun {
  const { v0, s: line } = task.known
  const base = { kind: 'road', line, showLine: task.target !== 's' } as const
  if (task.target === 'a' && value >= 0) {
    const end = line * 3
    return {
      ...base,
      outcome: 'never_stops',
      duration: (2 * end) / (v0 + Math.sqrt(v0 ** 2 + 2 * value * end)),
      x: (t) => v0 * t + (value * t ** 2) / 2,
      speed: (t) => v0 + value * t,
    }
  }
  const stop = task.target === 's' ? value : -(v0 ** 2) / (2 * value)
  if (stop === 0) return { ...base, outcome: 'never_moves', duration: 1, x: () => 0, speed: () => 0 }

  const duration = (2 * Math.abs(stop)) / v0
  const left = (t: number) => 1 - Math.min(Math.max(t / duration, 0), 1)
  return {
    ...base,
    outcome: stop < 0 ? 'runs_backwards' : near(stop, line) ? 'stops_at_line' : stop < line ? 'stops_short' : 'stops_past',
    duration,
    x: (t) => stop * (1 - left(t) ** 2),
    speed: (t) => v0 * left(t),
  }
}

/** Kick at 45° without air resistance. */
function kick(task: NumericTask, v: number): KickRun {
  const { g, d: goal } = task.known
  const range = (v * Math.abs(v)) / g
  const duration = v === 0 ? 1 : (Math.SQRT2 * Math.abs(v)) / g
  return {
    kind: 'kick',
    outcome: v === 0 ? 'never_flies' : v < 0 ? 'wrong_way' : near(v, truthOf(task)) ? 'lands_at_goal' : range < goal ? 'lands_short' : 'lands_far',
    duration,
    goal,
    range,
    speed: v,
    at: (t) => {
      const p = Math.min(Math.max(t / duration, 0), 1)
      return { x: range * p, y: Math.abs(range) * p * (1 - p) }
    },
  }
}

/** Finds the gravity that would bring the ball to the student's height in time, then uses it. */
function throwUp(task: NumericTask, height: number): HeightRun {
  const { v0, t: catchTime } = task.known
  const balcony = truthOf(task)
  const g = (2 * (height - v0 * catchTime)) / catchTime ** 2
  const space = g >= 0
  return {
    kind: 'height',
    outcome: near(height, balcony) ? 'caught' : space ? 'flies_to_space' : height < 0 ? 'underground' : height < balcony ? 'too_low' : 'too_high',
    duration: space ? catchTime * 2.5 : catchTime,
    balcony,
    catchTime,
    y: (t) => v0 * t + (g * t ** 2) / 2,
  }
}

function pour(task: NumericTask, volume: number): VolumeRun {
  const needed = truthOf(task)
  const capacity = needed * 1.6
  return {
    kind: 'volume',
    outcome: volume <= 0 ? 'less_than_nothing' : near(volume, needed) ? 'fits' : volume < needed ? 'too_little' : volume <= capacity ? 'too_much' : 'overflows',
    duration: 4,
    volume,
    needed,
    capacity,
  }
}

/** How long the scene plays on screen. Normal cases run in real time. */
export function playbackSeconds(run: Run): number {
  return Math.min(Math.max(run.duration, 1), 7)
}

/** Visible stretch [from, to] in metres. Zooms out only when x leaves 0…mark. */
export function cameraWindow(x: number, mark: number): [number, number] {
  const lo = Math.min(0, x)
  const hi = Math.max(mark, x)
  const pad = (hi - lo) * 0.25
  return [lo - pad, hi + pad]
}
