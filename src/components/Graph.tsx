import { rangeOf, vary, type Setup } from '../lib/problems'

const [W, H, LEFT, BOTTOM, TOP, RIGHT] = [340, 190, 34, 34, 14, 12]

/** How the wanted quantity follows one value. Shows only proportions, never the answer. */
export function Graph({ setup, symbol, factor }: { setup: Setup; symbol: string; factor: number }) {
  const { min, max } = rangeOf(setup, symbol)
  const input = setup.inputs.find((i) => i.quantity.symbol === symbol)!
  const ratio = (f: number) => (vary(setup, { [symbol]: f })?.[setup.asked.symbol] ?? NaN) / setup.all[setup.asked.symbol]
  const points = Array.from({ length: 61 }, (_, i) => min + ((max - min) * i) / 60).map((f) => [f, ratio(f)])
  const top = Math.max(...points.map(([, r]) => r)) * 1.08
  const x = (f: number) => LEFT + ((f - min) / (max - min)) * (W - LEFT - RIGHT)
  const y = (r: number) => H - BOTTOM - (r / top) * (H - BOTTOM - TOP)
  const now = ratio(factor)
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="mt-3 block w-full max-w-md" role="img" aria-label={`Graph: ${setup.asked.name} for different values of ${input.quantity.name}`}>
      <path d={`M${x(1)} ${y(0)}V${y(1)}H${LEFT}`} fill="none" stroke="var(--color-soft)" strokeWidth="1.2" strokeDasharray="4 4" />
      <path d={`M${LEFT} ${TOP - 6}V${H - BOTTOM}H${W - 4}`} fill="none" stroke="var(--color-ink)" strokeWidth="2" />
      <path d={points.map(([f, r], i) => `${i ? 'L' : 'M'}${x(f).toFixed(1)} ${y(r).toFixed(1)}`).join('')} fill="none" stroke="var(--color-ink)" strokeWidth="2.5" strokeLinejoin="round" />
      <circle cx={x(1)} cy={y(1)} r="4" fill="var(--color-paper)" stroke="var(--color-ink)" strokeWidth="2" />
      <circle cx={x(factor)} cy={y(now)} r="7.5" fill="var(--color-ink)" stroke="var(--color-paper)" strokeWidth="2" />
      <text x={(LEFT + W) / 2} y={H - 4} fontSize="13" textAnchor="middle" fill="var(--color-ink)">{input.quantity.name} →</text>
      <text x={x(1)} y={H - BOTTOM + 14} fontSize="11.5" textAnchor="middle" fill="var(--color-soft)">as given</text>
      <text transform={`translate(${LEFT - 12} ${(H - BOTTOM + TOP) / 2}) rotate(-90)`} fontSize="13" textAnchor="middle" fill="var(--color-ink)">{setup.asked.name} →</text>
    </svg>
  )
}
