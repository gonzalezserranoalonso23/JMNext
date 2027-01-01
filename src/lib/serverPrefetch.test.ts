import { afterEach, describe, expect, it, vi } from 'vitest'
import type { GetServerSidePropsContext } from 'next'
import { getDehydratedRouteState } from './serverPrefetch'

describe('getDehydratedRouteState', () => {
  afterEach(() => {
    vi.useRealTimers()
    vi.unstubAllGlobals()
  })

  it('returns without waiting indefinitely for SSR API calls', async () => {
    vi.useFakeTimers()
    const fetchMock = vi.fn(
      (_url, { signal }) =>
        new Promise((_resolve, reject) => {
          signal.addEventListener(
            'abort',
            () => reject(new DOMException('Aborted', 'AbortError')),
            { once: true }
          )
        })
    )
    vi.stubGlobal('fetch', fetchMock)
    const context = {
      req: { headers: { host: 'jm-panel.test' } },
      resolvedUrl: '/cash',
      query: {}
    } as unknown as GetServerSidePropsContext

    const state = getDehydratedRouteState(context, 'token')
    await vi.advanceTimersByTimeAsync(2_000)

    await expect(state).resolves.toBeDefined()
    expect(fetchMock).toHaveBeenCalledTimes(1)
    expect(fetchMock).toHaveBeenCalledWith(
      `http://127.0.0.1:${process.env.PORT || 3000}/api/users/me`,
      expect.objectContaining({ redirect: 'error' })
    )
  })
})
