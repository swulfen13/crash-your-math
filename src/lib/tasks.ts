export interface Unit {
  label: string
  /** Multiply by this to get SI. */
  toSi: number
}

export interface Task {
  id: 'distance' | 'acceleration'
  title: string
  story: string
  given: string[]
  target: 's' | 'a'
  targetName: string
  units: Unit[]
  v0: number
  /** Distance to the stop line in metres. */
  line: number
  /** The student may only see the line's distance when it is given in the task. */
  showLine: boolean
  /** Correct result in SI. Never shown in the UI. */
  truth: number
}

export const tasks: Task[] = [
  {
    id: 'distance',
    title: 'How far does it roll?',
    story: 'A car brakes evenly and comes to a stop exactly at the line. How far away is the line?',
    given: ['$v_0 = 20\\ \\mathrm{m/s}$', '$a = -5\\ \\mathrm{m/s^2}$'],
    target: 's',
    targetName: 'Braking distance',
    units: [
      { label: 'm', toSi: 1 },
      { label: 'cm', toSi: 0.01 },
      { label: 'km', toSi: 1000 },
    ],
    v0: 20,
    line: 40,
    showLine: false,
    truth: 40,
  },
  {
    id: 'acceleration',
    title: 'How hard must it brake?',
    story: 'A car has to stop exactly at the line. Which acceleration does it need? Forward is positive.',
    given: ['$v_0 = 20\\ \\mathrm{m/s}$', '$s = 40\\ \\mathrm{m}$'],
    target: 'a',
    targetName: 'Acceleration',
    units: [
      { label: 'm/s²', toSi: 1 },
      { label: 'km/h²', toSi: 1000 / 3600 ** 2 },
    ],
    v0: 20,
    line: 40,
    showLine: true,
    truth: -5,
  },
]
