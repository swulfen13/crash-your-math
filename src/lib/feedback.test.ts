import { expect, it } from 'vitest'
import { check } from './check'
import { feedback } from './feedback'
import { simulate } from './simulate'
import { tasks } from './tasks'

it('asks a question and never gives the solution away', () => {
  for (const task of tasks)
    for (const n of [-400, -80, -40, -5, 0, 2, 5, 10, 80, 518.4]) {
      if (n === task.truth) continue
      const c = check(task, { formula: '', substitution: '', result: String(n), unit: task.units[0].label })
      const f = feedback(c, simulate(task, c.played!).outcome)
      expect(f.question).toMatch(/\?$/)
      expect(f.title + f.question).not.toMatch(/\d/)
    }
})

it('stays calm when everything is right', () => {
  const c = check(tasks[0], { formula: '', substitution: '', result: '40', unit: 'm' })
  expect(feedback(c, 'stops_at_line').question).toBeNull()
})
