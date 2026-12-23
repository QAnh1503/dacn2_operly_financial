// @ts-nocheck
'use client'

import { useMemo, useState } from 'react'
import { ActivityIndicator, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View, type ViewStyle } from 'react-native'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { ChevronLeft, ChevronRight, Search, UserCheck, UserRound, X } from 'lucide-react-native'
import type { Locale } from '../../../i18n/translations'
import { useSocketMultiple } from '@/hooks/useSocket'
import { orderService } from '@/services/modules/orderService'
import { copy, Panel, ScreenFrame, Stat, styles, Tag } from '../ai/shared'

type OrderStatus = 'CREATED' | 'IN_PROGRESS' | 'SERVED' | 'COMPLETED' | 'CANCELLED'

const PAGE_SIZE = 10
const statuses: (OrderStatus | 'ALL')[] = ['ALL', 'CREATED', 'IN_PROGRESS', 'SERVED', 'COMPLETED', 'CANCELLED']
const viStatus: Record<string, string> = {
  ALL: 'Tất cả',
  CREATED: 'Mới tạo',
  IN_PROGRESS: 'Đang thực hiện',
  SERVED: 'Đã phục vụ',
  COMPLETED: 'Hoàn tất',
  CANCELLED: 'Đã hủy',
  PENDING: 'Đang chờ',
  COOKING: 'Đang nấu',
  READY: 'Sẵn sàng',
  REJECTED: 'Từ chối',
}
const statusTone = (status: string) =>
  status === 'COMPLETED' || status === 'SERVED' || status === 'READY'
    ? 'green'
    : status === 'CANCELLED' || status === 'REJECTED'
      ? 'red'
      : status === 'IN_PROGRESS' || status === 'COOKING'
        ? 'orange'
        : 'gray'

const currency = (amount: number | string) =>
  `$${Number(amount || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`

const modalShadow: ViewStyle =
  Platform.select<ViewStyle>({
    web: { boxShadow: '0 20px 60px rgba(15, 15, 18, 0.18)' } as ViewStyle,
    default: {
      shadowColor: '#0F0F12',
      shadowOffset: { width: 0, height: 20 },
      shadowOpacity: 0.18,
      shadowRadius: 30,
      elevation: 12,
    },
  }) ?? {}

const getWaiterName = (order: any): string | null =>
  order?.waiter?.fullName ??
  order?.session?.table?.waiterAssignments?.[0]?.waiter?.fullName ??
  null

const getCustomerName = (order: any): { name: string | null; phone?: string | null } => {
  if (order?.customer?.fullName) {
    return { name: order.customer.fullName, phone: order.customer.phone ?? null }
  }
  if (order?.session?.reservation?.guestName) {
    return { name: order.session.reservation.guestName, phone: order.session.reservation.guestPhone ?? null }
  }
  return { name: null, phone: null }
}

export function OrderManagementScreen({ locale }: { locale: Locale }) {
  const queryClient = useQueryClient()
  const [filter, setFilter] = useState<(typeof statuses)[number]>('ALL')
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [selectedId, setSelectedId] = useState<string | null>(null)

  const invalidateOrders = () => {
    void queryClient.invalidateQueries({ queryKey: ['manager', 'orders'] })
    void queryClient.invalidateQueries({ queryKey: ['manager', 'order-detail'] })
  }

  useSocketMultiple([
    { name: 'order:new', handler: invalidateOrders },
    { name: 'order:item-updated', handler: invalidateOrders },
    { name: 'order:ready', handler: invalidateOrders },
    { name: 'order:served', handler: invalidateOrders },
    { name: 'bill:updated', handler: invalidateOrders },
    { name: 'bill:paid', handler: invalidateOrders },
  ])

  const ordersQuery = useQuery({
    queryKey: ['manager', 'orders', filter, search, page],
    queryFn: () =>
      orderService.getPage({
        page,
        pageSize: PAGE_SIZE,
        ...(filter !== 'ALL' ? { status: filter } : {}),
        ...(search.trim() ? { search: search.trim() } : {}),
      }),
    staleTime: 0,
    refetchOnMount: 'always',
    refetchInterval: 8_000,
  })

  const orders = useMemo(() => {
    const raw = Array.isArray(ordersQuery.data?.data) ? [...ordersQuery.data.data] : []
    const scoped = filter === 'ALL' ? raw : raw.filter((o: any) => o?.status === filter)
    return scoped.sort((a: any, b: any) => {
      const tb = new Date(b?.createdAt ?? 0).getTime()
      const ta = new Date(a?.createdAt ?? 0).getTime()
      return tb - ta
    })
  }, [filter, ordersQuery.data])
  const pagination = ordersQuery.data?.pagination ?? { page: 1, pageSize: PAGE_SIZE, total: 0, pageCount: 1 }

  const detailQuery = useQuery({
    queryKey: ['manager', 'order-detail', selectedId],
    queryFn: () => orderService.getById(selectedId!),
    enabled: Boolean(selectedId),
  })

  const selectedSummary = orders.find((order: any) => order.id === selectedId)
  const selected = detailQuery.data ?? selectedSummary

  const label = (value: string) => (locale === 'VI' ? (viStatus[value] ?? value) : value.replaceAll('_', ' '))

  return (
    <ScreenFrame
      locale={locale}
      title={copy(locale, 'Order Management', 'Quản lý đơn hàng')}
      subtitle={copy(
        locale,
        'Dining sessions, customer & waiter info, search and pagination.',
        'Phiên ăn, thông tin khách hàng & phục vụ, tìm kiếm và phân trang.',
      )}
    >
      <View style={styles.statGrid}>
        <Stat
          label={copy(locale, 'Total matching orders', 'Tổng đơn phù hợp')}
          value={`${pagination.total}`}
          detail={copy(locale, `Page ${pagination.page} of ${Math.max(1, pagination.pageCount)}`, `Trang ${pagination.page} / ${Math.max(1, pagination.pageCount)}`)}
        />
        <Stat
          label={copy(locale, 'In progress (page)', 'Đang thực hiện (trang)')}
          value={`${orders.filter((order: any) => order.status === 'IN_PROGRESS').length}`}
          detail={copy(locale, 'Kitchen and service', 'Bếp và phục vụ')}
        />
        <Stat
          label={copy(locale, 'Page sales', 'Doanh thu trang này')}
          value={currency(orders.reduce((sum: number, order: any) => sum + Number(order.totalAmount || 0), 0))}
          detail={copy(locale, `${orders.length} orders on page`, `${orders.length} đơn trên trang`)}
        />
      </View>

      <Panel
        title={copy(locale, 'Live orders', 'Danh sách đơn hàng')}
        description={copy(
          locale,
          'Filter by status, search by order code, table, customer or waiter.',
          'Lọc theo trạng thái, tìm theo mã đơn, bàn, khách hàng hoặc nhân viên phục vụ.',
        )}
      >
        <View style={orderStyles.searchWrap}>
          <Search size={14} color="#9298A3" />
          <TextInput
            value={search}
            onChangeText={(txt) => {
              setSearch(txt)
              setPage(1)
            }}
            placeholder={copy(locale, 'Search order code, table, customer, waiter...', 'Tìm mã đơn, bàn, khách hàng, phục vụ...')}
            placeholderTextColor="#9298A3"
            style={orderStyles.searchInput}
          />
          {search ? (
            <Pressable onPress={() => { setSearch(''); setPage(1) }}>
              <X size={14} color="#9298A3" />
            </Pressable>
          ) : null}
        </View>

        <View style={[styles.row, { flexWrap: 'wrap', gap: 6, marginBottom: 13 }]}>
          {statuses.map((status) => (
            <Pressable
              key={status}
              accessibilityRole="button"
              accessibilityState={{ selected: filter === status }}
              onPress={() => {
                setFilter(status)
                setPage(1)
              }}
              style={({ pressed, hovered }: { pressed: boolean; hovered?: boolean }) => [
                orderStyles.filter,
                {
                  backgroundColor: filter === status ? '#FFF3E8' : hovered ? '#F9FAFB' : '#F4F5F6',
                  borderColor: filter === status || hovered ? '#FF6B00' : 'transparent',
                  transform: [{ scale: pressed ? 0.98 : 1 }],
                },
              ]}
            >
              <Text style={{ fontSize: 9, fontWeight: '700', color: filter === status ? '#E96500' : '#717782' }}>
                {label(status)}
              </Text>
            </Pressable>
          ))}
        </View>

        {ordersQuery.isLoading ? (
          <View style={{ padding: 24, alignItems: 'center' }}>
            <ActivityIndicator color="#FF6B00" />
          </View>
        ) : null}

        {orders.map((order: any) => {
          const tableLabel = order.session?.table?.tableNumber ? `Table ${order.session.table.tableNumber}` : 'Table --'
          const sessionCode = order.session?.sessionCode ?? '--'
          const customer = getCustomerName(order)
          const customerDisplay = customer.name ?? copy(locale, 'Walk-in guest', 'Khách tại bàn')
          const waiterName = getWaiterName(order)

          return (
            <Pressable
              key={order.id}
              accessibilityRole="button"
              onPress={() => setSelectedId(order.id)}
              style={({ pressed, hovered }: { pressed: boolean; hovered?: boolean }) => [
                orderStyles.order,
                {
                  backgroundColor: hovered ? '#FFF3E8' : '#FFFFFF',
                  borderColor: hovered ? '#FF6B00' : '#ECEEF1',
                  transform: [{ scale: pressed ? 0.99 : 1 }],
                },
              ]}
            >
              <View style={{ flex: 1, minWidth: 210 }}>
                <View style={orderStyles.rowHead}>
                  <Text style={orderStyles.code}>{order.orderCode}</Text>
                  <Tag tone={statusTone(order.status) as any}>{label(order.status)}</Tag>
                </View>
                <Text style={orderStyles.description}>
                  {tableLabel} · {sessionCode}
                </Text>
                <View style={orderStyles.peopleRow}>
                  <View style={orderStyles.personPill}>
                    <UserRound size={11} color="#EA580C" />
                    <Text style={orderStyles.personText}>
                      {copy(locale, 'Customer', 'Khách')}: {customerDisplay}
                    </Text>
                  </View>
                  {waiterName ? (
                    <View style={orderStyles.personPill}>
                      <UserCheck size={11} color="#15803D" />
                      <Text style={orderStyles.personText}>
                        {copy(locale, 'Waiter', 'Phục vụ')}: {waiterName}
                      </Text>
                    </View>
                  ) : null}
                </View>
                <Text style={orderStyles.meta}>
                  {order.createdAt ? new Date(order.createdAt).toLocaleString() : '--'}
                </Text>
              </View>
              <Text style={orderStyles.amount}>{currency(order.totalAmount)}</Text>
              <ChevronRight size={15} color="#A4AAB4" />
            </Pressable>
          )
        })}

        {!ordersQuery.isLoading && !orders.length ? (
          <Text style={orderStyles.empty}>
            {copy(locale, 'No orders match this filter.', 'Không có đơn hàng phù hợp.')}
          </Text>
        ) : null}

        {pagination.pageCount > 1 ? (
          <View style={orderStyles.paginationRow}>
            <Pressable
              disabled={page <= 1}
              onPress={() => setPage((p) => Math.max(1, p - 1))}
              style={[orderStyles.pageBtn, page <= 1 && orderStyles.pageBtnDisabled]}
            >
              <ChevronLeft size={14} color={page <= 1 ? '#CBD5E1' : '#374151'} />
              <Text style={[orderStyles.pageBtnText, page <= 1 && { color: '#CBD5E1' }]}>
                {copy(locale, 'Prev', 'Trước')}
              </Text>
            </Pressable>
            <Text style={orderStyles.pageInfo}>
              {copy(locale, `Page ${page} / ${pagination.pageCount}`, `Trang ${page} / ${pagination.pageCount}`)} ({pagination.total})
            </Text>
            <Pressable
              disabled={page >= pagination.pageCount}
              onPress={() => setPage((p) => Math.min(pagination.pageCount, p + 1))}
              style={[orderStyles.pageBtn, page >= pagination.pageCount && orderStyles.pageBtnDisabled]}
            >
              <Text style={[orderStyles.pageBtnText, page >= pagination.pageCount && { color: '#CBD5E1' }]}>
                {copy(locale, 'Next', 'Sau')}
              </Text>
              <ChevronRight size={14} color={page >= pagination.pageCount ? '#CBD5E1' : '#374151'} />
            </Pressable>
          </View>
        ) : null}
      </Panel>

      <Modal visible={Boolean(selected)} transparent animationType="fade" onRequestClose={() => setSelectedId(null)}>
        <View style={orderStyles.overlay}>
          <Pressable
            accessibilityLabel={copy(locale, 'Close order details', 'Đóng chi tiết đơn')}
            onPress={() => setSelectedId(null)}
            style={orderStyles.backdrop}
          />
          {selected ? (
            <ScrollView style={[orderStyles.modal, modalShadow]} contentContainerStyle={{ paddingBottom: 8 }}>
              <View style={orderStyles.modalHead}>
                <View style={{ flex: 1 }}>
                  <Text style={orderStyles.code}>
                    {selected.orderCode} · Table {selected.session?.table?.tableNumber ?? '--'}
                  </Text>
                  <Text style={orderStyles.modalTitle}>{copy(locale, 'Order details', 'Chi tiết đơn hàng')}</Text>
                </View>
                <Pressable accessibilityLabel={copy(locale, 'Close', 'Đóng')} onPress={() => setSelectedId(null)}>
                  <X size={18} color="#68707D" />
                </Pressable>
              </View>

              <View style={orderStyles.session}>
                <Text style={orderStyles.sessionTitle}>{copy(locale, 'Dining session', 'Phiên dùng bữa')}</Text>
                <Text style={orderStyles.description}>
                  {selected.session?.sessionCode ?? '--'} · {selected.session?.customerCount ?? 2} {copy(locale, 'guests', 'khách')}
                </Text>
                {(() => {
                  const selectedCust = getCustomerName(selected)
                  return (
                    <Text style={orderStyles.meta}>
                      {copy(locale, 'Customer', 'Khách hàng')}: {selectedCust.name ?? copy(locale, 'Walk-in guest', 'Khách tại bàn')}
                      {selectedCust.phone ? ` (${selectedCust.phone})` : ''}
                    </Text>
                  )
                })()}
                {getWaiterName(selected) ? (
                  <Text style={orderStyles.meta}>
                    {copy(locale, 'Waiter', 'Nhân viên phục vụ')}: {getWaiterName(selected)}
                  </Text>
                ) : null}
                <Text style={orderStyles.meta}>
                  {copy(locale, 'Status', 'Trạng thái')}: {label(selected.status)}
                </Text>
              </View>

              <Text style={orderStyles.sectionTitle}>{copy(locale, 'Order items', 'Món đã gọi')}</Text>
              {detailQuery.isLoading ? (
                <ActivityIndicator color="#FF6B00" style={{ marginVertical: 12 }} />
              ) : (
                (selected.orderItems ?? selected.items ?? []).map((item: any, index: number) => (
                  <View key={item.id ?? `${selected.id}-${index}`} style={orderStyles.item}>
                    <View style={{ flex: 1 }}>
                      <Text style={orderStyles.itemName}>
                        {item.quantity} × {item.menuItem?.name ?? item.name ?? 'Menu Item'}
                      </Text>
                      <Text style={orderStyles.meta}>
                        {currency(item.unitPrice ?? item.unit_price)} {copy(locale, 'each', 'mỗi món')}
                        {item.notes ? ` · ${copy(locale, 'Note', 'Ghi chú')}: ${item.notes}` : ''}
                      </Text>
                      {item.itemStatus === 'REJECTED' && item.rejectionReason ? (
                        <Text style={orderStyles.error}>
                          {copy(locale, 'Rejection reason', 'Lý do từ chối')}: {item.rejectionReason}
                        </Text>
                      ) : null}
                    </View>
                    <Tag tone={statusTone(item.itemStatus ?? item.item_status ?? 'PENDING') as any}>
                      {label(item.itemStatus ?? item.item_status ?? 'PENDING')}
                    </Tag>
                  </View>
                ))
              )}

              <View style={orderStyles.total}>
                <Text style={orderStyles.sectionTitle}>{copy(locale, 'Total amount', 'Tổng thanh toán')}</Text>
                <Text style={orderStyles.amount}>{currency(selected.totalAmount)}</Text>
              </View>
            </ScrollView>
          ) : null}
        </View>
      </Modal>
    </ScreenFrame>
  )
}

const orderStyles = StyleSheet.create({
  searchWrap: { flexDirection: 'row', alignItems: 'center', gap: 8, height: 38, paddingHorizontal: 10, borderWidth: 1, borderColor: '#ECEEF1', borderRadius: 9, marginBottom: 10, backgroundColor: '#FFFFFF' },
  searchInput: { flex: 1, fontSize: 11, color: '#111827', borderWidth: 0, backgroundColor: 'transparent' },
  filter: { paddingHorizontal: 9, paddingVertical: 7, borderRadius: 8, borderWidth: 1 },
  order: { minHeight: 72, flexDirection: 'row', alignItems: 'center', gap: 9, padding: 11, marginTop: 8, borderWidth: 1, borderRadius: 11 },
  rowHead: { flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' },
  code: { fontSize: 11, fontWeight: '800', color: '#0F0F12' },
  description: { fontSize: 10, color: '#555D69', marginTop: 5 },
  peopleRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 5 },
  personPill: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 7, paddingVertical: 3, borderRadius: 6, backgroundColor: '#F8FAFC', borderWidth: 1, borderColor: '#E2E8F0' },
  personText: { fontSize: 9, fontWeight: '600', color: '#334155' },
  meta: { fontSize: 9, color: '#9298A3', marginTop: 4 },
  amount: { fontSize: 11, fontWeight: '800', color: '#0F0F12' },
  empty: { padding: 20, textAlign: 'center', color: '#858B96', fontSize: 11 },
  paginationRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 14, paddingTop: 12, borderTopWidth: 1, borderColor: '#F0F1F3' },
  pageBtn: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 10, paddingVertical: 7, borderRadius: 8, borderWidth: 1, borderColor: '#E5E7EB', backgroundColor: '#FFFFFF' },
  pageBtnDisabled: { opacity: 0.5 },
  pageBtnText: { fontSize: 10, fontWeight: '700', color: '#374151' },
  pageInfo: { fontSize: 10, fontWeight: '700', color: '#6B7280' },
  overlay: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 14, backgroundColor: 'rgba(15,15,18,.4)' },
  backdrop: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0 },
  modal: { width: '100%', maxWidth: 590, maxHeight: '92%', padding: 19, borderRadius: 16, backgroundColor: '#FFFFFF' },
  modalHead: { flexDirection: 'row', alignItems: 'flex-start', marginBottom: 13 },
  modalTitle: { fontSize: 16, fontWeight: '800', color: '#0F0F12', marginTop: 4 },
  session: { padding: 12, borderRadius: 10, backgroundColor: '#F8F9FA', marginBottom: 14 },
  sessionTitle: { fontSize: 10, fontWeight: '800', color: '#0F0F12' },
  sectionTitle: { fontSize: 11, fontWeight: '800', color: '#0F0F12', marginTop: 10, marginBottom: 6 },
  item: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 10, borderTopWidth: 1, borderColor: '#F0F1F3' },
  itemName: { fontSize: 11, fontWeight: '700', color: '#252A32' },
  error: { fontSize: 9, color: '#DC2626', marginTop: 4 },
  total: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderTopWidth: 1, borderColor: '#ECEEF1', paddingTop: 11, marginTop: 5 },
})
