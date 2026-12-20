// @ts-nocheck
'use client'

import { useMemo, useState } from 'react'
import { ActivityIndicator, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, View, type ViewStyle } from 'react-native'
import { useInfiniteQuery, useQuery } from '@tanstack/react-query'
import { ChevronRight, X } from 'lucide-react-native'
import type { Locale } from '../../../i18n/translations'
import { orderService } from '@/services/modules/orderService'
import { copy, Panel, ScreenFrame, Stat, styles, Tag } from '../ai/shared'

type OrderStatus = 'CREATED' | 'CONFIRMED' | 'IN_PROGRESS' | 'SERVED' | 'COMPLETED' | 'CANCELLED'

const statuses: (OrderStatus | 'ALL')[] = ['ALL', 'CREATED', 'CONFIRMED', 'IN_PROGRESS', 'SERVED', 'COMPLETED', 'CANCELLED']
const viStatus: Record<string, string> = {
  ALL: 'Tất cả',
  CREATED: 'Mới tạo',
  CONFIRMED: 'Đã xác nhận',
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

export function OrderManagementScreen({ locale }: { locale: Locale }) {
  const [filter, setFilter] = useState<(typeof statuses)[number]>('ALL')
  const [selectedId, setSelectedId] = useState<string | null>(null)

  const ordersQuery = useInfiniteQuery({
    queryKey: ['manager', 'orders', filter],
    queryFn: ({ pageParam }) => orderService.getPage({
      page: pageParam,
      pageSize: 30,
      status: filter === 'ALL' ? undefined : filter,
    }),
    initialPageParam: 1,
    getNextPageParam: (lastPage) => lastPage.pagination.page < lastPage.pagination.pageCount
      ? lastPage.pagination.page + 1
      : undefined,
    retry: false,
    staleTime: 15_000,
    refetchOnWindowFocus: false,
  })

  const orders = useMemo(() => ordersQuery.data?.pages.flatMap(page => page.data) ?? [], [ordersQuery.data])
  const totalMatchingOrders = ordersQuery.data?.pages[0]?.pagination.total ?? 0

  const detailQuery = useQuery({
    queryKey: ['manager', 'order-detail', selectedId],
    queryFn: () => orderService.getById(selectedId!),
    enabled: Boolean(selectedId),
  })

  const selectedSummary = orders.find((order: any) => order.id === selectedId)
  const selected = detailQuery.data ?? selectedSummary

  const shown = useMemo(
      () => orders,
    [orders],
  )

  const label = (value: string) => (locale === 'VI' ? (viStatus[value] ?? value) : value.replaceAll('_', ' '))

  return (
    <ScreenFrame
      locale={locale}
      title={copy(locale, 'Order Management', 'Quản lý đơn hàng')}
      subtitle={copy(
        locale,
        'Dining sessions, kitchen tickets, and order status transitions.',
        'Phiên ăn, phiếu bếp và chuyển trạng thái đơn hàng.',
      )}
    >
      <View style={styles.statGrid}>
        <Stat
          label={copy(locale, 'Matching orders', 'Đơn phù hợp')}
          value={`${totalMatchingOrders}`}
          detail={copy(locale, 'Count returned by the database', 'Tổng số từ database')}
        />
        <Stat
          label={copy(locale, 'In progress', 'Đang thực hiện')}
          value={`${orders.length}`}
          detail={copy(locale, 'Rows loaded so far', 'Số dòng đã tải')}
        />
        <Stat
          label={copy(locale, 'Recent sales', 'Doanh thu gần đây')}
          value={currency(orders.reduce((sum: number, order: any) => sum + Number(order.totalAmount || 0), 0))}
          detail={copy(locale, 'Value on loaded rows', 'Giá trị các dòng đã tải')}
        />
      </View>

      <Panel
        title={copy(locale, 'Live orders', 'Đơn hàng trực tiếp')}
        description={copy(
          locale,
          'Loaded from PostgreSQL via GET /api/v1/orders.',
          'Tải trực tiếp từ PostgreSQL qua GET /api/v1/orders.',
        )}
      >
        <View style={[styles.row, { flexWrap: 'wrap', gap: 6, marginBottom: 13 }]}>
          {statuses.map((status) => (
            <Pressable
              key={status}
              accessibilityRole="button"
              accessibilityState={{ selected: filter === status }}
              onPress={() => { setSelectedId(null); setFilter(status) }}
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
            <Text style={orderStyles.meta}>{copy(locale, 'Loading orders…', 'Đang tải đơn hàng…')}</Text>
          </View>
        ) : null}

        {ordersQuery.isError ? (
          <View style={orderStyles.errorBox}>
            <Text style={orderStyles.error}>{copy(locale, 'Orders could not be loaded. Check the API connection.', 'Không tải được đơn hàng. Hãy kiểm tra kết nối API.')}</Text>
            <Pressable accessibilityRole="button" onPress={() => void ordersQuery.refetch()} style={orderStyles.retry}>
              <Text style={orderStyles.retryText}>{copy(locale, 'Retry', 'Thử lại')}</Text>
            </Pressable>
          </View>
        ) : null}

        {shown.map((order: any) => {
          const tableLabel = order.session?.table?.tableNumber ? `Table ${order.session.table.tableNumber}` : 'Table --'
          const sessionCode = order.session?.sessionCode ?? '--'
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
                <Text style={orderStyles.meta}>
                  {order.createdAt ? new Date(order.createdAt).toLocaleString() : '--'}
                </Text>
              </View>
              <Text style={orderStyles.amount}>{currency(order.totalAmount)}</Text>
              <ChevronRight size={15} color="#A4AAB4" />
            </Pressable>
          )
        })}

        {!ordersQuery.isLoading && !ordersQuery.isError && !shown.length ? (
          <Text style={orderStyles.empty}>
            {copy(locale, 'No orders match this status.', 'Không có đơn hàng phù hợp trạng thái này.')}
          </Text>
        ) : null}

        {ordersQuery.hasNextPage ? (
          <Pressable
            accessibilityRole="button"
            disabled={ordersQuery.isFetchingNextPage}
            onPress={() => void ordersQuery.fetchNextPage()}
            style={orderStyles.loadMore}
          >
            {ordersQuery.isFetchingNextPage ? <ActivityIndicator color="#E96500" /> : null}
            <Text style={orderStyles.retryText}>
              {ordersQuery.isFetchingNextPage
                ? copy(locale, 'Loading…', 'Đang tải…')
                : copy(locale, `Load more (${orders.length} of ${totalMatchingOrders})`, `Tải thêm (${orders.length}/${totalMatchingOrders})`)}
            </Text>
          </Pressable>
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
                <Text style={orderStyles.meta}>
                  {copy(locale, 'Status', 'Trạng thái')}: {label(selected.status)}
                </Text>
              </View>

              <Text style={orderStyles.sectionTitle}>{copy(locale, 'Order items', 'Món đã gọi')}</Text>
              {detailQuery.isLoading ? (
                <ActivityIndicator color="#FF6B00" style={{ marginVertical: 12 }} />
              ) : detailQuery.isError ? (
                <View style={orderStyles.errorBox}>
                  <Text style={orderStyles.error}>{copy(locale, 'Order details could not be loaded.', 'Không tải được chi tiết đơn hàng.')}</Text>
                  <Pressable onPress={() => void detailQuery.refetch()} style={orderStyles.retry}>
                    <Text style={orderStyles.retryText}>{copy(locale, 'Retry', 'Thử lại')}</Text>
                  </Pressable>
                </View>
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
  filter: { paddingHorizontal: 9, paddingVertical: 7, borderRadius: 8, borderWidth: 1 },
  order: { minHeight: 72, flexDirection: 'row', alignItems: 'center', gap: 9, padding: 11, marginTop: 8, borderWidth: 1, borderRadius: 11 },
  rowHead: { flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' },
  code: { fontSize: 11, fontWeight: '800', color: '#0F0F12' },
  description: { fontSize: 10, color: '#555D69', marginTop: 5 },
  meta: { fontSize: 9, color: '#9298A3', marginTop: 4 },
  amount: { fontSize: 11, fontWeight: '800', color: '#0F0F12' },
  empty: { padding: 20, textAlign: 'center', color: '#858B96', fontSize: 11 },
  errorBox: { padding: 14, borderRadius: 10, backgroundColor: '#FFF7ED', borderWidth: 1, borderColor: '#FDBA74', gap: 9 },
  retry: { alignSelf: 'flex-start', paddingHorizontal: 12, paddingVertical: 8, borderRadius: 8, backgroundColor: '#FFF0E8' },
  retryText: { color: '#E96500', fontSize: 11, fontWeight: '800' },
  loadMore: { minHeight: 40, marginTop: 12, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, borderRadius: 9, backgroundColor: '#FFF0E8' },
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
