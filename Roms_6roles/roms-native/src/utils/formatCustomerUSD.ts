export const VND_PER_USD = 25_000

/** Display stored VND amounts as USD without changing API values or calculations. */
export function formatCustomerUSD(vndAmount: number): string {
  const amount = Number(vndAmount)
  const safeAmount = Number.isFinite(amount) ? amount : 0
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(safeAmount / VND_PER_USD)
}
