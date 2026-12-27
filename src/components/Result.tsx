import { useState } from 'react'
import type { Feedback } from '../lib/feedback'
import type { Task } from '../lib/tasks'
import { MathText } from './MathText'

/** Asks first. Each further hint and the solution appear only on request. */
export function Result({ task, feedback, onFix }: { task: Task; feedback: Feedback; onFix: () => void }) {
  const [shown, setShown] = useState(1)
  const [solved, setSolved] = useState(false)
  const { title, note, hints } = feedback
  return (
    <div>
      <h2 className="text-2xl font-bold text-balance">{title}</h2>
      {note && <p className="mt-1 text-lg">{note}</p>}
      {hints.slice(0, shown).map((h, i) => (
        <p key={h} className={`max-w-prose ${i === 0 ? 'mt-1 text-xl' : 'mt-3 text-lg'}`}>{h}</p>
      ))}
      {hints.length > 0 && (
        <div className="mt-4 flex flex-wrap gap-2">
          {/* On wide screens the working is right next to the scene. */}
          <button type="button" onClick={onFix} className="min-h-11 bg-ink px-5 font-bold text-paper hover:bg-black lg:hidden">Fix my working</button>
          {!solved && (
        <button type="button" onClick={() => (shown < hints.length ? setShown(shown + 1) : setSolved(true))} className="min-h-11 border border-ink bg-paper px-4 hover:bg-grid">
          {shown < hints.length ? 'Give me a hint' : 'Show the solution'}
        </button>
          )}
        </div>
      )}
      {solved && (
        <div className="mt-4 space-y-2 text-lg">
          <p className="font-bold">One way to solve it:</p>
          {task.solution.map((line) => <p key={line}><MathText text={line} /></p>)}
        </div>
      )}
    </div>
  )
}
