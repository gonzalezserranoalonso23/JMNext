import Products from '@/pages/products/Products'
import ProtectedPage from '@/components/templates/ProtectedPage'
import { getProtectedServerSideProps } from '@/auth/serverAuth'

export const getServerSideProps = getProtectedServerSideProps

export default function ProductsPage(pageProps) {
  return (
    <ProtectedPage {...pageProps}>
      <Products />
    </ProtectedPage>
  )
}
