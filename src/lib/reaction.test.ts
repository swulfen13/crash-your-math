import { expect, it } from 'vitest'
import { parseCoefficients, react } from './reaction'
import { reactionTask } from './tasks'

const water = reactionTask('water')
const methane = reactionTask('methane')

it.each([
  [water, [2, 1, 2], 'balanced', {}, {}],
  [water, [4, 2, 4], 'balanced', {}, {}],
  [water, [1, 1, 1], 'atoms_left', { O: 1 }, {}],
  [water, [1, 1, 2], 'atoms_missing', {}, { H: 2 }],
  [water, [2, 1, 1], 'atoms_left', { H: 2, O: 1 }, {}],
  [methane, [1, 2, 1, 2], 'balanced', {}, {}],
  [methane, [1, 1, 1, 1], 'atoms_both', { H: 2 }, { O: 1 }],
])('case %#', (task, coefficients, outcome, leftOver, missing) => {
  const run = react(task, coefficients)
  expect(run.outcome).toBe(outcome)
  expect(run.leftOver).toEqual(leftOver)
  expect(run.missing).toEqual(missing)
})

it('does not guess coefficients', () => {
  expect(parseCoefficients(['2', '', '0', '1.5', 'x', '99', ' 3 '])).toEqual([2, null, null, null, null, null, 3])
})
