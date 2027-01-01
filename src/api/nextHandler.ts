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
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error)
    console.error('API database connection failed:', message)
    return res.status(503).json({
      message: 'La base de datos no está disponible',
      code: 'DATABASE_UNAVAILABLE'
    })
  }

  try {
    return await dispatchNativeApi(req, res)
  } catch (error) {
    console.error('API request failed:', error instanceof Error ? error.name : 'Unknown error')
    if (!res.headersSent) return res.status(500).json({ message: 'No se pudo procesar la solicitud' })
    if (!res.writableEnded) res.end()
  }
}

export default nextApiHandler
