// No imports here: the server function reads this file too.
type Atoms = Record<string, number>

const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : Math.abs(a))

/**
 * Smallest whole numbers that balance an equation, in order of the molecules.
 * Null when no such numbers exist, or when several different answers would work.
 */
export function balance(reactants: Atoms[], products: Atoms[]): number[] | null {
  const all = [...reactants, ...products]
  const elements = [...new Set(all.flatMap((m) => Object.keys(m)))]
  let rows = elements.map((e) => all.map((m, i) => (m[e] ?? 0) * (i < reactants.length ? 1 : -1)))
  // Elimination with whole numbers only, so nothing gets rounded.
  const pivots: number[] = []
  for (let col = 0, row = 0; col < all.length && row < rows.length; col++) {
    const found = rows.findIndex((r, i) => i >= row && r[col] !== 0)
    if (found < 0) continue
    ;[rows[row], rows[found]] = [rows[found], rows[row]]
    const pivot = rows[row]
    rows = rows.map((r, i) => {
      if (i === row || r[col] === 0) return r
      const next = r.map((v, c) => v * pivot[col] - pivot[c] * r[col])
      const shared = next.reduce(gcd, 0) || 1
      return next.map((v) => v / shared)
    })
    pivots.push(col)
    row++
  }
  const free = all.map((_, i) => i).filter((i) => !pivots.includes(i))
  if (free.length !== 1) return null
  const scale = pivots.reduce((n, col, row) => (n * Math.abs(rows[row][col])) / gcd(n, rows[row][col]), 1)
  const result = all.map((_, i) => {
    if (i === free[0]) return scale
    const row = pivots.indexOf(i)
    return (-rows[row][free[0]] * scale) / rows[row][i]
  })
  const shared = result.reduce(gcd, 0)
  const small = result.map((v) => v / shared)
  return small.every((v) => v > 0) ? small : null
}
