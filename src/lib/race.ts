import { near } from './check'
import { played, type DetectiveCase } from './detective'
import { playAnswer, type ProblemRun } from './problemRun'

export const MAX_ANSWERS = 40
/** Different results that fit on one screen. */
export const MAX_LANES = 8

export interface Lane {
  /** In the unit of the problem. */
  value: number
  /** How many gave this result. */
  count: number
  run: ProblemRun
  works: boolean
  /** A typical mistake that leads to this result. It is only a suspicion. */
  suspicion: string | null
}

function suspect(c: DetectiveCase, value: number): string | null {
  const known = c.mistakes.find((m) => near(value, m.value, 0.02))
  if (known) return known.label
  if (value === 0) return null
  if (near(-value, c.right.value, 0.02)) return 'Turned a sign around'
  const tens = Math.log10(Math.abs(value / c.right.value))
  return value * c.right.value > 0 && Math.round(tens) !== 0 && Math.abs(tens - Math.round(tens)) < 0.009 ? 'Slipped with the decimal point' : null
}

/** Equal results share a lane, so nobody stands there alone with a common mistake. Rounding does not matter. */
export function lanesFor(c: DetectiveCase, answers: number[]): Lane[] {
  const goal = playAnswer(c.setup, played(c, c.right)).outcome
  const lanes: Lane[] = []
  for (const value of answers) {
    const same = lanes.find((l) => l.value === value || near(value, l.value, 0.01))
    if (same) same.count++
    else {
      const own = playAnswer(c.setup, played(c, { ...c.right, value }))
      const run = own.kind === 'gauge' ? { ...own, who: 'theirs' } : own
      const works = run.outcome === goal
      lanes.push({ value, count: 1, run, works, suspicion: works ? null : suspect(c, value) })
    }
  }
  return lanes
}

/** One clock for all lanes. It starts slowly enough to see the right answer arrive, then speeds up for those who take forever. */
export function raceClock(durations: number[], right: number): { seconds: number; at: (p: number) => number } {
  const end = Math.max(...durations, right)
  if (end <= 7) return { seconds: Math.max(end, 1), at: (p) => p * end }
  const bend = Math.min(Math.max(Math.log2(end / (1.2 * right)), 1), 12)
  return { seconds: 9, at: (p) => end * p ** bend }
}
