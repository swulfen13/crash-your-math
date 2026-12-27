import { ApiError, GoogleGenAI } from '@google/genai'

export type AiErrorKind = 'rate_limit' | 'invalid' | 'upstream' | 'config'

export class AiError extends Error {
  kind: AiErrorKind
  constructor(kind: AiErrorKind, message: string = kind) {
    super(message)
    this.kind = kind
  }
}

export interface InlinePart {
  inlineData: { mimeType: string; data: string }
}

export interface GeminiJsonOptions<T> {
  prompt: string
  parts?: InlinePart[]
  schema: object
  validate: (x: unknown) => x is T
}

export const DEFAULT_MODEL = 'gemini-flash-latest'

function getClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY
  if (!apiKey) throw new AiError('config', 'GEMINI_API_KEY is not set')
  return new GoogleGenAI({ apiKey })
}

function isRateLimit(e: unknown): boolean {
  if (e instanceof ApiError && e.status === 429) return true
  const msg = e instanceof Error ? e.message : String(e)
  return /RESOURCE_EXHAUSTED|429/.test(msg)
}

export async function callGeminiJson<T>(opts: GeminiJsonOptions<T>): Promise<T> {
  const ai = getClient()
  const model = process.env.GEMINI_MODEL || DEFAULT_MODEL
  for (let attempt = 0; attempt < 2; attempt++) {
    let text: string | undefined
    try {
      const res = await ai.models.generateContent({
        model,
        contents: [{ role: 'user', parts: [...(opts.parts ?? []), { text: opts.prompt }] }],
        config: {
          responseMimeType: 'application/json',
          responseJsonSchema: opts.schema,
          temperature: 0,
        },
      })
      text = res.text
    } catch (e) {
      if (isRateLimit(e)) throw new AiError('rate_limit')
      throw new AiError('upstream', e instanceof Error ? e.message : 'upstream error')
    }
    try {
      const parsed: unknown = JSON.parse(text ?? '')
      if (opts.validate(parsed)) return parsed
    } catch {
      // fall through to retry
    }
  }
  throw new AiError('invalid')
}
