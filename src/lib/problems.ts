// The server function reads this file too, so it has no imports.
export type Values = Record<string, number>

export interface Quantity {
  symbol: string
  name: string
  /** Unit used for calculating. */
  unit: string
  /** Taken when the problem does not say it. Always shown as an assumption. */
  assumed?: number
}

export interface Template {
  id: 'steady' | 'braking' | 'fall' | 'throw' | 'solution'
  title: string
  /** What happens, in plain words and without a formula. */
  explain: string[]
  quantities: Quantity[]
  /** Pairs or single values that fix everything else. */
  solve: (known: Values) => Values | null
  /** One formula per quantity you can look for, shown only on request. */
  formulas: Record<string, string>
}

const G = 9.81
const rad = (deg: number) => (deg * Math.PI) / 180
const has = (k: Values, ...symbols: string[]) => symbols.every((s) => k[s] !== undefined)

export const templates: Template[] = [
  {
    id: 'steady',
    title: 'Moving at a steady speed',
    explain: ['Nothing speeds up or slows down.', 'Every second adds the same piece of road.'],
    quantities: [
      { symbol: 'v', name: 'speed', unit: 'm/s' },
      { symbol: 's', name: 'distance', unit: 'm' },
      { symbol: 't', name: 'time', unit: 's' },
    ],
    solve: (k) =>
      has(k, 'v', 't') ? { v: k.v, t: k.t, s: k.v * k.t } : has(k, 's', 't') ? { s: k.s, t: k.t, v: k.s / k.t } : has(k, 's', 'v') ? { s: k.s, v: k.v, t: k.s / k.v } : null,
    formulas: { s: '$s = v \\cdot t$', v: '$v = \\frac{s}{t}$', t: '$t = \\frac{s}{v}$' },
  },
  {
    id: 'braking',
    title: 'Braking to a stop',
    explain: ['Braking takes away the same bit of speed every second.', 'A faster car needs more seconds to stop, and it covers more road in each of them.'],
    quantities: [
      { symbol: 'v0', name: 'starting speed', unit: 'm/s' },
      { symbol: 'a', name: 'braking strength', unit: 'm/s²', assumed: 5 },
      { symbol: 's', name: 'braking distance', unit: 'm' },
      { symbol: 't', name: 'time to stop', unit: 's' },
    ],
    solve: (k) => {
      const full = (v0: number, a: number) => ({ v0, a, s: v0 ** 2 / (2 * a), t: v0 / a })
      if (has(k, 'v0', 'a')) return full(k.v0, k.a)
      if (has(k, 'v0', 's')) return full(k.v0, k.v0 ** 2 / (2 * k.s))
      if (has(k, 'v0', 't')) return full(k.v0, k.v0 / k.t)
      if (has(k, 'a', 's')) return full(Math.sqrt(2 * k.a * k.s), k.a)
      if (has(k, 'a', 't')) return full(k.a * k.t, k.a)
      if (has(k, 's', 't')) return full((2 * k.s) / k.t, (2 * k.s) / k.t ** 2)
      return null
    },
    formulas: { s: '$s = \\frac{v_0^2}{2a}$', a: '$a = \\frac{v_0^2}{2s}$', v0: '$v_0 = \\sqrt{2 a s}$', t: '$t = \\frac{v_0}{a}$' },
  },
  {
    id: 'fall',
    title: 'Falling down',
    explain: ['Gravity makes the falling thing faster all the time.', 'It covers much more height in the last second than in the first. How heavy it is does not matter here, because we ignore the air.'],
    quantities: [
      { symbol: 'h', name: 'height', unit: 'm' },
      { symbol: 't', name: 'falling time', unit: 's' },
      { symbol: 'v', name: 'speed at the ground', unit: 'm/s' },
      { symbol: 'g', name: 'gravity', unit: 'm/s²', assumed: G },
    ],
    solve: (k) => {
      const t = has(k, 't') ? k.t : has(k, 'h', 'g') ? Math.sqrt((2 * k.h) / k.g) : has(k, 'v', 'g') ? k.v / k.g : null
      return t === null || !has(k, 'g') ? null : { t, g: k.g, h: (k.g * t ** 2) / 2, v: k.g * t }
    },
    formulas: { h: '$h = \\frac{1}{2} g t^2$', t: '$t = \\sqrt{\\frac{2h}{g}}$', v: '$v = g \\cdot t$', g: '$g = \\frac{2h}{t^2}$' },
  },
  {
    id: 'throw',
    title: 'Throwing or kicking',
    explain: ['Two things happen at once: the ball moves forward evenly, and gravity pulls it down.', 'A faster throw stays up longer and also moves further each second.'],
    quantities: [
      { symbol: 'v', name: 'throwing speed', unit: 'm/s' },
      { symbol: 'd', name: 'throwing distance', unit: 'm' },
      { symbol: 'w', name: 'angle', unit: '°', assumed: 45 },
      { symbol: 'g', name: 'gravity', unit: 'm/s²', assumed: G },
    ],
    solve: (k) => {
      if (!has(k, 'w', 'g') || k.w >= 90) return null
      const wide = Math.sin(2 * rad(k.w))
      const v = has(k, 'v') ? k.v : has(k, 'd') ? Math.sqrt((k.d * k.g) / wide) : null
      return v === null ? null : { v, w: k.w, g: k.g, d: (v ** 2 * wide) / k.g }
    },
    formulas: { d: '$d = \\frac{v^2 \\cdot \\sin(2w)}{g}$', v: '$v = \\sqrt{\\frac{d \\cdot g}{\\sin(2w)}}$' },
  },
  {
    id: 'solution',
    title: 'How much is in a solution',
    explain: ['Each dot stands for a share of the dissolved substance.', 'The concentration says how crowded the dots are. More liquid with the same crowding holds more dots.'],
    quantities: [
      { symbol: 'n', name: 'amount of substance', unit: 'mol' },
      { symbol: 'c', name: 'concentration', unit: 'mol/L' },
      { symbol: 'V', name: 'volume', unit: 'L' },
    ],
    solve: (k) =>
      has(k, 'n', 'c') ? { n: k.n, c: k.c, V: k.n / k.c } : has(k, 'n', 'V') ? { n: k.n, V: k.V, c: k.n / k.V } : has(k, 'c', 'V') ? { c: k.c, V: k.V, n: k.c * k.V } : null,
    formulas: { V: '$V = \\frac{n}{c}$', n: '$n = c \\cdot V$', c: '$c = \\frac{n}{V}$' },
  },
]

export const templateById = (id: unknown) => templates.find((t) => t.id === id)

/** Units we understand: factor to the unit used for calculating. */
export const UNITS: Record<string, { to: string; factor: number }> = {
  'km/h': { to: 'm/s', factor: 1 / 3.6 },
  'm/s': { to: 'm/s', factor: 1 },
  'm/s²': { to: 'm/s²', factor: 1 },
  km: { to: 'm', factor: 1000 },
  m: { to: 'm', factor: 1 },
  cm: { to: 'm', factor: 0.01 },
  h: { to: 's', factor: 3600 },
  min: { to: 's', factor: 60 },
  s: { to: 's', factor: 1 },
  'mol/L': { to: 'mol/L', factor: 1 },
  mol: { to: 'mol', factor: 1 },
  mmol: { to: 'mol', factor: 0.001 },
  L: { to: 'L', factor: 1 },
  mL: { to: 'L', factor: 0.001 },
  '°': { to: '°', factor: 1 },
}

export interface Given {
  symbol: string
  value: number
  unit: string
}

export interface Problem {
  template: Template['id']
  given: Given[]
  /** Symbol the problem asks for, or null when unclear. The student then chooses. */
  asked: string | null
}

export interface Setup {
  template: Template
  asked: Quantity
  /** The values the student can change. */
  inputs: { quantity: Quantity; value: number; /** As written in the notes; missing when assumed. */ said?: Given }[]
  all: Values
}

/** Turns what the problem says into a complete situation. Null when something is missing. */
export function setUp(problem: Problem): Setup | null {
  const template = templateById(problem.template)
  const asked = template?.quantities.find((q) => q.symbol === problem.asked)
  if (!template || !asked) return null
  const known: Values = {}
  const said = new Map<string, Given>()
  for (const g of problem.given) {
    const q = template.quantities.find((x) => x.symbol === g.symbol)
    const unit = UNITS[g.unit]
    if (!q || q === asked || unit?.to !== q.unit || known[q.symbol] !== undefined) continue
    const value = Math.abs(g.value) * unit.factor
    if (!(value > 0 && value <= 1e9)) continue
    known[q.symbol] = value
    said.set(q.symbol, g)
  }
  const inputs = () =>
    template.quantities.filter((q) => known[q.symbol] !== undefined).map((quantity) => ({ quantity, value: known[quantity.symbol], said: said.get(quantity.symbol) }))
  // Assumptions only fill gaps, one at a time.
  for (const q of [null, ...template.quantities.filter((x) => x.assumed !== undefined)]) {
    if (q && q !== asked && known[q.symbol] === undefined) known[q.symbol] = q.assumed!
    const all = template.solve(known)
    if (all && Object.values(all).every((v) => Number.isFinite(v) && v > 0)) {
      // Drop values the calculation does not depend on. Not tested with 2: 30° and 60° throw equally far.
      const used = inputs().filter((i) => {
        const changed = template.solve({ ...known, [i.quantity.symbol]: i.value * 1.1 })
        return !changed || Math.abs(changed[asked.symbol] / all[asked.symbol] - 1) > 1e-9
      })
      return { template, asked, inputs: used, all }
    }
  }
  return null
}

/** Everything after multiplying one or more inputs. */
export function vary(setup: Setup, factors: Values): Values | null {
  const known: Values = {}
  for (const i of setup.inputs) known[i.quantity.symbol] = i.value * (factors[i.quantity.symbol] ?? 1)
  return setup.template.solve(known)
}

/** "4 times as big": describes a change without giving the number the student looks for. */
export function describeChange(factor: number): string {
  if (Math.abs(factor - 1) < 0.005) return 'stays the same'
  const nice = (n: number) => String(Math.round(n * 10) / 10)
  if (Math.abs(factor - 2) < 0.005) return 'becomes twice as big'
  if (Math.abs(factor - 0.5) < 0.005) return 'becomes half as big'
  if (factor > 1) return `becomes ${nice(factor)} times as big`
  const part = 1 / factor
  return Math.abs(part - Math.round(part)) < 0.01 ? `shrinks to 1/${Math.round(part)}` : `shrinks to ${Math.round(factor * 100)}%`
}
