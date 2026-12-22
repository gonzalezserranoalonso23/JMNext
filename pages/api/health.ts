import type { NextApiRequest, NextApiResponse } from 'next'
import mongoose from 'mongoose'
import connection from '../../src/api/config/connection'
import { isWebPushConfigured } from '../../src/api/utils/webPush'

export default async function health(
  _req: NextApiRequest,
  res: NextApiResponse
) {
  try {
    await connection()
    if (mongoose.connection.readyState !== 1) throw new Error('MongoDB no está lista')
    const push = isWebPushConfigured()
    if (!push) {
      return res.status(503).json({
        status: 'degraded',
        database: 'ok',
        push: 'unconfigured'
      })
    }
    return res.status(200).json({ status: 'ok', database: 'ok', push: 'ok' })
  } catch {
    return res.status(503).json({
      status: 'degraded',
      database: 'unavailable',
      push: 'unknown'
    })
  }
}
