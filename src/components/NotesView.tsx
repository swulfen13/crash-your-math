import { useEffect, useMemo, useRef, useState } from 'react'
import { friendlyMessage, readOnce } from '../lib/api'
import { countFeedback, playCounts } from '../lib/counts'
import { feedback, type Feedback } from '../lib/feedback'
import { resizeImage } from '../lib/image'
import { noteSamples } from '../lib/noteSamples'
import { checkWorking, readNotes, taskFor, type Choice, type Notes } from '../lib/notes'
import { readOnDevice, trustworthy } from '../lib/ocr'
import { playAnswer, playChange, titlesFor } from '../lib/problemRun'
import { setUp, templateById, templates, vary, type Setup } from '../lib/problems'
import type { NotesReading } from '../lib/reading'
import { hasAi } from '../lib/server'
import type { Run } from '../lib/simulate'
import { termsOf, type Task } from '../lib/tasks'
import { partsFor } from '../library/parts'
import { DrawPad } from './DrawPad'
import { Privacy } from './InputPicker'
import { ProblemBuilder } from './ProblemBuilder'
import { PartPicker } from './PartPicker'
import { Relations, type Change } from './Relations'
import { Result } from './Result'
import { ShareButton } from './ShareButton'
import { Stage } from './Stage'
import { notesHash, type SharedNotes } from '../lib/share'

const SAVED = 'crash-your-math:notes'
const MODES = [
  { id: 'type', label: 'Write' },
  { id: 'library', label: 'Library' },
  { id: 'draw', label: 'Draw' },
  { id: 'photo', label: 'Photo' },
] as const
type Mode = (typeof MODES)[number]['id']
const usable = MODES.filter((m) => hasAi || m.id !== 'draw')

/** What to write when only the problem is there. */
const ASK: Record<Exclude<Task['kind'], 'numeric'>, string> = {
  atom: 'Guess if you like, and write it down: 6 protons, 6 neutrons, 6 electrons.',
  salt: 'Write down a formula and watch the charges.',
  metal: '',
  bond: 'Guess if you like, and write it down: 2 bonding pairs, 1 lone pair.',
  reaction: '',
}

/** Everything one press on Visualize produced. */
interface Shown {
  notes: Notes | null
  setup: Setup | null
  /** The student's own calculation or equation, acted out. */
  own: { task: Task; run: Run; feedback: Feedback; note: string | null } | null
  /** There was a calculation, but none of it could be read. */
  unreadable: boolean
}

function visualize(text: string, choice: Choice): Shown {
  const notes = readNotes(text, choice)
  if (!notes) return { notes, setup: null, own: null, unreadable: false }
  if (notes.type === 'counts') {
    const { task, counts } = notes
    if (!counts) return { notes, setup: null, own: null, unreadable: false }
    if (termsOf(task).some((t, i) => counts[i] < t.min || counts[i] > t.max)) return { notes, setup: null, own: null, unreadable: true }
    const run = playCounts(task, counts)
    return { notes, setup: null, own: { task, run, feedback: countFeedback(task, run, counts), note: null }, unreadable: false }
  }
  const setup = setUp(notes.problem)
  if (!setup || !notes.working) return { notes, setup, own: null, unreadable: false }
  const checked = checkWorking(notes.problem, notes.working)
  if (!checked) return { notes, setup, own: null, unreadable: true }
  const run = playAnswer(checked.setup, checked.played)
  return { notes, setup: checked.setup, own: { task: checked.task, run, feedback: feedback(checked.task, checked.check, run.outcome, titlesFor(checked.setup.template.id)), note: checked.unitNote }, unreadable: false }
}

function savedNotes(): string {
  try {
    return localStorage.getItem(SAVED) ?? ''
  } catch {
    return ''
  }
}

/** A free page: write down a problem, with or without a calculation, and see what the numbers do. */
export function NotesView({ shared, onLeaveShared }: { shared?: SharedNotes; onLeaveShared?: () => void }) {
  const [text, setText] = useState(() => shared?.text ?? savedNotes())
  const [mode, setMode] = useState<Mode>('type')
  const [choice, setChoice] = useState<Choice>(() => (shared ? { template: shared.template, asked: shared.asked } : {}))
  const [unsure, setUnsure] = useState<string[]>([])
  /** Set after reading on the device: the picture, in case the student wants the AI to try as well. */
  const [device, setDevice] = useState<Blob | null>(null)
  const [busy, setBusy] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [shown, setShown] = useState<Shown | null>(() => (shared ? visualize(shared.text, shared) : null))
  const [play, setPlay] = useState(0)
  const [ended, setEnded] = useState(false)
  /** Null plays the student's own calculation, otherwise one changed quantity. */
  const [change, setChange] = useState<Change | null>(null)
  /** The slider is being pulled right now. */
  const [live, setLive] = useState(false)
  const [part, setPart] = useState<string | null>(null)
  const page = useRef<HTMLTextAreaElement>(null)
  const scene = useRef<HTMLElement>(null)

  useEffect(() => {
    // Notes from a link never overwrite the reader's own.
    if (shared) return
    try {
      localStorage.setItem(SAVED, text)
    } catch {
      // Notes still work, they are only gone after closing the page.
    }
  }, [text, shared])

  function show(text: string, choice: Choice) {
    setShown(visualize(text, choice))
    setChange(null)
    setLive(false)
    setPart(null)
    setEnded(false)
    setPlay((n) => n + 1)
    const block = window.innerWidth >= 1024 ? 'nearest' : 'start'
    requestAnimationFrame(() => scene.current?.scrollIntoView?.({ behavior: 'smooth', block }))
  }
  function choose(next: Choice) {
    setChoice(next)
    show(text, next)
  }
  function take(text: string, choice: Choice = {}, unsure: string[] = []) {
    setText(text)
    setMode('type')
    setChoice(choice)
    setUnsure(unsure)
    setDevice(null)
    setError(null)
    if (unsure.length) setShown(null)
    else show(text, choice)
  }

  /** Printed problems are read on the device. Only what that cannot read goes to the AI. */
  async function readPhoto(image: Blob) {
    setBusy('Reading on your device, without AI …')
    setError(null)
    const large = await resizeImage(image, 2200).catch(() => null)
    const reading = large && (await readOnDevice(large.previewUrl))
    if (hasAi && (!reading || !trustworthy(reading))) return read(image)
    if (!reading?.text.trim()) {
      setBusy(null)
      return setError('I could not read this picture. Try a sharper photo of printed text, or type the problem.')
    }
    setBusy(null)
    setText(reading.text)
    setMode('type')
    setChoice({})
    setUnsure([])
    setShown(null)
    setDevice(image)
  }

  async function read(image: Blob) {
    setBusy('Reading your notes with AI …')
    setError(null)
    try {
      const picture = await resizeImage(image).catch(() => null)
      if (!picture) return setError('This picture cannot be opened here. Try a JPG or PNG.')
      const reading = await readOnce<NotesReading>('/api/notes', { image: picture.base64, mimeType: picture.mimeType })
      if (!reading.text.trim()) return setError('I found nothing to read. Try a sharper picture.')
      // Our own reading comes first. The hint from the photo only fills a gap.
      const own = readNotes(reading.text)
      let hint: Choice = {}
      if (!own && templateById(reading.kind)) hint = { template: reading.kind, asked: reading.asked }
      else if (own?.type === 'problem' && !own.problem.asked) hint = { asked: reading.asked }
      take(reading.text, hint, reading.unsure)
    } catch (e) {
      setError(friendlyMessage(e))
    } finally {
      setBusy(null)
    }
  }

  const setup = shown?.setup ?? null
  const own = shown?.own ?? null
  const changed = useMemo(() => (setup && change ? vary(setup, { [change.symbol]: change.factor }) : null), [setup, change])
  const run = useMemo<Run | null>(() => {
    if (own && !change) return own.run
    return setup ? playChange(setup, changed ?? setup.all) : null
  }, [own, setup, change, changed])
  const look = useMemo(() => (setup ? taskFor(setup) : null), [setup])
  const counted = shown?.notes?.type === 'counts' ? shown.notes : null
  const problem = shown?.notes?.type === 'problem' ? shown.notes.problem : null
  const template = templateById(problem?.template)

  return (
    <main className="mt-6 grid gap-8 lg:grid-cols-[5fr_7fr] lg:gap-12">
      <section className="border-l-2 border-grid bg-paper py-2 pl-4 sm:pl-6">
        <h1 className="text-3xl font-bold text-balance">My notes</h1>
        <p className="mt-2 max-w-prose text-lg">Write down a problem and your calculation, the way you do on paper. No idea how to start? The problem alone is enough.</p>

        {shared && (
          <p className="mt-3 border-y border-grid py-2">
            These notes came with a link. Your own notes are safe, and changes here are not saved.{' '}
            <button type="button" onClick={onLeaveShared} className="min-h-11 underline underline-offset-4">Back to my own notes</button>
          </p>
        )}

        <div role="group" aria-label="How do you want to take notes?" className="mt-4 grid auto-cols-fr grid-flow-col border-2 border-ink">
          {usable.map((m) => (
            <button
              key={m.id}
              type="button"
              disabled={busy !== null}
              aria-pressed={m.id === mode}
              onClick={() => {
                setMode(m.id)
                setError(null)
              }}
              className="min-h-11 border-ink not-last:border-r aria-pressed:bg-ink aria-pressed:font-bold aria-pressed:text-paper"
            >
              {m.label}
            </button>
          ))}
        </div>

        {mode === 'type' && (
          <form
            onSubmit={(e) => {
              e.preventDefault()
              show(text, choice)
            }}
            className="mt-4"
          >
            {device && (
              <p className="mb-2">
                Read on your device, without AI. Check the numbers, then press Visualize.{' '}
                {hasAi && <button type="button" disabled={busy !== null} onClick={() => void read(device)} className="min-h-11 underline underline-offset-4">Not right? Let the AI read it</button>}
              </p>
            )}
            {unsure.length > 0 && <p className="mb-2 text-margin">I am not sure I read this right: {unsure.join(' | ')}. Please check it, then press Visualize.</p>}
            <textarea
              ref={page}
              aria-label="Notes"
              value={text}
              onChange={(e) => {
                setText(e.target.value)
                setChoice({})
                setUnsure([])
              }}
              rows={8}
              maxLength={4000}
              autoCapitalize="off"
              spellCheck={false}
              placeholder={'A car drives at 20 m/s and brakes with 5 m/s². How far does it roll?\n\ns = v² / …'}
              className="note-page block w-full resize-y border-2 border-ink px-3 font-hand text-2xl placeholder:text-soft"
            />
            <button type="submit" disabled={!text.trim()} className="mt-3 h-13 w-full bg-ink px-6 text-lg font-bold text-paper hover:bg-black disabled:opacity-50 sm:w-auto">Visualize</button>
            <p className="mt-3 text-soft">Works without AI. Your notes stay in this browser.</p>
            {text.trim() && (
              <div className="mt-3">
                <ShareButton hash={notesHash({ text, ...choice })} label="Copy link to these notes" />
                <p className="mt-1 text-soft">The notes are inside the link itself. Leave out names.</p>
              </div>
            )}
          </form>
        )}
        {mode === 'library' && <ProblemBuilder onBuild={(built) => take(built)} />}
        {mode === 'draw' && (
          <div className="mt-4">
            <DrawPad busy={busy !== null} label="Visualize" onRead={read} />
            <Privacy />
          </div>
        )}
        {mode === 'photo' && (
          <div className="mt-4">
            <p className="mb-3">{hasAi ? 'Take a picture of a problem in your book, or of your own notes. Printed text is read on your device. Only if that fails, the AI helps.' : 'Take a picture of a printed problem, for example in your book. It is read on your device.'}</p>
            <label className={`inline-flex min-h-11 cursor-pointer items-center bg-ink px-5 font-bold text-paper hover:bg-black has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-ink ${busy ? 'opacity-50' : ''}`}>
              Choose a photo
              <input
                type="file"
                accept="image/*"
                disabled={busy !== null}
                className="sr-only"
                onChange={(e) => {
                  const file = e.target.files?.[0]
                  e.target.value = ''
                  if (file) void readPhoto(file)
                }}
              />
            </label>
            <Privacy deviceFirst />
          </div>
        )}
        <div aria-live="polite">
          {busy && <p className="mt-3 text-lg">{busy}</p>}
          {error && <p className="mt-3 text-lg text-margin">{error}</p>}
        </div>

        <h2 className="mt-6 font-bold">Try one of these</h2>
        <ul className="mt-1 flex flex-wrap gap-x-5">
          {noteSamples.map((s) => (
            <li key={s.label}>
              <button type="button" disabled={busy !== null} onClick={() => take(s.text)} className="min-h-11 text-left underline underline-offset-4 hover:decoration-2">{s.label}</button>
            </li>
          ))}
        </ul>
      </section>

      <section ref={scene} aria-label="What happens" className={`scroll-m-4 [overflow-anchor:none] ${shown ? 'max-lg:min-h-svh' : ''}`}>
        <div className="bg-paper">
          {run ? (
            <>
              {/* Stays in view while the values below it are changed. */}
              <div className="sticky top-0 z-10 bg-paper">
                <Stage task={own?.task} part={part ?? look?.part ?? ''} run={run} play={play} still={live} onEnd={() => setEnded(true)} />
              </div>
              {look && <PartPicker scene={look.scene} library={partsFor(look.scene)} value={part ?? look.part} onChange={setPart} />}
            </>
          ) : (
            <div className="grid min-h-65 place-items-center border-2 border-ink bg-paper p-6">
              <p className="max-w-sm text-center text-lg text-soft">{shown ? 'Nothing to play yet.' : 'Your notes come to life here, with exactly your numbers.'}</p>
            </div>
          )}

          <div aria-live="polite" className="mt-3">
            {own && !change && ended && (
              <>
                <Result
                  key={play}
                  task={own.task}
                  feedback={own.feedback}
                  onFix={() => {
                    setMode('type')
                    requestAnimationFrame(() => page.current?.focus())
                  }}
                />
                {own.note && <p className="mt-2">{own.note}</p>}
              </>
            )}
            {counted && !counted.counts && (
              <>
                <h2 className="text-xl font-bold">{counted.task.title}</h2>
                <p className="mt-1 max-w-prose text-lg">{counted.task.story} {ASK[counted.task.kind]}</p>
              </>
            )}
            {counted && shown?.unreadable && <p className="text-lg text-margin">These numbers are too big to draw. Try smaller ones.</p>}
            {!counted && shown?.unreadable && <p className="mb-3 text-lg text-margin">I can see a calculation, but I can't read it. Write one step per line, like s = 20²/10 = 40 m.</p>}
            {shown && !shown.notes && <p className="text-lg">I don't know this kind of problem yet. Is it one of these?</p>}
            {problem && !setup && (
              <p className="text-lg">{problem.asked ? 'One more number is missing. Write it into your notes together with its unit.' : 'What are you looking for?'}</p>
            )}
          </div>

          {shown && shown.notes?.type !== 'counts' && (
            <div className={`flex flex-wrap gap-x-6 gap-y-2 ${own ? 'mt-5 border-t border-grid pt-4' : 'mt-2'}`}>
              <label className="flex items-center gap-2">
                <span className="font-bold">Problem</span>
                <select value={problem?.template ?? ''} onChange={(e) => choose({ template: e.target.value })} className="h-11 min-w-0 border-b-2 border-ink bg-paper px-1">
                  {!problem && <option value="">?</option>}
                  {[...new Set(templates.map((t) => t.topic))].map((topic) => (
                    <optgroup key={topic} label={topic}>
                      {templates.filter((t) => t.topic === topic).map((t) => <option key={t.id} value={t.id}>{t.title}</option>)}
                    </optgroup>
                  ))}
                </select>
              </label>
              {problem && template && (
                <label className="flex items-center gap-2">
                  <span className="font-bold">Looking for</span>
                  <select value={problem.asked ?? ''} onChange={(e) => choose({ template: template.id, asked: e.target.value })} className="h-11 min-w-0 border-b-2 border-ink bg-paper px-1">
                    {!problem.asked && <option value="">?</option>}
                    {template.quantities.filter((q) => q.symbol in template.formulas).map((q) => <option key={q.symbol} value={q.symbol}>{q.name}</option>)}
                  </select>
                </label>
              )}
            </div>
          )}

          {setup && (
            <Relations
              key={`${setup.template.id}.${setup.asked.symbol}`}
              setup={setup}
              change={change}
              ratio={changed ? changed[setup.asked.symbol] / setup.all[setup.asked.symbol] : null}
              hasOwn={own !== null}
              onChange={(next, done) => {
                setChange(next)
                setLive(!done)
                setEnded(false)
                if (done) setPlay((n) => n + 1)
              }}
            />
          )}
        </div>
      </section>
    </main>
  )
}
