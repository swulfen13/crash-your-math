import type { Reading } from './reading'
import { tasks, termsOf } from './tasks'

const sure = (text: string) => ({ text, sure: true })
const numeric = (formula: string, substitution: string, result: string, unit: string): Reading => ({
  formula: sure(formula), substitution: sure(substitution), result: sure(result), unit: sure(unit), other: [],
})

/** Example sheets with a typical mistake and a stored reading. They work without an API key. */
export const samples: Record<string, Reading> = {
  // The most common mistake: writing the formulas down and forgetting the numbers.
  ...Object.fromEntries(tasks.flatMap((t) => (t.kind === 'reaction' ? [[t.id, { coefficients: termsOf(t).map(() => sure('1')) }]] : []))),
  distance: numeric('s = v0²/(2a)', '20²/(2·(−5))', '−40', 'm'),
  acceleration: numeric('a = v0²/(2s)', '20²/(2·40)', '5', 'm/s²'),
  kick: numeric('v = √(g·d)', '√(10·40)', '72', 'm/s'),
  height: numeric('h = v0·t + ½·g·t²', '15·2 + ½·10·2²', '50', 'm'),
  volume: numeric('V = n/c', '0.5/2', '2.5', 'L'),
  acid: numeric('V = c/n', '0.5/0.1', '5', 'L'),
  'bond-water': { coefficients: ['2', '1'].map(sure) },
  'bond-ammonia': { coefficients: ['3', '0'].map(sure) },
  'bond-carbon-dioxide': { coefficients: ['2', '6'].map(sure) },
  'bond-nitrogen': { coefficients: ['1', '4'].map(sure) },
  'bond-oxygen': { coefficients: ['1', '5'].map(sure) },
  'bond-methane': { coefficients: ['4', '4'].map(sure) },
  carbon: { coefficients: ['6', '12', '6'].map(sure) },
  'sodium-ion': { coefficients: ['11', '12', '12'].map(sure) },
  'magnesium-ion': { coefficients: ['14', '12', '12'].map(sure) },
  chloride: { coefficients: ['17', '18', '16'].map(sure) },
  oxide: { coefficients: ['8', '16', '10'].map(sure) },
  'magnesium-chloride': { coefficients: ['1', '1'].map(sure) },
  'aluminium-oxide': { coefficients: ['3', '2'].map(sure) },
  'sodium-sulfide': { coefficients: ['1', '1'].map(sure) },
  'calcium-nitrate': { coefficients: ['2', '1'].map(sure) },
  'copper-silver': { coefficients: ['1', '1'].map(sure) },
  'aluminium-copper': { coefficients: ['1', '1'].map(sure) },
  'aluminium-silver': { coefficients: ['3', '1'].map(sure) },
}
