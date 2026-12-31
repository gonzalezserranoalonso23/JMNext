import { describe, expect, it } from 'vitest'
import {
  assertUnpaginatedResultLimit,
  MAX_UNPAGINATED_RESULTS
} from './pagination'

describe('unpaginated result limits', () => {
  it('allows results within the limit', () => {
    expect(() => assertUnpaginatedResultLimit([1, 2], 2)).not.toThrow()
  })

  it('requires pagination when results exceed the limit', () => {
    try {
      assertUnpaginatedResultLimit(
        Array.from({ length: MAX_UNPAGINATED_RESULTS + 1 })
      )
      throw new Error('Expected pagination to be required')
    } catch (error) {
      expect(error).toBeInstanceOf(Error)
      if (!(error instanceof Error)) throw error
      expect(error).toMatchObject({ status: 400 })
      expect(error.message).toMatch(/page y limit/)
    }
  })
})
