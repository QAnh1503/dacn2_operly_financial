import { useMemo, useState } from 'react'
import { ActivityIndicator, Modal, Pressable, RefreshControl, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Bell, ClipboardList, Utensils } from 'lucide-react-native'
import { useAuth } from '@/hooks/useAuth'
import { tableService } from '@/services/modules/tableService'
import { orderService } from '@/services/modules/orderService'
import type { Table } from '@/types/table.types'

type WaiterLine = { id: string; quantity: number; itemStatus: string; menuItem?: { name?: string }; notes?: string | null }
type WaiterOrder = {
  id: string
  orderCode: string
  status: string
  totalAmount: number | string
  sessionId: string
  session: { id: string; sessionCode: string; table: { id: string; tableNumber: string } }
  orderItems: WaiterLine[]
}

const statusText: Record<string, string> = {
  AVAILABLE: 'Free · Trống', RESERVED: 'Reserved · Đã đặt', OCCUPIED: 'Occupied · Đang dùng', CLEANING: 'Cleaning · Đang dọn',
}

export default function WaiterFloorScreen() {
  const { width } = useWindowDimensions()
  const { user, logout } = useAuth()
  const client = useQueryClient()
  const [selectedTableId, setSelectedTableId] = useState<string | null>(null)
  const columns = width >= 1200 ? 4 : width >= 780 ? 3 : width >= 520 ? 2 : 1

  const tablesQuery = useQuery({ queryKey: ['waiter', 'tables'], queryFn: tableService.getAll, refetchInterval: 10000 })
  const ordersQuery = useQuery({
    queryKey: ['waiter', 'active-orders'],
    queryFn: () => orderService.getAll({ status: 'IN_PROGRESS', pageSize: 50 }) as unknown as Promise<WaiterOrder[]>,
    refetchInterval: 5000,
  })
  const refresh = () => Promise.all([
    client.invalidateQueries({ queryKey: ['waiter', 'tables'] }),
    client.invalidateQueries({ queryKey: ['waiter', 'active-orders'] }),
  ])
  const serveMutation = useMutation({
    mutationFn: ({ orderId, itemId }: { orderId: string; itemId: string }) => orderService.serveItem(orderId, itemId),
    onSuccess: refresh,
  })
  const callMutation = useMutation({ mutationFn: orderService.callCashier, onSuccess: refresh })
  const cleaningMutation = useMutation({
    mutationFn: (table: Table) => tableService.updateStatus(table.id, 'AVAILABLE', table.updatedAt),
    onSuccess: refresh,
  })

  const tables = tablesQuery.data ?? []
  const orders = useMemo(() => ordersQuery.data ?? [], [ordersQuery.data])
  const selectedTable = tables.find((table) => table.id === selectedTableId) ?? null
  const selectedSession = selectedTable?.diningSessions?.[0]
  const selectedOrders = useMemo(
    () => selectedSession ? orders.filter((order) => order.sessionId === selectedSession.id) : [],
    [orders, selectedSession],
  )
  const readyCount = orders.reduce((count, order) => count + order.orderItems.filter((item) => item.itemStatus === 'READY').length, 0)
  const showError = tablesQuery.isError || ordersQuery.isError || serveMutation.isError || callMutation.isError

  const tableWidth = width < 520 ? '100%' : `${100 / columns - 1.5}%`

  return (
    <View style={styles.root}>
      <View style={styles.topBar}>
        <View style={styles.brandRow}>
          <Utensils color="#F5E7BD" size={22} />
          <Text style={styles.brand}>ROMS</Text>
          <Text style={styles.workspace}>WAITER FLOOR · KHU VỰC PHỤC VỤ</Text>
        </View>
        <View style={styles.topActions}>
          <View style={styles.userChip}><Text style={styles.userText}>{user?.fullName ?? 'Waiter'}</Text></View>
          <Pressable onPress={() => void logout()} style={styles.signOut}><Text style={styles.signOutText}>Sign out · Đăng xuất</Text></Pressable>
        </View>
      </View>

      <View style={styles.headingBar}>
        <View>
          <Text style={styles.heading}>Floor 1 · Sảnh nhà hàng</Text>
          <Text style={styles.subheading}>Assigned tables and live order service · Bàn được phân công và món đang phục vụ</Text>
        </View>
        <View style={styles.alertBadge}><Bell color="#FFFFFF" size={16} /><Text style={styles.alertText}>Ready dishes · Món sẵn sàng: {readyCount}</Text></View>
      </View>

      <View style={styles.legend}>
        {(['AVAILABLE', 'RESERVED', 'OCCUPIED', 'CLEANING'] as const).map((status) => (
          <View key={status} style={styles.legendItem}><View style={[styles.dot, { backgroundColor: statusColor(status) }]} /><Text style={styles.legendText}>{statusText[status]}</Text></View>
        ))}
      </View>

      <ScrollView contentContainerStyle={styles.content} refreshControl={<RefreshControl refreshing={tablesQuery.isRefetching || ordersQuery.isRefetching} onRefresh={() => void refresh()} tintColor="#0F766E" />}>
        {tablesQuery.isLoading || ordersQuery.isLoading ? <ActivityIndicator color="#0F766E" size="large" style={{ margin: 32 }} /> : null}
        {showError ? <Text accessibilityRole="alert" style={styles.error}>Live waiter data or an action could not be loaded. Check access and retry. · Không tải được dữ liệu hoặc thao tác. Hãy kiểm tra quyền và thử lại.</Text> : null}
        {!tablesQuery.isLoading && !tablesQuery.isError && tables.length === 0 ? <Text style={styles.empty}>No tables are assigned to this waiter. · Chưa có bàn được phân công cho nhân viên này.</Text> : null}
        <View style={styles.tableGrid}>
          {tables.map((table) => {
            const activeSession = table.diningSessions?.[0]
            const tableOrders = activeSession ? orders.filter((order) => order.sessionId === activeSession.id) : []
            const lineCount = tableOrders.reduce((sum, order) => sum + order.orderItems.length, 0)
            return (
              <Pressable key={table.id} onPress={() => setSelectedTableId(table.id)} style={[styles.tableCard, { width: tableWidth, borderColor: statusColor(table.status) }]}>
                <View style={styles.tableCardHead}>
                  <Text style={styles.tableNumber}>{table.tableNumber ?? table.name}</Text>
                  <Text style={[styles.statusBadge, { color: statusColor(table.status), backgroundColor: `${statusColor(table.status)}18` }]}>{table.status}</Text>
                </View>
                <Text style={styles.tableMeta}>{table.capacity} seats · {table.floor === 1 ? 'Floor 1' : `Floor ${table.floor}`}</Text>
                <View style={styles.tableCardFoot}>
                  <ClipboardList color="#0F766E" size={15} />
                  <Text style={styles.tableFootText}>{activeSession ? `${lineCount} active lines · ${activeSession.customerCount} guests` : 'No active session'}</Text>
                </View>
              </Pressable>
            )
          })}
        </View>
      </ScrollView>

      <Modal visible={Boolean(selectedTable)} transparent animationType="fade" onRequestClose={() => setSelectedTableId(null)}>
        <View style={styles.modalBackdrop}>
          <Pressable onPress={() => setSelectedTableId(null)} style={StyleSheet.absoluteFill} accessibilityLabel="Close table details" />
          <View style={styles.modal}>
            <View style={styles.modalHeader}>
              <View style={{ flex: 1 }}>
                <Text style={styles.modalTitle}>Table {selectedTable?.tableNumber ?? selectedTable?.name} · Bàn {selectedTable?.tableNumber ?? selectedTable?.name}</Text>
                <Text style={styles.tableMeta}>{selectedTable ? statusText[selectedTable.status] : ''} · {selectedSession?.sessionCode ?? 'No active dining session'}</Text>
              </View>
              <Pressable onPress={() => setSelectedTableId(null)} style={styles.closeButton}><Text style={styles.closeText}>×</Text></Pressable>
            </View>
            <ScrollView style={styles.orderList}>
              {selectedOrders.flatMap((order) => order.orderItems.map((line) => ({ order, line }))).map(({ order, line }) => (
                <View key={line.id} style={styles.lineCard}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.lineTitle}>{line.quantity} × {line.menuItem?.name ?? 'Menu item'}</Text>
                    <Text style={styles.tableMeta}>{order.orderCode} · {line.itemStatus}{line.notes ? ` · ${line.notes}` : ''}</Text>
                  </View>
                  {line.itemStatus === 'READY' ? (
                    <Pressable disabled={serveMutation.isPending} onPress={() => serveMutation.mutate({ orderId: order.id, itemId: line.id })} style={[styles.serveButton, serveMutation.isPending && { opacity: 0.5 }]}>
                      <Text style={styles.serveText}>✓ Served · Đã phục vụ</Text>
                    </Pressable>
                  ) : null}
                </View>
              ))}
              {selectedOrders.length === 0 ? <Text style={styles.empty}>No active orders for this table. · Không có đơn đang xử lý ở bàn này.</Text> : null}
            </ScrollView>
            {selectedSession?.id ? (
              <Pressable disabled={callMutation.isPending} onPress={() => callMutation.mutate(selectedSession.id)} style={styles.callButton}>
                <Text style={styles.callText}>{callMutation.isPending ? 'Sending…' : 'Call cashier · Báo thu ngân'}</Text>
              </Pressable>
            ) : null}
            {selectedTable?.status === 'CLEANING' ? (
              <Pressable disabled={cleaningMutation.isPending} onPress={() => cleaningMutation.mutate(selectedTable)} style={styles.callButton}>
                <Text style={styles.callText}>Finish cleaning · Hoàn tất dọn bàn</Text>
              </Pressable>
            ) : null}
            {serveMutation.isError || callMutation.isError || cleaningMutation.isError ? <Text style={styles.error}>The action was rejected. Reload the table and try again. · Thao tác bị từ chối. Hãy tải lại bàn và thử lại.</Text> : null}
          </View>
        </View>
      </Modal>
    </View>
  )
}

function statusColor(status: Table['status']) {
  return status === 'AVAILABLE' ? '#22C55E' : status === 'RESERVED' ? '#2563EB' : status === 'OCCUPIED' ? '#E11D48' : '#E9A824'
}

const styles = StyleSheet.create({
  root: { flex: 1, minHeight: 0, backgroundColor: '#FFFFFF' },
  topBar: { minHeight: 68, flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 10, paddingHorizontal: 22, backgroundColor: '#203B1D', borderBottomWidth: 3, borderBottomColor: '#EAD395' },
  brandRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  brand: { color: '#FFFFFF', fontSize: 19, fontWeight: '900' },
  workspace: { color: '#D5E3D1', fontSize: 10, fontWeight: '800', marginLeft: 8 },
  topActions: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  userChip: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 20, backgroundColor: '#0F766E' },
  userText: { color: '#FFFFFF', fontSize: 11, fontWeight: '700' },
  signOut: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 8, borderWidth: 1, borderColor: '#B74444' },
  signOutText: { color: '#FFD7D7', fontSize: 11, fontWeight: '700' },
  headingBar: { minHeight: 94, flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 14, paddingHorizontal: 22, paddingVertical: 14, backgroundColor: '#203B1D' },
  heading: { color: '#EAD395', fontSize: 20, fontWeight: '900' },
  subheading: { color: '#E1E6D9', fontSize: 12, marginTop: 4 },
  alertBadge: { flexDirection: 'row', alignItems: 'center', gap: 7, paddingHorizontal: 12, paddingVertical: 9, borderRadius: 8, backgroundColor: '#E93E49' },
  alertText: { color: '#FFFFFF', fontWeight: '800', fontSize: 11 },
  legend: { minHeight: 43, flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-around', gap: 10, paddingHorizontal: 12, borderBottomWidth: 1, borderBottomColor: '#DBE4ED', backgroundColor: '#F8FAFC' },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  dot: { width: 11, height: 11, borderRadius: 6 },
  legendText: { color: '#64748B', fontSize: 11 },
  content: { width: '100%', maxWidth: 1500, alignSelf: 'center', padding: 18 },
  tableGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', gap: 12 },
  tableCard: { minHeight: 112, padding: 15, borderWidth: 1, borderRadius: 15, backgroundColor: '#FFFFFF' },
  tableCardHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  tableNumber: { color: '#101828', fontSize: 18, fontWeight: '900' },
  statusBadge: { borderRadius: 6, paddingHorizontal: 7, paddingVertical: 4, fontSize: 10, fontWeight: '900' },
  tableMeta: { color: '#64748B', fontSize: 11, marginTop: 6 },
  tableCardFoot: { flexDirection: 'row', alignItems: 'center', gap: 7, marginTop: 14 },
  tableFootText: { color: '#0F766E', fontSize: 11, fontWeight: '700' },
  empty: { padding: 22, textAlign: 'center', color: '#64748B', fontSize: 13 },
  error: { padding: 12, margin: 12, borderRadius: 8, color: '#A32020', backgroundColor: '#FCE2E2', fontSize: 12 },
  modalBackdrop: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 14, backgroundColor: 'rgba(15,23,42,.52)' },
  modal: { width: '100%', maxWidth: 720, maxHeight: '90%', padding: 18, borderRadius: 16, backgroundColor: '#FFFFFF' },
  modalHeader: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingBottom: 14, borderBottomWidth: 1, borderBottomColor: '#E2E8F0' },
  modalTitle: { color: '#203B1D', fontSize: 18, fontWeight: '900' },
  closeButton: { width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center', backgroundColor: '#EDF1F4' },
  closeText: { color: '#334155', fontSize: 24, lineHeight: 26 },
  orderList: { maxHeight: 440 },
  lineCard: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 12, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: '#EDF1F4' },
  lineTitle: { color: '#111827', fontSize: 14, fontWeight: '800' },
  serveButton: { minHeight: 40, justifyContent: 'center', paddingHorizontal: 12, borderRadius: 8, backgroundColor: '#16A34A' },
  serveText: { color: '#FFFFFF', fontSize: 11, fontWeight: '900' },
  callButton: { minHeight: 48, alignItems: 'center', justifyContent: 'center', marginTop: 12, borderRadius: 9, backgroundColor: '#0F766E' },
  callText: { color: '#FFFFFF', fontWeight: '900' },
})
