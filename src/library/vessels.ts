/** Round glassware with straight walls, described by half its width at the bottom and at the rim. */
export interface Vessel {
  name: string
  bottom: number
  rim: number
}

export const vessels: Record<string, Vessel> = {
  beaker: { name: 'Beaker', bottom: 65, rim: 65 },
  flask: { name: 'Flask', bottom: 78, rim: 24 },
  cylinder: { name: 'Cylinder', bottom: 30, rim: 30 },
}

/** Half the width at a height between 0 (bottom) and 1 (rim). */
export const halfWidth = (v: Vessel, height: number) => v.bottom + (v.rim - v.bottom) * height

/** How high the liquid stands when the vessel is filled to this share of its volume. */
export function levelAt(v: Vessel, share: number): number {
  const f = Math.min(Math.max(share, 0), 1)
  if (v.bottom === v.rim) return f
  const [b, r] = [v.bottom ** 3, v.rim ** 3]
  return (v.bottom - Math.cbrt(b - f * (b - r))) / (v.bottom - v.rim)
}
