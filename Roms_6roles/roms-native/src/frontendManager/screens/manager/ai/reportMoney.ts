// Recipe quantities and purchase prices can produce up to five decimal places.
const amountFormat = new Intl.NumberFormat('en-US', { maximumFractionDigits: 5 })

export function formatReportMoney(amount: number): string {
  const value = Number.isFinite(amount) ? amount : 0
  return value < 0 ? `-$${amountFormat.format(Math.abs(value))}` : `$${amountFormat.format(value)}`
}
