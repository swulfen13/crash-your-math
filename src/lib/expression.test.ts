import { describe, expect, it } from 'vitest'
import { chain, evaluate, solveFor, withLetters } from './expression'

describe('evaluate', () => {
  it.each([
    ['-20²/(2·(-5))', 40],
    ['20^2/(2*-5)', -40],
    ['−20² ÷ 10', -40],
    ['(-20)²', 400],
    ['0,5 · 8', 4],
    ['½·8', 4],
    ['1 + 2 * 3 - 4', 3],
    ['2(3+1)', 8],
    ['√(10·40)', 20],
    ['sqrt(400)/2', 10],
  ])('%s = %d', (text, value) => {
    expect(evaluate(text, {})).toBeCloseTo(value)
  })

  it('reads v²/2a the way people write it: v²/(2a)', () => {
    expect(evaluate('v0²/2a', { v0: 20, a: -5 })).toBe(-40)
  })

  it('follows an explicit multiplication sign literally', () => {
    expect(evaluate('20²/2·(-5)', {})).toBe(-1000)
  })

  it('reads v₀ and v0 as the same letter', () => {
    expect(evaluate('v₀ + v0', { v0: 20 })).toBe(40)
  })

  it.each(['', '2 +', '(2', '2)', '3 4', 'banana', '20 m/s', 'q', '1/0', '2^'])('does not guess at %j', (text) => {
    expect(evaluate(text, { v0: 20 })).toBeNull()
  })
})

describe('solveFor', () => {
  const env = { v0: 20, a: -5 }
  it.each(['s = -v0²/(2a)', '-v0²/(2a)', 'v² = v0² + 2as', '0 = v0² + 2·a·s', '-v²/(2a) = s', 'a = -v0²/(2s)'])('%s', (line) => {
    expect(solveFor(line, 's', env)).toBeCloseTo(40)
  })
  it.each(['s = 1 = 2', 's = s', 's² = -4', '5 = 5', 's ='])('returns null for %j', (line) => {
    expect(solveFor(line, 's', env)).toBeNull()
  })
})

it('solves squares, reads chains and swaps letters', () => {
  expect(solveFor('v² = g·d', 'v', { g: 10, d: 40 })).toBeCloseTo(20)
  expect(solveFor('d = v²/g', 'v', { g: 10, d: 40 })).toBeCloseTo(20)
  expect(chain('s = 400/10 = 40', 's', {})).toEqual([40, 40])
  expect(chain('400/10 = 41', 's', {})).toEqual([40, 41])
  expect(chain('0 = 400 - 10s', 's', {})).toEqual([40])
  expect(chain('s = ? = 40', 's', {})).toBeNull()
  expect(withLetters('v₀ = sqrt(g·s)', { v0: 'v', s: 'd' })).toBe('v = √(g·d)')
})
