import { useRef } from 'react'
import type { Answer, Check } from '../lib/check'
import type { Task } from '../lib/tasks'

const KEYS = ['v0', '²', '·', '/', '−', '(', ')', '=']

interface Props {
  task: Task
  answer: Answer
  /** Set after pressing play; used only to point at lines the app could not read. */
  check: Check | null
  onChange: (answer: Answer) => void
  onPlay: () => void
}

export function Worksheet({ task, answer, check, onChange, onPlay }: Props) {
  const last = useRef<HTMLInputElement | null>(null)

  function insert(symbol: string) {
    const input = last.current
    if (!input) return
    const name = input.name as 'formula' | 'substitution' | 'result'
    const at = input.selectionStart ?? input.value.length
    const value = input.value.slice(0, at) + symbol + input.value.slice(input.selectionEnd ?? at)
    onChange({ ...answer, [name]: value })
    requestAnimationFrame(() => {
      input.focus()
      input.setSelectionRange(at + symbol.length, at + symbol.length)
    })
  }

  const line = (name: 'formula' | 'substitution' | 'result', label: string, problem: string) => {
    const unclear = check?.steps[name] === 'unclear'
    return (
      <div className="min-w-0 flex-1">
        <label htmlFor={name} className="block font-bold">{label}</label>
        <input
          id={name}
          name={name}
          value={answer[name]}
          onChange={(e) => onChange({ ...answer, [name]: e.target.value })}
          onFocus={(e) => (last.current = e.target)}
          autoComplete="off"
          autoCapitalize="off"
          spellCheck={false}
          aria-invalid={unclear}
          aria-describedby={unclear ? `${name}-problem` : undefined}
          className="mt-1 h-12 w-full border-b-2 border-ink bg-transparent px-1 font-hand text-2xl"
        />
        {unclear && <p id={`${name}-problem`} className="mt-1 text-margin">{problem}</p>}
      </div>
    )
  }

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault()
        onPlay()
      }}
      className="space-y-5"
    >
      {line('formula', 'Your formula', `I can't read this line. Use the letters v0, a and s, for example with v0².`)}
      {line('substitution', 'With numbers', `I can't read this line. Write the numbers without units.`)}
      <div className="flex items-start gap-3">
        {line('result', `${task.targetName} ${task.target} =`, 'Write one number here, like 12 or −3.5.')}
        <div>
          <label htmlFor="unit" className="block font-bold">Unit</label>
          <select id="unit" value={answer.unit} onChange={(e) => onChange({ ...answer, unit: e.target.value })} className="mt-1 h-12 border-b-2 border-ink bg-paper px-1 font-hand text-2xl">
            {task.units.map((u) => <option key={u.label}>{u.label}</option>)}
          </select>
        </div>
      </div>
      <div className="grid max-w-sm grid-cols-8 gap-1" role="group" aria-label="Insert a symbol">
        {KEYS.map((k) => (
          <button key={k} type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => insert(k)} className="h-11 border border-ink bg-paper font-hand text-xl hover:bg-grid">
            {k}
          </button>
        ))}
      </div>
      <button type="submit" className="h-13 w-full bg-ink px-6 text-lg font-bold text-paper hover:bg-black sm:w-auto">
        Play my answer
      </button>
      <p className="text-soft">Only the result is required. With your formula and numbers, the app can find the step where it went wrong.</p>
    </form>
  )
}
