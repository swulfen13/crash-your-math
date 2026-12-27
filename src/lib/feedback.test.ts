import { expect, it } from 'vitest'
import { check, near } from './check'
import { feedback, reactionFeedback } from './feedback'
import { react } from './reaction'
import { simulate } from './simulate'
import { numericTask, reactionTask, tasks, truthOf } from './tasks'

it('gives three hints that never contain a number', () => {
  for (const task of tasks) {
    if (task.kind !== 'numeric') continue
    for (const n of [-400, -80, -40, -10, -5, -1, 0, 0.025, 1, 2, 2.5, 4, 5, 10, 20, 50, 72, 80, 400, 518.4]) {
      if (near(n, truthOf(task))) continue
      const c = check(task, { formula: '', substitution: '', result: String(n), unit: task.units[0].label })
      const f = feedback(task, c, simulate(task, c.played!).outcome)
      expect(f.title).toBeTruthy()
      expect(f.hints).toHaveLength(3)
      expect(f.hints.every(Boolean)).toBe(true)
      expect(f.hints[0]).toMatch(/\?$/)
      expect(f.title + f.hints.join()).not.toMatch(/\d/)
    }
  }
})

it('stays calm when everything is right', () => {
  const task = numericTask('distance')
  const c = check(task, { formula: '', substitution: '', result: '40', unit: 'm' })
  expect(feedback(task, c, 'stops_at_line')).toEqual({ title: 'Stopped right at the line.', note: 'Your numbers work.', hints: [] })
})

it('names the lonely atom', () => {
  const water = reactionTask('water')
  expect(reactionFeedback(react(water, [1, 1, 1]), [1, 1, 1]).title).toBe('One oxygen atom left alone.')
  expect(reactionFeedback(react(water, [4, 2, 4]), [4, 2, 4]).note).toMatch(/smaller/)
})
