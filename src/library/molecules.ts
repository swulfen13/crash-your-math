// No imports here: the server function reads this file too.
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

export const molecules = {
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
}
