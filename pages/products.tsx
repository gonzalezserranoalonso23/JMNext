import Products from '@/pages/products/Products'
import ProtectedPage from '@/components/templates/ProtectedPage'

export default function ProductsPage() {
  return (
    <ProtectedPage>
      <Products />
    </ProtectedPage>
  )
}
