export const MAX_UNPAGINATED_RESULTS = 1000

export interface PaginationQuery {
  page?: unknown
  limit?: unknown
  search?: unknown
}

export interface Pagination {
  requested: boolean
  page: number
  limit: number
  skip: number
  error?: string
}

interface UnpaginatedResult {
  requested: false
  error?: never
  page?: never
  limit?: never
  skip?: never
}

interface InvalidPagination {
  requested: false
  error: string
  page?: never
  limit?: never
  skip?: never
}

export type PaginationResult = Pagination | UnpaginatedResult | InvalidPagination

export const getPagination = (query: PaginationQuery = {}): PaginationResult => {
  const requested =
    query.page !== undefined ||
    query.limit !== undefined ||
    query.search !== undefined
  if (!requested) return { requested: false }

  const page = Number(query.page ?? 1)
  const requestedLimit = Number(query.limit ?? 20)
  if (
    !Number.isInteger(page) ||
    page < 1 ||
    !Number.isInteger(requestedLimit) ||
    requestedLimit < 1
  ) {
    return { requested: false, error: 'page y limit deben ser enteros mayores que cero' }
  }

  const limit = Math.min(requestedLimit, 100)
  const skip = (page - 1) * limit
  if (!Number.isSafeInteger(page) || !Number.isSafeInteger(skip)) {
    return { requested: false, error: 'Número de página fuera de rango' }
  }
  return { requested: true, page, limit, skip }
}

export const assertUnpaginatedResultLimit = (
  records: unknown[],
  limit = MAX_UNPAGINATED_RESULTS
) => {
  if (records.length <= limit) return
  throw Object.assign(
    new Error(
      `El listado supera ${limit} registros. Usa los parámetros page y limit o filtra los resultados.`
    ),
    { status: 400 }
  )
}

export const escapeRegex = (value: unknown) =>
  String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

// Match vowels with and without accents.
const ACCENT_GROUPS: Record<string, string> = {
  a: 'aáàäâãAÁÀÄÂÃ',
  e: 'eéèëêEÉÈËÊ',
  i: 'iíìïîIÍÌÏÎ',
  o: 'oóòöôõOÓÒÖÔÕ',
  u: 'uúùüûUÚÙÜÛ',
  n: 'nñNÑ',
  c: 'cçCÇ'
}

export const accentInsensitiveRegex = (value: unknown) =>
  String(value)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .split('')
    .map((char) => {
      const group = ACCENT_GROUPS[char.toLowerCase()]
      if (group) return `[${group}]`
      return escapeRegex(char)
    })
    .join('')

export const createPaginatedResponse = <T>(data: T[], total: number, pagination: PaginationResult) => ({
  data,
  page: pagination.page ?? 1,
  limit: pagination.limit ?? 20,
  total,
  totalPages: Math.ceil(total / (pagination.limit ?? 20)),
  hasNextPage: (pagination.page ?? 1) * (pagination.limit ?? 20) < total
})
