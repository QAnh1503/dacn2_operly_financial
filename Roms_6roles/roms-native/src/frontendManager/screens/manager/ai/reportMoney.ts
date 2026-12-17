// Recipe quantities and purchase prices can produce up to five decimal places.
const amountFormat = new Intl.NumberFormat('en-US', { maximumFractionDigits: 5 })

export function formatReportMoney(amount: number): string {
  return `₫${amountFormat.format(amount)}`
}
