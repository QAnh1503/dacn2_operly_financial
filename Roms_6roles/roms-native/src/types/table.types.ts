export type TableStatus = 'AVAILABLE' | 'RESERVED' | 'OCCUPIED' | 'CLEANING'

export interface Table {
  id: string
  name: string          // Ví dụ: "B01", "VIP-01"
  tableNumber?: string
  capacity: number
  floor: number         // Tầng / khu vực
  zone?: string          // "INDOOR" | "OUTDOOR" | "VIP" | "BAR"
  status: TableStatus
  qrCodeToken?: string
  currentOrderId?: string | null
  xPosition?: number     // Vị trí trong sơ đồ 2D
  yPosition?: number
  diningSessions?: any[]
  reservations?: any[]
  mergeGroup?: {
    groupId: string
    primaryTableId: string
    primaryTableNumber: string
    tableIds: string[]
    tableNumbers: string[]
  } | null
  createdAt?: string
  updatedAt?: string
}

export type TableMapData = Table[]

/** Payload dùng cho Waiter khi merge bàn */
export interface MergeTablesPayload {
  tableIds: string[]
  primaryTableId: string
}

export interface SplitOrderItemsPayload {
  targetTableId: string
  items: { orderItemId: string; quantity: number }[]
}
