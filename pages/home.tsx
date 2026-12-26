import Home from '@/pages/home/Home'
import ProtectedPage from '@/components/templates/ProtectedPage'
import { getProtectedServerSideProps } from '@/auth/serverAuth'
import type { ProtectedPageData } from '@/types/pageProps'

export const getServerSideProps = getProtectedServerSideProps

export default function HomePage(pageProps: ProtectedPageData) {
  return (
    <ProtectedPage {...pageProps}>
      <Home />
    </ProtectedPage>
  )
}
