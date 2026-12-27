import { describe, expect, it } from 'vitest'
import { checkWorking, readNotes } from './notes'
import { playAnswer } from './problemRun'

function run(text: string) {
  const notes = readNotes(text)
  if (notes?.type !== 'problem' || !notes.working) throw new Error('no working found in: ' + text)
  const checked = checkWorking(notes.problem, notes.working)
  if (!checked) throw new Error('unreadable: ' + text)
  return { ...checked, notes, run: playAnswer(checked.setup, checked.check.played!) }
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
  ['stopped before the end', CAR + 's = v²/a', 'factor_two', 'stops_past'],
]

describe('reading free notes', () => {
  it.each(right)('accepts: %s', (_, text) => {
    const r = run(text)
    expect(r.check.steps).not.toMatchObject({ formula: 'unclear' })
    expect(r.check.steps).not.toMatchObject({ substitution: 'unclear' })
    expect(r.check.firstWrong).toBeNull()
    expect(r.unitNote).toBeNull()
    expect(['stops_at_line', 'lands', 'lands_at_goal', 'fits']).toContain(r.run.outcome)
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
    expect(notes?.type === 'reaction' && [notes.task.id, notes.coefficients]).toEqual(['water', [1, 1, 2]])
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
