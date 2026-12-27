import type { ReactNode } from 'react'

/** Things to weigh, lift and hang on a spring. Drawn 60 wide, standing on y = 0, centred on x = 0. */
export const loads: Record<string, { name: string; art: ReactNode }> = {
  crate: { name: 'Crate', art: <path d="M-26-44H26V0H-26zM-26-44L26 0M26-44L-26 0" fill="#e8c48f" /> },
  weight: { name: 'Weight', art: <><circle cy="-43" r="7" fill="none" /><path d="M-13-37H13L24 0H-24z" fill="#9aa6bd" /></> },
  brick: { name: 'Brick', art: <path d="M-30-30H30V0H-30zM-30-15H30M-8-30v15M12-15V0" fill="#e0917f" /> },
  sack: { name: 'Sack', art: <path d="M-10-46Q0-38 10-46L7-36Q30-20 24 0H-24Q-30-20-7-36z" fill="#efe3c4" /> },
}
