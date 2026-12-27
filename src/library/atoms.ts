// No imports here: the server function reads this file too.
export interface AtomKind {
  symbol: string
  name: string
  de: string
  /** Mass number of the most common isotope. */
  mass: number
}

const list = `H hydrogen Wasserstoff 1|He helium Helium 4|Li lithium Lithium 7|Be beryllium Beryllium 9|B boron Bor 11|C carbon Kohlenstoff 12|N nitrogen Stickstoff 14|O oxygen Sauerstoff 16|F fluorine Fluor 19|Ne neon Neon 20|Na sodium Natrium 23|Mg magnesium Magnesium 24|Al aluminium Aluminium 27|Si silicon Silicium 28|P phosphorus Phosphor 31|S sulfur Schwefel 32|Cl chlorine Chlor 35|Ar argon Argon 40|K potassium Kalium 39|Ca calcium Calcium 40`

/** Elements 1 to 20. The place in the list is the number of protons minus one. */
export const atomKinds: AtomKind[] = list.split('|').map((line) => {
  const [symbol, name, de, mass] = line.split(' ')
  return { symbol, name, de, mass: Number(mass) }
})
export const MAX_PROTONS = atomKinds.length
export const atomKind = (protons: number) => atomKinds[protons - 1]

/** Electrons per shell, from the inside out. Holds for the first 20 elements. */
export function shells(electrons: number): number[] {
  const out: number[] = []
  let left = electrons
  for (const room of [2, 8, 8, 8]) {
    if (left <= 0) break
    out.push(Math.min(left, room))
    left -= room
  }
  return out
}
