import { useMemo, useRef, useState } from 'react'
import { check, type Answer, type Check } from '../lib/check'
import { countFeedback, playCounts } from '../lib/counts'
import { feedback, type Feedback } from '../lib/feedback'
import { parseCoefficients } from '../lib/reaction'
import { toAnswer, type Reading } from '../lib/reading'
import { simulate, type Run } from '../lib/simulate'
import { termsOf, truthOf, type Task } from '../lib/tasks'
import { partsFor } from '../library/parts'
import { Compare } from './Compare'
import { EquationSheet } from './EquationSheet'
import { InputPicker, type Mode } from './InputPicker'
import { MathText } from './MathText'
import { PartPicker } from './PartPicker'
import { Result } from './Result'
import { SheetView, type Sheet } from './SheetView'
import { Stage } from './Stage'
import { Worksheet } from './Worksheet'

interface Attempt {
  id: number
  run: Run
  feedback: Feedback
  right: boolean
}

/** Same character as in the problem text. */
const prettyV0 = (text: string) => text.replace(/v0/g, 'v₀')

/** Everything for one problem. Mounted anew for each problem, so no state leaks between them. */
export function TaskView({ task, siblings, onSwitch }: { task: Task; siblings: Task[]; onSwitch: (task: Task) => void }) {
  const [part, setPart] = useState(task.kind === 'numeric' ? task.part : '')
  const [mode, setMode] = useState<Mode>('example')
  const [sheet, setSheet] = useState<Sheet | null>(null)
  const [other, setOther] = useState<string[]>([])
  const [answer, setAnswer] = useState<Answer>({ formula: '', substitution: '', result: '', unit: task.kind === 'numeric' ? task.units[0].label : '' })
  const [coefficients, setCoefficients] = useState<string[]>(() => (task.kind === 'numeric' ? [] : termsOf(task).map(() => '')))
  const [unsure, setUnsure] = useState<string[]>([])
  const [checked, setChecked] = useState<Check | null>(null)
  const [pressed, setPressed] = useState(false)
  const [attempts, setAttempts] = useState<Attempt[]>([])
  const [ended, setEnded] = useState(false)
  const scene = useRef<HTMLElement>(null)
  const work = useRef<HTMLFormElement>(null)

  // Only the first frame of this run is ever shown.
  const idle = useMemo<Run>(
    () => (task.kind === 'numeric' ? simulate(task, truthOf(task)) : playCounts(task, termsOf(task).map(() => 1))),
    [task],
  )
  const current = attempts.at(-1) ?? null
  const mistake = attempts.findLast((a) => !a.right)

  function scrollTo(target: 'scene' | 'work') {
    // On wide screens the scene sits next to the working, so it only moves if it is out of view.
    const block = target === 'scene' && window.innerWidth >= 1024 ? 'nearest' : 'start'
    requestAnimationFrame(() => (target === 'scene' ? scene : work).current?.scrollIntoView?.({ behavior: 'smooth', block }))
  }

  function takeReading(reading: Reading, from: Sheet) {
    let nextAnswer = answer
    let nextCoefficients = coefficients
    if (task.kind !== 'numeric' && 'coefficients' in reading) {
      nextCoefficients = reading.coefficients.map((c) => c.text)
      setCoefficients(nextCoefficients)
      setUnsure(reading.coefficients.flatMap((c, i) => (c.sure ? [] : [String(i)])))
    } else if (task.kind === 'numeric' && !('coefficients' in reading)) {
      const read = toAnswer(task, reading)
      nextAnswer = { ...read.answer, formula: prettyV0(read.answer.formula), substitution: prettyV0(read.answer.substitution) }
      setAnswer(nextAnswer)
      setUnsure(read.unsure)
      setOther(reading.other)
    }
    setSheet(from)
    setChecked(null)
    setPressed(false)
    // The stored example needs no checking. A real reading is always confirmed by the student first.
    if (from.type === 'example') play(nextAnswer, nextCoefficients)
    else scrollTo('work')
  }

  function changeMode(next: Mode) {
    setMode(next)
    setSheet(null)
    setOther([])
    setUnsure([])
  }

  function play(answer: Answer, coefficients: string[]) {
    setPressed(true)
    let made: Omit<Attempt, 'id' | 'right'>
    if (task.kind === 'numeric') {
      const result = check(task, answer)
      setChecked(result)
      if (result.played === null) return
      const run = simulate(task, result.played)
      made = { run, feedback: feedback(task, result, run.outcome) }
    } else {
      const numbers = parseCoefficients(coefficients, termsOf(task))
      if (numbers.some((n) => n === null)) return
      const run = playCounts(task, numbers as number[])
      made = { run, feedback: countFeedback(task, run, numbers as number[]) }
    }
    setEnded(false)
    setAttempts((list) => [...list, { ...made, id: list.length + 1, right: made.feedback.hints.length === 0 }])
    scrollTo('scene')
  }

  const showWork = mode === 'type' || sheet !== null
  return (
    <>
      <main className="mt-6 grid gap-8 lg:grid-cols-[5fr_7fr] lg:gap-12">
        <section className="border-l-2 border-grid bg-paper py-2 pl-4 sm:pl-6">
          <label className="mb-3 flex flex-wrap items-center gap-x-3">
            <span className="font-bold">Problem</span>
            <select value={task.id} onChange={(e) => onSwitch(siblings.find((t) => t.id === e.target.value)!)} className="h-11 border-b-2 border-ink bg-paper px-1">
              {siblings.map((t) => <option key={t.id} value={t.id}>{t.title}</option>)}
            </select>
          </label>
          <h1 className="text-3xl font-bold text-balance">{task.title}</h1>
          <p className="mt-2 max-w-prose text-lg">{task.story}</p>
          <div className="mt-3 mb-5 flex flex-wrap items-center gap-x-6 text-lg">
            {task.given.map((g) => <MathText key={g} text={g} />)}
          </div>

          {sheet === null ? (
            <InputPicker task={task} mode={mode} onMode={changeMode} onRead={takeReading} />
          ) : (
            <div className="flex items-start gap-4">
              <SheetView sheet={sheet} task={task} className="max-h-44 w-40 border border-ink" />
              <div>
                <h2 className="text-xl font-bold">This is what I read</h2>
                <p className="mt-1">Change anything I got wrong.</p>
                <button type="button" onClick={() => changeMode(mode)} className="mt-2 min-h-11 underline underline-offset-4">Use another sheet</button>
              </div>
            </div>
          )}

          {showWork && (
            <form
              ref={work}
              tabIndex={-1}
              aria-label="Your working"
              onSubmit={(e) => {
                e.preventDefault()
                play(answer, coefficients)
              }}
              className="mt-6 scroll-m-4 space-y-5 outline-none!"
            >
              {task.kind === 'numeric' ? (
                <Worksheet
                  task={task}
                  answer={answer}
                  unsure={unsure}
                  check={checked}
                  onChange={(field, value) => {
                    setAnswer((a) => ({ ...a, [field]: prettyV0(value) }))
                    setUnsure((u) => u.filter((f) => f !== field))
                  }}
                />
              ) : (
                <EquationSheet
                  task={task}
                  coefficients={coefficients}
                  unsure={unsure}
                  checked={pressed}
                  onChange={(index, value) => {
                    setCoefficients((c) => c.map((old, i) => (i === index ? value : old)))
                    setUnsure((u) => u.filter((f) => f !== String(index)))
                  }}
                />
              )}
              {other.length > 0 && <p className="text-soft">Also on your sheet, not used: {other.join(' | ')}</p>}
              <button type="submit" className="h-13 w-full bg-ink px-6 text-lg font-bold text-paper hover:bg-black sm:w-auto">Play my answer</button>
              {task.kind === 'numeric' && mode === 'type' && (
                <p className="text-soft">Only the result is required. With your formula and numbers, the app can find the step where it went wrong.</p>
              )}
            </form>
          )}
        </section>

        <section ref={scene} aria-label="What happens" className={`scroll-m-4 lg:sticky lg:top-6 lg:self-start ${current ? 'max-lg:min-h-svh' : ''}`}>
          {/* The reserved height lets a phone scroll the scene to the top before the result appears. */}
          <div className="bg-paper">
          <Stage
            task={task}
            part={part}
            run={current?.run ?? idle}
            play={current?.id ?? null}
            onEnd={() => setEnded(true)}
            cover={sheet && attempts.length <= 1 ? <SheetView sheet={sheet} task={task} className="h-full" /> : undefined}
          />
          {task.kind === 'numeric' && <PartPicker scene={task.scene} library={partsFor(task.scene)} value={part} onChange={setPart} />}
          <div aria-live="polite" className="mt-3">
            {current && ended && <Result
                key={current.id}
                task={task}
                feedback={current.feedback}
                onFix={() => {
                  work.current?.focus({ preventScroll: true })
                  scrollTo('work')
                }}
              />}
            {!current && <p className="text-lg text-soft">Your own numbers decide what happens here.</p>}
          </div>
          </div>
        </section>
      </main>
      {current?.right && ended && mistake && <Compare key={current.id} task={task} part={part} before={mistake.run} after={current.run} />}
    </>
  )
}
