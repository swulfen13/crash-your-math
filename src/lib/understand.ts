import { UNITS, type Given, type Template } from './problems'
import { tasks, type ReactionTask } from './tasks'

const NUMBER_WITH_UNIT = /(-?\d+(?:[.,]\d+)?)\s*(km\/h|m\/s²|m\/s\^2|m\/s2|m\/s|mol\/l|mmol|mol|ml|km|cm|min|°|degrees?|grad|meters?|metres?|metern?|liters?|litres?|litern?|seconds?|sekunden?|minutes?|minuten?|hours?|stunden?|m|s|h|l)(?![a-zäöü²/])/gi

const SPELLED: [RegExp, string][] = [
  [/^m\/s(²|\^2|2)$/i, 'm/s²'], [/^mol\/l$/i, 'mol/L'], [/^ml$/i, 'mL'], [/^(l|lit(er|re)[ns]?)$/i, 'L'],
  [/^(degrees?|grad)$/i, '°'], [/^met(er|re)[ns]?$/i, 'm'], [/^(seconds?|sekunden?)$/i, 's'], [/^(minutes?|minuten?)$/i, 'min'], [/^(hours?|stunden?)$/i, 'h'],
]

export function normalUnit(unit: string): string {
  const u = unit.trim()
  return SPELLED.find(([re]) => re.test(u))?.[1] ?? (u in UNITS ? u : u.toLowerCase())
}

/** English and German words that point to a kind of problem. Order matters. */
const KINDS: [Template['id'], RegExp][] = [
  ['solution', /mol\b|mol\/l|concentration|konzentration|stoffmenge/i],
  ['braking', /brak|brems|decelerat|verzöger|comes? to a (stop|halt)|zum stehen|zum stillstand/i],
  ['throw', /throw|threw|kick|launch|wirf|warf|wurf|geworfen|schie(ß|ss)t|abgeschossen|geschossen/i],
  ['fall', /\bfall|\bfell\b|\bdrop|fällt|fallen|herunter|hinunter|runter/i],
  ['steady', /steady|constant|konstant|gleichmäßig|gleichförmig|km\/h|m\/s|speed|geschwindigkeit/i],
]

/** What the question asks for: unit of the wanted quantity. */
const QUESTIONS: [RegExp, string[]][] = [
  [/how (hard|strongly)|which (de|ac)celeration|what (is the )?(de|ac)celeration|wie stark|welche (beschleunigung|verzögerung|bremsbeschleunigung)/i, ['m/s²']],
  [/how fast|(what|which)( is the| was the)? (\w+ )?(speed|velocity)|wie schnell|welche (\w+)?geschwindigkeit/i, ['m/s']],
  [/how long|how much time|how many (seconds|minutes|hours)|wie lange?\b|welche zeit/i, ['s']],
  [/how far|how high|(what|which)( is the)? (\w+ )?(distance|height)|wie weit|wie hoch|welche (strecke|höhe)|wie lang ist/i, ['m']],
  [/(what|which)( is the)? (\w+ )?concentration|welche (\w+)?konzentration|how concentrated/i, ['mol/L']],
  [/how many mol|(what|which) amount|wie viele? mol|welche stoffmenge/i, ['mol']],
  [/how much|how many (ml|l|lit)|(what|which)( is the)? volume|wie ?viele? (ml|l|lit)|wie viel|welches volumen/i, ['L']],
]

export function findReaction(text: string): { task: ReactionTask; coefficients: number[] } | null {
  const plain = text.replace(/[₀-₉]/g, (d) => String('₀₁₂₃₄₅₆₇₈₉'.indexOf(d)))
  const terms = [...plain.matchAll(/(?<![A-Za-z\d])(\d*)\s?((?:[A-Z][a-z]?\d*)+)(?![A-Za-z])/g)].map((m) => ({ formula: m[2], count: m[1] === '' ? 1 : Number(m[1]) }))
  for (const task of tasks) {
    if (task.kind !== 'reaction') continue
    // The last mention counts: below the problem stands the student's own version.
    const own = [...task.reactants, ...task.products].map((m) => terms.findLast((t) => t.formula === m.formula)?.count)
    if (own.every((n) => n !== undefined)) return { task, coefficients: own }
  }
  return null
}

export const kindOf = (text: string) => KINDS.find(([, words]) => words.test(text))?.[0]

export function askedIn(text: string, template: Template): string | null {
  const wanted = QUESTIONS.find(([re]) => re.test(text))?.[1]
  return template.quantities.find((q) => wanted?.includes(q.unit) && q.symbol !== 'g')?.symbol ?? null
}

/** Numbers with a unit, each given to the first free quantity that has this unit. */
export function givenIn(text: string, template: Template, asked: string | null): Given[] {
  const given: Given[] = []
  for (const m of text.matchAll(NUMBER_WITH_UNIT)) {
    const unit = normalUnit(m[2])
    const q = template.quantities.find((x) => x.unit === UNITS[unit]?.to && x.symbol !== asked && !given.some((g) => g.symbol === x.symbol))
    if (q) given.push({ symbol: q.symbol, value: Number(m[1].replace(',', '.')), unit })
  }
  return given
}
