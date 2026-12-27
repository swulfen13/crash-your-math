import { callGeminiJson } from './_lib/gemini.js'
import { handleError, json, readImage, readJson } from './_lib/http.js'
import { isNotesReading, NOTES_PROMPT, NOTES_SCHEMA } from './_lib/readNotes.js'

/** Copies a page of notes into text. Everything after that happens in the browser. */
export async function POST(req: Request): Promise<Response> {
  const image = readImage(await readJson(req))
  if (image instanceof Response) return image
  try {
    return json(await callGeminiJson({ prompt: NOTES_PROMPT, parts: [image], schema: NOTES_SCHEMA, validate: isNotesReading }))
  } catch (e) {
    return handleError(e)
  }
}
