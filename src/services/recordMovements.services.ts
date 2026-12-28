import axios from '@/libs/axios'

export type RecordMovement = {
  _id: string
  date: string
  type: 'entrada' | 'salida'
  amount: number
  description: string
  createdBy?: { username?: string; fullName?: string } | null
  createdAt: string
}

export type RecordMovementInput = {
  date?: string
  type: 'entrada' | 'salida'
  amount: number
  description: string
}

export const getRecordMovements = async ({ from = '', to = '', type = '', summary = false } = {}) =>
  (await axios.get('/api/record-movements', {
    params: { from, to, type, ...(summary ? { summary: '1' } : {}) }
  })).data as RecordMovement[]

export const createRecordMovement = async (body: RecordMovementInput) =>
  (await axios.post('/api/record-movements', body)).data as RecordMovement

export const updateRecordMovement = async ({ id, ...body }: RecordMovementInput & { id: string }) =>
  (await axios.put(`/api/record-movements/${id}`, body)).data as RecordMovement

export const deleteRecordMovement = async (id: string) =>
  (await axios.delete(`/api/record-movements/${id}`)).data
