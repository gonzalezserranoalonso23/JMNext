import { logError } from '../utils/logError'
import type { ApiResponse, HttpError, RequestBody } from '../types'

const PUBLIC_FIELDS = [
  'availableStock',
  'requestedQuantity',
  'productName',
  'failedAt'
] as const

const STATUS_MESSAGES: Record<number, string> = {
  400: 'La solicitud no es válida',
  401: 'Token inválido o expirado',
  403: 'No tienes permiso para esta acción',
  404: 'No se encontró lo que buscabas',
  409: 'Esa acción entra en conflicto con datos que ya existen',
  413: 'La solicitud es demasiado grande',
  429: 'Demasiados intentos. Espera un momento.'
}

interface ValidationError extends HttpError {
  errors?: Record<string, { message?: string }>
}

const asHttpError = (value: unknown): HttpError | null =>
  value instanceof Error ? value as HttpError : null

const withPublicFields = (source: HttpError | RequestBody, target: RequestBody) => {
  const fields = source as RequestBody
  for (const field of PUBLIC_FIELDS) {
    if (fields[field] !== undefined) target[field] = fields[field]
  }
  return target
}

export const normalizeError = (value: unknown): RequestBody & {
  status: number
  message: string
  redirect?: boolean
  location?: string
} => {
  const err = asHttpError(value)
  if (!err) return { status: 500, message: 'Error del servidor' }
  const status = err.status ?? 500

  if (status >= 300 && status < 400) {
    return {
      status,
      message: err.message || 'El recurso se movió',
      location: err.location,
      redirect: Boolean(err.location)
    }
  }

  if (
    err.type === 'entity.parse.failed' ||
    err.type === 'entity.too.large' ||
    (err instanceof SyntaxError && err.status === 400)
  ) {
    const tooLarge = err.type === 'entity.too.large' || status === 413
    return {
      status: tooLarge ? 413 : 400,
      message: tooLarge
        ? STATUS_MESSAGES[413]
        : 'El cuerpo de la solicitud no es JSON válido'
    }
  }

  if (err.name === 'ValidationError') {
    const message =
      Object.values((err as ValidationError).errors || {})
        .map((item) => item.message)
        .filter((message): message is string => Boolean(message))
        .join(', ') || STATUS_MESSAGES[400]
    return { status: 400, message }
  }

  if (err.name === 'CastError') {
    return { status: 400, message: 'Identificador o dato con formato inválido' }
  }

  if (err.code === 11000) {
    return { status: 409, message: STATUS_MESSAGES[409] }
  }

  if (status === 413) {
    return { status: 413, message: STATUS_MESSAGES[413] }
  }

  if (Number.isInteger(status) && status >= 400 && status < 600) {
    return withPublicFields(err, {
      status,
      message:
        err.message || STATUS_MESSAGES[status] || 'Error del servidor'
    }) as RequestBody & { status: number; message: string }
  }

  return { status: 500, message: 'Error del servidor' }
}

export const publicFailure = (
  res: ApiResponse,
  status: number,
  message: string,
  error: unknown
) => {
  if (status >= 500) logError('api.failure', error)
  return res.status(status).json({ message })
}

export const handleErrors = (
  err: unknown,
  _req: unknown,
  res: ApiResponse,
  next: (error: unknown) => void
) => {
  if (res.headersSent) return next(err)

  const normalized = normalizeError(err)
  if (normalized.redirect && normalized.location) {
    return res.redirect(normalized.status, normalized.location)
  }

  const payload = withPublicFields(normalized, {
    message: normalized.message,
    status: normalized.status
  })

  if (process.env.NODE_ENV === 'development' && normalized.status >= 500) {
    payload.error = err instanceof Error ? err.message : String(err)
  }

  return res.status(normalized.status).json(payload)
}
