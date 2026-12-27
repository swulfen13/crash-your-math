import type { ReactNode } from 'react'

export interface Vehicle {
  name: string
  /** Size of the drawing. The nose is at x = width, the wheels stand on y = 0. */
  width: number
  height: number
  art: ReactNode
}

const PAPER = 'var(--color-paper)'
const INK = 'var(--color-ink)'
const wheel = (x: number, r = 7.5) => (
  <>
    <circle cx={x} cy={-r} r={r} fill={INK} />
    <circle cx={x} cy={-r} r={r * 0.35} fill={PAPER} stroke="none" />
  </>
)

export const vehicles: Record<string, Vehicle> = {
  car: {
    name: 'Car',
    width: 90,
    height: 40,
    art: (
      <>
        <path d="M2-9v-13q0-4 5-5l12-2 12-10h27l13 11 14 3q4 1 4 6v10z" fill="#f6c945" />
        <path d="M25-29l8-7h9v8zM47-36h10l9 8H47z" fill={PAPER} />
        {wheel(21)}
        {wheel(70)}
      </>
    ),
  },
  truck: {
    name: 'Truck',
    width: 100,
    height: 50,
    art: (
      <>
        <path d="M2-9v-39h62v39z" fill="#8fc6e8" />
        <path d="M66-9v-30h18l13 14v16z" fill="#f6c945" />
        <path d="M72-34h10l8 10H72z" fill={PAPER} />
        {wheel(17)}
        {wheel(36)}
        {wheel(82)}
      </>
    ),
  },
  bus: {
    name: 'Bus',
    width: 100,
    height: 44,
    art: (
      <>
        <path d="M2-9v-29q0-4 4-4h84q7 0 8 8v25z" fill="#9fd8a0" />
        <path d="M9-35h15v11H9zM29-35h15v11H29zM49-35h15v11H49zM70-35h17q5 0 6 11H70z" fill={PAPER} />
        {wheel(22)}
        {wheel(78)}
      </>
    ),
  },
  motorbike: {
    name: 'Motorbike',
    width: 74,
    height: 50,
    art: (
      <>
        <path d="M13-10l14-14h20l14 14M47-24l6-9h7M27-24h-12" fill="none" strokeWidth="4" />
        <path d="M26-15h20l4-9q-6-7-14-3l-12 2z" fill="#ef8f86" />
        <path d="M27-26l5-13q8-3 11 4l12 4" fill="none" strokeWidth="4" strokeLinecap="round" />
        <circle cx="38" cy="-43" r="6.5" fill="#f6c945" />
        {wheel(13, 10)}
        {wheel(61, 10)}
      </>
    ),
  },
}
