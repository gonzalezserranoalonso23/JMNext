import {
  InfiniteQueryObserver,
  QueryClient,
  QueryObserver
} from '@tanstack/react-query'
import type {
  InfiniteData,
  QueryKey,
  UseInfiniteQueryResult,
  UseQueryResult
} from '@tanstack/react-query'

export const successfulQueryResult = <TData,>(
  data: TData
): UseQueryResult<TData, Error> => {
  const client = new QueryClient()
  const queryKey = ['test-query-result']
  client.setQueryData(queryKey, data)
  const observer = new QueryObserver<TData, Error>(client, {
    queryKey,
    queryFn: async () => data,
    enabled: false,
    staleTime: Infinity
  })
  return observer.getCurrentResult()
}

export const successfulInfiniteQueryResult = <TPage,>(
  pages: TPage[],
  pageParams: unknown[] = [1]
): UseInfiniteQueryResult<InfiniteData<TPage>, Error> => {
  const client = new QueryClient()
  const queryKey: QueryKey = ['test-infinite-query-result']
  client.setQueryData<InfiniteData<TPage>>(queryKey, { pages, pageParams })
  const queryFn = async (): Promise<TPage> => {
    const page = pages[0]
    if (page === undefined) throw new Error('A test page is required')
    return page
  }
  const observer = new InfiniteQueryObserver(client, {
    queryKey,
    queryFn,
    initialPageParam: 1,
    getNextPageParam: () => undefined,
    enabled: false,
    staleTime: Infinity
  })
  const result: UseInfiniteQueryResult<InfiniteData<TPage>, Error> =
    observer.getCurrentResult()
  return result
}
