import { activity } from '../library/ions'
import type { AtomTask, MetalTask, SaltTask } from './tasks'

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
export type ChargeRun = AtomRun | SaltRun | MetalRun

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
