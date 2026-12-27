import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { formatNumber } from '../lib/format'
import { playbackSeconds, type Run } from '../lib/simulate'
import type { Task } from '../lib/tasks'
import { AtomScene } from './scenes/AtomScene'
import { BondScene } from './scenes/BondScene'
import { FallScene } from './scenes/FallScene'
import { HeightScene } from './scenes/HeightScene'
import { KickScene } from './scenes/KickScene'
import { LampScene } from './scenes/LampScene'
import { LawScene } from './scenes/LawScene'
import { LoadScene } from './scenes/LoadScene'
import { MetalScene } from './scenes/MetalScene'
import { ReactionScene } from './scenes/ReactionScene'
import { RoadScene } from './scenes/RoadScene'
import { SaltScene } from './scenes/SaltScene'
import { HEIGHT } from './scenes/shared'
import { VolumeScene } from './scenes/VolumeScene'

interface Props {
  /** Only needed for reactions. */
  task?: Task
  run: Run
  /** Library part for physics scenes and glassware. */
  part: string
  /** Changes for every play; null shows the start only. */
  play: number | null
  onEnd?: () => void
  /** Shows the end at once, for following a slider. */
  still?: boolean
  /** The student's sheet, faded into the scene. */
  cover?: ReactNode
}

const COVER_MS = 1100

const LABELS: Record<Run['kind'], string> = {
  road: 'Road with a vehicle and a stop line',
  kick: 'Field with a ball and a goal',
  height: 'House with a balcony and a ball in the air',
  fall: 'Tower with something falling to the ground',
  gauge: 'Your amount next to the right amount',
  volume: 'Glass with a mark for the needed amount',
  reaction: 'Molecules before and after the reaction',
  atom: 'Atom with a nucleus and electron shells',
  salt: 'Ions and their charges',
  metal: 'Metal atoms next to a solution with ions',
  bond: 'Atoms that share electron pairs',
}

function readout(run: Run, t: number): string {
  if ('quiet' in run && run.quiet) return ''
  switch (run.kind) {
    case 'road':
      return `Speed: ${formatNumber(run.speed(t))} m/s · Time: ${formatNumber(t)} s`
    case 'kick':
      return `Height: ${formatNumber(run.at(t).y)} m · Time: ${formatNumber(t)} s`
    case 'height':
    case 'fall':
      return `Time: ${formatNumber(t)} s`
    case 'volume':
      return `Poured: ${formatNumber((Math.max(run.volume, 0) * t) / run.duration)} L`
    case 'reaction':
    case 'gauge':
      return ''
    // Only once everything has arrived.
    case 'atom':
      return t < run.duration ? '' : `Protons: ${run.protons} · Neutrons: ${run.neutrons} · Electrons: ${run.electrons}`
    case 'salt':
      return t < run.duration ? '' : `Plus charges: ${run.counts[0] * run.cation.charge} · Minus charges: ${-run.counts[1] * run.anion.charge}`
    case 'bond':
      return t < run.duration ? '' : `Electrons used: ${run.used} · Brought by the atoms: ${run.available}`
    case 'metal':
      return t < run.duration || run.outcome === 'no_reaction' ? '' : `Electrons given: ${run.given} · Needed: ${run.needed}`
  }
}

/** Plays a run. All positions come from `run`; the scenes only turn them into pixels. */
export function Stage({ task, run, part, play, onEnd, cover, still = false }: Props) {
  const box = useRef<HTMLDivElement>(null)
  const [width, setWidth] = useState(600)
  const [progress, setProgress] = useState(0)
  const [covered, setCovered] = useState(false)
  const latest = useRef({ onEnd, hasCover: Boolean(cover) })
  latest.current = { onEnd, hasCover: Boolean(cover) }

  useLayoutEffect(() => {
    const el = box.current
    if (!el || typeof ResizeObserver === 'undefined') return
    const observer = new ResizeObserver(([entry]) => setWidth(Math.max(entry.contentRect.width, 240)))
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  useLayoutEffect(() => {
    setProgress(0)
    setCovered(false)
    if (play === null) return
    if (still) return setProgress(1)
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      setProgress(1)
      latest.current.onEnd?.()
      return
    }
    const delay = latest.current.hasCover ? COVER_MS : 0
    setCovered(delay > 0)
    const length = playbackSeconds(run) * 1000
    let begin: number | null = null
    let frame = requestAnimationFrame(function tick(now) {
      begin ??= now + delay
      const p = Math.min(Math.max((now - begin) / length, 0), 1)
      setProgress(p)
      if (p < 1) frame = requestAnimationFrame(tick)
      else latest.current.onEnd?.()
    })
    return () => cancelAnimationFrame(frame)
  }, [run, play, still])

  // The picture is gone once the run moves; keep the DOM free of it.
  useEffect(() => {
    if (progress > 0) setCovered(false)
  }, [progress])

  const scene = { progress, width, started: play !== null, part }
  const text = play === null ? '' : readout(run, run.duration * progress)
  return (
    <div>
      <div ref={box} className="relative overflow-hidden border-2 border-ink bg-paper">
        <svg width="100%" height={HEIGHT} viewBox={`0 0 ${width} ${HEIGHT}`} className="block" role="img" aria-label={LABELS[run.kind]}>
          {run.kind === 'road' && <RoadScene run={run} {...scene} />}
          {run.kind === 'kick' && <KickScene run={run} {...scene} />}
          {run.kind === 'height' && <HeightScene run={run} {...scene} />}
          {run.kind === 'fall' && <FallScene run={run} {...scene} />}
          {run.kind === 'gauge' && (run.art === 'lamp' ? <LampScene run={run} {...scene} /> : ['balance', 'spring', 'lift'].includes(run.art) ? <LoadScene run={run} {...scene} /> : <LawScene run={run} {...scene} />)}
          {run.kind === 'volume' && <VolumeScene run={run} {...scene} />}
          {run.kind === 'reaction' && task?.kind === 'reaction' && <ReactionScene task={task} run={run} {...scene} />}
          {run.kind === 'atom' && <AtomScene run={run} {...scene} />}
          {run.kind === 'salt' && <SaltScene run={run} {...scene} />}
          {run.kind === 'bond' && <BondScene run={run} {...scene} />}
          {run.kind === 'metal' && <MetalScene run={run} {...scene} />}
        </svg>
        {covered && <div aria-hidden className="sheet-fade absolute inset-0 grid place-items-center overflow-hidden bg-paper">{cover}</div>}
      </div>
      <p className="mt-2 min-h-6 text-soft tabular-nums">{text}</p>
    </div>
  )
}
