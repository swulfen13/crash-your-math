import { useState } from 'react'
import type { Run } from '../lib/simulate'
import type { Task } from '../lib/tasks'
import { Stage } from './Stage'

export function Compare({ task, part, before, after }: { task: Task; part: string; before: Run; after: Run }) {
  const [play, setPlay] = useState(0)
  return (
    <section aria-labelledby="compare" className="mt-10 bg-paper">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h2 id="compare" className="text-2xl font-bold">Before and after</h2>
        <button type="button" onClick={() => setPlay(play + 1)} className="min-h-11 border border-ink bg-paper px-4 hover:bg-grid">Play both again</button>
      </div>
      <div className="grid gap-6 md:grid-cols-2">
        {([['Before', before], ['After', after]] as const).map(([label, run]) => (
          <figure key={label}>
            <figcaption className="mb-1 font-hand text-2xl">{label}</figcaption>
            <Stage task={task} part={part} run={run} play={play} />
          </figure>
        ))}
      </div>
    </section>
  )
}
