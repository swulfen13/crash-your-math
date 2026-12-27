import type { Check, MistakeKind } from './check'
import type { Outcome } from './simulate'

const TITLES: Record<Outcome, string> = {
  stops_at_line: 'Stopped right at the line.',
  stops_short: 'Your car stopped before the line.',
  stops_past: 'Your car rolled past the line.',
  runs_backwards: 'Your car went backwards.',
  never_stops: 'Your car never stopped.',
  never_moves: 'Your car stopped before it even moved.',
}

const QUESTIONS: Record<MistakeKind, string> = {
  sign: 'Which sign could cause that?',
  factor_two: 'Is every factor from the formula still there?',
  square: 'Which quantity has to be squared?',
  unit: 'Do all your numbers use the same units?',
  formula: 'Which formula connects speed, acceleration and distance without the time?',
  substitution: 'Does each number stand where its letter was?',
  arithmetic: 'What do you get if you work out the last line once more, slowly?',
  result: 'What do you get if you work out the last line once more, slowly?',
}

export interface Feedback {
  title: string
  question: string | null
  note: string | null
}

export function feedback(check: Check, outcome: Outcome): Feedback {
  if (!check.firstWrong) return { title: TITLES[outcome], question: null, note: 'Your numbers work.' }
  // The scene can look fine when a mistake is hidden in the working, so never claim success here.
  const { step, kind } = check.firstWrong
  const question = outcome === 'never_stops' && kind === 'sign' ? 'What does the sign of the acceleration tell the car to do?' : QUESTIONS[kind]
  return {
    title: TITLES[outcome],
    question,
    note: check.lucky ? `Your final number fits, but only by luck. This is what your ${step === 'formula' ? 'formula' : 'line with the numbers'} says.` : null,
  }
}
