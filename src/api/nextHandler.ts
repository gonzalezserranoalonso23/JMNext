import type { NextApiRequest, NextApiResponse } from 'next'
import connection from './config/connection'
import { dispatchNativeApi } from './native'

const applyHeaders = (req: NextApiRequest, res: NextApiResponse) => {
  res.setHeader('X-Content-Type-Options', 'nosniff')
  res.setHeader('X-Frame-Options', 'DENY')
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin')

  const origin = req.headers.origin
  const allowed = [process.env.CLIENT, process.env.DEV, process.env.DEV_MOBILE]
    .filter(Boolean)
    .map((value) => value!.replace(/\/+$/, ''))
  if (origin && allowed.includes(origin)) {
    res.setHeader('Access-Control-Allow-Origin', origin)
    res.setHeader('Access-Control-Allow-Credentials', 'true')
    res.setHeader('Access-Control-Allow-Methods', 'GET,POST,PUT,PATCH,DELETE,OPTIONS')
    res.setHeader('Access-Control-Allow-Headers', 'Authorization, Content-Type')
  }
}

export const nextApiHandler = async (
  req: NextApiRequest,
  res: NextApiResponse
) => {
  applyHeaders(req, res)

  if (req.method === 'OPTIONS') return res.status(204).end()

  try {
    await connection()
    return dispatchNativeApi(req, res)
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error)
    console.error('API database connection failed:', message)
    return res.status(503).json({
      message: 'La base de datos no está disponible',
      code: 'DATABASE_UNAVAILABLE'
    })
  }
}

export default nextApiHandler
