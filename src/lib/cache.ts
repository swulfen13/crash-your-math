const KEY = 'crash-your-math:readings'
const MAX = 40

type Entry = [key: string, value: unknown]

function load(): Entry[] {
  try {
    const list: unknown = JSON.parse(localStorage.getItem(KEY) ?? '[]')
    return Array.isArray(list) ? list.filter((e) => Array.isArray(e) && e.length === 2) : []
  } catch {
    return []
  }
}

/** Fingerprint of a request. The picture itself is never stored. */
export async function keyFor(path: string, body: string): Promise<string | null> {
  if (!globalThis.crypto?.subtle) return null
  const hash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(path + body))
  return [...new Uint8Array(hash)].map((b) => b.toString(16).padStart(2, '0')).join('')
}

export const recall = (key: string | null): unknown => load().find(([k]) => k === key)?.[1]

export function remember(key: string | null, value: unknown) {
  if (!key) return
  try {
    localStorage.setItem(KEY, JSON.stringify([...load().filter(([k]) => k !== key), [key, value]].slice(-MAX)))
  } catch {
    // Full or blocked storage only means that the next reading is asked for again.
  }
}
