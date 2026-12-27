import { solveFor, type Env } from './expression'
import type { Task } from './tasks'

export interface Answer {
  formula: string
  substitution: string
  result: string
  unit: string
}
export type Step = 'formula' | 'substitution' | 'result'
/** follows: correct on its own, but built on an earlier mistake. */
export type StepStatus = 'ok' | 'wrong' | 'follows' | 'missing' | 'unclear'
export type MistakeKind = 'sign' | 'factor_two' | 'square' | 'unit' | Step | 'arithmetic'

export interface Check {
  steps: Record<Step, StepStatus>
  firstWrong: { step: Step; kind: MistakeKind } | null
  resultCorrect: boolean
  /** The final number fits although a step before it is wrong. */
  lucky: boolean
  /** SI value the scene should act out, or null if there is nothing to play. */
  played: number | null
}

export const TOLERANCE = 0.02
/** Beyond this nothing sensible can be drawn. */
const MAX_VALUE = 1e12

export function near(x: number, y: number, tolerance = TOLERANCE): boolean {
  return Math.abs(x - y) <= tolerance * Math.abs(y)
}

/** Same motion family with other numbers, so a formula cannot pass by coincidence. */
function samples(task: Task): Env[] {
  return [[task.v0, 2 * task.line / task.v0], [7, 3], [13, 11]].map(([v0, t]) => ({ v0, t, a: -v0 / t, s: (v0 * t) / 2 }))
}

function parseResult(text: string, unit: string, task: Task): number | null {
  const clean = text.trim().replace(/[−–]/g, '-').replace(',', '.')
  if (!/^[-+]?(\d+\.?\d*|\.\d+)(e[-+]?\d+)?$/i.test(clean)) return null
  const factor = task.units.find((u) => u.label === unit)?.toSi
  if (factor === undefined) return null
  const value = Number(clean) * factor
  return Math.abs(value) <= MAX_VALUE ? value : null
}

function classify(got: number, expected: number, step: Step, task: Task): MistakeKind {
  const ratio = got / expected
  if (near(ratio, -1)) return 'sign'
  const size = Math.abs(ratio)
  const matches = (...factors: number[]) => factors.some((f) => near(size, f) || near(size, 1 / f))
  if (matches(2)) return 'factor_two'
  if (matches(3.6, 3.6 ** 2, 100, 1000)) return 'unit'
  if (matches(task.v0)) return 'square'
  return step === 'result' ? 'arithmetic' : step
}

export function check(task: Task, answer: Answer): Check {
  const envs = samples(task)
  const env = envs[0]
  const result = parseResult(answer.result, answer.unit, task)
  const steps: Record<Step, StepStatus> = { formula: 'missing', substitution: 'missing', result: result === null ? 'unclear' : 'ok' }
  let firstWrong: Check['firstWrong'] = null
  let wrongValue: number | null = null
  let expected = task.truth

  const fail = (step: Step, got: number) => {
    steps[step] = 'wrong'
    firstWrong = { step, kind: classify(got, expected, step, task) }
    wrongValue = got
  }

  const substitution = answer.substitution.trim() ? solveFor(answer.substitution, task.target, env) : null

  if (answer.formula.trim()) {
    const value = solveFor(answer.formula, task.target, env)
    if (value === null) steps.formula = 'unclear'
    else {
      const holds = (list: Env[]) =>
        list.every((e) => {
          const got = solveFor(answer.formula, task.target, e)
          return got !== null && near(got, e[task.target], 1e-6)
        })
      // s = v0²/(2a) is fine for students who use a as the size of the braking, as long as they stick to it.
      const next = substitution ?? result
      const usesSize = task.target === 's' && next !== null && next > 0 && holds(envs.map((e) => ({ ...e, a: Math.abs(e.a) })))
      if (holds(envs) || usesSize) steps.formula = 'ok'
      else {
        fail('formula', value)
        expected = value
      }
    }
  }

  if (answer.substitution.trim()) {
    if (substitution === null) steps.substitution = 'unclear'
    else {
      if (near(substitution, expected)) steps.substitution = firstWrong ? 'follows' : 'ok'
      else if (firstWrong) steps.substitution = 'wrong'
      else fail('substitution', substitution)
      expected = substitution
    }
  }

  if (result !== null) {
    if (near(result, expected)) steps.result = firstWrong ? 'follows' : 'ok'
    else if (firstWrong) steps.result = 'wrong'
    else fail('result', result)
  }

  const resultCorrect = result !== null && near(result, task.truth)
  const lucky = resultCorrect && firstWrong !== null
  const drawable = wrongValue !== null && Math.abs(wrongValue) <= MAX_VALUE
  return { steps, firstWrong, resultCorrect, lucky, played: lucky && drawable ? wrongValue : result }
}
