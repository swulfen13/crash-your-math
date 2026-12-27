import { useState } from 'react'
import { friendlyMessage, readOnce } from '../lib/api'
import { resizeImage } from '../lib/image'
import type { Reading } from '../lib/reading'
import { samples } from '../lib/samples'
import { hasAi } from '../lib/server'
import type { Task } from '../lib/tasks'
import { DrawPad } from './DrawPad'
import { SheetView, type Sheet } from './SheetView'

const MODES = [
  { id: 'example', label: 'Example' },
  { id: 'photo', label: 'Photo' },
  { id: 'draw', label: 'Draw' },
  { id: 'type', label: 'Type' },
] as const
export type Mode = (typeof MODES)[number]['id']
const usable = MODES.filter((m) => hasAi || (m.id !== 'photo' && m.id !== 'draw'))

interface Props {
  task: Task
  mode: Mode
  onMode: (mode: Mode) => void
  onRead: (reading: Reading, sheet: Sheet) => void
}

export function InputPicker({ task, mode, onMode, onRead }: Props) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function read(image: Blob) {
    setBusy(true)
    setError(null)
    try {
      const picture = await resizeImage(image).catch(() => null)
      if (!picture) return setError('This picture cannot be opened here. Try a JPG or PNG.')
      const reading = await readOnce<Reading>('/api/read', { taskId: task.id, image: picture.base64, mimeType: picture.mimeType })
      onRead(reading, { type: 'image', url: picture.previewUrl })
    } catch (e) {
      setError(friendlyMessage(e))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div>
      <div role="group" aria-label="How do you want to answer?" className="grid auto-cols-fr grid-flow-col border-2 border-ink">
        {usable.map((m) => (
          <button
            key={m.id}
            type="button"
            disabled={busy}
            aria-pressed={m.id === mode}
            onClick={() => {
              setError(null)
              onMode(m.id)
            }}
            className="min-h-11 border-ink not-last:border-r aria-pressed:bg-ink aria-pressed:font-bold aria-pressed:text-paper"
          >
            {m.label}
          </button>
        ))}
      </div>

      {mode === 'example' && (
        <div className="mt-4">
          <button type="button" onClick={() => onRead(samples[task.id], { type: 'example' })} className="h-13 w-full bg-ink px-6 text-lg font-bold text-paper hover:bg-black sm:w-auto">
            Play this sheet
          </button>
          <SheetView sheet={{ type: 'example' }} task={task} className="mt-3 w-full max-w-72 border border-ink" />
          <p className="mt-2 text-soft">Example sheet with a typical mistake. The reading is stored, no AI is used.</p>
        </div>
      )}

      {mode === 'photo' && (
        <div className="mt-4">
          <p className="mb-3">Work it out on paper, with a sketch if you like. Then take a picture of the sheet.</p>
          <label className={`inline-flex min-h-11 cursor-pointer items-center bg-ink px-5 font-bold text-paper hover:bg-black has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-ink ${busy ? 'opacity-50' : ''}`}>
            Choose a photo
            <input
              type="file"
              accept="image/*"
              disabled={busy}
              className="sr-only"
              onChange={(e) => {
                const file = e.target.files?.[0]
                e.target.value = ''
                if (file) void read(file)
              }}
            />
          </label>
          <Privacy />
        </div>
      )}

      {mode === 'draw' && (
        <div className="mt-4">
          <DrawPad busy={busy} onRead={read} />
          <Privacy />
        </div>
      )}

      <div aria-live="polite">
        {busy && <p className="mt-3 text-lg">Reading your sheet …</p>}
        {error && <p className="mt-3 text-lg text-margin">{error}</p>}
      </div>
    </div>
  )
}

export function Privacy({ deviceFirst = false }: { deviceFirst?: boolean }) {
  if (!hasAi) return <p className="mt-3 text-soft">The picture stays on your device. Handwriting cannot be read in this online version; type it instead.</p>
  return (
    <p className="mt-3 text-soft">
      {deviceFirst ? 'If the AI has to help, Google Gemini reads the picture.' : 'Google Gemini reads the picture.'} This app does not store it, but Google may use it to improve its products. Leave your name off the sheet. {deviceFirst ? 'That uses one AI request.' : 'Each new picture uses one AI request.'} The same picture again uses none.
    </p>
  )
}
