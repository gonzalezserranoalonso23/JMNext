import axios from '@/libs/axios'

type ProductPageParams = {
  page: number
  limit: number
  search?: string
  signal?: AbortSignal
}

export const getProductsPage = async ({
  page,
  limit,
  search = '',
  signal
}: ProductPageParams) => {
  const { data } = await axios.get('/api/products', {
    signal,
    params: { page, limit, ...(search ? { search } : {}) }
  })
  return data
}

const EXPORT_LIMIT = 100

const collectPages = async (loadPage) => {
  const rows = []
  for (let page = 1; page <= 1000; page += 1) {
    const result = await loadPage(page)
    if (Array.isArray(result)) return result
    const data = Array.isArray(result?.data) ? result.data : []
    rows.push(...data)
    if (!result?.hasNextPage || data.length === 0) break
  }
  return rows
}

export const getAllProducts = (search = '') =>
  collectPages((page) => getProductsPage({ page, limit: EXPORT_LIMIT, search }))

export const createProduct = async (body: Record<string, unknown>) => {
  const { data } = await axios.post('/api/products', body)
  return data
}

export const updateProduct = async ({
  id,
  body
}: {
  id: string
  body: Record<string, unknown>
}) => {
  const { data } = await axios.put(`/api/products/${id}`, body)
  return data
}

export const deleteProduct = async (id: string) => {
  const { data } = await axios.delete(`/api/products/${id}`)
  return data
}
