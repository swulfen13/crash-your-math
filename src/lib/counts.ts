import { atomKind } from '../library/atoms'
import { elements } from '../library/elements'
import { chargeMark } from '../library/ions'
import { buildAtom, buildSalt, passElectrons, shareElectrons, type ChargeRun } from './charges'
import { reactionFeedback, type Feedback } from './feedback'
import { react, type ReactionRun } from './reaction'
import type { CountTask } from './tasks'

/** Plays the numbers of any task that is answered with whole numbers. */
export function playCounts(task: CountTask, counts: number[]): ReactionRun | ChargeRun {
  switch (task.kind) {
    case 'reaction':
      return react(task, counts)
    case 'atom':
      return buildAtom(task, counts)
    case 'salt':
      return buildSalt(task, counts)
    case 'metal':
      return passElectrons(task, counts)
    case 'bond':
      return shareElectrons(task, counts)
  }
}

const some = (n: number, one: string) => `${n === 1 ? 'One' : n} ${one}${n === 1 ? '' : 's'}`
const reducible = (counts: number[]) => [2, 3, 5, 7, 11].some((d) => counts.every((c) => c % d === 0))
const SMALLER = 'Can you do it with smaller numbers?'

export function countFeedback(task: CountTask, run: ReactionRun | ChargeRun, counts: number[]): Feedback {
  if (run.kind === 'reaction') return reactionFeedback(run, counts, task.kind === 'reaction' && task.balanced !== null)
  if (run.kind === 'atom' && task.kind === 'atom') {
    const wanted = atomKind(task.protons)
    const charge = run.protons - run.electrons
    switch (run.outcome) {
      case 'as_asked':
        return { title: `That is ${wanted.name}${task.charge ? `, as ${wanted.symbol}${chargeMark(task.charge)}` : ''}.`, note: 'Your numbers work.', hints: [] }
      case 'other_element':
        return {
          title: `You built ${atomKind(run.protons).name}, not ${wanted.name}.`,
          note: null,
          hints: ['Which of the three numbers decides what element it is?', 'Atoms become ions by gaining or losing electrons. The nucleus stays the same.', 'The protons in the nucleus match the atomic number of the element.'],
        }
      case 'wrong_charge':
        return {
          title: charge === 0 ? 'It has no charge at all.' : `It ended up as ${wanted.symbol}${chargeMark(charge)}.`,
          note: null,
          hints: [
            task.charge ? `It should be ${wanted.symbol}${chargeMark(task.charge)}. Did it gain or lose electrons?` : 'The atom should be neutral. What does that say about protons and electrons?',
            'An electron is negative. What happens to the charge when one leaves?',
            'Charge is protons minus electrons. Put in your numbers.',
          ],
        }
      case 'other_isotope':
        return {
          title: `It is ${wanted.name}, but with mass number ${run.protons + run.neutrons}.`,
          note: null,
          hints: ['What does the mass number count?', 'Electrons are so light that they do not count. What is left?', 'The mass number is protons and neutrons together.'],
        }
    }
  }
  if (run.kind === 'salt') {
    if (run.charge === 0) return { title: 'All charges cancel out.', note: reducible(counts) ? `Neutral. ${SMALLER}` : 'Your salt is neutral.', hints: [] }
    const { cation, anion } = run
    return {
      title: `${some(Math.abs(run.charge), `${run.charge > 0 ? 'plus' : 'minus'} charge`)} left over.`,
      note: null,
      hints: [
        'How many plus charges do you have, and how many minus charges?',
        `Each ${cation.name} ion brings ${cation.charge} plus, each ${anion.name} ion ${-anion.charge} minus. Count both sides.`,
        'Add ions of the kind that is short, one at a time, until both sides are equal.',
      ],
    }
  }
  if (run.kind === 'bond') {
    if (run.outcome === 'full') return { title: 'Every atom has enough electrons.', note: 'Your molecule holds together.', hints: [] }
    const poor = run.atoms.find((a) => a.around !== a.wants)!
    const gap = Math.abs(run.used - run.available)
    const name = elements[(poor ?? run.atoms[0]).element].name
    return {
      title:
        run.outcome === 'electrons_short' ? `${gap} electrons are missing.`
        : run.outcome === 'electrons_unused' ? `${gap} electrons found no place.`
        : `${name[0].toUpperCase()}${name.slice(1)} has ${poor.around} electrons around it, not ${poor.wants}.`,
      note: null,
      hints:
        run.outcome === 'not_full'
          ? ['Which atom does not have enough around it?', 'A shared pair counts for both atoms. What happens if a lone pair moves into the bond?', 'Turn lone pairs into bonding pairs, one at a time, until every atom has 8. Hydrogen only wants 2.']
          : ['How many outer electrons do the atoms bring along?', 'The group in the periodic table tells you the outer electrons of each atom. Add them up.', 'Bonding pairs and lone pairs together have to use all outer electrons, no more and no fewer.'],
    }
  }
  if (run.kind === 'metal') {
    const { metal, ion } = run
    if (run.outcome === 'no_reaction')
      return { title: 'Nothing happens.', note: `${ion.name[0].toUpperCase()}${ion.name.slice(1)} gives electrons away more easily than ${metal.name}. So ${metal.name} keeps its electrons here.`, hints: [] }
    if (run.outcome === 'even') return { title: 'Every electron found an ion.', note: reducible(counts) ? `Balanced. ${SMALLER}` : 'Your numbers work.', hints: [] }
    const gap = Math.abs(run.given - run.needed)
    return {
      title: run.given > run.needed ? `${some(gap, 'electron')} found no ion.` : `${some(gap, 'electron')} ${gap === 1 ? 'is' : 'are'} missing.`,
      note: null,
      hints: [
        'How many electrons are given away, and how many are needed?',
        `Each ${metal.name} atom gives ${metal.charge}. Each ${ion.name} ion needs ${ion.charge}.`,
        'Look for the smallest number of electrons that works for both sides.',
      ],
    }
  }
  throw new Error('run does not belong to this task')
}
