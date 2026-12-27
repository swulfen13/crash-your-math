import type { PlacedAtom, ReactionRun } from '../../lib/reaction'
import type { ReactionTask } from '../../lib/tasks'
import { elements } from '../../library/elements'
import type { Molecule } from '../../library/molecules'
import { clamp, ease, HEIGHT, INK, RED, type SceneProps } from './shared'

/** Places molecules in a grid inside [from, to]. */
function grid(count: number, from: number, to: number, reach = { x: 3, y: 2.5 }) {
  const cols = clamp(Math.ceil(Math.sqrt((count * (to - from)) / (HEIGHT - 30))), 1, count)
  const rows = Math.ceil(count / cols)
  const cell = { w: (to - from) / cols, h: (HEIGHT - 30) / rows }
  return {
    unit: Math.min(cell.w / (2 * reach.x), cell.h / (2 * reach.y), 17),
    at: (i: number) => ({ x: from + cell.w * ((i % cols) + 0.5), y: 15 + cell.h * (Math.floor(i / cols) + 0.5) }),
  }
}

export function ReactionScene({ task, run, progress, width }: SceneProps<ReactionRun> & { task: ReactionTask }) {
  const middle = width / 2
  // Big molecules need more room, so everything gets smaller together.
  const atoms = [...task.reactants, ...task.products].flatMap((m) => m.atoms)
  const reach = { x: Math.max(3, ...atoms.map((a) => Math.abs(a.dx) + 1.2)), y: Math.max(2.5, ...atoms.map((a) => Math.abs(a.dy) + 1.2)) }
  const leftGrid = grid(run.left.length, 8, middle - 18, reach)
  const rightGrid = grid(run.right.length, middle + 18, width - 8, reach)
  const r = Math.min(leftGrid.unit, rightGrid.unit)
  const spot = (g: typeof leftGrid, types: number[], from: Molecule[], place: { molecule: number; slot: number }) => {
    const centre = g.at(place.molecule)
    const atom = from[types[place.molecule]].atoms[place.slot]
    return { x: centre.x + atom.dx * r, y: centre.y + atom.dy * r }
  }
  const move = ease(clamp((progress - 0.15) / 0.55, 0, 1))
  const alone = run.atoms.filter((a) => !a.to)

  const position = (a: PlacedAtom) => {
    if (!a.from) return spot(rightGrid, run.right, task.products, a.to!)
    const start = spot(leftGrid, run.left, task.reactants, a.from)
    if (a.to) {
      const end = spot(rightGrid, run.right, task.products, a.to)
      return { x: start.x + (end.x - start.x) * move, y: start.y + (end.y - start.y) * move }
    }
    // Lonely atoms spread out on the left and keep drifting.
    const i = alone.indexOf(a)
    const home = grid(alone.length, 20, middle - 40).at(i)
    const drift = move * 14
    return {
      x: start.x + (home.x - start.x) * move + Math.sin(progress * 14 + i * 2) * drift,
      y: start.y + (home.y - start.y) * move + Math.cos(progress * 11 + i * 3) * drift,
    }
  }

  return (
    <>
      <path d={`M${middle - 13} ${HEIGHT / 2}h24m-8-7l8 7-8 7`} fill="none" stroke={INK} strokeWidth="2.5" />
      {run.atoms.map((a, i) => {
        const { x, y } = position(a)
        const size = elements[a.element].size * r
        const ghost = !a.from
        return (
          <g key={i} opacity={ghost ? move : 1}>
            <circle cx={x} cy={y} r={size} fill={ghost ? 'none' : elements[a.element].fill} stroke={ghost ? RED : INK} strokeWidth="2" strokeDasharray={ghost ? '4 3' : undefined} />
            {size > 6 && <text x={x} y={y + size * 0.38} fontSize={size * (a.element.length > 1 ? 0.95 : 1.1)} textAnchor="middle" fill={ghost ? RED : INK}>{ghost ? '?' : a.element}</text>}
          </g>
        )
      })}
    </>
  )
}
