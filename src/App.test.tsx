import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, expect, it, vi } from 'vitest'
import App from './App'

// Reduced motion shows the end of the run at once.
beforeEach(() => vi.stubGlobal('matchMedia', () => ({ matches: true })))

it('plays a negative braking distance, then the corrected one', async () => {
  const user = userEvent.setup()
  render(<App />)
  await user.type(screen.getByLabelText(/Braking distance/), '-40')
  await user.click(screen.getByRole('button', { name: 'Play my answer' }))
  expect(await screen.findByText('Your car went backwards.')).toBeVisible()
  expect(screen.getByText('Which sign could cause that?')).toBeVisible()

  await user.clear(screen.getByLabelText(/Braking distance/))
  await user.type(screen.getByLabelText(/Braking distance/), '40')
  await user.click(screen.getByRole('button', { name: 'Play my answer' }))
  expect(await screen.findByText('Stopped right at the line.')).toBeVisible()
})

it('inserts symbols and asks when a line is unreadable', async () => {
  const user = userEvent.setup()
  render(<App />)
  await user.type(screen.getByLabelText('Your formula'), 's = v')
  await user.click(screen.getByRole('button', { name: '²' }))
  expect(screen.getByLabelText('Your formula')).toHaveValue('s = v²')
  await user.type(screen.getByLabelText('With numbers'), '20 m/s')
  await user.click(screen.getByRole('button', { name: 'Play my answer' }))
  expect(screen.getByText(/Write the numbers without units/)).toBeVisible()
  expect(screen.getByText(/Write one number here/)).toBeVisible()
})
