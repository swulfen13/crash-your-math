import { useRef, useState } from 'react'
import type { Answer, Check } from '../lib/check'
import type { NumericTask } from '../lib/tasks'

const SYMBOLS = ['²', '√', '·', '/', '+', '−', '(', ')', '=']
type Line = 'formula' | 'substitution' | 'result'

interface Props {
  task: NumericTask
  answer: Answer
  /** Fields the reader was not sure about. */
  unsure: string[]
  /** Set after pressing play; used only to point at lines the app could not read. */
  check: Check | null
  onChange: (field: keyof Answer, value: string) => void
}

export function Worksheet({ task, answer, unsure, check, onChange }: Props) {
  const last = useRef<HTMLInputElement | null>(null)
  // Stays open once a field was used. Closing it on blur would move the play button away under the finger.
  const [keys, setKeys] = useState(false)
  const letterKeys = task.letters.map((l) => l.replace('0', '₀'))

  function insert(symbol: string) {
    const input = last.current
    if (!input) return
    const at = input.selectionStart ?? input.value.length
    onChange(input.name as Line, input.value.slice(0, at) + symbol + input.value.slice(input.selectionEnd ?? at))
    requestAnimationFrame(() => {
      // Somebody may already be typing in the next field.
      if (last.current !== input) return
      input.focus()
      input.setSelectionRange(at + symbol.length, at + symbol.length)
    })
  }

  const line = (name: Line, label: string, problem: string) => {
    const message = check?.steps[name] === 'unclear' ? problem : unsure.includes(name) ? 'I am not sure I read this right. Please check it.' : null
    return (
      <div className="min-w-0 flex-1">
        <label htmlFor={name} className="block font-bold">{label}</label>
        <input
          id={name}
          name={name}
          value={answer[name]}
          onChange={(e) => onChange(name, e.target.value)}
          onFocus={(e) => {
            last.current = e.target
            setKeys(true)
          }}
          autoComplete="off"
          autoCapitalize="off"
          spellCheck={false}
          aria-invalid={message !== null}
          aria-describedby={message ? `${name}-problem` : undefined}
          className="mt-1 h-12 w-full border-b-2 border-ink bg-transparent px-1 font-hand text-2xl"
        />
        {message && <p id={`${name}-problem`} className="mt-1 text-margin">{message}</p>}
      </div>
    )
  }

  const letters = letterKeys.join(', ').replace(/, ([^,]+)$/, ' and $1')
  return (
    <div className="space-y-5">
      {line('formula', 'Formula', `I can't read this line. Use the letters ${letters}.`)}
      {line('substitution', 'With numbers', `I can't read this line. Write the numbers without units.`)}
      <div className="flex items-start gap-3">
        {line('result', `${task.targetName} ${task.target} =`, answer.unit ? 'Write one number here, like 12 or −3.5.' : 'Choose a unit for your number.')}
        <div>
          <label htmlFor="unit" className="block font-bold">Unit</label>
          <select id="unit" value={answer.unit} onChange={(e) => onChange('unit', e.target.value)} className="mt-1 h-12 border-b-2 border-ink bg-paper px-1 font-hand text-2xl">
            {answer.unit === '' && <option value="">?</option>}
            {task.units.map((u) => <option key={u.label}>{u.label}</option>)}
          </select>
        </div>
      </div>
      {keys && <div className="grid grid-cols-[repeat(auto-fill,minmax(2.5rem,1fr))] gap-1" role="group" aria-label="Insert a symbol">
        {[...letterKeys, ...SYMBOLS].map((k) => (
          <button key={k} type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => insert(k)} className="h-11 border border-ink bg-paper text-xl hover:bg-grid">
            {k}
          </button>
        ))}
      </div>}
    </div>
  )
}
