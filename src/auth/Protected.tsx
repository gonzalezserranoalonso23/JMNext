import { Navigate, useLocation } from '@/lib/router'
import { useEffect, useRef, useState } from 'react'
import type { PropsWithChildren } from 'react'
import { canVisit, sessionRole } from '@/auth/access'
import { useGetCurrentUser } from '@/features/users.features'
import { useAuthStore } from '@/store/auth'

const Protected = ({
  children,
  initialToken = '',
  initialIsAdmin
}: PropsWithChildren<{ initialToken?: string; initialIsAdmin?: boolean }>) => {
  const auth = useAuthStore((state) => state.auth)
  const setAuth = useAuthStore((state) => state.setAuth)
  const isAdmin = useAuthStore((state) => state.isAdmin)
  const { pathname } = useLocation()
  const [authHydrated, setAuthHydrated] = useState(() =>
    typeof window === 'undefined' ||
    typeof useAuthStore.persist?.hasHydrated !== 'function' ||
    useAuthStore.persist.hasHydrated()
  )
  const initialTokenPending = useRef(Boolean(initialToken))
  const effectiveAuth = auth || (initialTokenPending.current ? initialToken : '')
  const { data: me, isLoading } = useGetCurrentUser(
    Boolean(effectiveAuth) && typeof window !== 'undefined'
  )
  const effectiveIsAdmin = !auth && initialToken ? initialIsAdmin : isAdmin
  const admin = sessionRole(effectiveIsAdmin, me)

  useEffect(() => {
    const persist = useAuthStore.persist
    if (!persist) return undefined
    setAuthHydrated(persist.hasHydrated())
    return persist.onFinishHydration(() => setAuthHydrated(true))
  }, [])

  useEffect(() => {
    if (!initialTokenPending.current) return
    initialTokenPending.current = false
    if (!auth && initialToken) setAuth(initialToken)
  }, [auth, initialToken, setAuth])

  if (typeof window !== 'undefined' && !authHydrated) return null

  if (!effectiveAuth) {
    return <Navigate to="/" replace />
  }

  if (typeof admin !== 'boolean') {
    if (isLoading) return null
    if (pathname === '/home') return children
    return <Navigate to="/home" replace />
  }

  if (!canVisit(admin, pathname)) {
    return <Navigate to="/home" replace />
  }

  return children
}

export default Protected
