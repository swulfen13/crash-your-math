// The server function reads this file too, so imports need the .js ending.
import { atomKind, MAX_PROTONS } from '../library/atoms.js'
import { bondKinds, rightPairs, type BondKind } from '../library/bonds.js'
import { chargeMark, findIon, ionLabel, type Ion } from '../library/ions.js'
import { atomsIn, moleculeOf, type Molecule } from '../library/molecules.js'
import { reactions } from '../library/reactions.js'
import { balance } from './balance.js'

export type Env = Record<string, number>
export type MistakeKind = 'missing' | 'sign' | 'factor_two' | 'square' | 'root' | 'unit' | 'decimal' | 'formula' | 'substitution' | 'arithmetic'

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
  scene: 'road' | 'kick' | 'height' | 'volume' | 'load' | 'lamp'
  /** Default part from the library. */
  part: string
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

export interface ReactionTask extends TaskBase {
  kind: 'reaction'
  reactants: Molecule[]
  products: Molecule[]
  /** Smallest numbers that balance it, if there are any. Never shown before the student asks. */
  balanced: number[] | null
}

/** Build one atom or ion from its particles. */
export interface AtomTask extends TaskBase {
  kind: 'atom'
  protons: number
  /** Mass number. */
  mass: number
  charge: number
}
/** Put ions together so that the charges cancel out. */
export interface SaltTask extends TaskBase {
  kind: 'salt'
  cation: Ion
  anion: Ion
}
/** Metal atoms pass electrons to the ions of another metal. */
export interface MetalTask extends TaskBase {
  kind: 'metal'
  /** The ion the metal atoms turn into. */
  metal: Ion
  ion: Ion
}

/** Share electron pairs until every atom has enough around it. */
export interface BondTask extends TaskBase {
  kind: 'bond'
  bond: BondKind
}

/** Tasks answered with whole numbers. */
export type CountTask = ReactionTask | AtomTask | SaltTask | MetalTask | BondTask
export type Task = NumericTask | CountTask

export const MAX_COEFFICIENT = 20
/** One number the student fills in. */
export interface Term {
  label: string
  name: string
  /** Sign in front of it. */
  sep: string
  min: number
  max: number
}

export function termsOf(task: CountTask): Term[] {
  const one = { sep: '', min: 1, max: MAX_COEFFICIENT }
  const sub = (f: string) => f.replace(/\d/g, (d) => '₀₁₂₃₄₅₆₇₈₉'[Number(d)])
  switch (task.kind) {
    case 'reaction':
      return [...task.reactants, ...task.products].map((m, i) => ({ ...one, label: sub(m.formula), name: m.formula, sep: i === 0 ? '' : i === task.reactants.length ? '→' : '+' }))
    case 'atom':
      return [
        { ...one, label: 'protons', name: 'protons', max: MAX_PROTONS },
        { ...one, label: 'neutrons', name: 'neutrons', min: 0, max: 30 },
        { ...one, label: 'electrons', name: 'electrons', min: 0, max: 20 },
      ]
    case 'bond':
      return [
        { ...one, label: 'bonding pairs', name: 'bonding pairs', max: 12 },
        { ...one, label: 'lone pairs', name: 'lone pairs', min: 0, max: 16 },
      ]
    case 'salt':
      return [task.cation, task.anion].map((i) => ({ ...one, label: ionLabel(i), name: ionLabel(i) }))
    case 'metal':
      return [
        { ...one, label: task.metal.formula, name: `${task.metal.name} atoms` },
        { ...one, label: ionLabel(task.ion), name: `${task.ion.name} ions`, sep: '+' },
      ]
  }
}

const motion = (v0: number, t: number): Env => ({ v0, t, a: -v0 / t, s: (v0 * t) / 2 })
const kick = (g: number, v: number): Env => ({ g, v, d: v ** 2 / g })
const rise = (v0: number, g: number, t: number): Env => ({ v0, g, t, h: v0 * t + (g * t ** 2) / 2 })
const dissolve = (n: number, c: number): Env => ({ n, c, V: n / c })

const TERM = /^(\d{0,3})\s*((?:[A-Z][a-z]?\d*|\(|\)\d*)+)\s*(?:\((?:s|l|g|aq)\))?$/
const plainFormula = (text: string) => text.replace(/[₀-₉]/g, (d) => String('₀₁₂₃₄₅₆₇₈₉'.indexOf(d))).replace(/→|⟶|⇌|=>|-->/g, '->').replace(/↑|↓/g, '')

/** Reads one line such as "2 H2 + O2 -> 2 H2O", with any formula of known elements. */
export function parseEquation(line: string): { reactants: Molecule[]; products: Molecule[]; counts: number[] } | null {
  const sides = plainFormula(line).replace(/^[^:]*:/, '').split('->')
  if (sides.length !== 2) return null
  const read = sides.map((side) =>
    side.split('+').map((term) => {
      const m = TERM.exec(term.trim())
      const molecule = m && moleculeOf(m[2])
      return molecule ? { molecule, count: m[1] === '' ? 1 : Number(m[1]) } : null
    }),
  )
  const [left, right] = read.map((side) => side.filter((x) => x !== null))
  if (left.length !== read[0].length || right.length !== read[1].length) return null
  return { reactants: left.map((x) => x.molecule), products: right.map((x) => x.molecule), counts: [...left, ...right].map((x) => x.count) }
}

export function reactionOf(reactants: Molecule[], products: Molecule[], id = 'equation', title = 'Your equation', story = ''): ReactionTask {
  const count = (list: Molecule[]) => list.map((m) => atomsIn(m.formula)!)
  const balanced = balance(count(reactants), count(products))
  const term = (m: Molecule, i: number) => `${balanced![i] === 1 ? '' : `${balanced![i]}\\,`}\\mathrm{${m.formula.replace(/(\d+)/g, '_{$1}')}}`
  const solution = balanced
    ? [`$${reactants.map(term).join(' + ')} \\rightarrow ${products.map((m, i) => term(m, reactants.length + i)).join(' + ')}$`]
    : ['No single set of numbers balances this equation. Check that all formulas are right and that nothing is missing.']
  return { kind: 'reaction', id, topic: 'Reactions', title, story, given: [], solution, reactants, products, balanced }
}

const texIon = (i: Ion) => `\\mathrm{${i.formula.replace(/(\d+)/g, '_$1')}}^{${Math.abs(i.charge) === 1 ? '' : Math.abs(i.charge)}${i.charge > 0 ? '+' : '-'}}`
const times = (n: number) => (n === 1 ? '' : `${n}\\,`)
function smallest(a: number, b: number): [number, number] {
  let n = 1
  while ((n * a) % b) n++
  return [n, (n * a) / b]
}

export function atomTask(protons: number, mass = atomKind(protons).mass, charge = 0, id = 'atom'): AtomTask {
  const { symbol, name } = atomKind(protons)
  const label = symbol + chargeMark(charge)
  return {
    kind: 'atom',
    id,
    topic: 'Atoms',
    title: charge ? `Build the ion ${label}` : `Build a ${name} atom`,
    story: `How many protons, neutrons and electrons does ${charge ? label : `a neutral ${name} atom`} have?`,
    given: [`Atomic number ${protons}`, `Mass number ${mass}`],
    solution: [`Protons: the atomic number, ${protons}.`, `Neutrons: ${mass} − ${protons} = ${mass - protons}.`, `Electrons: ${protons}${charge ? ` ${charge > 0 ? '−' : '+'} ${Math.abs(charge)} = ${protons - charge}, because of the charge` : ', as many as protons'}.`],
    protons,
    mass,
    charge,
  }
}

export function saltTask(cation: Ion, anion: Ion, id = 'salt-ions'): SaltTask {
  const [a, b] = smallest(cation.charge, -anion.charge)
  const part = (i: Ion, n: number) => {
    const f = i.formula.replace(/(\d+)/g, '_$1')
    return n === 1 ? f : `${i.group ? `(${f})` : f}_${n}`
  }
  return {
    kind: 'salt',
    id,
    topic: 'Ions',
    title: `Make ${cation.name} ${anion.name}`,
    story: `A salt is neutral: its plus and minus charges cancel out. How many ${ionLabel(cation)} and ${ionLabel(anion)} ions does the smallest unit have?`,
    given: [],
    solution: [`$${a} \\cdot ${cation.charge} = ${b} \\cdot ${-anion.charge}$`, `$\\mathrm{${part(cation, a)}${part(anion, b)}}$`],
    cation,
    anion,
  }
}

export function metalTask(metal: Ion, ion: Ion, id = 'metals', story = ''): MetalTask {
  const [a, b] = smallest(metal.charge, ion.charge)
  return {
    kind: 'metal',
    id,
    topic: 'Metals',
    title: `${metal.name[0].toUpperCase()}${metal.name.slice(1)} meets ${ion.name}`,
    story: `${story}${metal.name[0].toUpperCase()}${metal.name.slice(1)} atoms become ${ionLabel(metal)} and give electrons away. Each ${ionLabel(ion)} ion takes electrons and becomes metal. How many of each, so that no electron is left over?`,
    given: [],
    solution: [`$${times(a)}\\mathrm{${metal.formula}} + ${times(b)}${texIon(ion)} \\rightarrow ${times(a)}${texIon(metal)} + ${times(b)}\\mathrm{${ion.formula}}$`, `${a * metal.charge} electrons are given and ${a * metal.charge} are taken.`],
    metal,
    ion,
  }
}

const sub = (f: string) => f.replace(/\d/g, (d) => '₀₁₂₃₄₅₆₇₈₉'[Number(d)])
export function bondTask(bond: BondKind, id = 'bond'): BondTask {
  const { electrons, bonding, lone } = rightPairs(bond)
  const many = (n: number, word: string) => `${n} ${word} pair${n === 1 ? '' : 's'}`
  return {
    kind: 'bond',
    id,
    topic: 'Bonds',
    title: `Hold ${bond.name} together`,
    story: `Atoms in ${sub(bond.formula)} share pairs of electrons. How many bonding pairs and how many lone pairs does the molecule have in total?`,
    given: [],
    solution: [
      `The atoms bring ${electrons} outer electrons, so there are ${electrons / 2} pairs.`,
      `Every atom wants 8 electrons around it, hydrogen only 2. That needs ${many(bonding, 'bonding')}.`,
      `${electrons / 2} − ${bonding} = ${lone}, so ${many(lone, 'lone')} ${lone === 1 ? 'is' : 'are'} left.`,
    ],
    bond,
  }
}

export const tasks: Task[] = [
  {
    kind: 'numeric',
    scene: 'road',
    id: 'distance',
    part: 'car',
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
    part: 'truck',
    topic: 'Braking',
    title: 'How hard must it brake?',
    story: 'A truck has to stop exactly at the line. Which acceleration does it need? Forward is positive.',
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
    signHint: 'A positive acceleration makes things faster in the direction they move. Which way does braking push?',
  },
  {
    kind: 'numeric',
    scene: 'kick',
    id: 'kick',
    part: 'football',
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
    part: 'basketball',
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
  ...reactions.map((r) => {
    const { reactants, products } = parseEquation(r.equation)!
    return reactionOf(reactants, products, r.id, r.title, `${r.story} Balance the equation. No atom may get lost.`)
  }),
  {
    kind: 'numeric',
    scene: 'volume',
    id: 'volume',
    part: 'beaker',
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
  {
    kind: 'numeric',
    scene: 'volume',
    id: 'acid',
    part: 'flask',
    topic: 'Solutions',
    title: 'Measure the acid',
    story: 'An experiment needs 0.1 mol of hydrochloric acid. How much of the diluted acid goes into the flask?',
    given: ['$n = 0.1\\ \\mathrm{mol}$', '$c = 0.5\\ \\mathrm{mol/L}$'],
    solution: ['$V = \\frac{n}{c}$', '$V = \\frac{0.1}{0.5}\\ \\mathrm{L}$', '$V = 0.2\\ \\mathrm{L} = 200\\ \\mathrm{mL}$'],
    target: 'V',
    targetName: 'Volume',
    letters: ['n', 'c', 'V'],
    aliases: { v: 'V' },
    units: [{ label: 'L', toSi: 1 }, { label: 'mL', toSi: 0.001 }],
    known: dissolve(0.1, 0.5),
    samples: [dissolve(3, 7), dissolve(0.2, 11)],
    twins: [{ value: 5, kind: 'formula' }, { value: 0.05, kind: 'formula' }],
    signHint: 'Can a volume be less than nothing?',
  },
  atomTask(6, 12, 0, 'carbon'),
  atomTask(11, 23, 1, 'sodium-ion'),
  atomTask(12, 24, 2, 'magnesium-ion'),
  atomTask(17, 35, -1, 'chloride'),
  atomTask(8, 16, -2, 'oxide'),
  ...(['H2O', 'NH3', 'CO2', 'N2', 'O2', 'CH4'] as const).map((f) => {
    const bond = bondKinds.find((b) => b.formula === f)!
    return bondTask(bond, `bond-${bond.name.replace(' ', '-')}`)
  }),
  saltTask(findIon('Mg', 2), findIon('Cl', -1), 'magnesium-chloride'),
  saltTask(findIon('Al', 3), findIon('O', -2), 'aluminium-oxide'),
  saltTask(findIon('Na', 1), findIon('S', -2), 'sodium-sulfide'),
  saltTask(findIon('Ca', 2), findIon('NO3', -1), 'calcium-nitrate'),
  metalTask(findIon('Cu', 2), findIon('Ag', 1), 'copper-silver', 'A copper wire hangs in a silver solution. '),
  metalTask(findIon('Al', 3), findIon('Cu', 2), 'aluminium-copper', 'Aluminium foil lies in a copper solution. '),
  metalTask(findIon('Al', 3), findIon('Ag', 1), 'aluminium-silver', 'Aluminium can turn tarnished silver back into metal. '),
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
