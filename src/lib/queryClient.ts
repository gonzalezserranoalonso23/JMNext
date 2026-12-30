import { QueryClient, QueryCache, MutationCache } from '@tanstack/react-query'
import { toast } from 'react-hot-toast'
import { handleErrors, notifyError } from '@/libs/handleErrors'

interface QueryError { code?: string; name?: string; response?: { status?: number } }
const isCanceled = (error: unknown) => {
  const value = error as QueryError
  return value?.code === 'ERR_CANCELED' || value?.name === 'CanceledError'
}

export const shouldRetryQuery = (failureCount: number, error: unknown) => {
  const value = error as QueryError
  if (
    isCanceled(error) ||
    value?.code === 'ECONNABORTED' ||
    value?.code === 'ERR_NETWORK' ||
    !value?.response
  ) {
    return false
  }
  const status = value?.response?.status ?? 0
  return failureCount < 1 && (status === 408 || status >= 500)
}

const reportQueryError = (error: unknown, query: { state: { data: unknown } }) => {
  const handled = handleErrors(error)
  if (handled.ignore || handled.offline || query.state.data !== undefined)
    return
  toast.error(handled.message || 'No se pudo cargar la información', {
    id: 'query-load-error'
  })
}

export const createQueryClient = () =>
  new QueryClient({
    queryCache: new QueryCache({ onError: reportQueryError }),
    mutationCache: new MutationCache({
      onError: (error, _variables, _context, mutation) => {
        if (mutation.options.onError) return
        notifyError(error, 'No se pudo completar la operación')
      }
    }),
    defaultOptions: {
      queries: {
        staleTime: 60 * 1000,
        gcTime: 10 * 60 * 1000,
        retry: shouldRetryQuery,
        refetchOnWindowFocus: false,
        refetchOnReconnect: true
      }
    }
  })

export const queryClient = createQueryClient()

export const clearQueryCache = () => {
  queryClient.clear()
}
