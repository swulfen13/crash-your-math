import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import App from './App'
import { samples } from './lib/samples'
import { check } from './lib/check'
import { caseHash, notesHash } from './lib/share'
import { toAnswer } from './lib/reading'
import { tasks } from './lib/tasks'

const { device } = vi.hoisted(() => ({ device: vi.fn() }))
vi.mock('./lib/ocr', async (original) => ({ ...(await original<typeof import('./lib/ocr')>()), readOnDevice: device }))
vi.mock('./lib/image', () => ({ resizeImage: async () => ({ base64: 'abcd', mimeType: 'image/jpeg', previewUrl: 'data:image/jpeg;base64,abcd' }) }))

// Reduced motion shows the end of the run at once.
beforeEach(() => void device.mockReset().mockResolvedValue(null))
beforeEach(() => vi.stubGlobal('matchMedia', () => ({ matches: true })))
afterEach(() => vi.unstubAllGlobals())

const button = (name: string) => screen.getByRole('button', { name })

it('example sheet: crash, three hints, solution on request, fix, before and after', async () => {
  const user = userEvent.setup()
  render(<App />)
  await user.click(button('Play this sheet'))
  expect(screen.getByText('This is what I read')).toBeVisible()
  expect(screen.getByText('It went backwards.')).toBeVisible()
  expect(screen.getByText('Which sign could cause that?')).toBeVisible()
  expect(screen.queryByText('One way to solve it:')).toBeNull()
  await user.click(button('Give me a hint'))
  await user.click(button('Give me a hint'))
  await user.click(button('Show the solution'))
  expect(screen.getByText('One way to solve it:')).toBeVisible()

  await user.clear(screen.getByLabelText('Formula'))
  await user.type(screen.getByLabelText('Formula'), 's = -v0²/(2a)')
  await user.clear(screen.getByLabelText('With numbers'))
  await user.type(screen.getByLabelText('With numbers'), '-20²/(2·(-5))')
  await user.clear(screen.getByLabelText(/Braking distance/))
  await user.type(screen.getByLabelText(/Braking distance/), '40')
  await user.click(button('Play my answer'))
  expect(screen.getByText('Stopped right at the line.')).toBeVisible()
  expect(screen.getByText('Before')).toBeVisible()
  expect(screen.getByText('After')).toBeVisible()
})

it('typing: inserts symbols and asks when a line is unreadable', async () => {
  const user = userEvent.setup()
  render(<App />)
  await user.click(button('Type'))
  await user.type(screen.getByLabelText('Formula'), 's = v')
  await user.click(button('²'))
  expect(screen.getByLabelText('Formula')).toHaveValue('s = v²')
  await user.type(screen.getByLabelText('With numbers'), '20 m/s')
  await user.click(button('Play my answer'))
  expect(screen.getByText(/Write the numbers without units/)).toBeVisible()
  expect(screen.getByText(/Write one number here/)).toBeVisible()
})

it('photo: shows the reading, marks unsure parts, and explains errors', async () => {
  const user = userEvent.setup()
  const fetch = vi.fn()
  vi.stubGlobal('fetch', fetch)
  render(<App />)
  await user.click(button('Photo'))
  const file = new File(['x'], 'sheet.jpg', { type: 'image/jpeg' })

  fetch.mockResolvedValueOnce(new Response(JSON.stringify({ error: 'config' }), { status: 500 }))
  await user.upload(screen.getByLabelText('Choose a photo'), file)
  expect(await screen.findByText(/not set up here/)).toBeVisible()

  const t = (text: string, sure = true) => ({ text, sure })
  fetch.mockResolvedValueOnce(new Response(JSON.stringify({ formula: t(''), substitution: t(''), result: t('-40', false), unit: t(''), other: ['hello'] })))
  await user.upload(screen.getByLabelText('Choose a photo'), file)
  expect(await screen.findByText(/not sure I read this right/)).toBeVisible()
  expect(screen.getByText(/hello/)).toBeVisible()
  await user.click(button('Play my answer'))
  expect(screen.getByText('Choose a unit for your number.')).toBeVisible()
  await user.selectOptions(screen.getByLabelText('Unit'), 'm')
  await user.click(button('Play my answer'))
  expect(screen.getByText('It went backwards.')).toBeVisible()
})

it('reaction: the lonely oxygen atom', async () => {
  const user = userEvent.setup()
  render(<App />)
  await user.click(button('Reactions'))
  await user.click(button('Play this sheet'))
  expect(screen.getByText('One oxygen atom left alone.')).toBeVisible()
})

it('writes v₀ like the problem does and leads back to the working', async () => {
  const user = userEvent.setup()
  render(<App />)
  await user.click(button('Play this sheet'))
  expect(screen.getByLabelText('Formula')).toHaveValue('s = v₀²/(2a)')
  await user.click(button('Fix my working'))
  expect(screen.getByRole('form', { name: 'Your working' })).toHaveFocus()
  await user.selectOptions(screen.getByLabelText('Problem'), 'How hard must it brake?')
  expect(screen.getByRole('heading', { name: 'How hard must it brake?' })).toBeVisible()
})

it('swaps a part from the library without changing the run', async () => {
  const user = userEvent.setup()
  const { container } = render(<App />)
  await user.click(button('Play this sheet'))
  await user.click(button('Bus'))
  expect(container.querySelector('[role=img] [data-part=bus]')).not.toBeNull()
  expect(screen.getByText('It went backwards.')).toBeVisible()
})

it('every example sheet has a mistake the app can read and find', () => {
  for (const task of tasks) {
    const reading = samples[task.id]
    if (task.kind !== 'numeric' || 'coefficients' in reading) continue
    const c = check(task, toAnswer(task, reading).answer)
    expect(c.firstWrong, task.id).not.toBeNull()
    expect(Object.values(c.steps), task.id).not.toContain('unclear')
  }
})

it('notes: plays the own calculation, then explains what depends on what, without a request', async () => {
  const user = userEvent.setup()
  const fetch = vi.fn()
  vi.stubGlobal('fetch', fetch)
  localStorage.clear()
  render(<App />)
  await user.click(button('My notes'))
  await user.type(screen.getByLabelText('Notes'), 'A car drives at 20 m/s and brakes with 5 m/s². How far does it roll?\ns = v²/a = 20²/5 = 80 m')
  await user.click(button('Visualize'))
  expect(screen.getByText('It rolled past the line.')).toBeVisible()
  expect(screen.getByText('Is every factor from the formula still there?')).toBeVisible()
  fireEvent.change(screen.getByLabelText('starting speed'), { target: { value: '2' } })
  expect(screen.getByText('becomes 4 times as big')).toBeVisible()
  expect(screen.queryByText('It rolled past the line.')).toBeNull()
  await user.click(button('Play my calculation'))
  expect(screen.getByText('It rolled past the line.')).toBeVisible()
  expect(fetch).not.toHaveBeenCalled()
})

it('notes: a problem alone never shows its answer', async () => {
  const user = userEvent.setup()
  localStorage.clear()
  const { container } = render(<App />)
  await user.click(button('My notes'))
  await user.type(screen.getByLabelText('Notes'), 'A car at 20 m/s brakes with 5 m/s².')
  await user.click(button('Visualize'))
  expect(screen.getByText('What are you looking for?')).toBeVisible()
  await user.selectOptions(screen.getByLabelText('Looking for'), 'braking distance')
  expect(screen.getByText('What depends on what?')).toBeVisible()
  fireEvent.change(screen.getByLabelText('starting speed'), { target: { value: '0.5' } })
  expect(screen.getByText('shrinks to 1/4')).toBeVisible()
  expect(container.textContent).not.toMatch(/\b40\b/)
})

it('notes: the same photo costs one request, not two', async () => {
  const user = userEvent.setup()
  localStorage.clear()
  const fetch = vi.fn(async () => new Response(JSON.stringify({ text: 'Mg + O2 -> MgO', unsure: [], kind: 'other', asked: 'none' })))
  vi.stubGlobal('fetch', fetch)
  render(<App />)
  await user.click(button('My notes'))
  const file = new File(['x'], 'book.jpg', { type: 'image/jpeg' })
  for (let i = 0; i < 2; i++) {
    await user.click(button('Photo'))
    await user.upload(screen.getByLabelText('Choose a photo'), file)
    expect(await screen.findByText('One oxygen atom left alone.')).toBeVisible()
    expect(screen.getByLabelText('Notes')).toHaveValue('Mg + O2 -> MgO')
  }
  expect(fetch).toHaveBeenCalledTimes(1)
})

it('notes: a printed problem is read on the device, the AI only on request', async () => {
  const user = userEvent.setup()
  localStorage.clear()
  const fetch = vi.fn(async () => new Response(JSON.stringify({ text: 'Mg + O2 -> MgO', unsure: [], kind: 'other', asked: 'none' })))
  vi.stubGlobal('fetch', fetch)
  device.mockResolvedValue({ text: 'A car drives at 20 m/s and brakes with 5 m/s². How far does it roll?', confidence: 91 })
  render(<App />)
  await user.click(button('My notes'))
  await user.click(button('Photo'))
  await user.upload(screen.getByLabelText('Choose a photo'), new File(['x'], 'book.jpg', { type: 'image/jpeg' }))
  expect(await screen.findByText(/Read on your device, without AI/)).toBeVisible()
  await user.click(button('Visualize'))
  expect(screen.getByText('What depends on what?')).toBeVisible()
  expect(fetch).not.toHaveBeenCalled()
  await user.click(button('Not right? Let the AI read it'))
  expect(await screen.findByText('One oxygen atom left alone.')).toBeVisible()
  expect(fetch).toHaveBeenCalledTimes(1)
})

it('detective: wrong suspicions are played, the right one solves the case', async () => {
  const user = userEvent.setup()
  history.replaceState(null, '', caseHash(90))
  render(<App />)
  expect(screen.getByText('It rolled past the line.')).toBeVisible()
  await user.click(button('Forgot to square the speed'))
  expect(screen.getByText('That mistake would look like this.')).toBeVisible()
  expect(screen.queryByText('This works:')).toBeNull()
  await user.click(button('Left the speed in km/h'))
  expect(screen.getByText('Case solved.')).toBeVisible()
  await user.click(button('Next case'))
  expect(screen.queryByText('Case solved.')).toBeNull()
  await user.click(button('Braking'))
  expect(location.hash).toBe('')
})

it('notes from a link are played and leave the own notes alone', async () => {
  const user = userEvent.setup()
  localStorage.setItem('crash-your-math:notes', 'my own')
  history.replaceState(null, '', notesHash({ text: 'A car drives at 20 m/s and brakes with 5 m/s². How far does it roll?\ns = 20²/5 = 80 m' }))
  render(<App />)
  expect(screen.getByText('It rolled past the line.')).toBeVisible()
  await user.type(screen.getByLabelText('Notes'), ' changed')
  expect(localStorage.getItem('crash-your-math:notes')).toBe('my own')
  await user.click(button('Back to my own notes'))
  expect(screen.getByLabelText('Notes')).toHaveValue('my own')
  localStorage.clear()
})

it('notes: builds a problem from the library', async () => {
  const user = userEvent.setup()
  localStorage.clear()
  render(<App />)
  await user.click(button('My notes'))
  await user.click(button('Library'))
  await user.selectOptions(screen.getByLabelText('Kind'), 'Current in a circuit')
  expect(button('Visualize')).toBeDisabled()
  await user.type(screen.getByLabelText(/^voltage/), '12')
  await user.type(screen.getByLabelText(/^resistance/), '20')
  await user.click(button('Visualize'))
  expect(screen.getByLabelText('Notes')).toHaveValue('Current in a circuit\nU = 12 V\nR = 20 Ω\nI = ?\n\n')
  await user.type(screen.getByLabelText('Notes'), 'I = R/U = 20/12 = 1.67 A')
  await user.click(button('Visualize'))
  expect(screen.getByText('That is too much current for the lamp.')).toBeVisible()
})

it('class: collects results without names, starts them together and explains only on request', async () => {
  const user = userEvent.setup()
  render(<App />)
  await user.click(button('Class'))
  const field = screen.getByLabelText('Add a result')
  await user.type(field, 'Anna{Enter}')
  expect(screen.getByText('Type one number in m, without the unit.')).toBeVisible()
  await user.clear(field)
  await user.type(field, '40{Enter}518,4{Enter}40{Enter}')
  expect(screen.getByText('2 times')).toBeVisible()
  expect(screen.queryByText(/Which one would you trust/)).toBeNull()
  await user.click(button('Start them all'))
  expect(screen.getByText('2 different results. Which one would you trust?')).toBeVisible()
  expect(screen.queryByText(/left the speed in km\/h/)).toBeNull()
  await user.click(button('What could have happened?'))
  expect(screen.getByText('This number comes out if somebody left the speed in km/h.')).toBeVisible()
  await user.selectOptions(screen.getByLabelText('Problem'), 'ohm-0')
  await user.click(button('Try it with example results'))
  expect(screen.getByText('Example results, made up by us.')).toBeVisible()
  await user.click(button('Start them all'))
  expect(screen.getByText('4 different results. Which one would you trust?')).toBeVisible()
})
