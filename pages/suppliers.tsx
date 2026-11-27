import Suppliers from '@/pages/suppliers/Suppliers'
import ProtectedPage from '@/components/templates/ProtectedPage'

export default function SuppliersPage() {
  return <ProtectedPage><Suppliers /></ProtectedPage>
}
