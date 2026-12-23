import apiClient from '@/services/api.client'
import { billingService } from '@/services/modules/billingService'
import type {
  Order,
  CreateOrderPayload,
  AddOrderItemsPayload,
  ProcessPaymentPayload,
  KitchenOrderItem,
  OrderItemStatus,
  WaiterBoardOrder,
} from '@/types/order.types'

type OrderDetail = Pick<Order, 'id' | 'orderCode' | 'status'> & {
  totalAmount: string
  session: { table: { id: string } }
  orderItems: {
    id: string
    quantity: number
    itemStatus: OrderItemStatus
    menuItem: { name: string }
  }[]
}

function toOrderList(payload: unknown): Order[] {
  const normalize = (rows: unknown[]): Order[] => rows.map((value) => {
    const row = value as any
    const items = row.items ?? row.orderItems ?? []
    return {
      ...row,
      items: items.map((item: any) => ({
        ...item,
        note: item.note ?? item.notes ?? null,
        status: item.status ?? item.itemStatus ?? item.item_status ?? 'PENDING',
      })),
      totalAmount: Number(row.totalAmount ?? 0),
      subtotal: Number(row.subtotal ?? row.totalAmount ?? 0),
      discountAmount: Number(row.discountAmount ?? 0),
      sessionId: row.sessionId ?? row.session?.id,
    } as Order
  })
  if (Array.isArray(payload)) return normalize(payload)
  if (payload && typeof payload === 'object' && 'data' in payload && Array.isArray((payload as { data: unknown }).data)) {
    return normalize((payload as { data: unknown[] }).data)
  }
  return []
}

type OrderPage = {
  data: Order[]
  pagination: { page: number; pageSize: number; total: number; pageCount: number }
}

type CashPaymentResult = {
  billId: string
  payment: { id: string; billId: string; status: string }
}

async function getOrderPage(params?: { status?: string; sessionId?: string; search?: string; page?: number; pageSize?: number }): Promise<OrderPage> {
  const response = await apiClient.get<unknown>('/orders', { params })
  const payload = response.data as any
  const data = toOrderList(payload)
  const pagination = payload?.pagination
  return {
    data,
    pagination: pagination && Number.isFinite(Number(pagination.pageCount))
      ? pagination
      : { page: params?.page ?? 1, pageSize: params?.pageSize ?? data.length, total: data.length, pageCount: data.length ? 1 : 0 },
  }
}

export const orderService = {
  getPage: getOrderPage,

  getWaiterOrders: (params?: { page?: number; pageSize?: number }) =>
    apiClient.get<{
      data: WaiterBoardOrder[]
      pagination: { page: number; pageSize: number; total: number; pageCount: number }
    }>('/operations/waiter-orders', { params }).then((response) => response.data),

  getAll: async (params?: { status?: string; page?: number; pageSize?: number }): Promise<Order[]> => {
    if (params?.page) return (await getOrderPage({ ...params, pageSize: params.pageSize ?? 50 })).data
    const pageSize = params?.pageSize ?? 50
    const first = await getOrderPage({ ...params, page: 1, pageSize })
    const all = [...first.data]
    for (let page = 2; page <= first.pagination.pageCount; page += 1) {
      const next = await getOrderPage({ ...params, page, pageSize })
      all.push(...next.data)
    }
    return all
  },

  // Customer / Waiter
  create: (payload: CreateOrderPayload) =>
    apiClient.post<Order>('/orders', payload).then((r) => r.data),

  resolveCustomerQr: (qrToken: string) =>
    apiClient.post<{ table: { id: string }; session: { id: string } }>(
      '/customer/qr/resolve', { qrToken },
    ).then((r) => r.data),

  createCustomerOrder: (payload: Pick<CreateOrderPayload, 'items'> & { qrToken: string; sessionId: string }) =>
    apiClient.post<OrderDetail>('/customer/orders', payload).then((r) => r.data),

  getCustomerTables: () =>
    apiClient.get<any[]>('/customer/orders/tables').then((r) => (Array.isArray(r.data) ? r.data : [])),

  createCustomerDineInOrder: (payload: {
    tableId: string
    sessionId?: string
    customerCount?: number
    items: { menuItemId: string; quantity: number; notes?: string }[]
  }) =>
    apiClient.post<any>('/customer/orders/dine-in', payload).then((r) => r.data),

  getCustomerActiveOrders: (tableId?: string) =>
    apiClient.get<any[]>('/customer/orders/active', { params: tableId ? { tableId } : undefined }).then((r) => (Array.isArray(r.data) ? r.data : [])),

  customerCallWaiter: (sessionId: string, note?: string) =>
    apiClient
      .post<{ id: string; entityId: string; createdAt: string; cooldownActive?: boolean }>(
        `/customer/orders/sessions/${sessionId}/waiter-call`,
        { ...(note?.trim() ? { note: note.trim() } : {}) },
      )
      .then((r) => r.data),

  customerCallForPayment: (sessionId: string) =>
    apiClient.post<{ id: string; entityId: string; createdAt: string }>(`/customer/orders/sessions/${sessionId}/payment-call`, {}).then((r) => r.data),

  getWaiterAlerts: () =>
    apiClient.get<any[]>('/operations/waiter-alerts').then((r) => (Array.isArray(r.data) ? r.data : [])),

  acknowledgeWaiterAlert: (alertId: string) =>
    apiClient.patch(`/operations/waiter-alerts/${alertId}/acknowledge`, {}).then((r) => r.data),

  getByTable: (tableId: string): Promise<OrderDetail | null> =>
    orderService.getAll().then((data) => {
      const order = data.find((row: any) => row.session?.table?.id === tableId &&
        row.status !== 'COMPLETED' && row.status !== 'CANCELLED')
      return (order as unknown as OrderDetail | undefined) ?? null
    }),

  getById: (id: string) =>
    apiClient.get<OrderDetail>(`/orders/${id}`).then((r) => r.data),

  serveItem: (orderId: string, itemId: string) =>
    apiClient.post(`/orders/${orderId}/items/${itemId}/serve`, {}).then((r) => r.data),

  callCashier: (sessionId: string) =>
    apiClient.post(`/operations/sessions/${sessionId}/payment-call`, {}).then((r) => r.data),

  addItems: (orderId: string, payload: AddOrderItemsPayload) =>
    apiClient.post<Order>(`/orders/${orderId}/items`, payload).then((r) => r.data),

  cancelItem: (orderId: string, itemId: string) =>
    apiClient.delete(`/orders/${orderId}/items/${itemId}`).then((r) => r.data),

  // Kitchen (Chef)
  getKitchenQueue: () =>
    apiClient.get<any[]>('/kitchen/queue').then((r) => (Array.isArray(r.data) ? r.data : [])),

  updateItemStatus: (
    _orderId: string,
    itemId: string,
    status: KitchenOrderItem['status'],
    rejectionReason?: string,
  ) =>
    apiClient
      .patch(`/kitchen/order-items/${itemId}/status`, { status, rejectionReason })
      .then((r) => r.data),

  prioritizeItem: (_orderId: string, itemId: string, toggle?: boolean) =>
    apiClient.post(`/kitchen/order-items/${itemId}/priority`, toggle ? { toggle: true } : {}).then((r) => r.data),

  cookAllOrderItems: (orderId: string) =>
    apiClient.post<{ orderId: string; updatedCount: number; updatedItemIds: string[] }>(`/kitchen/orders/${orderId}/cook-all`, {}).then((r) => r.data),

  readyAllOrderItems: (orderId: string) =>
    apiClient.post<{ orderId: string; updatedCount: number; updatedItemIds: string[] }>(`/kitchen/orders/${orderId}/ready-all`, {}).then((r) => r.data),

  recordKitchenItemWaste: (itemId: string, reason: string, idempotencyKey?: string) =>
    apiClient
      .post<{ id: string; alreadyRecorded: boolean; reason: string; movementCount: number; recordedAt: string }>(
        `/kitchen/order-items/${itemId}/waste`,
        { reason, ...(idempotencyKey ? { idempotencyKey } : {}) },
      )
      .then((r) => r.data),

  // Cashier
  getPendingPayment: async () => {
    const [list, bills] = await Promise.all([
      orderService.getAll(),
      billingService.getHistory(),
    ])
    const billsBySession = new Map<string, typeof bills>()
    for (const bill of bills) {
      if (bill.status === 'VOIDED') continue
      const sessionBills = billsBySession.get(bill.sessionId) ?? []
      sessionBills.push(bill)
      billsBySession.set(bill.sessionId, sessionBills)
    }
    const settledSessions = new Set(
      [...billsBySession.entries()]
        .filter(([, sessionBills]) => sessionBills.length > 0 && sessionBills.every((bill) => bill.status === 'PAID'))
        .map(([id]) => id),
    )
    return list.filter((order: any) => {
      const sessionId = order.sessionId ?? order.session?.id
      return ['SERVED', 'COMPLETED'].includes(order.status) && !settledSessions.has(sessionId)
    })
  },

  processPayment: async (sessionId: string, payload: ProcessPaymentPayload): Promise<CashPaymentResult> => {
    if (payload.paymentMethod !== 'CASH') {
      throw new Error('Bank transfer QR and e-wallet payments are not configured for this backend.')
    }

    let bill = await billingService.ensureForSession(sessionId)
    if (payload.couponCode && !bill.promotionId) {
      bill = await billingService.applyPromotion(bill.id, payload.couponCode)
    }

    const payment = await billingService.recordCashPayment(
      bill.id,
      payload.amountPaid ?? Number(bill.finalAmount),
      payload.idempotencyKey ?? `cash-${Date.now()}-${Math.random().toString(36).slice(2)}`,
    )
    return { billId: bill.id, payment }
  },

  voidOrder: (orderId: string, managerPasscode: string) =>
    apiClient
      .post(`/orders/${orderId}/void`, { managerPasscode })
      .then((r) => r.data),

  printBill: (sessionId: string, isPreview?: boolean) =>
    apiClient
      .post<Blob>(`/bills`, {
        sessionId,
        preview: isPreview,
      })
      .then((r) => r.data),
}
