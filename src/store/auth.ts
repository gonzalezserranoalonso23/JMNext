import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'
import { jwtDecode } from 'jwt-decode'
import { clearQueryCache } from '@/lib/queryClient'

const AUTH_STORAGE_KEY = 'auth'
const AUTH_COOKIE_NAME = 'jm-auth-backup'
const AUTH_COOKIE_MAX_AGE = 60 * 60 * 24 * 7

type AuthState = {
  auth: string
  isLogged: boolean
  profile: string
  isAdmin: boolean
  setAuth: (token: string) => void
  setProfile: (username: string) => void
  setIsAdmin: (isAdmin: boolean) => void
  logOut: () => void
}

const clearAuthPersistence = () => {
  clearQueryCache()
  removeCookie(AUTH_COOKIE_NAME)
  try {
    localStorage.removeItem(AUTH_STORAGE_KEY)
  } catch {
    // no-op
  }
}

export const isTokenExpired = (token: string) => {
  if (!token) return true

  try {
    const decoded = jwtDecode(token)
    return Date.now() >= (decoded.exp ?? 0) * 1000
  } catch {
    return true
  }
}

const readCookie = (name: string): string | null => {
  if (typeof document === 'undefined') return null
  const cookie = document.cookie
    .split('; ')
    .find((entry) => entry.startsWith(`${name}=`))
  if (!cookie) return null
  return decodeURIComponent(cookie.slice(name.length + 1))
}

const readAuthBackup = () => {
  const raw = readCookie(AUTH_COOKIE_NAME)
  if (!raw) return null

  try {
    return JSON.parse(raw)
  } catch {
    return null
  }
}

const writeCookie = (name: string, value: string) => {
  if (typeof document === 'undefined') return
  document.cookie = `${name}=${encodeURIComponent(value)}; Path=/; Max-Age=${AUTH_COOKIE_MAX_AGE}; SameSite=Lax`
}

const removeCookie = (name: string) => {
  if (typeof document === 'undefined') return
  document.cookie = `${name}=; Path=/; Max-Age=0; SameSite=Lax`
}

const writeAuthBackup = (authState: Partial<Pick<AuthState, 'auth' | 'profile' | 'isAdmin'>> & { token?: string }) => {
  if (!authState?.token) return

  writeCookie(
    AUTH_COOKIE_NAME,
    JSON.stringify({
      token: authState.token || authState.auth,
      profile: authState.profile || '',
      isAdmin: Boolean(authState.isAdmin)
    })
  )
}

const authStorage = {
  getItem: (name: string) => {
    if (typeof window === 'undefined') return null
    try {
      return window.localStorage.getItem(name)
    } catch {
      return null
    }
  },
  setItem: (name: string, value: string) => {
    if (typeof window === 'undefined') return
    try {
      window.localStorage.setItem(name, value)
    } catch {
      // no-op: fallback cookie is handled by store actions
    }
  },
  removeItem: (name: string) => {
    if (typeof window === 'undefined') return
    try {
      window.localStorage.removeItem(name)
    } catch {
      // no-op
    }
  }
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      auth: '',
      isLogged: false,
      profile: '',
      isAdmin: false,
      setAuth: (token) =>
        set((state) => {
          if (isTokenExpired(token)) {
            clearAuthPersistence()
            return {
              auth: '',
              isLogged: false,
              profile: '',
              isAdmin: false
            }
          }

          const nextState = { ...state, auth: token, isLogged: true }
          writeAuthBackup({
            token,
            profile: nextState.profile,
            isAdmin: nextState.isAdmin
          })
          return { auth: token, isLogged: true }
        }),
      setProfile: (username) =>
        set((state) => {
          writeAuthBackup({
            token: state.auth,
            profile: username,
            isAdmin: state.isAdmin
          })
          return { profile: username }
        }),
      setIsAdmin: (isAdmin) =>
        set((state) => {
          writeAuthBackup({
            token: state.auth,
            profile: state.profile,
            isAdmin
          })
          return { isAdmin: Boolean(isAdmin) }
        }),
      logOut: () =>
        set(() => {
          clearAuthPersistence()
          return {
            auth: '',
            isLogged: false,
            profile: '',
            isAdmin: false
          }
        })
    }),
    {
      name: AUTH_STORAGE_KEY,
      storage: createJSONStorage(() => authStorage),
      partialize: (state) => ({
        auth: state.auth,
        isLogged: state.isLogged,
        profile: state.profile,
        isAdmin: state.isAdmin
      }),
      onRehydrateStorage: () => (state) => {
        if (!state) return

        if (!state.auth) {
          const backup = readAuthBackup()
          if (backup?.token && !isTokenExpired(backup.token)) {
            state.setAuth(backup.token)
            if (backup.profile) state.setProfile(backup.profile)
            state.setIsAdmin(backup.isAdmin)
          }
        } else if (isTokenExpired(state.auth)) {
          state.logOut()
        } else if (!state.isLogged) {
          state.setAuth(state.auth)
        }
      }
    }
  )
)
