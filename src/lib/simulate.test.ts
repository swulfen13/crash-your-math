import { describe, expect, it } from 'vitest'
import { cameraWindow, playbackSeconds, simulate, type RoadRun } from './simulate'
import { numericTask, tasks } from './tasks'

const distance = numericTask('distance')
const acceleration = numericTask('acceleration')
const drive = (task: typeof distance, value: number) => simulate(task, value) as RoadRun

describe('simulate', () => {
  it.each([[distance, 40], [acceleration, -5]] as const)('right answer stops exactly at the line', (task, value) => {
    const run = drive(task, value)
    expect(run.outcome).toBe('stops_at_line')
    expect(run.x(0)).toBe(0)
    expect(run.speed(0)).toBe(20)
    expect(run.duration).toBeCloseTo(4)
    expect(run.x(run.duration)).toBeCloseTo(40)
    expect(run.speed(run.duration)).toBeCloseTo(0)
    expect(run.x(1)).toBeCloseTo(17.5) // 20·1 − ½·5·1²
  })

  it('negative distance drives backwards out through the start', () => {
    const run = drive(distance, -40)
    expect(run.outcome).toBe('runs_backwards')
    expect(run.x(1)).toBeLessThan(0)
    expect(run.x(run.duration)).toBeCloseTo(-40)
  })

  it('positive acceleration speeds up and crosses the line at about 28 m/s', () => {
    const run = drive(acceleration, 5)
    expect(run.outcome).toBe('never_stops')
    const tLine = (-20 + Math.sqrt(800)) / 5
    expect(run.x(tLine)).toBeCloseTo(40)
    expect(run.speed(tLine)).toBeCloseTo(28.28, 1)
    expect(run.x(run.duration)).toBeGreaterThan(80)
  })

  it('names the other endings', () => {
    expect(simulate(distance, 80).outcome).toBe('stops_past')
    expect(simulate(distance, 10).outcome).toBe('stops_short')
    expect(simulate(distance, 0).outcome).toBe('never_moves')
    expect(simulate(acceleration, 0).outcome).toBe('never_stops')
    expect(simulate(acceleration, -2.5).outcome).toBe('stops_past')
  })

  it('stays finite for extreme values', () => {
    for (const task of tasks) {
      if (task.kind !== 'numeric') continue
      for (const v of [1e12, -1e12, 1e-12, -1e-12, 0]) {
        const run = simulate(task, v)
        expect(playbackSeconds(run)).toBeGreaterThanOrEqual(1)
        expect(playbackSeconds(run)).toBeLessThanOrEqual(7)
        for (const f of [0, 0.3, 1]) {
          const t = run.duration * f
          const numbers =
            run.kind === 'road' ? [run.x(t), run.speed(t)] : run.kind === 'kick' ? Object.values(run.at(t)) : run.kind === 'height' ? [run.y(t)] : [run.volume]
          expect(numbers.every(Number.isFinite)).toBe(true)
        }
      }
    }
  })

  it('rejects numbers that cannot be drawn', () => {
    expect(() => simulate(distance, NaN)).toThrow()
    expect(() => simulate(distance, Infinity)).toThrow()
  })
})

describe('cameraWindow', () => {
  it('stays still while the car is between start and line', () => {
    expect(cameraWindow(0, 40)).toEqual(cameraWindow(40, 40))
  })
  it.each([-40, 80, 2e5, -1e12])('keeps car, start and line in view at %d', (x) => {
    const [lo, hi] = cameraWindow(x, 40)
    expect(lo).toBeLessThan(Math.min(0, x))
    expect(hi).toBeGreaterThan(Math.max(40, x))
  })
})

describe('throwing and pouring', () => {
  it.each([[20, 'lands_at_goal'], [72, 'lands_far'], [10, 'lands_short'], [-20, 'wrong_way'], [0, 'never_flies']])('kick with %d m/s: %s', (v, outcome) => {
    const run = simulate(numericTask('kick'), v)
    if (run.kind !== 'kick') throw new Error()
    expect(run.outcome).toBe(outcome)
    expect(run.at(run.duration).x).toBeCloseTo((v * Math.abs(v)) / 10)
    expect(run.at(run.duration).y).toBeCloseTo(0)
  })
  it('kick follows the real path', () => {
    const run = simulate(numericTask('kick'), 20)
    if (run.kind !== 'kick') throw new Error()
    expect(run.at(1).x).toBeCloseTo(14.142, 2)
    expect(run.at(1).y).toBeCloseTo(14.142 - 5, 2)
  })
  it.each([[10, 'caught'], [50, 'flies_to_space'], [20, 'too_high'], [5, 'too_low'], [-10, 'underground']])('height %d m: %s', (h, outcome) => {
    const run = simulate(numericTask('height'), h)
    if (run.kind !== 'height') throw new Error()
    expect(run.outcome).toBe(outcome)
    expect(run.y(2)).toBeCloseTo(h)
    if (outcome === 'flies_to_space') expect(run.y(run.duration)).toBeGreaterThan(h)
  })
  it.each([[0.25, 'fits'], [2.5, 'overflows'], [0.3, 'too_much'], [0.025, 'too_little'], [-1, 'less_than_nothing']])('volume %d L: %s', (v, outcome) => {
    expect(simulate(numericTask('volume'), v).outcome).toBe(outcome)
  })
})
