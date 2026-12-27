import { describe, expect, it } from 'vitest'
import { cameraWindow, playbackSeconds, simulate } from './simulate'
import { tasks } from './tasks'

const [distance, acceleration] = tasks

describe('simulate', () => {
  it.each([[distance, 40], [acceleration, -5]] as const)('right answer stops exactly at the line', (task, value) => {
    const run = simulate(task, value)
    expect(run.outcome).toBe('stops_at_line')
    expect(run.x(0)).toBe(0)
    expect(run.speed(0)).toBe(20)
    expect(run.duration).toBeCloseTo(4)
    expect(run.x(run.duration)).toBeCloseTo(40)
    expect(run.speed(run.duration)).toBeCloseTo(0)
    expect(run.x(1)).toBeCloseTo(17.5) // 20·1 − ½·5·1²
  })

  it('negative distance drives backwards out through the start', () => {
    const run = simulate(distance, -40)
    expect(run.outcome).toBe('runs_backwards')
    expect(run.x(1)).toBeLessThan(0)
    expect(run.x(run.duration)).toBeCloseTo(-40)
  })

  it('positive acceleration speeds up and crosses the line at about 28 m/s', () => {
    const run = simulate(acceleration, 5)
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
    for (const task of tasks)
      for (const v of [1e12, -1e12, 1e-12, -1e-12, 0]) {
        const run = simulate(task, v)
        for (const f of [0, 0.3, 1, 2]) {
          expect(Number.isFinite(run.x(run.duration * f))).toBe(true)
          expect(Number.isFinite(run.speed(run.duration * f))).toBe(true)
        }
        expect(playbackSeconds(run)).toBeGreaterThanOrEqual(1)
        expect(playbackSeconds(run)).toBeLessThanOrEqual(7)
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
