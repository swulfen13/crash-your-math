import { describe, expect, it } from 'vitest'
import { countFeedback, playCounts } from './counts'
import { readNotes } from './notes'

const read = (text: string) => {
  const n = readNotes(text)
  if (n?.type !== 'counts') throw new Error('not understood: ' + text)
  return n
}
const title = (text: string) => {
  const { task, counts } = read(text)
  return countFeedback(task, playCounts(task, counts!), counts!).title
}

describe('charges in notes', () => {
  it.each([
    ['Na+ has 11 protons, 12 neutrons and 10 electrons', 'That is sodium, as Na⁺.'],
    ['Na⁺\nprotons: 11\nneutrons: 12\nelectrons: 12', 'It ended up as Na⁻.'],
    ['Wie viele Teilchen hat Cl⁻?\n17 Protonen, 18 Neutronen, 18 Elektronen', 'That is chlorine, as Cl⁻.'],
    ['Ein Kohlenstoff-Atom: 7 Protonen, 6 Neutronen, 6 Elektronen', 'You built nitrogen, not carbon.'],
    ['Ca hat 20 Protonen, 20 Neutronen, 20 Elektronen', 'That is calcium.'],
    ['Carbon-14: 6 protons, 6 neutrons, 6 electrons', 'It is carbon, but with mass number 12.'],
    ['Mg2+ and Cl- make MgCl', 'One plus charge left over.'],
    ['Al³⁺ und O²⁻ ergeben Al2O3', 'All charges cancel out.'],
    ['Magnesiumchlorid: MgCl2', 'All charges cancel out.'],
    ['calcium nitrate is CaNO3', 'One plus charge left over.'],
    ['calcium nitrate is Ca(NO3)2', 'All charges cancel out.'],
    ['Ammoniumsulfat: (NH4)2SO4', 'All charges cancel out.'],
    ['Ca2+ and PO4^3- make Ca3(PO4)2', 'All charges cancel out.'],
    ['1 Fe3+ and 2 Cl-', 'One plus charge left over.'],
    ['Al + Cu2+ -> Al3+ + Cu', 'One electron found no ion.'],
    ['2 Al + 3 Cu²⁺ → 2 Al³⁺ + 3 Cu', 'Every electron found an ion.'],
    ['Ag + Cu2+ -> Ag+ + Cu', 'Nothing happens.'],
  ])('%s', (text, expected) => expect(title(text)).toBe(expected))

  it.each([
    ['How many protons, neutrons and electrons does Mg2+ have?', 'atom'],
    ['What is the formula of sodium sulfide?', 'salt'],
  ])('asks for the numbers: %s', (text, kind) => {
    expect(read(text)).toMatchObject({ task: { kind }, counts: null })
  })

  it('leaves other problems alone', () => {
    expect(read('Mg + O2 -> MgO').task.kind).toBe('reaction')
    expect(read('Na+Cl2->NaCl').task.kind).toBe('reaction')
    expect(readNotes('How many mL of a 0.5 mol/L NaCl solution contain 0.1 mol?')?.type).toBe('problem')
    expect(readNotes('He has 3 I beams')).toBeNull()
  })
})
