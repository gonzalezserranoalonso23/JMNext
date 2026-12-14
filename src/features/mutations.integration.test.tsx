import { act, renderHook } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import axios from '@/libs/axios'
import { useCreateTask, useDeleteTask, useUpdateTask } from './tasks.features'
import {
  useOpenCashRegister,
  useCloseCashRegister,
  useDeleteCashHistoryRecord
} from './cash.features'

// Replace the HTTP boundary: real hooks and services, no network or database.
vi.mock('@/libs/axios', () => ({
  default: { post: vi.fn(), put: vi.fn(), delete: vi.fn() }
}))
vi.mock('react-hot-toast', () => ({
  default: { success: vi.fn() },
  toast: { success: vi.fn() }
}))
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

  it('abre la caja con conteos y total manual', async () => {
    const body = {
      openingDenominations: { 100: 5 },
      YompRegisterOpened: 0
    }
    const register = { _id: 'mock-register', ...body, OpenAmount: 500, isOpen: true }
    vi.mocked(axios.post).mockResolvedValue({ data: register })
    const { result } = renderHook(useOpenCashRegister, { wrapper })
    await act(async () => {
      await result.current.mutateAsync(body)
    })
    expect(axios.post).toHaveBeenCalledWith('/api/cash/open', body)
    expect(client.getQueryData(['CashRegister', 'current'])).toEqual({
      register
    })
  })

  it('cierra la caja con conteos y valor Yomp separado', async () => {
    client.setQueryData(['CashRegister', 'history', '', ''], [])
    const closed = { _id: 'mock-register', isOpen: false }
    vi.mocked(axios.post).mockResolvedValue({ data: closed })
    const { result } = renderHook(useCloseCashRegister, { wrapper })
    const body = {
      closingDenominations: { 100: 6 },
      YompRegisterClosed: 500
    }
    await act(async () => {
      await result.current.mutateAsync({ id: 'mock-register', ...body })
    })
    expect(axios.post).toHaveBeenCalledWith(
      '/api/cash/close/mock-register',
      body
    )
    expect(client.getQueryData(['CashRegister', 'current'])).toEqual({
      register: null
    })
    expect(
      client.getQueryState(['CashRegister', 'history', '', ''])?.isInvalidated
    ).toBe(true)
  })

  it('elimina un cierre e invalida el historial', async () => {
    client.setQueryData(['CashRegister', 'history', '', ''], {
      pages: [{ data: [{ _id: 'mock-register' }] }]
    })
    vi.mocked(axios.delete).mockResolvedValue({
      data: { message: 'Registro de caja eliminado correctamente' }
    })
    const { result } = renderHook(useDeleteCashHistoryRecord, { wrapper })

    await act(async () => {
      await result.current.mutateAsync('mock-register')
    })

    expect(axios.delete).toHaveBeenCalledWith(
      '/api/cash/history/mock-register'
    )
    expect(
      client.getQueryState(['CashRegister', 'history', '', ''])?.isInvalidated
    ).toBe(true)
  })
})
