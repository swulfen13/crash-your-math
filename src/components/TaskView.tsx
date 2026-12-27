import { useMemo, useRef, useState } from 'react'
import { check, type Answer, type Check } from '../lib/check'
import { feedback, reactionFeedback, type Feedback } from '../lib/feedback'
import { parseCoefficients, react } from '../lib/reaction'
import { toAnswer, type Reading } from '../lib/reading'
import { simulate, type Run } from '../lib/simulate'
import { truthOf, type Task } from '../lib/tasks'
import { Compare } from './Compare'
import { EquationSheet } from './EquationSheet'
import { InputPicker, type Mode } from './InputPicker'
import { MathText } from './MathText'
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

/** Everything for one problem. Mounted anew for each problem, so no state leaks between them. */
export function TaskView({ task }: { task: Task }) {
  const [mode, setMode] = useState<Mode>('example')
  const [sheet, setSheet] = useState<Sheet | null>(null)
  const [other, setOther] = useState<string[]>([])
  const [answer, setAnswer] = useState<Answer>({ formula: '', substitution: '', result: '', unit: task.kind === 'numeric' ? task.units[0].label : '' })
  const [coefficients, setCoefficients] = useState<string[]>(() => (task.kind === 'reaction' ? [...task.reactants, ...task.products].map(() => '') : []))
  const [unsure, setUnsure] = useState<string[]>([])
  const [checked, setChecked] = useState<Check | null>(null)
  const [pressed, setPressed] = useState(false)
  const [attempts, setAttempts] = useState<Attempt[]>([])
  const [ended, setEnded] = useState(false)
  const scene = useRef<HTMLElement>(null)
  const work = useRef<HTMLFormElement>(null)

  // Only the first frame of this run is ever shown.
  const idle = useMemo<Run>(
    () => (task.kind === 'numeric' ? simulate(task, truthOf(task)) : react(task, [...task.reactants, ...task.products].map(() => 1))),
    [task],
  )
  const current = attempts.at(-1) ?? null
  const mistake = attempts.findLast((a) => !a.right)

  function takeReading(reading: Reading, from: Sheet) {
    if (task.kind === 'reaction' && 'coefficients' in reading) {
      setCoefficients(reading.coefficients.map((c) => c.text))
      setUnsure(reading.coefficients.flatMap((c, i) => (c.sure ? [] : [String(i)])))
    } else if (task.kind === 'numeric' && !('coefficients' in reading)) {
      const read = toAnswer(task, reading)
      setAnswer(read.answer)
      setUnsure(read.unsure)
      setOther(reading.other)
    }
    setSheet(from)
    setChecked(null)
    setPressed(false)
    requestAnimationFrame(() => work.current?.scrollIntoView?.({ behavior: 'smooth', block: 'nearest' }))
  }

  function changeMode(next: Mode) {
    setMode(next)
    setSheet(null)
    setOther([])
    setUnsure([])
  }

  function play() {
    setPressed(true)
    let made: Omit<Attempt, 'id' | 'right'>
    if (task.kind === 'numeric') {
      const result = check(task, answer)
      setChecked(result)
      if (result.played === null) return
      const run = simulate(task, result.played)
      made = { run, feedback: feedback(task, result, run.outcome) }
    } else {
      const numbers = parseCoefficients(coefficients)
      if (numbers.some((n) => n === null)) return
      const run = react(task, numbers as number[])
      made = { run, feedback: reactionFeedback(run, numbers as number[]) }
    }
    setEnded(false)
    setAttempts((list) => [...list, { ...made, id: list.length + 1, right: made.feedback.hints.length === 0 }])
    scene.current?.scrollIntoView?.({ behavior: 'smooth', block: 'nearest' })
  }

  const showWork = mode === 'type' || sheet !== null
  return (
    <>
      <main className="mt-6 grid gap-8 lg:grid-cols-[5fr_7fr] lg:gap-12">
        <section className="border-l-2 border-margin bg-paper py-2 pl-4 sm:pl-6">
          <h1 className="text-3xl font-bold text-balance">{task.title}</h1>
          <p className="mt-2 max-w-prose text-lg">{task.story}</p>
          <p className="mt-3 mb-6 flex flex-wrap gap-x-6 text-lg">
            {task.given.map((g) => <MathText key={g} text={g} />)}
          </p>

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
              onSubmit={(e) => {
                e.preventDefault()
                play()
              }}
              className="mt-6 scroll-m-4 space-y-5"
            >
              {task.kind === 'numeric' ? (
                <Worksheet
                  task={task}
                  answer={answer}
                  unsure={unsure}
                  check={checked}
                  onChange={(field, value) => {
                    setAnswer((a) => ({ ...a, [field]: value }))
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

        <section ref={scene} aria-label="What happens" className="scroll-m-4 bg-paper lg:sticky lg:top-6 lg:self-start">
          <Stage
            task={task}
            run={current?.run ?? idle}
            play={current?.id ?? null}
            onEnd={() => setEnded(true)}
            cover={sheet && attempts.length <= 1 ? <SheetView sheet={sheet} task={task} className="h-full" /> : undefined}
          />
          <div aria-live="polite" className="mt-3 min-h-28">
            {current && ended && <Result key={current.id} task={task} feedback={current.feedback} />}
            {!current && <p className="text-lg text-soft">Your own numbers decide what happens here.</p>}
          </div>
        </section>
      </main>
      {current?.right && ended && mistake && <Compare key={current.id} task={task} before={mistake.run} after={current.run} />}
    </>
  )
}
