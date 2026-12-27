import { describe, expect, it } from 'vitest'
import { classProblems, problemFor } from './detective'
import { lanesFor, raceClock } from './race'

describe('a class race', () => {
  it('knows for every problem what works and which mistake fits', () => {
    for (const name of classProblems) {
      const c = problemFor(name)!
      const lanes = lanesFor(c, [c.right.value, ...c.mistakes.map((m) => m.value)])
      expect(lanes.map((l) => l.works), name).toEqual([true, ...c.mistakes.map(() => false)])
      expect(lanes.slice(1).map((l) => l.suspicion), name).toEqual(c.mistakes.map((m) => m.label))
      expect(lanes[0].suspicion).toBeNull()
    }
  })

  it('puts equal and rounded results together', () => {
    const c = problemFor('fall-0')!
    expect(lanesFor(c, [2.02, 2, 2.019, 5, 2.02]).map((l) => [l.value, l.count])).toEqual([[2.02, 4], [5, 1]])
  })

  it('names a turned sign and a slipped point, and admits when nothing fits', () => {
    const c = problemFor('braking-0')!
    expect(lanesFor(c, [-40, 400, 57, 0]).map((l) => l.suspicion)).toEqual(['Turned a sign around', 'Slipped with the decimal point', null, null])
  })

  it('an unknown problem is no problem', () => {
    expect(problemFor('braking-9')).toBeNull()
    expect(problemFor('nothing-0')).toBeNull()
  })
})

describe('the clock', () => {
  it('runs in real time when everybody is quick', () => {
    const clock = raceClock([4, 5], 4)
    expect(clock.seconds).toBe(5)
    expect(clock.at(0.5)).toBe(2.5)
  })
  it('shows the right answer arriving before it speeds up', () => {
    const clock = raceClock([51.84, 4], 4)
    expect(clock.seconds).toBe(9)
    expect(clock.at(0.5)).toBeCloseTo(4.8)
    expect(clock.at(1)).toBe(51.84)
  })
})
