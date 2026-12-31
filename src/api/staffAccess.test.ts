import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import jwt from 'jsonwebtoken'
import User from './models/users.model'
import { RELEASE_VERSION } from './config/release'
import { dispatchNativeApi } from './native'
import { getNavLinks, splitMobileTabs } from '@/components/organisms/navLinks'
import type { ApiController, ApiResponse } from './types'

vi.mock('./controllers/products.controller', () => {
  const handler: ApiController = (_req, res) =>
    res.status(200).json({ ok: true })
  return {
    getProduct: handler,
    getProducts: handler,
    createProduct: handler,
    updateProduct: handler,
    deleteProduct: handler
  }
})
vi.mock('./controllers/suppliers.controller', () => {
  const handler: ApiController = (_req, res) =>
    res.status(200).json({ ok: true })
  return {
    getSupplier: handler,
    getSuppliers: handler,
    createSupplier: handler,
    updateSupplier: handler,
    deleteSupplier: handler
  }
})
vi.mock('./controllers/supplierSchedule.controller', () => ({
  getTodaySuppliers: (_req: Parameters<ApiController>[0], res: ApiResponse) =>
    res.status(200).json({ orders: [], deliveries: [] })
}))

const response = () => {
  const value = {
    status: vi.fn().mockReturnThis(),
    json: vi.fn(),
    end: vi.fn(),
    setHeader: vi.fn(),
    redirect: vi.fn(),
    headersSent: false
  }
  return value satisfies ApiResponse
}

const secret = 'staff-access-test-secret'
const token = () => jwt.sign({
  id: 'staff',
  sv: RELEASE_VERSION,
  tv: 0,
  isAdmin: true
}, secret)

beforeEach(() => {
  process.env.SECURITY_JM = secret
  vi.spyOn(User, 'findAuthState').mockResolvedValue({
    isAdmin: false,
    tokenVersion: 0
  })
})
afterEach(() => {
  vi.restoreAllMocks()
  delete process.env.SECURITY_JM
})

it.each([
  ['PUT', 'products/id', 200],
  ['PUT', 'suppliers/id', 200],
  ['GET', 'suppliers/today', 200],
  ['POST', 'products', 403],
  ['DELETE', 'products/id', 403],
  ['POST', 'suppliers', 403],
  ['DELETE', 'suppliers/id', 403],
  ['DELETE', 'cash/history/id', 404],
  ['GET', 'daily-information', 403],
  ['GET', 'attendance', 403],
  ['GET', 'users', 403],
  ['GET', 'payment-history', 403]
])('staff permission: %s %s => %s', async (method, path, status) => {
  const res = response()
  await dispatchNativeApi(
    {
      method,
      url: `/api/${path}`,
      headers: { authorization: `Bearer ${token()}` }
    },
    res
  )
  expect(res.status).toHaveBeenCalledWith(status)
})

it('shows operational staff links and nests Users under admin Reports', () => {
  const links = getNavLinks(false, true)
  expect(links.map((link) => link.to)).toEqual([
    '/home',
    '/recordMovement',
    '/todolist',
    '/products',
    '/suppliers',
    '/cash',
    '/chat'
  ])
  expect(splitMobileTabs(links, false).primary).toHaveLength(4)
  const admin = getNavLinks(true)
  expect(admin.some((link) => link.to === '/users')).toBe(false)
  const reports = admin.find((link) => link.label === 'Reportes')
  expect(reports?.children?.some((link) => link.to === '/users')).toBe(true)
})
