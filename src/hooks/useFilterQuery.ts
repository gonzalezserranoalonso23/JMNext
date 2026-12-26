import { useCallback } from 'react'
import { useSearchParams } from '@/lib/router'

type SetFilterValue = (next: string) => void

// The filter lives in the query param so the view can be shared or reloaded.
const useFilterQuery = (key = 'q'): [string, SetFilterValue] => {
  const [searchParams, setSearchParams] = useSearchParams()
  const value = searchParams.get(key) || ''

  const setValue = useCallback(
    (next: string) => {
      setSearchParams(
        (prev) => {
          const params = new URLSearchParams(prev)
          if (next) params.set(key, next)
          else params.delete(key)
          return params
        },
        { replace: true }
      )
    },
    [key, setSearchParams]
  )

  return [value, setValue]
}

export default useFilterQuery
