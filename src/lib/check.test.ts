import { describe, expect, it } from 'vitest'
import { check, type Answer } from './check'
import { numericTask } from './tasks'

const distance = numericTask('distance')
const acceleration = numericTask('acceleration')
const s = (formula: string, substitution: string, result: string, unit = 'm'): Answer => ({ formula, substitution, result, unit })
const a = (formula: string, substitution: string, result: string, unit = 'm/s²'): Answer => ({ formula, substitution, result, unit })

describe('braking distance', () => {
  it.each([
    s('s = -v0²/(2a)', '-20²/(2·(-5))', '40'),
    s('v² = v0² + 2as', '0 = 20² + 2·(-5)·s', '40'),
    s('s = v0²/(2a)', '20²/(2·5)', '40'),
    s('', '', '40'),
    s('', '', '0.04', 'km'),
    s('', '', '4000', 'cm'),
    s('s = -v0²/(2a)', '-20²/(2·(-5))', '39.5'),
  ])('accepts a right solution without a false alarm: %j', (answer) => {
    const c = check(distance, answer)
    expect(c.firstWrong).toBeNull()
    expect(c.resultCorrect).toBe(true)
    expect(c.lucky).toBe(false)
  })

  it('finds the sign mistake in the formula and does not count what follows', () => {
    const c = check(distance, s('s = v0²/(2a)', '20²/(2·(-5))', '-40'))
    expect(c.firstWrong).toEqual({ step: 'formula', kind: 'sign' })
    expect(c.steps).toEqual({ formula: 'wrong', substitution: 'follows', result: 'follows' })
    expect(c.played).toBe(-40)
  })

  it('finds a sign lost while inserting numbers', () => {
    expect(check(distance, s('s = -v0²/(2a)', '-20²/(2·5)', '-40')).firstWrong).toEqual({ step: 'substitution', kind: 'sign' })
  })

  it.each([
    [s('s = -v0²/a', '-20²/(-5)', '80'), 'formula', 'factor_two'],
    [s('s = -v0/(2a)', '-20/(2·(-5))', '2'), 'formula', 'square'],
    [s('s = -v0²/(2a)', '-72²/(2·(-5))', '518.4'), 'substitution', 'unit'],
    [s('s = -v0²/(2a)', '-20²/(2·(-5))', '55'), 'result', 'arithmetic'],
    [s('', '', '-40'), 'result', 'sign'],
    [s('', '', '40', 'km'), 'result', 'unit'],
  ])('%j -> %s / %s', (answer, step, kind) => {
    expect(check(distance, answer).firstWrong).toEqual({ step, kind })
  })

  it('plays the wrong step when the final number only fits by luck', () => {
    const c = check(distance, s('s = -v0²/a', '-20²/(-5)', '40'))
    expect(c.lucky).toBe(true)
    expect(c.played).toBeCloseTo(80)
  })

  it('asks instead of guessing when a line is unreadable', () => {
    const c = check(distance, s('s = banana', '', '40'))
    expect(c.steps.formula).toBe('unclear')
    expect(c.firstWrong).toBeNull()
  })

  it.each(['', 'abc', 'Infinity', '1e999', '1e15', '4 0'])('does not play the result %j', (result) => {
    const c = check(distance, s('', '', result))
    expect(c.played).toBeNull()
    expect(c.steps.result).toBe('unclear')
  })
})

describe('braking acceleration', () => {
  it('accepts the right solution', () => {
    const c = check(acceleration, a('a = -v0²/(2s)', '-20²/(2·40)', '-5'))
    expect(c.firstWrong).toBeNull()
    expect(c.played).toBe(-5)
  })
  it('finds the wrong sign', () => {
    const c = check(acceleration, a('a = v0²/(2s)', '20²/(2·40)', '5'))
    expect(c.firstWrong).toEqual({ step: 'formula', kind: 'sign' })
    expect(c.played).toBe(5)
  })
  it('converts km/h²', () => {
    expect(check(acceleration, a('', '', '-64800', 'km/h²')).played).toBeCloseTo(-5)
  })
})

describe('working on one line', () => {
  it('sorts formula, numbers and result', () => {
    const c = check(distance, s('s = -v0²/(2a) = -20²/(2·(-5)) = 40', '', '40'))
    expect(c.steps).toEqual({ formula: 'ok', substitution: 'ok', result: 'ok' })
  })
  it('finds a slip in the middle of a chain', () => {
    const c = check(distance, s('', 's = -20²/(2·(-5)) = 400/10 = 44', '44'))
    expect(c.firstWrong).toEqual({ step: 'substitution', kind: 'arithmetic' })
  })
  it('takes numbers written in the formula line as numbers', () => {
    expect(check(distance, s('s = 400/10', '', '40')).steps).toEqual({ formula: 'missing', substitution: 'ok', result: 'ok' })
  })
  it('asks for a unit that is missing', () => {
    expect(check(distance, s('', '', '40', '')).played).toBeNull()
  })
})

describe('other tasks', () => {
  const kick = numericTask('kick')
  const height = numericTask('height')
  const volume = numericTask('volume')
  const of = (formula: string, substitution: string, result: string, unit: string): Answer => ({ formula, substitution, result, unit })

  it.each([
    [kick, of('v = √(g·d)', '√(10·40)', '20', 'm/s')],
    [kick, of('v² = g·d', 'v² = 10·40', '72', 'km/h')],
    [kick, of('d = v0²/g', '40 = v²/10', '20', 'm/s')],
    [height, of('h = v0·t + ½·g·t²', '15·2 + ½·(-10)·2²', '10', 'm')],
    [height, of('h = v0·t - ½·g·t²', '15·2 - ½·10·2²', '10', 'm')],
    [volume, of('V = n/c', '0.5/2', '250', 'mL')],
    [volume, of('c = n/V', '', '0,25', 'L')],
  ])('no false alarm %#', (task, answer) => {
    const c = check(task, answer)
    expect(c.firstWrong).toBeNull()
    expect(c.resultCorrect).toBe(true)
  })

  it.each([
    [kick, of('v = √(g·d)', '√(10·40)', '72', 'm/s'), 'result', 'unit'],
    [kick, of('', '', '400', 'm/s'), 'result', 'root'],
    [height, of('h = v0·t + ½·g·t²', '15·2 + ½·10·2²', '50', 'm'), 'substitution', 'sign'],
    [height, of('h = v0·t - ½·g·t²', '15·2 - ½·(-10)·2²', '50', 'm'), 'formula', 'sign'],
    [height, of('h = v0·t + g·t²', '15·2 + (-10)·2²', '-10', 'm'), 'formula', 'factor_two'],
    [volume, of('V = n/c', '0.5/2', '2.5', 'L'), 'result', 'decimal'],
    [volume, of('V = c/n', '2/0.5', '4', 'L'), 'formula', 'formula'],
    [volume, of('', '', '250', 'L'), 'result', 'unit'],
  ])('finds the mistake %#', (task, answer, step, kind) => {
    expect(check(task, answer).firstWrong).toEqual({ step, kind })
  })
})
