import type { GaugeRun } from '../../lib/problemRun'
import { BallArt, glassPath, liquidPath, LoadArt, VehicleArt } from '../../library/parts'
import { vehicles } from '../../library/vehicles'
import { vessels } from '../../library/vessels'
import { clamp, ease, HEIGHT, INK, RED, type SceneProps } from './shared'

type View = SceneProps<GaugeRun>
const FLOOR = 212

/** One picture per law. Each compares what the numbers do with where it should end. */
export function LawScene(view: View) {
  switch (view.run.art) {
    case 'crash':
      return <Crash {...view} />
    case 'slope':
      return <Slope {...view} />
    case 'pendulum':
      return <Pendulum {...view} />
    case 'seesaw':
      return <Seesaw {...view} />
    case 'mix':
      return <Mix {...view} />
    case 'ph':
      return <PhScale {...view} />
    default:
      return <Piston {...view} />
  }
}

const Label = ({ x, y, children, fill = RED, anchor = 'middle' }: { x: number; y: number; children: string; fill?: string; anchor?: 'start' | 'middle' | 'end' }) => (
  <text x={x} y={y} fontSize="14" fontWeight="700" textAnchor={anchor} fill={fill} stroke="var(--color-paper)" strokeWidth="4" paintOrder="stroke">{children}</text>
)
const Ground = ({ width, y = FLOOR }: { width: number; y?: number }) => <path d={`M0 ${y}H${width}`} stroke={INK} strokeWidth="2.5" />
/** Heavier things look bigger, but stay in the picture. */
const sizeFor = (value: number, reference: number) => clamp(Math.cbrt(Math.abs(value) / reference), 0.45, 1.6)

function Crash({ run, progress, width, started, part }: View) {
  const hit = width * 0.36
  const goal = width * 0.44
  const scale = Math.min(1, (width * 0.42) / (goal * Math.max(run.ratio, 0.01)))
  const [before, after] = [clamp(progress / 0.35, 0, 1), clamp((progress - 0.35) / 0.65, 0, 1)]
  const moved = started ? clamp(run.ratio, -0.8, 1e6) * goal * scale * after : 0
  const heavy = Math.max(run.now.m1, run.now.m2, 1e-9)
  const [one, two] = [run.now.m1, run.now.m2].map((m) => clamp(width * 0.13, 48, 76) * sizeFor(m, heavy))
  const other = part === 'truck' ? 'car' : 'truck'
  const start = (vehicles[part].width * one) / 90 + 6
  const nose = start + (hit - start) * before + moved
  const mark = hit + goal * scale
  return (
    <>
      <Ground width={width} />
      <path d={`M${mark} ${FLOOR}V${FLOOR - 104}`} stroke={RED} strokeWidth="4" />
      <Label x={clamp(mark, 40, width - 40)} y={FLOOR + 20}>{run.markLabel ?? 'line'}</Label>
      <VehicleArt id={other} nose={hit + moved + (vehicles[other].width * two) / 90 + 2} ground={FLOOR} length={two} />
      <VehicleArt id={part} nose={nose} ground={FLOOR} length={one} />
      {after > 0 && after < 0.25 && <path d={`M${hit + moved} ${FLOOR - 66}v-18M${hit + moved - 16} ${FLOOR - 60}l-10-13M${hit + moved + 16} ${FLOOR - 60}l10-13`} stroke={RED} strokeWidth="3" />}
    </>
  )
}

function Slope({ run, progress, width, started, part }: View) {
  const angle = (clamp(run.now.w, 3, 88) * Math.PI) / 180
  const foot = width * 0.56
  // The longer of both slopes fills the picture, so a changed length shows.
  const longest = Math.max(run.now.s, run.was.s)
  const room = Math.min((foot - 30) / Math.cos(angle), 168 / Math.sin(angle))
  const long = run.quiet ? (room * run.now.s) / longest : room
  const top = { x: foot - long * Math.cos(angle), y: FLOOR - long * Math.sin(angle) }
  const done = !started ? 0 : run.quiet ? Math.min((progress * Math.max(run.now.t, run.was.t)) / run.now.t, 1) ** 2 : run.ratio * progress ** 2
  const beyond = Math.max(done - 1, 0) * long
  const along = Math.min(done, 1) * long
  const x = clamp(top.x + along * Math.cos(angle) + beyond, 10, width - 28)
  const y = top.y + along * Math.sin(angle)
  const tilt = beyond > 0 ? 0 : (angle * 180) / Math.PI
  return (
    <>
      <Ground width={width} />
      <path d={`M${top.x} ${top.y}L${foot} ${FLOOR}H${top.x}z`} fill="var(--color-grid)" stroke={INK} strokeWidth="2.5" strokeLinejoin="round" />
      <path d={`M${foot} ${FLOOR + 14}V${FLOOR - 46}`} stroke={RED} strokeWidth="4" />
      <Label x={foot} y={FLOOR + 32}>bottom</Label>
      <g transform={`translate(${x} ${y}) rotate(${tilt})`}><LoadArt id={part} x={0} y={-1} scale={0.6} /></g>
      {run.quiet && run.markLabel?.trim() && <Label x={width - 8} y={24} fill={INK} anchor="end">{run.now.t < run.was.t * 0.99 ? 'faster than as given' : run.now.t > run.was.t * 1.01 ? 'slower than as given' : 'as fast as given'}</Label>}
    </>
  )
}

function Pendulum({ run, progress, width, started, part }: View) {
  const PERIODS = 2.5
  const lengths = [run.now.l / run.was.l, 1].map((l) => clamp(l, 0.03, 40))
  const px = 168 / Math.max(...lengths)
  const ratio = Math.abs(run.ratio) < 0.05 ? 0.05 : run.ratio
  const swings = (own: number) => (started ? (PERIODS * progress) / own : 0)
  const hang = (cx: number, length: number, own: number, name: string, faint: boolean) => {
    const turn = 0.42 * Math.cos(2 * Math.PI * swings(own))
    const [x, y] = [cx + length * Math.sin(turn), 16 + length * Math.cos(turn)]
    return (
      <>
        <g opacity={faint ? 0.45 : 1}>
          <path d={`M${cx - 34} 14H${cx + 34}`} stroke={INK} strokeWidth="5" />
          <path d={`M${cx} 16L${x} ${y}`} stroke={INK} strokeWidth="2" />
          <BallArt id={part} x={x} y={y} radius={13} />
        </g>
        <Label x={cx} y={HEIGHT - 32} fill={faint ? RED : INK}>{name}</Label>
        <text x={cx} y={HEIGHT - 13} fontSize="14" textAnchor="middle" fill={INK}>{`${Math.abs(swings(own)).toFixed(1)} swings`}</text>
      </>
    )
  }
  return (
    <>
      {hang(width * 0.29, lengths[0] * px, ratio, run.quiet ? 'now' : (run.who ?? 'yours'), false)}
      {hang(width * 0.71, lengths[1] * px, 1, run.quiet ? 'as given' : 'right rhythm', true)}
    </>
  )
}

function Seesaw({ run, progress, width, started, part }: View) {
  const weight = 'F1' in run.now ? ['F1', 'F2'] : ['m1', 'm2']
  const { now, was } = run
  const cx = width / 2
  const pivot = 178
  const half = Math.min(width * 0.44, 260)
  const scale = (half - 22) / Math.max(Math.abs(now.r1), Math.abs(now.r2), was.r1, was.r2)
  const heavy = Math.max(now[weight[0]], now[weight[1]], 1e-9)
  // Positive means the right side goes down.
  const force = clamp((run.ratio - 1) / (Math.abs(run.ratio) + 1), -1, 1)
  const tilt = started ? Math.sign(force) * Math.min(Math.abs(force) * 26 + (Math.abs(force) > 0.022 ? 5 : 0), (Math.asin(clamp(38 / half, 0, 1)) * 180) / Math.PI) * ease(progress) : 0
  const place = (side: -1 | 1, values: typeof now) => cx + side * values[side < 0 ? 'r1' : 'r2'] * scale
  const changed = run.quiet && run.markLabel?.trim()
  return (
    <>
      <Ground width={width} y={FLOOR + 6} />
      <path d={`M${cx} ${pivot + 3}l22 ${FLOOR - pivot + 3}h-44z`} fill="var(--color-grid)" stroke={INK} strokeWidth="2.5" strokeLinejoin="round" />
      {!run.quiet && <path d={`M${cx - half} ${pivot}H${cx + half}`} stroke={RED} strokeWidth="2" strokeDasharray="6 6" />}
      <g transform={`rotate(${tilt} ${cx} ${pivot})`}>
        <path d={`M${cx - half} ${pivot}H${cx + half}`} stroke={INK} strokeWidth="7" strokeLinecap="round" />
        <LoadArt id={part} x={place(-1, now)} y={pivot - 4} scale={0.85 * sizeFor(now[weight[0]], heavy)} />
        <LoadArt id={part} x={place(1, now)} y={pivot - 4} scale={0.85 * sizeFor(now[weight[1]], heavy)} />
      </g>
      {changed && ([-1, 1] as const).map((side) => <path key={side} d={`M${place(side, was)} ${pivot + 8}v14`} stroke={RED} strokeWidth="4" />)}
      {changed && <Label x={cx} y={HEIGHT - 14}>red marks: as given</Label>}
    </>
  )
}

function Piston({ run, progress, width, started }: View) {
  const hot = run.art === 'flame'
  const cx = width / 2
  const [base, inner] = [hot ? 206 : 226, 78]
  const from = run.now.V1 / run.was.V2
  const end = clamp(run.ratio, 0, 1e6)
  const px = (hot ? 150 : 168) / Math.max(from, end, 1)
  const height = Math.max((from + ((started ? end : from) - from) * ease(progress)) * px, 3)
  const mark = base - px
  const dots = Array.from({ length: 26 }, (_, i) => {
    const speed = hot ? 1 + progress * 1.6 : 1
    const wobble = (n: number) => Math.sin(progress * 24 * speed + i * n) * 4
    return [cx - inner + 12 + ((i * 0.754878) % 1) * (inner * 2 - 24) + wobble(2.1), base - 5 - ((i * 0.56984) % 1) * Math.max(height - 12, 0) - Math.min(Math.abs(wobble(3.7)), height * 0.1)]
  })
  return (
    <>
      {hot && [-34, 0, 34].map((dx) => <path key={dx} d={`M${cx + dx} ${base + 36}q-13-13 0-${22 + progress * 8}q13 ${9 + progress * 8} 0 ${22 + progress * 8}z`} fill="#f0a04b" stroke={INK} strokeWidth="1.5" />)}
      <rect x={cx - inner} y={base - height} width={inner * 2} height={height} fill="#dcecf6" />
      {dots.map(([x, y], i) => <circle key={i} cx={x} cy={y} r="3.6" fill={INK} />)}
      <path d={`M${cx - inner} 24V${base}H${cx + inner}V24`} fill="none" stroke={INK} strokeWidth="4" />
      <rect x={cx - inner + 2} y={base - height - 12} width={inner * 2 - 4} height="12" fill="#9aa6bd" stroke={INK} strokeWidth="2" />
      <path d={`M${cx} ${base - height - 12}V6`} stroke={INK} strokeWidth="7" />
      <path d={`M${cx - inner - 22} ${mark}h20M${cx + inner + 2} ${mark}h20`} stroke={RED} strokeWidth="4" />
      <Label x={cx + inner + 28} y={mark + 5} anchor="start">{run.markLabel ?? 'here'}</Label>
    </>
  )
}

/** Colours of a universal indicator, from very sour to very basic. */
const INDICATOR: [number, [number, number, number]][] = [[0, [217, 72, 72]], [3, [238, 140, 82]], [5, [243, 205, 98]], [7, [146, 199, 118]], [9, [92, 163, 178]], [11, [92, 123, 198]], [14, [118, 84, 168]]]
export function indicator(ph: number): string {
  const p = clamp(ph, 0, 14)
  const i = Math.max(INDICATOR.findIndex(([at]) => at >= p), 1)
  const [[a, from], [b, to]] = [INDICATOR[i - 1], INDICATOR[i]]
  return `rgb(${from.map((c, n) => Math.round(c + ((to[n] - c) * (p - a)) / (b - a))).join(' ')})`
}

function Mix({ run, progress, width, started }: View) {
  const vessel = vessels.beaker
  const cx = width * 0.42
  const [table, tall] = [230, 140]
  const { now, was } = run
  const p = started ? progress : 0
  const wanted = Math.abs(now.V1) + Math.abs(now.V2)
  const full = Math.max(run.quiet ? wanted : 0, was.V1 + was.V2) * 1.5
  const level = clamp((Math.abs(now.V1) + Math.max(now.V2, 0) * p) / full, 0, 1)
  const share = clamp(run.ratio, 0, 1e6) * p
  // Near neutral a real pH jumps. This keeps that jump, only softer.
  const ph = 7 + 6 * clamp(Math.sign(share - 1) * Math.abs((share - 1) / Math.max(share, 1)) ** 0.4, -1, 1)
  const seen = Math.abs(share - 1) < 0.045 ? 7 : ph
  const pouring = started && progress < 1 && run.ratio > 0
  return (
    <>
      <Ground width={width} y={table} />
      <path d={liquidPath(vessel, cx, table, tall, level)} fill={indicator(seen)} />
      {pouring && <path d={`M${cx} 70v14M${cx} 94v10`} stroke={INK} strokeWidth="3" strokeDasharray="5 9" strokeDashoffset={-progress * 160} />}
      <path d={glassPath(vessel, cx, table, tall)} fill="none" stroke={INK} strokeWidth="3" strokeLinejoin="round" />
      <path d={`M${cx - 8} 0V54L${cx - 2} 64H${cx + 2}L${cx + 8} 54V0`} fill="#e7edf5" stroke={INK} strokeWidth="2" />
      <Label x={cx + 16} y={22} fill={INK} anchor="start">base</Label>
      <Strip x={width - 64} value={seen} mark={7} label="neutral" />
    </>
  )
}

/** Upright colour scale with a pointer. No numbers, because the mark would give the answer away. */
function Strip({ x, value, mark, label }: { x: number; value: number; mark: number; label: string }) {
  const y = (ph: number) => 36 + (clamp(ph, -0.6, 14.6) / 14) * 184
  return (
    <>
      {Array.from({ length: 28 }, (_, i) => <rect key={i} x={x} y={36 + i * (184 / 28)} width="22" height={184 / 28 + 0.6} fill={indicator(i / 2)} />)}
      <rect x={x} y="36" width="22" height="184" fill="none" stroke={INK} strokeWidth="2" />
      <Label x={x + 11} y={24} fill={INK}>acid</Label>
      <Label x={x + 11} y={242} fill={INK}>base</Label>
      <path d={`M${x - 4} ${y(mark)}h30`} stroke={RED} strokeWidth="4" />
      <Label x={x - 20} y={y(mark) + 5 + (Math.abs(value - mark) < 1.2 ? 20 : 0)} anchor="end">{label}</Label>
      <path d={`M${x - 3} ${y(value)}l-14-8v16z`} fill={INK} />
    </>
  )
}

function PhScale({ run, progress, width, started }: View) {
  const vessel = vessels.beaker
  const cx = width * 0.36
  const right = run.was.p
  const p = 7 + (run.ratio * right - 7) * (started ? ease(progress) : 0)
  // More dots for more H⁺. True numbers would need ten times as many per step.
  const dots = started ? Math.round(clamp(34 - p * 4.4, 0, 40) * progress) : 0
  return (
    <>
      <Ground width={width} y={230} />
      <path d={liquidPath(vessel, cx, 230, 150, 0.72)} fill={indicator(p)} />
      {Array.from({ length: dots }, (_, i) => {
        const [x, y] = [cx + (((i * 0.754878 + 0.5) % 1) * 2 - 1) * (vessel.bottom - 8), 222 - ((i * 0.56984) % 1) * 84]
        return <g key={i}><circle cx={x} cy={y} r="5" fill="#fdfefe" stroke={INK} strokeWidth="1.3" /><path d={`M${x - 2.5} ${y}h5M${x} ${y - 2.5}v5`} stroke={INK} strokeWidth="1.3" /></g>
      })}
      <path d={glassPath(vessel, cx, 230, 150)} fill="none" stroke={INK} strokeWidth="3" strokeLinejoin="round" />
      <Strip x={width - 64} value={p} mark={right} label={run.markLabel ?? 'right'} />
    </>
  )
}
