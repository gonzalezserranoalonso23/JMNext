import type { GetServerSidePropsContext } from 'next'
import { QueryClient, dehydrate } from '@tanstack/react-query'
import { addCalendarDays, todayMexicoCity } from '@/utils/dateDisplay'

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
  token: string,
  isAdmin = false
) => {
  const queryClient = new QueryClient()
  const route = context.resolvedUrl.split('?')[0]

  await prefetch(queryClient, ['users', 'me'], () =>
    getJson(context, token, '/api/users/me')
  )

  if (route === '/home') {
    const tasks = !isAdmin
      ? prefetchInfinite(queryClient, ['pendingTasks'], () =>
          getJson(context, token, '/api/tasks/pending?page=1&limit=20')
        )
      : Promise.resolve()
    const suppliers = prefetch(queryClient, ['Suppliers', 'today'], () =>
      getJson(context, token, '/api/suppliers/today')
    )
    const dashboard = isAdmin
      ? (async () => {
          try {
            const page = await getJson<any>(
              context,
              token,
              '/api/daily-information?page=1&limit=100'
            )
            const records = Array.isArray(page?.data) ? page.data : []
            queryClient.setQueryData(['DailyInformation', 'historical'], records)
            const latest = records
              .map((record) => String(record?.date || '').slice(0, 10))
              .filter(Boolean)
              .sort()
              .at(-1) || ''
            if (latest) {
              const from = addCalendarDays(latest, -6)
              await prefetch(
                queryClient,
                ['DailyInformation', 'chart', from, latest],
                () =>
                  getJson(
                    context,
                    token,
                    `/api/daily-information/chart?from=${from}&to=${latest}`
                  )
              )
            }
          } catch {
            // Dashboard queries can retry in the browser when SSR data is unavailable.
          }
        })()
      : Promise.resolve()
    await Promise.all([tasks, suppliers, dashboard])
  }

  if (route === '/todolist') {
    await Promise.all([
      prefetchInfinite(queryClient, ['pendingTasks'], () =>
        getJson(context, token, '/api/tasks/pending?page=1&limit=20')
      ),
      prefetchInfinite(queryClient, ['completedTasks'], () =>
        getJson(context, token, '/api/tasks/completed?page=1&limit=20')
      ),
      prefetch(queryClient, ['Users', 'assignable'], () =>
        getJson(context, token, '/api/users/assignable')
      )
    ])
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
    const today = todayMexicoCity()
    await Promise.all([
      prefetchInfinite(queryClient, ['Attendance', 'me', '', ''], () =>
        getJson(context, token, '/api/attendance/me?page=1&limit=10')
      ),
      prefetch(queryClient, ['Attendance', 'day', today], () =>
        getJson(context, token, `/api/attendance?date=${today}`)
      )
    ])
  }

  if (route === '/daily-information' || route === '/reports') {
    await prefetchInfinite(
      queryClient,
      ['DailyInformation', 'pages', '', '', ''],
      () =>
        getJson(
          context,
          token,
          '/api/daily-information?page=1&limit=20'
        )
    )
  }

  if (route === '/hour-types' || route === '/payment-history') {
    const requests = [
      prefetch(queryClient, ['payroll', 'types'], () =>
        getJson(context, token, '/api/hour-types')
      )
    ]
    if (route === '/payment-history') {
      requests.push(
        prefetch(queryClient, ['payroll', 'users'], () =>
          getJson(context, token, '/api/users/assignable')
        ),
        prefetch(queryClient, ['payroll', 'payments', 1], () =>
          getJson(context, token, '/api/payment-history?page=1&limit=20')
        )
      )
    }
    await Promise.all(requests)
  }

  if (route === '/cash') {
    await prefetch(queryClient, ['CashRegister', 'current'], () =>
      getJson(context, token, '/api/cash/current')
    )
  }

  if (route === '/cash-history') {
    await prefetch(queryClient, ['CashRegister', 'history', '', ''], () =>
      getJson(context, token, '/api/cash/history')
    )
  }

  return dehydrate(queryClient)
}
