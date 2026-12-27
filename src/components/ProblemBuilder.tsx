import { useState } from 'react'
import { templates, UNITS, kindOfUnit, prettySymbol, showUnit, type Template } from '../lib/problems'
import { atomKinds } from '../library/atoms'
import { withSubscripts } from '../lib/format'
import { bondKinds } from '../library/bonds'
import { activity, anions, cations, ionLabel } from '../library/ions'
import { reactions } from '../library/reactions'

const CHEMISTRY = [
  { id: 'reaction', title: 'Balance a reaction' },
  { id: 'atom', title: 'Build an atom or ion' },
  { id: 'salt', title: 'Make a salt from ions' },
  { id: 'bond', title: 'Share electrons in a molecule' },
  { id: 'metal', title: 'Metal meets metal ions' },
]
const topics = [...new Set(templates.map((t) => t.topic))]
const field = 'h-11 border-b-2 border-ink bg-paper px-1'

/** Puts a problem together from our own parts. The result is plain notes text, so everything else works as if it were typed. */
export function ProblemBuilder({ onBuild }: { onBuild: (text: string) => void }) {
  const [kind, setKind] = useState('')
  const template = templates.find((t) => t.id === kind)
  return (
    <div className="mt-4">
      <p className="mb-3">Pick a kind of problem and fill in your numbers. No AI needed.</p>
      <label className="flex flex-wrap items-center gap-x-3">
        <span className="font-bold">Kind</span>
        <select value={kind} onChange={(e) => setKind(e.target.value)} className={`${field} min-w-0 max-w-full`}>
          <option value="">Choose …</option>
          {topics.map((topic) => (
            <optgroup key={topic} label={topic}>
              {templates.filter((t) => t.topic === topic).map((t) => <option key={t.id} value={t.id}>{t.title}</option>)}
            </optgroup>
          ))}
          <optgroup label="Chemistry">
            {CHEMISTRY.map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}
          </optgroup>
        </select>
      </label>
      {template && <Numbers key={template.id} template={template} onBuild={onBuild} />}
      {CHEMISTRY.some((c) => c.id === kind) && <Chemistry key={kind} kind={kind} onBuild={onBuild} />}
    </div>
  )
}

const Use = ({ disabled = false }: { disabled?: boolean }) => (
  <button type="submit" disabled={disabled} className="mt-4 h-13 w-full bg-ink px-6 text-lg font-bold text-paper hover:bg-black disabled:opacity-50 sm:w-auto">Visualize</button>
)

function Numbers({ template, onBuild }: { template: Template; onBuild: (text: string) => void }) {
  const askable = template.quantities.filter((q) => q.symbol in template.formulas)
  const [asked, setAsked] = useState(askable.at(-1)!.symbol)
  const [values, setValues] = useState<Record<string, string>>({})
  const [units, setUnits] = useState<Record<string, string>>({})
  const filled = template.quantities.filter((q) => q.symbol !== asked && Number(values[q.symbol]?.replace(',', '.')) > 0)
  const known = Object.fromEntries(template.quantities.map((q) => [q.symbol, q.assumed]).filter(([, v]) => v !== undefined))
  for (const q of filled) known[q.symbol] = 1
  delete known[asked]
  const enough = filled.length > 0 && template.solve({ ...known }) !== null
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault()
        onBuild([template.title, ...filled.map((q) => `${q.symbol} = ${values[q.symbol].trim()} ${units[q.symbol] ?? q.unit}`), `${asked} = ?`, '', ''].join('\n'))
      }}
      className="mt-4"
    >
      <label className="mb-2 flex flex-wrap items-center gap-x-3">
        <span className="font-bold">Looking for</span>
        <select value={asked} onChange={(e) => setAsked(e.target.value)} className={field}>
          {askable.map((q) => <option key={q.symbol} value={q.symbol}>{q.name}</option>)}
        </select>
      </label>
      <ul className="divide-y divide-grid border-y border-grid">
        {template.quantities.filter((q) => q.symbol !== asked).map((q) => (
          <li key={q.symbol} className="flex flex-wrap items-center justify-between gap-x-4 py-1.5">
            <label htmlFor={`q-${q.symbol}`}>{q.name} <span className="font-hand text-xl">{prettySymbol(q.symbol)}</span></label>
            <span className="flex gap-2">
              <input id={`q-${q.symbol}`} inputMode="decimal" autoComplete="off" value={values[q.symbol] ?? ''} placeholder={q.assumed ? String(q.assumed) : ''} onChange={(e) => setValues({ ...values, [q.symbol]: e.target.value })} className="h-11 w-24 border-b-2 border-ink bg-transparent px-1 text-right font-hand text-2xl placeholder:text-soft" />
              <select aria-label={`Unit of ${q.name}`} value={units[q.symbol] ?? q.unit} onChange={(e) => setUnits({ ...units, [q.symbol]: e.target.value })} className={`${field} w-24`}>
                {Object.keys(UNITS).filter((u) => kindOfUnit(u) === kindOfUnit(q.unit)).map((u) => <option key={u} value={u}>{showUnit(u) || 'no unit'}</option>)}
              </select>
            </span>
          </li>
        ))}
      </ul>
      {!enough && <p className="mt-2 text-soft">Fill in what you know. Leave the rest empty.</p>}
      <Use disabled={!enough} />
    </form>
  )
}

function Chemistry({ kind, onBuild }: { kind: string; onBuild: (text: string) => void }) {
  const metals = cations.filter((c) => activity.includes(c.formula) && !(c.formula === 'Fe' && c.charge === 3))
  // Common ions of the first 20 elements, next to the neutral atoms.
  const particles = [
    ...atomKinds.map((k) => ({ label: `${k.name} atom`, text: `How many protons, neutrons and electrons does a neutral ${k.name} atom have?` })),
    ...[...cations, ...anions].filter((i) => !i.group && atomKinds.some((k) => k.symbol === i.formula)).map((i) => ({ label: `${ionLabel(i)} ion`, text: `How many protons, neutrons and electrons does ${ionLabel(i)} have?` })),
  ]
  const lists: Record<string, string[][]> = {
    reaction: [reactions.map((r) => r.title)],
    atom: [particles.map((p) => p.label)],
    salt: [cations.map(ionLabel), anions.map(ionLabel)],
    bond: [bondKinds.map((b) => `${b.name}, ${withSubscripts(b.formula)}`)],
    metal: [metals.map((m) => m.formula), metals.map(ionLabel)],
  }
  const names: Record<string, string[]> = { reaction: ['Reaction'], atom: ['Particle'], salt: ['Plus ion', 'Minus ion'], bond: ['Molecule'], metal: ['Metal', 'Ions in water'] }
  const [picked, setPicked] = useState<number[]>(kind === 'metal' ? [0, 3] : [0, 0])
  const text = () => {
    const [a, b] = picked
    if (kind === 'reaction') return `${reactions[a].story}\n\n${reactions[a].equation}`
    if (kind === 'atom') return `${particles[a].text}\n\n`
    if (kind === 'bond') return `How many bonding pairs and lone pairs does ${bondKinds[a].formula} have?\n\n`
    if (kind === 'salt') return `Which salt do ${ionLabel(cations[a])} and ${ionLabel(anions[b])} make?\n\n`
    return `${metals[a].name} lies in water with ${metals[b].name} ions.\n\n${metals[a].formula} + ${ionLabel(metals[b])} -> ${ionLabel(metals[a])} + ${metals[b].formula}`
  }
  const same = kind === 'metal' && picked[0] === picked[1]
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault()
        onBuild(text())
      }}
      className="mt-4"
    >
      <div className="flex flex-wrap gap-x-6 gap-y-2">
        {lists[kind].map((options, i) => (
          <label key={i} className="flex items-center gap-2">
            <span className="font-bold">{names[kind][i]}</span>
            <select value={picked[i]} onChange={(e) => setPicked(picked.map((p, j) => (j === i ? Number(e.target.value) : p)))} className={`${field} min-w-0`}>
              {options.map((o, j) => <option key={o} value={j}>{o}</option>)}
            </select>
          </label>
        ))}
      </div>
      {same && <p className="mt-2 text-soft">Pick two different metals.</p>}
      <Use disabled={same} />
    </form>
  )
}
