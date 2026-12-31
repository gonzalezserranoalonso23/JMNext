import axios from '@/libs/axios'

type ProductPageParams = {
  page: number
  limit: number
  search?: string
  signal?: AbortSignal
}

export interface ProductRecord {
  _id: string
  productName?: string
  productDescription?: string
  purchasePrice?: number
  productPrice?: number
  productStock?: number
  minimumProductStock?: number
  isActive?: boolean
  supplier?: string | { _id?: string; suppliersName?: string; name?: string }
  category?: string | { _id?: string; categories?: string }
}
export interface ProductPage { data: ProductRecord[]; page: number; total?: number; hasNextPage?: boolean }

export const getProductsPage = async ({
  page,
  limit,
  search = '',
  signal
}: ProductPageParams): Promise<ProductPage> => {
  const { data } = await axios.get<ProductPage>('/api/products', {
    signal,
    params: { page, limit, ...(search ? { search } : {}) }
  })
  return data
}

const EXPORT_LIMIT = 100

type ExportPageResponse = { data?: ProductRecord[]; hasNextPage?: boolean } | ProductRecord[]

const collectPages = async (loadPage: (page: number) => Promise<ExportPageResponse>): Promise<ProductRecord[]> => {
  const rows: ProductRecord[] = []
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
  const { data } = await axios.post<ProductRecord>('/api/products', body)
  return data
}

export const updateProduct = async ({
  id,
  body
}: {
  id: string
  body: Record<string, unknown>
}) => {
  const { data } = await axios.put<ProductRecord>(`/api/products/${id}`, body)
  return data
}

export const deleteProduct = async (id: string) => {
  const { data } = await axios.delete<{ message: string }>(
    `/api/products/${id}`
  )
  return data
}
