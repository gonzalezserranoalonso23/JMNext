// Round to 2 decimals. 1.005 -> 1.01.
export const roundMoney = (value: number) =>
  Math.round((value + Number.EPSILON) * 100) / 100

// quantity x price. null when either value is not a number.
