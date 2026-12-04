import axios from '@/libs/axios'

export type ScheduledSupplier = {
  _id: string
  suppliersName: string
  suppliersContact?: string
  supplierPhone?: string
  raiseOrder?: string
  deliverOrder?: string
}

export const getTodaySuppliers = async (): Promise<{
  day: string; orders: ScheduledSupplier[]; deliveries: ScheduledSupplier[]
}> => (await axios.get('/api/suppliers/today')).data

export const getSuppliers = async () => {
  const { data } = await axios.get('/api/suppliers')
  return data
}

export const getSuppliersPage = async ({ page, limit, search, signal }) => {
  const { data } = await axios.get('/api/suppliers', {
    signal,
    params: { page, limit, search }
  })
  return data
}

export const createSupplier = async (body) => {
  const { data } = await axios.post('/api/suppliers', body)
  return data
}

export const updateSupplier = async ({ id, body }) => {
  const { data } = await axios.put(`/api/suppliers/${id}`, body)
  return data
}

export const deleteSupplier = async (id) => {
  const { data } = await axios.delete(`/api/suppliers/${id}`)
  return data
}
