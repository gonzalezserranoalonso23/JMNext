import { useEffect } from 'react'
import Head from 'next/head'
import { PersistQueryClientProvider } from '@tanstack/react-query-persist-client'
import { HydrationBoundary } from '@tanstack/react-query'
import { queryClient, persistOptions } from '@/lib/queryClient'
import { TooltipProvider } from '@/components/atoms/tooltip'
import { applyTheme, getTheme } from '@/ui/theme'
import ClientViewport from '@/components/ClientViewport'
import '../src/index.css'

export default function App({ Component, pageProps }) {
  useEffect(() => {
    applyTheme(getTheme())
  }, [])

  return (
    <>
      <Head>
        <meta
          name="viewport"
          content="width=device-width, initial-scale=1, viewport-fit=cover, interactive-widget=overlays-content"
        />
      </Head>
      <PersistQueryClientProvider client={queryClient} persistOptions={persistOptions}>
        <TooltipProvider delayDuration={400} skipDelayDuration={0}>
          <ClientViewport />
          <HydrationBoundary state={pageProps.dehydratedState}>
            <Component {...pageProps} />
          </HydrationBoundary>
        </TooltipProvider>
      </PersistQueryClientProvider>
    </>
  )
}
