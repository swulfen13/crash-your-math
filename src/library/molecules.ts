// The server function reads this file too, so imports need the .js ending.
import { elements } from './elements.js'

export interface Molecule {
  formula: string
  /** One entry per atom, with its place in the drawing in atom radii. */
  atoms: { element: string; dx: number; dy: number }[]
}

const molecule = (formula: string, ...atoms: [string, number, number][]): Molecule => ({
  formula,
  atoms: atoms.map(([element, dx, dy]) => ({ element, dx, dy })),
})
const pair = (formula: string, a: string, b: string) => molecule(formula, [a, -0.95, 0], [b, 0.95, 0])

/** Drawings placed by hand. Every other formula gets its places from `moleculeOf`. */
export const molecules: Record<string, Molecule> = {
  H2: pair('H2', 'H', 'H'),
  O2: pair('O2', 'O', 'O'),
  N2: pair('N2', 'N', 'N'),
  Cl2: pair('Cl2', 'Cl', 'Cl'),
  H2O: molecule('H2O', ['O', 0, -0.4], ['H', -1.3, 0.8], ['H', 1.3, 0.8]),
  CO2: molecule('CO2', ['C', 0, 0], ['O', -1.7, 0], ['O', 1.7, 0]),
  CH4: molecule('CH4', ['C', 0, 0], ['H', -1.2, -1.2], ['H', 1.2, -1.2], ['H', -1.2, 1.2], ['H', 1.2, 1.2]),
  NH3: molecule('NH3', ['N', 0, -0.4], ['H', -1.4, 0.5], ['H', 1.4, 0.5], ['H', 0, 1.3]),
  Na: molecule('Na', ['Na', 0, 0]),
  Mg: molecule('Mg', ['Mg', 0, 0]),
  Fe: molecule('Fe', ['Fe', 0, 0]),
  NaCl: pair('NaCl', 'Na', 'Cl'),
  MgO: pair('MgO', 'Mg', 'O'),
  Fe2O3: molecule('Fe2O3', ['Fe', -1, -0.7], ['Fe', 1, -0.7], ['O', -1.9, 0.9], ['O', 0, 0.9], ['O', 1.9, 0.9]),
  CO: pair('CO', 'C', 'O'),
  HCl: pair('HCl', 'H', 'Cl'),
  H2O2: molecule('H2O2', ['O', -0.95, 0], ['O', 0.95, 0], ['H', -1.8, 1.2], ['H', 1.8, -1.2]),
}

/** Atoms in a formula such as Ca(NO3)2. Null when it is not a formula of elements we know. */
export function atomsIn(formula: string): Record<string, number> | null {
  const stack: Record<string, number>[] = [{}]
  let rest = formula
  while (rest) {
    const m = /^(?:([A-Z][a-z]?)(\d*)|(\()|\)(\d*))/.exec(rest)
    if (!m) return null
    rest = rest.slice(m[0].length)
    if (m[1]) {
      if (!(m[1] in elements) || m[2] === '0') return null
      stack.at(-1)![m[1]] = (stack.at(-1)![m[1]] ?? 0) + Number(m[2] || 1)
    } else if (m[3]) stack.push({})
    else {
      const group = stack.pop()!
      if (!stack.length) return null
      for (const [e, n] of Object.entries(group)) stack.at(-1)![e] = (stack.at(-1)![e] ?? 0) + n * Number(m[4] || 1)
    }
  }
  return stack.length === 1 && Object.keys(stack[0]).length ? stack[0] : null
}

const MAX_ATOMS = 30

/** Any formula as a drawing: by hand if we have it, otherwise packed around the middle with hydrogen outside. */
export function moleculeOf(formula: string): Molecule | null {
  if (Object.hasOwn(molecules, formula)) return molecules[formula]
  const atoms = atomsIn(formula)
  if (!atoms) return null
  const weight = (e: string) => (e === 'H' ? 2 : e === 'O' ? 1 : 0)
  const list = Object.entries(atoms).sort(([a], [b]) => weight(a) - weight(b)).flatMap(([e, n]) => Array<string>(Math.min(n, MAX_ATOMS + 1)).fill(e))
  if (list.length > MAX_ATOMS) return null
  if (list.length === 1) return molecule(formula, [list[0], 0, 0])
  if (list.length === 2) return pair(formula, list[0], list[1])
  const golden = Math.PI * (3 - Math.sqrt(5))
  return molecule(formula, ...list.map((e, i): [string, number, number] => [e, 1.25 * Math.sqrt(i + 0.3) * Math.cos(i * golden), 1.25 * Math.sqrt(i + 0.3) * Math.sin(i * golden)]))
}
