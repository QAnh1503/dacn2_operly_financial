'use client'

import { useMemo, useState } from 'react'
import { Modal, Platform, Pressable, ScrollView, StyleSheet, Text, View, type ViewStyle } from 'react-native'
import { ChevronRight, X } from 'lucide-react-native'
import { menuDishTranslations, type Locale } from '../../../i18n/translations'
import { menuDishes } from '../../../data/menuForecast'
import { orders, type OrderStatus } from '../../../data/operations'
import { copy, Panel, ScreenFrame, Stat, styles, Tag } from '../ai/shared'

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
const currency = (amount: number) => `₫${amount.toLocaleString('en-US')}`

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
  const [orderStatuses, setOrderStatuses] = useState<Record<string, OrderStatus>>({})
  const [selectedCode, setSelectedCode] = useState<string | null>(null)
  const selected = orders.find((order) => order.order_code === selectedCode)
  const shown = useMemo(
    () => orders.filter((order) => filter === 'ALL' || (orderStatuses[order.order_code] ?? order.status) === filter),
    [filter, orderStatuses],
  )
  const changeStatus = (status: OrderStatus) => {
    if (selected) setOrderStatuses((previous) => ({ ...previous, [selected.order_code]: status }))
  }
  const label = (value: string) => (locale === 'VI' ? (viStatus[value] ?? value) : value.replaceAll('_', ' '))
  const dishLabel = (name: string) => {
    const dish = menuDishes.find((item) => item.name === name)
    return dish ? menuDishTranslations[locale][dish.sku] : name
  }
  const sourceLabel = (source: string) =>
    locale === 'VI' ? (source === 'QR Self-Order' ? 'Khách tự gọi qua QR' : source.replace('Waiter:', 'Phục vụ:')) : source
  const noteLabel = (note: string) =>
    locale === 'VI'
      ? ({
          'Less spicy': 'Ít cay',
          'No ice': 'Không đá',
          'No scallions': 'Không hành lá',
          'Mild broth': 'Nước dùng ít cay',
          'Extra herbs': 'Thêm rau thơm',
        } as Record<string, string>)[note] ?? note
      : note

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
          label={copy(locale, 'Active orders', 'Đơn đang mở')}
          value={`${orders.filter((order) => !['COMPLETED', 'CANCELLED'].includes(order.status)).length}`}
          detail={copy(locale, 'Across active dining sessions', 'Trong các phiên ăn đang mở')}
        />
        <Stat
          label={copy(locale, 'In progress', 'Đang thực hiện')}
          value={`${orders.filter((order) => order.status === 'IN_PROGRESS').length}`}
          detail={copy(locale, 'Kitchen and service', 'Bếp và phục vụ')}
        />
        <Stat
          label={copy(locale, 'Today sales', 'Doanh thu hôm nay')}
          value={currency(orders.reduce((sum, order) => sum + order.total_amount, 0))}
          detail={copy(locale, 'Order total', 'Tổng giá trị đơn hàng')}
        />
      </View>

      <Panel
        title={copy(locale, 'Live orders', 'Đơn hàng trực tiếp')}
        description={copy(
          locale,
          'Filter by the v2.1 OrderStatus enum; open an order to inspect its dining session and kitchen items.',
          'Lọc theo OrderStatus v2.1; mở đơn để xem phiên ăn và món bếp.',
        )}
      >
        <View style={[styles.row, { flexWrap: 'wrap', gap: 6, marginBottom: 13 }]}>
          {statuses.map((status) => (
            <Pressable
              key={status}
              accessibilityRole="button"
              accessibilityState={{ selected: filter === status }}
              onPress={() => setFilter(status)}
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

        {shown.map((order) => {
          const current = orderStatuses[order.order_code] ?? order.status
          return (
            <Pressable
              key={order.order_code}
              accessibilityRole="button"
              onPress={() => setSelectedCode(order.order_code)}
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
                  <Text style={orderStyles.code}>{order.order_code}</Text>
                  <Tag tone={statusTone(current) as any}>{label(current)}</Tag>
                </View>
                <Text style={orderStyles.description}>
                  {order.table_number} · {order.session_code}
                </Text>
                <Text style={orderStyles.meta}>{sourceLabel(order.source)}</Text>
              </View>
              <Text style={orderStyles.amount}>{currency(order.total_amount)}</Text>
              <ChevronRight size={15} color="#A4AAB4" />
            </Pressable>
          )
        })}

        {!shown.length ? (
          <Text style={orderStyles.empty}>
            {copy(locale, 'No orders match this status.', 'Không có đơn hàng phù hợp trạng thái này.')}
          </Text>
        ) : null}
      </Panel>

      <Modal visible={Boolean(selected)} transparent animationType="fade" onRequestClose={() => setSelectedCode(null)}>
        <View style={orderStyles.overlay}>
          <Pressable
            accessibilityLabel={copy(locale, 'Close order details', 'Đóng chi tiết đơn')}
            onPress={() => setSelectedCode(null)}
            style={orderStyles.backdrop}
          />
          {selected ? (
            <ScrollView style={[orderStyles.modal, modalShadow]} contentContainerStyle={{ paddingBottom: 8 }}>
              <View style={orderStyles.modalHead}>
                <View style={{ flex: 1 }}>
                  <Text style={orderStyles.code}>
                    {selected.order_code} · {selected.table_number}
                  </Text>
                  <Text style={orderStyles.modalTitle}>{copy(locale, 'Order details', 'Chi tiết đơn hàng')}</Text>
                </View>
                <Pressable accessibilityLabel={copy(locale, 'Close', 'Đóng')} onPress={() => setSelectedCode(null)}>
                  <X size={18} color="#68707D" />
                </Pressable>
              </View>

              <View style={orderStyles.session}>
                <Text style={orderStyles.sessionTitle}>{copy(locale, 'Dining session', 'Phiên dùng bữa')}</Text>
                <Text style={orderStyles.description}>
                  {selected.session_code} · {selected.customer_count} {copy(locale, 'guests', 'khách')} ·{' '}
                  {locale === 'VI' ? (selected.floor === 'Floor 1' ? 'Tầng 1' : 'Tầng 2') : selected.floor}
                </Text>
                <Text style={orderStyles.meta}>
                  {copy(locale, 'Source', 'Nguồn')}: {sourceLabel(selected.source)}
                </Text>
              </View>

              <Text style={orderStyles.sectionTitle}>{copy(locale, 'Order items', 'Món đã gọi')}</Text>
              {selected.items.map((item, index) => (
                <View key={`${selected.order_code}-${index}`} style={orderStyles.item}>
                  <View style={{ flex: 1 }}>
                    <Text style={orderStyles.itemName}>
                      {item.quantity} × {dishLabel(item.name)}
                    </Text>
                    <Text style={orderStyles.meta}>
                      {currency(item.unit_price)} {copy(locale, 'each', 'mỗi món')}
                      {item.notes ? ` · ${copy(locale, 'Note', 'Ghi chú')}: ${noteLabel(item.notes)}` : ''}
                    </Text>
                    {item.item_status === 'REJECTED' ? (
                      <Text style={orderStyles.error}>
                        {copy(locale, 'Rejection reason', 'Lý do từ chối')}:{' '}
                        {locale === 'VI' && 'rejection_reason' in item
                          ? item.rejection_reason === 'Out of stock'
                            ? 'Hết hàng'
                            : item.rejection_reason
                          : 'rejection_reason' in item
                            ? item.rejection_reason
                            : ''}
                      </Text>
                    ) : null}
                  </View>
                  <Tag tone={statusTone(item.item_status) as any}>{label(item.item_status)}</Tag>
                </View>
              ))}

              <View style={orderStyles.total}>
                <Text style={orderStyles.sectionTitle}>{copy(locale, 'Total amount', 'Tổng thanh toán')}</Text>
                <Text style={orderStyles.amount}>{currency(selected.total_amount)}</Text>
              </View>

              <Text style={orderStyles.sectionTitle}>{copy(locale, 'Quick status transition', 'Chuyển trạng thái nhanh')}</Text>
              <View style={orderStyles.transitions}>
                {(['CONFIRMED', 'IN_PROGRESS', 'SERVED', 'COMPLETED', 'CANCELLED'] as OrderStatus[]).map((status) => (
                  <Pressable
                    key={status}
                    accessibilityRole="button"
                    onPress={() => changeStatus(status)}
                    style={({ pressed }: { pressed: boolean }) => [
                      orderStyles.transition,
                      {
                        backgroundColor: (orderStatuses[selected.order_code] ?? selected.status) === status ? '#FFF3E8' : '#FFFFFF',
                        borderColor: (orderStatuses[selected.order_code] ?? selected.status) === status ? '#FF6B00' : '#E5E7EB',
                        transform: [{ scale: pressed ? 0.98 : 1 }],
                      },
                    ]}
                  >
                    <Text style={orderStyles.transitionText}>{label(status)}</Text>
                  </Pressable>
                ))}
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
  transitions: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  transition: { borderWidth: 1, borderRadius: 8, paddingHorizontal: 9, paddingVertical: 8 },
  transitionText: { fontSize: 8, fontWeight: '700', color: '#444B55' },
})