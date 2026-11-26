// One Next.js serverless function handles every endpoint under /api/*.
// Express is only used as an adapter for the existing controllers; it never
// opens a port or runs as a separate long-lived backend process.
import app from '../../src/api/app'
import connection from '../../src/api/config/connection'
import type { NextApiRequest, NextApiResponse } from 'next'

type DatabaseRuntime = typeof globalThis & {
  jmDatabasePromise?: Promise<void>
}

const runtime = globalThis as DatabaseRuntime

export const config = {
  api: {
    bodyParser: false,
    externalResolver: true
  },
  maxDuration: 15
}

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  const pathname = req.url?.split('?')[0]

  if (pathname === '/api/health') {
    return res.status(200).json({ status: 'ok' })
  }

  try {
    runtime.jmDatabasePromise ||= connection().catch((error) => {
      runtime.jmDatabasePromise = undefined
      throw error
    })
    await runtime.jmDatabasePromise
    return app(req, res)
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error)
    console.error('API database connection failed:', message)
    return res.status(503).json({
      message: 'La base de datos no está disponible',
      code: 'DATABASE_UNAVAILABLE'
    })
  }
}
