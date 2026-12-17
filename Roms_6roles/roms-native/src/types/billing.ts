
export type BillingPaymentMethod =
  | 'CASH'
  | 'BANK_TRANSFER'
  | 'E_WALLET'
  | string

export interface BillingPaymentHistory {
  id?: string
  paymentMethod: BillingPaymentMethod
  status: string
  amountPaid: number
  changeAmount: number
  createdAt: string
}

export interface BillingHistoryItem {
  id: string
  billCode?: string
  sessionId: string
  createdAt: string

  subtotalAmount: number
  discountAmount: number
  finalAmount: number

  payments?: BillingPaymentHistory[]

  session?: {
    table?: {
      tableNumber?: string | number
    }
  }
}

export interface BillingHistoryResponse {
  data?: BillingHistoryItem[]
}
