import { readCharges } from './chargeNotes'
import { check, type Answer, type Check } from './check'
import { chain, solveFor, withLetters } from './expression'
import { setUp, convert, kindOfUnit, showUnit, templateById, templates, tex, UNITS, type Given, type Problem, type Setup, type Template, type Values } from './problems'
import { askedIn, findReaction, givenIn, kindOf, normalUnit } from './understand'
import type { MistakeKind, NumericTask, CountTask } from './tasks'

/** Free notes: the problem in words, the student's own calculation below it, or only one of the two. */
export type Notes =
  | { type: 'counts'; task: CountTask; counts: number[] | null }
  | { type: 'problem'; problem: Problem; working: Working | null }

/** Part of a calculation. A plain number keeps its unit, so it can be read in any set of units. */
type Step = string | { value: number; unit: string }

export interface Working {
  /** Lines with letters. More than one when the student rearranged a formula. */
  formulas: string[]
  steps: Step[]
  /** One line with numbers that still contains the wanted letter. */
  equation: string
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
  accelerate: { d: 's', x: 's' },
  force: {},
  spring: { D: 'k', x: 's', d: 's' },
  lift: { W: 'E', s: 'h' },
  ohm: { V: 'U' },
  power: { V: 'U' },
  density: { d: 'ρ', D: 'ρ' },
  molar: {},
  collision: {},
  seesaw: { a1: 'r1', d1: 'r1', l1: 'r1', s1: 'r1', a2: 'r2', d2: 'r2', l2: 'r2', s2: 'r2' },
  lever: { a1: 'r1', d1: 'r1', l1: 'r1', s1: 'r1', a2: 'r2', d2: 'r2', l2: 'r2', s2: 'r2' },
  pendulum: { t: 'T', L: 'l' },
  slope: { α: 'w', θ: 'w', φ: 'w', d: 's', l: 's' },
  gas: { P1: 'p1', P2: 'p2' },
  heating: {},
  titration: {},
  ph: {},
}

const POWER = '(?:²|³|\\^[23]|[23](?!\\d))?'
const SINGLE = '(?:°C|bar|kPa|hPa|Pa|atm|K|km|cm|mmol|mm|mol|mL|ml|min|mA|mV|mg|kg|kN|kJ|kW|kV|kΩ|[Oo]hm|m|s|h|L|l|g|N|J|W|V|A|Ω)'
// Only real compound units: in √(2s/g) both letters are quantities.
const COMPOUND = '(?:km\\s*/\\s*h|(?:m|kg|N)\\s*/\\s*(?:s|m|cm)|k?g\\s*/\\s*(?:mol|cm|m[Ll]|[Ll])|mol\\s*/\\s*[Ll]|m[²2]\\s*/\\s*s)'
const UNITS_IN_LINE = new RegExp(`(?<=[\\d).²³])\\s*(?:(?:${COMPOUND}|${SINGLE})${POWER}(?![A-Za-z0-9₀₁₂])|°)`, 'g')
/** One number, maybe with a unit such as m/s². "90·2" is a calculation. */
const PLAIN = /^([-+]?\d+(?:[.,]\d+)?)\s*((?:[\p{L}°][^\d·*+()]*[23]?)?)[.\s]*$/u
const withoutUnits = (text: string) => text.replace(UNITS_IN_LINE, '')
const wordsIn = (line: string) => line.replace(/sqrt|sin|cos|tan|log|mmol|mol|min|ohm|bar|kPa|hPa|atm/gi, ' ').match(/\p{L}{3,}/gu)?.length ?? 0
/** One odd word after "s =" is a scribble in a calculation, not a sentence. */
const STARTS_WITH_LETTER = /^\s*(?:v\s*_?[0₀]|\p{L}[12]?)\s*=/u
const ANSWER = /^(?:answer|result|antwort|ergebnis)\b[\s:]*/i

function bySymbols(lines: string[]): string | undefined {
  const left = [...new Set(lines.map((l) => l.split('=')[0].trim().replace(/v\s*_?[0₀]/, 'v0')))].filter((s) => /^(v0|\p{L}[12]?)$/u.test(s))
  // The kind that knows most of the letters. The units decide between kinds that share letters.
  const units = lines.map((l) => kindOfUnit(normalUnit(PLAIN.exec(l.split('=').at(-1)!.trim())?.[2] ?? '')))
  let best: { id: string; score: number } | null = null
  for (const t of templates) {
    const known = left.filter((s) => t.quantities.some((q) => q.symbol === withLetters(s, ALIASES[t.id]) || (t.id === 'braking' && s === 'v')))
    const fits = new Set(t.quantities.map((q) => kindOfUnit(q.unit)).filter((k) => units.includes(k))).size
    const score = known.length * 2 + fits + known.filter((s) => t.quantities.some((q) => q.symbol === s)).length * 0.1
    if (known.length === left.length && known.length > 0 && (!best || score > best.score)) best = { id: t.id, score }
  }
  return best?.id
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
    // Lines of maths use plain letters: m₁ and m_1 become m1, pH becomes p.
    .map((l) => (l.includes('=') ? l.replace(/log(?:_10|₁₀)/gi, 'log').replace(/_?[₁]|(?<=\p{L})_1(?!\d)/gu, '1').replace(/_?[₂]|(?<=\p{L})_2(?!\d)/gu, '2').replace(/(?<!\d\s?)pH(?:-?[Ww]ert)?/g, 'p') : l).trim())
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
  // v is not the same as v1.
  const wanted = new RegExp(`${asked}(?![012])`, 'g')
  const others = (s: string) => /[a-zρ]/i.test(letters(s).replace(wanted, ''))
  const formulas: string[] = []
  const steps: Step[] = []
  let result: { value: string; unit: string } | null = null
  let equation = ''
  // "= 200 mL = 0.2 L": the earlier number was a step, not the result.
  const keep = () => {
    if (result) steps.push({ value: Number(result.value.replace(',', '.')), unit: result.unit })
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
      if (sides.length === 2 && letters(clean).search(wanted) >= 0) {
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
      } else if (/[a-zρ]/i.test(letters(clean))) formulas.push(`${asked} = ${letters(side)}`)
      else {
        keep()
        result = null
        steps.push(clean)
      }
    }
  }
  if (!formulas.length && !steps.length && !equation && !result) return null
  return { formulas, steps, equation, result: result?.value ?? '', unit: result?.unit ?? '' }
}

/** The line with numbers, with plain steps converted to the unit used for checking. */
function substitutionIn(working: Working, asked: string, unit: string): string {
  if (working.equation || !working.steps.length) return working.equation
  return `${asked} = ${working.steps.map((s) => (typeof s === 'string' ? s : (convert(s.value, s.unit, unit) ?? s.value))).join(' = ')}`
}

const latexUnit = (unit: string) => (unit === '°' ? '^\\circ' : `\\ \\mathrm{${unit.replace('²', '^2').replace('³', '^3').replace('Ω', '\\Omega ')}}`)

const LOOK: Record<Template['id'], [NumericTask['scene'], string]> = {
  steady: ['road', 'car'],
  accelerate: ['road', 'motorbike'],
  braking: ['road', 'car'],
  force: ['road', 'truck'],
  throw: ['kick', 'football'],
  fall: ['height', 'apple'],
  solution: ['volume', 'beaker'],
  spring: ['load', 'weight'],
  lift: ['load', 'crate'],
  density: ['load', 'brick'],
  molar: ['load', 'sack'],
  ohm: ['lamp', ''],
  power: ['lamp', ''],
  collision: ['road', 'car'],
  seesaw: ['load', 'crate'],
  lever: ['load', 'weight'],
  pendulum: ['kick', 'basketball'],
  slope: ['load', 'crate'],
  gas: ['lamp', ''],
  heating: ['lamp', ''],
  titration: ['lamp', ''],
  ph: ['lamp', ''],
}

/** Turns any problem into the kind of task the step check already knows. */
export function taskFor(setup: Setup, known: Values = setup.all): NumericTask {
  const { template, asked, inputs, all } = setup
  const truth = known[asked.symbol]
  const flipped = known.a < 0
  const sample = (factors: number[]): Values => {
    const k: Values = {}
    // Assumed values stay, because the student may have written them as plain numbers.
    inputs.forEach((i, n) => (k[i.quantity.symbol] = i.value * (i.said && !['w', 'g'].includes(i.quantity.symbol) ? factors[n % factors.length] : 1)))
    const out = template.solve(k)!
    return { ...known, ...out, ...(flipped ? { a: -out.a } : {}) }
  }
  const squared = { braking: 'v0', accelerate: 't', fall: 't', throw: 'v' }[template.id as string]
  const rooted = Math.sqrt(Math.abs(truth)) !== truth && ['v0', 't', 'v'].includes(asked.symbol) && ['braking', 'accelerate', 'fall', 'throw'].includes(template.id)
  return {
    kind: 'numeric',
    id: 'notes',
    topic: 'Notes',
    title: template.title,
    story: '',
    given: [],
    scene: LOOK[template.id][0],
    part: LOOK[template.id][1],
    target: asked.symbol,
    targetName: asked.name,
    letters: template.quantities.map((q) => q.symbol),
    aliases: {},
    units: Object.entries(UNITS).filter(([, u]) => u.kind === kindOfUnit(asked.unit) && !u.offset).map(([label]) => ({ label, toSi: convert(1, label, asked.unit)! })),
    known: asked.symbol === 'v0' ? { ...known, v: 0 } : known,
    samples: [sample([1.3, 0.7]), sample([0.6, 1.9])],
    twins: [
      ...(rooted ? [{ value: truth ** 2, kind: 'root' as MistakeKind }] : []),
      // Gravity left out of m · g · h. Otherwise it looks like a slipped decimal point.
      ...(setup.template.id === 'lift' ? [truth / known.g, truth * known.g].map((value) => ({ value, kind: 'missing' as MistakeKind })) : []),
      // Degrees Celsius put straight into the formula.
      ...(setup.template.id === 'heating' && ['V1', 'V2'].includes(asked.symbol) ? [{ value: template.solve({ ...known, [asked.symbol]: undefined!, T1: known.T1 - 273.15, T2: known.T2 - 273.15 })![asked.symbol], kind: 'unit' as MistakeKind }] : []),
    ],
    squareRatio: squared && squared !== asked.symbol ? all[squared] : undefined,
    signHint: 'Go through your line and ask for each number: does it point forward or back, does it add or take away?',
    solution: [template.formulas[asked.symbol], `$${tex(asked.symbol)} = ${Number(all[asked.symbol].toPrecision(3))}${asked.unit === 'pH' ? '' : latexUnit(asked.unit)}$`].filter(Boolean),
  }
}

export interface Checked {
  setup: Setup
  task: NumericTask
  check: Check
  /** The number to act out, in the unit of the setup. */
  played: number
  /** Something about the unit the student should know. */
  unitNote: string | null
}

/** Checks the calculation. Null when none of it can be read. */
export function checkWorking(problem: Problem, working: Working): Checked | null {
  // 10 or 9.8 for gravity and both signs for braking are all fine, as long as the rest fits.
  // The same goes for km and h instead of m and s.
  const versions = [undefined, 10, 9.8].flatMap((g) => {
    const p = g ? { ...problem, given: [...problem.given, { symbol: 'g', value: g, unit: 'm/s²' }] } : problem
    const setup = setUp(p)
    const usesOther = setup?.template.quantities.some((q) => q.alt)
    return [setUp(p), usesOther ? setUp(p, true) : null].flatMap((own) => (own && setup ? [{ setup, own }] : []))
  }).flatMap(({ setup, own }) => [own.all, ...(own.template.id === 'braking' ? [{ ...own.all, a: -own.all.a }] : [])].map((known) => ({ setup, own, task: taskFor(own, known) })))

  let best: (Checked & { score: number }) | null = null
  for (const { setup, own, task } of versions) {
    const base = own.asked.unit
    const substitution = substitutionIn(working, task.target, base)
    // A result in °C is turned into kelvin, the only scale the formulas know.
    const warm = UNITS[working.unit]?.offset !== undefined && kindOfUnit(working.unit) === kindOfUnit(base)
    const fits = warm || base === 'pH' || task.units.some((u) => u.label === working.unit)
    let result = warm && working.result ? String(convert(Number(working.result.replace(',', '.')), working.unit, base)) : working.result
    let unit = fits && !warm && base !== 'pH' ? working.unit : base
    const size = task.target === 'a' && task.known.a < 0
    if (!result) {
      const value = substitution ? chain(substitution, task.target, task.known)?.at(-1) : solveFor(working.formulas.at(-1) ?? '', task.target, task.known)
      if (value === undefined || value === null) continue
      result = value.toFixed(9)
      unit = base
    }
    const answers = (working.formulas.length ? working.formulas : ['']).map((formula): Answer => ({ formula, substitution, result, unit }))
    const checks = answers.map((a) => check(task, a))
    const found = checks.find((c) => c.steps.formula === 'wrong') ?? checks.at(-1)!
    if (found.played === null) continue
    const score = (found.firstWrong ? 0 : 4) + (found.steps.formula === 'ok' ? 2 : 0) + (size ? 0 : 0.5)
    const unitNote = !working.result || fits ? null : working.unit ? `The unit ${working.unit} does not fit here. I played your number as ${base}.` : `There is no unit behind your result. I played it as ${base}.`
    if (!best || score > best.score) best = { setup, task, check: found, played: convert(found.played, base, setup.asked.unit) ?? found.played, unitNote, score }
  }
  return best
}
