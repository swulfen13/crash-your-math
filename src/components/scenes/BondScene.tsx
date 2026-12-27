import type { BondRun } from '../../lib/charges'
import { elements } from '../../library/elements'
import { clamp, ease, INK, RED, type SceneProps } from './shared'

const R = 25
/** Places around the centre: left, right, down, up. */
const SIDES = [180, 0, 90, 270]
const at = (deg: number, r: number) => [r * Math.cos((deg * Math.PI) / 180), r * Math.sin((deg * Math.PI) / 180)] as const

/** Electron dots: shared pairs between the atoms, lone pairs around them. Flat on paper, not the real shape. */
export function BondScene({ run, progress, width, started }: SceneProps<BondRun>) {
  const single = run.bond.count === 1
  const near = 92
  const cy = run.bond.count > 2 ? 124 : 116
  const cx = single ? width / 2 - near / 2 : width / 2
  const together = started ? ease(clamp(progress / 0.45, 0, 1)) : 0
  const shown = started ? clamp((progress - 0.4) / 0.45, 0, 1) : 0
  const away = Math.min(near + 70 * (1 - together), run.bond.count > 2 ? 92 : 400, width / 2 - R)
  const sides = single ? [0] : SIDES.slice(0, run.bond.count)
  const place = [[cx, cy] as const, ...sides.map((s) => {
    const [x, y] = at(s, s === 90 || s === 270 ? Math.min(away, 88) : away)
    return [cx + x, cy + y] as const
  })]
  const dot = (x: number, y: number, key: string) => <circle key={key} cx={x} cy={y} r="3.8" fill={INK} opacity={shown} />

  return (
    <>
      {run.atoms.map((a, i) => {
        const [x, y] = place[i]
        const taken = i === 0 ? sides : [sides[i - 1] + 180]
        const free = [90, 270, 0, 180, 45, 225, 135, 315, 22, 202, 112, 292, 67, 247, 157, 337].filter((s) => !taken.some((t) => (t - s) % 360 === 0))
        const wrong = progress === 1 && a.around !== a.wants
        return (
          <g key={i}>
            <circle cx={x} cy={y} r={R - 7} fill={elements[a.element].fill} stroke={INK} strokeWidth="2" />
            <text x={x} y={y + 6} fontSize="17" fontWeight="700" textAnchor="middle" fill={INK}>{a.element}</text>
            {Array.from({ length: a.lone }, (_, n) => {
              const side = free[n % free.length]
              const [dx, dy] = at(side, R + 2 + Math.floor(n / free.length) * 9)
              const [ox, oy] = at(side + 90, 5.5)
              return [dot(x + dx + ox, y + dy + oy, `${n}a`), dot(x + dx - ox, y + dy - oy, `${n}b`)]
            })}
            {wrong && <circle cx={x} cy={y} r={R + 11} fill="none" stroke={RED} strokeWidth="2.5" strokeDasharray="6 5" />}
          </g>
        )
      })}
      {run.atoms.slice(1).map((a, i) => {
        const mid = [(place[0][0] + place[i + 1][0]) / 2, (place[0][1] + place[i + 1][1]) / 2]
        const along = at(sides[i], 5.5)
        const across = at(sides[i] + 90, 12)
        return Array.from({ length: a.shared }, (_, n) => {
          const off = n - (a.shared - 1) / 2
          const [x, y] = [mid[0] + across[0] * off, mid[1] + across[1] * off]
          return [dot(x + along[0], y + along[1], `${i}${n}a`), dot(x - along[0], y - along[1], `${i}${n}b`)]
        })
      })}
      {/* Electrons that found no place, or places that found no electron. */}
      {progress === 1 && run.used !== run.available &&
        Array.from({ length: Math.min(Math.abs(run.used - run.available), 16) }, (_, i) => (
          <circle key={i} cx={18 + i * 14} cy="20" r="4.5" fill={run.used < run.available ? RED : 'none'} stroke={RED} strokeWidth="2" strokeDasharray={run.used < run.available ? undefined : '3 2'} />
        ))}
    </>
  )
}
