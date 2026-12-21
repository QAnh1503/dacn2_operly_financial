export const VND_PER_USD = 25_000
export const DEPOSIT_THRESHOLD_USD = 50
export const DEPOSIT_RATE = 0.3

/**
 * Calculate 30% reservation deposit when USD pre-order total exceeds $50.00.
 * Mirrors backend requiredDeposit() (ROUND_HALF_UP to 2 decimals).
 */
export function calculateReservationDepositUSD(preOrderTotalUSD: number): number {
  const total = Number(preOrderTotalUSD)
  if (!Number.isFinite(total) || total <= DEPOSIT_THRESHOLD_USD) return 0
  return Math.round((total * DEPOSIT_RATE + Number.EPSILON) * 100) / 100
}

export function calculateReservationRemainingUSD(
  preOrderTotalUSD: number,
  depositUSD: number,
): number {
  const total = Number(preOrderTotalUSD)
  const deposit = Number(depositUSD)
  if (!Number.isFinite(total) || total <= 0) return 0
  const safeDeposit = Number.isFinite(deposit) && deposit > 0 ? deposit : 0
  return Math.max(0, Math.round((total - safeDeposit + Number.EPSILON) * 100) / 100)
}

/**
 * Parse a backend price field safely without coercing null/empty/NaN to 0.
 */
export function parseValidPrice(value: unknown): number | null {
  if (typeof value !== 'number' && typeof value !== 'string') return null
  if (typeof value === 'string' && value.trim() === '') return null
  const amount = Number(value)
  return Number.isFinite(amount) && amount >= 0 ? amount : null
}

/**
 * Format backend catalog/order/reservation money values consistently as USD.
 * Note: roms_proj_db stores menu prices and order totals directly in USD-scale decimals (e.g. 15.00).
 */
export function formatCustomerUSD(amountInput: number): string {
  const amount = Number(amountInput)
  const safeAmount = Number.isFinite(amount) ? amount : 0
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(safeAmount)
}

/**
 * Convert an explicit VND amount to formatted USD at the fixed 25,000 VND/USD display rate.
 */
export function formatVndAsUSD(vndAmount: number): string {
  const amount = Number(vndAmount)
  const safeAmount = Number.isFinite(amount) ? amount : 0
  return formatCustomerUSD(safeAmount / VND_PER_USD)
}
