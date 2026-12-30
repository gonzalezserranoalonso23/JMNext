import axios from '@/libs/axios'

export type ScheduledSupplier = {
  _id: string
  suppliersName: string
  suppliersContact?: string
  supplierPhone?: string
  raiseOrder?: string
  deliverOrder?: string
}

type SupplierPayload = Record<string, unknown>
type SupplierPageParams = { page: number; limit: number; search?: string; signal?: AbortSignal }

export const getTodaySuppliers = async (): Promise<{
  day: string; orders: ScheduledSupplier[]; deliveries: ScheduledSupplier[]
}> => (await axios.get('/api/suppliers/today')).data

export const getSuppliers = async () => {
  const { data } = await axios.get('/api/suppliers')
  return data
}

export const getSuppliersPage = async ({ page, limit, search = '', signal }: SupplierPageParams) => {
  const { data } = await axios.get('/api/suppliers', {
    signal,
    params: { page, limit, search }
  })
  return data
}

export const createSupplier = async (body: SupplierPayload) => {
  const { data } = await axios.post('/api/suppliers', body)
  return data
}

export const updateSupplier = async ({ id, body }: { id: string; body: SupplierPayload }) => {
  const { data } = await axios.put(`/api/suppliers/${id}`, body)
  return data
}

export const deleteSupplier = async (id: string) => {
  const { data } = await axios.delete(`/api/suppliers/${id}`)
  return data
}
