import { useState } from 'react'
import type { Feedback } from '../lib/feedback'
import type { Task } from '../lib/tasks'
import { MathText } from './MathText'

/** Asks first. Each further hint and the solution appear only on request. */
export function Result({ task, feedback }: { task: Task; feedback: Feedback }) {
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
      {hints.length > 0 && !solved && (
        <button type="button" onClick={() => (shown < hints.length ? setShown(shown + 1) : setSolved(true))} className="mt-4 min-h-11 border border-ink bg-paper px-4 hover:bg-grid">
          {shown < hints.length ? 'Give me a hint' : 'Show the solution'}
        </button>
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
