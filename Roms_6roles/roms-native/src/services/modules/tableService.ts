import apiClient from '@/services/api.client'
import type { Table, TableMapData } from '@/types/table.types'

export const tableService = {
  getAll: () =>
    apiClient.get<any[]>('/operations/tables').then((r) => {
      const data = Array.isArray(r.data) ? r.data : []
      return data.map((t) => ({
        ...t,
        name: t.name || t.tableNumber,
        tableNumber: t.tableNumber || t.name,
        zone: t.zone || (t.tableNumber?.toUpperCase().includes('VIP') ? 'VIP' : t.tableNumber?.toUpperCase().includes('BAR') ? 'BAR' : 'INDOOR'),
      })) as Table[]
    }),

  getMap: () =>
    apiClient.get<TableMapData>('/operations/tables').then((r) => r.data),

  getById: (id: string) =>
    apiClient.get<Table>(`/operations/tables/${id}`).then((r) => r.data),

  create: (payload: { tableNumber: string; floor?: number; capacity?: number }) =>
    apiClient.post<Table>('/operations/tables', payload).then((r) => r.data),

  update: (id: string, payload: { tableNumber?: string; floor?: number; capacity?: number; status?: Table['status'] }) =>
    apiClient.patch<Table>(`/operations/tables/${id}`, payload).then((r) => r.data),

  updateStatus: (id: string, status: Table['status'], expectedUpdatedAt?: string) =>
    apiClient.patch<Table>(`/operations/tables/${id}/status`, { status, expectedUpdatedAt }).then((r) => r.data),

  rotateQr: (id: string) =>
    apiClient.post(`/admin/tables/${id}/qr/rotate`, {}).then((r) => r.data),

  delete: (id: string) =>
    apiClient.delete(`/operations/tables/${id}`).then((r) => r.data),

  mergeTables: (sourceIds: string[], targetId: string) =>
    apiClient
      .post('/operations/tables/merge', { sourceTableIds: sourceIds, targetTableId: targetId })
      .then((r) => r.data),

  splitTable: (tableId: string) =>
    apiClient.post(`/operations/tables/${tableId}/split`).then((r) => r.data),
}
