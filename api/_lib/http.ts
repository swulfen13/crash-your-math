import { AiError } from './gemini.js'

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
