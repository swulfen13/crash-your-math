import { elements } from '../library/elements'
import type { Check, Step } from './check'
import type { ChargeRun } from './charges'
import type { ReactionRun } from './reaction'
import type { Outcome } from './simulate'
import type { MistakeKind, NumericTask } from './tasks'

type NumericOutcome = Exclude<Outcome, (ReactionRun | ChargeRun)['outcome']>

const TITLES: Record<NumericOutcome, string> = {
  stops_at_line: 'Stopped right at the line.',
  stops_short: 'It stopped before the line.',
  stops_past: 'It rolled past the line.',
  runs_backwards: 'It went backwards.',
  never_stops: 'It never stopped.',
  never_moves: 'It stopped before it even moved.',
  lands_at_goal: 'Right at the goal.',
  lands_short: 'It came down before the goal.',
  lands_far: 'It flew over the goal and kept going.',
  wrong_way: 'It flew the wrong way.',
  never_flies: 'It never left the ground.',
  caught: 'Caught on the balcony.',
  too_low: 'It was below the balcony when it should be caught.',
  too_high: 'It was above the balcony when it should be caught.',
  flies_to_space: 'It never came back down.',
  underground: 'It went into the ground.',
  fits: 'Exactly the amount you need.',
  too_little: 'That is not enough solution.',
  too_much: 'That is more solution than you need.',
  overflows: 'It overflowed.',
  lands: 'It landed exactly on the ground.',
  stops_in_air: 'It stopped in mid-air.',
  into_ground: 'It went right into the ground.',
  falls_up: 'It fell upwards.',
  too_small: 'That is too little.',
  just_right: 'Exactly right.',
  too_big: 'That is too much.',
  upside_down: 'It goes the wrong way.',
  less_than_nothing: 'There is nothing to pour.',
}

/** First an open question, then a closer look. For signs the closer look comes from the task. */
const HINTS: Record<MistakeKind, [string, string]> = {
  sign: ['Which sign could cause that?', ''],
  factor_two: ['Is every factor from the formula still there?', 'Compare your line with the formula in your notes, piece by piece. Look for a two or a one half.'],
  square: ['Which quantity has to be squared?', 'One quantity counts twice in this formula. Say the formula out loud and compare.'],
  root: ['Is your number already the one you are looking for, or still its square?', 'Look at the left side of your formula. If there is a square on it, one more step is missing.'],
  unit: ['Do all your numbers use the same units?', 'Write the unit behind every number, then check whether the unit you chose for the result fits.'],
  missing: ['Does every quantity from the formula show up in your numbers?', 'Say in words what the result depends on. Something that acts on everything on Earth is easy to forget.'],
  decimal: ['Where does the decimal point belong?', 'Estimate first without a calculator. Is your result a sensible size?'],
  formula: ['Does your formula really connect these quantities?', 'Calculate with the units alone. Does the right unit come out?'],
  substitution: ['Does each number stand where its letter was?', 'Go through your formula letter by letter and look up each number in the problem.'],
  arithmetic: ['What do you get if you work it out once more, slowly?', 'Work out the top and the bottom separately, then put them together.'],
}

const WHERE: Record<Step, string> = {
  formula: 'Take another look at your formula.',
  substitution: 'Take another look at the line with the numbers.',
  result: 'Take another look at how you got to your result.',
}

export interface Feedback {
  title: string
  note: string | null
  /** Three steps, from open to close. Empty when everything is right. */
  hints: string[]
}

/** What the scene shows, when the general title would not fit it. */
export type Titles = Partial<Record<NumericOutcome, string>>

export const titleOf = (outcome: NumericOutcome, titles: Titles = {}) => titles[outcome] ?? TITLES[outcome]

export function feedback(task: NumericTask, check: Check, outcome: NumericOutcome, titles: Titles = {}): Feedback {
  const title = titleOf(outcome, titles)
  if (!check.firstWrong) {
    const unread = check.steps.formula === 'unclear' || check.steps.substitution === 'unclear'
    return { title, note: unread ? 'Your result works. I could not read all of your working.' : 'Your numbers work.', hints: [] }
  }
  const { step, kind } = check.firstWrong
  const [question, closer] = HINTS[kind]
  return {
    title,
    note: check.lucky ? `Your final number fits, but only by luck. This is what your ${step === 'formula' ? 'formula' : 'line with the numbers'} says.` : null,
    hints: [question, WHERE[step], kind === 'sign' ? task.signHint : closer],
  }
}

function listAtoms(atoms: Record<string, number>): string {
  return Object.entries(atoms)
    .map(([e, n]) => `${n === 1 ? 'one' : n} ${elements[e].name} atom${n === 1 ? '' : 's'}`)
    .join(' and ')
}

export function reactionFeedback(run: ReactionRun, coefficients: number[], possible = true): Feedback {
  if (run.outcome === 'balanced') {
    const shared = [2, 3, 5, 7, 11].some((d) => coefficients.every((c) => c % d === 0))
    return { title: 'Every atom found its place.', note: shared ? 'Balanced. Can you do it with smaller numbers?' : 'Your equation is balanced.', hints: [] }
  }
  const left = listAtoms(run.leftOver)
  const missing = listAtoms(run.missing)
  const text = [left && `${left} left alone`, missing && `${missing} missing`].filter(Boolean).join(', ')
  const element = elements[Object.keys({ ...run.leftOver, ...run.missing })[0]].name
  return {
    title: `${text[0].toUpperCase()}${text.slice(1)}.`,
    note: possible ? null : 'I found no numbers that balance this equation. Check the formulas first.',
    hints: [
      'How many atoms of each kind are on the left, and how many on the right?',
      `Start with ${element}. Count it on both sides.`,
      'You can only change the numbers in front. Each one changes every atom in its molecule, so count again after each step.',
    ],
  }
}
