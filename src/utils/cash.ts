import { formatCurrency } from './commonFunctions'

export const DENOMINATIONS = [1000, 500, 200, 100, 50, 20, 10, 5, 2, 1, 0.5]

export const formatDenomination = (value: number): string =>
  value < 1
    ? `$${Number(value).toFixed(2)}`
    : `$${Number(value).toLocaleString('es-MX', { maximumFractionDigits: 2 })}`

export const quantityOf = (quantities: Record<number, number | string>, denomination: number): number =>
  Math.max(0, Math.floor(Number(quantities[denomination]) || 0))

export const countedTotal = (denominations: number[], quantities: Record<number, number | string>): number =>
  denominations.reduce(
    (sum, denomination) =>
      sum + denomination * quantityOf(quantities, denomination),
    0
  )

export { formatCurrency as formatAmount }
