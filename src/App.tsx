import { useRef, useState } from 'react'
import { MathText } from './components/MathText'
import { Scene } from './components/Scene'
import { Worksheet } from './components/Worksheet'
import { check, type Answer, type Check } from './lib/check'
import { feedback } from './lib/feedback'
import { simulate, type Run } from './lib/simulate'
import { tasks, type Task } from './lib/tasks'

const empty = (task: Task): Answer => ({ formula: '', substitution: '', result: '', unit: task.units[0].label })

export default function App() {
  const [task, setTask] = useState(tasks[0])
  const [answer, setAnswer] = useState(() => empty(tasks[0]))
  const [checked, setChecked] = useState<Check | null>(null)
  const [run, setRun] = useState<Run | null>(null)
  const [ended, setEnded] = useState(false)
  const scene = useRef<HTMLElement>(null)

  function choose(next: Task) {
    setTask(next)
    setAnswer(empty(next))
    setChecked(null)
    setRun(null)
    setEnded(false)
  }

  function play() {
    const result = check(task, answer)
    setChecked(result)
    setEnded(false)
    setRun(result.played === null ? null : simulate(task, result.played))
    if (result.played !== null) scene.current?.scrollIntoView?.({ behavior: 'smooth', block: 'nearest' })
  }

  const message = checked && run && ended ? feedback(checked, run.outcome) : null

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:px-8">
      <header className="flex flex-wrap items-baseline justify-between gap-x-8 gap-y-3">
        <p className="font-hand text-3xl">Crash Your Math</p>
        <nav aria-label="Problems" className="flex flex-wrap gap-x-6">
          {tasks.map((t) => (
            <button key={t.id} type="button" onClick={() => choose(t)} aria-current={t === task ? 'true' : undefined} className="min-h-11 border-b-3 border-transparent aria-[current]:border-margin aria-[current]:font-bold">
              {t.title}
            </button>
          ))}
        </nav>
      </header>

      <main className="mt-6 grid gap-8 lg:grid-cols-[5fr_7fr] lg:gap-12">
        <section className="border-l-2 border-margin bg-paper py-2 pl-4 sm:pl-6">
          <h1 className="text-3xl font-bold text-balance">{task.title}</h1>
          <p className="mt-2 max-w-prose text-lg">{task.story}</p>
          <p className="mt-3 mb-6 flex flex-wrap gap-x-6 text-lg">
            {task.given.map((g) => <MathText key={g} text={g} />)}
          </p>
          <Worksheet task={task} answer={answer} check={checked} onChange={setAnswer} onPlay={play} />
        </section>

        <section ref={scene} aria-label="What happens" className="scroll-m-4 bg-paper lg:sticky lg:top-6 lg:self-start">
          <Scene task={task} run={run} onEnd={() => setEnded(true)} />
          <div aria-live="polite" className="mt-4 min-h-28">
            {message ? (
              <>
                <h2 className="text-2xl font-bold">{message.title}</h2>
                {message.note && <p className="mt-1 text-lg">{message.note}</p>}
                {message.question && <p className="mt-1 text-xl">{message.question}</p>}
              </>
            ) : (
              !run && <p className="text-lg text-soft">The car will do exactly what your result says.</p>
            )}
          </div>
        </section>
      </main>
    </div>
  )
}
