import { useMemo, useRef, useState } from 'react'
import { caseFor, played, type Mistake } from '../lib/detective'
import { titleOf } from '../lib/feedback'
import { formatNumber } from '../lib/format'
import { taskFor } from '../lib/notes'
import { playAnswer, titlesFor } from '../lib/problemRun'
import { prettySymbol, showUnit } from '../lib/problems'
import { caseHash } from '../lib/share'
import { ShareButton } from './ShareButton'
import { Stage } from './Stage'

const pick = () => Math.floor(Math.random() * 1e6)

/** Backwards: you see the crash first and find out which mistake caused it. */
export function DetectiveView({ start }: { start?: number }) {
  const [seed, setSeed] = useState(() => start ?? pick())
  const [tried, setTried] = useState<number[]>([])
  /** The mistake on stage. Null shows the case itself. */
  const [suspect, setSuspect] = useState<number | null>(null)
  const [play, setPlay] = useState(1)
  const [solvedCount, setSolvedCount] = useState(0)
  const scene = useRef<HTMLElement>(null)
  const choices = useRef<HTMLUListElement>(null)
  const top = useRef<HTMLHeadingElement>(null)

  const c = useMemo(() => caseFor(seed), [seed])
  const look = useMemo(() => taskFor(c.setup), [c])
  const solved = tried.includes(c.culprit)
  const guess = suspect !== null && suspect !== c.culprit ? c.mistakes[suspect] : null
  const shown = guess ?? c.mistakes[c.culprit]
  const run = useMemo(() => {
    const own = playAnswer(c.setup, played(c, shown))
    return own.kind === 'gauge' ? { ...own, who: 'theirs' } : own
  }, [c, shown])
  const unit = showUnit(c.unit)
  const result = (m: Mistake) => `${prettySymbol(c.symbol)} = ${formatNumber(m.value)}${unit && ` ${unit}`}`
  const working = (m: Mistake) => `${prettySymbol(c.symbol)} = ${m.line} = ${formatNumber(m.value)}${unit && ` ${unit}`}`

  function choose(i: number) {
    if (!tried.includes(i)) setTried([...tried, i])
    if (i === c.culprit) setSolvedCount((n) => n + 1)
    setSuspect(i)
    setPlay((n) => n + 1)
    if (window.innerWidth < 1024) requestAnimationFrame(() => scene.current?.scrollIntoView?.({ behavior: 'smooth', block: 'start' }))
  }
  function next() {
    // Another kind of problem every time.
    setSeed((s) => (s + 1 + Math.floor(Math.random() * 13)) % 1e6)
    setTried([])
    setSuspect(null)
    setPlay((n) => n + 1)
    requestAnimationFrame(() => top.current?.scrollIntoView?.({ behavior: 'smooth', block: window.innerWidth < 1024 ? 'start' : 'nearest' }))
  }
  function replay() {
    setSuspect(null)
    setPlay((n) => n + 1)
  }

  return (
    <main className="mt-6 grid gap-y-5 lg:grid-cols-[5fr_7fr] lg:grid-rows-[auto_1fr] lg:gap-x-12 lg:gap-y-0">
      {/* On phones the picture stands between the problem and the choices. */}
      <section className="border-l-2 border-grid bg-paper pl-4 sm:pl-6 lg:pt-2">
        <h1 ref={top} className="scroll-m-4 text-3xl font-bold text-balance">What went wrong here?</h1>
        <p className="mt-2 max-w-prose text-lg">Somebody solved this problem and made exactly one mistake. The picture shows what their result does.</p>
        <p className="mt-4 max-w-prose border-t border-grid pt-4 text-lg">{c.story}</p>
        <p className="mt-2 text-lg">Their result: <span className="font-hand text-3xl whitespace-nowrap">{result(c.mistakes[c.culprit])}</span></p>

      </section>

      <section aria-label="Your suspicion" className="border-l-2 border-grid bg-paper py-2 pl-4 max-lg:order-last sm:pl-6 lg:pt-5">
        <h2 className="text-xl font-bold">Which mistake was it?</h2>
        <ul ref={choices} className="mt-2 space-y-2">
          {c.mistakes.map((m, i) => {
            const wrong = tried.includes(i) && i !== c.culprit
            const found = solved && i === c.culprit
            return (
              <li key={m.label}>
                <button
                  type="button"
                  disabled={solved || wrong}
                  onClick={() => choose(i)}
                  className={`flex min-h-12 w-full items-center justify-between gap-3 border px-4 py-2 text-left text-lg ${found ? 'border-ink bg-ink font-bold text-paper' : wrong ? 'border-grid text-soft' : 'border-ink bg-paper hover:bg-grid disabled:border-grid disabled:text-soft disabled:hover:bg-paper'}`}
                >
                  {m.label}
                  {wrong && <span className="shrink-0">not it</span>}
                  {found && <span className="shrink-0">found</span>}
                </button>
              </li>
            )
          })}
        </ul>
        {solvedCount > 0 && <p className="mt-4 text-soft">Cases solved: {solvedCount}</p>}
      </section>

      <section ref={scene} aria-label="What happens" className="scroll-m-4 [overflow-anchor:none] lg:sticky lg:top-6 lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:self-start">
        <div className="bg-paper">
          <Stage run={run} part={look.part} play={play} />
          <div aria-live="polite" className="mt-2">
            {solved ? (
              <>
                <h2 className="text-2xl font-bold">Case solved.</h2>
                <dl className="mt-2 space-y-2 text-lg">
                  <div><dt>This is what they wrote:</dt><dd className="font-hand text-2xl">{working(c.mistakes[c.culprit])}</dd></div>
                  <div><dt>This works:</dt><dd className="font-hand text-2xl">{working(c.right)}</dd></div>
                </dl>
              </>
            ) : guess ? (
              <>
                <h2 className="text-2xl font-bold text-balance">That mistake would look like this.</h2>
                <p className="mt-1 max-w-prose text-lg">It would give <span className="font-hand text-2xl whitespace-nowrap">{result(guess)}</span>. In our case it was <span className="font-hand text-2xl whitespace-nowrap">{result(c.mistakes[c.culprit])}</span>.</p>
              </>
            ) : (
              <h2 className="text-2xl font-bold text-balance">{titleOf(run.outcome, titlesFor(c.setup.template.id))}</h2>
            )}
          </div>
          <div className="mt-4 flex flex-wrap gap-2">
            {solved && <button type="button" onClick={next} className="min-h-11 bg-ink px-5 font-bold text-paper hover:bg-black">Next case</button>}
            <button type="button" onClick={replay} className="min-h-11 border border-ink bg-paper px-4 hover:bg-grid">Play the case again</button>
            {!solved && guess && <button type="button" onClick={() => choices.current?.scrollIntoView?.({ behavior: 'smooth', block: 'center' })} className="min-h-11 border border-ink bg-paper px-4 hover:bg-grid lg:hidden">Back to the choices</button>}
            {!solved && <button type="button" onClick={next} className="min-h-11 px-3 underline underline-offset-4">Skip this case</button>}
            <ShareButton hash={caseHash(seed)} label="Copy link to this case" />
          </div>
        </div>
      </section>
    </main>
  )
}
