import { formatNumber } from '../../lib/format'
import type { VolumeRun } from '../../lib/simulate'
import { glassPath, liquidPath } from '../../library/parts'
import { halfWidth, levelAt, vessels } from '../../library/vessels'
import { INK, Note, RED, type SceneProps } from './shared'

const TABLE = 222
const TALL = 150
const WATER = '#8fc6e8'

export function VolumeScene({ run, progress, width, started, part }: SceneProps<VolumeRun>) {
  const vessel = vessels[part]
  const poured = Math.max(run.volume, 0) * progress
  const level = levelAt(vessel, poured / run.capacity)
  const spilled = Math.max(poured - run.capacity, 0) / run.capacity
  const cx = width / 2
  const puddle = Math.min(vessel.bottom + Math.sqrt(spilled) * 130, width / 2)
  const needed = levelAt(vessel, run.needed / run.capacity)
  const markY = TABLE - TALL * needed
  const markHalf = halfWidth(vessel, needed) + 14
  const mark = `M${cx - markHalf} ${markY}h${markHalf * 2}`
  const pouring = started && run.volume > 0 && progress < 1

  return (
    <>
      <path d={`M0 ${TABLE}H${width}`} stroke={INK} strokeWidth="2.5" />
      {spilled > 0 && (
        <>
          <path d={`M${cx - puddle} ${TABLE + 9}q${puddle} -20 ${2 * puddle} 0q-${puddle} 20 -${2 * puddle} 0z`} fill={WATER} stroke={INK} strokeWidth="1.5" />
          {/* Water running down the outside of the glass. */}
          <path d={`M${cx - vessel.rim - 3} ${TABLE - TALL}L${cx - vessel.bottom - 4} ${TABLE}M${cx + vessel.rim + 3} ${TABLE - TALL}L${cx + vessel.bottom + 4} ${TABLE}`} stroke={WATER} strokeWidth="9" />
        </>
      )}
      {level > 0 && <path d={liquidPath(vessel, cx, TABLE, TALL, level)} fill={WATER} />}
      {pouring && <rect x={cx - 4} y="0" width="8" height={TABLE - TALL * level} fill={WATER} />}
      <path d={glassPath(vessel, cx, TABLE, TALL)} fill="none" stroke={INK} strokeWidth="3" strokeLinejoin="round" />
      <path d={mark} stroke="var(--color-paper)" strokeWidth="7" />
      <path d={mark} stroke={RED} strokeWidth="3" strokeDasharray="8 5" />
      <text x={cx + markHalf + 6} y={markY + 5} fontSize="14" fontWeight="700" fill={RED}>needed</text>
      {started && progress === 1 && <Note x={cx} y={34} width={width}>{`${formatNumber(run.volume)} L`}</Note>}
    </>
  )
}
