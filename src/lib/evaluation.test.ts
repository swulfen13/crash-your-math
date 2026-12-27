import { expect, it } from 'vitest'
import { near } from './check'
import { classProblems, played, problemFor, type Mistake } from './detective'
import { checkWorking, readNotes } from './notes'
import { playAnswer } from './problemRun'

/** Writes every ready problem down as a typed note, once right and once with each typical mistake. */
function evaluateAll() {
  const count = { problems: 0, notes: 0, right: 0, wrong: 0, understood: 0, falseAlarms: 0, found: 0 }
  const misses: string[] = []
  for (const name of classProblems) {
    const c = problemFor(name)!
    count.problems++
    const goal = playAnswer(c.setup, played(c, c.right)).outcome
    const go = (m: Mistake, isRight: boolean) => {
      const result = Number(m.value.toPrecision(3))
      const text = `${c.story}\n${c.symbol} = ${m.line} = ${result}${c.unit === 'pH' ? '' : ` ${c.unit}`}`
      count.notes++
      count[isRight ? 'right' : 'wrong']++
      const notes = readNotes(text)
      const checked = notes?.type === 'problem' && notes.working ? checkWorking(notes.problem, notes.working) : null
      const understood = checked !== null && checked.setup.template.id === c.setup.template.id && checked.setup.asked.symbol === c.symbol && near(checked.played, played(c, { ...m, value: result }), 0.02)
      if (understood) count.understood++
      else misses.push(`not understood: ${text}`)
      if (!checked) return
      const alarm = checked.check.firstWrong !== null || playAnswer(checked.setup, checked.played).outcome !== goal
      if (isRight && alarm) count.falseAlarms++, misses.push(`false alarm: ${text}`)
      if (!isRight && understood && alarm) count.found++
      else if (!isRight) misses.push(`not found: ${text}`)
    }
    go(c.right, true)
    for (const m of c.mistakes) go(m, false)
  }
  return { count, misses }
}

it('finds the mistakes in typed notes without accusing right ones', () => {
  const { count, misses } = evaluateAll()
  expect(misses).toEqual([])
  expect(count).toEqual({ problems: 55, notes: 227, right: 55, wrong: 172, understood: 227, falseAlarms: 0, found: 172 })
})
