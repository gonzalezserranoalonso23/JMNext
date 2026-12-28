import { describe, expect, it } from 'vitest'
import { cashBalanceReducer, getCashBalanceTotals } from './CashBalanceDashboard'

describe('cash balance totals', () => {
  it('sums entries and exits independently', () => {
    expect(
      getCashBalanceTotals([
        { type: 'entrada', amount: 100 },
        { type: 'entrada', amount: '25.5' },
        { type: 'salida', amount: 40 },
        { type: 'salida', amount: '10.25' }
      ])
    ).toEqual({ entries: 125.5, exits: 50.25 })
  })

  it('ignores invalid or unknown movements', () => {
    expect(
      [{ type: 'entrada', amount: 'invalid' }, { type: 'otro', amount: 50 }].reduce(
        cashBalanceReducer,
        { entries: 10, exits: 5 }
      )
    ).toEqual({ entries: 10, exits: 5 })
  })
})
