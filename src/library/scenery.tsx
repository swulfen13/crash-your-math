const INK = 'var(--color-ink)'
const RED = 'var(--color-margin)'
const PAPER = 'var(--color-paper)'

export function Tree({ x, ground }: { x: number; ground: number }) {
  return <path d={`M${x} ${ground}v-20m-9 2q-6-20 9-28q15 8 9 28z`} fill="none" stroke={INK} strokeWidth="1.5" opacity=".3" />
}

export function StopLine({ x, ground, label }: { x: number; ground: number; label: string }) {
  return (
    <>
      <path d={`M${x} ${ground + 14}V84`} stroke={RED} strokeWidth="4" />
      <text x={x} y={ground + 30} fontSize="14" fontWeight="700" textAnchor="middle" fill={RED}>{label}</text>
    </>
  )
}

export function Goal({ x, ground, height, label }: { x: number; ground: number; height: number; label: string }) {
  return (
    <>
      <path d={`M${x} ${ground}v${-height}h${height * 0.45}l${height * 0.35} ${height}`} stroke={RED} strokeWidth="3" fill="none" />
      <text x={x} y={ground + 28} fontSize="14" fontWeight="700" textAnchor="middle" fill={RED}>{label}</text>
    </>
  )
}

export function Stadium({ x, ground, width }: { x: number; ground: number; width: number }) {
  return (
    <g stroke={INK} strokeWidth="1.5" fill={PAPER}>
      <path opacity=".45" d={`M${x} ${ground}l${width * 0.08} ${-width * 0.24}q${width * 0.42} ${width * 0.1} ${width * 0.84} 0l${width * 0.08} ${width * 0.24}z`} />
      {width > 90 && <text x={x + width / 2} y={ground - 8} textAnchor="middle" fontSize="13" fill={INK} stroke="none">stadium</text>}
    </g>
  )
}

export function City({ x, ground, width }: { x: number; ground: number; width: number }) {
  return (
    <g opacity=".45" stroke={INK} strokeWidth="1.5" fill={PAPER}>
      {[0.5, 0.9, 0.6, 1, 0.7, 0.4].map((h, i) => (
        <rect key={i} x={x + (width * i) / 6} y={ground - width * 0.12 * h} width={width / 7} height={width * 0.12 * h} />
      ))}
    </g>
  )
}

export function Person({ x, feet, size }: { x: number; feet: number; size: number }) {
  if (size < 6) return null
  return (
    <g transform={`translate(${x} ${feet}) scale(${size / 40})`} fill="none" stroke={INK} strokeWidth="2.5" strokeLinecap="round">
      <circle cy="-34" r="6" fill={PAPER} />
      <path d="M0-28v16M0-12l-6 12M0-12l6 12M0-23l13-6M0-23l-9 8" />
    </g>
  )
}
