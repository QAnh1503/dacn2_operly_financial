import apiClient from '@/services/api.client'

export interface InventoryItem {
  id: string
  name: string
  itemName: string
  unit: string
  currentStock: number
  minStockLevel: number
  minAlertThreshold: number
  category?: string
  sku?: string
  unitCost: number
  isLow: boolean
  updatedAt: string
}

export interface StockMovement {
  id: string
  inventoryItemId: string
  movementType: 'IN_RECEIPT' | 'OUT_COOKING' | 'WASTE_SPOILED' | 'ADJUSTMENT'
  quantity: number | string
  balanceAfter: number | string
  note?: string | null
  createdAt: string
}

export interface StockReceiptDetail {
  id: string
  inventoryItemId: string
  itemName: string
  unit: string
  quantity: number
  unitPrice: number
}

export interface StockReceipt {
  id: string
  receiptCode: string
  supplierName: string | null
  totalCost: number
  createdAt: string
  managerName?: string
  details: StockReceiptDetail[]
}

export interface CreateInventoryPayload {
  itemName: string
  unit: string
  currentStock?: number
  minAlertThreshold?: number
  category?: string
  sku?: string
}

export interface UpdateInventoryPayload {
  itemName?: string
  unit?: string
  minAlertThreshold?: number
  category?: string
  sku?: string
}

export interface AdjustStockPayload {
  deltaQuantity: number
  movementType?: 'IN_RECEIPT' | 'OUT_COOKING' | 'WASTE_SPOILED' | 'ADJUSTMENT'
  note?: string
}

export interface CreateReceiptPayload {
  supplierName?: string
  details: {
    inventoryItemId: string
    quantity: number
    unitPrice: number
  }[]
}

function normalizeItem(raw: any): InventoryItem {
  const currentStock = Number(raw.currentStock ?? 0)
  const minAlertThreshold = Number(raw.minAlertThreshold ?? raw.minStockLevel ?? 0)
  return {
    ...raw,
    name: raw.name ?? raw.itemName ?? '',
    itemName: raw.itemName ?? raw.name ?? '',
    currentStock,
    minAlertThreshold,
    minStockLevel: minAlertThreshold,
    unitCost: Number(raw.unitCost ?? 0),
    isLow: raw.isLow ?? currentStock <= minAlertThreshold,
  }
}

export const inventoryService = {
  getAll: () =>
    apiClient.get<any[]>('/inventory/items').then((r) => (Array.isArray(r.data) ? r.data.map(normalizeItem) : [])),

  getById: (id: string) =>
    apiClient.get<any>(`/inventory/items/${id}`).then((r) => normalizeItem(r.data)),

  getLowStock: () =>
    apiClient.get<any[]>('/inventory/low-stock').then((r) => (Array.isArray(r.data) ? r.data.map(normalizeItem) : [])),

  getMovements: (id: string) =>
    apiClient.get<StockMovement[]>(`/inventory/items/${id}/movements`).then((r) => (Array.isArray(r.data) ? r.data : [])),

  getReceipts: () =>
    apiClient.get<StockReceipt[]>('/inventory/receipts').then((r) => r.data),

  create: (payload: CreateInventoryPayload) =>
    apiClient.post<any>('/inventory/items', payload).then((r) => normalizeItem(r.data)),

  update: (id: string, payload: UpdateInventoryPayload) =>
    apiClient.patch<any>(`/inventory/items/${id}`, payload).then((r) => normalizeItem(r.data)),

  delete: (id: string) =>
    apiClient.delete(`/inventory/items/${id}`).then((r) => r.data),

  reportUnavailable: (id: string, reason: string) =>
    apiClient.post(`/inventory/items/${id}/unavailable`, { reason }).then((r) => r.data),

  adjustStock: (id: string, payload: AdjustStockPayload) =>
    apiClient
      .post<any>(`/inventory/items/${id}/adjustments`, {
        quantity: payload.deltaQuantity,
        movementType: payload.movementType ?? 'ADJUSTMENT',
        note: payload.note,
      })
      .then((r) => normalizeItem(r.data)),

  createReceipt: (payload: CreateReceiptPayload) =>
    apiClient.post<StockReceipt>('/inventory/receipts', payload).then((r) => r.data),
}
