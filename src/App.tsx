import { useRouter } from 'next/router'
import { Toaster } from 'react-hot-toast'
import Protected from './auth/Protected'
import { appRoutes } from './auth/appRoutes'
import Login from './pages/Login'
import ProtectedLayout from '@/components/templates/ProtectedLayout'
import useNetworkToasts from './hooks/useNetworkToasts'
import useServiceWorkerUpdate from './hooks/useServiceWorkerUpdate'

const App = ({
  serverToken = '',
  serverIsAdmin
}: {
  serverToken?: string
  serverIsAdmin?: boolean
}) => {
  const router = useRouter()
  useNetworkToasts()
  useServiceWorkerUpdate()
  const route = appRoutes.find(({ path }) => path === router.pathname)
  const RouteComponent = route?.Component

  return (
    <>
      <Toaster
        position="top-center"
        reverseOrder={false}
        containerStyle={{
          position: 'fixed',
          zIndex: 10000,
          top: 'calc(var(--app-nav-height) + 0.5rem)'
        }}
      />
      {router.pathname === '/' && <Login />}
      {RouteComponent && (
        <Protected initialToken={serverToken} initialIsAdmin={serverIsAdmin}>
          <ProtectedLayout>
            <RouteComponent />
          </ProtectedLayout>
        </Protected>
      )}
      {!RouteComponent && router.pathname !== '/' && (
        <main className="flex flex-1 items-center justify-center p-6">
          <h1 className="text-2xl font-semibold">Not Found!</h1>
        </main>
      )}
    </>
  )
}

export default App
