import { afterEach, expect, it, vi } from 'vitest'
import Suppliers from '../models/suppliers.model'
import { getTodaySuppliers, supplierDay, supplierDayFilter } from './supplierSchedule.controller'

afterEach(() => { vi.restoreAllMocks(); vi.useRealTimers() })

it('matches a weekday inside multi-day schedules regardless of accents and case', () => {
  const filter = supplierDayFilter('raiseOrder', 'miércoles')
  const regex = new RegExp(filter.raiseOrder.$regex, filter.raiseOrder.$options)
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

it('queries both schedule fields and returns separate cards of suppliers', async () => {
  vi.useFakeTimers().setSystemTime(new Date('2026-12-04T12:00:00Z'))
  const orders = [{ _id: '1', suppliersName: 'Proveedor A' }]
  const deliveries = [{ _id: '2', suppliersName: 'Proveedor B' }]
  const query = (data) => ({ select: vi.fn().mockReturnThis(), sort: vi.fn().mockReturnThis(), lean: vi.fn().mockResolvedValue(data) })
  const find = vi.spyOn(Suppliers, 'find').mockReturnValueOnce(query(orders) as any).mockReturnValueOnce(query(deliveries) as any)
  const res = { setHeader: vi.fn(), json: vi.fn() }
  await getTodaySuppliers({}, res)
  expect(find).toHaveBeenNthCalledWith(1, supplierDayFilter('raiseOrder', 'viernes'))
  expect(find).toHaveBeenNthCalledWith(2, supplierDayFilter('deliverOrder', 'viernes'))
  expect(res.json).toHaveBeenCalledWith({ day: 'viernes', orders, deliveries })
})
