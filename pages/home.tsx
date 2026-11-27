import Home from '@/pages/home/Home'
import ProtectedPage from '@/components/templates/ProtectedPage'

export default function HomePage() {
  return (
    <ProtectedPage>
      <Home />
    </ProtectedPage>
  )
}
