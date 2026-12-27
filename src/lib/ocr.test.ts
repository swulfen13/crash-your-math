import { expect, it } from 'vitest'
import { readNotes } from './notes'
import { setUp, templates } from './problems'
import { tidy, trustworthy } from './ocr'
import { reactions } from '../library/reactions'

it('repairs units and joins broken lines, but keeps calculations apart', () => {
  expect(tidy('A car drives at 72 km/n and\nbrakes with 5 m/s?. How\nfar does it roll?\n\ns = 72²/10\n= 518 m\n')).toBe('A car drives at 72 km/h and brakes with 5 m/s². How far does it roll?\ns = 72²/10\n= 518 m')
  // What the recognition really made of printed test pictures.
  expect(tidy('4. Welcher Strom flieBt bei einer Spannung von 230 V durch\neinen Widerstand von 46 Q?\n')).toBe('Welcher Strom fließt bei einer Spannung von 230 V durch einen Widerstand von 46 Ω?')
  expect(tidy('6. Iron has a density of 7.9 g/cm?®. What is the mass of 20 cm??')).toBe('Iron has a density of 7.9 g/cm³. What is the mass of 20 cm³?')
  expect(tidy('How many protons, neutrons and electrons does Mg2* have?')).toBe('How many protons, neutrons and electrons does Mg2+ have?')
  expect(tidy('Fe,O3 + CO — Fe + CO,')).toBe('Fe2O3 + CO -> Fe + CO2')
  expect(tidy('Xe,O3 + CO — Fe + CO,')).not.toContain('Xe2O3')
  expect(tidy('The rod is 20 cm?')).toBe('The rod is 20 cm?')
  expect(tidy('Mg + O2 —> MgO')).toBe('Mg + O2 -> MgO')
})

it('trusts a reading only when every number was found', () => {
  const at = (text: string, confidence = 90) => trustworthy({ text, confidence })
  expect(at('A car drives at 20 m/s and brakes with 5 m/s². How far does it roll?')).toBe(true)
  expect(at('A car drives at 20 m/s and brakes with 5 m/s. How far does it roll?')).toBe(false)
  expect(at('A stone falls from 20 m. How long does it fall?')).toBe(true)
  expect(at('A stone falls from 20 m. How long does it fall?', 40)).toBe(false)
  expect(at('Name three rivers in the south of France.')).toBe(true)
})

it('reads its own library text back, for every kind and every wanted quantity', () => {
  for (const t of templates)
    for (const asked of Object.keys(t.formulas)) {
      const text = [t.title, ...t.quantities.filter((q) => q.symbol !== asked).map((q) => `${q.symbol} = 0.5 ${q.unit}`), `${asked} = ?`].join('\n')
      const notes = readNotes(text)
      if (notes?.type !== 'problem') throw new Error(text)
      expect(notes.problem, text).toMatchObject({ template: t.id, asked })
      expect(setUp(notes.problem), text).not.toBeNull()
    }
  for (const r of reactions) expect(readNotes(`${r.story}\n\n${r.equation}`), r.id).toMatchObject({ type: 'counts', task: { id: r.id } })
})
