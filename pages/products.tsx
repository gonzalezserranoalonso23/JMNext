import Products from '@/pages/products/Products'
import ProtectedPage from '@/components/templates/ProtectedPage'
import { getProtectedServerSideProps } from '@/auth/serverAuth'
import type { ProtectedPageData } from '@/types/pageProps'

export const getServerSideProps = getProtectedServerSideProps

export default function ProductsPage(pageProps: ProtectedPageData) {
  return (
    <ProtectedPage {...pageProps}>
      <Products />
    </ProtectedPage>
  )
}
