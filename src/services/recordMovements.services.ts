import axios from '@/libs/axios'

export interface RecordMovement {
  _id: string
  date: string
  type: 'entrada' | 'salida'
  amount: number
  description: string
  createdBy?: { username?: string; fullName?: string } | null
  createdAt: string
}

export interface RecordMovementInput {
  date?: string
  type: 'entrada' | 'salida'
  amount: number
  description: string
}

export interface RecordMovementSummary {
  balance: number
}

export interface RecordMovementQuery {
  from?: string
  to?: string
  type?: RecordMovement['type'] | ''
}

interface MovementReportPage {
  data: RecordMovement[]
  nextCursor: string | null
  totals?: { entries: number; exits: number }
}

export const getMovementReport = async (
  filters: RecordMovementQuery, cursor: string, signal: AbortSignal
) => {
  const { data } = await axios.get<MovementReportPage>('/api/record-movements', {
    params: { ...filters, report: 1, cursor: cursor || undefined, limit: 20 },
    signal
  })
  return data
}

export const getRecordMovements = async ({
  from = '',
  to = '',
  type = ''
}: RecordMovementQuery = {}) => {
  const { data } = await axios.get<RecordMovement[]>('/api/record-movements', {
    params: {
      ...(from ? { from } : {}),
      ...(to ? { to } : {}),
      ...(type ? { type } : {})
    }
  })
  return data
}

export const getRecordMovementSummary = async () => {
  const { data } = await axios.get<RecordMovementSummary>(
    '/api/record-movements',
    { params: { summary: '1' } }
  )
  return data
}

export const createRecordMovement = async (body: RecordMovementInput) => {
  const { data } = await axios.post<RecordMovement>(
    '/api/record-movements',
    body
  )
  return data
}

export const updateRecordMovement = async ({
  id,
  ...body
}: RecordMovementInput & { id: string }) => {
  const { data } = await axios.put<RecordMovement>(
    `/api/record-movements/${id}`,
    body
  )
  return data
}

export const deleteRecordMovement = async (id: string) => {
  const { data } = await axios.delete<{ message: string }>(
    `/api/record-movements/${id}`
  )
  return data
}
