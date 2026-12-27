import { useState } from 'react'
import { formatNumber } from '../lib/format'
import { describeChange, vary, type Setup } from '../lib/problems'
import { MathText } from './MathText'

export interface Change {
  symbol: string
  factor: number
}

const STEPS = [
  { factor: 0.5, label: 'Half' },
  { factor: 1, label: 'As given' },
  { factor: 2, label: 'Double' },
]

interface Props {
  setup: Setup
  change: Change | null
  /** How the wanted quantity changed. Its value is never shown. */
  ratio: number | null
  /** There is a calculation of the student to go back to. */
  hasOwn: boolean
  onChange: (change: Change | null) => void
}

/** What depends on what: change one value and watch, before any formula appears. */
export function Relations({ setup, change, ratio, hasOwn, onChange }: Props) {
  const [formula, setFormula] = useState(false)
  const { template, asked, inputs } = setup
  const picked = inputs.find((i) => i.quantity.symbol === change?.symbol)
  return (
    <div className="mt-4">
      <h2 className="text-xl font-bold">What depends on what?</h2>
      {template.explain.map((line) => <p key={line} className="mt-1 max-w-prose text-lg">{line}</p>)}
      <ul className="mt-3 max-w-xl divide-y divide-grid border-y border-grid">
        {inputs.map(({ quantity: q, value, said }) => (
          <li key={q.symbol} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 py-2">
            <span>
              <span className="font-bold">{q.name}</span> {formatNumber(said?.value ?? value)} {said?.unit ?? q.unit}
              {!said && <span className="block text-soft">not in your notes, assumed</span>}
            </span>
            <span role="group" aria-label={`Change ${q.name}`} className="flex border border-ink">
              {STEPS.map((s) => (
                <button
                  key={s.factor}
                  type="button"
                  disabled={vary(setup, { [q.symbol]: s.factor }) === null}
                  aria-pressed={change?.symbol === q.symbol && change.factor === s.factor}
                  onClick={() => onChange({ symbol: q.symbol, factor: s.factor })}
                  className="min-h-11 border-ink px-3 not-last:border-r hover:bg-grid disabled:opacity-40 aria-pressed:bg-ink aria-pressed:text-paper"
                >
                  {s.label}
                </button>
              ))}
            </span>
          </li>
        ))}
        <li className="py-2">
          <span className="font-bold">{asked.name}</span> <span className="font-hand text-2xl">?</span>
        </li>
      </ul>
      <p aria-live="polite" className="mt-3 min-h-7 max-w-prose text-xl">
        {picked && change && change.factor !== 1 && ratio !== null && (
          <>
            {change.factor === 2 ? 'Double' : 'Half'} the {picked.quantity.name}: the {asked.name} <strong>{describeChange(ratio)}</strong>.
          </>
        )}
      </p>
      <div className="mt-2 flex flex-wrap items-center gap-2">
        {hasOwn && change && <button type="button" onClick={() => onChange(null)} className="min-h-11 bg-ink px-5 font-bold text-paper hover:bg-black">Play my calculation</button>}
        {formula ? (
          <p className="text-lg"><MathText text={template.formulas[asked.symbol]} /></p>
        ) : (
          <button type="button" onClick={() => setFormula(true)} className="min-h-11 border border-ink bg-paper px-4 hover:bg-grid">Show the formula</button>
        )}
      </div>
    </div>
  )
}
