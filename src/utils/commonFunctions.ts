// Helpers shared by pages and dialogs.

export const toNumber = (value: unknown): number => {
  const number = parseFloat(String(value ?? ''))
  return Number.isFinite(number) ? number : 0
}

export const roundTo = (value: unknown, decimals: number): number => {
  const factor = 10 ** decimals
  return Math.round((toNumber(value) + Number.EPSILON) * factor) / factor
}

export const yieldToMain = () =>
  new Promise((resolve) => {
    const scheduler = (globalThis as typeof globalThis & { scheduler?: { yield: () => Promise<void> } }).scheduler
    if (typeof scheduler?.yield === 'function') {
      scheduler.yield().then(resolve)
      return
    }
    setTimeout(resolve, 0)
  })

// Amount in pesos with 2 decimals: formatMoney(12.5) -> "$12.50"
export const formatMoney = (value: unknown): string => `$${toNumber(value).toFixed(2)}`

export const formatCurrency = (amount: unknown): string =>
  roundTo(amount, 2).toLocaleString('es-MX', {
    style: 'currency',
    currency: 'MXN'
  })

// Quantity or stock with at most 3 decimals and no trailing zeros: 0.30000000000000004 -> 0.3
export const formatQty = (value: unknown): number => roundTo(value, 3)

// Warehouse stock and what this cart can still use. The original does not change.
// Available subtracts only the quantities already added.
export const informativeStock = (original: unknown, used: unknown) => {
  const stock = roundTo(original, 3)
  const inCart = roundTo(used, 3)
  return {
    original: stock,
    inCart,
    available: roundTo(stock - inCart, 3)
  }
}

const extraDecimals = /^(-?\d*\.\d{3})\d+$/

export const clampNumberInputValue = (value: string | number | null | undefined): string | number | null | undefined => {
  const match = String(value ?? '').match(extraDecimals)
  return match ? match[1] : value
}

export const limitNumberInputDecimals = (input: HTMLInputElement): void => {
  if (input?.tagName !== 'INPUT' || input.type !== 'number') return
  const next = clampNumberInputValue(input.value)
  if (next === input.value) return
  input.value = next == null ? '' : String(next)
}

