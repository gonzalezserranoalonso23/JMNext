import type { NextApiRequest, NextApiResponse } from 'next'

export default function health(
  _req: NextApiRequest,
  res: NextApiResponse
) {
  return res.status(200).json({ status: 'ok' })
}
