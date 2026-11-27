import { useEffect } from 'react'
import Head from 'next/head'
import { QueryClientProvider } from '@tanstack/react-query'
import { Toaster } from 'react-hot-toast'
import { queryClient } from '@/lib/queryClient'
import { TooltipProvider } from '@/components/atoms/tooltip'
import { applyTheme, getTheme } from '@/ui/theme'
import ClientViewport from '@/components/ClientViewport'
import useNetworkToasts from '@/hooks/useNetworkToasts'
import '../src/index.css'

export default function App({ Component, pageProps }) {
  useNetworkToasts()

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
      <QueryClientProvider client={queryClient}>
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
          <Component {...pageProps} />
        </TooltipProvider>
      </QueryClientProvider>
    </>
  )
}
