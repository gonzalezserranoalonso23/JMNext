import { act, renderHook } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import axios from '@/libs/axios'
import { notifyError } from '@/libs/handleErrors'
import { useCreateTask, useDeleteTask, useUpdateTask } from './tasks.features'
import {
  useOpenCashRegister,
  useAddCashMovement,
  useCloseCashRegister
} from './cash.features'

// Replace the HTTP boundary: real hooks and services, no network or database.
vi.mock('@/libs/axios', () => ({
  default: { post: vi.fn(), put: vi.fn(), delete: vi.fn() }
}))
vi.mock('react-hot-toast', () => ({
  default: { success: vi.fn() },
  toast: { success: vi.fn() }
}))
vi.mock('@/libs/handleErrors', () => ({ notifyError: vi.fn() }))

let client: QueryClient
const wrapper = ({ children }) => (
  <QueryClientProvider client={client}>{children}</QueryClientProvider>
)

beforeEach(() => {
  vi.resetAllMocks()
  client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } }
  })
})
afterEach(() => client.clear())

describe('Mutaciones con HTTP simulado', () => {
  it('crea un pendiente e invalida la lista', async () => {
    client.setQueryData(['pendingTasks'], { pages: [{ data: [] }] })
    const task = { title: 'Pedido de prueba', priority: 'medium' }
    vi.mocked(axios.post).mockResolvedValue({
      data: { _id: 'mock-task', ...task }
    })
    const { result } = renderHook(useCreateTask, { wrapper })
    await act(async () => {
      await result.current.mutateAsync(task)
    })
    expect(axios.post).toHaveBeenCalledWith('/api/tasks', task)
    expect(client.getQueryState(['pendingTasks'])?.isInvalidated).toBe(true)
  })

  it('actualiza un pendiente e invalida ambas listas', async () => {
    client.setQueryData(['pendingTasks'], [])
    client.setQueryData(['completedTasks'], [])
    vi.mocked(axios.put).mockResolvedValue({
      data: { _id: 'mock-task', status: 'completed' }
    })
    const { result } = renderHook(useUpdateTask, { wrapper })
    await act(async () => {
      await result.current.mutateAsync({
        id: 'mock-task',
        data: { status: 'completed' }
      })
    })
    expect(axios.put).toHaveBeenCalledWith('/api/tasks/mock-task', {
      status: 'completed'
    })
    expect(client.getQueryState(['pendingTasks'])?.isInvalidated).toBe(true)
    expect(client.getQueryState(['completedTasks'])?.isInvalidated).toBe(true)
  })

  it('elimina un pendiente y refresca las listas', async () => {
    client.setQueryData(['pendingTasks'], [])
    client.setQueryData(['completedTasks'], [])
    vi.mocked(axios.delete).mockResolvedValue({ data: { success: true } })
    const { result } = renderHook(useDeleteTask, { wrapper })
    await act(async () => {
      await result.current.mutateAsync('mock-task')
    })
    expect(axios.delete).toHaveBeenCalledWith('/api/tasks/mock-task')
    expect(client.getQueryState(['pendingTasks'])?.isInvalidated).toBe(true)
    expect(client.getQueryState(['completedTasks'])?.isInvalidated).toBe(true)
  })

  it('abre la caja y guarda el registro confirmado', async () => {
    const register = { _id: 'mock-register', openingTotal: 500 }
    vi.mocked(axios.post).mockResolvedValue({ data: register })
    const { result } = renderHook(useOpenCashRegister, { wrapper })
    await act(async () => {
      await result.current.mutateAsync({ 100: 5 })
    })
    expect(axios.post).toHaveBeenCalledWith('/api/cash/open', {
      openingDenominations: { 100: 5 }
    })
    expect(client.getQueryData(['CashRegister', 'current'])).toEqual({
      register
    })
  })

  it.each(['in', 'out'])(
    'registra movimiento %s y refresca historial',
    async (type) => {
      client.setQueryData(['CashRegister', 'history', '', ''], [])
      const movement = { type, concept: 'Prueba', amount: 100, notes: '' }
      const register = { _id: 'mock-register', movements: [movement] }
      vi.mocked(axios.post).mockResolvedValue({ data: register })
      const { result } = renderHook(useAddCashMovement, { wrapper })
      await act(async () => {
        await result.current.mutateAsync(movement)
      })
      expect(axios.post).toHaveBeenCalledWith('/api/cash/movements', movement)
      expect(client.getQueryData(['CashRegister', 'current'])).toEqual({
        register
      })
      expect(
        client.getQueryState(['CashRegister', 'history', '', ''])?.isInvalidated
      ).toBe(true)
    }
  )

  it('cierra la caja y conserva el cierre confirmado', async () => {
    const closed = { _id: 'mock-register', status: 'closed' }
    vi.mocked(axios.post).mockResolvedValue({ data: closed })
    const { result } = renderHook(useCloseCashRegister, { wrapper })
    const body = { closingDenominations: { 100: 6 }, cashSales: 100 }
    await act(async () => {
      await result.current.mutateAsync({ id: 'mock-register', ...body })
    })
    expect(axios.post).toHaveBeenCalledWith(
      '/api/cash/close/mock-register',
      body
    )
    expect(client.getQueryData(['CashRegister', 'current'])).toEqual({
      register: null,
      lastClosed: closed
    })
  })

  it('conserva la caja y muestra el error si falla un movimiento', async () => {
    const original = { register: { _id: 'mock-register', openingTotal: 500 } }
    client.setQueryData(['CashRegister', 'current'], original)
    const error = new Error('Fallo simulado')
    vi.mocked(axios.post).mockRejectedValue(error)
    const { result } = renderHook(useAddCashMovement, { wrapper })
    await act(async () => {
      await expect(
        result.current.mutateAsync({
          type: 'out',
          amount: 100,
          concept: 'Prueba'
        })
      ).rejects.toThrow('Fallo simulado')
    })
    expect(client.getQueryData(['CashRegister', 'current'])).toEqual(original)
    expect(notifyError).toHaveBeenCalledWith(
      error,
      'No se pudo registrar el movimiento'
    )
    expect(axios.post).toHaveBeenCalledTimes(1)
  })
})
