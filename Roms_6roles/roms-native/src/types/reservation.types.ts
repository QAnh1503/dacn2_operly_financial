import type { Table } from './table.types'
import type { User } from './user.types'

export type ReservationStatus = 'PENDING' | 'CONFIRMED' | 'COMPLETED' | 'CANCELLED'
export type DepositStatus = 'PENDING' | 'PAID' | 'REFUNDED'

export interface ReservationItem {
  id?: string
  reservationId?: string
  menuItemId: string
  quantity: number
  unitPrice: number | string
  notes?: string | null
  menuItem?: {
    id: string
    name: string
    price: number | string
    imageUrl?: string | null
    description?: string | null
  }
}

export interface EmailNotificationStatus {
  status: 'SENT' | 'NOT_CONFIGURED' | 'NO_EMAIL' | 'FAILED' | 'SKIPPED_UNPAID' | string
  sent: boolean
  recipient: string | null
  messageId?: string
  reason?: string
}

export interface Reservation {
  id: string
  customerId?: string | null
  customer?: User | null
  guestName: string
  guestPhone: string
  specialRequest?: string | null
  tableId?: string | null
  table?: Table | null
  partySize: number
  reservationTime: string // ISO datetime từ backend
  depositAmount: number | string
  depositStatus: DepositStatus
  status: ReservationStatus
  createdAt: string
  updatedAt?: string
  preOrderTotal?: string
  remainingAmount?: string
  reservationItems?: ReservationItem[]
  emailNotification?: EmailNotificationStatus
  isRejected?: boolean
  rejectionReason?: string | null
  paymentInfo?: {
    paymentStatus:
      | 'NOT_REQUIRED'
      | 'AWAITING_APPROVAL'
      | 'AWAITING_PAYMENT'
      | 'PENDING_VERIFICATION'
      | 'PAID'
      | 'CANCELLED'
    paymentReference: string | null
    qrPayload: string | null
    transferSubmittedAt: string | null
    confirmedAt: string | null
  }
}

/** Payload tạo đặt bàn mới */
export interface CreateReservationPayload {
  guestName: string
  guestPhone: string
  reservationTime: string // ISO datetime
  partySize: number
  specialRequest?: string
  tableId?: string
  depositAmount?: number
  depositStatus?: DepositStatus
  items?: {
    menuItemId: string
    quantity: number
    unitPrice?: number
    notes?: string
  }[]
}

/** Payload check-in */
export interface CheckInPayload {
  id: string
  tableId?: string
}
