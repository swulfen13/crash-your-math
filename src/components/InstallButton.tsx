import { useEffect, useState } from 'react'

/** Not part of the DOM types yet; only some browsers offer it. */
interface InstallEvent extends Event {
  prompt: () => Promise<unknown>
}

export function InstallButton() {
  const [offer, setOffer] = useState<InstallEvent | null>(null)
  useEffect(() => {
    const keep = (e: Event) => {
      e.preventDefault()
      setOffer(e as InstallEvent)
    }
    const done = () => setOffer(null)
    window.addEventListener('beforeinstallprompt', keep)
    window.addEventListener('appinstalled', done)
    return () => {
      window.removeEventListener('beforeinstallprompt', keep)
      window.removeEventListener('appinstalled', done)
    }
  }, [])
  if (!offer) return null
  return (
    <button type="button" onClick={() => void offer.prompt().then(() => setOffer(null))} className="min-h-11 border border-ink bg-paper px-4 hover:bg-grid">
      Install the app
    </button>
  )
}
