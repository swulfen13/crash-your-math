import type { ReactNode } from 'react'

/** Drawn around 0, 0 with radius 10. */
export interface Ball {
  name: string
  art: ReactNode
}

const PAPER = 'var(--color-paper)'
const INK = 'var(--color-ink)'

export const balls: Record<string, Ball> = {
  football: {
    name: 'Football',
    art: (
      <>
        <circle r="10" fill={PAPER} />
        <path d="M0-4.5l4.3 3.1-1.6 5h-5.4l-1.6-5z" fill={INK} />
        <path d="M0-4.5V-10M4.3-1.4l5-2M2.7 3.6l3.2 4.4M-2.7 3.6l-3.2 4.4M-4.3-1.4l-5-2" fill="none" strokeWidth="1.5" />
      </>
    ),
  },
  basketball: {
    name: 'Basketball',
    art: (
      <>
        <circle r="10" fill="#f0a050" />
        <path d="M0-10V10M-10 0H10M-7-7q6 7 0 14M7-7q-6 7 0 14" fill="none" strokeWidth="1.5" />
      </>
    ),
  },
  tennis: {
    name: 'Tennis ball',
    art: (
      <>
        <circle r="10" fill="#d8e65c" />
        <path d="M-6-8q6 8 0 16M6-8q-6 8 0 16" fill="none" strokeWidth="1.5" />
      </>
    ),
  },
  apple: {
    name: 'Apple',
    art: (
      <>
        <path d="M0-6q-4-4-8 0-4 7 2 14 3 3 6 1 3 2 6-1 6-7 2-14-4-4-8 0z" fill="#ef8f86" />
        <path d="M0-6q0-4 3-6" fill="none" />
      </>
    ),
  },
}
