import { beforeEach, afterEach, describe, expect, it, vi } from 'vitest'
import jwt from 'jsonwebtoken'
import User from './models/users.model'
import { RELEASE_VERSION } from './config/release'
import { dispatchNativeApi } from './native'

vi.mock('./controllers/payroll.controller', () => {
  const handler = (_req, res) => res.status(200).json({ ok: true })
  return { getHourTypes: handler, saveHourType: handler, getPayments: handler, savePayment: handler, markPaymentPaid: handler }
})

const routes = [['GET', 'hour-types'], ...['payment-history'].flatMap((path) => [
  ['GET', path], ['POST', path], ['PATCH', `${path}/507f1f77bcf86cd799439011/paid`], ['PUT', `${path}/507f1f77bcf86cd799439011`]
])]

describe('payroll API permissions', () => {
  beforeEach(() => {
    vi.spyOn(jwt, 'verify').mockReturnValue({ id: 'admin', sv: RELEASE_VERSION, tv: 0, isAdmin: true } as any)
  })
  afterEach(() => vi.restoreAllMocks())

  it.each(routes)('rejects unauthenticated %s %s', async (method, path) => {
    const res = { status: vi.fn().mockReturnThis(), json: vi.fn() }
    await dispatchNativeApi({ method, url: `/api/${path}`, headers: {} } as any, res as any)
    expect(res.status).toHaveBeenCalledWith(401)
  })

  it.each(routes)('rejects staff even with stale admin claims: %s %s', async (method, path) => {
    vi.spyOn(User, 'findAuthState').mockResolvedValue({ isAdmin: false, tokenVersion: 0 })
    const res = { status: vi.fn().mockReturnThis(), json: vi.fn() }
    await dispatchNativeApi({ method, url: `/api/${path}`, headers: { authorization: 'Bearer token' } } as any, res as any)
    expect(res.status).toHaveBeenCalledWith(403)
  })

  it.each(routes)('allows admins: %s %s', async (method, path) => {
    vi.spyOn(User, 'findAuthState').mockResolvedValue({ isAdmin: true, tokenVersion: 0 })
    const res = { status: vi.fn().mockReturnThis(), json: vi.fn() }
    await dispatchNativeApi({ method, url: `/api/${path}`, headers: { authorization: 'Bearer token' } } as any, res as any)
    expect(res.status).toHaveBeenCalledWith(200)
  })
})
