import { cleanup, render } from '@testing-library/react'
import { afterEach, expect, it } from 'vitest'
import { Input } from './input'

afterEach(cleanup)

it('restaura la guía de fecha al limpiar el valor sin reemplazar el selector nativo', () => {
  const view = render(<Input type="date" value="" readOnly />)
  const field = view.container.querySelector('input')
  const hint = view.getByText('dd/mm/aaaa')
  expect(hint).toHaveClass('hidden', 'pointer-events-none')
  expect(hint).toHaveAttribute('aria-hidden', 'true')
  expect(field).toHaveAttribute('type', 'date')
  view.rerender(<Input type="date" value="2027-01-01" readOnly />)
  expect(view.queryByText('dd/mm/aaaa')).toBeNull()
  view.rerender(<Input type="date" value="" placeholder="Día/mes/año" readOnly />)
  expect(view.getByText('Día/mes/año')).toBeInTheDocument()
  expect(view.container.querySelector('input')).toBe(field)
})
