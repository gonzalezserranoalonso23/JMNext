import { describe, expect, it } from 'vitest'
import { getCashBalance } from './CashBalanceDashboard'

describe('cash balance summary', () => {
  it('uses the balance calculated by the API', () => {
    expect(getCashBalance({ balance: 75.25 })).toBe(75.25)
  })

  it('defaults an empty balance to zero', () => {
    expect(getCashBalance(undefined)).toBe(0)
  })
})
