import apiClient from '@/services/api.client'
import type { Table, TableMapData, SplitOrderItemsPayload } from '@/types/table.types'
import type { WaiterAssignmentRecord } from '@/utils/waiterAssignment'

export const tableService = {
  getAll: () =>
    apiClient.get<any[]>('/operations/tables').then((r) => {
      const data = Array.isArray(r.data) ? r.data : []
      return data.map((t) => ({
        ...t,
        name: t.name || t.tableNumber,
        tableNumber: t.tableNumber || t.name,
        floor: Number.isFinite(Number(t.floor)) ? Number(t.floor) : t.floor,
        capacity: Number.isFinite(Number(t.capacity)) ? Number(t.capacity) : t.capacity,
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

  mergeTables: (tableIds: string[], primaryTableId: string) =>
    apiClient
      .post('/operations/tables/merge', { tableIds, primaryTableId })
      .then((r) => r.data),

  splitOrderItems: (sourceTableId: string, payload: SplitOrderItemsPayload) =>
    apiClient.post(`/operations/tables/${sourceTableId}/split-items`, payload).then((r) => r.data),

  listWaiterAssignments: () =>
    apiClient.get<WaiterAssignmentRecord[]>('/operations/waiter-assignments').then((r) =>
      Array.isArray(r.data) ? r.data : [],
    ),

  createWaiterAssignment: (payload: {
    tableId: string
    waiterId: string
    expectedRosterVersion: number
    operationId: string
    shiftAssignmentId?: string
  }) =>
    apiClient.post<WaiterAssignmentRecord>('/operations/waiter-assignments', payload).then((r) => r.data),

  reassignWaiterAssignment: (
    assignmentId: string,
    payload: { waiterId: string; operationId: string; shiftAssignmentId?: string },
  ) =>
    apiClient
      .post<WaiterAssignmentRecord>(`/operations/waiter-assignments/${assignmentId}/reassign`, payload)
      .then((r) => r.data),

  endWaiterAssignment: (assignmentId: string) =>
    apiClient
      .patch<WaiterAssignmentRecord>(`/operations/waiter-assignments/${assignmentId}/end`)
      .then((r) => r.data),

  getUpcomingPreOrders: () =>
    apiClient.get<any[]>('/operations/waiter/upcoming-preorders').then((r) =>
      Array.isArray(r.data) ? r.data : [],
    ),

  seatPreOrderReservation: (
    reservationId: string,
    payload: { tableIds: string[]; primaryTableId: string; pushToKitchen?: boolean },
  ) =>
    apiClient
      .post(`/operations/waiter/reservations/${reservationId}/seat`, payload)
      .then((r) => r.data),

  pushPreOrderToKitchen: (reservationId: string) =>
    apiClient
      .post(`/operations/waiter/reservations/${reservationId}/push-kitchen`, {})
      .then((r) => r.data),

  lookupMemberByPhone: (phone: string) =>
    apiClient
      .get<{
        found: boolean
        member: {
          id: string
          fullName: string
          phone: string
          email: string | null
          orderCount: number
          reservationCount: number
          isVip: boolean
        } | null
      }>('/operations/members/lookup', { params: { phone } })
      .then((r) => r.data),
}
