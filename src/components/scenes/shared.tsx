export const HEIGHT = 260
export const INK = 'var(--color-ink)'
export const RED = 'var(--color-margin)'

export interface SceneProps<R> {
  run: R
  /** 0 at the start, 1 at the end. */
  progress: number
  width: number
  /** False before the first play; then nothing about the answer may show. */
  started: boolean
  /** Library part chosen for this scene. */
  part: string
}

export const ease = (p: number) => p * p * (3 - 2 * p)
export const clamp = (n: number, lo: number, hi: number) => Math.min(Math.max(n, lo), hi)

/** Handwritten note that always stays inside the picture. */
export function Note({ x, y, width, children }: { x: number; y: number; width: number; children: string }) {
  const half = children.length * 4.5 + 6
  return (
    <text x={clamp(x, half, width - half)} y={clamp(y, 22, HEIGHT - 8)} textAnchor="middle" fontSize="20" fontFamily="var(--font-hand)" fill={INK} stroke="var(--color-paper)" strokeWidth="4" paintOrder="stroke">
      {children}
    </text>
  )
}
