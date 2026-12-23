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
  cashier?: { fullName: string } | null
  promotion?: { code: string; description?: string | null } | null
  payments: BillingPaymentHistory[]
  session?: {
    id: string
    sessionCode?: string
    status?: string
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

export interface DiscountRequestItem {
  id: string
  billId: string
  requestedBy: string | null
  requestedAt: string
  status: 'PENDING' | 'APPROVED' | 'REJECTED' | 'APPLIED' | string
  terms: {
    percentage?: number | null
    amount?: number | string
    reason?: string
    subtotal?: number | string
  }
  review?: { userId: string; newValues?: { decision?: string; reason?: string } } | null
}

export interface BillingBillDetail extends BillingHistoryItem {
  promotionId?: string | null
  receiptLines?: { menuItem: { name: string }; quantity: number; unitPrice: number | string }[] | null
  discounts?: { id: string; status: string; terms: DiscountRequestItem['terms'] }[]
}

export interface SplitBillResult {
  originalBillId: string
  children: BillingHistoryItem[]
}

export interface EligiblePromotion {
  id: string
  code: string
  description: string | null
  discountAmount: number | string
  finalAmount: number | string
  minOrderAmount: number | string | null
  startDate: string
  endDate: string
}

async function getBillBySession(sessionId: string): Promise<BillingBillDetail | null> {
  const response = await apiClient.get<BillingHistoryItem[]>('/bills', { params: { sessionId } })
  const bills = Array.isArray(response.data) ? response.data : []
  const activeBill = bills.find((bill) => bill.status === 'UNPAID')
    ?? bills.find((bill) => bill.status === 'PENDING')
    ?? bills.find((bill) => bill.status !== 'VOIDED')
  if (!activeBill) return null
  const detail = await apiClient.get<BillingBillDetail>(`/bills/${activeBill.id}`)
  return detail.data
}

async function createBillForSession(sessionId: string): Promise<BillingBillDetail> {
  try {
    const created = await apiClient.post<BillingBillDetail>('/bills', { sessionId })
    return created.data
  } catch (error) {
    // A duplicate create can race with another cashier. Re-read the active bill
    // and only suppress the error if the backend confirms one now exists.
    const current = await getBillBySession(sessionId).catch(() => null)
    if (current) return current
    throw error
  }
}

async function ensureBillForSession(sessionId: string): Promise<BillingBillDetail> {
  return (await getBillBySession(sessionId)) ?? createBillForSession(sessionId)
}

export interface CashierSessionItem {
  id: string
  orderId: string
  orderCode: string
  orderCreatedAt: string
  menuItemId: string
  name: string
  quantity: number
  unitPrice: number
  lineTotal: number
  notes: string | null
  itemStatus: string
}

export interface CashierSessionRecord {
  sessionId: string
  sessionCode: string
  sessionStatus: 'OPEN' | 'PAYING' | 'CLOSED' | 'CANCELLED' | string
  queueState: 'ACTIVE' | 'PAYMENT_REQUESTED' | 'PAID'
  startTime: string
  endTime: string | null
  customerCount: number
  customerName: string | null
  customerPhone: string | null
  table: {
    id: string
    tableNumber: string
    floor: number
    capacity: number
    status: string
  }
  mergeGroup: { tableNumbers: string[]; primaryTableNumber: string } | null
  orders: {
    id: string
    orderCode: string
    status: string
    totalAmount: number
    createdAt: string
    waiterName: string | null
  }[]
  items: CashierSessionItem[]
  itemLineCount: number
  totalItemCount: number
  subtotal: number
  allServed: boolean
  orderStatus: string | null
  paymentStatus: 'UNPAID' | 'PARTIALLY_PAID' | 'PENDING_VERIFICATION' | 'PAID'
  paymentRequested: boolean
  paymentCallId: string | null
  paymentRequestedAt: string | null
  paymentRequestedBy: string | null
  waiterAcknowledged: boolean
  waiterAcknowledgedAt: string | null
  bills: BillingHistoryItem[]
}

export const billingService = {
  async getCashierSessions(includeClosed = true): Promise<CashierSessionRecord[]> {
    const response = await apiClient.get<CashierSessionRecord[]>('/operations/cashier/sessions', {
      params: includeClosed ? { includeClosed: 'true' } : undefined,
    })
    return Array.isArray(response.data) ? response.data : []
  },

  async getHistory(): Promise<BillingHistoryItem[]> {
    const response = await apiClient.get<BillingHistoryItem[]>('/bills')
    return Array.isArray(response.data) ? response.data : []
  },

  getBySession: getBillBySession,
  createForSession: createBillForSession,
  ensureForSession: ensureBillForSession,

  async getEligiblePromotions(sessionId: string): Promise<{ subtotal: number | string; promotions: EligiblePromotion[] }> {
    const response = await apiClient.get<{ subtotal: number | string; promotions: EligiblePromotion[] }>(
      `/sessions/${sessionId}/eligible-promotions`,
    )
    return response.data
  },

  async splitBill(billId: string, parts: { amount: number; discountAmount: number }[]): Promise<SplitBillResult> {
    const response = await apiClient.post<SplitBillResult>(`/bills/${billId}/split`, { parts })
    return response.data
  },

  async applyPromotion(billId: string, code: string): Promise<BillingBillDetail> {
    await apiClient.post(`/bills/${billId}/promotion`, { code })
    const response = await apiClient.get<BillingBillDetail>(`/bills/${billId}`)
    return response.data
  },

  async requestDiscount(billId: string, percentage: number, reason: string): Promise<DiscountRequestItem> {
    const response = await apiClient.post<DiscountRequestItem>(`/bills/${billId}/discount-requests`, {
      percentage,
      reason,
    })
    return response.data
  },

  async getDiscountRequests(): Promise<DiscountRequestItem[]> {
    const response = await apiClient.get<DiscountRequestItem[]>('/discount-requests')
    return Array.isArray(response.data) ? response.data : []
  },

  async decideDiscountRequest(
    billId: string,
    requestId: string,
    decision: 'APPROVED' | 'REJECTED',
    reason: string,
  ) {
    const response = await apiClient.patch(`/bills/${billId}/discount-requests/${requestId}/decision`, {
      decision,
      reason,
    })
    return response.data
  },

  async applyDiscountRequest(billId: string, requestId: string): Promise<BillingBillDetail> {
    await apiClient.post(`/bills/${billId}/discount-requests/${requestId}/apply`, {})
    const response = await apiClient.get<BillingBillDetail>(`/bills/${billId}`)
    return response.data
  },

  async recordCashPayment(billId: string, amountPaid: number, idempotencyKey: string) {
    const response = await apiClient.post(`/bills/${billId}/payments`, {
      paymentMethod: 'CASH',
      amountPaid,
    }, { headers: { 'Idempotency-Key': idempotencyKey } })
    return response.data as {
      id: string
      billId: string
      paymentMethod?: string
      status: 'SUCCESS' | 'FAILED' | 'PENDING' | string
      amountPaid?: number | string
      changeAmount?: number | string
      transactionCode?: string | null
      createdAt?: string
    }
  },

  async recordDirectPayment(
    billId: string,
    payload: {
      paymentMethod: 'CASH' | 'VNPAY' | 'MOMO'
      amountPaid: number
      transactionCode?: string
      receivingAccount?: string
    },
    idempotencyKey: string,
  ) {
    const response = await apiClient.post(
      `/bills/${billId}/payments`,
      {
        paymentMethod: payload.paymentMethod,
        amountPaid: payload.amountPaid,
        ...(payload.transactionCode ? { transactionCode: payload.transactionCode } : {}),
        ...(payload.receivingAccount ? { receivingAccount: payload.receivingAccount } : {}),
      },
      { headers: { 'Idempotency-Key': idempotencyKey } },
    )
    return response.data as {
      id: string
      billId: string
      paymentMethod?: string
      status: 'SUCCESS' | 'FAILED' | 'PENDING' | string
      amountPaid?: number | string
      changeAmount?: number | string
      transactionCode?: string | null
      createdAt?: string
    }
  },

  async recordBankTransferPayment(
    billId: string,
    payload: { amountPaid: number; transactionCode: string; receivingAccount: string },
  ) {
    const response = await apiClient.post(`/bills/${billId}/payments`, {
      paymentMethod: 'BANK_TRANSFER',
      amountPaid: payload.amountPaid,
      transactionCode: payload.transactionCode,
      receivingAccount: payload.receivingAccount,
    })
    return response.data as {
      id: string
      billId: string
      status: 'SUCCESS' | 'FAILED' | 'PENDING' | string
      amountPaid?: number | string
      changeAmount?: number | string
      transactionCode?: string | null
    }
  },

  async getBillDetail(billId: string): Promise<BillingBillDetail> {
    const response = await apiClient.get<BillingBillDetail>(`/bills/${billId}`)
    return response.data
  },

  async getSessionBills(sessionId: string): Promise<BillingHistoryItem[]> {
    const response = await apiClient.get<BillingHistoryItem[]>('/bills', { params: { sessionId } })
    return Array.isArray(response.data) ? response.data : []
  },

  async closeBill(billId: string) {
    const response = await apiClient.post(`/bills/${billId}/close`, {})
    return response.data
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
