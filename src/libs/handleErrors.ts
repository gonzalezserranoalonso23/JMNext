import { toast } from 'react-hot-toast'

interface HandledError {
  message: string
  status: number
  ignore?: boolean
  offline?: boolean
  logout?: boolean
  redirectTo?: string | null
}

const STATUS_MESSAGES: Record<number, string> = {
  400: 'La solicitud no es válida',
  401: 'Sesión vencida. Vuelve a entrar.',
  403: 'No tienes permiso para esta acción',
  404: 'No se encontró lo que buscabas',
  408: 'La solicitud tardó demasiado. Intenta de nuevo.',
  409: 'Esa acción entra en conflicto con datos que ya existen',
  413: 'La solicitud es demasiado grande',
  429: 'Demasiados intentos. Espera un momento.',
  500: 'Error del servidor. Intenta de nuevo.',
  502: 'El servidor no está disponible',
  503: 'El servidor no está disponible',
  504: 'El servidor tardó demasiado en responder'
}

const serverMessage = (data: unknown): string => {
  if (!data) return ''
  if (typeof data === 'string') return data
  return typeof data === 'object' && data !== null && 'message' in data && typeof data.message === 'string' ? data.message : ''
}

const safeRedirect = (location: unknown): string | null => {
  if (typeof location !== 'string' || !location) return null
  if (location.startsWith('/') && !location.startsWith('//')) return location
  try {
    const url = new URL(location)
    if (url.protocol === 'http:' || url.protocol === 'https:') return url.href
  } catch {
    return null
  }
  return null
}

const isOffline = () =>
  typeof navigator !== 'undefined' && navigator.onLine === false

// Classify any request failure: offline, 3xx, 4xx, and 5xx.
export const handleErrors = (error: unknown): HandledError => {
  const failure = (error ?? {}) as {
    code?: string
    name?: string
    response?: { status?: number; data?: unknown; headers?: { location?: unknown } }
  }
  if (failure.code === 'ERR_CANCELED' || failure.name === 'CanceledError') {
    return { message: '', status: 0, ignore: true }
  }

  if (
    isOffline() ||
    failure.code === 'ERR_NETWORK' ||
    failure.code === 'ECONNABORTED'
  ) {
    return {
      message: isOffline()
        ? 'Sin conexión a internet'
        : 'No se pudo conectar con el servidor',
      status: 0,
      offline: isOffline()
    }
  }

  const status = failure.response?.status || 0
  const data = failure.response?.data
  const messageFromServer = serverMessage(data)
  const location = failure.response?.headers?.location

  if (status >= 300 && status < 400) {
    return {
      message: 'El recurso se movió',
      status,
      redirectTo: safeRedirect(location)
    }
  }

  if (messageFromServer) {
    return {
      message: messageFromServer,
      status,
      logout: status === 401
    }
  }

  if (status >= 500) {
    return { message: STATUS_MESSAGES[status] || STATUS_MESSAGES[500], status }
  }

  return {
    message: STATUS_MESSAGES[status] || 'No se pudo completar la acción',
    status,
    logout: status === 401
  }
}

// The text the person sees. The fallback only covers a 400 or 409 without a message.
export const errorMessage = (error: unknown, fallback?: string) => {
  const value = error as { handled?: HandledError; response?: { data?: unknown } }
  const handled = value?.handled ?? handleErrors(error)
  if (handled.ignore) return ''
  if (!value?.response) return handled.message
  if (serverMessage(value.response.data)) {
    return serverMessage(value.response.data)
  }
  if (handled.status === 400 || handled.status === 409) {
    return fallback || handled.message
  }
  return handled.message || fallback || ''
}

export const notifyError = (error: unknown, fallback?: string) => {
  const value = error as { handled?: HandledError }
  const handled = value?.handled ?? handleErrors(error)
  if (handled.ignore) return
  const message = errorMessage(error, fallback)
  if (!message) return
  if (handled.offline) {
    toast.error(message, { id: 'network-offline', duration: Infinity })
    return
  }
  toast.error(message)
}
