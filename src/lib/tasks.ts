// No imports here: the server function reads this file too.
export type Env = Record<string, number>
export type MistakeKind = 'sign' | 'factor_two' | 'square' | 'root' | 'unit' | 'decimal' | 'formula' | 'substitution' | 'arithmetic'

export interface Unit {
  label: string
  /** Multiply by this to get SI (litres for volumes). */
  toSi: number
}

interface TaskBase {
  id: string
  topic: string
  title: string
  story: string
  given: string[]
  /** Shown only when the student asks for it. */
  solution: string[]
}

export interface NumericTask extends TaskBase {
  kind: 'numeric'
  scene: 'road' | 'kick' | 'height' | 'volume'
  target: string
  targetName: string
  /** Letters the student may use. */
  letters: string[]
  /** Other letters people use for the same thing. */
  aliases: Record<string, string>
  units: Unit[]
  known: Env
  /** Other consistent sets of numbers, so a formula cannot pass by coincidence. */
  samples: Env[]
  /** Given as negative, but often used as a plain size. */
  sizeLetter?: string
  /** Wrong values with a known cause. */
  twins: { value: number; kind: MistakeKind }[]
  /** Factor that appears when a square is forgotten. */
  squareRatio?: number
  signHint: string
}

export interface Molecule {
  formula: string
  /** One entry per atom, with its place in the drawing in atom radii. */
  atoms: { element: string; dx: number; dy: number }[]
}

export interface ReactionTask extends TaskBase {
  kind: 'reaction'
  reactants: Molecule[]
  products: Molecule[]
}

export type Task = NumericTask | ReactionTask

const motion = (v0: number, t: number): Env => ({ v0, t, a: -v0 / t, s: (v0 * t) / 2 })
const kick = (g: number, v: number): Env => ({ g, v, d: v ** 2 / g })
const rise = (v0: number, g: number, t: number): Env => ({ v0, g, t, h: v0 * t + (g * t ** 2) / 2 })
const dissolve = (n: number, c: number): Env => ({ n, c, V: n / c })

const molecule = (formula: string, ...atoms: [string, number, number][]): Molecule => ({
  formula,
  atoms: atoms.map(([element, dx, dy]) => ({ element, dx, dy })),
})
const H2 = molecule('H2', ['H', -0.9, 0], ['H', 0.9, 0])
const O2 = molecule('O2', ['O', -0.9, 0], ['O', 0.9, 0])
const H2O = molecule('H2O', ['O', 0, -0.4], ['H', -1.3, 0.8], ['H', 1.3, 0.8])
const CH4 = molecule('CH4', ['C', 0, 0], ['H', -1.2, -1.2], ['H', 1.2, -1.2], ['H', -1.2, 1.2], ['H', 1.2, 1.2])
const CO2 = molecule('CO2', ['C', 0, 0], ['O', -1.7, 0], ['O', 1.7, 0])

export const tasks: Task[] = [
  {
    kind: 'numeric',
    scene: 'road',
    id: 'distance',
    topic: 'Braking',
    title: 'How far does it roll?',
    story: 'A car brakes evenly and comes to a stop exactly at the line. How far away is the line?',
    given: ['$v_0 = 20\\ \\mathrm{m/s}$', '$a = -5\\ \\mathrm{m/s^2}$'],
    solution: ['$s = -\\frac{v_0^2}{2a}$', '$s = -\\frac{20^2}{2 \\cdot (-5)}\\ \\mathrm{m}$', '$s = 40\\ \\mathrm{m}$'],
    target: 's',
    targetName: 'Braking distance',
    letters: ['v0', 'a', 's'],
    aliases: { d: 's', x: 's' },
    units: [{ label: 'm', toSi: 1 }, { label: 'cm', toSi: 0.01 }, { label: 'km', toSi: 1000 }],
    known: motion(20, 4),
    samples: [motion(7, 3), motion(13, 11)],
    sizeLetter: 'a',
    twins: [],
    squareRatio: 20,
    signHint: 'The car slows down, so a is negative. The road ahead of the car is positive. What do the signs in your line do together?',
  },
  {
    kind: 'numeric',
    scene: 'road',
    id: 'acceleration',
    topic: 'Braking',
    title: 'How hard must it brake?',
    story: 'A car has to stop exactly at the line. Which acceleration does it need? Forward is positive.',
    given: ['$v_0 = 20\\ \\mathrm{m/s}$', '$s = 40\\ \\mathrm{m}$'],
    solution: ['$a = -\\frac{v_0^2}{2s}$', '$a = -\\frac{20^2}{2 \\cdot 40}\\ \\mathrm{m/s^2}$', '$a = -5\\ \\mathrm{m/s^2}$'],
    target: 'a',
    targetName: 'Acceleration',
    letters: ['v0', 's', 'a'],
    aliases: { d: 's', x: 's' },
    units: [{ label: 'm/s²', toSi: 1 }, { label: 'km/h²', toSi: 1000 / 3600 ** 2 }],
    known: motion(20, 4),
    samples: [motion(7, 3), motion(13, 11)],
    twins: [],
    squareRatio: 20,
    signHint: 'A positive acceleration makes the car faster in the direction it drives. Which way does braking push?',
  },
  {
    kind: 'numeric',
    scene: 'kick',
    id: 'kick',
    topic: 'Throwing',
    title: 'Hit the goal',
    story: 'You kick a ball at 45°. It should land exactly at the goal. How fast must it leave your foot? At 45° it flies as far as v² divided by g.',
    given: ['$d = 40\\ \\mathrm{m}$', '$g = 10\\ \\mathrm{m/s^2}$'],
    solution: ['$v = \\sqrt{g \\cdot d}$', '$v = \\sqrt{10 \\cdot 40}\\ \\mathrm{m/s}$', '$v = 20\\ \\mathrm{m/s} = 72\\ \\mathrm{km/h}$'],
    target: 'v',
    targetName: 'Kick speed',
    letters: ['g', 'd', 'v'],
    aliases: { v0: 'v', s: 'd', x: 'd' },
    units: [{ label: 'm/s', toSi: 1 }, { label: 'km/h', toSi: 1 / 3.6 }],
    known: kick(10, 20),
    samples: [kick(3, 7), kick(9.81, 13)],
    twins: [{ value: 400, kind: 'root' }],
    signHint: 'The goal is in front of you. What would a negative speed mean for the ball?',
  },
  {
    kind: 'numeric',
    scene: 'height',
    id: 'height',
    topic: 'Throwing',
    title: 'Catch it on the balcony',
    story: 'You throw a ball straight up. A friend on a balcony catches it after exactly 2 seconds. How high above your hand is the balcony? Up is positive.',
    given: ['$v_0 = 15\\ \\mathrm{m/s}$', '$g = -10\\ \\mathrm{m/s^2}$', '$t = 2\\ \\mathrm{s}$'],
    solution: ['$h = v_0 t + \\frac{1}{2} g t^2$', '$h = 15 \\cdot 2 + \\frac{1}{2} \\cdot (-10) \\cdot 2^2\\ \\mathrm{m}$', '$h = 10\\ \\mathrm{m}$'],
    target: 'h',
    targetName: 'Height',
    letters: ['v0', 'g', 't', 'h'],
    aliases: { y: 'h', s: 'h' },
    units: [{ label: 'm', toSi: 1 }, { label: 'cm', toSi: 0.01 }],
    known: rise(15, -10, 2),
    samples: [rise(7, -3, 1.5), rise(13, -2, 5)],
    sizeLetter: 'g',
    twins: [{ value: 50, kind: 'sign' }, { value: 20, kind: 'square' }, { value: -10, kind: 'factor_two' }],
    signHint: 'Gravity pulls the ball down. Should its part of the formula add height or take height away?',
  },
  {
    kind: 'reaction',
    id: 'water',
    topic: 'Reactions',
    title: 'Make water',
    story: 'Hydrogen burns with oxygen and becomes water. Balance the equation. No atom may get lost.',
    given: [],
    solution: ['$2\\,\\mathrm{H_2} + 1\\,\\mathrm{O_2} \\rightarrow 2\\,\\mathrm{H_2O}$'],
    reactants: [H2, O2],
    products: [H2O],
  },
  {
    kind: 'reaction',
    id: 'methane',
    topic: 'Reactions',
    title: 'Burn natural gas',
    story: 'Methane burns with oxygen and becomes carbon dioxide and water. Balance the equation.',
    given: [],
    solution: ['$1\\,\\mathrm{CH_4} + 2\\,\\mathrm{O_2} \\rightarrow 1\\,\\mathrm{CO_2} + 2\\,\\mathrm{H_2O}$'],
    reactants: [CH4, O2],
    products: [CO2, H2O],
  },
  {
    kind: 'numeric',
    scene: 'volume',
    id: 'volume',
    topic: 'Solutions',
    title: 'Fill the beaker',
    story: 'You need 0.5 mol of salt and have a salt solution. How much of the solution do you pour?',
    given: ['$n = 0.5\\ \\mathrm{mol}$', '$c = 2\\ \\mathrm{mol/L}$'],
    solution: ['$V = \\frac{n}{c}$', '$V = \\frac{0.5}{2}\\ \\mathrm{L}$', '$V = 0.25\\ \\mathrm{L} = 250\\ \\mathrm{mL}$'],
    target: 'V',
    targetName: 'Volume',
    letters: ['n', 'c', 'V'],
    aliases: { v: 'V' },
    units: [{ label: 'L', toSi: 1 }, { label: 'mL', toSi: 0.001 }],
    known: dissolve(0.5, 2),
    samples: [dissolve(3, 7), dissolve(0.2, 11)],
    twins: [{ value: 4, kind: 'formula' }, { value: 1, kind: 'formula' }],
    signHint: 'Can a volume be less than nothing?',
  },
]

export const truthOf = (task: NumericTask): number => task.known[task.target]

export function findTask(id: unknown): Task | undefined {
  return tasks.find((t) => t.id === id)
}
export function numericTask(id: string): NumericTask {
  const task = findTask(id)
  if (task?.kind !== 'numeric') throw new Error(`no numeric task ${id}`)
  return task
}
export function reactionTask(id: string): ReactionTask {
  const task = findTask(id)
  if (task?.kind !== 'reaction') throw new Error(`no reaction task ${id}`)
  return task
}
