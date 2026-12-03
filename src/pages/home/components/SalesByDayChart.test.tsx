import { describe, expect, it } from 'vitest'
import { dailySalesFromRecords } from './SalesByDayChart'

describe('dailySalesFromRecords', () => {
  it('incluye todos los días del rango y deja en cero los días sin registro', () => {
    expect(
      dailySalesFromRecords(
        [
          { date: '2026-12-01', totalSales: 100 },
          { date: '2026-12-03', totalSales: 250 }
        ],
        '2026-12-01',
        '2026-12-03'
      )
    ).toEqual([
      { date: '2026-12-01', totalSales: 100 },
      { date: '2026-12-02', totalSales: 0 },
      { date: '2026-12-03', totalSales: 250 }
    ])
  })

  it('comienza en el primer día con registro y no deja días vacíos al inicio', () => {
    expect(
      dailySalesFromRecords(
        [{ date: '2026-12-03', totalSales: 250 }],
        '2026-12-01',
        '2026-12-03'
      )
    ).toEqual([{ date: '2026-12-03', totalSales: 250 }])
  })
})
