// No imports here: the server function reads this file too.
export interface Ion {
  /** Formula without charge, such as Mg or NO3. */
  formula: string
  charge: number
  name: string
  /** German name in compounds, for reading notes. */
  de: string
  /** Element that gives the colour. */
  element: string
  /** Several atoms that stay together need brackets in a salt. */
  group?: boolean
}

const ion = (formula: string, charge: number, name: string, de: string, element = formula, group = false): Ion => ({ formula, charge, name, de, element, group })

export const cations: Ion[] = [
  ion('Li', 1, 'lithium', 'lithium'),
  ion('Na', 1, 'sodium', 'natrium'),
  ion('K', 1, 'potassium', 'kalium'),
  ion('Ag', 1, 'silver', 'silber'),
  ion('NH4', 1, 'ammonium', 'ammonium', 'N', true),
  ion('Mg', 2, 'magnesium', 'magnesium'),
  ion('Ca', 2, 'calcium', 'calcium'),
  ion('Ba', 2, 'barium', 'barium'),
  ion('Zn', 2, 'zinc', 'zink'),
  ion('Pb', 2, 'lead', 'blei'),
  ion('Cu', 2, 'copper', 'kupfer'),
  ion('Fe', 2, 'iron', 'eisen'),
  ion('Fe', 3, 'iron', 'eisen'),
  ion('Al', 3, 'aluminium', 'aluminium'),
]
export const anions: Ion[] = [
  ion('F', -1, 'fluoride', 'fluorid'),
  ion('Cl', -1, 'chloride', 'chlorid'),
  ion('Br', -1, 'bromide', 'bromid'),
  ion('I', -1, 'iodide', 'iodid'),
  ion('OH', -1, 'hydroxide', 'hydroxid', 'O', true),
  ion('HCO3', -1, 'hydrogen carbonate', 'hydrogencarbonat', 'C', true),
  ion('NO3', -1, 'nitrate', 'nitrat', 'N', true),
  ion('O', -2, 'oxide', 'oxid'),
  ion('S', -2, 'sulfide', 'sulfid'),
  ion('SO4', -2, 'sulfate', 'sulfat', 'S', true),
  ion('CO3', -2, 'carbonate', 'carbonat', 'C', true),
  ion('PO4', -3, 'phosphate', 'phosphat', 'P', true),
]

/** Metals from the one that gives electrons most easily to the one that holds them best. */
export const activity = ['Mg', 'Al', 'Zn', 'Fe', 'Cu', 'Ag']

export function findIon(formula: string, charge: number): Ion {
  const found = [...cations, ...anions].find((i) => i.formula === formula && i.charge === charge)
  if (!found) throw new Error(`no ion ${formula} ${charge}`)
  return found
}

const raise = (n: number) => [...String(n)].map((d) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[Number(d)]).join('')
/** 2 becomes ²⁺, -1 becomes ⁻, 0 becomes nothing. */
export const chargeMark = (charge: number) => (charge === 0 ? '' : `${Math.abs(charge) === 1 ? '' : raise(Math.abs(charge))}${charge > 0 ? '⁺' : '⁻'}`)
export const ionLabel = (i: Pick<Ion, 'formula' | 'charge'>) => i.formula.replace(/\d/g, (d) => '₀₁₂₃₄₅₆₇₈₉'[Number(d)]) + chargeMark(i.charge)
