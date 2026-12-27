import type { Answer } from './check'
import type { NumericTask } from './tasks'

export interface ReadText {
  text: string
  sure: boolean
}
export interface NumericReading {
  formula: ReadText
  substitution: ReadText
  result: ReadText
  unit: ReadText
  /** Lines on the sheet that fit none of the fields. */
  other: string[]
}
export interface ReactionReading {
  coefficients: ReadText[]
}
/** A page of free notes, copied as text. */
export interface NotesReading {
  text: string
  unsure: string[]
  kind: string
  asked: string
}
export type Reading = NumericReading | ReactionReading

/** Only layout is changed here, never a value. An unknown unit stays empty, so the student is asked. */
export function toAnswer(task: NumericTask, reading: NumericReading): { answer: Answer; unsure: string[] } {
  const plain = (u: string) => u.toLowerCase().replace(/[\s^]/g, '').replace(/²/g, '2').replace(/^lit(er|re)s?$/, 'l')
  const unit = task.units.find((u) => plain(u.label) === plain(reading.unit.text))?.label ?? ''
  const keys = ['formula', 'substitution', 'result', 'unit'] as const
  return {
    answer: { formula: reading.formula.text, substitution: reading.substitution.text, result: reading.result.text, unit },
    unsure: keys.filter((k) => !reading[k].sure),
  }
}
