import jwt from 'jsonwebtoken'
import { afterEach, expect, it, vi } from 'vitest'
import type { GetServerSidePropsContext } from 'next'
import { RELEASE_VERSION } from '@/api/config/release'
import User from '@/api/models/users.model'
import { getProtectedServerSideProps } from './serverAuth'

vi.mock('@/api/config/connection', () => ({ default: vi.fn() }))

afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllEnvs()
})

const context = (token: string) => ({
  req: { headers: { cookie: 'jm-auth=' + token } },
  res: { setHeader: vi.fn() },
  query: { source: 'pwa' }
}) as unknown as GetServerSidePropsContext

it('uses the current account role and rejects a revoked session before prefetch', async () => {
  vi.stubEnv('SECURITY_JM', 'test-session')
  const token = jwt.sign({ id: 'staff', tv: 1, sv: RELEASE_VERSION, isAdmin: true }, 'test-session')
  const state = vi.spyOn(User, 'findAuthState')
    .mockResolvedValueOnce({ isAdmin: false, tokenVersion: 1 })
    .mockResolvedValueOnce({ isAdmin: false, tokenVersion: 2 })
  expect(await getProtectedServerSideProps(context(token))).toMatchObject({
    props: { serverToken: token, serverIsAdmin: false }
  })
  expect(await getProtectedServerSideProps(context(token))).toMatchObject({
    props: { serverToken: '', serverIsAdmin: false, dehydratedState: null }
  })
  expect(state).toHaveBeenCalledTimes(2)
})

it('returns the unauthenticated shell for a malformed cookie', async () => {
  vi.stubEnv('SECURITY_JM', 'test-session')
  expect(await getProtectedServerSideProps(context('%'))).toMatchObject({
    props: { serverToken: '' }
  })
})
