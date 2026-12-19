import { describe, expect, it } from 'vitest'
import { sanitizePerformancePath } from './localPerformanceDiagnostics'

describe('sanitizePerformancePath', () => {
  it('removes query data and masks ID path segments', () => {
    expect(
      sanitizePerformancePath(
        '/api/cash/history/507f1f77bcf86cd799439011?token=private',
        'https://jm.example'
      )
    ).toBe('/api/cash/history/:id')
  })

  it('masks numeric and UUID path segments', () => {
    expect(
      sanitizePerformancePath(
        '/api/products/42/550e8400-e29b-41d4-a716-446655440000',
        'https://jm.example'
      )
    ).toBe('/api/products/:id/:id')
  })
})
