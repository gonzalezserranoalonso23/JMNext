import type { GetServerSidePropsContext, GetServerSidePropsResult } from 'next'
import jwt from 'jsonwebtoken'
import { getDehydratedRouteState } from '@/lib/serverPrefetch'

const AUTH_COOKIES = ['jm-auth', 'jm-auth-backup']

type SessionClaims = { isAdmin?: boolean }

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

export const getServerToken = (context: GetServerSidePropsContext) => {
  const token = readCookie(context.req.headers.cookie)
  if (!token || !process.env.SECURITY_JM) return ''
  try {
    jwt.verify(token, process.env.SECURITY_JM, { algorithms: ['HS256'] })
    return token
  } catch {
    return ''
  }
}

export const getServerAdmin = (token: string) => {
  if (!token || !process.env.SECURITY_JM) return false
  try {
    const claims = jwt.verify(token, process.env.SECURITY_JM, {
      algorithms: ['HS256']
    }) as SessionClaims
    return Boolean(claims.isAdmin)
  } catch {
    return false
  }
}

export const getProtectedServerSideProps = async (
  context: GetServerSidePropsContext
): Promise<GetServerSidePropsResult<{
  serverToken: string
  serverIsAdmin: boolean
  dehydratedState: unknown
}>> => {
  const serverToken = getServerToken(context)
  if (!serverToken) {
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
  const serverIsAdmin = getServerAdmin(serverToken)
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
