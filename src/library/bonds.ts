// No imports here: the server function reads this file too.
/** Electrons in the outer shell of a single atom. */
export const outerElectrons: Record<string, number> = { H: 1, C: 4, N: 5, O: 6, F: 7, Si: 4, P: 5, S: 6, Cl: 7, Br: 7, I: 7 }
/** Electrons an atom wants around it. */
export const wants = (element: string) => (element === 'H' ? 2 : 8)

export interface BondKind {
  formula: string
  name: string
  center: string
  /** Atoms around the centre, all of the same element. */
  outer: string
  count: number
}
const kind = (formula: string, name: string, center: string, outer: string, count: number): BondKind => ({ formula, name, center, outer, count })

export const bondKinds: BondKind[] = [
  kind('H2O', 'water', 'O', 'H', 2),
  kind('H2', 'hydrogen', 'H', 'H', 1),
  kind('HCl', 'hydrogen chloride', 'Cl', 'H', 1),
  kind('HF', 'hydrogen fluoride', 'F', 'H', 1),
  kind('Cl2', 'chlorine', 'Cl', 'Cl', 1),
  kind('O2', 'oxygen', 'O', 'O', 1),
  kind('N2', 'nitrogen', 'N', 'N', 1),
  kind('H2S', 'hydrogen sulfide', 'S', 'H', 2),
  kind('CO2', 'carbon dioxide', 'C', 'O', 2),
  kind('CS2', 'carbon disulfide', 'C', 'S', 2),
  kind('NH3', 'ammonia', 'N', 'H', 3),
  kind('PH3', 'phosphine', 'P', 'H', 3),
  kind('CH4', 'methane', 'C', 'H', 4),
  kind('CCl4', 'tetrachloromethane', 'C', 'Cl', 4),
]

/** Electrons the atoms bring, and the pairs that give every atom what it wants. */
export function rightPairs(b: BondKind): { electrons: number; bonding: number; lone: number } {
  const electrons = outerElectrons[b.center] + b.count * outerElectrons[b.outer]
  const wanted = wants(b.center) + b.count * wants(b.outer)
  // A shared pair counts for two atoms. So sharing closes exactly the gap.
  const bonding = (wanted - electrons) / 2
  return { electrons, bonding, lone: electrons / 2 - bonding }
}
