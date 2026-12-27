import { describe, expect, it } from 'vitest'
import { describeChange, setUp, templates, vary } from './problems'
import { readNotes } from './notes'

const read = (text: string) => {
  const u = readNotes(text)
  if (u?.type !== 'problem') throw new Error('not understood: ' + text)
  return u.problem
}

describe('reading a problem without AI', () => {
  it.each([
    ['A car drives at 72 km/h and brakes with 5 m/s². How far does it roll?', 'braking', ['v0', 'a'], 's'],
    ['Ein Auto fährt 50 km/h und bremst mit 4 m/s². Wie lange dauert es bis zum Stillstand?', 'braking', ['v0', 'a'], 't'],
    ['A train at 30 m/s comes to a stop after 450 m. What is the deceleration?', 'braking', ['v0', 's'], 'a'],
    ['Ein Stein fällt aus 20 m Höhe. Wie lange fällt er?', 'fall', ['h'], 't'],
    ['A ball is dropped from 45 m. How fast is it at the ground?', 'fall', ['h'], 'v'],
    ['You kick a ball with 15 m/s at an angle of 30°. How far does it fly?', 'throw', ['v', 'w'], 'd'],
    ['A cyclist rides at a constant 18 km/h for 10 minutes. How far does she get?', 'steady', ['v', 't'], 's'],
    ['Wie viel mL einer Lösung mit c = 0,5 mol/L enthalten 0,1 mol Salz?', 'solution', ['c', 'n'], 'V'],
    ['250 mL of a solution contain 0.5 mol. What is the concentration?', 'solution', ['V', 'n'], 'c'],
  ])('%s', (text, template, given, asked) => {
    const p = read(text)
    expect(p.template).toBe(template)
    expect(p.given.map((g) => g.symbol)).toEqual(given)
    expect(p.asked).toBe(asked)
    expect(setUp(p)).not.toBeNull()
  })

  it('finds a reaction we have in the library', () => {
    const u = readNotes('Balance: N₂ + H₂ → NH₃')
    expect(u?.type === 'counts' && u.task.id).toBe('ammonia')
    expect(readNotes('Balance: 2 Na + Cl2 -> 2 NaCl')?.type).toBe('counts')
  })

  it.each(['', 'What is the capital of France?'])('does not guess at %j', (text) => {
    expect(readNotes(text)).toBeNull()
  })

  it('leaves the question open when it is unclear', () => {
    expect(read('A car at 20 m/s brakes with 5 m/s².').asked).toBeNull()
  })
})

describe('relations', () => {
  it('double speed means four times the braking distance', () => {
    const s = setUp(read('A car drives at 72 km/h and brakes with 5 m/s². How far does it roll?'))!
    expect(s.all.s).toBeCloseTo(40)
    expect(vary(s, { v0: 2 })!.s / s.all.s).toBeCloseTo(4)
    expect(vary(s, { a: 2 })!.s / s.all.s).toBeCloseTo(0.5)
  })

  it('marks what the problem did not say as an assumption', () => {
    const s = setUp(read('A stone falls from 20 m. How long does it fall?'))!
    expect(s.inputs.map((i) => [i.quantity.symbol, !i.said])).toEqual([['h', false], ['g', true]])
    expect(s.all.t).toBeCloseTo(2.02, 2)
  })

  it('says when something is missing', () => {
    expect(setUp({ template: 'solution', given: [{ symbol: 'n', value: 1, unit: 'mol' }], asked: 'V' })).toBeNull()
    expect(setUp({ template: 'steady', given: [{ symbol: 'v', value: 0, unit: 'm/s' }, { symbol: 't', value: 2, unit: 's' }], asked: 's' })).toBeNull()
  })

  it('every template gives the same situation from every set of values', () => {
    const start = { steady: { v: 5, t: 4 }, braking: { v0: 20, a: 5 }, fall: { h: 20, g: 9.81 }, throw: { v: 20, w: 30, g: 9.81 }, solution: { n: 0.5, c: 2 }, accelerate: { a: 2, t: 5 }, force: { m: 5, a: 2 }, spring: { F: 10, k: 200 }, lift: { m: 5, h: 2, g: 9.81 }, ohm: { U: 12, R: 20 }, power: { U: 230, I: 2 }, density: { ρ: 7.9, V: 20 }, molar: { n: 2, M: 18 } }
    for (const t of templates) {
      const all = t.solve(start[t.id])!
      for (const a of t.quantities) for (const b of t.quantities) {
        const again = t.solve({ ...(all.g ? { g: all.g } : {}), ...(all.w ? { w: all.w } : {}), [a.symbol]: all[a.symbol], [b.symbol]: all[b.symbol] })
        if (again) for (const q of t.quantities) expect(again[q.symbol]).toBeCloseTo(all[q.symbol])
      }
    }
  })

  it('describes changes in words', () => {
    expect([4, 2, 1, 0.5, 0.25, 1.414, 0.707].map(describeChange)).toEqual([
      'becomes 4 times as big', 'becomes twice as big', 'stays the same', 'becomes half as big', 'shrinks to 1/4', 'becomes 1.4 times as big', 'shrinks to 71%',
    ])
  })
})
