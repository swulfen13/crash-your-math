import { Fragment } from 'react'
import { withSubscripts } from '../lib/format'
import { MAX_COEFFICIENT, parseCoefficients } from '../lib/reaction'
import type { ReactionTask } from '../lib/tasks'

interface Props {
  task: ReactionTask
  coefficients: string[]
  unsure: string[]
  /** Point out missing numbers only after pressing play. */
  checked: boolean
  onChange: (index: number, value: string) => void
}

export function EquationSheet({ task, coefficients, unsure, checked, onChange }: Props) {
  const parsed = parseCoefficients(coefficients)
  const incomplete = checked && parsed.includes(null)
  return (
    <div>
      <div className="flex flex-wrap items-end gap-x-2 gap-y-4 font-hand text-3xl">
        {[...task.reactants, ...task.products].map((m, i) => (
          <Fragment key={i}>
            {i > 0 && <span className="pb-1.5">{i === task.reactants.length ? '→' : '+'}</span>}
            <label className="flex items-end gap-1">
              <input
                inputMode="numeric"
                autoComplete="off"
                aria-label={`Number of ${m.formula}`}
                aria-invalid={unsure.includes(String(i)) || (incomplete && parsed[i] === null)}
                value={coefficients[i]}
                onChange={(e) => onChange(i, e.target.value)}
                className="h-12 w-12 border-b-2 border-ink bg-transparent text-center aria-invalid:border-margin"
              />
              <span className="pb-1.5">{withSubscripts(m.formula)}</span>
            </label>
          </Fragment>
        ))}
      </div>
      {incomplete && <p className="mt-3 text-margin">Write a whole number from 1 to {MAX_COEFFICIENT} in front of every molecule.</p>}
      {unsure.length > 0 && <p className="mt-3 text-margin">I am not sure I read the red numbers right. Please check them.</p>}
    </div>
  )
}
