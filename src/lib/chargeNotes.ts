import { atomKinds } from '../library/atoms'
import { bondKinds } from '../library/bonds'
import { activity, anions, cations, type Ion } from '../library/ions'
import { atomTask, bondTask, metalTask, saltTask, type CountTask } from './tasks'
import { kindOf } from './understand'

/** Counts are null when the notes name the problem but not all numbers. */
export type CountNotes = { task: CountTask; counts: number[] | null }

/** Mg²⁺, Mg^{2+} and Mg2+ all become Mg2+. */
const plain = (text: string) =>
  text
    .replace(/[₀-₉]/g, (d) => String('₀₁₂₃₄₅₆₇₈₉'.indexOf(d)))
    .replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹]/g, (d) => String('⁰¹²³⁴⁵⁶⁷⁸⁹'.indexOf(d)))
    .replace(/[⁺]/g, '+')
    .replace(/[⁻−–]/g, '-')
    .replace(/→|⟶/g, '->')
    .replace(/[\^{}]/g, '')

const lastMatch = (text: string, re: RegExp) => [...text.matchAll(re)].at(-1)
const number = (text: string | undefined) => (text ? Number(text) : 1)

function ionPattern(i: Ion): string {
  const size = Math.abs(i.charge)
  const sign = i.charge > 0 ? '\\+' : '-'
  // "Ag + Cu" is an atom and a plus sign, not a silver ion.
  const gap = size === 1 ? '' : '\\s?'
  return `${i.formula}${gap}(?:${size === 1 ? '1?' : size}${sign}|${sign}${size})(?![>\\w])`
}
const mentions = (text: string, i: Ion) => new RegExp(`(?<![A-Za-z])${ionPattern(i)}`).test(text)

const PARTICLES = ['protone?n?s?', 'neutrone?n?s?', 'electrons?|elektrone?n?']

function readAtom(text: string): CountNotes | null {
  if (!/proton|neutron|electron|elektron/i.test(text)) return null
  const charged = [...text.matchAll(/(?<![A-Za-z])([A-Z][a-z]?)([1-4]?)([+-])(?![>\w])/g)].find((m) => atomKinds.some((k) => k.symbol === m[1]))
  const named = atomKinds.findIndex((k) => new RegExp(`(?<!\\p{L})(?:${k.name}|${k.de})(?!\\p{L})`, 'iu').test(text))
  // A bare symbol needs a word next to it that shows it is meant as one.
  const lone = atomKinds.findIndex((k) => new RegExp(`(?<![A-Za-z])${k.symbol}(?:-\\d+)?(?=\\s*[:,(]|-\\d|\\s+(?:atom|ion|has|have|hat|haben)(?![a-z]))`).test(text))
  const index = charged ? atomKinds.findIndex((k) => k.symbol === charged[1]) : named >= 0 ? named : lone
  if (index < 0) return null
  const kind = atomKinds[index]
  const charge = charged
    ? number(charged[2]) * (charged[3] === '+' ? 1 : -1)
    : /(?<!\p{L})ions?(?!\p{L})/iu.test(text) || /-ion\b/i.test(text)
      ? ([...cations, ...anions].find((i) => i.formula === kind.symbol)?.charge ?? 0)
      : 0
  const mass = /(?:mass number|massenzahl)\D{0,8}(\d+)/i.exec(text)?.[1] ?? new RegExp(`(?:${kind.symbol}|${kind.name}|${kind.de})-(\\d+)`, 'i').exec(text)?.[1]
  const counts = PARTICLES.map((p) => lastMatch(text, new RegExp(`(\\d+)\\s*(?:${p})(?!\\p{L})|(?:${p})\\s*[:=]\\s*(\\d+)`, 'giu'))).map((m) => (m ? Number(m[1] ?? m[2]) : null))
  const task = atomTask(index + 1, mass && Number(mass) > index ? Number(mass) : kind.mass, charge)
  return { task, counts: counts.every((c) => c !== null) ? counts : null }
}

function readBond(text: string): CountNotes | null {
  if (!/lone pair|bonding pair|electron pair|electron dot|lewis|elektronenpaar|elektronenpunkt/i.test(text)) return null
  const bond = bondKinds.find((b) => new RegExp(`(?<![A-Za-z])${b.formula}(?![A-Za-z\\d])`).test(text)) ?? bondKinds.find((b) => new RegExp(`(?<!\\p{L})${b.name}(?!\\p{L})`, 'iu').test(text))
  if (!bond) return null
  const counts = ['(?:bonding|shared|bindende[sn]?)', '(?:lone|free|freie[sn]?|nicht\\s?bindende[sn]?)'].map((w) => lastMatch(text, new RegExp(`(\\d+)\\s*${w}|${w}[\\p{L}\\s]*[:=]\\s*(\\d+)`, 'giu'))).map((m) => (m ? Number(m[1] ?? m[2]) : null))
  return { task: bondTask(bond), counts: counts.every((c) => c !== null) ? counts : null }
}

function readMetal(text: string): CountNotes | null {
  for (const line of text.split('\n').reverse()) {
    const left = line.split('->')[0]
    const metals = cations.filter((c) => activity.includes(c.formula) && new RegExp(`(?<![A-Za-z])${c.formula}(?!\\s?\\d*[+-](?!\\s)|[A-Za-z\\d(])`).test(left))
    const ion = cations.find((c) => activity.includes(c.formula) && c.formula + c.charge !== 'Fe3' && mentions(left, c))
    const metal = metals.find((m) => m.formula !== ion?.formula)
    if (!ion || !metal) continue
    const atoms = new RegExp(`(\\d*)\\s?(?<![A-Za-z])${metal.formula}(?![A-Za-z\\d])`).exec(left)
    const ions = new RegExp(`(\\d*)\\s?(?<![A-Za-z])${ionPattern(ion)}`).exec(left)
    return { task: metalTask(metal, ion), counts: [number(atoms?.[1]), number(ions?.[1])] }
  }
  return null
}

function readSalt(text: string): CountNotes | null {
  // "0.5 mol/L NaCl" is a solution, not a question about ions.
  const free = kindOf(text) === undefined
  let best: { cation: Ion; anion: Ion; counts: number[] | null } | null = null
  for (const cation of cations)
    for (const anion of anions) {
      const both = mentions(text, cation) && mentions(text, anion)
      const twoKinds = cations.filter((c) => c.formula === cation.formula).length > 1
      const named = free && !twoKinds && new RegExp(`(?:${cation.name}|${cation.de})[\\s-]*(?:${anion.name}|${anion.de})(?!\\p{L})`, 'iu').test(text)
      const part = (i: Ion) => (i.group ? `(?:\\(${i.formula}\\)(\\d+)|${i.formula}(?!\\d))` : `${i.formula}(\\d*)`)
      const formula = lastMatch(text, new RegExp(`(?<![A-Za-z(])${part(cation)}${part(anion)}(?![A-Za-z\\d+(]|-(?!>))`, 'g'))
      if (!both && !named && !(free && !twoKinds && formula)) continue
      // "1 Mg2+ and 2 Cl-" works as well as MgCl2.
      const spoken = [cation, anion].map((i) => lastMatch(text, new RegExp(`(\\d+)\\s*[x×*·]?\\s*(?<![A-Za-z])${ionPattern(i)}`, 'g'))?.[1])
      const counts = formula ? [number(formula[1]), number(formula[2])] : spoken.some(Boolean) ? spoken.map(number) : null
      if (!best || (counts && !best.counts)) best = { cation, anion, counts }
    }
  return best && { task: saltTask(best.cation, best.anion), counts: best.counts }
}

/** Finds atoms, metals and salts in notes. Plain code, no AI. */
export function readCharges(text: string): CountNotes | null {
  const clean = plain(text)
  return readBond(clean) ?? readAtom(clean) ?? readMetal(clean) ?? readSalt(clean)
}
