import { findTask } from '../src/lib/tasks.js'
import { callGeminiJson } from './_lib/gemini.js'
import { badRequest, handleError, json, readJson } from './_lib/http.js'
import { buildPrompt, schemaFor, validatorFor } from './_lib/readSheet.js'

const MAX_BASE64 = 4_000_000
const TYPES = ['image/jpeg', 'image/png', 'image/webp']

/** Reads a sheet. The image is passed on to Gemini and never stored here. */
export async function POST(req: Request): Promise<Response> {
  const body = await readJson(req)
  const task = findTask(body?.taskId)
  if (!body || !task) return badRequest('bad_request')
  const { image, mimeType } = body
  if (typeof image !== 'string' || !image || typeof mimeType !== 'string' || !TYPES.includes(mimeType)) return badRequest('bad_request')
  if (image.length > MAX_BASE64) return badRequest('too_large', 413)
  try {
    return json(
      await callGeminiJson({
        prompt: buildPrompt(task),
        parts: [{ inlineData: { mimeType, data: image } }],
        schema: schemaFor(task),
        validate: validatorFor(task),
      }),
    )
  } catch (e) {
    return handleError(e)
  }
}
