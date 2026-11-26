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
    return {
      redirect: { destination: '/', permanent: false }
    }
  }
  const dehydratedState = await getDehydratedRouteState(context, serverToken)
  return {
    props: { serverToken, serverIsAdmin: getServerAdmin(serverToken), dehydratedState }
  }
}
