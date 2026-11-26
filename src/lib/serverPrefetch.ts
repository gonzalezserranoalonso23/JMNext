import type { GetServerSidePropsContext } from 'next'
import { QueryClient, dehydrate } from '@tanstack/react-query'

type ServerQueryContext = GetServerSidePropsContext

const getOrigin = (context: ServerQueryContext) => {
  const forwardedProto = context.req.headers['x-forwarded-proto']
  const protocol = Array.isArray(forwardedProto)
    ? forwardedProto[0]
    : forwardedProto || 'http'
  const host = context.req.headers.host
  return `${protocol}://${host}`
}

const getJson = async <T>(
  context: ServerQueryContext,
  token: string,
  path: string
): Promise<T> => {
  const response = await fetch(`${getOrigin(context)}${path}`, {
    headers: { Authorization: `Bearer ${token}` }
  })
  if (!response.ok) throw new Error(`SSR query failed: ${response.status}`)
  return response.json() as Promise<T>
}

const prefetch = async (
  queryClient: QueryClient,
  queryKey: readonly unknown[],
  queryFn: () => Promise<unknown>
) => {
  try {
    await queryClient.prefetchQuery({ queryKey, queryFn, staleTime: 60_000 })
  } catch {
    // SSR must remain usable when a secondary query is temporarily unavailable.
  }
}

const prefetchInfinite = async (
  queryClient: QueryClient,
  queryKey: readonly unknown[],
  queryFn: () => Promise<unknown>
) => {
  try {
    await queryClient.prefetchInfiniteQuery({
      queryKey,
      queryFn: () => queryFn(),
      initialPageParam: 1,
      getNextPageParam: (lastPage: any) =>
        lastPage?.hasNextPage ? (lastPage.page || 1) + 1 : undefined,
      staleTime: 60_000
    })
  } catch {
    // The browser will retry the query after hydration if necessary.
  }
}

export const getDehydratedRouteState = async (
  context: ServerQueryContext,
  token: string
) => {
  const queryClient = new QueryClient()
  const route = context.resolvedUrl.split('?')[0]

  await prefetch(queryClient, ['users', 'me'], () =>
    getJson(context, token, '/api/users/me')
  )

  if (route === '/home' || route === '/todolist') {
    await prefetchInfinite(queryClient, ['pendingTasks'], () =>
      getJson(context, token, '/api/tasks/pending?page=1&limit=20')
    )
  }

  if (route === '/products') {
    await Promise.all([
      prefetchInfinite(queryClient, ['Products', 'pages', ''], () =>
        getJson(context, token, '/api/products?page=1&limit=20')
      ),
      prefetch(queryClient, ['Categories'], () =>
        getJson(context, token, '/api/categories')
      ),
      prefetch(queryClient, ['Suppliers'], () =>
        getJson(context, token, '/api/suppliers')
      )
    ])
  }

  if (route === '/suppliers') {
    await prefetchInfinite(queryClient, ['Suppliers', 'pages', ''], () =>
      getJson(context, token, '/api/suppliers?page=1&limit=20')
    )
  }

  if (route === '/users') {
    await prefetchInfinite(queryClient, ['users', 'pages', ''], () =>
      getJson(context, token, '/api/users?page=1&limit=20')
    )
  }

  if (route === '/attendance') {
    await prefetchInfinite(queryClient, ['Attendance', 'me', '', ''], () =>
      getJson(context, token, '/api/attendance/me?page=1&limit=10')
    )
  }

  return dehydrate(queryClient)
}
