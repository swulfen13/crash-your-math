import { expect, it } from 'vitest'
import { atomKinds, shells } from '../library/atoms'
import { anions, cations } from '../library/ions'
import { buildAtom, buildSalt, passElectrons } from './charges'
import { atomTask, metalTask, saltTask } from './tasks'
import { findIon } from '../library/ions'

it('fills shells the way the first 20 elements do', () => {
  expect([1, 2, 3, 10, 11, 18, 20].map(shells)).toEqual([[1], [2], [2, 1], [2, 8], [2, 8, 1], [2, 8, 8], [2, 8, 8, 2]])
  expect(atomKinds).toHaveLength(20)
  expect([5, 10, 16, 19].map((i) => atomKinds[i].symbol)).toEqual(['C', 'Na', 'Cl', 'Ca'])
})

it.each([
  [[11, 12, 10], 'as_asked'],
  [[11, 12, 11], 'wrong_charge'],
  [[12, 11, 11], 'other_element'],
  [[11, 11, 10], 'other_isotope'],
])('sodium ion with %j is %s', (counts, outcome) => expect(buildAtom(atomTask(11, 23, 1), counts).outcome).toBe(outcome))

it('the solution of every salt is neutral and uses the smallest numbers', () => {
  for (const c of cations) for (const a of anions) {
    const [left, right] = [...saltTask(c, a).solution[0].matchAll(/(\d+) \\cdot/g)].map((m) => Number(m[1]))
    expect(buildSalt(saltTask(c, a), [left, right]).charge).toBe(0)
    if (left > 1) expect(buildSalt(saltTask(c, a), [1, 1]).charge).not.toBe(0)
  }
  expect(saltTask(findIon('Ca', 2), findIon('NO3', -1)).solution[1]).toBe('$\\mathrm{Ca(NO_3)_2}$')
})

it('counts electrons between metals, and knows when nothing happens', () => {
  const run = passElectrons(metalTask(findIon('Al', 3), findIon('Cu', 2)), [1, 1])
  expect(run).toMatchObject({ given: 3, needed: 2, outcome: 'electrons_left' })
  expect(passElectrons(metalTask(findIon('Cu', 2), findIon('Ag', 1)), [1, 1]).outcome).toBe('electrons_left')
  expect(passElectrons(metalTask(findIon('Ag', 1), findIon('Cu', 2)), [2, 1]).outcome).toBe('no_reaction')
})
