import { useEffect, useState } from 'react'
import Head from 'next/head'
import { HydrationBoundary, QueryClientProvider } from '@tanstack/react-query'
import { Toaster } from 'react-hot-toast'
import { createQueryClient, queryClient } from '@/lib/queryClient'
import { TooltipProvider } from '@/components/atoms/tooltip'
import { applyTheme, getTheme } from '@/ui/theme'
import ClientViewport from '@/components/ClientViewport'
import useNetworkToasts from '@/hooks/useNetworkToasts'
import '../src/index.css'

export default function App({ Component, pageProps }) {
  // SSR requests must never share cached query data.
  const [appQueryClient] = useState(() =>
    typeof window === 'undefined' ? createQueryClient() : queryClient
  )
  useNetworkToasts()

  useEffect(() => {
    applyTheme(getTheme())
  }, [])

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
