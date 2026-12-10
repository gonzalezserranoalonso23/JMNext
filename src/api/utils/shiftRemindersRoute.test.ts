import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { NextApiRequest, NextApiResponse } from 'next'

const cron = vi.hoisted(() => ({
  connection: vi.fn(),
  runShiftReminderCycle: vi.fn()
}))

vi.mock('@/api/config/connection', () => ({ default: cron.connection }))
vi.mock('@/api/utils/shiftReminder', () => ({
  runShiftReminderCycle: cron.runShiftReminderCycle
}))

import shiftReminders from '../../../pages/api/cron/shift-reminders'

const makeResponse = () => {
  const res = {
    setHeader: vi.fn(),
    status: vi.fn(),
    json: vi.fn()
  }
  res.status.mockReturnValue(res)
  return res
}

const makeRequest = (method: string, authorization?: string) =>
  ({
    method,
    headers: authorization ? { authorization } : {}
  }) as unknown as NextApiRequest

describe('/api/cron/shift-reminders', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.stubEnv('CRON_SECRET', 'cron-secret')
  })

  it('rejects requests without the cron bearer secret', async () => {
    const res = makeResponse()

    await shiftReminders(makeRequest('POST'), res as unknown as NextApiResponse)

    expect(res.status).toHaveBeenCalledWith(401)
    expect(cron.connection).not.toHaveBeenCalled()
    expect(cron.runShiftReminderCycle).not.toHaveBeenCalled()
  })

  it.each(['GET', 'POST'])(
    'runs the job only for an authorized %s',
    async (method) => {
    const res = makeResponse()
    cron.connection.mockResolvedValue(undefined)
    cron.runShiftReminderCycle.mockResolvedValue(undefined)

    await shiftReminders(
      makeRequest(method, 'Bearer cron-secret'),
      res as unknown as NextApiResponse
    )

    expect(cron.connection).toHaveBeenCalledOnce()
    expect(cron.runShiftReminderCycle).toHaveBeenCalledOnce()
    expect(res.status).toHaveBeenCalledWith(200)
    }
  )
})
