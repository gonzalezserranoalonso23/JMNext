import { describe, expect, it } from 'vitest'
import { shouldRetryQuery } from './queryClient'

describe('shouldRetryQuery', () => {
  it('does not retry client errors', () => {
    expect(shouldRetryQuery(0, { response: { status: 400 } })).toBe(false)
    expect(shouldRetryQuery(0, { response: { status: 401 } })).toBe(false)
    expect(shouldRetryQuery(0, { response: { status: 404 } })).toBe(false)
  })

  it('retries transient server errors only once', () => {
    const error = { response: { status: 503 } }
    expect(shouldRetryQuery(0, error)).toBe(true)
    expect(shouldRetryQuery(1, error)).toBe(false)
  })
})
