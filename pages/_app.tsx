import { useEffect, useState } from 'react'
import Head from 'next/head'
import { useRouter } from 'next/router'
import { HydrationBoundary, QueryClientProvider, type DehydratedState } from '@tanstack/react-query'
import { Toaster } from 'react-hot-toast'
import { createQueryClient, queryClient } from '@/lib/queryClient'
import { TooltipProvider } from '@/components/atoms/tooltip'
import { applyTheme, getTheme } from '@/ui/theme'
import ClientViewport from '@/components/ClientViewport'
import useNetworkToasts from '@/hooks/useNetworkToasts'
import type { AppProps } from 'next/app'
import { startLocalPerformanceDiagnostics } from '@/lib/localPerformanceDiagnostics'
import '../src/index.css'

export default function App({ Component, pageProps }: AppProps<{ dehydratedState?: DehydratedState | null }>) {
  const router = useRouter()
  const [isNavigating, setIsNavigating] = useState(false)
  // SSR requests must never share cached query data.
  const [appQueryClient] = useState(() =>
    typeof window === 'undefined' ? createQueryClient() : queryClient
  )
  useNetworkToasts()

  useEffect(() => {
    applyTheme(getTheme())
  }, [])

  useEffect(() => {
    const start = () => setIsNavigating(true)
    const finish = () => setIsNavigating(false)
    router.events.on('routeChangeStart', start)
    router.events.on('routeChangeComplete', finish)
    router.events.on('routeChangeError', finish)
    return () => {
      router.events.off('routeChangeStart', start)
      router.events.off('routeChangeComplete', finish)
      router.events.off('routeChangeError', finish)
    }
  }, [router.events])

  useEffect(
    () => startLocalPerformanceDiagnostics(router.events),
    [router.events]
  )

  useEffect(() => {
    const splash = document.getElementById('startup-splash')
    if (!splash) return undefined

    // Keep the splash visible for the first painted frame, then let the
    // hydrated app take over without leaving a blank screen in between.
    const frame = window.requestAnimationFrame(() => {
      splash.classList.add('startup-splash--hidden')
    })
    const cleanup = window.setTimeout(() => splash.remove(), 450)

    return () => {
      window.cancelAnimationFrame(frame)
      window.clearTimeout(cleanup)
    }
  }, [])

  return (
    <>
      <Head>
        <meta
          name="viewport"
          content="width=device-width, initial-scale=1, viewport-fit=cover, interactive-widget=overlays-content"
        />
      </Head>
      <QueryClientProvider client={appQueryClient}>
        <TooltipProvider delayDuration={400} skipDelayDuration={0}>
          {isNavigating && (
            <>
              <div className="route-progress" aria-hidden="true" />
              <div className="sr-only" role="status" aria-live="polite">
                Cargando página…
              </div>
            </>
          )}
          <ClientViewport />
          <Toaster
            position="top-center"
            reverseOrder={false}
            containerStyle={{
              position: 'fixed',
              zIndex: 10000,
              top: 'calc(var(--app-nav-height) + 0.5rem)'
            }}
          />
          <HydrationBoundary state={pageProps.dehydratedState}>
            <Component {...pageProps} />
          </HydrationBoundary>
        </TooltipProvider>
      </QueryClientProvider>
    </>
  )
}
