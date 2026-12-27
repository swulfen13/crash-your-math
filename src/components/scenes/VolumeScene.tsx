import { formatNumber } from '../../lib/format'
import type { VolumeRun } from '../../lib/simulate'
import { INK, Note, RED, type SceneProps } from './shared'

const TABLE = 222
const TALL = 150
const WIDE = 130

export function VolumeScene({ run, progress, width, started }: SceneProps<VolumeRun>) {
  const poured = Math.max(run.volume, 0) * progress
  const level = (Math.min(poured, run.capacity) / run.capacity) * TALL
  const spilled = Math.max(poured - run.capacity, 0) / run.capacity
  const puddle = Math.min(Math.sqrt(spilled) * 130, width / 2)
  const cx = width / 2
  const left = cx - WIDE / 2
  const mark = TABLE - (run.needed / run.capacity) * TALL
  const pouring = started && run.volume > 0 && progress < 1

  return (
    <>
      <path d={`M0 ${TABLE}H${width}`} stroke={INK} strokeWidth="2.5" />
      {spilled > 0 && (
        <g fill="#8fc6e8" stroke={INK} strokeWidth="1.5">
          <path d={`M${cx - WIDE / 2 - puddle} ${TABLE + 9}q${puddle + WIDE / 2} -20 ${2 * puddle + WIDE} 0q-${puddle + WIDE / 2} 20 -${2 * puddle + WIDE} 0z`} />
          <path d={`M${left - 5} ${TABLE}V${TABLE - TALL - 3}h8v5h-3V${TABLE}zM${left + WIDE + 5} ${TABLE}V${TABLE - TALL - 3}h-8v5h3V${TABLE}z`} />
        </g>
      )}
      <rect x={left} y={TABLE - level} width={WIDE} height={level} fill="#8fc6e8" />
      {pouring && <rect x={cx - 4} y="0" width="8" height={TABLE - level} fill="#8fc6e8" />}
      <path d={`M${left - 6} ${TABLE - TALL - 4}l6 5V${TABLE}h${WIDE}V${TABLE - TALL}l6-4`} fill="none" stroke={INK} strokeWidth="3" strokeLinejoin="round" />
      <path d={`M${left - 14} ${mark}h${WIDE + 28}`} stroke="var(--color-paper)" strokeWidth="7" />
      <path d={`M${left - 14} ${mark}h${WIDE + 28}`} stroke={RED} strokeWidth="3" strokeDasharray="8 5" />
      <text x={left + WIDE + 20} y={mark + 5} fontSize="14" fontWeight="700" fill={RED}>needed</text>
      {started && progress === 1 && <Note x={cx} y={34} width={width}>{`${formatNumber(run.volume)} L`}</Note>}
    </>
  )
}
