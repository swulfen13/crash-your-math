import { describe, expect, it } from 'vitest'
import { countFeedback, playCounts } from '../lib/counts'
import { parseCoefficients, react } from '../lib/reaction'
import { samples } from '../lib/samples'
import { tasks, termsOf } from '../lib/tasks'
import { elements } from './elements'
import { molecules } from './molecules'
import { partsFor } from './parts'
import { halfWidth, levelAt, vessels } from './vessels'

describe('library', () => {
  it('molecules contain exactly the atoms of their formula', () => {
    for (const m of Object.values(molecules)) {
      const wanted: Record<string, number> = {}
      for (const [, e, n] of m.formula.matchAll(/([A-Z][a-z]?)(\d*)/g)) wanted[e] = (wanted[e] ?? 0) + Number(n || 1)
      const drawn: Record<string, number> = {}
      for (const a of m.atoms) {
        drawn[a.element] = (drawn[a.element] ?? 0) + 1
        expect(elements[a.element]).toBeDefined()
      }
      expect(drawn).toEqual(wanted)
    }
  })

  it('liquid levels hold the right volume in every glass', () => {
    for (const v of Object.values(vessels)) {
      const volume = (h: number) => {
        let sum = 0
        for (let i = 0; i < 2000; i++) sum += halfWidth(v, (h * (i + 0.5)) / 2000) ** 2 * h
        return sum
      }
      for (const f of [0, 0.25, 0.625, 1]) expect(volume(levelAt(v, f)) / volume(1)).toBeCloseTo(f, 4)
    }
  })

  it('every problem uses parts that exist', () => {
    for (const t of tasks) if (t.kind === 'numeric') expect(partsFor(t.scene).ids).toContain(t.part)
  })

  it('every task with whole numbers has an example that goes wrong', () => {
    for (const t of tasks) {
      if (t.kind === 'numeric') continue
      const sample = samples[t.id]
      if (!('coefficients' in sample)) throw new Error(t.id)
      const counts = parseCoefficients(sample.coefficients.map((c) => c.text), termsOf(t))
      expect(counts, t.id).not.toContain(null)
      expect(countFeedback(t, playCounts(t, counts as number[]), counts as number[]).hints, t.id).toHaveLength(3)
    }
  })

  it('every reaction can be balanced as in its solution, and its example is not balanced', () => {
    for (const t of tasks) {
      if (t.kind !== 'reaction') continue
      expect(react(t, t.balanced!).outcome, t.id).toBe('balanced')
      const sample = samples[t.id]
      if (!('coefficients' in sample)) throw new Error(t.id)
      expect(react(t, sample.coefficients.map((c) => Number(c.text))).outcome, t.id).not.toBe('balanced')
    }
  })
})
