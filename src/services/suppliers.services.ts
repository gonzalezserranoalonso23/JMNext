import axios from '@/libs/axios'

export interface SupplierRecord {
  _id: string
  suppliersName: string
  suppliersContact: string
  supplierPhone: string
  raiseOrder?: string
  deliverOrder?: string
  isActive?: boolean
}

export interface ScheduledSupplier
  extends Pick<
    SupplierRecord,
    '_id' | 'suppliersName' | 'suppliersContact' | 'supplierPhone' | 'raiseOrder' | 'deliverOrder'
  > {}

export interface SupplierPage {
  data: SupplierRecord[]
  page: number
  total: number
  hasNextPage: boolean
}

export interface SupplierInput {
  suppliersName?: string
  suppliersContact?: string
  supplierPhone?: string
  raiseOrder?: string
  deliverOrder?: string
  isActive?: boolean
}

interface SupplierPageParams {
  page: number
  limit: number
  search?: string
  signal?: AbortSignal
}

export interface TodaySuppliers {
  day: string
  orders: ScheduledSupplier[]
  deliveries: ScheduledSupplier[]
}

export const getTodaySuppliers = async (): Promise<TodaySuppliers> =>
  (await axios.get<TodaySuppliers>('/api/suppliers/today')).data

export const getSuppliers = async () => {
  const { data } = await axios.get<SupplierRecord[]>('/api/suppliers')
  return data
}

export const getSuppliersPage = async ({
  page,
  limit,
  search = '',
  signal
}: SupplierPageParams) => {
  const { data } = await axios.get<SupplierPage>('/api/suppliers', {
    signal,
    params: { page, limit, search }
  })
  return data
}

export const createSupplier = async (body: SupplierInput) => {
  const { data } = await axios.post<SupplierRecord>('/api/suppliers', body)
  return data
}

export const updateSupplier = async ({
  id,
  body
}: {
  id: string
  body: SupplierInput
}) => {
  const { data } = await axios.put<SupplierRecord>(`/api/suppliers/${id}`, body)
  return data
}

export const deleteSupplier = async (id: string) => {
  const { data } = await axios.delete<{ message: string }>(
    `/api/suppliers/${id}`
  )
  return data
}
