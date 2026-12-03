import { describe, expect, it } from 'vitest'
import { averageSalesByWeekday } from './WeekdaySalesAverageChart'

describe('averageSalesByWeekday', () => {
  it('calcula el promedio por día de lunes a domingo', () => {
    const result = averageSalesByWeekday([
      { date: '2026-12-07', totalSales: 100 },
      { date: '2026-12-14', totalSales: 300 },
      { date: '2026-12-08', totalSales: 200 }
    ])

    expect(result[0]).toMatchObject({ label: 'Lunes', average: 200, count: 2 })
    expect(result[1]).toMatchObject({ label: 'Martes', average: 200, count: 1 })
    expect(result[6]).toMatchObject({ label: 'Domingo', average: 0, count: 0 })
  })
})
