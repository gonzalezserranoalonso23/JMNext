import axios from '@/libs/axios'
import type {
  DailyInformationDashboardData,
  DailyInformationPage,
  DailyInformationRecord
} from '@/types/dailyInformation'

export interface DailyInformationInput {
  date: string
  cashSales: number
  cardSales: number
  totalTransactions: number
}

export interface DailyInformationDeleteResult {
  message: string
}

export const getDailyInformationByDate = async (
  date: string,
  signal?: AbortSignal
) => {
  const { data } = await axios.get<DailyInformationRecord | null>(
    '/api/daily-information',
    {
    signal,
    params: { date }
    }
  )
  return data
}

export const getDailyInformationDashboard = async (signal?: AbortSignal) =>
  (
    await axios.get<DailyInformationDashboardData>(
      '/api/daily-information/dashboard',
      { signal }
    )
  ).data

export const getDailyInformationsPage = async ({
  page,
  limit,
  search = '',
  from = '',
  to = '',
  signal
}: {
  page: number
  limit: number
  search?: string
  from?: string
  to?: string
  signal?: AbortSignal
}) => {
  const { data } = await axios.get<DailyInformationPage>(
    '/api/daily-information',
    {
      signal,
      params: {
        page,
        limit,
        ...(search ? { search } : {}),
        ...(from ? { from } : {}),
        ...(to ? { to } : {})
      }
    }
  )
  return data
}

const EXPORT_LIMIT = 100
const EXPORT_CONCURRENCY = 6

export const getAllDailyInformations = async ({ from = '', to = '' } = {}) => {
  const loadPage = (page: number) =>
    getDailyInformationsPage({
      page,
      limit: EXPORT_LIMIT,
      from,
      to
    })

  const firstPage = await loadPage(1)
  const rows = [...firstPage.data]
  const pageCount = Math.ceil(firstPage.total / (firstPage.limit || EXPORT_LIMIT))
  const changed = 'Las ventas cambiaron durante la exportación. Intenta nuevamente.'
  for (let start = 2; start <= pageCount; start += EXPORT_CONCURRENCY) {
    const count = Math.min(EXPORT_CONCURRENCY, pageCount - start + 1)
    const results = await Promise.all(
      Array.from({ length: count }, (_, offset) => loadPage(start + offset))
    )
    for (const result of results) {
      if (result.total !== firstPage.total) throw new Error(changed)
      rows.push(...result.data)
    }
  }
  if (rows.length !== firstPage.total || new Set(rows.map((row) => row._id)).size !== rows.length) {
    throw new Error(changed)
  }
  return rows
}

export const createDailyInformation = async (body: DailyInformationInput) => {
  const { data } = await axios.post<DailyInformationRecord>(
    '/api/daily-information',
    body
  )
  return data
}

export const updateDailyInformation = async ({
  id,
  body
}: {
  id: string
  body: DailyInformationInput
}) => {
  const { data } = await axios.put<DailyInformationRecord>(
    `/api/daily-information/${id}`,
    body
  )
  return data
}

export const deleteDailyInformation = async (id: string) => {
  const { data } = await axios.delete<DailyInformationDeleteResult>(
    `/api/daily-information/${id}`
  )
  return data
}
