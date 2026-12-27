import { beforeEach, expect, it, vi } from 'vitest'
import { AiError, callGeminiJson } from './_lib/gemini'
import { isNotesReading, NOTES_PROMPT } from './_lib/readNotes'
import { POST } from './notes'

vi.mock('./_lib/gemini', async (original) => ({ ...(await original<typeof import('./_lib/gemini')>()), callGeminiJson: vi.fn() }))
const gemini = vi.mocked(callGeminiJson)
beforeEach(() => void gemini.mockReset())

const post = (body: unknown) => POST(new Request('http://localhost/api/notes', { method: 'POST', body: JSON.stringify(body) }))
const reading = { text: 's = 40 m', unsure: [], kind: 'braking', asked: 's' }

it('passes on what was copied, with one request', async () => {
  gemini.mockResolvedValue(reading)
  expect(await (await post({ image: 'abcd', mimeType: 'image/png' })).json()).toEqual(reading)
  expect(gemini).toHaveBeenCalledTimes(1)
})

it.each([null, {}, { image: 'abcd', mimeType: 'text/html' }, { image: 5, mimeType: 'image/png' }])('rejects %j without a request', async (body) => {
  expect((await post(body)).status).toBe(400)
  expect(gemini).not.toHaveBeenCalled()
})

it('reports a missing key', async () => {
  gemini.mockRejectedValue(new AiError('config'))
  expect((await post({ image: 'abcd', mimeType: 'image/png' })).status).toBe(500)
})

it('asks to copy, not to solve, and checks the shape', () => {
  expect(NOTES_PROMPT).toContain('Never correct, complete, solve or calculate')
  expect(isNotesReading(reading)).toBe(true)
  expect(isNotesReading({ ...reading, unsure: [1] })).toBe(false)
  expect(isNotesReading(null)).toBe(false)
})
