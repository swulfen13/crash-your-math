import { expect, it } from 'vitest'
import { toAnswer } from './reading'
import { numericTask } from './tasks'

const sure = (text: string) => ({ text, sure: true })

it('keeps the mistake, matches the unit and marks what is unsure', () => {
  const r = toAnswer(numericTask('acceleration'), {
    formula: sure('a = v0²/(2s)'), substitution: { text: '20²/(2*40)', sure: false }, result: sure('5'), unit: sure('m/s^2'), other: [],
  })
  expect(r.answer).toEqual({ formula: 'a = v0²/(2s)', substitution: '20²/(2*40)', result: '5', unit: 'm/s²' })
  expect(r.unsure).toEqual(['substitution'])
})

it('leaves an unknown unit open', () => {
  const r = toAnswer(numericTask('volume'), { formula: sure(''), substitution: sure(''), result: sure('2'), unit: sure(''), other: [] })
  expect(r.answer.unit).toBe('')
})
