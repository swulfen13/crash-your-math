import { convert, kindOfUnit, templates, UNITS, type Given, type Template } from './problems'
import { parseEquation, reactionOf, tasks, type ReactionTask } from './tasks'

const WORDS = '[Dd]egrees? [Cc]elsius|[Gg]rad [Cc]elsius|[Kk]elvins?|[Dd]egrees?|[Gg]rad|[Mm]et(?:er|re)[ns]?|[Ll]it(?:er|re)[ns]?|[Ss]econds?|[Ss]ekunden?|[Mm]inutes?|[Mm]inuten?|[Hh]ours?|[Ss]tunden?|[Gg]rams?|[Gg]ramm|[Kk]ilograms?|[Kk]ilogramm|[Nn]ewtons?|[Vv]olts?|[Aa]mperes?|[Aa]mps?|[Oo]hms?|[Ww]atts?|[Jj]oules?|[Mm]oles?'
const SIGNS = Object.keys(UNITS)
  .flatMap((u) => [u, u.replace('²', '^2').replace('³', '^3'), u.replace('²', '2').replace('³', '3'), u.replace('L', 'l'), u.toLowerCase() === 'km/h' ? 'kmh' : u])
  .filter((u, i, all) => all.indexOf(u) === i)
  .sort((a, b) => b.length - a.length)
  .map((u) => u.replace(/[/^]/g, '\\$&'))
  .join('|')
const NUMBER_WITH_UNIT = new RegExp(`(-?\\d+(?:[.,]\\d+)?)\\s*(${SIGNS}|${WORDS})(?![\\p{L}\\d²³/])`, 'gu')

const SPELLED: [RegExp, string][] = [
  [/celsius$/i, '°C'], [/^kelvins?$/i, 'K'], [/^kmh$/i, 'km/h'], [/^(degrees?|grad)$/i, '°'], [/^met(er|re)[ns]?$/i, 'm'], [/^lit(er|re)[ns]?$/i, 'L'], [/^(seconds?|sekunden?)$/i, 's'], [/^(minutes?|minuten?)$/i, 'min'],
  [/^(hours?|stunden?)$/i, 'h'], [/^(grams?|gramm)$/i, 'g'], [/^kilogram(s|m)?$/i, 'kg'], [/^newtons?$/i, 'N'], [/^volts?$/i, 'V'], [/^amp(ere)?s?$/i, 'A'], [/^ohms?$/i, 'Ω'], [/^watts?$/i, 'W'], [/^joules?$/i, 'J'], [/^moles?$/i, 'mol'],
]

export function normalUnit(unit: string): string {
  const u = unit.trim().replace(/\^/g, '').replace(/2$/, '²').replace(/3$/, '³').replace(/ohm/i, 'Ω').replace(/\u2126/g, 'Ω')
  const litres = u.replace(/^(m?)l$/, '$1L').replace(/\/(m?)l$/, '/$1L')
  return SPELLED.find(([re]) => re.test(u))?.[1] ?? (litres in UNITS ? litres : u in UNITS ? u : u.toLowerCase())
}

/** English and German words that point to a kind of problem. Order matters. */
const KINDS: [Template['id'], RegExp][] = [
  ['ph', /\bpH\b|pH-?[Ww]ert/],
  ['titration', /neutrali[sz]|titrat|titrier/i],
  ['heating', /(?=[\s\S]*(?:gas|\bair\b|luft|balloon|ballon|piston|kolben))(?=[\s\S]*(?:°C|\d\s*K\b|kelvin|celsius|temperatur))/i],
  ['gas', /\bpressure|\bdruck\b|\d\s*(?:bar|k?Pa|hPa|atm)\b/],
  ['seesaw', /see-?saw|wippe/i],
  ['lever', /\blever\b|\bhebel/i],
  ['pendulum', /pendulum|pendel|\bswings?\b|schwingt/i],
  ['slope', /\bslope|\bincline|schiefe[nr]? ebene|\bam hang\b|\brampe?\b|slides? down/i],
  ['collision', /collision|collide|crash(?:es)? into|hits a (?:standing|parked)|stick together|zusammensto(?:ß|ss)|prallt|fährt auf ein/i],
  ['density', /densit|dichte|g\/cm|kg\/m(³|\^?3)/i],
  ['molar', /molar mass|molare[nr]? masse|g\/mol/i],
  ['solution', /mol\b|mol\/l|concentration|konzentration|stoffmenge/i],
  ['ohm', /resist|widerstand|Ω|\u2126|\bohms?\b/i],
  ['power', /\bwatts?\b|\d\s*k?W\b|electric(al)? power|leistung/],
  ['spring', /\bspring\b|feder|N\/c?m\b/i],
  ['lift', /\blift|\bhebt|heben|hochgehoben|energie|energy|joule/i],
  ['braking', /brak|brems|decelerat|verzöger|comes? to a (stop|halt)|zum stehen|zum stillstand/i],
  ['force', /\bforce|kraft|\d\s*k?N\b|newton/i],
  ['throw', /throw|threw|kick|launch|wirf|warf|wurf|geworfen|schie(ß|ss)t|abgeschossen|geschossen/i],
  ['fall', /\bfall|\bfell\b|\bdrop|fällt|fallen|herunter|hinunter|runter/i],
  ['accelerate', /accelerat|beschleunig|speeds? up|from rest|aus dem stand/i],
  ['steady', /steady|constant|konstant|gleichmäßig|gleichförmig|km\/h|m\/s|speed|geschwindigkeit/i],
]

/** What the question asks for: the kind of unit of the wanted quantity. */
const QUESTIONS: [RegExp, string][] = [
  [/(which|[Ww]hat)( is the)? pH|[Ww]elche[nr]? pH/, 'pH'],
  [/(how much|which|what|how high)( is the)? (\w+ )?pressure|welche[rn]? (\w+ )?druck|wie (hoch|groß) ist der druck/i, 'pressure'],
  [/(which|what)( is the)? (\w+ )?temperature|how (hot|warm)|welche temperatur|wie (heiß|warm)/i, 'temperature'],
  [/how long (must|should|is|does) (the|a|its) (pendulum|rope|string)[^.?]*( be)?\?|wie lang (ist|muss)/i, 'length'],
  [/(which|what)( is the)? (swing )?period|welche (schwingungs|perioden)dauer/i, 'time'],
  [/where (must|should|does)|wo muss/i, 'length'],
  [/how (hard|strongly)|(which|what)( is the| was the)? (de|ac)celeration|wie stark (bremst|muss|beschleunigt)|welche (beschleunigung|verzögerung|bremsbeschleunigung)|(find|calculate) the (de|ac)celeration/i, 'acceleration'],
  [/(how much|which|what)( is the)? (\w+ )?current|welcher strom|wie viel strom|welche stromstärke|stromstärke\?/i, 'current'],
  [/(how much|which|what)( is the)? (\w+ )?resistance|welche[rn]? widerstand/i, 'resistance'],
  [/(how much|which|what)( is the)? (\w+ )?voltage|welche spannung/i, 'voltage'],
  [/(how much|which|what)( is the)? (\w+ )?power|welche (\w+ )?leistung/i, 'power'],
  [/(how much|which|what)( is the)? (\w+ )?energy|wie ?viel energie|welche energie/i, 'energy'],
  [/(which|what)( is the)? spring constant|welche federkonstante/i, 'stiffness'],
  [/(how much|which|what)( is the)? (\w+ )?force|welche kraft|wie viel kraft/i, 'force'],
  [/(which|what)( is the)? (\w+ )?density|welche dichte/i, 'density'],
  [/(which|what)( is the)? molar mass|welche molare masse/i, 'molar mass'],
  [/how heavy|how many (g|kg|grams|kilograms)\b|(which|what)( is the)? (\w+ )?mass|how much does .* weigh|wie schwer|welche masse|wie ?viele? (g|kg|gramm|kilogramm)\b/i, 'mass'],
  [/how fast|(what|which)( is the| was the)? (\w+ )?(speed|velocity)|wie schnell|welche (\w+ ?)?geschwindigkeit/i, 'speed'],
  [/how long|how much time|how many (seconds|minutes|hours)|wie lange?\b|welche zeit/i, 'time'],
  [/how far|how high|(what|which)( is the)? (\w+ )?(distance|height|stretch)|wie weit|wie hoch|welche (strecke|höhe)|wie lang ist/i, 'length'],
  [/(what|which)( is the)? (\w+ )?concentration|welche (\w+)?konzentration|how concentrated/i, 'concentration'],
  [/how many mol|(what|which) amount|wie viele? mol|welche stoffmenge/i, 'amount'],
  [/how much|how many (ml|l|lit)|(what|which)( is the)? (\w+ )?volume|how big|wie groß|wie ?viele? (ml|l|lit)|wie ?viel|welches volumen/i, 'volume'],
]

export function findReaction(text: string): { task: ReactionTask; coefficients: number[] } | null {
  const plain = text.replace(/[₀-₉]/g, (d) => String('₀₁₂₃₄₅₆₇₈₉'.indexOf(d)))
  for (const line of text.split('\n').reverse()) {
    const own = parseEquation(line)
    // Known equations keep their title.
    const same = (a: { formula: string }[], b: { formula: string }[]) => a.map((m) => m.formula).join() === b.map((m) => m.formula).join()
    if (own) return { task: tasks.find((t): t is ReactionTask => t.kind === 'reaction' && same(t.reactants, own.reactants) && same(t.products, own.products)) ?? reactionOf(own.reactants, own.products), coefficients: own.counts }
  }
  const terms = [...plain.matchAll(/(?<![A-Za-z\d])(\d*)\s?((?:[A-Z][a-z]?\d*)+)(?![A-Za-z])/g)].map((m) => ({ formula: m[2], count: m[1] === '' ? 1 : Number(m[1]) }))
  for (const task of tasks) {
    if (task.kind !== 'reaction') continue
    // The last mention counts: below the problem stands the student's own version.
    const own = [...task.reactants, ...task.products].map((m) => terms.findLast((t) => t.formula === m.formula)?.count)
    if (own.every((n) => n !== undefined)) return { task, coefficients: own }
  }
  return null
}

/** Problems from our own list carry their title, so they need no guessing. */
export const kindOf = (text: string) => templates.find((t) => text.includes(t.title))?.id ?? KINDS.find(([, words]) => words.test(text))?.[0]

export function askedIn(text: string, template: Template): string | null {
  const wanted = QUESTIONS.find(([re]) => re.test(text))?.[1]
  // With two of a kind, the second one is wanted: the text names the first one with its value.
  return template.quantities.findLast((q) => kindOfUnit(q.unit) === wanted && q.symbol !== 'g')?.symbol ?? null
}

/** 2·10⁻³ becomes 0.002. */
const withoutPowers = (text: string) =>
  text.replace(/(?:(\d+(?:[.,]\d+)?)\s*[·*x×]\s*)?10(?:\^\(?(-?\d+)\)?|(⁻?[⁰¹²³⁴⁵⁶⁷⁸⁹]+))/g, (_, front: string | undefined, plain: string | undefined, raised: string | undefined) => {
    const power = plain ?? raised!.replace('⁻', '-').replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹]/g, (d) => String('⁰¹²³⁴⁵⁶⁷⁸⁹'.indexOf(d)))
    return String(Number(`${front?.replace(',', '.') ?? 1}e${power}`))
  })

/** Numbers with a unit, each given to the first free quantity that has this unit. */
export function givenIn(text: string, template: Template, asked: string | null): Given[] {
  const given: Given[] = []
  const ph = template.id === 'ph' && asked !== 'p' ? /pH[^\d.?!]{0,16}(\d+(?:[.,]\d+)?)/.exec(text) : null
  if (ph) given.push({ symbol: 'p', value: Number(ph[1].replace(',', '.')), unit: 'pH' })
  for (const m of withoutPowers(text).matchAll(NUMBER_WITH_UNIT)) {
    const unit = normalUnit(m[2])
    const q = template.quantities.find((x) => convert(1, unit, x.unit) !== null && x.symbol !== asked && !given.some((g) => g.symbol === x.symbol))
    if (q) given.push({ symbol: q.symbol, value: Number(m[1].replace(',', '.')), unit })
  }
  return given
}
