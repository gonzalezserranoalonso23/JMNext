import type { PropsWithChildren } from 'react'
import Protected from '@/auth/Protected'
import ProtectedLayout from '@/components/templates/ProtectedLayout'

const ProtectedPage = ({ children }: PropsWithChildren) => (
  <Protected>
    <ProtectedLayout>{children}</ProtectedLayout>
  </Protected>
)

export default ProtectedPage
