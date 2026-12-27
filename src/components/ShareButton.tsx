import { useEffect, useState } from 'react'

/** Copies a link. Where copying is not allowed, the link appears for copying by hand. */
export function ShareButton({ hash, label }: { hash: string; label: string }) {
  const [state, setState] = useState<'idle' | 'copied' | 'manual'>('idle')
  useEffect(() => setState('idle'), [hash])
  const url = `${location.origin}${location.pathname}${hash}`
  async function copy() {
    try {
      await navigator.clipboard.writeText(url)
      setState('copied')
    } catch {
      setState('manual')
    }
  }
  return (
    <span className="inline-block max-w-full">
      <button type="button" onClick={() => void copy()} className="min-h-11 border border-ink bg-paper px-4 hover:bg-grid">
        <span aria-live="polite">{state === 'copied' ? 'Link copied' : label}</span>
      </button>
      {state === 'manual' && <input readOnly aria-label="Link" value={url} onFocus={(e) => e.target.select()} autoFocus className="mt-2 block h-11 w-full border border-ink bg-paper px-2" />}
    </span>
  )
}
