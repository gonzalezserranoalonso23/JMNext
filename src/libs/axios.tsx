import axios, { type AxiosError, type InternalAxiosRequestConfig } from 'axios'
import { isTokenExpired, useAuthStore } from '@/store/auth'
import { handleErrors } from '@/libs/handleErrors'

// On macOS a connection to a stopped server can hang forever.
// This deadline aborts the request even when the browser does not time out.
const REQUEST_TIMEOUT = 6000

interface DeadlineConfig extends InternalAxiosRequestConfig {
  timedOut?: boolean
  clearDeadline?: () => void
}

interface HandledAxiosError extends AxiosError {
  config?: DeadlineConfig
  handled?: ReturnType<typeof handleErrors>
}

const authApi = axios.create({
  // Los servicios ya incluyen el prefijo /api en cada endpoint.
  baseURL: '',
  withCredentials: true,
  timeout: REQUEST_TIMEOUT
})

const startDeadline = (config: DeadlineConfig): DeadlineConfig => {
  const timeout = config.timeout ?? REQUEST_TIMEOUT
  const controller = new AbortController()
  const timer = setTimeout(() => {
    config.timedOut = true
    controller.abort()
  }, timeout)
  const upstream = config.signal
  if (upstream) {
    if (upstream.aborted) controller.abort()
    else if (typeof upstream.addEventListener === 'function') {
      upstream.addEventListener('abort', () => controller.abort(), {
        once: true
      })
    }
  }
  config.timeout = timeout
  config.signal = controller.signal
  config.clearDeadline = () => clearTimeout(timer)
  return config
}

authApi.interceptors.request.use((config) => {
  const { auth: token, logOut } = useAuthStore.getState()

  if (token && isTokenExpired(token)) {
    logOut()
    if (typeof window !== 'undefined' && window.location.pathname !== '/') {
      window.location.assign('/')
    }
    return Promise.reject(new axios.CanceledError('Token expirado'))
  }

  if (config.headers) config.headers.set('Authorization', token ? `Bearer ${token}` : '')

  return startDeadline(config)
})

authApi.interceptors.response.use(
  (response) => {
    const clearDeadline = (response.config as DeadlineConfig).clearDeadline
    if (clearDeadline) clearDeadline()
    return response
  },
  (error: HandledAxiosError) => {
    error.config?.clearDeadline?.()
    if (error.config?.timedOut) error.code = 'ECONNABORTED'
    const handled = handleErrors(error)
    error.handled = handled
    if (handled.logout) {
      const { logOut } = useAuthStore.getState()
      logOut()
      if (typeof window !== 'undefined' && window.location.pathname !== '/') {
        window.location.assign('/')
      }
    }
    if (handled.redirectTo && typeof window !== 'undefined') {
      window.location.assign(handled.redirectTo)
    }
    return Promise.reject(error)
  }
)

export default authApi
