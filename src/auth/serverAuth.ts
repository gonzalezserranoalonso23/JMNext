import type { GetServerSidePropsContext, GetServerSidePropsResult } from 'next'
import jwt from 'jsonwebtoken'
import { getDehydratedRouteState } from '@/lib/serverPrefetch'

import connection from '@/api/config/connection'
import { RELEASE_VERSION } from '@/api/config/release'
import User from '@/api/models/users.model'
import type { AuthClaims } from '@/api/types'

const AUTH_COOKIES = ['jm-auth', 'jm-auth-backup']

const readCookie = (header = '') => {
  for (const cookieName of AUTH_COOKIES) {
    const item = header
      .split(';')
      .map((value) => value.trim())
      .find((value) => value.startsWith(`${cookieName}=`))
    if (item) return decodeURIComponent(item.slice(cookieName.length + 1))
  }
  return ''
}

const readSession = async (context: GetServerSidePropsContext) => {
  const secret = process.env.SECURITY_JM
  if (!secret) return null
  try {
    const token = readCookie(context.req.headers.cookie)
    if (!token) return null
    const claims = jwt.verify(token, secret, { algorithms: ['HS256'] }) as AuthClaims
    if (!claims.id || claims.sv !== RELEASE_VERSION) return null
    await connection()
    const user = await User.findAuthState(claims.id)
    if (!user || (user.tokenVersion ?? 0) !== (claims.tv ?? 0)) return null
    return { token, isAdmin: user.isAdmin === true }
  } catch {
    return null
  }
}

export const getProtectedServerSideProps = async (
  context: GetServerSidePropsContext
): Promise<GetServerSidePropsResult<{
  serverToken: string
  serverIsAdmin: boolean
  dehydratedState: unknown
}>> => {
  context.res.setHeader('Cache-Control', 'private, no-store')
  const session = await readSession(context)
  if (!session) {
    // The browser may still have a valid session in localStorage. Redirecting
    // here would send `/home` to `/`, where the client immediately sends it
    // back to `/home`, creating a replaceState loop (and a blank screen).
    // Protected performs the authoritative client-side redirect when there is
    // no session, while a session cookie still enables SSR prefetching below.
    return {
      props: {
        serverToken: '',
        serverIsAdmin: false,
        dehydratedState: null
      }
    }
  }
  const { token: serverToken, isAdmin: serverIsAdmin } = session
  // A PWA launch should receive the app shell immediately. Waiting for all
  // dashboard prefetches here makes a cold serverless start block navigation;
  // the hydrated client loads those queries in parallel afterward.
  const isPwaLaunch = context.query.source === 'pwa'
  const dehydratedState = isPwaLaunch
    ? null
    : await getDehydratedRouteState(context, serverToken, serverIsAdmin)
  return {
    props: { serverToken, serverIsAdmin, dehydratedState }
  }
}
