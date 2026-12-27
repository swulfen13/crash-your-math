import { describe, expect, it } from 'vitest'
import { near } from './check'
import { allCases, caseFor, kindCount, played } from './detective'
import { playAnswer } from './problemRun'
import { caseHash, classHash, notesHash, readHash } from './share'

describe('detective cases', () => {
  it('the right line is right, and every mistake shows and differs from the others', () => {
    for (const c of allCases()) {
      const truth = c.setup.all[c.symbol]
      const name = `${c.story} ${c.mistakes[c.culprit].label}`
      expect(near(played(c, c.right), truth, 0.005), name).toBe(true)
      expect(playAnswer(c.setup, played(c, c.right)).outcome).toBe(playAnswer(c.setup, truth).outcome)
      const values = c.mistakes.map((m) => played(c, m))
      expect(values.every(Number.isFinite), name).toBe(true)
      for (const [i, a] of values.entries()) {
        expect(playAnswer(c.setup, a).outcome, name).not.toBe(playAnswer(c.setup, truth).outcome)
        for (const b of values.slice(i + 1)) expect(near(a, b, 0.08), `${name}: ${a} ${b}`).toBe(false)
      }
    }
  })

  it('the same number is always the same case, and all kinds and mistakes come up', () => {
    expect(caseFor(7).story).toBe(caseFor(7).story)
    const seen = new Set(Array.from({ length: 1500 }, (_, i) => `${caseFor(i).story}|${caseFor(i).culprit}`))
    expect(seen.size).toBe(allCases().length)
    expect(new Set(Array.from({ length: kindCount }, (_, i) => caseFor(i).setup.template.id)).size).toBe(kindCount)
  })
})

describe('links', () => {
  it('bring notes over unchanged, with every special character', () => {
    const notes = { text: 'Ein Stein fällt aus 20 m Höhe.\n√(2·20/9.81) = 2 s\nMg²⁺ 😀', template: 'fall', asked: 't' }
    expect(readHash(notesHash(notes))).toEqual({ type: 'notes', notes })
    expect(notesHash(notes)).toMatch(/^#notes=[\w-]+$/)
    expect(readHash(caseHash(42))).toEqual({ type: 'case', seed: 42 })
  })

  it('carry the results of a class', () => {
    const link = { problem: 'braking-0', answers: [40, 518.4, -40, 1e-9] }
    expect(readHash(classHash(link.problem, link.answers))).toEqual({ type: 'class', ...link })
    expect(readHash(classHash('gas-1', []))).toEqual({ type: 'class', problem: 'gas-1', answers: [] })
    expect(readHash(classHash('gas-1', Array(500).fill(1)))).toBeNull()
  })

  it.each(['#class=', '#class=braking-0_', '#class=braking-0_1.2.3', '', '#', '#notes=', '#notes=%%%', '#notes=abc', '#case=-1', '#case=1e9', '#other'])('ignores %j', (hash) => {
    expect(readHash(hash)).toBeNull()
  })

  it('ignores a link with far too much text', () => {
    expect(readHash(notesHash({ text: 'a'.repeat(5000) }))).toBeNull()
  })
})
