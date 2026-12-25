/** Formats an API amount (whole minor units) with the right number of decimals: 2500 SGD is "SGD 25.00", 2500 JPY is "JPY 2,500". */
export function formatMoney(minorUnits: number, currency: string): string {
  const format = new Intl.NumberFormat('en', { style: 'currency', currency, currencyDisplay: 'code' })
  const decimals = format.resolvedOptions().maximumFractionDigits ?? 2
  return format.format(minorUnits / 10 ** decimals).replace(/\u00a0/g, ' ')
}
