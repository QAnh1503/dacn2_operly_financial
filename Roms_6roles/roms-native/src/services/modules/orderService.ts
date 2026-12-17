import apiClient from '@/services/api.client'
import type {
  Order,
  CreateOrderPayload,
  AddOrderItemsPayload,
  ProcessPaymentPayload,
  KitchenOrderItem,
  OrderItemStatus,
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
  if (Array.isArray(payload)) return payload as Order[]
  if (payload && typeof payload === 'object' && 'data' in payload && Array.isArray((payload as { data: unknown }).data)) {
    return (payload as { data: Order[] }).data
  }
  return []
}

export const orderService = {
  getAll: (params?: { status?: string; page?: number; pageSize?: number }) =>
    apiClient.get<unknown>('/orders', { params: { pageSize: 50, ...params } }).then((r) => toOrderList(r.data)),

  // Customer / Waiter
  create: (payload: CreateOrderPayload) =>
    apiClient.post<Order>('/orders', payload).then((r) => r.data),

  resolveCustomerQr: (qrToken: string) =>
    apiClient.post<{ table: { id: string }; session: { id: string } }>(
      '/customer/qr/resolve', { qrToken },
    ).then((r) => r.data),

  createCustomerOrder: (payload: Pick<CreateOrderPayload, 'items'> & { qrToken: string; sessionId: string }) =>
    apiClient.post<OrderDetail>('/customer/orders', payload).then((r) => r.data),

  getByTable: (tableId: string) =>
    apiClient.get<OrderDetail[]>('/orders').then(({ data }) =>
      data.find((order) => order.session.table.id === tableId &&
        order.status !== 'COMPLETED' && order.status !== 'CANCELLED') ?? null),

  getById: (id: string) =>
    apiClient.get<OrderDetail>(`/orders/${id}`).then((r) => r.data),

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

  prioritizeItem: (_orderId: string, itemId: string) =>
    apiClient.post(`/kitchen/order-items/${itemId}/priority`, {}).then((r) => r.data),

  // Cashier
  getPendingPayment: () =>
    apiClient.get<unknown>('/orders?pageSize=50').then((r) => {
      const list = toOrderList(r.data)
      return list.filter((o: any) => o.status === 'SERVED' || o.status === 'IN_PROGRESS' || o.status === 'CONFIRMED')
    }),

  processPayment: (sessionId: string, payload: ProcessPaymentPayload) =>
    apiClient.post<Order>(`/bills`, { sessionId, ...payload }).then((r) => r.data),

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
