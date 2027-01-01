import { beforeEach, afterEach, describe, expect, it, vi } from 'vitest'
import jwt from 'jsonwebtoken'
import User from './models/users.model'
import { RELEASE_VERSION } from './config/release'
import { dispatchNativeApi } from './native'
import type { ApiController, ApiResponse } from './types'

vi.mock('./controllers/payroll.controller', () => {
  const handler: ApiController = (_req, res) =>
    res.status(200).json({ ok: true })
  return { getMyPayments: handler, getHourTypes: handler, saveHourType: handler, getPayments: handler, savePayment: handler, markPaymentPaid: handler, deletePayment: handler }
})

const secret = 'payroll-access-test-secret'

const token = () =>
  jwt.sign({
    id: 'admin',
    sv: RELEASE_VERSION,
    tv: 0,
    isAdmin: true
  }, secret)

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

const routes = [['GET', 'hour-types'], ...['payment-history'].flatMap((path) => [
  ['GET', path], ['POST', path], ['PATCH', `${path}/507f1f77bcf86cd799439011/paid`], ['PUT', `${path}/507f1f77bcf86cd799439011`], ['DELETE', `${path}/507f1f77bcf86cd799439011`]
])]

describe('payroll API permissions', () => {
  beforeEach(() => {
    process.env.SECURITY_JM = secret
  })
  afterEach(() => {
    vi.restoreAllMocks()
    delete process.env.SECURITY_JM
  })

  it.each([...routes, ['GET', 'users/me/payments']])('rejects unauthenticated %s %s', async (method, path) => {
    const res = response()
    await dispatchNativeApi({ method, url: `/api/${path}`, headers: {} }, res)
    expect(res.status).toHaveBeenCalledWith(401)
  })

  it.each(routes)('rejects staff even with stale admin claims: %s %s', async (method, path) => {
    vi.spyOn(User, 'findAuthState').mockResolvedValue({ isAdmin: false, tokenVersion: 0 })
    const res = response()
    await dispatchNativeApi({ method, url: `/api/${path}`, headers: { authorization: `Bearer ${token()}` } }, res)
    expect(res.status).toHaveBeenCalledWith(403)
  })

  it.each(routes)('allows admins: %s %s', async (method, path) => {
    vi.spyOn(User, 'findAuthState').mockResolvedValue({ isAdmin: true, tokenVersion: 0 })
    const res = response()
    await dispatchNativeApi({ method, url: `/api/${path}`, headers: { authorization: `Bearer ${token()}` } }, res)
    expect(res.status).toHaveBeenCalledWith(200)
  })
})
