import { AiError, type InlinePart } from './gemini.js'

const MAX_BASE64 = 4_000_000
const TYPES = ['image/jpeg', 'image/png', 'image/webp']

/** The picture as a part for Gemini, or the response that says what is wrong with it. */
export function readImage(body: Record<string, unknown> | null): InlinePart | Response {
  const { image, mimeType } = body ?? {}
  if (typeof image !== 'string' || !image || typeof mimeType !== 'string' || !TYPES.includes(mimeType)) return badRequest('bad_request')
  if (image.length > MAX_BASE64) return badRequest('too_large', 413)
  return { inlineData: { mimeType, data: image } }
}

export function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json' },
  })
}

export function badRequest(error: string, status = 400): Response {
  return json({ error }, status)
}

export function handleError(e: unknown): Response {
  if (e instanceof AiError) {
    if (e.kind === 'rate_limit') return json({ error: 'rate_limit' }, 429)
    if (e.kind === 'invalid') return json({ error: 'invalid' }, 502)
    if (e.kind === 'config') return json({ error: 'config' }, 500)
  }
  console.error(e)
  return json({ error: 'upstream' }, 500)
}

export async function readJson(req: Request): Promise<Record<string, unknown> | null> {
  try {
    const body = await req.json()
    return body && typeof body === 'object' ? (body as Record<string, unknown>) : null
  } catch {
    return null
  }
}
