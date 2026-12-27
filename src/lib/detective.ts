import { evaluate } from './expression'
import { convert, setUp, type Given, type Setup, type TemplateId } from './problems'

export interface Mistake {
  /** What the student did, as a choice. */
  label: string
  /** The calculation that comes out of it, with numbers only. */
  line: string
  /** In `unit`. */
  value: number
}
export interface DetectiveCase {
  seed: number
  story: string
  setup: Setup
  /** Formula without the mistake, in plain writing. */
  right: Mistake
  mistakes: Mistake[]
  /** Which of the mistakes happened. */
  culprit: number
  symbol: string
  unit: string
}

interface Kind {
  id: TemplateId
  asked: string
  /** Unit of the result, when it is not the one used for calculating. */
  unit?: string
  sets: number[][]
  story: (...n: number[]) => string
  given: (...n: number[]) => [string, number, string][]
  right: (...n: number[]) => string
  /** Label, line, and the value when the line itself is not a plain calculation. */
  mistakes: (...n: number[]) => [string, string, number?][]
}

const kinds: Kind[] = [
  {
    id: 'braking', asked: 's', sets: [[72, 5], [90, 5], [108, 6], [54, 3]],
    story: (v, a) => `A car drives at ${v} km/h and brakes with ${a} m/s². How far does it roll until it stops?`,
    given: (v, a) => [['v0', v, 'km/h'], ['a', a, 'm/s²']],
    right: (v, a) => `${v / 3.6}² / (2·${a})`,
    mistakes: (v, a) => [
      ['Left the speed in km/h', `${v}² / (2·${a})`],
      ['Forgot to square the speed', `${v / 3.6} / (2·${a})`],
      ['Forgot the 2 under the line', `${v / 3.6}² / ${a}`],
      ['Put the fraction upside down', `(2·${a}) / ${v / 3.6}²`],
    ],
  },
  {
    id: 'fall', asked: 't', sets: [[20], [45], [80]],
    story: (h) => `A stone falls from a tower, ${h} m high. How long does it fall?`,
    given: (h) => [['h', h, 'm']],
    right: (h) => `√(2·${h} / 9.81)`,
    mistakes: (h) => [
      ['Forgot the square root', `2·${h} / 9.81`],
      ['Forgot the 2 under the root', `√(${h} / 9.81)`],
      ['Swapped height and gravity', `√(2·9.81 / ${h})`],
      ['Multiplied by gravity instead of dividing', `√(2·${h}·9.81)`],
    ],
  },
  {
    id: 'spring', asked: 's', sets: [[10, 200], [6, 100], [15, 300]],
    story: (F, k) => `A spring with a spring constant of ${k} N/m is pulled with ${F} N. How far does it stretch?`,
    given: (F, k) => [['F', F, 'N'], ['k', k, 'N/m']],
    right: (F, k) => `${F} / ${k}`,
    mistakes: (F, k) => [
      ['Swapped force and spring constant', `${k} / ${F}`],
      ['Multiplied instead of dividing', `${F}·${k}`],
      ['Slipped with the decimal point', `${F} / ${k}`, (10 * F) / k],
    ],
  },
  {
    id: 'ohm', asked: 'I', sets: [[230, 46], [12, 24], [9, 45], [24, 8]],
    story: (U, R) => `A lamp with ${R} Ω is connected to ${U} V. What current flows?`,
    given: (U, R) => [['U', U, 'V'], ['R', R, 'Ω']],
    right: (U, R) => `${U} / ${R}`,
    mistakes: (U, R) => [
      ['Swapped voltage and resistance', `${R} / ${U}`],
      ['Multiplied instead of dividing', `${U}·${R}`],
      ['Slipped with the decimal point', `${U} / ${R}`, U / R / 10],
    ],
  },
  {
    id: 'lift', asked: 'E', sets: [[5, 2], [20, 3], [3, 4]],
    story: (m, h) => `How much energy does it take to lift ${m} kg by ${h} m?`,
    given: (m, h) => [['m', m, 'kg'], ['h', h, 'm']],
    right: (m, h) => `${m}·9.81·${h}`,
    mistakes: (m, h) => [
      ['Forgot gravity', `${m}·${h}`],
      ['Divided by the height', `${m}·9.81 / ${h}`],
      ['Added instead of multiplying', `${m} + 9.81 + ${h}`],
    ],
  },
  {
    id: 'density', asked: 'm', sets: [[7.9, 20], [2.7, 50], [8.9, 10]],
    story: (d, V) => `A block of metal has a density of ${d} g/cm³ and a volume of ${V} cm³. What is its mass?`,
    given: (d, V) => [['ρ', d, 'g/cm³'], ['V', V, 'cm³']],
    right: (d, V) => `${d}·${V}`,
    mistakes: (d, V) => [
      ['Divided the density by the volume', `${d} / ${V}`],
      ['Divided the volume by the density', `${V} / ${d}`],
      ['Slipped with the decimal point', `${d}·${V}`, d * V * 10],
    ],
  },
  {
    id: 'solution', asked: 'V', sets: [[0.1, 0.5], [0.2, 0.8], [0.05, 0.2]],
    story: (n, c) => `How many litres of a ${c} mol/L salt solution contain ${n} mol of salt?`,
    given: (n, c) => [['n', n, 'mol'], ['c', c, 'mol/L']],
    right: (n, c) => `${n} / ${c}`,
    mistakes: (n, c) => [
      ['Swapped amount and concentration', `${c} / ${n}`],
      ['Multiplied instead of dividing', `${n}·${c}`],
      ['Slipped with the decimal point', `${n} / ${c}`, n / c / 10],
    ],
  },
  {
    id: 'collision', asked: 'v', sets: [[1000, 21, 2000], [1500, 16, 500], [1200, 15, 1800]],
    story: (m, v, M) => `A ${m} kg car hits a standing ${M} kg car at ${v} m/s and they stick together. How fast are they after the crash?`,
    given: (m, v, M) => [['m1', m, 'kg'], ['v1', v, 'm/s'], ['m2', M, 'kg']],
    right: (m, v, M) => `${m}·${v} / (${m} + ${M})`,
    mistakes: (m, v, M) => [
      ['Divided by the standing car only', `${m}·${v} / ${M}`],
      ['Thought the speed stays the same', `${v}`],
      ['Swapped the two masses', `${M}·${v} / (${m} + ${M})`],
    ],
  },
  {
    id: 'seesaw', asked: 'r2', sets: [[30, 2, 40], [25, 1.8, 45], [60, 1, 20]],
    story: (m, r, M) => `A child of ${m} kg sits ${r} m from the middle of a seesaw. How far from the middle must a child of ${M} kg sit?`,
    given: (m, r, M) => [['m1', m, 'kg'], ['r1', r, 'm'], ['m2', M, 'kg']],
    right: (m, r, M) => `${m}·${r} / ${M}`,
    mistakes: (m, r, M) => [
      ['Swapped the two masses', `${M}·${r} / ${m}`],
      ['Divided by both masses together', `${m}·${r} / (${m} + ${M})`],
      ['Thought both must sit equally far out', `${r}`],
    ],
  },
  {
    id: 'pendulum', asked: 'T', sets: [[1], [2.25], [4]],
    story: (l) => `A pendulum is ${l} m long. How long does one swing there and back take?`,
    given: (l) => [['l', l, 'm']],
    right: (l) => `2π·√(${l} / 9.81)`,
    mistakes: (l) => [
      ['Forgot the square root', `2π·${l} / 9.81`],
      ['Swapped length and gravity', `2π·√(9.81 / ${l})`],
      ['Forgot 2π', `√(${l} / 9.81)`],
    ],
  },
  {
    id: 'slope', asked: 'a', sets: [[30], [20], [15]],
    story: (w) => `A box slides down a slope of ${w}° without rubbing. What is its acceleration?`,
    given: (w) => [['w', w, '°']],
    right: (w) => `9.81·sin(${w}°)`,
    mistakes: (w) => [
      ['Forgot the slope and took all of gravity', '9.81'],
      ['Multiplied by the angle itself', `9.81·${w}`],
      ['Slipped with the decimal point', `9.81·sin(${w}°)`, 0.981 * Math.sin((w * Math.PI) / 180)],
    ],
  },
  {
    id: 'gas', asked: 'p2', sets: [[1, 6, 2], [2, 3, 1.5], [1, 10, 4]],
    story: (p, V, W) => `A piston holds ${V} L of air at ${p} bar. It is squeezed to ${W} L. What is the pressure now?`,
    given: (p, V, W) => [['p1', p, 'bar'], ['V1', V, 'L'], ['V2', W, 'L']],
    right: (p, V, W) => `${p}·${V} / ${W}`,
    mistakes: (p, V, W) => [
      ['Swapped the two volumes', `${p}·${W} / ${V}`],
      ['Multiplied everything', `${p}·${V}·${W}`],
      ['Subtracted the volumes instead of dividing', `${p}·(${V} − ${W})`],
    ],
  },
  {
    id: 'heating', asked: 'V2', sets: [[6, 20, 80], [3, 27, 127], [10, 10, 60]],
    story: (V, a, b) => `A balloon holds ${V} L of air at ${a} °C. It is heated to ${b} °C. What is the volume now?`,
    given: (V, a, b) => [['V1', V, 'L'], ['T1', a, '°C'], ['T2', b, '°C']],
    right: (V, a, b) => `${V}·${b + 273} / ${a + 273}`,
    mistakes: (V, a, b) => [
      ['Left the temperatures in °C', `${V}·${b} / ${a}`],
      ['Swapped the two temperatures', `${V}·${a + 273} / ${b + 273}`],
      ['Used only the difference in temperature', `${V}·${b - a} / ${a + 273}`],
    ],
  },
  {
    id: 'titration', asked: 'V2', unit: 'mL', sets: [[0.1, 20, 0.2], [0.3, 20, 0.1], [0.5, 10, 0.2]],
    story: (c, V, d) => `${V} mL of ${c} mol/L hydrochloric acid are neutralised with ${d} mol/L sodium hydroxide. How many mL does it take?`,
    given: (c, V, d) => [['c1', c, 'mol/L'], ['V1', V, 'mL'], ['c2', d, 'mol/L']],
    right: (c, V, d) => `${c}·${V} / ${d}`,
    mistakes: (c, V, d) => [
      ['Swapped the two concentrations', `${d}·${V} / ${c}`],
      ['Thought equal volumes always cancel out', `${V}`],
      ['Forgot the concentration of the base', `${c}·${V}`],
    ],
  },
  {
    id: 'ph', asked: 'p', sets: [[0.01], [0.001]],
    story: (c) => `An acid has ${c} mol/L of H⁺. What is its pH?`,
    given: (c) => [['c', c, 'mol/L']],
    right: (c) => `−log(${c})`,
    mistakes: (c) => [
      ['Forgot the minus', `log(${c})`],
      ['Took the wrong logarithm (ln)', `−ln(${c})`, -Math.log(c)],
      ['Took the concentration as the pH', `${c}`],
    ],
  },
  {
    id: 'steady', asked: 's', sets: [[72, 5], [54, 8], [36, 12]],
    story: (v, t) => `A car drives at a steady ${v} km/h for ${t} s. How far does it get?`,
    given: (v, t) => [['v', v, 'km/h'], ['t', t, 's']],
    right: (v, t) => `${v / 3.6}·${t}`,
    mistakes: (v, t) => [
      ['Left the speed in km/h', `${v}·${t}`],
      ['Multiplied by 3.6 instead of dividing', `${v}·3.6·${t}`],
      ['Divided by the time', `${v / 3.6} / ${t}`],
    ],
  },
  {
    id: 'accelerate', asked: 's', sets: [[4, 5], [3, 6], [2, 8]],
    story: (a, t) => `A car starts from a standstill and speeds up with ${a} m/s² for ${t} s. How far does it get?`,
    given: (a, t) => [['a', a, 'm/s²'], ['t', t, 's']],
    right: (a, t) => `½·${a}·${t}²`,
    mistakes: (a, t) => [
      ['Forgot the ½', `${a}·${t}²`],
      ['Forgot to square the time', `½·${a}·${t}`],
      ['Only multiplied acceleration and time', `${a}·${t}`],
    ],
  },
  {
    id: 'throw', asked: 'd', sets: [[20], [14], [25]],
    story: (v) => `A ball is thrown at an angle of 45° with ${v} m/s. How far does it fly, if air does not slow it down?`,
    given: (v) => [['v', v, 'm/s'], ['w', 45, '°']],
    right: (v) => `${v}²·sin(2·45°) / 9.81`,
    mistakes: (v) => [
      ['Forgot to square the speed', `${v}·sin(2·45°) / 9.81`],
      ['Forgot to double the angle', `${v}²·sin(45°) / 9.81`],
      ['Multiplied by gravity instead of dividing', `${v}²·sin(2·45°)·9.81`],
    ],
  },
]

export const kindCount = kinds.length

/** Small, repeatable random numbers. The same seed always gives the same case. */
function dice(seed: number) {
  let state = (seed * 2654435761 + 1013904223) >>> 0
  return (n: number) => {
    state = Math.imul(state ^ (state >>> 15), 2246822519) >>> 0
    state = (state + 0x6d2b79f5) >>> 0
    return ((state ^ (state >>> 13)) >>> 0) % n
  }
}

function build(kind: Kind, numbers: number[], seed: number, culprit: number): DetectiveCase {
  const given: Given[] = kind.given(...numbers).map(([symbol, value, unit]) => ({ symbol, value, unit }))
  const setup = setUp({ template: kind.id, given, asked: kind.asked })!
  const make = (label: string, line: string, value?: number): Mistake => ({ label, line, value: value ?? evaluate(line, {})! })
  return {
    seed,
    story: kind.story(...numbers),
    setup,
    right: make('', kind.right(...numbers)),
    mistakes: kind.mistakes(...numbers).map((m) => make(...m)),
    culprit,
    symbol: kind.asked,
    unit: kind.unit ?? setup.asked.unit,
  }
}

/** A case in which somebody made exactly one mistake. Neighbouring seeds give different kinds of problems. */
export function caseFor(seed: number): DetectiveCase {
  const roll = dice(seed)
  const kind = kinds[seed % kinds.length]
  const numbers = kind.sets[roll(kind.sets.length)]
  return build(kind, numbers, seed, roll(kind.mistakes(...numbers).length))
}

/** Ready problems for a class, by a name that also fits into a link. */
export const classProblems = kinds.flatMap((k) => k.sets.map((_, i) => `${k.id}-${i}`))
export function problemFor(name: string): DetectiveCase | null {
  const [id, set] = name.split('-')
  const kind = kinds.find((k) => k.id === id)
  const numbers = kind?.sets[Number(set)]
  return kind && numbers ? build(kind, numbers, 0, 0) : null
}

export const allCases = () => kinds.flatMap((k) => k.sets.flatMap((n) => k.mistakes(...n).map((_, i) => build(k, n, 0, i))))
/** In the unit the scene calculates with. */
export const played = (c: DetectiveCase, m: Mistake) => convert(m.value, c.unit, c.setup.asked.unit)!
