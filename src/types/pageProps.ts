import type { DehydratedState } from '@tanstack/react-query'

export interface ProtectedPageData {
  serverToken?: string
  serverIsAdmin?: boolean
  dehydratedState?: DehydratedState | null
}
