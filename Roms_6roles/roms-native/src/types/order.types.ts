import type { MenuItem } from './menu.types'
import type { Table } from './table.types'
import type { User } from './user.types'

export type OrderStatus = 'CREATED' | 'PENDING' | 'CONFIRMED' | 'IN_PROGRESS' | 'COOKING' | 'READY' | 'SERVED' | 'COMPLETED' | 'PAID' | 'CANCELLED'
export type OrderItemStatus = 'PENDING' | 'CONFIRMED' | 'COOKING' | 'READY' | 'SERVED' | 'REJECTED' | 'CANCELLED'
export type PaymentMethod = 'CASH' | 'BANK_TRANSFER' | 'E_WALLET'

export interface OrderItem {
  id: string
  orderId: string
  menuItemId: string
  menuItem: MenuItem
  quantity: number
  unitPrice: number
  note: string | null
  status: OrderItemStatus
  rejectedReason: string | null
  isPriority: boolean
}

export interface WaiterBoardOrderLine {
  id: string
  quantity: number
  notes: string | null
  itemStatus: OrderItemStatus
  menuItem: Pick<MenuItem, 'name'>
}

export interface WaiterBoardOrder {
  id: string
  orderCode: string
  status: OrderStatus
  totalAmount: number | string
  sessionId: string
  session: {
    id: string
    sessionCode: string
    customerCount: number
    status: string
    table: {
      id: string
      tableNumber: string
      floor: number
      capacity: number
      status: string
    }
  }
  orderItems: WaiterBoardOrderLine[]
}

export interface Order {
  id: string
  orderCode?: string
  tableId: string
  table: Table
  sessionId?: string
  session?: {
    id: string
    sessionCode?: string
    customerCount?: number
    table?: { id: string; tableNumber?: string | number; floor?: number } | null
  } | null
  orderItems?: OrderItem[]
  customerId: string | null
  waiterId: string | null
  waiter: User | null
  status: OrderStatus
  items: OrderItem[]
  subtotal: number
  discountAmount: number
  totalAmount: number
  paymentMethod: PaymentMethod | null
  paidAt: string | null
  createdAt: string
  updatedAt: string
}

/** Payload gọi món từ Client QR hoặc Waiter */
export interface CreateOrderPayload {
  tableId: string
  items: {
    menuItemId: string
    quantity: number
    note?: string
  }[]
}

/** Payload thêm item vào order đang mở */
export interface AddOrderItemsPayload {
  items: {
    menuItemId: string
    quantity: number
    note?: string
  }[]
}

/** Payload thanh toán */
export interface ProcessPaymentPayload {
  paymentMethod: PaymentMethod
  memberPhone?: string
  couponCode?: string
  splitCount?: number
  idempotencyKey?: string
  amountPaid?: number
}

/** Response KDS — simplified order for kitchen display */
export interface KitchenOrderItem {
  id: string
  orderId: string
  orderCode: string
  tableId: string
  tableName: string
  waiterName: string
  menuItemId: string
  menuItemName: string
  categoryName: string
  quantity: number
  note: string | null
  status: OrderItemStatus
  rejectionReason?: string | null
  isPriority: boolean
  isAvailable: boolean
  createdAt: string
  recipes?: {
    id: string
    inventoryItemId: string
    itemName: string
    unit: string
    quantityRequired: number
    currentStock: number
    minAlertThreshold: number
  }[]
}
