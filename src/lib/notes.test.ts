import { describe, expect, it } from 'vitest'
import { checkWorking, readNotes } from './notes'
import { playAnswer } from './problemRun'

function run(text: string) {
  const notes = readNotes(text)
  if (notes?.type !== 'problem' || !notes.working) throw new Error('no working found in: ' + text)
  const checked = checkWorking(notes.problem, notes.working)
  if (!checked) throw new Error('unreadable: ' + text)
  return { ...checked, notes, run: playAnswer(checked.setup, checked.played) }
}

const CAR = 'A car drives at 72 km/h and brakes with 5 m/s². How far does it roll?\n'
const right: [string, string][] = [
  ['units in every line', CAR + 's = v²/2a = (20 m/s)² / (2·5 m/s²) = 400 m²/s² / 10 m/s² = 40 m'],
  ['one line each', CAR + 's = v0²/(2a)\ns = 20²/(2·5)\ns = 40 m'],
  ['negative acceleration', CAR + 's = -v0²/(2a)\n= -20²/(2·(-5))\n= 40 m'],
  ['a step for the time in between', CAR + 't = v0/a = 20/5 = 4 s\ns = v0·t/2 = 20·4/2 = 40 m'],
  ['conversion written down', CAR + 'v0 = 72/3.6 = 20 m/s\ns = 20²/10 = 40 m'],
  ['numeric equation', CAR + '0 = 20² - 2·5·s\ns = 40 m'],
  ['only a result', CAR + 's = 40 m'],
  ['answer in words', CAR + 'Answer: 40 m'],
  ['given lines without a sentence', 'v0 = 20 m/s\na = 5 m/s²\ns = ?\ns = v0²/2a = 40 m'],
  ['starting speed', 'A car brakes with 5 m/s² and stops after 40 m. How fast was it?\nv = √(2·a·s) = √(2·5·40) = 20 m/s'],
  ['starting speed in km/h', 'A car brakes with 5 m/s² and stops after 40 m. How fast was it?\nv² = 2as\nv = 72 km/h'],
  ['gravity as 10', 'A stone falls from 20 m. How long does it fall?\nh = 5·t²\nt = √(20/5) = 2 s'],
  ['falling with letters', 'A stone falls from 20 m. How long does it fall?\ns = g·t²/2\nt = √(2s/g) = √(2·20/9.81) = 2.02 s'],
  ['throw with an angle', 'You throw a ball with 20 m/s at 30°. How far does it fly?\nd = v0²·sin(2α)/g = 20²·sin(60°)/9.81 = 35.3 m'],
  ['throw without an angle', 'You throw a ball with 20 m/s. How far does it fly at most?\nd = v²/g = 400/9.81 = 40.8 m'],
  ['litres and millilitres', 'How many mL of a 0.5 mol/L solution contain 0.1 mol of salt?\nV = n/c = 0.1/0.5 = 0.2 L = 200 mL'],
  ['millilitres first', 'How many mL of a 0.5 mol/L solution contain 0.1 mol of salt?\nV = 0.1/0.5 = 200 mL = 0.2 L'],
  ['German with a decimal comma', 'Wie viel mL einer Lösung mit c = 0,5 mol/L enthalten 0,1 mol Salz?\nV = n/c = 0,1/0,5 = 0,2 L'],
  ['a crash with indices', 'A 1000 kg car hits a standing 1500 kg car at 20 m/s and they stick together. How fast are they after the crash?\nm₁·v₁ = (m₁+m₂)·v\nv = m₁·v₁/(m₁+m₂) = 1000·20/2500 = 8 m/s'],
  ['a slope', 'A box slides down a slope of 30°. What is the acceleration?\na = g·sin(α) = 9.81·sin(30°) = 4.9 m/s²'],
  ['a pendulum', 'A pendulum is 1 m long. How long does one swing take?\nT = 2π·√(l/g) = 2·3.14·√(1/9.81) = 2 s'],
  ['a seesaw', 'A child of 30 kg sits 2 m from the middle of a seesaw. How far from the middle must a child of 40 kg sit?\nr2 = m1·r1/m2 = 30·2/40 = 1.5 m'],
  ['pressure', 'A piston holds 6 L of air at 1 bar. It is squeezed to 2 L. What is the pressure?\np1·V1 = p2·V2\np2 = 1·6/2 = 3 bar'],
  ['warm air in kelvin', '6 L of air are heated from 20 °C to 80 °C. What is the new volume?\nV2 = V1·T2/T1 = 6·353/293 = 7.2 L'],
  ['acid and base', '20 mL of 0.1 mol/L hydrochloric acid are neutralised with 0.2 mol/L sodium hydroxide. How many mL are needed?\nV2 = c1·V1/c2 = 0.1·20/0.2 = 10 mL'],
  ['pH', 'What is the pH of an acid with 0.01 mol/L H⁺?\npH = -log(c) = -log(0.01) = 2'],
  ['pH with a power of ten', 'An acid has a pH of 3. What is the concentration?\nc = 10^-pH = 10⁻³ = 0.001 mol/L'],
  ['kilometres and hours', 'A car drives at a constant 90 km/h for 2 h. How far does it get?\ns = v·t = 90·2 = 180 km'],
  ['speeding up', 'A motorbike accelerates from rest with 4 m/s² for 5 s. How far does it get?\ns = a·t²/2 = 4·5²/2 = 50 m'],
  ['speeding up, only given lines', 'v = 20 m/s\nt = 5 s\na = ?\na = v/t = 20/5 = 4 m/s²'],
  ['force', 'A force pushes a 1200 kg car with an acceleration of 2 m/s². What force is it?\nF = m·a = 1200·2 = 2400 N = 2.4 kN'],
  ['spring in centimetres', 'A spring has a spring constant of 2 N/cm. How far does it stretch with 10 N?\ns = F/k = 10/2 = 5 cm'],
  ['spring in German letters', 'Eine Feder mit 200 N/m wird mit 10 N belastet. Wie weit dehnt sie sich?\ns = F/D = 10/200 = 0,05 m'],
  ['lifting', 'You lift a 5 kg crate 2 m high. How much energy does it take?\nE = m·g·h = 5·10·2 = 100 J'],
  ['Ohm with U', 'Welcher Strom fließt bei 230 V und 46 Ω?\nI = U/R = 230/46 = 5 A'],
  ['Ohm with V', 'A lamp has a resistance of 20 ohm at 12 V. What current flows?\nI = V/R = 12 V / 20 Ω = 0.6 A = 600 mA'],
  ['kiloohm and milliampere', 'What current flows through 2 kΩ at 10 V?\nI = U/R = 10/2 = 5 mA'],
  ['power', 'A 230 V heater draws 8 A. What is its power?\nP = U·I = 230·8 = 1840 W = 1.84 kW'],
  ['density in grams', 'Iron has a density of 7.9 g/cm³. What is the mass of 20 cm³?\nm = ρ·V = 7.9·20 = 158 g'],
  ['density in kilograms', 'Concrete has a density of 2400 kg/m³. What is the mass of 2 m³?\nm = ρ·V = 2400·2 = 4800 kg'],
  ['molar mass', 'How many moles are 36 g of water? The molar mass is 18 g/mol.\nn = m/M = 36 g / 18 g/mol = 2 mol'],
  ['only letters', 'R = 20 Ω\nU = 12 V\nI = ?\nI = U/R = 0.6 A'],
  ['steady speed', 'A train drives at a constant 30 m/s for 2 min. How far does it get?\ns = v·t = 30·120 = 3600 m'],
]
const wrong: [string, string, string, string][] = [
  ['forgot to convert', CAR + 's = v²/2a = 72²/(2·5) = 518 m', 'unit', 'stops_past'],
  ['forgot the two', CAR + 's = v²/a = 20²/5 = 80 m', 'factor_two', 'stops_past'],
  ['forgot the square', CAR + 's = v/2a = 20/10 = 2 m', 'square', 'stops_short'],
  ['forgot the root', 'A stone falls from 20 m. How long does it fall?\nt = 2h/g = 40/9.81 = 4.08 s', 'root', 'into_ground'],
  ['turned the fraction over', 'How many mL of a 0.5 mol/L solution contain 0.1 mol of salt?\nV = c/n = 0.5/0.1 = 5 L', 'formula', 'overflows'],
  ['slipped a decimal', 'You throw a ball with 20 m/s. How far does it fly?\nd = v²/g = 400/9.81 = 408 m', 'decimal', 'lands_far'],
  ['got a minus sign', CAR + 's = v0²/(2a)\ns = 20²/(2·(-5)) = -40 m', 'sign', 'runs_backwards'],
  ['multiplied instead of divided', 'What current flows through 20 Ω at 12 V?\nI = U·R = 12·20 = 240 A', 'formula', 'too_big'],
  ['forgot the kilo', 'A force pushes a 500 g toy car with 2 m/s². What force is it?\nF = m·a = 500·2 = 1000 N', 'unit', 'stops_past'],
  ['turned the density over', 'Iron has a density of 7.9 g/cm³. What volume do 158 g have?\nV = ρ/m = 7.9/158 = 0.05 cm³', 'formula', 'too_small'],
  ['stopped before the end', CAR + 's = v²/a', 'factor_two', 'stops_past'],
]

describe('reading free notes', () => {
  it.each(right)('accepts: %s', (_, text) => {
    const r = run(text)
    expect(r.check.steps).not.toMatchObject({ formula: 'unclear' })
    expect(r.check.steps).not.toMatchObject({ substitution: 'unclear' })
    expect(r.check.firstWrong).toBeNull()
    expect(r.unitNote).toBeNull()
    expect(['stops_at_line', 'lands', 'lands_at_goal', 'fits', 'just_right']).toContain(r.run.outcome)
  })

  it.each(wrong)('finds and plays: %s', (_, text, kind, outcome) => {
    const r = run(text)
    expect(r.check.firstWrong?.kind).toBe(kind)
    expect(r.run.outcome).toBe(outcome)
  })

  it('plays exactly the number of the student', () => {
    const r = run(CAR + 's = 72²/(2·5) = 518 m').run
    if (r.kind !== 'road') throw new Error()
    expect(r.x(r.duration)).toBe(518)
    expect(r.line).toBeCloseTo(40)
  })

  it('keeps the problem and the calculation apart', () => {
    const notes = readNotes(CAR)
    expect(notes?.type === 'problem' && notes.working).toBeNull()
    expect(run(CAR + 's = 518 m').notes.problem.given.map((g) => g.value)).toEqual([72, 5])
  })

  it('keeps the angle, although 30° and 60° throw equally far', () => {
    const { setup } = run('You throw a ball with 20 m/s at 30°. How far does it fly?\nd = 35.3 m')
    expect(setup.inputs.map((i) => i.quantity.symbol)).toEqual(['v', 'w', 'g'])
  })

  it('notices a calculation it cannot read', () => {
    const notes = readNotes(CAR + 's = blah(')
    if (notes?.type !== 'problem' || !notes.working) throw new Error()
    expect(checkWorking(notes.problem, notes.working)).toBeNull()
  })

  it('says what is odd about the unit', () => {
    expect(run(CAR + 's = 40').unitNote).toMatch(/no unit/)
    expect(run(CAR + 's = 40 s').unitNote).toMatch(/s does not fit/)
  })

  it('takes the numbers in front of the formulas', () => {
    const notes = readNotes('Hydrogen burns.\nH2 + O2 -> 2 H2O')
    expect(notes?.type === 'counts' && [notes.task.id, notes.counts]).toEqual(['water', [1, 1, 2]])
  })

  it('lets the student settle what it could not guess', () => {
    const text = 'A sledge slides out: 12 m/s, 3 m/s²'
    expect(readNotes('A sledge slides: 12 kg')).toBeNull()
    const notes = readNotes(text, { template: 'braking', asked: 's' })
    expect(notes?.type === 'problem' && notes.problem).toMatchObject({ asked: 's', given: [{ symbol: 'v0' }, { symbol: 'a' }] })
  })

  it('never crashes on odd input', () => {
    for (const text of ['=', '===', 's = ', '= 5', 's = /0 = 3 m', CAR + 's = 0 m', CAR + 's = 1/0', CAR + '= = = 5 m', '💥 = 3', CAR + 'a = 0 m/s²', CAR + 's = x²³ = ((('])
      expect(() => {
        const n = readNotes(text)
        if (n?.type === 'problem' && n.working) checkWorking(n.problem, n.working)
      }, text).not.toThrow()
  })
})

it('asks about forgotten gravity, not about the decimal point', () => {
  const notes = readNotes('How much energy does it take to lift 5 kg by 2 m?\n\nE = 5·2 = 10 J')
  if (notes?.type !== 'problem' || !notes.working) throw new Error('not read')
  expect(checkWorking(notes.problem, notes.working)?.check.firstWrong?.kind).toBe('missing')
})

it.each([
  ['degrees Celsius left in', '6 L of air are heated from 20 °C to 80 °C. What is the new volume?\nV2 = V1·T2/T1 = 6·80/20 = 24 L', 'unit', 'too_big'],
  ['pH without the minus', 'What is the pH of an acid with 0.01 mol/L H⁺?\npH = log(c) = -2', 'sign', 'upside_down'],
  ['standing car forgotten', 'A 1000 kg car hits a standing 1500 kg car at 20 m/s and they stick together. How fast are they after the crash?\nv = m1·v1/m2 = 1000·20/1500 = 13.3 m/s', 'formula', 'too_big'],
  ['sine forgotten', 'A box slides down a slope of 20°. What is the acceleration?\na = g = 9.81 m/s²', 'formula', 'too_big'],
  ['volumes swapped', 'A piston holds 6 L of air at 1 bar. It is squeezed to 2 L. What is the pressure?\np2 = 1·2/6 = 0.33 bar', 'substitution', 'too_big'],
])('new kinds find mistakes: %s', (_, text, kind, outcome) => {
  const r = run(text)
  expect(r.check.firstWrong?.kind).toBe(kind)
  expect(r.run.outcome).toBe(outcome)
})
