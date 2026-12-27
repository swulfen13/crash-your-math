import type { NumericTask } from '../lib/tasks'
import { balls } from './balls'
import { loads } from './loads'
import { vehicles } from './vehicles'
import { halfWidth, vessels, type Vessel } from './vessels'

/** The parts a scene can swap. Everything is drawn by us; nothing is generated. */
export function partsFor(scene: NumericTask['scene']): { label: string; ids: string[]; nameOf: (id: string) => string } {
  const from = (label: string, library: Record<string, { name: string }>) => ({ label, ids: Object.keys(library), nameOf: (id: string) => library[id].name })
  switch (scene) {
    case 'road':
      return from('Vehicle', vehicles)
    case 'kick':
    case 'height':
      return from('Ball', balls)
    case 'volume':
      return from('Glass', vessels)
    case 'load':
      return from('Object', loads)
    case 'lamp':
      return { label: 'Lamp', ids: [], nameOf: (id) => id }
  }
}

const LINE = { stroke: 'var(--color-ink)', strokeWidth: 2.5, strokeLinejoin: 'round' } as const

/** `length` is the length of a normal car in pixels. */
export function VehicleArt({ id, nose, ground, length }: { id: string; nose: number; ground: number; length: number }) {
  const v = vehicles[id]
  const k = length / 90
  return <g data-part={id} transform={`translate(${nose - v.width * k} ${ground}) scale(${k})`} {...LINE}>{v.art}</g>
}

export function BallArt({ id, x, y, radius = 9 }: { id: string; x: number; y: number; radius?: number }) {
  return <g data-part={id} transform={`translate(${x} ${y}) scale(${radius / 10})`} {...LINE}>{balls[id].art}</g>
}

export function LoadArt({ id, x, y, scale }: { id: string; x: number; y: number; scale: number }) {
  return <g data-part={id} transform={`translate(${x} ${y}) scale(${scale})`} {...LINE}>{loads[id].art}</g>
}

/** Outline of the liquid up to a height between 0 and 1. */
export function liquidPath(v: Vessel, cx: number, base: number, tall: number, height: number): string {
  const top = halfWidth(v, height)
  return `M${cx - v.bottom} ${base}H${cx + v.bottom}L${cx + top} ${base - tall * height}H${cx - top}z`
}

export function glassPath(v: Vessel, cx: number, base: number, tall: number): string {
  return `M${cx - v.rim - 6} ${base - tall - 4}l6 5L${cx - v.bottom} ${base}H${cx + v.bottom}L${cx + v.rim} ${base - tall}l6-4`
}

export function PartIcon({ scene, id }: { scene: NumericTask['scene']; id: string }) {
  return (
    <svg viewBox="0 0 48 32" width="48" height="32" aria-hidden>
      {scene === 'road' && <VehicleArt id={id} nose={24 + vehicles[id].width * 0.2} ground={27} length={36} />}
      {(scene === 'kick' || scene === 'height') && <BallArt id={id} x={24} y={16} radius={11} />}
      {scene === 'load' && <LoadArt id={id} x={24} y={29} scale={0.52} />}
      {scene === 'volume' && <path d={glassPath(vessels[id], 120, 145, 125)} transform="scale(.2)" fill="none" stroke="var(--color-ink)" strokeWidth="11" />}
    </svg>
  )
}
