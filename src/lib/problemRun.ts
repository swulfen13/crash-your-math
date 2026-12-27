import { near } from './check'
import type { Titles } from './feedback'
import type { Setup, TemplateId, Values } from './problems'
import type { KickRun, RoadRun, VolumeRun } from './simulate'

const SCALE: Titles = { too_small: 'Too light. The scale tips over.', just_right: 'The scale is level.', too_big: 'Too heavy. The scale tips over.', upside_down: 'Nothing weighs less than nothing.' }

const TILT: Titles = { too_small: 'The left side goes down.', just_right: 'It is balanced.', too_big: 'The right side goes down.', upside_down: 'Nothing weighs less than nothing.' }
const PISTON: Titles = { too_small: 'The piston sinks too low.', just_right: 'The piston stops at the mark.', too_big: 'The piston goes up too far.', upside_down: 'There is no room left for the gas.' }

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
/** Shows one amount next to the right amount. */
export interface GaugeRun {
  kind: 'gauge'
  art: 'balance' | 'spring' | 'lift' | 'lamp' | 'crash' | 'slope' | 'pendulum' | 'seesaw' | 'piston' | 'flame' | 'mix' | 'ph'
  outcome: 'too_small' | 'just_right' | 'too_big' | 'upside_down'
  duration: number
  /** 1 is the right amount. */
  ratio: number
  markLabel?: string
  /** Whose amount it is, when it is not the reader's. */
  who?: string
  quiet?: boolean
  /** The values acted out, and the ones they are compared with. */
  now: Values
  was: Values
}
export type ProblemRun = RoadRun | KickRun | VolumeRun | FallRun | GaugeRun

const GAUGES: Partial<Record<TemplateId, { art: GaugeRun['art']; titles: Titles }>> = {
  spring: { art: 'spring', titles: { too_small: 'It does not stretch to the mark.', just_right: 'It stretches right to the mark.', too_big: 'It stretches past the mark.', upside_down: 'It pulls upwards.' } },
  lift: { art: 'lift', titles: { too_small: 'It does not reach the shelf.', just_right: 'It is level with the shelf.', too_big: 'It shoots up past the shelf.', upside_down: 'It goes down instead of up.' } },
  ohm: { art: 'lamp', titles: { too_small: 'The lamp stays dim.', just_right: 'The lamp glows just right.', too_big: 'That is too much current for the lamp.', upside_down: 'The current runs backwards.' } },
  power: { art: 'lamp', titles: { too_small: 'The lamp stays dim.', just_right: 'The lamp glows just right.', too_big: 'That is too much power for the lamp.', upside_down: 'The current runs backwards.' } },
  density: { art: 'balance', titles: SCALE },
  molar: { art: 'balance', titles: SCALE },
  collision: { art: 'crash', titles: { too_small: 'After the crash they are too slow.', just_right: 'They roll on together, right on time.', too_big: 'After the crash they are too fast.', upside_down: 'The crash throws them backwards.' } },
  slope: { art: 'slope', titles: { too_small: 'It does not reach the bottom in time.', just_right: 'It is right at the bottom.', too_big: 'It is already far past the bottom.', upside_down: 'It slides uphill.' } },
  pendulum: { art: 'pendulum', titles: { too_small: 'It swings too fast.', just_right: 'It keeps the right rhythm.', too_big: 'It swings too slowly.', upside_down: 'It cannot swing backwards in time.' } },
  seesaw: { art: 'seesaw', titles: TILT },
  lever: { art: 'seesaw', titles: TILT },
  gas: { art: 'piston', titles: PISTON },
  heating: { art: 'flame', titles: PISTON },
  titration: { art: 'mix', titles: { too_small: 'Still sour. There is acid left.', just_right: 'Neutral. Nothing is left over.', too_big: 'Too much. Now base is left over.', upside_down: 'There is nothing to pour.' } },
  ph: { art: 'ph', titles: { too_small: 'That would be too sour.', just_right: 'Exactly the right pH.', too_big: 'That would not be sour enough.', upside_down: 'That is off the scale.' } },
}
const MOVING: Titles = { stops_at_line: 'It is right at the line.', stops_short: 'It does not get to the line in time.', stops_past: 'It is already past the line.', never_moves: 'It does not move at all.' }

export const titlesFor = (id: TemplateId): Titles => GAUGES[id]?.titles ?? (id === 'steady' || id === 'accelerate' || id === 'force' ? MOVING : {})

/** How long a pushed car is watched, in seconds. */
const PUSH = 4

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
    case 'accelerate.v':
      return (x * k.t) / 2
    case 'accelerate.a':
      return (x * k.t ** 2) / 2
    case 'accelerate.t':
      return (k.a * square) / 2
    case 'force.a':
      return (x * PUSH ** 2) / 2
    case 'force.F':
      return ((x / k.m) * PUSH ** 2) / 2
    case 'force.m':
      return ((k.F / x) * PUSH ** 2) / 2
    // The current through the lamp, and the size that shows on a spring or shelf.
    case 'ohm.R':
    case 'spring.k':
    case 'lift.m':
      return k[setup.asked.symbol] / x
    case 'collision.v1':
    case 'slope.a':
      return x / k[setup.asked.symbol]
    // A longer time or a higher speed at the end stands for more road.
    case 'slope.t':
    case 'slope.v':
      return square / k[setup.asked.symbol] ** 2
    case 'pendulum.l':
      return Math.sign(x) * Math.sqrt(Math.abs(x) / k.l)
    case 'pendulum.g':
      return Math.sign(x) * Math.sqrt(k.g / Math.abs(x))
    // What the left side does counts against the right side.
    case 'seesaw.m1':
    case 'seesaw.r1':
    case 'lever.F1':
    case 'lever.r1':
    case 'titration.c1':
    case 'titration.V1':
    case 'gas.p2':
    case 'heating.T1':
      return k[setup.asked.symbol] / x
    case 'ph.c':
      return x > 0 ? -Math.log10(x) / k.p : -1
    default:
      return setup.template.id in GAUGES ? x / k[setup.asked.symbol] : x
  }
}

const part = (t: number, duration: number) => Math.min(Math.max(t / duration, 0), 1)
/** The size of a complete situation, compared with `reach`. */
function sizeOf(setup: Setup, k: Values): number {
  const was = setup.all
  switch (setup.template.id) {
    case 'steady':
    case 'accelerate':
    case 'braking':
      return k.s
    case 'force':
      return (k.a * PUSH ** 2) / 2
    case 'fall':
      return k.h
    case 'throw':
      return k.d
    case 'solution':
      return k.V
    case 'ohm':
      return k.I / was.I
    case 'power':
      return k.P / was.P
    case 'spring':
      return k.s / was.s
    case 'lift':
      return k.h / was.h
    case 'density':
    case 'molar':
      return k.m / was.m
    case 'collision':
      return k.v / was.v
    case 'slope':
      return k.a / was.a
    case 'pendulum':
      return k.T / was.T
    case 'gas':
    case 'heating':
      return k.V2 / was.V2
    // Always balanced, whatever changes: that is what the formula is for.
    case 'seesaw':
    case 'lever':
    case 'titration':
      return 1
    case 'ph':
      return k.p / was.p
  }
}

/** Acts out the student's number together with the given values, however strange the result looks. */
export function playAnswer(setup: Setup, x: number): ProblemRun {
  const k = setup.all
  const goal = sizeOf(setup, k)
  const size = reach(setup, x)
  const asked = setup.asked.symbol
  const ok = near(size, goal, 0.045)
  switch (setup.template.id) {
    case 'steady':
    case 'accelerate':
    case 'force':
    case 'braking': {
      const base = { kind: 'road', line: goal, showLine: false, lineLabel: setup.template.id === 'braking' ? undefined : 'line' } as const
      if (size === 0) return { ...base, outcome: 'never_moves', duration: 1, x: () => 0, speed: () => 0 }
      if (!Number.isFinite(size)) return { ...base, outcome: 'never_stops', duration: (goal * 3) / k.v0, x: (t) => k.v0 * t, speed: () => k.v0 }
      const outcome = size < 0 ? 'runs_backwards' : ok ? 'stops_at_line' : size < goal ? 'stops_short' : 'stops_past'
      if (setup.template.id === 'steady') {
        const duration = asked === 't' ? Math.abs(x) : k.t
        return { ...base, outcome, duration, x: (t) => size * part(t, duration), speed: () => Math.abs(size) / duration }
      }
      if (setup.template.id !== 'braking') {
        const duration = setup.template.id === 'force' ? PUSH : asked === 't' ? Math.abs(x) : k.t
        return { ...base, outcome, duration, x: (t) => size * part(t, duration) ** 2, speed: (t) => (2 * Math.abs(size) * part(t, duration)) / duration }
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
    default:
      return {
        kind: 'gauge',
        art: GAUGES[setup.template.id]!.art,
        outcome: size <= 0 ? 'upside_down' : ok ? 'just_right' : size < 1 ? 'too_small' : 'too_big',
        duration: GAUGES[setup.template.id]!.art === 'pendulum' ? 6 : 3.5,
        ratio: Number.isFinite(size) ? size : 1e6,
        now: { ...k, [asked]: x },
        was: k,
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
    case 'accelerate':
    case 'force':
    case 'braking': {
      const id = setup.template.id
      const time = (v: Values) => (id === 'force' ? PUSH : v.t)
      const shape = (v: Values) => (t: number) => {
        const p = part(t, time(v))
        return sizeOf(setup, v) * (id === 'steady' ? p : id === 'braking' ? 1 - (1 - p) ** 2 : p ** 2)
      }
      return {
        kind: 'road',
        quiet: true,
        outcome: 'stops_at_line',
        line: sizeOf(setup, was),
        lineLabel: label,
        showLine: false,
        duration: Math.max(time(k), time(was)),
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
    default:
      return { kind: 'gauge', art: GAUGES[setup.template.id]!.art, quiet: true, outcome: 'just_right', duration: GAUGES[setup.template.id]!.art === 'pendulum' ? 6 : 3, ratio: sizeOf(setup, k), markLabel: label, now: k, was }
  }
}
