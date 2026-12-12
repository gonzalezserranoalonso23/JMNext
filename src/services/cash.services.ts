import axios from '@/libs/axios'

const CASH_HISTORY_PAGE_SIZE = 100
const CASH_HISTORY_MAX_PAGES = 1000

type CashHistoryOptions = {
  from?: string
  to?: string
  page?: number
  limit?: number
  signal?: AbortSignal
}

export const getCurrentCashRegister = async () =>
  (await axios.get('/api/cash/current')).data

export const getCashHistory = async ({
  from = '',
  to = '',
  page = 1,
  limit = 20,
  signal
}: CashHistoryOptions = {}) =>
  (
    await axios.get('/api/cash/history', {
      params: { from, to, page, limit },
      signal
    })
  ).data

export const getAllCashHistory = async ({ from = '', to = '' } = {}) => {
  const rows = []
  for (let page = 1; page <= CASH_HISTORY_MAX_PAGES; page += 1) {
    const result = await getCashHistory({
      from,
      to,
      page,
      limit: CASH_HISTORY_PAGE_SIZE
    })
    rows.push(...result.data)
    if (!result.hasNextPage) return rows
    if (result.data.length === 0) {
      throw new Error('El historial de caja devolvió una página vacía inesperada')
    }
  }
  throw new Error('El historial de caja supera el máximo exportable')
}

export const deleteLatestCashRegister = async (id: string) =>
  (
    await axios.delete('/api/cash/history/latest', {
      data: { id, confirm: true }
    })
  ).data

export const openCashRegister = async (openingDenominations) =>
  (await axios.post('/api/cash/open', { openingDenominations })).data

export const closeCashRegister = async ({ id, ...body }) =>
  (await axios.post(`/api/cash/close/${id}`, body)).data

export const addCashMovement = async (body) =>
  (await axios.post('/api/cash/movements', body)).data
