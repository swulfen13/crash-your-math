import { expect, it } from 'vitest'
import { bondKinds, rightPairs } from '../library/bonds'
import { shareElectrons } from './charges'
import { countFeedback } from './counts'
import { readNotes } from './notes'
import { bondTask } from './tasks'

it.each([['H2O', 2, 2], ['H2', 1, 0], ['HCl', 1, 3], ['Cl2', 1, 6], ['O2', 2, 4], ['N2', 3, 2], ['CO2', 4, 4], ['NH3', 3, 1], ['CH4', 4, 0], ['CCl4', 4, 12]])('%s has %i bonding and %i lone pairs', (formula, bonding, lone) => {
  const bond = bondKinds.find((b) => b.formula === formula)!
  expect(rightPairs(bond)).toMatchObject({ bonding, lone })
})

it('only the right numbers fill every atom, in every molecule', () => {
  for (const bond of bondKinds) {
    const right = rightPairs(bond)
    for (let b = 1; b <= 6; b++)
      for (let l = 0; l <= 14; l++) {
        const run = shareElectrons(bondTask(bond), [b, l])
        expect(run.outcome === 'full', `${bond.formula} ${b} ${l}`).toBe(b === right.bonding && l === right.lone)
        expect(run.atoms.reduce((n, a) => n + a.lone, 0)).toBe(l)
        expect(countFeedback(bondTask(bond), run, [b, l]).hints).toHaveLength(run.outcome === 'full' ? 0 : 3)
      }
  }
})

it('says what is wrong', () => {
  const title = (formula: string, counts: number[]) => {
    const task = bondTask(bondKinds.find((b) => b.formula === formula)!)
    return countFeedback(task, shareElectrons(task, counts), counts).title
  }
  expect(title('H2O', [2, 1])).toBe('2 electrons found no place.')
  expect(title('CO2', [2, 6])).toBe('Carbon has 4 electrons around it, not 8.')
  expect(title('CH4', [4, 4])).toBe('8 electrons are missing.')
})

it('reads bonds from notes', () => {
  expect(readNotes('Draw the electron dots of CO2.\n\n2 bonding pairs, 6 lone pairs')).toMatchObject({ type: 'counts', task: { kind: 'bond' }, counts: [2, 6] })
  expect(readNotes('Wie viele freie Elektronenpaare hat H₂O?')).toMatchObject({ type: 'counts', task: { kind: 'bond' }, counts: null })
  expect(readNotes('Ammonia: 3 bindende und 1 freies Elektronenpaar')).toMatchObject({ counts: [3, 1] })
})
