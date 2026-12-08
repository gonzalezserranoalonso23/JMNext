import type { PropsWithChildren } from 'react'
import Protected from '@/auth/Protected'
import ProtectedLayout from '@/components/templates/ProtectedLayout'

type ProtectedPageProps = PropsWithChildren<{
  serverToken?: string
  serverIsAdmin?: boolean
}>

const ProtectedPage = ({ children, serverToken, serverIsAdmin }: ProtectedPageProps) => (
  <Protected initialToken={serverToken} initialIsAdmin={serverIsAdmin}>
    <ProtectedLayout>{children}</ProtectedLayout>
  </Protected>
)

export default ProtectedPage
