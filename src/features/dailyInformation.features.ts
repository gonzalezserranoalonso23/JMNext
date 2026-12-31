import {
  keepPreviousData,
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient
} from '@tanstack/react-query'
import type { QueryClient } from '@tanstack/react-query'
import { toast } from 'react-hot-toast'
import type {
  DailyInformationPage,
  DailyInformationRecord
} from '@/types/dailyInformation'
import {
  createDailyInformation,
  deleteDailyInformation,
  getDailyInformationDashboard,
  getDailyInformationByDate,
  getDailyInformationsPage,
  updateDailyInformation
} from '@/services/dailyInformation.services'
import { isoDay } from '@/utils/dateDisplay'

const queryKey = ['DailyInformation']
const PAGE = 20
const REFRESH_INTERVAL = 30_000
const DASHBOARD_STALE_TIME = 5 * 60_000

interface PagesCache {
  pages: DailyInformationPage[]
  pageParams: unknown[]
  [key: string]: unknown
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

const isDailyInformationRecord = (
  value: unknown
): value is DailyInformationRecord =>
  isRecord(value) &&
  typeof value._id === 'string' &&
  typeof value.date === 'string'

const isDailyInformationPage = (
  value: unknown
): value is DailyInformationPage =>
  isRecord(value) &&
  Array.isArray(value.data) &&
  value.data.every(isDailyInformationRecord) &&
  typeof value.page === 'number' &&
  typeof value.total === 'number' &&
  typeof value.hasNextPage === 'boolean'

const asPages = (current: unknown): PagesCache | null => {
  if (
    !isRecord(current) ||
    !Array.isArray(current.pages) ||
    !Array.isArray(current.pageParams)
  ) return null
  const pages = current.pages.filter(isDailyInformationPage)
  if (pages.length !== current.pages.length) return null
  return { ...current, pages, pageParams: current.pageParams }
}

const dayKey = (date: string | undefined) => [
  ...queryKey,
  'day',
  isoDay(date) || String(date || '')
]

const writeDaily = (queryClient: QueryClient, saved: DailyInformationRecord) => {
  const { _id } = saved ?? {}
  if (!_id) return
  queryClient.setQueryData(dayKey(saved.date), saved)

  for (const [key, current] of queryClient.getQueriesData<PagesCache>({
    queryKey: [...queryKey, 'pages']
  })) {
    const pages = asPages(current)
    if (!pages) continue
    let found = false
    const nextPages = pages.pages.map((page) => ({
      ...page,
      data: page.data.map((row) => {
        if (row._id !== _id) return row
        found = true
        return saved
      })
    }))
    const search = key[2] || ''
    if (!found && !search && nextPages[0]) {
      nextPages[0] = {
        ...nextPages[0],
        data: [saved, ...nextPages[0].data],
        total: (nextPages[0].total || 0) + 1
      }
    }
    queryClient.setQueryData(key, { ...current, pages: nextPages })
  }
}

const dropDaily = (queryClient: QueryClient, id: string) => {
  for (const [key, current] of queryClient.getQueriesData({ queryKey })) {
    if (
      key[1] === 'day' &&
      isDailyInformationRecord(current) &&
      current._id === id
    ) {
      queryClient.setQueryData(key, null)
    }
    const pages = asPages(current)
    if (!pages) continue
    const removed = pages.pages.some((page) =>
      (page.data || []).some((row) => row._id === id)
    )
    queryClient.setQueryData(key, {
      ...pages,
      pages: pages.pages.map((page) => ({
        ...page,
        data: page.data.filter((row) => row._id !== id),
        total: removed ? Math.max(0, (page.total || 0) - 1) : page.total
      }))
    })
  }
}

const confirmDaily = (queryClient: QueryClient) => {
  queryClient.invalidateQueries({ queryKey })
}

export const useGetDailyInformation = (date: string) =>
  useQuery({
    queryKey: dayKey(date),
    queryFn: ({ signal }) => getDailyInformationByDate(date, signal),
    enabled: Boolean(date),
    staleTime: DASHBOARD_STALE_TIME,
    refetchOnWindowFocus: false,
    refetchInterval: false
  })

export const useGetDailyInformationPages = (
  search = '',
  enabled = true,
  from = '',
  to = ''
) =>
  useInfiniteQuery({
    queryKey: [...queryKey, 'pages', search, from, to],
    queryFn: ({ pageParam, signal }) =>
      getDailyInformationsPage({
        page: pageParam,
        limit: PAGE,
        search,
        from,
        to,
        signal
      }),
    placeholderData: keepPreviousData,
    initialPageParam: 1,
    enabled,
    refetchInterval: REFRESH_INTERVAL,
    refetchIntervalInBackground: false,
    getNextPageParam: (lastPage) =>
      lastPage.hasNextPage ? lastPage.page + 1 : undefined
  })

export const useGetDailyInformationDashboard = () =>
  useQuery({
    queryKey: [...queryKey, 'dashboard'],
    queryFn: ({ signal }) => getDailyInformationDashboard(signal),
    staleTime: REFRESH_INTERVAL,
    refetchOnWindowFocus: false,
    refetchInterval: REFRESH_INTERVAL,
    refetchIntervalInBackground: false
  })

export const useCreateDailyInformation = () => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: createDailyInformation,
    onSuccess: (saved) => {
      toast.success('Información diaria creada')
      writeDaily(queryClient, saved)
      confirmDaily(queryClient)
    }
  })
}

export const useUpdateDailyInformation = () => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: updateDailyInformation,
    onSuccess: (saved) => {
      toast.success('Información diaria actualizada')
      writeDaily(queryClient, saved)
      confirmDaily(queryClient)
    }
  })
}

export const useDeleteDailyInformation = () => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: deleteDailyInformation,
    onSuccess: (_saved, id) => {
      toast.success('Información diaria eliminada')
      dropDaily(queryClient, id)
      confirmDaily(queryClient)
    }
  })
}
