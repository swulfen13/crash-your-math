import { useEffect, useRef, useState, type PointerEvent } from 'react'

type Point = { x: number; y: number }
/** Points are stored relative to the width, so the drawing survives rotating the phone. */
type Stroke = Point[]

const RATIO = 0.75

export function DrawPad({ busy, label = 'Read my sheet', onRead }: { busy: boolean; label?: string; onRead: (image: Blob) => void }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const [strokes, setStrokes] = useState<Stroke[]>([])
  const current = useRef<{ id: number; points: Stroke } | null>(null)

  function paint(all: Stroke[]) {
    const el = canvas.current
    const ctx = el?.getContext('2d')
    if (!el || !ctx) return
    ctx.fillStyle = '#fff'
    ctx.fillRect(0, 0, el.width, el.height)
    ctx.strokeStyle = '#1d2b53'
    ctx.lineWidth = el.width * 0.006
    ctx.lineCap = ctx.lineJoin = 'round'
    for (const stroke of all) {
      ctx.beginPath()
      stroke.forEach((p, i) => (i ? ctx.lineTo(p.x * el.width, p.y * el.width) : ctx.moveTo(p.x * el.width, p.y * el.width)))
      if (stroke.length === 1) ctx.lineTo(stroke[0].x * el.width + 0.1, stroke[0].y * el.width)
      ctx.stroke()
    }
  }
  useEffect(() => paint(strokes), [strokes])

  const point = (e: PointerEvent): Point => {
    const box = canvas.current!.getBoundingClientRect()
    return { x: (e.clientX - box.left) / box.width, y: (e.clientY - box.top) / box.width }
  }
  function down(e: PointerEvent<HTMLCanvasElement>) {
    if (current.current || busy) return
    e.currentTarget.setPointerCapture?.(e.pointerId)
    current.current = { id: e.pointerId, points: [point(e)] }
    paint([...strokes, current.current.points])
  }
  function move(e: PointerEvent) {
    if (current.current?.id !== e.pointerId) return
    current.current.points.push(point(e))
    paint([...strokes, current.current.points])
  }
  function up(e: PointerEvent) {
    if (current.current?.id !== e.pointerId) return
    const { points } = current.current
    current.current = null
    setStrokes((s) => [...s, points])
  }

  const small = 'min-h-11 border border-ink bg-paper px-4 hover:bg-grid disabled:opacity-50'
  return (
    <div>
      <canvas
        ref={canvas}
        width={1200}
        height={1200 * RATIO}
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={up}
        onPointerCancel={up}
        aria-label="Drawing area. Write your working with a pen, finger or mouse."
        className="block w-full cursor-crosshair touch-none border-2 border-ink bg-white"
      />
      <div className="mt-3 flex flex-wrap gap-2">
        <button type="button" disabled={busy || !strokes.length} onClick={() => canvas.current?.toBlob((b) => b && onRead(b), 'image/png')} className="min-h-11 bg-ink px-5 font-bold text-paper hover:bg-black disabled:opacity-50">
          {label}
        </button>
        <button type="button" disabled={busy || !strokes.length} onClick={() => setStrokes((s) => s.slice(0, -1))} className={small}>Undo</button>
        <button type="button" disabled={busy || !strokes.length} onClick={() => setStrokes([])} className={small}>Clear</button>
      </div>
    </div>
  )
}
