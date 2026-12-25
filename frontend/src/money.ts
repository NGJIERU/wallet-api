/** The API's largest amount for one operation, in minor units. */
export const MAX_AMOUNT = 10_000_000_000

function formatter(currency: string) {
  return new Intl.NumberFormat('en', { style: 'currency', currency, currencyDisplay: 'code' })
}

/** Decimals of a currency: 2 for SGD, 0 for JPY. */
export function decimalsOf(currency: string): number {
  return formatter(currency).resolvedOptions().maximumFractionDigits ?? 2
}

/** Formats an API amount (whole minor units): 2500 SGD is "SGD 25.00", 2500 JPY is "JPY 2,500". */
export function formatMoney(minorUnits: number, currency: string): string {
  return formatter(currency)
    .format(minorUnits / 10 ** decimalsOf(currency))
    .replace(/\u00a0/g, ' ')
}

/**
 * Turns typed text into minor units: "1,234.5" SGD is 123450. Returns null when it is not a valid amount.
 * Works on the digits, not on a decimal number, so nothing is ever rounded.
 */
export function parseMoney(text: string, currency: string): number | null {
  const match = /^(\d+|\d{1,3}(?:,\d{3})+)(?:\.(\d+))?$/.exec(text.trim())
  if (!match) return null
  const decimals = decimalsOf(currency)
  const fraction = match[2] ?? ''
  if (fraction.length > decimals) return null
  return Number(match[1].replaceAll(',', '') + fraction.padEnd(decimals, '0'))
}
