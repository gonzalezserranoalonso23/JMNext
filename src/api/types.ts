import type { NextApiRequest } from 'next'

export interface AuthClaims {
  id: string
  sv: string
  tv?: number
  isAdmin?: boolean
}

export type QueryValue = string | string[] | undefined

export interface ApiQuery {
  [key: string]: QueryValue
}

export interface RequestBody {
  [key: string]: unknown
}

export interface NativeRequest {
  method?: string
  url?: string
  headers: NextApiRequest['headers']
  body: RequestBody
  query: ApiQuery
  params: Record<string, string>
  user: AuthClaims
  userId: string
  isAdmin: boolean
}

export interface NativeApiRequest {
  method?: string
  url?: string
  headers: NextApiRequest['headers']
  body?: unknown
  query?: ApiQuery
}

export interface ApiResponse {
  status(statusCode: number): ApiResponse
  json(body: unknown): unknown
  end(): unknown
  setHeader(name: string, value: string | string[] | number): unknown
  redirect(statusCode: number, url: string): unknown
  headersSent: boolean
}

export type ApiController = (req: NativeRequest, res: ApiResponse) => unknown

export interface HttpError extends Error {
  status?: number
  code?: string | number
  type?: string
  location?: string
  response?: {
    status?: number
    data?: unknown
  }
}

export const isRecord = (value: unknown): value is RequestBody =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

export const asRecord = (value: unknown): RequestBody =>
  isRecord(value) ? value : {}

export const queryValue = (value: QueryValue): string =>
  Array.isArray(value) ? value[0] ?? '' : value ?? ''

export const httpError = (error: unknown): HttpError => {
  if (error instanceof Error) return error as HttpError
  return new Error(String(error)) as HttpError
}
