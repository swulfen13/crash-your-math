import type { NumericTask } from '../lib/tasks'
import { PartIcon, type partsFor } from '../library/parts'

interface Props {
  scene: NumericTask['scene']
  library: ReturnType<typeof partsFor>
  value: string
  onChange: (id: string) => void
}

/** Swaps the look only. The numbers and the run stay the same. */
export function PartPicker({ scene, library, value, onChange }: Props) {
  if (library.ids.length < 2) return null
  return (
    <div role="group" aria-label={library.label} className="mt-1 flex flex-wrap gap-1.5">
      {library.ids.map((id) => (
        <button key={id} type="button" aria-label={library.nameOf(id)} title={library.nameOf(id)} aria-pressed={id === value} onClick={() => onChange(id)} className="grid h-11 w-15 place-items-center border border-grid bg-paper hover:border-ink aria-pressed:border-2 aria-pressed:border-ink">
          <PartIcon scene={scene} id={id} />
        </button>
      ))}
    </div>
  )
}
