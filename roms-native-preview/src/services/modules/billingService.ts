
import apiClient from '@/services/api.client'

export interface BillingPaymentHistory {
  id: string
  paymentMethod: 'CASH' | 'BANK_TRANSFER' | 'E_WALLET' | string
  amountPaid: number | string
  changeAmount: number | string
  status: 'SUCCESS' | 'FAILED' | 'PENDING' | string
  transactionCode?: string | null
  createdAt: string
}

export interface BillingHistoryItem {
  id: string
  billCode: string
  sessionId: string
  subtotalAmount: number | string
  discountAmount: number | string
  finalAmount: number | string
  status: string
  createdAt: string
  updatedAt: string
  payments: BillingPaymentHistory[]
  session?: {
    id: string
    sessionCode?: string
    table?: {
      tableNumber?: string | number
      name?: string
    } | null
  } | null
}

export const billingService = {
  async getHistory(): Promise<BillingHistoryItem[]> {
    const response = await apiClient.get<BillingHistoryItem[]>(
      '/billing/history',
    )

    return response.data
  },
}
