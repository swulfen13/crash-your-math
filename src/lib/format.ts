export function formatNumber(n: number): string {
  const size = Math.abs(n)
  if (size !== 0 && (size >= 1e6 || size < 0.001)) return n.toExponential(1).replace(/-/g, '−').replace('e+', 'e')
  return n.toLocaleString('en-US', { maximumFractionDigits: size < 1 ? 3 : 1 }).replace(/^-0$/, '0').replace('-', '−')
}

export const withSubscripts = (formula: string) => formula.replace(/\d/g, (d) => '₀₁₂₃₄₅₆₇₈₉'[Number(d)])
