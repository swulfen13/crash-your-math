import { useMemo, useRef, useState, type FormEvent } from 'react'
import { classProblems, played, problemFor } from '../lib/detective'
import { evaluate } from '../lib/expression'
import { titleOf } from '../lib/feedback'
import { formatNumber } from '../lib/format'
import { taskFor } from '../lib/notes'
import { playAnswer, titlesFor } from '../lib/problemRun'
import { prettySymbol, showUnit } from '../lib/problems'
import { lanesFor, MAX_ANSWERS, MAX_LANES, type Lane } from '../lib/race'
import { classHash } from '../lib/share'
import type { RoadRun } from '../lib/simulate'
import { RaceStage } from './RaceStage'
import { ShareButton } from './ShareButton'
import { Stage } from './Stage'

const quiet = 'min-h-11 border border-ink bg-paper px-4 hover:bg-grid'
const topics = [...new Set(classProblems.map((name) => problemFor(name)!.setup.template.title))]

/** One problem, all results of a class at the same time. No names, only numbers. */
export function ClassView({ start }: { start?: { problem: string; answers: number[] } }) {
  const known = start && problemFor(start.problem) ? start : undefined
  const [name, setName] = useState(known?.problem ?? classProblems[0])
  const [answers, setAnswers] = useState<number[]>(known?.answers ?? [])
  const [made, setMade] = useState(false)
  const [text, setText] = useState('')
  const [error, setError] = useState('')
  const [play, setPlay] = useState<number | null>(null)
  const [ended, setEnded] = useState<number[]>([])
  const [open, setOpen] = useState<number[]>([])
  const [solution, setSolution] = useState(false)
  const field = useRef<HTMLInputElement>(null)
  const scene = useRef<HTMLElement>(null)

  const c = useMemo(() => problemFor(name)!, [name])
  const look = useMemo(() => taskFor(c.setup), [c])
  const lanes = useMemo(() => lanesFor(c, answers), [c, answers])
  const right = useMemo(() => playAnswer(c.setup, played(c, c.right)), [c])
  const unit = showUnit(c.unit)
  const result = (value: number) => `${formatNumber(value)}${unit && ` ${unit}`}`
  const race = right.kind === 'road'
  const roads = useMemo(() => lanes.map((l) => ({ run: l.run as RoadRun, result: `${formatNumber(l.value)} ${unit}` })), [lanes, unit])
  const done = play !== null && lanes.length > 0 && (race ? ended.length > 0 : ended.length >= lanes.length)

  function reset() {
    setPlay(null)
    setEnded([])
    setOpen([])
    setSolution(false)
    setError('')
  }
  function change(next: number[], examples = false) {
    reset()
    setAnswers(next)
    setMade(examples)
  }
  function choose(next: string) {
    change([])
    setName(next)
    setText('')
  }
  function add(e: FormEvent) {
    e.preventDefault()
    const value = evaluate(text, {})
    field.current?.focus()
    if (value === null || !Number.isFinite(value)) return setError(`Type one number${unit && ` in ${unit}`}, without the unit.`)
    if (answers.length >= MAX_ANSWERS) return setError(`${MAX_ANSWERS} answers are the limit.`)
    if (lanesFor(c, [...answers, value]).length > MAX_LANES) return setError(`${MAX_LANES} different results are the limit. Equal results can still be added.`)
    change([...answers, value], made)
    setText('')
  }
  function go() {
    setEnded([])
    setPlay((n) => (n ?? 0) + 1)
    if (window.innerWidth < 1024) requestAnimationFrame(() => scene.current?.scrollIntoView?.({ behavior: 'smooth', block: 'start' }))
  }
  const toggle = (i: number) => setOpen((o) => (o.includes(i) ? o.filter((x) => x !== i) : [...o, i]))
  const working = lanes.filter((l) => l.works).length
  const headline =
    lanes.length === 1
      ? lanes[0].works ? 'You all agree, and it works.' : 'You all agree. The picture does not.'
      : working ? `${lanes.length} different results. Which one would you trust?` : `${lanes.length} different results, and none of them works yet.`

  return (
    <main className="mt-6 grid gap-y-5 lg:grid-cols-[4fr_8fr] lg:gap-x-10">
      <section className="border-l-2 border-grid bg-paper pl-4 sm:pl-6 lg:pt-2">
        <h1 className="text-3xl font-bold text-balance">One problem, everyone's results</h1>
        <p className="mt-2 max-w-prose text-lg">Everybody works it out on paper. Collect the results here and start them all at once. No names, only numbers.</p>
        <label className="mt-4 block">
          <span className="font-bold">Problem</span>
          <select value={name} onChange={(e) => choose(e.target.value)} className="mt-1 block h-11 w-full max-w-md border-b-2 border-ink bg-paper px-1">
            {topics.map((title) => (
              <optgroup key={title} label={title}>
                {classProblems.filter((n) => problemFor(n)!.setup.template.title === title).map((n) => <option key={n} value={n}>{title}: {problemFor(n)!.setup.inputs.flatMap(({ said }) => (said ? [`${formatNumber(said.value)} ${showUnit(said.unit)}`] : [])).join(', ')}</option>)}
              </optgroup>
            ))}
          </select>
        </label>
        <p className="mt-4 max-w-prose text-xl">{c.story}</p>

        <form onSubmit={add} className="mt-5">
          <label htmlFor="class-answer" className="font-bold">Add a result</label>
          <div className="mt-1 flex items-center gap-2">
            <span className="font-hand text-2xl whitespace-nowrap">{prettySymbol(c.symbol)} =</span>
            <input ref={field} id="class-answer" value={text} onChange={(e) => setText(e.target.value)} autoComplete="off" inputMode="text" aria-describedby="class-error" aria-invalid={error ? true : undefined} className="h-12 w-full max-w-40 min-w-0 border-b-2 border-ink bg-paper px-2 font-hand text-2xl" />
            {unit && <span className="text-lg whitespace-nowrap">{unit}</span>}
            <button className={quiet}>Add</button>
          </div>
          <p id="class-error" role="status" className="mt-1 min-h-6 text-margin">{error}</p>
        </form>

        {lanes.length > 0 ? (
          <ol className="divide-y divide-grid border-y border-grid">
            {lanes.map((l, i) => (
              <li key={l.value} className="flex min-h-12 items-center gap-3">
                <span className="w-6 text-center font-bold">{i + 1}</span>
                <span className="font-hand text-2xl whitespace-nowrap">{result(l.value)}</span>
                {l.count > 1 && <span className="text-soft">{l.count} times</span>}
                <button type="button" onClick={() => change(lanes.flatMap((x, n) => (n === i ? [] : Array<number>(x.count).fill(x.value))), made)} aria-label={`Remove result ${i + 1}`} className="ml-auto min-h-11 px-2 underline underline-offset-4">Remove</button>
              </li>
            ))}
          </ol>
        ) : (
          <button type="button" onClick={() => change([c.mistakes[0], c.mistakes[1], c.right, c.mistakes[2], c.mistakes[0]].map((m) => Number(m.value.toPrecision(4))), true)} className="min-h-11 underline underline-offset-4">Try it with example results</button>
        )}
        {made && <p className="mt-2 text-soft">Example results, made up by us.</p>}
      </section>

      <section ref={scene} aria-label="All results at once" className="scroll-m-4 [overflow-anchor:none] lg:sticky lg:top-6 lg:self-start">
        <div className="bg-paper">
          {lanes.length === 0 ? (
            <div className="grid min-h-64 place-items-center border-2 border-dashed border-ink/40 p-6 text-center text-lg">Every result you add gets its own place here.</div>
          ) : race ? (
            <RaceStage lanes={roads} right={right.duration} part={look.part} play={play} onEnd={() => setEnded([0])} />
          ) : (
            <ol className="grid gap-x-4 gap-y-2 sm:grid-cols-2">
              {lanes.map((l, i) => (
                <li key={l.value}>
                  <p className="flex items-baseline gap-3"><span className="text-xl font-bold">{i + 1}</span><span className="font-hand text-2xl">{result(l.value)}</span></p>
                  <Stage run={l.run} part={look.part} play={play} onEnd={() => setEnded((e) => (e.includes(i) ? e : [...e, i]))} />
                </li>
              ))}
            </ol>
          )}
          {lanes.length > 0 && (
            <div className="mt-3 flex flex-wrap gap-2">
              <button type="button" onClick={go} className="min-h-11 bg-ink px-6 text-lg font-bold text-paper hover:bg-black">{play === null ? 'Start them all' : 'Start again'}</button>
              <ShareButton hash={classHash(name, answers)} label="Copy link" />
              <button type="button" onClick={() => change([])} className="min-h-11 px-3 underline underline-offset-4">Clear results</button>
            </div>
          )}
          <div aria-live="polite">
            {done && (
              <>
                <h2 className="mt-5 text-2xl font-bold text-balance">{headline}</h2>
                <ol className="mt-3 divide-y divide-grid border-y border-grid text-lg">
                  {lanes.map((l, i) => <Verdict key={l.value} n={i + 1} lane={l} result={result(l.value)} title={titleOf(l.run.outcome, titlesFor(c.setup.template.id))} open={open.includes(i)} onToggle={() => toggle(i)} />)}
                </ol>
                {solution ? (
                  <p className="mt-4 text-lg">This works: <span className="font-hand text-2xl">{prettySymbol(c.symbol)} = {c.right.line} = {result(c.right.value)}</span></p>
                ) : (
                  <button type="button" onClick={() => setSolution(true)} className="mt-3 min-h-11 underline underline-offset-4">Show a calculation that works</button>
                )}
              </>
            )}
          </div>
        </div>
      </section>
    </main>
  )
}

function Verdict({ n, lane, result, title, open, onToggle }: { n: number; lane: Lane; result: string; title: string; open: boolean; onToggle: () => void }) {
  return (
    <li className="py-2">
      <div className="flex flex-wrap items-center gap-x-3">
        <span className="w-6 text-center font-bold">{n}</span>
        <span className="font-hand text-2xl whitespace-nowrap">{result}</span>
        <span>{title}</span>
        {!lane.works && <button type="button" onClick={onToggle} aria-expanded={open} className="min-h-11 underline underline-offset-4 sm:ml-auto">What could have happened?</button>}
      </div>
      {open && <p className="pb-1 pl-9">{lane.suspicion ? `This number comes out if somebody ${lane.suspicion[0].toLowerCase()}${lane.suspicion.slice(1)}.` : 'No typical mistake fits. Ask how this number came about.'}</p>}
    </li>
  )
}
