import { activity } from '../library/ions'
import { rightPairs, wants, type BondKind } from '../library/bonds'
import type { AtomTask, BondTask, MetalTask, SaltTask } from './tasks'

export interface AtomRun {
  kind: 'atom'
  outcome: 'as_asked' | 'other_element' | 'wrong_charge' | 'other_isotope'
  duration: number
  protons: number
  neutrons: number
  electrons: number
}
export interface SaltRun {
  kind: 'salt'
  outcome: 'neutral' | 'too_positive' | 'too_negative'
  duration: number
  cation: SaltTask['cation']
  anion: SaltTask['anion']
  counts: [number, number]
  /** Total charge of what the student built. */
  charge: number
}
export interface MetalRun {
  kind: 'metal'
  outcome: 'even' | 'electrons_left' | 'electrons_missing' | 'no_reaction'
  duration: number
  metal: MetalTask['metal']
  ion: MetalTask['ion']
  counts: [number, number]
  given: number
  needed: number
}
export interface BondRun {
  kind: 'bond'
  outcome: 'full' | 'not_full' | 'electrons_unused' | 'electrons_short'
  duration: number
  bond: BondKind
  /** Centre first. `shared` counts pairs in the bond to the centre, for the centre itself all of them. */
  atoms: { element: string; shared: number; lone: number; around: number; wants: number }[]
  used: number
  available: number
}
export type ChargeRun = AtomRun | SaltRun | MetalRun | BondRun

/** Spreads the pairs over the molecule: bonds evenly, lone pairs first to the outer atoms, the rest to the centre. */
export function shareElectrons({ bond }: BondTask, [bonding, lone]: number[]): BondRun {
  const shared = Array.from({ length: bond.count }, (_, i) => Math.floor(bonding / bond.count) + (i < bonding % bond.count ? 1 : 0))
  const atoms = [
    { element: bond.center, shared: bonding, lone: 0 },
    ...shared.map((n) => ({ element: bond.outer, shared: n, lone: 0 })),
  ]
  for (let i = 0; i < lone; i++) {
    const gap = (a: (typeof atoms)[number]) => wants(a.element) / 2 - a.shared - a.lone
    const needy = atoms.slice(1).reduce((a, b) => (gap(b) > gap(a) ? b : a))
    ;(gap(needy) > 0 ? needy : atoms[0]).lone++
  }
  const available = rightPairs(bond).electrons
  const used = 2 * (bonding + lone)
  const full = atoms.map((a) => ({ ...a, around: 2 * (a.shared + a.lone), wants: wants(a.element) }))
  const outcome = used > available ? 'electrons_short' : used < available ? 'electrons_unused' : full.every((a) => a.around === a.wants) ? 'full' : 'not_full'
  return { kind: 'bond', outcome, duration: 5, bond, atoms: full, used, available }
}

export function buildAtom(task: AtomTask, [protons, neutrons, electrons]: number[]): AtomRun {
  const outcome =
    protons !== task.protons ? 'other_element' : protons - electrons !== task.charge ? 'wrong_charge' : protons + neutrons !== task.mass ? 'other_isotope' : 'as_asked'
  return { kind: 'atom', outcome, duration: 5, protons, neutrons, electrons }
}

export function buildSalt({ cation, anion }: SaltTask, [plus, minus]: number[]): SaltRun {
  const charge = plus * cation.charge + minus * anion.charge
  return { kind: 'salt', outcome: charge === 0 ? 'neutral' : charge > 0 ? 'too_positive' : 'too_negative', duration: 4, cation, anion, counts: [plus, minus], charge }
}

/** Electrons only move from a metal that lets go easily to an ion of one that holds on better. */
export const reacts = (metal: string, ion: string) => activity.indexOf(metal) < activity.indexOf(ion)

export function passElectrons({ metal, ion }: MetalTask, [atoms, ions]: number[]): MetalRun {
  const given = atoms * metal.charge
  const needed = ions * ion.charge
  const outcome = !reacts(metal.formula, ion.formula) ? 'no_reaction' : given === needed ? 'even' : given > needed ? 'electrons_left' : 'electrons_missing'
  return { kind: 'metal', outcome, duration: 5, metal, ion, counts: [atoms, ions], given, needed }
}
