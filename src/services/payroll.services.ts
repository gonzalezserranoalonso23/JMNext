import axios from '@/libs/axios'

export type HourType = { _id: string; type: string; amout: number }
export type PayrollUser = { _id: string; username: string; fullName?: string }
export type Payment = {
  _id: string
  user: PayrollUser | null
  periodStart?: string
  periodEnd?: string
  items?: { type_salary_hour: HourType | null; hours: number; amount: number }[]
  type_salary_hour?: HourType | null
  hours?: number
  amount: number
  status: 'pendiente' | 'pagado'
  paidAt: string
}
export type PaymentInput = {
  user: string
  periodStart: string
  periodEnd: string
  items: { type_salary_hour: string; hours: number; amount: number }[]
  paidAt: string
}
export const getHourTypes = async (): Promise<HourType[]> =>
  (await axios.get('/api/hour-types')).data

export const getPayments = async (page: number): Promise<{
  data: Payment[]; total: number; hasNextPage: boolean
}> => (await axios.get('/api/payment-history', { params: { page, limit: 20 } })).data

export const saveHourType = async (body: Omit<HourType, '_id'>, id?: string) =>
  (id ? await axios.put(`/api/hour-types/${id}`, body) : await axios.post('/api/hour-types', body)).data

export const savePayment = async (body: PaymentInput, id?: string) =>
  (id ? await axios.put(`/api/payment-history/${id}`, body) : await axios.post('/api/payment-history', body)).data

export const markPaymentPaid = async (id: string) =>
  (await axios.patch(`/api/payment-history/${id}/paid`)).data
