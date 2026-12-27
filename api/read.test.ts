import { beforeEach, expect, it, vi } from 'vitest'
import { tasks, truthOf } from '../src/lib/tasks'
import { AiError, callGeminiJson } from './_lib/gemini'
import { buildPrompt, validatorFor } from './_lib/readSheet'
import { POST } from './read'

vi.mock('./_lib/gemini', async (original) => ({ ...(await original<typeof import('./_lib/gemini')>()), callGeminiJson: vi.fn() }))
const gemini = vi.mocked(callGeminiJson)
beforeEach(() => void gemini.mockReset())

const post = (body: unknown) => POST(new Request('http://localhost/api/read', { method: 'POST', body: JSON.stringify(body) }))
const good = { taskId: 'distance', image: 'abcd', mimeType: 'image/jpeg' }

it('returns what the model read', async () => {
  gemini.mockResolvedValue({ ok: 1 })
  const res = await post(good)
  expect(res.status).toBe(200)
  expect(await res.json()).toEqual({ ok: 1 })
})

it.each([
  [{ ...good, taskId: 'nope' }, 400],
  [{ ...good, image: '' }, 400],
  [{ ...good, mimeType: 'text/html' }, 400],
  [{ ...good, image: 'a'.repeat(4_000_001) }, 413],
])('rejects bad input without calling the model %#', async (body, status) => {
  expect((await post(body)).status).toBe(status)
  expect(gemini).not.toHaveBeenCalled()
})

it('reports a missing key', async () => {
  gemini.mockRejectedValue(new AiError('config'))
  expect(await (await post(good)).json()).toEqual({ error: 'config' })
})

it('never tells the model the problem or the right result', () => {
  for (const task of tasks) {
    const prompt = buildPrompt(task)
    expect(prompt).not.toContain(task.story)
    if (task.kind === 'numeric') expect(prompt).not.toContain(`= ${truthOf(task)}`)
  }
})

it('checks the shape of the answer', () => {
  const t = { text: '1', sure: true }
  const water = validatorFor(tasks.find((x) => x.id === 'water')!)
  expect(water({ coefficients: [t, t, t] })).toBe(true)
  expect(water({ coefficients: [t, t] })).toBe(false)
  const distance = validatorFor(tasks[0])
  expect(distance({ formula: t, substitution: t, result: t, unit: t, other: [] })).toBe(true)
  expect(distance({ formula: t, result: t, unit: t, other: [] })).toBe(false)
})
