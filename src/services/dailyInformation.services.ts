import axios from '@/libs/axios'

export const getDailyInformationByDate = async (
  date: string,
  signal?: AbortSignal
) => {
  const { data } = await axios.get('/api/daily-information', {
    signal,
    params: { date }
  })
  return data
}

export const getDailyInformationChart = async ({ from, to, signal }) => {
  const { data } = await axios.get('/api/daily-information/chart', {
    signal,
    params: { from, to }
  })
  return data
}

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
  const { data } = await axios.get('/api/daily-information', {
    signal,
    params: {
      page,
      limit,
      ...(search ? { search } : {}),
      ...(from ? { from } : {}),
      ...(to ? { to } : {})
    }
  })
  return data
}

const EXPORT_LIMIT = 100
const EXPORT_CONCURRENCY = 6

export const getAllDailyInformations = async ({ from = '', to = '' } = {}) => {
  const loadPage = (page) =>
    getDailyInformationsPage({
      page,
      limit: EXPORT_LIMIT,
      from,
      to
    })

  const firstPage = await loadPage(1)
  const rows = Array.isArray(firstPage?.data) ? [...firstPage.data] : []
  if (!firstPage?.hasNextPage) return rows

  // Fetch pages in small batches so a large history does not block on one
  // request at a time, while avoiding a burst of hundreds of serverless calls.
  let nextPage = 2
  while (nextPage <= 1000) {
    const pages = Array.from(
      { length: EXPORT_CONCURRENCY },
      (_, index) => nextPage + index
    )
    const results = await Promise.all(pages.map(loadPage))
    let hasNextPage = false
    for (const result of results) {
      const data = Array.isArray(result?.data) ? result.data : []
      rows.push(...data)
      hasNextPage ||= Boolean(result?.hasNextPage && data.length > 0)
    }
    if (!hasNextPage) break
    nextPage += EXPORT_CONCURRENCY
  }

  return rows
}

export const createDailyInformation = async (body: Record<string, unknown>) => {
  const { data } = await axios.post('/api/daily-information', body)
  return data
}

export const updateDailyInformation = async ({
  id,
  body
}: {
  id: string
  body: Record<string, unknown>
}) => {
  const { data } = await axios.put(`/api/daily-information/${id}`, body)
  return data
}

export const deleteDailyInformation = async (id: string) => {
  const { data } = await axios.delete(`/api/daily-information/${id}`)
  return data
}
