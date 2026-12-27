import { findTask } from '../src/lib/tasks.js'
import { callGeminiJson } from './_lib/gemini.js'
import { badRequest, handleError, json, readImage, readJson } from './_lib/http.js'
import { buildPrompt, schemaFor, validatorFor } from './_lib/readSheet.js'

/** Reads a sheet. The image is passed on to Gemini and never stored here. */
export async function POST(req: Request): Promise<Response> {
  const body = await readJson(req)
  const task = findTask(body?.taskId)
  if (!task) return badRequest('bad_request')
  const image = readImage(body)
  if (image instanceof Response) return image
  try {
    return json(
      await callGeminiJson({
        prompt: buildPrompt(task),
        parts: [image],
        schema: schemaFor(task),
        validate: validatorFor(task),
      }),
    )
  } catch (e) {
    return handleError(e)
  }
}
