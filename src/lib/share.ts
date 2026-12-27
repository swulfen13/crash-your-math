import type { Choice } from './notes'

export interface SharedNotes extends Choice {
  text: string
}
/** What a link opens. Everything sits behind the #, so it never reaches a server. */
export type Shared = { type: 'notes'; notes: SharedNotes } | { type: 'case'; seed: number } | null

const MAX_TEXT = 4000
const toUrl = (text: string) => btoa(String.fromCharCode(...new TextEncoder().encode(text))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
const fromUrl = (text: string) => new TextDecoder('utf-8', { fatal: true }).decode(Uint8Array.from(atob(text.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0)))

export const notesHash = ({ text, template, asked }: SharedNotes) => `#notes=${toUrl(JSON.stringify([text, template ?? '', asked ?? '']))}`
export const caseHash = (seed: number) => `#case=${seed}`

/** Null for anything that is not exactly one of our links. */
export function readHash(hash: string): Shared {
  const found = /^#case=(\d{1,9})$/.exec(hash)
  if (found) return { type: 'case', seed: Number(found[1]) }
  const packed = /^#notes=([\w-]+)$/.exec(hash)?.[1]
  if (!packed) return null
  try {
    const [text, template, asked] = JSON.parse(fromUrl(packed)) as unknown[]
    if (typeof text !== 'string' || !text.trim() || text.length > MAX_TEXT) return null
    const word = (x: unknown) => (typeof x === 'string' && x ? x : undefined)
    return { type: 'notes', notes: { text, template: word(template), asked: word(asked) } }
  } catch {
    return null
  }
}
