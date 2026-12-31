import { afterEach, expect, it, vi } from 'vitest'
import { Types } from 'mongoose'
import Suppliers from '../models/suppliers.model'
import { getTodaySuppliers, supplierDay, supplierDayFilter } from './supplierSchedule.controller'
import type { ApiResponse, NativeRequest } from '../types'

afterEach(() => { vi.restoreAllMocks(); vi.useRealTimers() })

it('matches a weekday inside multi-day schedules regardless of accents and case', () => {
  const filter = supplierDayFilter('raiseOrder', 'miércoles')
  const regex = new RegExp(
    String(filter.raiseOrder.$regex || ''),
    filter.raiseOrder.$options || ''
  )
  expect(regex.test('Lunes, MIERCOLES y viernes')).toBe(true)
  expect(regex.test('Miércoles 10:00 am')).toBe(true)
  expect(regex.test('Martes y jueves')).toBe(false)
  expect(regex.test('supermiércoles')).toBe(false)
  expect(filter.isActive).toEqual({ $ne: false })
})

it('uses the current day in Mexico, not the UTC day', () => {
  expect(supplierDay(new Date('2026-12-04T05:59:59Z'))).toBe('jueves')
  expect(supplierDay(new Date('2026-12-04T06:00:00Z'))).toBe('viernes')
})

it('queries both schedule fields and returns separate lists of suppliers', async () => {
  vi.useFakeTimers().setSystemTime(new Date('2026-12-04T12:00:00Z'))
  const orders = [new Suppliers({
    _id: new Types.ObjectId('507f1f77bcf86cd799439011'),
    suppliersName: 'Proveedor A',
    suppliersContact: 'Ana',
    supplierPhone: '5551234567',
    raiseOrder: 'viernes'
  })]
  const deliveries = [new Suppliers({
    _id: new Types.ObjectId('507f1f77bcf86cd799439012'),
    suppliersName: 'Proveedor B',
    suppliersContact: 'Luis',
    supplierPhone: '5551234568',
    deliverOrder: 'viernes'
  })]
  const query = Suppliers.find({})
  vi.spyOn(query, 'exec').mockResolvedValue([...orders, ...deliveries])
  const find = vi.spyOn(Suppliers, 'find').mockReturnValueOnce(query)
  const response = {
    status: vi.fn().mockReturnThis(),
    json: vi.fn(),
    end: vi.fn(),
    setHeader: vi.fn(),
    redirect: vi.fn(),
    headersSent: false
  } satisfies ApiResponse
  const request: NativeRequest = {
    method: 'GET',
    url: '/api/suppliers/today',
    headers: {},
    body: {},
    query: {},
    params: {},
    user: { id: 'staff', sv: 'test' },
    userId: 'staff',
    isAdmin: false
  }
  await getTodaySuppliers(request, response)
  expect(find).toHaveBeenCalledTimes(1)
  expect(find.mock.calls[0][0]).toMatchObject({ isActive: { $ne: false }, $or: expect.any(Array) })
  expect(response.json).toHaveBeenCalledWith({ day: 'viernes', orders, deliveries })
})
