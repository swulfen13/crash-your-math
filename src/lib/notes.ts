import { readCharges } from './chargeNotes'
import { check, type Answer, type Check } from './check'
import { chain, solveFor, withLetters } from './expression'
import { setUp, templateById, UNITS, type Given, type Problem, type Setup, type Template, type Values } from './problems'
import { askedIn, findReaction, givenIn, kindOf, normalUnit } from './understand'
import type { MistakeKind, NumericTask, CountTask } from './tasks'

/** Free notes: the problem in words, the student's own calculation below it, or only one of the two. */
export type Notes =
  | { type: 'counts'; task: CountTask; counts: number[] | null }
  | { type: 'problem'; problem: Problem; working: Working | null }

export interface Working {
  /** Lines with letters. More than one when the student rearranged a formula. */
  formulas: string[]
  substitution: string
  /** Empty when the student stopped before a final number. */
  result: string
  unit: string
}

/** What the student or the photo reading settled; it wins over our own guess. */
export interface Choice {
  template?: string
  asked?: string
}

const ALIASES: Record<Template['id'], Record<string, string>> = {
  steady: { v0: 'v', d: 's', x: 's' },
  braking: { v0: 'v0', d: 's', x: 's' },
  fall: { s: 'h', d: 'h', x: 'h', H: 'h' },
  throw: { v0: 'v', s: 'd', x: 'd', R: 'd', α: 'w', θ: 'w', φ: 'w' },
  solution: {},
}

const UNIT = '(?:km|cm|mm|mmol|mol|mL|ml|min|m|s|h|L|l)(?:²|³|\\^[23]|[23](?!\\d))?'
const UNITS_IN_LINE = new RegExp(`(?<=[\\d).²])\\s*(?:${UNIT}(?:\\s*/\\s*${UNIT})?(?![A-Za-z0-9₀])|°)`, 'g')
const PLAIN = /^([-+]?\d+(?:[.,]\d+)?)\s*(\D*)$/
const withoutUnits = (text: string) => text.replace(UNITS_IN_LINE, '')
const wordsIn = (line: string) => line.replace(/sqrt|sin|cos|tan|mmol|mol|min/gi, ' ').match(/\p{L}{3,}/gu)?.length ?? 0
/** One odd word after "s =" is a scribble in a calculation, not a sentence. */
const STARTS_WITH_LETTER = /^\s*(?:v\s*_?[0₀]|\p{L})\s*=/u
const ANSWER = /^(?:answer|result|antwort|ergebnis)\b[\s:]*/i

function bySymbols(lines: string[]): string | undefined {
  const left = new Set(lines.map((l) => l.split('=')[0].trim().replace(/v\s*_?[0₀]/, 'v0')))
  const any = (...s: string[]) => s.some((x) => left.has(x))
  if (any('n', 'c', 'V')) return 'solution'
  if (any('h', 'g', 'H')) return 'fall'
  if (any('a', 'v0')) return 'braking'
  return any('v', 's', 't', 'd') ? 'steady' : undefined
}

export function readNotes(text: string, choice: Choice = {}): Notes | null {
  if (!choice.template) {
    const reaction = findReaction(text)
    if (reaction) return { type: 'counts', task: reaction.task, counts: reaction.coefficients }
    const charges = readCharges(text)
    if (charges) return { type: 'counts', ...charges }
  }

  const lines = text
    .replace(/[≈~]/g, '=')
    .replace(/[−–]/g, '-')
    .split(/\n|;|⇒|=>/)
    .map((l) => l.trim())
    .filter(Boolean)
  const isMaths = (l: string) => l.includes('=') && wordsIn(l) <= (STARTS_WITH_LETTER.test(l) ? 1 : 0)
  const prose = lines.filter((l) => !isMaths(l) && !ANSWER.test(l)).join('\n')
  const maths = lines.filter((l) => isMaths(l) || ANSWER.test(l))
  const template = templateById(choice.template ?? kindOf(prose) ?? bySymbols(maths))
  if (!template) return null

  const symbols = template.quantities.map((q) => q.symbol)
  const aliased = (s: string) => withLetters(s, ALIASES[template.id])
  const symbolOf = (side: string) => {
    let s = aliased(side.trim())
    if (template.id === 'braking' && s === 'v') s = 'v0'
    return symbols.includes(s) ? s : null
  }
  const question = maths.find((l) => /=\s*\?/.test(l))
  const calculations = maths.filter((l) => l !== question)
  const isCalculation = (l: string) => !PLAIN.test(l.slice(l.indexOf('=') + 1).trim())
  const lastCalculated = calculations.filter(isCalculation).map((l) => symbolOf(l.split('=')[0])).findLast((s) => s !== null)
  const settled = choice.asked && symbols.includes(choice.asked) ? choice.asked : null
  const asked = settled ?? (question ? symbolOf(question.split('=')[0]) : null) ?? askedIn(prose, template) ?? lastCalculated ?? null

  const given: Given[] = givenIn(prose, template, asked)
  const working: string[] = []
  for (const line of calculations) {
    const [left, ...right] = line.split('=')
    const symbol = symbolOf(left)
    const plain = right.length === 1 ? PLAIN.exec(right[0].trim()) : null
    // "a = 5 m/s²" above the calculation is a given value. Below it, it is a step in between.
    if (plain && symbol && symbol !== asked && !working.length) {
      const base = template.quantities.find((q) => q.symbol === symbol)!.unit
      if (!given.some((g) => g.symbol === symbol)) given.push({ symbol, value: Number(plain[1].replace(',', '.')), unit: normalUnit(plain[2]) || base })
    } else working.push(line)
  }
  return { type: 'problem', problem: { template: template.id, given, asked }, working: asked ? arrange(working, asked, aliased) : null }
}

/** Sorts free lines into formula, numbers and result. */
function arrange(lines: string[], asked: string, aliased: (s: string) => string): Working | null {
  // For the starting speed, plain v means v0 unless both appear.
  const letters = (s: string) => {
    const out = aliased(s)
    return asked === 'v0' && !/v0/.test(out) ? out.replace(/v/g, 'v0') : out
  }
  const isAsked = (side: string) => letters(side).trim() === asked
  const others = (s: string) => /[a-z]/i.test(letters(s).replaceAll(asked, ''))
  const formulas: string[] = []
  let numbers: string[] = []
  let result: { value: string; unit: string } | null = null
  let equation = ''
  // "= 200 mL = 0.2 L": the earlier number was a step, not the result.
  const keep = () => {
    if (result) numbers.push(String(Number(result.value.replace(',', '.')) * (UNITS[result.unit]?.factor ?? 1)))
  }

  let onAsked = false
  for (const raw of lines) {
    const answer = ANSWER.test(raw)
    const line = raw.replace(ANSWER, '')
    const sides = line.split('=').map((s) => s.trim())
    if (answer) onAsked = true
    else if (sides[0] === '' ? !onAsked : !isAsked(sides[0])) {
      onAsked = false
      const clean = withoutUnits(line)
      // An equation such as v² = 2as or 0 = 400 − 10s. Steps for other quantities are left out.
      if (sides.length === 2 && letters(clean).includes(asked)) {
        if (others(clean)) formulas.push(letters(line))
        else equation = letters(clean)
      }
      continue
    } else onAsked = true

    for (const side of answer && sides.length === 1 ? sides : sides.slice(answer && !isAsked(sides[0]) ? 0 : 1)) {
      if (!side) continue
      const plain = PLAIN.exec(side)
      const clean = withoutUnits(side)
      if (plain) {
        keep()
        result = { value: plain[1], unit: normalUnit(plain[2]) }
      } else if (/[a-z]/i.test(letters(clean))) formulas.push(`${asked} = ${letters(side)}`)
      else {
        keep()
        result = null
        numbers.push(clean)
      }
    }
  }
  if (equation) numbers = []
  if (!formulas.length && !numbers.length && !equation && !result) return null
  return { formulas, substitution: equation || (numbers.length ? `${asked} = ${numbers.join(' = ')}` : ''), result: result?.value ?? '', unit: result?.unit ?? '' }
}

const latexUnit = (unit: string) => (unit === '°' ? '^\\circ' : `\\ \\mathrm{${unit.replace('²', '^2')}}`)

/** Turns any problem into the kind of task the step check already knows. */
export function taskFor(setup: Setup, known: Values = setup.all): NumericTask {
  const { template, asked, inputs, all } = setup
  const truth = known[asked.symbol]
  const flipped = known.a !== undefined && known.a < 0
  const sample = (factors: number[]): Values => {
    const k: Values = {}
    // Assumed values stay, because the student may have written them as plain numbers.
    inputs.forEach((i, n) => (k[i.quantity.symbol] = i.value * (i.said && i.quantity.symbol !== 'w' ? factors[n % factors.length] : 1)))
    const out = template.solve(k)!
    return { ...known, ...out, ...(flipped ? { a: -out.a } : {}) }
  }
  const squared = { braking: 'v0', fall: 't', throw: 'v' }[template.id as string]
  const rooted = Math.sqrt(Math.abs(truth)) !== truth && ['v0', 't', 'v'].includes(asked.symbol) && template.id !== 'steady'
  return {
    kind: 'numeric',
    id: 'notes',
    topic: 'Notes',
    title: template.title,
    story: '',
    given: [],
    scene: { steady: 'road', braking: 'road', throw: 'kick', fall: 'height', solution: 'volume' }[template.id] as NumericTask['scene'],
    part: { steady: 'car', braking: 'car', throw: 'football', fall: 'apple', solution: 'beaker' }[template.id],
    target: asked.symbol,
    targetName: asked.name,
    letters: template.quantities.map((q) => q.symbol),
    aliases: {},
    units: Object.entries(UNITS).filter(([, u]) => u.to === asked.unit).map(([label, u]) => ({ label, toSi: u.factor })),
    known: asked.symbol === 'v0' ? { ...known, v: 0 } : known,
    samples: [sample([1.3, 0.7]), sample([0.6, 1.9])],
    twins: rooted ? [{ value: truth ** 2, kind: 'root' as MistakeKind }] : [],
    squareRatio: squared && squared !== asked.symbol ? all[squared] : undefined,
    signHint: 'Go through your line and ask for each number: does it point forward or back, does it add or take away?',
    solution: [template.formulas[asked.symbol], `$${asked.symbol.replace('0', '_0')} = ${Number(all[asked.symbol].toPrecision(3))}${latexUnit(asked.unit)}$`].filter(Boolean),
  }
}

export interface Checked {
  setup: Setup
  task: NumericTask
  check: Check
  /** Something about the unit the student should know. */
  unitNote: string | null
}

/** Checks the calculation. Null when none of it can be read. */
export function checkWorking(problem: Problem, working: Working): Checked | null {
  // 10 or 9.8 for gravity and both signs for braking are all fine, as long as the rest fits.
  const setups = [undefined, 10, 9.8]
    .map((g) => setUp(g ? { ...problem, given: [...problem.given, { symbol: 'g', value: g, unit: 'm/s²' }] } : problem))
    .filter((s) => s !== null)
  const versions = setups.flatMap((setup) => [setup.all, ...(setup.all.a ? [{ ...setup.all, a: -setup.all.a }] : [])].map((known) => ({ setup, task: taskFor(setup, known) })))

  let best: (Checked & { score: number }) | null = null
  for (const { setup, task } of versions) {
    const base = setup.asked.unit
    const fits = task.units.some((u) => u.label === working.unit)
    let { result } = working
    let unit = fits ? working.unit : base
    const size = task.target === 'a' && task.known.a < 0
    if (!result) {
      const value = working.substitution ? chain(working.substitution, task.target, task.known)?.at(-1) : solveFor(working.formulas.at(-1) ?? '', task.target, task.known)
      if (value === undefined || value === null) continue
      result = value.toFixed(9)
      unit = base
    }
    const answers = (working.formulas.length ? working.formulas : ['']).map((formula): Answer => ({ formula, substitution: working.substitution, result, unit }))
    const checks = answers.map((a) => check(task, a))
    const found = checks.find((c) => c.steps.formula === 'wrong') ?? checks.at(-1)!
    if (found.played === null) continue
    const score = (found.firstWrong ? 0 : 4) + (found.steps.formula === 'ok' ? 2 : 0) + (size ? 0 : 0.5)
    const unitNote = !working.result || fits ? null : working.unit ? `The unit ${working.unit} does not fit here. I played your number as ${base}.` : `There is no unit behind your result. I played it as ${base}.`
    if (!best || score > best.score) best = { setup, task, check: found, unitNote, score }
  }
  return best
}
