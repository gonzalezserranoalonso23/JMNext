import { useCallback, useEffect, useRef, useState } from 'react'

interface PaginationRootRef {
  current: Element | null
}

type LoadMore = () => void | Promise<unknown>

const useIntersectionPagination = (
  loadMore: LoadMore,
  enabled = true,
  rootRef: PaginationRootRef | null = null
) => {
  const observer = useRef<IntersectionObserver | null>(null)
  const loadMoreRef = useRef(loadMore)
  const requestInFlight = useRef(false)
  const ObserverConstructor =
    typeof IntersectionObserver === 'undefined' ? undefined : IntersectionObserver
  const [supportsIntersectionObserver, setSupportsIntersectionObserver] =
    useState(false)

  useEffect(() => {
    setSupportsIntersectionObserver(Boolean(globalThis.IntersectionObserver))
  }, [])

  useEffect(() => {
    loadMoreRef.current = loadMore
  }, [loadMore])

  const sentinelRef = useCallback(
    (node: Element | null) => {
      observer.current?.disconnect()
      if (!node || !enabled || !ObserverConstructor) return

      observer.current = new ObserverConstructor(
        ([entry]) => {
          if (!entry) return
          if (entry.isIntersecting && !requestInFlight.current) {
            requestInFlight.current = true
            Promise.resolve()
              .then(() => loadMoreRef.current?.())
              .finally(() => {
                requestInFlight.current = false
              })
          }
        },
        { root: rootRef?.current || null, rootMargin: '200px 0px' }
      )
      observer.current.observe(node)
    },
    [enabled, ObserverConstructor, rootRef]
  )

  useEffect(() => {
    if (!enabled) requestInFlight.current = false
  }, [enabled])

  useEffect(() => () => observer.current?.disconnect(), [])

  return {
    sentinelRef,
    supportsIntersectionObserver
  }
}

export default useIntersectionPagination
