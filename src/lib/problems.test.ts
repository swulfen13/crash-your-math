import { describe, expect, it } from 'vitest'
import { describeChange, rangeOf, setUp, templates, vary } from './problems'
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
    ['A 1000 kg car hits a standing 1500 kg car at 20 m/s and they stick together. How fast are they after the crash?', 'collision', ['m1', 'm2', 'v1'], 'v'],
    ['Ein Wagen mit 800 kg prallt mit 10 m/s auf einen stehenden Wagen mit 1200 kg. Wie schnell sind beide danach?', 'collision', ['m1', 'v1', 'm2'], 'v'],
    ['A box slides down a slope of 30°. What is the acceleration?', 'slope', ['w'], 'a'],
    ['A pendulum is 1 m long. How long does one swing take?', 'pendulum', ['l'], 'T'],
    ['A pendulum needs 2 s for one swing. How long must the pendulum be?', 'pendulum', ['T'], 'l'],
    ['Eine Schaukel ist ein Pendel. Sie ist 2,5 m lang. Wie lange dauert eine Schwingung?', 'pendulum', ['l'], 'T'],
    ['A child of 30 kg sits 2 m from the middle of a seesaw. How far from the middle must a child of 40 kg sit?', 'seesaw', ['m1', 'r1', 'm2'], 'r2'],
    ['Auf einen Hebel wirken links 100 N im Abstand von 50 cm. Welche Kraft wirkt rechts bei 20 cm?', 'lever', ['F1', 'r1', 'r2'], 'F2'],
    ['A piston holds 6 L of air at 1 bar. It is squeezed to 2 L. What is the pressure?', 'gas', ['V1', 'p1', 'V2'], 'p2'],
    ['6 L Luft werden von 20 °C auf 80 °C erwärmt. Wie groß ist das Volumen danach?', 'heating', ['V1', 'T1', 'T2'], 'V2'],
    ['20 mL of 0.1 mol/L hydrochloric acid are neutralised with 0.2 mol/L sodium hydroxide. How many mL are needed?', 'titration', ['V1', 'c1', 'c2'], 'V2'],
    ['What is the pH of an acid with 10⁻³ mol/L H⁺?', 'ph', ['c'], 'p'],
    ['An acid has a pH of 2.5. What is the concentration?', 'ph', ['p'], 'c'],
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

  it('counts temperatures from absolute zero', () => {
    const s = setUp(read('A balloon holds 6 L of air at 20 °C. It is heated to 80 °C. What is the new volume?'))!
    expect(s.all.T1).toBeCloseTo(293.15)
    expect(s.all.V2).toBeCloseTo(7.23, 2)
    expect(setUp(read('A balloon holds 6 L of air at -10 °C. It is heated to 0 °C. What is the new volume?'))!.all.V2).toBeCloseTo(6.23, 2)
  })

  it('says when something is missing', () => {
    expect(setUp({ template: 'solution', given: [{ symbol: 'n', value: 1, unit: 'mol' }], asked: 'V' })).toBeNull()
    expect(setUp({ template: 'steady', given: [{ symbol: 'v', value: 0, unit: 'm/s' }, { symbol: 't', value: 2, unit: 's' }], asked: 's' })).toBeNull()
  })

  it('every template gives the same situation from every set of values', () => {
    const start = { steady: { v: 5, t: 4 }, braking: { v0: 20, a: 5 }, fall: { h: 20, g: 9.81 }, throw: { v: 20, w: 30, g: 9.81 }, solution: { n: 0.5, c: 2 }, accelerate: { a: 2, t: 5 }, force: { m: 5, a: 2 }, spring: { F: 10, k: 200 }, lift: { m: 5, h: 2, g: 9.81 }, ohm: { U: 12, R: 20 }, power: { U: 230, I: 2 }, density: { ρ: 7.9, V: 20 }, molar: { n: 2, M: 18 }, collision: { m1: 1000, v1: 20, m2: 1500 }, seesaw: { m1: 30, r1: 2, m2: 40 }, lever: { F1: 100, r1: 2, F2: 400 }, pendulum: { l: 1, g: 9.81 }, slope: { w: 30, s: 5, g: 9.81 }, gas: { p1: 1, V1: 6, V2: 2 }, heating: { V1: 6, T1: 293, T2: 353 }, titration: { c1: 0.1, V1: 0.02, c2: 0.2 }, ph: { c: 0.01 } }
    for (const t of templates) {
      const all = t.solve(start[t.id])!
      for (const a of t.quantities) for (const b of t.quantities) {
        const again = t.solve({ ...(all.g ? { g: all.g } : {}), ...(all.w ? { w: all.w } : {}), [a.symbol]: all[a.symbol], [b.symbol]: all[b.symbol] })
        if (again) for (const q of t.quantities) expect(again[q.symbol]).toBeCloseTo(all[q.symbol])
      }
    }
  })

  it('sliders stop where the situation ends', () => {
    const s = setUp(read('You kick a ball with 15 m/s at an angle of 60°. How far does it fly?'))!
    expect(rangeOf(s, 'v')).toMatchObject({ min: 0.25, max: 3 })
    expect(rangeOf(s, 'w').max).toBe(1.45)
  })

  it('describes changes in words', () => {
    expect([4, 2, 1, 0.5, 0.25, 1.414, 0.707].map(describeChange)).toEqual([
      'becomes 4 times as big', 'becomes twice as big', 'stays the same', 'becomes half as big', 'shrinks to 1/4', 'becomes 1.4 times as big', 'shrinks to 71%',
    ])
  })
})
