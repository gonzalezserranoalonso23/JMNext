import Suppliers from '../models/suppliers.model'
import { accentInsensitiveRegex } from '../utils/pagination'
import { logError } from '../utils/logError'
import type { ApiResponse, NativeRequest } from '../types'

export const supplierDay = (now = new Date()) => new Intl.DateTimeFormat('es-MX', {
  weekday: 'long', timeZone: 'America/Mexico_City'
}).format(now)

export const supplierDayFilter = (field: 'raiseOrder' | 'deliverOrder', day: string) => ({
  isActive: { $ne: false },
  [field]: { $regex: `\\b${accentInsensitiveRegex(day)}\\b`, $options: 'i' }
})

export const getTodaySuppliers = async (_req: NativeRequest, res: ApiResponse) => {
  const day = supplierDay()
  try {
    const fields = 'suppliersName suppliersContact supplierPhone raiseOrder deliverOrder'
    const dayPattern = new RegExp(`\\b${accentInsensitiveRegex(day)}\\b`, 'i')
    const dayRegex = { $regex: dayPattern.source, $options: 'i' }
    const suppliers = await Suppliers.find({
      isActive: { $ne: false },
      $or: [{ raiseOrder: dayRegex }, { deliverOrder: dayRegex }]
    }).select(fields).sort({ suppliersName: 1 }).lean()
    const orders = suppliers.filter((supplier) => dayPattern.test(supplier.raiseOrder || ''))
    const deliveries = suppliers.filter((supplier) => dayPattern.test(supplier.deliverOrder || ''))
    res.setHeader('Cache-Control', 'private, no-store')
    return res.json({ day, orders, deliveries })
  } catch (error) {
    logError('supplier-schedule', error)
    return res.status(500).json({ message: 'No se pudieron cargar los proveedores de hoy' })
  }
}
