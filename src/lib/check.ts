import { chain, solveFor, withLetters } from './expression'
import { truthOf, type Env, type MistakeKind, type NumericTask } from './tasks'

export interface Answer {
  formula: string
  substitution: string
  result: string
  unit: string
}
export type Step = 'formula' | 'substitution' | 'result'
/** follows: correct on its own, but built on an earlier mistake. */
export type StepStatus = 'ok' | 'wrong' | 'follows' | 'missing' | 'unclear'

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

function parseResult(text: string, unit: string, task: NumericTask): number | null {
  const clean = text.trim().replace(/[−–]/g, '-').replace(',', '.')
  if (!/^[-+]?(\d+\.?\d*|\.\d+)(e[-+]?\d+)?$/i.test(clean)) return null
  const factor = task.units.find((u) => u.label === unit)?.toSi
  if (factor === undefined) return null
  const value = Number(clean) * factor
  return Math.abs(value) <= MAX_VALUE ? value : null
}

function classify(got: number, expected: number, fallback: MistakeKind, task: NumericTask): MistakeKind {
  if (near(expected, truthOf(task))) {
    const twin = task.twins.find((t) => near(got, t.value))
    if (twin) return twin.kind
  }
  const ratio = got / expected
  if (near(ratio, -1)) return 'sign'
  const size = Math.abs(ratio)
  const matches = (...factors: number[]) => factors.some((f) => near(size, f) || near(size, 1 / f))
  if (matches(2)) return 'factor_two'
  if (matches(3.6, 3.6 ** 2, 100, 1000)) return 'unit'
  if (matches(10)) return 'decimal'
  if (task.squareRatio && matches(task.squareRatio)) return 'square'
  return fallback
}

/** Sorts the working into formula and numbers, also when both stand on one line. */
function arrange(task: NumericTask, answer: Answer): { formula: string; substitution: string } {
  let formula = withLetters(answer.formula.trim(), task.aliases)
  let substitution = withLetters(answer.substitution.trim(), task.aliases)
  if (substitution) return { formula, substitution }
  const sides = formula.split('=')
  if (sides.length > 2) {
    formula = sides.slice(0, 2).join('=')
    substitution = `${task.target} = ${sides.slice(2).join('=')}`
  }
  const otherLetters = formula.replace(/√/g, '').replaceAll(task.target, '')
  if (formula && !/[a-zρ]/i.test(otherLetters)) {
    substitution = withLetters(answer.formula.trim(), task.aliases)
    formula = ''
  }
  return { formula, substitution }
}

export function check(task: NumericTask, answer: Answer): Check {
  const { target, known } = task
  const truth = truthOf(task)
  const envs = [known, ...task.samples]
  const { formula, substitution } = arrange(task, answer)
  const result = parseResult(answer.result, answer.unit, task)
  const steps: Record<Step, StepStatus> = { formula: 'missing', substitution: 'missing', result: result === null ? 'unclear' : 'ok' }
  let firstWrong: Check['firstWrong'] = null
  let wrongValue: number | null = null
  let expected = truth

  const fail = (step: Step, got: number, fallback: MistakeKind) => {
    steps[step] = 'wrong'
    firstWrong = { step, kind: classify(got, expected, fallback, task) }
    wrongValue = got
  }

  const values = substitution ? chain(substitution, target, known) : null

  if (formula) {
    const value = solveFor(formula, target, known)
    if (value === null) steps.formula = 'unclear'
    else {
      const holds = (change: (e: Env) => Env) =>
        envs.every((e) => {
          const got = solveFor(formula, target, change(e))
          return got !== null && near(got, e[target], 1e-6)
        })
      // s = v0²/(2a) is fine for students who use a as the size of the braking, as long as they stick to it.
      const letter = task.sizeLetter
      const asSize = (e: Env): Env => (letter ? { ...e, [letter]: Math.abs(e[letter]) } : e)
      const next = values?.[0] ?? result
      const usesSize = letter !== undefined && next !== null && holds(asSize) && Math.abs(next - truth) <= Math.abs(next - value)
      if (holds((e) => e) || usesSize) steps.formula = 'ok'
      else {
        fail('formula', value, 'formula')
        expected = value
      }
    }
  }

  if (substitution) {
    if (values === null) steps.substitution = 'unclear'
    else {
      steps.substitution = firstWrong ? 'follows' : 'ok'
      values.forEach((value, i) => {
        if (!near(value, expected)) {
          if (firstWrong) steps.substitution = 'wrong'
          else fail('substitution', value, i === 0 ? 'substitution' : 'arithmetic')
        }
        expected = value
      })
    }
  }

  if (result !== null) {
    if (near(result, expected)) steps.result = firstWrong ? 'follows' : 'ok'
    else if (firstWrong) steps.result = 'wrong'
    else fail('result', result, 'arithmetic')
  }

  const resultCorrect = result !== null && near(result, truth)
  const lucky = resultCorrect && firstWrong !== null
  const drawable = wrongValue !== null && Math.abs(wrongValue) <= MAX_VALUE
  return { steps, firstWrong, resultCorrect, lucky, played: lucky && drawable ? wrongValue : result }
}
