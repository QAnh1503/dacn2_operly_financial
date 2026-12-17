import apiClient from '@/services/api.client'

export interface BillingPaymentHistory {
  id: string
  paymentMethod: 'CASH' | 'BANK_TRANSFER' | 'VNPAY' | 'MOMO' | string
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

export interface RefundRequestItem {
  id: string
  billId: string
  reason: string
  amount: number | string
  status: string
  createdAt?: string
  bill?: { billCode?: string } | null
}

export const billingService = {
  async getHistory(): Promise<BillingHistoryItem[]> {
    const response = await apiClient.get<BillingHistoryItem[]>('/bills')
    return Array.isArray(response.data) ? response.data : []
  },

  async getRefundRequests(): Promise<RefundRequestItem[]> {
    const response = await apiClient.get<RefundRequestItem[]>('/refund-requests')
    return Array.isArray(response.data) ? response.data : []
  },

  async decideRefund(id: string, decision: 'APPROVED' | 'REJECTED') {
    const response = await apiClient.patch(`/refund-requests/${id}/decision`, { decision })
    return response.data
  },
}
