// The server function reads this file too, so it has no imports.
export type Values = Record<string, number>

export interface Quantity {
  symbol: string
  name: string
  /** Unit used for calculating. */
  unit: string
  /** Taken when the problem does not say it. Always shown as an assumption. */
  assumed?: number
  /** Unit in the second set people calculate with, such as km and h instead of m and s. */
  alt?: string
}

export type TemplateId =
  | 'steady' | 'accelerate' | 'braking' | 'fall' | 'throw'
  | 'force' | 'spring' | 'lift'
  | 'ohm' | 'power'
  | 'density' | 'molar' | 'solution'

export interface Template {
  id: TemplateId
  topic: 'Motion' | 'Forces and energy' | 'Electricity' | 'Matter'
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

/** For everything of the form total = a · b. */
const product = (total: string, a: string, b: string) => (k: Values): Values | null =>
  has(k, a, b) ? { [a]: k[a], [b]: k[b], [total]: k[a] * k[b] } : has(k, total, a) ? { [total]: k[total], [a]: k[a], [b]: k[total] / k[a] } : has(k, total, b) ? { [total]: k[total], [b]: k[b], [a]: k[total] / k[b] } : null
const tex = (symbol: string) => symbol.replace('ρ', '\\rho')
const productFormulas = (total: string, a: string, b: string): Record<string, string> => ({
  [total]: `$${tex(total)} = ${tex(a)} \\cdot ${tex(b)}$`,
  [a]: `$${tex(a)} = \\frac{${tex(total)}}{${tex(b)}}$`,
  [b]: `$${tex(b)} = \\frac{${tex(total)}}{${tex(a)}}$`,
})

export const templates: Template[] = [
  {
    id: 'steady',
    topic: 'Motion',
    title: 'Moving at a steady speed',
    explain: ['Nothing speeds up or slows down.', 'Every second adds the same piece of road.'],
    quantities: [
      { symbol: 'v', name: 'speed', unit: 'm/s', alt: 'km/h' },
      { symbol: 's', name: 'distance', unit: 'm', alt: 'km' },
      { symbol: 't', name: 'time', unit: 's', alt: 'h' },
    ],
    solve: product('s', 'v', 't'),
    formulas: productFormulas('s', 'v', 't'),
  },
  {
    id: 'accelerate',
    topic: 'Motion',
    title: 'Speeding up from rest',
    explain: ['Every second adds the same bit of speed.', 'The car covers more road in each second than in the one before.'],
    quantities: [
      { symbol: 'v', name: 'final speed', unit: 'm/s' },
      { symbol: 'a', name: 'acceleration', unit: 'm/s²' },
      { symbol: 's', name: 'distance', unit: 'm' },
      { symbol: 't', name: 'time', unit: 's' },
    ],
    solve: (k) => {
      const full = (a: number, t: number) => ({ a, t, v: a * t, s: (a * t ** 2) / 2 })
      if (has(k, 'a', 't')) return full(k.a, k.t)
      if (has(k, 'v', 't')) return full(k.v / k.t, k.t)
      if (has(k, 'v', 'a')) return full(k.a, k.v / k.a)
      if (has(k, 's', 't')) return full((2 * k.s) / k.t ** 2, k.t)
      if (has(k, 's', 'a')) return full(k.a, Math.sqrt((2 * k.s) / k.a))
      if (has(k, 's', 'v')) return full(k.v ** 2 / (2 * k.s), (2 * k.s) / k.v)
      return null
    },
    formulas: { v: '$v = a \\cdot t$', a: '$a = \\frac{v}{t}$', s: '$s = \\frac{1}{2} a t^2$', t: '$t = \\frac{v}{a}$' },
  },
  {
    id: 'braking',
    topic: 'Motion',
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
    topic: 'Motion',
    title: 'Falling down',
    explain: ['Gravity makes the falling thing faster all the time.', 'It covers much more height in the last second than in the first. How heavy it is does not matter here, because we ignore the air.'],
    quantities: [
      { symbol: 'h', name: 'height', unit: 'm' },
      { symbol: 't', name: 'falling time', unit: 's' },
      { symbol: 'v', name: 'speed at the ground', unit: 'm/s' },
      { symbol: 'g', name: 'gravity', unit: 'm/s²', assumed: G },
    ],
    solve: (k) => {
      if (!has(k, 'g')) {
        const g = has(k, 'h', 't') ? (2 * k.h) / k.t ** 2 : has(k, 'v', 't') ? k.v / k.t : has(k, 'v', 'h') ? k.v ** 2 / (2 * k.h) : null
        if (g === null) return null
        const time = k.t ?? k.v / g
        return { g, t: time, h: (g * time ** 2) / 2, v: g * time }
      }
      const t = has(k, 't') ? k.t : has(k, 'h', 'g') ? Math.sqrt((2 * k.h) / k.g) : has(k, 'v', 'g') ? k.v / k.g : null
      return t === null ? null : { t, g: k.g, h: (k.g * t ** 2) / 2, v: k.g * t }
    },
    formulas: { h: '$h = \\frac{1}{2} g t^2$', t: '$t = \\sqrt{\\frac{2h}{g}}$', v: '$v = g \\cdot t$', g: '$g = \\frac{2h}{t^2}$' },
  },
  {
    id: 'throw',
    topic: 'Motion',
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
    id: 'force',
    topic: 'Forces and energy',
    title: 'Pushing something',
    explain: ['A push makes things faster and faster.', 'The heavier it is, the less the same push does.'],
    quantities: [
      { symbol: 'F', name: 'force', unit: 'N' },
      { symbol: 'm', name: 'mass', unit: 'kg' },
      { symbol: 'a', name: 'acceleration', unit: 'm/s²' },
    ],
    solve: product('F', 'm', 'a'),
    formulas: productFormulas('F', 'm', 'a'),
  },
  {
    id: 'spring',
    topic: 'Forces and energy',
    title: 'Stretching a spring',
    explain: ['The spring pulls back harder the further you stretch it.', 'A stiff spring stretches less with the same weight.'],
    quantities: [
      { symbol: 'F', name: 'force', unit: 'N' },
      { symbol: 'k', name: 'spring constant', unit: 'N/m', alt: 'N/cm' },
      { symbol: 's', name: 'stretch', unit: 'm', alt: 'cm' },
    ],
    solve: product('F', 'k', 's'),
    formulas: productFormulas('F', 'k', 's'),
  },
  {
    id: 'lift',
    topic: 'Forces and energy',
    title: 'Lifting something',
    explain: ['Lifting costs energy, and the lifted thing keeps it as energy of height.', 'Twice as heavy or twice as high both cost twice the energy.'],
    quantities: [
      { symbol: 'E', name: 'energy', unit: 'J' },
      { symbol: 'm', name: 'mass', unit: 'kg' },
      { symbol: 'h', name: 'height', unit: 'm' },
      { symbol: 'g', name: 'gravity', unit: 'm/s²', assumed: G },
    ],
    solve: (k) => {
      if (!has(k, 'g')) return null
      if (has(k, 'm', 'h')) return { ...k, E: k.m * k.g * k.h }
      if (has(k, 'E', 'h')) return { ...k, m: k.E / (k.g * k.h) }
      return has(k, 'E', 'm') ? { ...k, h: k.E / (k.m * k.g) } : null
    },
    formulas: { E: '$E = m \\cdot g \\cdot h$', m: '$m = \\frac{E}{g \\cdot h}$', h: '$h = \\frac{E}{m \\cdot g}$' },
  },
  {
    id: 'ohm',
    topic: 'Electricity',
    title: 'Current in a circuit',
    explain: ['The voltage pushes the current through the circuit.', 'The resistance holds it back. More resistance means less current.'],
    quantities: [
      { symbol: 'U', name: 'voltage', unit: 'V' },
      { symbol: 'R', name: 'resistance', unit: 'Ω', alt: 'kΩ' },
      { symbol: 'I', name: 'current', unit: 'A', alt: 'mA' },
    ],
    solve: product('U', 'R', 'I'),
    formulas: productFormulas('U', 'R', 'I'),
  },
  {
    id: 'power',
    topic: 'Electricity',
    title: 'Electric power',
    explain: ['The power says how much energy is used every second.', 'It grows with the voltage and with the current.'],
    quantities: [
      { symbol: 'P', name: 'power', unit: 'W' },
      { symbol: 'U', name: 'voltage', unit: 'V' },
      { symbol: 'I', name: 'current', unit: 'A' },
    ],
    solve: product('P', 'U', 'I'),
    formulas: productFormulas('P', 'U', 'I'),
  },
  {
    id: 'density',
    topic: 'Matter',
    title: 'Density',
    explain: ['The density says how heavy one piece of the same size is.', 'More volume of the same material weighs more.'],
    quantities: [
      { symbol: 'm', name: 'mass', unit: 'g', alt: 'kg' },
      { symbol: 'ρ', name: 'density', unit: 'g/cm³', alt: 'kg/m³' },
      { symbol: 'V', name: 'volume', unit: 'cm³', alt: 'm³' },
    ],
    solve: product('m', 'ρ', 'V'),
    formulas: productFormulas('m', 'ρ', 'V'),
  },
  {
    id: 'molar',
    topic: 'Matter',
    title: 'Mass and amount of substance',
    explain: ['One mole always has the same number of particles.', 'The molar mass says how heavy one mole of them is.'],
    quantities: [
      { symbol: 'm', name: 'mass', unit: 'g' },
      { symbol: 'n', name: 'amount of substance', unit: 'mol' },
      { symbol: 'M', name: 'molar mass', unit: 'g/mol' },
    ],
    solve: product('m', 'n', 'M'),
    formulas: productFormulas('m', 'n', 'M'),
  },
  {
    id: 'solution',
    topic: 'Matter',
    title: 'How much is in a solution',
    explain: ['Each dot stands for a share of the dissolved substance.', 'The concentration says how crowded the dots are. More liquid with the same crowding holds more dots.'],
    quantities: [
      { symbol: 'n', name: 'amount of substance', unit: 'mol', alt: 'mmol' },
      { symbol: 'c', name: 'concentration', unit: 'mol/L' },
      { symbol: 'V', name: 'volume', unit: 'L', alt: 'mL' },
    ],
    solve: product('n', 'c', 'V'),
    formulas: productFormulas('n', 'c', 'V'),
  },
]

export const templateById = (id: unknown) => templates.find((t) => t.id === id)

/** Units we understand. Units of the same kind can be converted into each other. */
export const UNITS: Record<string, { kind: string; factor: number }> = {}
const units = (kind: string, list: Record<string, number>) => {
  for (const [label, factor] of Object.entries(list)) UNITS[label] = { kind, factor }
}
units('speed', { 'm/s': 1, 'km/h': 1 / 3.6 })
units('acceleration', { 'm/s²': 1 })
units('length', { m: 1, km: 1000, cm: 0.01, mm: 0.001 })
units('time', { s: 1, min: 60, h: 3600 })
units('angle', { '°': 1 })
units('concentration', { 'mol/L': 1 })
units('amount', { mol: 1, mmol: 0.001 })
units('volume', { L: 1, mL: 0.001, 'cm³': 0.001, 'm³': 1000 })
units('mass', { kg: 1, g: 0.001, mg: 0.000001 })
units('molar mass', { 'g/mol': 1 })
units('density', { 'g/cm³': 1, 'kg/m³': 0.001, 'g/mL': 1, 'kg/L': 1 })
units('force', { N: 1, kN: 1000 })
units('stiffness', { 'N/m': 1, 'N/cm': 100 })
units('energy', { J: 1, kJ: 1000 })
units('voltage', { V: 1, kV: 1000, mV: 0.001 })
units('current', { A: 1, mA: 0.001 })
units('resistance', { Ω: 1, kΩ: 1000 })
units('power', { W: 1, kW: 1000 })

export const kindOfUnit = (unit: string): string | undefined => UNITS[unit]?.kind
/** Null when the two units measure different things. */
export function convert(value: number, from: string, to: string): number | null {
  const [a, b] = [UNITS[from], UNITS[to]]
  return a && b && a.kind === b.kind ? (value * a.factor) / b.factor : null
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
export function setUp(problem: Problem, otherUnits = false): Setup | null {
  const plain = templateById(problem.template)
  const template = plain && otherUnits ? { ...plain, quantities: plain.quantities.map((q) => ({ ...q, unit: q.alt ?? q.unit })) } : plain
  const asked = template?.quantities.find((q) => q.symbol === problem.asked)
  if (!template || !asked) return null
  const known: Values = {}
  const said = new Map<string, Given>()
  for (const g of problem.given) {
    const q = template.quantities.find((x) => x.symbol === g.symbol)
    const value = q ? convert(Math.abs(g.value), g.unit, q.unit) : null
    if (!q || value === null || q === asked || known[q.symbol] !== undefined) continue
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
