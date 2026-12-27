import { samples } from '../lib/samples'
import { termsOf, type Task } from '../lib/tasks'

export type Sheet = { type: 'image'; url: string } | { type: 'example' }

export function SheetView({ sheet, task, className = '' }: { sheet: Sheet; task: Task; className?: string }) {
  if (sheet.type === 'image') return <img src={sheet.url} alt="Your sheet" className={`object-contain ${className}`} />
  return <ExampleSheet task={task} className={className} />
}

const SKETCH: Record<string, string> = {
  road: 'M10 70Q90 66 210 71M30 68q-3-12 6-13l8-1 7-9 17 1 8 8q12 0 11 13M44 68a5 5 0 1 0 .1 0M76 68a5 5 0 1 0 .1 0M190 72Q188 50 191 28',
  kick: 'M10 72Q100 68 215 73M20 70Q90-30 180 70M180 71V46h14l7 26',
  height: 'M10 74Q100 70 215 75M50 72Q48 40 51 16l-5 8m5-8l6 7M120 74V12h60v62M96 36h24',
  volume: 'M70 12l6 5q-2 30 0 56h60q2-30 0-56l6-5M76 42q30-6 60 0',
  atom: 'M80 40a9 9 0 1 0 .1 0M80 26a23 23 0 1 0 .1 0M80 12a37 37 0 1 0 .1 0M101 40a4 4 0 1 0 .1 0M59 50a4 4 0 1 0 .1 0',
  salt: 'M40 30a18 18 0 1 0 .1 0M34 48h12m-6-6v12M100 30a18 18 0 1 0 .1 0M94 48h12M64 48h14',
  metal: 'M40 26a14 14 0 1 0 .1 0M70 26a14 14 0 1 0 .1 0M160 26a16 16 0 1 0 .1 0M92 34q26-26 46 0m-9-3l9 4 2-10',
  reaction: 'M30 40a10 10 0 1 0 .1 0M50 40a10 10 0 1 0 .1 0M100 38a12 12 0 1 0 .1 0M124 38a12 12 0 1 0 .1 0M160 50h36l-8-6m8 6l-8 6',
}

/** Set in a handwriting font and labelled as an example. It is not a real student's work. */
function ExampleSheet({ task, className }: { task: Task; className: string }) {
  const reading = samples[task.id]
  let lines: string[]
  if ('coefficients' in reading && task.kind !== 'numeric') {
    const texts = reading.coefficients.map((c) => c.text)
    const terms = termsOf(task)
    if (task.kind === 'atom') lines = terms.map((t, i) => `${texts[i]} ${t.label}`)
    else if (task.kind === 'salt') lines = [terms.map((t, i) => `${texts[i]} × ${t.label}`).join('  and  ')]
    else lines = [terms.map((t, i) => `${t.sep && ` ${t.sep} `}${texts[i] === '1' ? '' : texts[i]}${t.label}`).join('')]
  } else if (!('coefficients' in reading) && task.kind === 'numeric') {
    lines = [reading.formula.text, `${task.target} = ${reading.substitution.text}`, `${task.target} = ${reading.result.text} ${reading.unit.text}`].map((l) => l.replace(/v0/g, 'v₀'))
  } else return null

  return (
    <svg viewBox="0 0 340 260" className={className} role="img" aria-label={`Example sheet: ${lines.join('; ')}`}>
      <rect width="340" height="260" fill="var(--color-paper)" />
      <path d="M0 122H340M0 166H340M0 210H340" stroke="var(--color-grid)" strokeWidth="1.5" />
      <path d="M28 0V260" stroke="var(--color-margin)" strokeWidth="1.5" />
      <path d={SKETCH[task.kind === 'numeric' ? task.scene : task.kind]} transform="translate(44 6) rotate(-1) scale(.85)" fill="none" stroke="var(--color-ink)" strokeWidth="2.2" strokeLinecap="round" />
      <g fontFamily="var(--font-hand)" fontSize="27" fill="var(--color-ink)" transform="rotate(-1.2 40 160)">
        {lines.map((line, i) => <text key={i} x={44 + (i % 2) * 5} y={116 + i * 44}>{line}</text>)}
      </g>
    </svg>
  )
}
