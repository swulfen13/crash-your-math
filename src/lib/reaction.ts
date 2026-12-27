import { MAX_COEFFICIENT, type ReactionTask, type Term } from './tasks'

/** null marks a coefficient that is missing or cannot be drawn. */
export function parseCoefficients(texts: string[], terms?: Term[]): (number | null)[] {
  return texts.map((t, i) => {
    const { min, max } = terms?.[i] ?? { min: 1, max: MAX_COEFFICIENT }
    const n = /^\d{1,3}$/.test(t.trim()) ? Number(t) : -1
    return n >= min && n <= max ? n : null
  })
}

interface Place {
  molecule: number
  slot: number
}
export interface PlacedAtom {
  element: string
  /** Null: this atom does not exist, a product is missing it. */
  from: Place | null
  /** Null: no place in any product, the atom stays alone. */
  to: Place | null
}

export interface ReactionRun {
  kind: 'reaction'
  outcome: 'balanced' | 'atoms_left' | 'atoms_missing' | 'atoms_both'
  duration: number
  /** One entry per drawn molecule: index into task.reactants or task.products. */
  left: number[]
  right: number[]
  atoms: PlacedAtom[]
  leftOver: Record<string, number>
  missing: Record<string, number>
}

/** Rebuilds the products with exactly the atoms the student put in. */
export function react(task: ReactionTask, coefficients: number[]): ReactionRun {
  const repeat = (from: number, count: number) =>
    Array.from({ length: count }, (_, i) => Array<number>(coefficients[from + i]).fill(i)).flat()
  const left = repeat(0, task.reactants.length)
  const right = repeat(task.reactants.length, task.products.length)

  const atoms: PlacedAtom[] = left.flatMap((type, molecule) =>
    task.reactants[type].atoms.map((a, slot): PlacedAtom => ({ element: a.element, from: { molecule, slot }, to: null })),
  )
  const missing: Record<string, number> = {}
  right.forEach((type, molecule) =>
    task.products[type].atoms.forEach(({ element }, slot) => {
      const free = atoms.find((a) => a.element === element && a.from && !a.to)
      if (free) free.to = { molecule, slot }
      else {
        missing[element] = (missing[element] ?? 0) + 1
        atoms.push({ element, from: null, to: { molecule, slot } })
      }
    }),
  )
  const leftOver: Record<string, number> = {}
  for (const a of atoms) if (!a.to) leftOver[a.element] = (leftOver[a.element] ?? 0) + 1

  const hasLeft = Object.keys(leftOver).length > 0
  const hasMissing = Object.keys(missing).length > 0
  const outcome = hasLeft && hasMissing ? 'atoms_both' : hasLeft ? 'atoms_left' : hasMissing ? 'atoms_missing' : 'balanced'
  return { kind: 'reaction', outcome, duration: 4, left, right, atoms, leftOver, missing }
}
