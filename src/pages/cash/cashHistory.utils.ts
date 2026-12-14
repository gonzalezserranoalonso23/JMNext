import { formatDenomination } from '@/utils/cash'

export const denominationEntries = (denominations = {}) =>
  Object.entries(denominations)
    .map(([denomination, quantity]) => ({
      denomination: Number(denomination),
      quantity: Number(quantity)
    }))
    .filter(
      ({ denomination, quantity }) =>
        Number.isFinite(denomination) &&
        Number.isInteger(quantity) &&
        quantity > 0
    )

export const displayDenominations = (denominations = {}) =>
  denominationEntries(denominations)
    .map(
      ({ denomination, quantity }) =>
        `${formatDenomination(denomination)} × ${quantity}`
    )
    .join(', ') || '—'
