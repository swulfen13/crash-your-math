import { useState } from 'react'
import { formatNumber } from '../lib/format'
import { convert, describeChange, rangeOf, showUnit, type Setup } from '../lib/problems'
import { Graph } from './Graph'
import { MathText } from './MathText'

export interface Change {
  symbol: string
  factor: number
}

interface Props {
  setup: Setup
  change: Change | null
  /** How the wanted quantity changed. Its value is never shown. */
  ratio: number | null
  /** There is a calculation of the student to go back to. */
  hasOwn: boolean
  /** While dragging, `done` is false: the scene only follows. Letting go plays it. */
  onChange: (change: Change | null, done: boolean) => void
}

const times = (f: number) => (f === 2 ? 'Double the' : f === 0.5 ? 'Half the' : `${Number(f.toFixed(2))} times the`)

/** What depends on what: pull at one value and watch, before any formula appears. */
export function Relations({ setup, change, ratio, hasOwn, onChange }: Props) {
  const [formula, setFormula] = useState(false)
  const { template, asked, inputs } = setup
  const picked = inputs.find((i) => i.quantity.symbol === change?.symbol) ?? inputs[0]
  const moved = change !== null && Math.abs(change.factor - 1) > 1e-9
  return (
    <div className="mt-4">
      <h2 className="text-xl font-bold">What depends on what?</h2>
      {template.explain.map((line) => <p key={line} className="mt-1 max-w-prose text-lg">{line}</p>)}
      <p className="mt-3">Pull a slider and watch the picture.</p>
      <ul className="mt-1 max-w-xl divide-y divide-grid border-y border-grid">
        {inputs.map(({ quantity: q, value, said }) => {
          const { min, max, step } = rangeOf(setup, q.symbol)
          const factor = change?.symbol === q.symbol ? change.factor : 1
          const unit = said?.unit ?? q.unit
          const now = `${formatNumber(convert(value * factor, q.unit, unit) ?? value * factor)} ${showUnit(unit)}`
          const play = () => change?.symbol === q.symbol && onChange(change, true)
          return (
            <li key={q.symbol} className="py-2">
              <span className="flex flex-wrap items-baseline justify-between gap-x-4">
                <label htmlFor={`slide-${q.symbol}`} className="font-bold">{q.name}</label>
                <span className="font-hand text-2xl tabular-nums">{now}</span>
              </span>
              <input
                id={`slide-${q.symbol}`}
                type="range"
                min={min}
                max={max}
                step={step}
                value={factor}
                aria-valuetext={now}
                onChange={(e) => onChange({ symbol: q.symbol, factor: Number(e.target.value) }, false)}
                onPointerUp={play}
                onKeyUp={play}
                className="slider h-11 w-full"
              />
              {!said && <span className="block text-soft">not in your notes, assumed</span>}
            </li>
          )
        })}
        <li className="py-2">
          <span className="font-bold">{asked.name}</span> <span className="font-hand text-2xl">?</span>
        </li>
      </ul>
      <p aria-live="polite" className="mt-3 min-h-14 max-w-prose text-xl">
        {moved && ratio !== null && (
          <>
            {times(change.factor)} {picked.quantity.name}: the {asked.name} <strong>{describeChange(ratio)}</strong>.
          </>
        )}
      </p>
      <Graph setup={setup} symbol={picked.quantity.symbol} factor={change?.symbol === picked.quantity.symbol ? change.factor : 1} />
      <div className="mt-3 flex flex-wrap items-center gap-2">
        {hasOwn && change && <button type="button" onClick={() => onChange(null, true)} className="min-h-11 bg-ink px-5 font-bold text-paper hover:bg-black">Play my calculation</button>}
        {moved && <button type="button" onClick={() => onChange({ ...change, factor: 1 }, true)} className="min-h-11 border border-ink bg-paper px-4 hover:bg-grid">Back to the given value</button>}
        {formula ? (
          <p className="text-lg"><MathText text={template.formulas[asked.symbol]} /></p>
        ) : (
          <button type="button" onClick={() => setFormula(true)} className="min-h-11 border border-ink bg-paper px-4 hover:bg-grid">Show the formula</button>
        )}
      </div>
    </div>
  )
}
