import axios from '@/libs/axios'

export interface HourType { _id: string; type: string; amout: number }
export interface PayrollUser { _id: string; username: string; fullName?: string }
export interface Payment {
  _id: string
  user: PayrollUser | null
  periodStart?: string
  periodEnd?: string
  items?: { type_salary_hour: HourType | null; hours: number; amount: number }[]
  type_salary_hour?: HourType | null
  hours?: number
  amount: number
  status: 'pendiente' | 'pagado'
  registeredAt?: string
  paidAt?: string
}
export interface PaymentInput {
  user: string
  periodStart: string
  periodEnd: string
  items: { type_salary_hour: string; hours: number; amount: number }[]
}
export const getHourTypes = async (): Promise<HourType[]> =>
  (await axios.get<HourType[]>('/api/hour-types')).data

export interface PaymentPage {
  data: Payment[]
  total: number
  hasNextPage: boolean
}

type PersonalPayment = Pick<Payment, '_id' | 'periodStart' | 'periodEnd' | 'amount' | 'registeredAt' | 'paidAt' | 'status'>

export const getMyPayments = async (page: number, signal: AbortSignal) =>
  (await axios.get<{ data: PersonalPayment[]; hasNextPage: boolean }>(
    '/api/users/me/payments', { params: { page }, signal }
  )).data

export const getPayments = async (page: number): Promise<PaymentPage> =>
  (
    await axios.get<PaymentPage>('/api/payment-history', {
      params: { page, limit: 20 }
    })
  ).data

export const saveHourType = async (
  body: Omit<HourType, '_id'>,
  id?: string
): Promise<HourType> =>
  (
    id
      ? await axios.put<HourType>(`/api/hour-types/${id}`, body)
      : await axios.post<HourType>('/api/hour-types', body)
  ).data

export const savePayment = async (
  body: PaymentInput,
  id?: string
): Promise<Payment> =>
  (
    id
      ? await axios.put<Payment>(`/api/payment-history/${id}`, body)
      : await axios.post<Payment>('/api/payment-history', body)
  ).data

export const markPaymentPaid = async (id: string) =>
  (await axios.patch<Payment>(`/api/payment-history/${id}/paid`)).data

export const deletePayment = async (id: string): Promise<void> => {
  await axios.delete<void>(`/api/payment-history/${id}`)
}
