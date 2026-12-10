import { timingSafeEqual } from 'node:crypto'
import type { NextApiRequest, NextApiResponse } from 'next'
import connection from '@/api/config/connection'
import { runShiftReminderCycle } from '@/api/utils/shiftReminder'

const authorized = (authorization: string | string[] | undefined) => {
  const secret = process.env.CRON_SECRET
  const header = Array.isArray(authorization) ? authorization[0] : authorization
  if (!secret || !header?.startsWith('Bearer ')) return false

  const supplied = Buffer.from(header.slice('Bearer '.length))
  const expected = Buffer.from(secret)
  return (
    supplied.length === expected.length && timingSafeEqual(supplied, expected)
  )
}

export default async function shiftReminders(
  req: NextApiRequest,
  res: NextApiResponse
) {
  res.setHeader('Cache-Control', 'no-store')
  if (req.method !== 'GET' && req.method !== 'POST') {
    res.setHeader('Allow', 'GET, POST')
    return res.status(405).json({ message: 'Método no permitido' })
  }
  if (!process.env.CRON_SECRET) {
    return res.status(503).json({
      message: 'El servicio de tareas programadas no está configurado'
    })
  }
  if (!authorized(req.headers.authorization)) {
    return res.status(401).json({ message: 'No autorizado' })
  }

  try {
    await connection()
    await runShiftReminderCycle()
    return res.status(200).json({ status: 'ok' })
  } catch (error) {
    console.error('Falló el ciclo programado de turnos:', error)
    return res.status(500).json({ message: 'No se pudo completar el ciclo' })
  }
}
