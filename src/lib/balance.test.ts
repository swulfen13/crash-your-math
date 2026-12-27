import { describe, expect, it } from 'vitest'
import { atomsIn, moleculeOf } from '../library/molecules'
import { countFeedback, playCounts } from './counts'
import { readNotes } from './notes'
import { parseEquation, reactionOf } from './tasks'

const solve = (equation: string) => {
  const e = parseEquation(equation)!
  return reactionOf(e.reactants, e.products).balanced
}

it.each([
  ['C3H8 + O2 -> CO2 + H2O', [1, 5, 3, 4]],
  ['Fe2O3 + CO → Fe + CO2', [1, 3, 2, 3]],
  ['CO2 + H2O -> C6H12O6 + O2', [6, 6, 1, 6]],
  ['Ca(OH)2 + H3PO4 -> Ca3(PO4)2 + H2O', [3, 2, 1, 6]],
  ['KMnO4 + HCl -> KCl + MnCl2 + H2O + Cl2', [2, 16, 2, 2, 8, 5]],
  ['Na(s) + Cl2(g) -> NaCl(s)', [2, 1, 2]],
])('balances %s', (equation, numbers) => expect(solve(equation)).toEqual(numbers))

it.each(['H2 -> O2', 'H2O -> H2O + O2', 'H2 + O2 -> H2O + H2O2'])('knows that %s has no single answer', (equation) => expect(solve(equation)).toBeNull())

describe('formulas', () => {
  it('counts atoms, also in brackets', () => {
    expect(atomsIn('Ca(NO3)2')).toEqual({ Ca: 1, N: 2, O: 6 })
    for (const bad of ['', 'Xx2', 'H(', 'O)2', 'abc', 'H0']) expect(atomsIn(bad), bad).toBeNull()
  })
  it('draws every formula with the right atoms that do not sit on each other', () => {
    for (const f of ['H2SO4', 'C6H12O6', 'Ca(OH)2', 'CaCO3', 'C2H6O']) {
      const m = moleculeOf(f)!
      expect(m.atoms).toHaveLength(Object.values(atomsIn(f)!).reduce((a, b) => a + b))
      m.atoms.forEach((a, i) => m.atoms.slice(i + 1).forEach((b) => expect(Math.hypot(a.dx - b.dx, a.dy - b.dy), f).toBeGreaterThan(1)))
    }
  })
  it('refuses molecules too big to draw', () => expect(moleculeOf('C60H122')).toBeNull())
})

it('plays any equation from the notes', () => {
  const read = (text: string) => {
    const n = readNotes(text)
    if (n?.type !== 'counts' || !n.counts) throw new Error(text)
    return countFeedback(n.task, playCounts(n.task, n.counts), n.counts)
  }
  expect(read('Kalium in Wasser:\n2 K + 2 H2O → 2 KOH + H2').hints).toEqual([])
  expect(read('K + H2O -> KOH + H2').title).toBe('One hydrogen atom missing.')
  expect(read('H2 -> O2').note).toMatch(/no numbers/)
})
