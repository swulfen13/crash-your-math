import { parseCoefficients } from '../lib/reaction'
import { termsOf, type CountTask } from '../lib/tasks'

interface Props {
  task: CountTask
  coefficients: string[]
  unsure: string[]
  /** Point out missing numbers only after pressing play. */
  checked: boolean
  onChange: (index: number, value: string) => void
}

export function EquationSheet({ task, coefficients, unsure, checked, onChange }: Props) {
  const terms = termsOf(task)
  const parsed = parseCoefficients(coefficients, terms)
  const missing = checked ? terms.find((_, i) => parsed[i] === null) : undefined
  return (
    <div>
      <div className={`flex font-hand text-3xl ${task.kind === 'atom' || task.kind === 'bond' ? 'flex-col gap-2' : 'flex-wrap items-end gap-x-2 gap-y-4'}`}>
        {terms.map((term, i) => (
          <div key={i} className="flex items-end gap-2">
            {term.sep && <span className="pb-1.5">{term.sep}</span>}
            <label className="flex items-end gap-1">
              <input
                inputMode="numeric"
                autoComplete="off"
                aria-label={`Number of ${term.name}`}
                aria-invalid={unsure.includes(String(i)) || (checked && parsed[i] === null)}
                value={coefficients[i]}
                onChange={(e) => onChange(i, e.target.value)}
                className="h-12 w-12 border-b-2 border-ink bg-transparent text-center aria-invalid:border-margin"
              />
              <span className="pb-1.5">{term.label}</span>
            </label>
          </div>
        ))}
      </div>
      {missing && <p className="mt-3 text-margin">Write a whole number from {missing.min} to {missing.max} for {missing.name}.</p>}
      {unsure.length > 0 && <p className="mt-3 text-margin">I am not sure I read the red numbers right. Please check them.</p>}
    </div>
  )
}
