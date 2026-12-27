import { near } from './check'
import type { Setup, Values } from './problems'
import type { KickRun, RoadRun, VolumeRun } from './simulate'

export interface FallRun {
  kind: 'fall'
  outcome: 'lands' | 'stops_in_air' | 'into_ground' | 'falls_up'
  duration: number
  /** Height of the roof in metres. */
  from: number
  y: (t: number) => number
  ghost?: (t: number) => number
  quiet?: boolean
}
export type ProblemRun = RoadRun | KickRun | VolumeRun | FallRun

/** One size per kind of problem that shows on screen: road, height of fall, width of throw or volume. */
export function reach(setup: Setup, x: number): number {
  const k = setup.all
  const square = x * Math.abs(x)
  switch (`${setup.template.id}.${setup.asked.symbol}`) {
    case 'steady.v':
      return x * k.t
    case 'steady.t':
      return k.v * x
    case 'braking.a':
      return k.v0 ** 2 / (2 * Math.abs(x))
    case 'braking.v0':
      return square / (2 * k.a)
    case 'braking.t':
      return (k.v0 * x) / 2
    case 'fall.t':
      return (k.g * square) / 2
    case 'fall.v':
      return square / (2 * k.g)
    case 'fall.g':
      return (x * k.t ** 2) / 2
    case 'throw.v':
      return (square * Math.sin((2 * k.w * Math.PI) / 180)) / k.g
    case 'solution.n':
      return x / k.c
    case 'solution.c':
      return k.n / x
    default:
      return x
  }
}

const part = (t: number, duration: number) => Math.min(Math.max(t / duration, 0), 1)
const target = { steady: 's', braking: 's', fall: 'h', throw: 'd', solution: 'V' } as const
const sizeOf = (setup: Setup, k: Values) => k[target[setup.template.id]]

/** Acts out the student's number together with the given values, however strange the result looks. */
export function playAnswer(setup: Setup, x: number): ProblemRun {
  const k = setup.all
  const goal = sizeOf(setup, k)
  const size = reach(setup, x)
  const asked = setup.asked.symbol
  const ok = near(size, goal, 0.045)
  switch (setup.template.id) {
    case 'steady':
    case 'braking': {
      const base = { kind: 'road', line: goal, showLine: false } as const
      if (size === 0) return { ...base, outcome: 'never_moves', duration: 1, x: () => 0, speed: () => 0 }
      if (!Number.isFinite(size)) return { ...base, outcome: 'never_stops', duration: (goal * 3) / k.v0, x: (t) => k.v0 * t, speed: () => k.v0 }
      const outcome = size < 0 ? 'runs_backwards' : ok ? 'stops_at_line' : size < goal ? 'stops_short' : 'stops_past'
      if (setup.template.id === 'steady') {
        const duration = asked === 't' ? Math.abs(x) : k.t
        return { ...base, outcome, duration, x: (t) => size * part(t, duration), speed: () => Math.abs(size) / duration }
      }
      const v0 = asked === 'v0' ? Math.abs(x) : k.v0
      const duration = (2 * Math.abs(size)) / v0
      return { ...base, outcome, duration, x: (t) => size * (1 - (1 - part(t, duration)) ** 2), speed: (t) => v0 * (1 - part(t, duration)) }
    }
    case 'throw':
      // The distance is only written on the goal when the problem names it.
      return { goalLabel: asked === 'd' ? 'goal' : undefined, ...throwing(size, k, goal, size === 0 ? 'never_flies' : size < 0 ? 'wrong_way' : ok ? 'lands_at_goal' : size < goal ? 'lands_short' : 'lands_far') }
    case 'fall': {
      const g = asked === 'g' && x !== 0 ? Math.abs(x) : k.g
      const duration = Math.max(Math.sqrt((2 * Math.abs(size)) / g), 0.1)
      return {
        kind: 'fall',
        outcome: size < 0 ? 'falls_up' : ok ? 'lands' : size < goal ? 'stops_in_air' : 'into_ground',
        duration,
        from: goal,
        y: (t) => goal - (ok ? goal : size) * part(t, duration) ** 2,
      }
    }
    case 'solution':
      return {
        kind: 'volume',
        outcome: size <= 0 ? 'less_than_nothing' : ok ? 'fits' : size < goal ? 'too_little' : size <= goal * 1.6 ? 'too_much' : 'overflows',
        duration: 4,
        volume: size,
        needed: goal,
        capacity: goal * 1.6,
      }
  }
}

function throwing(range: number, k: Values, goal: number, outcome: KickRun['outcome']): KickRun {
  const angle = (k.w * Math.PI) / 180
  const speed = Math.sqrt((Math.abs(range) * k.g) / Math.sin(2 * angle))
  const duration = Math.max((2 * speed * Math.sin(angle)) / k.g, 0.1)
  return {
    kind: 'kick',
    outcome,
    duration,
    goal,
    range,
    speed,
    at: (t) => {
      const p = part(t, duration)
      return { x: range * p, y: Math.abs(range) * Math.tan(angle) * p * (1 - p) }
    },
  }
}

/** Shows the relation: the situation with changed values next to the situation as given. No numbers appear. */
export function playChange(setup: Setup, k: Values): ProblemRun {
  const was = setup.all
  const changed = Object.keys(was).some((s) => Math.abs(k[s] / was[s] - 1) > 1e-9)
  const label = changed ? 'as given' : ' '
  switch (setup.template.id) {
    case 'steady':
    case 'braking': {
      const shape = (v: Values) => (t: number) => {
        const p = part(t, v.t)
        return v.s * (setup.template.id === 'steady' ? p : 1 - (1 - p) ** 2)
      }
      return {
        kind: 'road',
        quiet: true,
        outcome: 'stops_at_line',
        line: was.s,
        lineLabel: label,
        showLine: false,
        duration: Math.max(k.t, was.t),
        x: shape(k),
        ghost: changed ? shape(was) : undefined,
        speed: () => 0,
      }
    }
    case 'throw':
      return { ...throwing(k.d, k, was.d, 'lands_at_goal'), goalLabel: label, quiet: true }
    case 'fall': {
      const shape = (v: Values) => (t: number) => v.h * (1 - part(t, v.t) ** 2)
      return { kind: 'fall', quiet: true, outcome: 'lands', duration: Math.max(k.t, was.t), from: k.h, y: shape(k), ghost: changed ? shape(was) : undefined }
    }
    case 'solution':
      return {
        kind: 'volume',
        quiet: true,
        outcome: 'fits',
        duration: 4,
        volume: k.V,
        needed: was.V,
        markLabel: label,
        capacity: Math.max(k.V, was.V) * 1.25,
        dots: Math.min(Math.max(Math.round((24 * k.n) / was.n), 4), 72),
      }
  }
}
