import { Navigate, useLocation } from '@/lib/router'
import { useEffect, useRef } from 'react'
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
  const initialTokenPending = useRef(Boolean(initialToken))
  const effectiveAuth = auth || (initialTokenPending.current ? initialToken : '')
  const { data: me, isLoading } = useGetCurrentUser(
    Boolean(effectiveAuth) && typeof window !== 'undefined'
  )
  const effectiveIsAdmin = !auth && initialToken ? initialIsAdmin : isAdmin
  const admin = sessionRole(effectiveIsAdmin, me)

  useEffect(() => {
    if (!initialTokenPending.current) return
    initialTokenPending.current = false
    if (!auth && initialToken) setAuth(initialToken)
  }, [auth, initialToken, setAuth])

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
