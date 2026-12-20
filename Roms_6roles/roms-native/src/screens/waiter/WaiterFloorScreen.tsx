import { useMemo, useState } from 'react'
import {
  ActivityIndicator,
  Modal,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  Bell,
  CalendarClock,
  Check,
  ClipboardList,
  Globe,
  Layers,
  LogOut,
  Merge,
  RefreshCw,
  Scissors,
  Utensils,
  X,
} from 'lucide-react-native'

import { useAuth } from '@/hooks/useAuth'
import { useClientLocale } from '@/contexts/ClientLocaleContext'
import { attendanceService, type MyAttendanceRecord } from '@/services/modules/attendanceService'
import { orderService } from '@/services/modules/orderService'
import { tableService } from '@/services/modules/tableService'
import { formatCustomerUSD } from '@/utils/formatCustomerUSD'
import {
  extractWaiterFloors,
  filterTablesByFloor,
  resolveActiveFloor,
  summarizeWaiterTable,
} from '@/utils/waiterFloor'
import type { Table } from '@/types/table.types'
import type { WaiterBoardOrder, WaiterBoardOrderLine } from '@/types/order.types'

// ROMS Brand Palette: White surfaces, dark charcoal ink, light gray borders, restrained orange accent.
const COLORS = {
  orange: '#D95D16',
  orangeDark: '#B9470C',
  orangeSoft: '#FFF7ED',
  orangeBorder: '#FDBA74',

  white: '#FFFFFF',
  surfaceSubtle: '#F8F7F5',
  surfaceMuted: '#F3F4F6',

  text: '#1C1917',
  textSecondary: '#57534E',
  muted: '#6B7280',

  border: '#E5E7E8',
  borderStrong: '#D1D5DB',

  availableText: '#166534',
  availableBg: '#F0FDF4',
  availableBorder: '#BBF7D0',
  availableDot: '#228B56',

  occupiedText: '#9A3412',
  occupiedBg: '#FFF7ED',
  occupiedBorder: '#FED7AA',
  occupiedDot: '#D95D16',

  reservedText: '#1E40AF',
  reservedBg: '#EFF6FF',
  reservedBorder: '#BFDBFE',
  reservedDot: '#3B82F6',

  cleaningText: '#854D0E',
  cleaningBg: '#FEFCE8',
  cleaningBorder: '#FDE68A',
  cleaningDot: '#CA8A04',

  readyText: '#991B1B',
  readyBg: '#FEF2F2',
  readyBorder: '#FECACA',

  payingText: '#92400E',
  payingBg: '#FEF3C7',
  payingBorder: '#FDE68A',

  error: '#B91C1C',
  errorSoft: '#FEF2F2',
  errorBorder: '#FECACA',
  successText: '#166534',
  successSoft: '#F0FDF4',
  successBorder: '#BBF7D0',
} as const

const TABLE_QUERY_KEY = ['waiter', 'tables'] as const
const ORDER_QUERY_KEY = ['waiter', 'active-orders'] as const
const ATTENDANCE_QUERY_KEY = ['waiter', 'my-attendance'] as const

function tableStatusLabel(status: Table['status'], t: (vi: string, en: string) => string) {
  switch (status) {
    case 'AVAILABLE': return t('Trống', 'Available')
    case 'RESERVED': return t('Đã đặt', 'Reserved')
    case 'OCCUPIED': return t('Đang phục vụ', 'Serving')
    case 'CLEANING': return t('Đang dọn', 'Cleaning')
  }
}

function tableStatusPalette(status: Table['status']) {
  switch (status) {
    case 'AVAILABLE':
      return {
        text: COLORS.availableText,
        bg: COLORS.availableBg,
        border: COLORS.availableBorder,
        dot: COLORS.availableDot,
      }
    case 'RESERVED':
      return {
        text: COLORS.reservedText,
        bg: COLORS.reservedBg,
        border: COLORS.reservedBorder,
        dot: COLORS.reservedDot,
      }
    case 'OCCUPIED':
      return {
        text: COLORS.occupiedText,
        bg: COLORS.occupiedBg,
        border: COLORS.occupiedBorder,
        dot: COLORS.occupiedDot,
      }
    case 'CLEANING':
      return {
        text: COLORS.cleaningText,
        bg: COLORS.cleaningBg,
        border: COLORS.cleaningBorder,
        dot: COLORS.cleaningDot,
      }
  }
}

async function getAllWaiterOrders(): Promise<WaiterBoardOrder[]> {
  const first = await orderService.getWaiterOrders({ page: 1, pageSize: 100 })
  const remaining = await Promise.all(
    Array.from({ length: Math.max(0, first.pagination.pageCount - 1) }, (_, index) =>
      orderService.getWaiterOrders({ page: index + 2, pageSize: 100 }),
    ),
  )
  return [first, ...remaining].flatMap((page) => page.data)
}

export default function WaiterFloorScreen() {
  const { width } = useWindowDimensions()
  const { user, logout } = useAuth()
  const { locale, isEn, t, toggleLocale } = useClientLocale()
  const queryClient = useQueryClient()

  const [selectedFloor, setSelectedFloor] = useState<number | null>(null)
  const [selectedTableId, setSelectedTableId] = useState<string | null>(null)
  const [alertsVisible, setAlertsVisible] = useState(false)
  const [actionNotice, setActionNotice] = useState<{ text: string; failed?: boolean } | null>(null)

  const columns = width >= 1440 ? 5 : width >= 1100 ? 4 : width >= 760 ? 3 : width >= 440 ? 2 : 1
  const cardWidth = columns === 1 ? '100%' : (`${(100 - (columns - 1) * 1.5) / columns}%` as const)

  const tablesQuery = useQuery({
    queryKey: TABLE_QUERY_KEY,
    queryFn: tableService.getAll,
    retry: false,
    refetchInterval: 15_000,
  })
  const ordersQuery = useQuery({
    queryKey: ORDER_QUERY_KEY,
    queryFn: getAllWaiterOrders,
    retry: false,
    refetchInterval: 10_000,
  })
  const attendanceQuery = useQuery({
    queryKey: ATTENDANCE_QUERY_KEY,
    queryFn: attendanceService.getMine,
    retry: false,
    refetchInterval: 60_000,
  })

  const refresh = () => Promise.all([
    queryClient.invalidateQueries({ queryKey: TABLE_QUERY_KEY }),
    queryClient.invalidateQueries({ queryKey: ORDER_QUERY_KEY }),
    queryClient.invalidateQueries({ queryKey: ATTENDANCE_QUERY_KEY }),
  ])

  const serveMutation = useMutation({
    mutationFn: ({ orderId, itemId }: { orderId: string; itemId: string }) =>
      orderService.serveItem(orderId, itemId),
    onSuccess: async () => {
      await refresh()
      setActionNotice({ text: t('Món đã được backend xác nhận phục vụ.', 'Backend confirmed the dish was served.') })
    },
    onError: (error) => setActionNotice({ text: error.message, failed: true }),
  })
  const paymentCallMutation = useMutation({
    mutationFn: orderService.callCashier,
    onSuccess: async () => {
      await refresh()
      setActionNotice({ text: t('Đã gửi yêu cầu thu ngân.', 'Cashier request sent.') })
    },
    onError: (error) => setActionNotice({ text: error.message, failed: true }),
  })
  const cleaningMutation = useMutation({
    mutationFn: (table: Table) => tableService.updateStatus(table.id, 'AVAILABLE', table.updatedAt),
    onSuccess: async () => {
      await refresh()
      setActionNotice({ text: t('Trạng thái bàn đã được cập nhật.', 'Table status was updated.') })
    },
    onError: (error) => setActionNotice({ text: error.message, failed: true }),
  })
  const checkOutMutation = useMutation({
    mutationFn: attendanceService.checkOut,
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ATTENDANCE_QUERY_KEY })
      setActionNotice({ text: t('Đã ghi nhận kết thúc ca.', 'Shift check-out was recorded.') })
    },
    onError: (error) => setActionNotice({ text: error.message, failed: true }),
  })

  const tables = useMemo(() => tablesQuery.data ?? [], [tablesQuery.data])
  const orders = useMemo(() => ordersQuery.data ?? [], [ordersQuery.data])

  const floors = useMemo(() => extractWaiterFloors(tables), [tables])
  const activeFloor = useMemo(() => resolveActiveFloor(floors, selectedFloor), [floors, selectedFloor])
  const visibleTables = useMemo(
    () => filterTablesByFloor(tables, activeFloor),
    [tables, activeFloor],
  )

  const readyLines = useMemo(
    () => orders.flatMap((order) => order.orderItems
      .filter((line) => line.itemStatus === 'READY')
      .map((line) => ({ order, line }))),
    [orders],
  )

  const activeAttendance = attendanceQuery.data?.find(
    (record: MyAttendanceRecord) => Boolean(record.checkInTime) && !record.checkOutTime,
  )

  const selectedTable = tables.find((table) => table.id === selectedTableId) ?? null
  const selectedSummary = selectedTable ? summarizeWaiterTable(selectedTable, orders) : null
  const selectedSession = selectedSummary?.session ?? null
  const selectedOrders = selectedSummary?.tableOrders ?? []

  const activeFloorGroup = floors.find((item) => item.floor === activeFloor) ?? null
  const floorSummaryText = activeFloorGroup
    ? `${isEn ? activeFloorGroup.labelEn : activeFloorGroup.labelVi} · ${activeFloorGroup.tableCount} ${t('bàn', 'tables')}`
    : t(`Các tầng được phân công (${floors.length})`, `Assigned floors (${floors.length})`)

  const loading = tablesQuery.isLoading || ordersQuery.isLoading
  const refreshing = tablesQuery.isRefetching || ordersQuery.isRefetching
  const hasLiveError = tablesQuery.isError || ordersQuery.isError

  return (
    <SafeAreaView edges={['top']} style={styles.safeArea}>
      {/* TOP BAR */}
      <View style={styles.topBar}>
        <View style={styles.brandBlock}>
          <View style={styles.brandIconWrap}>
            <Utensils size={18} color={COLORS.orange} />
          </View>
          <Text style={styles.brand}>ROMS</Text>
          <View style={styles.workspaceTag}>
            <Text style={styles.workspaceText}>{t('KHU VỰC PHỤC VỤ', 'WAITER FLOOR')}</Text>
          </View>
        </View>

        <View style={styles.topActions}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('Tải lại dữ liệu', 'Reload data')}
            disabled={refreshing}
            onPress={() => void refresh()}
            style={[styles.reloadButton, refreshing && styles.disabledButton]}
          >
            {refreshing ? (
              <ActivityIndicator size="small" color={COLORS.text} />
            ) : (
              <RefreshCw size={15} color={COLORS.text} />
            )}
            <Text style={styles.reloadText}>{t('Tải lại', 'Reload')}</Text>
          </Pressable>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('Thông báo món sẵn sàng', 'Incoming dish alerts')}
            onPress={() => setAlertsVisible(true)}
            style={styles.alertButton}
          >
            <Bell size={16} color={COLORS.white} />
            <Text style={styles.alertButtonText}>{t('Món sẵn sàng', 'Ready')}</Text>
            <View style={styles.alertCountBadge}>
              <Text style={styles.alertCountText}>
                {ordersQuery.isLoading ? '…' : ordersQuery.isError ? '!' : readyLines.length}
              </Text>
            </View>
          </Pressable>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel={isEn ? 'Switch to Vietnamese' : 'Chuyển sang tiếng Anh'}
            onPress={toggleLocale}
            style={styles.languageButton}
          >
            <Globe size={15} color={COLORS.textSecondary} />
            <Text style={styles.languageText}>{isEn ? 'EN' : 'VI'}</Text>
          </Pressable>

          <View style={styles.userChip}>
            <Text style={styles.userName} numberOfLines={1}>{user?.fullName || '—'}</Text>
            <Text style={styles.userRole}>{t('PHỤC VỤ', 'WAITER')}</Text>
          </View>

          <Pressable accessibilityRole="button" onPress={() => void logout()} style={styles.signOutButton}>
            <LogOut size={15} color={COLORS.error} />
            <Text style={styles.signOutText}>{t('Đăng xuất', 'Sign Out')}</Text>
          </Pressable>
        </View>
      </View>

      {/* SHIFT & TITLE BAR */}
      <View style={styles.shiftBar}>
        <View style={styles.shiftHeading}>
          <Text style={styles.pageTitle}>{t('Sơ đồ bàn phục vụ', 'Waiter Floor Plan')}</Text>
          <Text style={styles.pageSubtitle}>
            {floorSummaryText} · {user?.fullName || '—'}
          </Text>
        </View>

        <View style={styles.shiftCard}>
          <CalendarClock size={17} color={COLORS.orange} />
          <View style={styles.shiftCopy}>
            <Text style={styles.shiftName} numberOfLines={1}>
              {activeAttendance?.shiftAssignment?.shift?.name || t('Ca làm việc', 'Shift')}
            </Text>
            <Text style={styles.shiftTime}>
              {attendanceQuery.isError
                ? t('Không tải được dữ liệu ca', 'Shift data unavailable')
                : activeAttendance?.checkInTime
                  ? `${t('Vào ca', 'Checked in')} ${new Date(activeAttendance.checkInTime).toLocaleTimeString(locale === 'vi' ? 'vi-VN' : 'en-US', { hour: '2-digit', minute: '2-digit' })}`
                  : t('Chưa check-in', 'Not checked in')}
            </Text>
          </View>
          {activeAttendance ? (
            <Pressable
              accessibilityRole="button"
              disabled={checkOutMutation.isPending}
              onPress={() => checkOutMutation.mutate(activeAttendance.id)}
              style={[styles.checkOutButton, checkOutMutation.isPending && styles.disabledButton]}
            >
              {checkOutMutation.isPending ? <ActivityIndicator size="small" color={COLORS.white} /> : null}
              <Text style={styles.checkOutText}>{t('Kết thúc ca', 'Check-out')}</Text>
            </Pressable>
          ) : null}
        </View>
      </View>

      {/* FLOOR SELECTOR BAR */}
      {floors.length > 0 ? (
        <View style={styles.floorBar}>
          <View style={styles.floorLabelWrap}>
            <Layers size={15} color={COLORS.textSecondary} />
            <Text style={styles.floorBarTitle}>{t('Chọn tầng:', 'Floor:')}</Text>
          </View>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.floorTabList}
          >
            {floors.map((floorItem) => {
              const active = floorItem.floor === activeFloor
              return (
                <Pressable
                  key={floorItem.floor}
                  accessibilityRole="tab"
                  accessibilityState={{ selected: active }}
                  onPress={() => {
                    setSelectedFloor(floorItem.floor)
                    setSelectedTableId(null)
                  }}
                  style={[styles.floorTab, active && styles.floorTabActive]}
                >
                  <Text style={[styles.floorTabText, active && styles.floorTabTextActive]}>
                    {isEn ? floorItem.labelEn : floorItem.labelVi} ({floorItem.tableCount})
                  </Text>
                </Pressable>
              )
            })}
          </ScrollView>
        </View>
      ) : null}

      {/* STATUS LEGEND */}
      <View style={styles.legend}>
        {(['AVAILABLE', 'OCCUPIED', 'RESERVED', 'CLEANING'] as const).map((status) => {
          const palette = tableStatusPalette(status)
          return (
            <View key={status} style={styles.legendItem}>
              <View style={[styles.legendDot, { backgroundColor: palette.dot }]} />
              <Text style={styles.legendText}>{tableStatusLabel(status, t)}</Text>
            </View>
          )
        })}
        <View style={styles.legendItem}>
          <View style={[styles.legendDot, { backgroundColor: COLORS.readyText }]} />
          <Text style={styles.legendText}>{t('Có món sẵn sàng', 'Dish Ready')}</Text>
        </View>
        <View style={styles.legendItem}>
          <View style={[styles.legendDot, { backgroundColor: COLORS.payingText }]} />
          <Text style={styles.legendText}>{t('Chờ thanh toán', 'Paying')}</Text>
        </View>
      </View>

      {actionNotice ? (
        <View style={[styles.notice, actionNotice.failed && styles.noticeError]}>
          <Text style={[styles.noticeText, actionNotice.failed && styles.noticeErrorText]}>{actionNotice.text}</Text>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('Đóng thông báo', 'Dismiss notice')}
            onPress={() => setActionNotice(null)}
            hitSlop={8}
          >
            <X size={17} color={actionNotice.failed ? COLORS.error : COLORS.successText} />
          </Pressable>
        </View>
      ) : null}

      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => void refresh()}
            tintColor={COLORS.orange}
          />
        }
      >
        {loading ? (
          <View style={styles.loadingWrap}>
            <ActivityIndicator size="large" color={COLORS.orange} />
            <Text style={styles.loadingText}>{t('Đang tải sơ đồ bàn...', 'Loading assigned tables...')}</Text>
          </View>
        ) : null}

        {hasLiveError ? (
          <View style={styles.errorBox}>
            <Text style={styles.errorText}>
              {t(
                'Không tải được danh sách bàn hoặc đơn đang phục vụ từ backend. Vui lòng kiểm tra kết nối và quyền tài khoản.',
                'Could not load assigned tables or active orders from the backend. Please check connection and permissions.',
              )}
            </Text>
            <Pressable accessibilityRole="button" onPress={() => void refresh()} style={styles.retryButton}>
              <Text style={styles.retryText}>{t('Tải lại', 'Retry')}</Text>
            </Pressable>
          </View>
        ) : null}

        {!loading && !tablesQuery.isError && tables.length === 0 ? (
          <View style={styles.emptyBox}>
            <Text style={styles.emptyTitle}>
              {t('Chưa có bàn được phân công cho tài khoản này', 'No tables assigned to this waiter')}
            </Text>
            <Text style={styles.emptyText}>
              {t(
                'Theo chính sách phân quyền ROMS, nhân viên phục vụ chỉ xem và thao tác các bàn đã được Quản lý phân công. Hãy liên hệ Quản lý để phân công bàn rồi bấm "Tải lại".',
                'Under ROMS permission policy, waiters only view and serve tables actively assigned by a Manager. Ask a Manager to assign tables, then tap Reload.',
              )}
            </Text>
            <Pressable accessibilityRole="button" onPress={() => void refresh()} style={styles.retryButton}>
              <Text style={styles.retryText}>{t('Tải lại dữ liệu', 'Reload data')}</Text>
            </Pressable>
          </View>
        ) : null}

        {!loading && activeFloorGroup ? (
          <View style={styles.floorSectionHeader}>
            <Text style={styles.floorSectionTitle}>
              {isEn ? activeFloorGroup.labelEn : activeFloorGroup.labelVi}
            </Text>
            <View style={styles.floorCountPill}>
              <Text style={styles.floorCountText}>
                {visibleTables.length} {t('bàn', 'tables')}
              </Text>
            </View>
          </View>
        ) : null}

        {!loading && tables.length > 0 && visibleTables.length === 0 ? (
          <View style={styles.emptyBox}>
            <Text style={styles.emptyTitle}>
              {t('Không có bàn nào ở tầng này', 'No tables on this floor')}
            </Text>
          </View>
        ) : null}

        <View style={styles.tableGrid}>
          {visibleTables.map((table) => {
            const summary = summarizeWaiterTable(table, orders)
            const selected = table.id === selectedTableId
            const palette = tableStatusPalette(table.status)
            const capacity = typeof table.capacity === 'number' && Number.isFinite(table.capacity) ? table.capacity : null

            return (
              <Pressable
                key={table.id}
                accessibilityRole="button"
                accessibilityState={{ selected }}
                onPress={() => {
                  setActionNotice(null)
                  setSelectedTableId(table.id)
                }}
                style={[
                  styles.tableCard,
                  { width: cardWidth },
                  selected && styles.tableCardSelected,
                ]}
              >
                <View style={styles.tableHead}>
                  <View style={styles.tableTitleGroup}>
                    <View style={[styles.statusAccentDot, { backgroundColor: palette.dot }]} />
                    <Text style={styles.tableNumber}>
                      {t('Bàn', 'Table')} {table.tableNumber || table.name || '—'}
                    </Text>
                  </View>
                  <View
                    style={[
                      styles.statusBadge,
                      { backgroundColor: palette.bg, borderColor: palette.border },
                    ]}
                  >
                    <Text style={[styles.statusBadgeText, { color: palette.text }]}>
                      {tableStatusLabel(table.status, t)}
                    </Text>
                  </View>
                </View>

                <Text style={styles.tableMeta}>
                  {typeof table.floor === 'number' ? `${t(`Tầng ${table.floor}`, `Floor ${table.floor}`)} · ` : ''}
                  {capacity === null ? t('Chưa có sức chứa', 'Capacity unavailable') : `${capacity} ${t('ghế', 'seats')}`}
                </Text>

                {summary.readyCount > 0 || summary.isAwaitingPayment ? (
                  <View style={styles.tableFlagsRow}>
                    {summary.readyCount > 0 ? (
                      <View style={styles.readyFlag}>
                        <Text style={styles.readyFlagText}>
                          {t(`Có ${summary.readyCount} món sẵn sàng`, `${summary.readyCount} dish ready`)}
                        </Text>
                      </View>
                    ) : null}
                    {summary.isAwaitingPayment ? (
                      <View style={styles.payingFlag}>
                        <Text style={styles.payingFlagText}>
                          {t('Chờ thanh toán', 'Awaiting payment')}
                        </Text>
                      </View>
                    ) : null}
                  </View>
                ) : null}

                <View style={styles.tableFoot}>
                  <ClipboardList size={15} color={COLORS.textSecondary} />
                  <Text style={styles.tableFootText} numberOfLines={1}>
                    {summary.session
                      ? summary.lineCount > 0
                        ? `${summary.tableOrders.length} ${t('đơn', 'orders')} · ${summary.lineCount} ${t('món', 'items')}${typeof summary.session.customerCount === 'number' ? ` · ${summary.session.customerCount} ${t('khách', 'guests')}` : ''}`
                        : t('Phiên đang mở · chưa có món', 'Open session · no items')
                      : t('Chưa có phiên phục vụ', 'No active session')}
                  </Text>
                </View>

                {summary.totalAmount !== null ? (
                  <Text style={styles.tableTotal}>{formatCustomerUSD(summary.totalAmount)}</Text>
                ) : null}
              </Pressable>
            )
          })}
        </View>
      </ScrollView>

      {/* TABLE DETAIL MODAL */}
      <Modal visible={Boolean(selectedTable)} transparent animationType="fade" onRequestClose={() => setSelectedTableId(null)}>
        <View style={styles.modalBackdrop}>
          <Pressable style={StyleSheet.absoluteFill} onPress={() => setSelectedTableId(null)} accessibilityRole="button" accessibilityLabel={t('Đóng chi tiết bàn', 'Close table details')} />
          <View style={styles.tableModal}>
            <View style={styles.modalHeader}>
              <View style={styles.modalHeadingCopy}>
                <Text style={styles.modalTitle}>
                  {t('Bàn', 'Table')} {selectedTable?.tableNumber || '—'} · {selectedTable ? tableStatusLabel(selectedTable.status, t) : ''}
                </Text>
                <Text style={styles.modalSubtitle}>
                  {typeof selectedTable?.floor === 'number' ? `${t(`Tầng ${selectedTable.floor}`, `Floor ${selectedTable.floor}`)} · ` : ''}
                  {selectedSession?.sessionCode || t('Không có phiên đang mở', 'No open session')}
                  {selectedSession && typeof selectedSession.customerCount === 'number' ? ` · ${selectedSession.customerCount} ${t('khách', 'guests')}` : ''}
                </Text>
              </View>
              <Pressable accessibilityRole="button" accessibilityLabel={t('Đóng', 'Close')} onPress={() => setSelectedTableId(null)} style={styles.closeButton}>
                <X size={20} color={COLORS.text} />
              </Pressable>
            </View>

            <View style={styles.quickActions}>
              <Pressable disabled accessibilityRole="button" accessibilityState={{ disabled: true }} style={[styles.quickActionButton, styles.quickActionDisabled]}>
                <Merge size={17} color={COLORS.muted} />
                <Text style={styles.quickActionDisabledText}>{t('Ghép bàn', 'Merge Table')}</Text>
              </Pressable>
              <Pressable disabled accessibilityRole="button" accessibilityState={{ disabled: true }} style={[styles.quickActionButton, styles.quickActionDisabled]}>
                <Scissors size={17} color={COLORS.muted} />
                <Text style={styles.quickActionDisabledText}>{t('Chuyển món', 'Split Dishes')}</Text>
              </Pressable>
            </View>
            <Text style={styles.blockedNote}>
              {t('Backend hiện chưa có API ghép phiên hoặc chuyển từng món giữa bàn.', 'The backend has no table-session merge or item-transfer API.')}
            </Text>

            {actionNotice ? (
              <View style={[styles.modalNotice, actionNotice.failed && styles.noticeError]}>
                <Text style={[styles.noticeText, actionNotice.failed && styles.noticeErrorText]}>{actionNotice.text}</Text>
              </View>
            ) : null}

            <ScrollView style={styles.orderList} contentContainerStyle={styles.orderListContent}>
              {selectedOrders.flatMap((order) => order.orderItems.map((line) => ({ order, line }))).map(({ order, line }) => (
                <OrderLineCard
                  key={line.id}
                  line={line}
                  order={order}
                  t={t}
                  pending={serveMutation.isPending}
                  onServe={() => {
                    setActionNotice(null)
                    serveMutation.mutate({ orderId: order.id, itemId: line.id })
                  }}
                />
              ))}
              {selectedOrders.length === 0 ? (
                <Text style={styles.emptyText}>{t('Chưa có đơn trong phiên bàn này.', 'There are no orders in this table session.')}</Text>
              ) : null}
            </ScrollView>

            {selectedSession?.id ? (
              <Pressable
                accessibilityRole="button"
                disabled={paymentCallMutation.isPending}
                onPress={() => paymentCallMutation.mutate(selectedSession.id)}
                style={[styles.primaryAction, paymentCallMutation.isPending && styles.disabledButton]}
              >
                <Text style={styles.primaryActionText}>{t('Gọi thu ngân thanh toán', 'Call Cashier')}</Text>
              </Pressable>
            ) : null}

            {selectedTable?.status === 'CLEANING' ? (
              <Pressable
                accessibilityRole="button"
                disabled={cleaningMutation.isPending}
                onPress={() => cleaningMutation.mutate(selectedTable)}
                style={[styles.secondaryAction, cleaningMutation.isPending && styles.disabledButton]}
              >
                <Text style={styles.secondaryActionText}>{t('Hoàn tất dọn bàn', 'Finish Cleaning')}</Text>
              </Pressable>
            ) : null}
          </View>
        </View>
      </Modal>

      {/* DISH ALERTS MODAL */}
      <Modal visible={alertsVisible} transparent animationType="fade" onRequestClose={() => setAlertsVisible(false)}>
        <View style={styles.modalBackdrop}>
          <Pressable style={StyleSheet.absoluteFill} onPress={() => setAlertsVisible(false)} accessibilityRole="button" accessibilityLabel={t('Đóng thông báo món', 'Close dish alerts')} />
          <View style={styles.alertModal}>
            <View style={styles.alertModalHeader}>
              <View style={styles.alertTitleBlock}>
                <Bell size={19} color={COLORS.orange} />
                <Text style={styles.alertModalTitle}>
                  {t('MÓN SẴN SÀNG PHỤC VỤ', 'DISHES READY TO SERVE')} ({ordersQuery.isError ? '!' : readyLines.length})
                </Text>
              </View>
              <Pressable accessibilityRole="button" accessibilityLabel={t('Đóng', 'Close')} onPress={() => setAlertsVisible(false)} style={styles.closeButton}>
                <X size={20} color={COLORS.text} />
              </Pressable>
            </View>

            {ordersQuery.isLoading ? <ActivityIndicator color={COLORS.orange} style={styles.loadingWrap} /> : null}
            {ordersQuery.isError ? (
              <View style={styles.alertError}>
                <Text style={styles.errorText}>{t('Không tải được thông báo món từ backend.', 'Could not load dish alerts from the backend.')}</Text>
                <Pressable accessibilityRole="button" onPress={() => void ordersQuery.refetch()} style={styles.retryButton}>
                  <Text style={styles.retryText}>{t('Thử lại', 'Retry')}</Text>
                </Pressable>
              </View>
            ) : null}
            {!ordersQuery.isLoading && !ordersQuery.isError && readyLines.length === 0 ? (
              <Text style={styles.emptyText}>{t('Hiện không có món nào chờ nhận.', 'There are no dishes waiting for pickup.')}</Text>
            ) : null}
            {actionNotice ? (
              <View style={[styles.modalNotice, actionNotice.failed && styles.noticeError]}>
                <Text style={[styles.noticeText, actionNotice.failed && styles.noticeErrorText]}>{actionNotice.text}</Text>
              </View>
            ) : null}

            <ScrollView style={styles.alertList} contentContainerStyle={styles.alertListContent}>
              {readyLines.map(({ order, line }) => (
                <OrderLineCard
                  key={line.id}
                  line={line}
                  order={order}
                  t={t}
                  pending={serveMutation.isPending}
                  onServe={() => {
                    setActionNotice(null)
                    serveMutation.mutate({ orderId: order.id, itemId: line.id })
                  }}
                />
              ))}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  )
}

function OrderLineCard({
  line,
  order,
  t,
  pending,
  onServe,
}: {
  line: WaiterBoardOrderLine
  order: WaiterBoardOrder
  t: (vi: string, en: string) => string
  pending: boolean
  onServe: () => void
}) {
  const isReady = line.itemStatus === 'READY'
  return (
    <View style={[styles.orderLineCard, isReady && styles.orderLineCardReady]}>
      <View style={styles.orderLineHead}>
        <Text style={[styles.orderStatus, isReady ? styles.readyStatus : styles.otherStatus]}>
          {isReady ? t('SẴN SÀNG TẠI BẾP', 'READY AT KITCHEN') : line.itemStatus}
        </Text>
        <Text style={styles.orderTable}>
          {t('Bàn', 'Table')} {order.session.table.tableNumber || '—'}
        </Text>
      </View>
      <Text style={styles.orderLineName}>{line.quantity} × {line.menuItem?.name || t('Chưa có tên món', 'Dish name unavailable')}</Text>
      <Text style={styles.orderCode}>{order.orderCode || order.id}</Text>
      {line.notes ? <Text style={styles.orderNotes}>{line.notes}</Text> : null}
      {isReady ? (
        <Pressable
          accessibilityRole="button"
          disabled={pending}
          onPress={onServe}
          style={[styles.serveButton, pending && styles.disabledButton]}
        >
          {pending ? <ActivityIndicator size="small" color={COLORS.white} /> : <Check size={17} color={COLORS.white} />}
          <Text style={styles.serveText}>{t('NHẬN MÓN & ĐÁNH DẤU ĐÃ PHỤC VỤ', 'PICKUP & MARK SERVED')}</Text>
        </Pressable>
      ) : null}
    </View>
  )
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: COLORS.white },
  topBar: {
    minHeight: 64,
    paddingHorizontal: 18,
    paddingVertical: 10,
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    backgroundColor: COLORS.white,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  brandBlock: { minHeight: 40, flexDirection: 'row', alignItems: 'center', gap: 10 },
  brandIconWrap: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: COLORS.orangeSoft,
    borderWidth: 1,
    borderColor: COLORS.orangeBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },
  brand: { color: COLORS.text, fontSize: 20, fontWeight: '900', letterSpacing: 0.3 },
  workspaceTag: {
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 7,
    backgroundColor: COLORS.surfaceMuted,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  workspaceText: { color: COLORS.textSecondary, fontSize: 10, fontWeight: '800' },
  topActions: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'flex-end', gap: 8 },
  reloadButton: {
    minHeight: 40,
    paddingHorizontal: 11,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderRadius: 9,
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  reloadText: { color: COLORS.text, fontSize: 12, fontWeight: '700' },
  alertButton: {
    minHeight: 40,
    paddingHorizontal: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    borderRadius: 9,
    backgroundColor: COLORS.orange,
  },
  alertButtonText: { color: COLORS.white, fontSize: 12, fontWeight: '800' },
  alertCountBadge: {
    minWidth: 20,
    height: 20,
    paddingHorizontal: 5,
    borderRadius: 10,
    backgroundColor: COLORS.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  alertCountText: { color: COLORS.orangeDark, fontSize: 11, fontWeight: '900' },
  languageButton: {
    minHeight: 40,
    minWidth: 54,
    paddingHorizontal: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    borderRadius: 9,
    backgroundColor: COLORS.surfaceMuted,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  languageText: { color: COLORS.text, fontWeight: '800', fontSize: 12 },
  userChip: {
    minHeight: 40,
    paddingHorizontal: 10,
    justifyContent: 'center',
    borderRadius: 9,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surfaceSubtle,
  },
  userName: { maxWidth: 170, color: COLORS.text, fontSize: 12, fontWeight: '800' },
  userRole: { color: COLORS.muted, fontSize: 9, fontWeight: '800' },
  signOutButton: {
    minHeight: 40,
    paddingHorizontal: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderRadius: 9,
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  signOutText: { color: COLORS.error, fontSize: 11, fontWeight: '800' },

  shiftBar: {
    minHeight: 74,
    paddingHorizontal: 20,
    paddingVertical: 12,
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 14,
    backgroundColor: COLORS.surfaceSubtle,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  shiftHeading: { flex: 1, minWidth: 220, gap: 4 },
  pageTitle: { color: COLORS.text, fontSize: 19, fontWeight: '900' },
  pageSubtitle: { color: COLORS.textSecondary, fontSize: 12, fontWeight: '600' },
  shiftCard: {
    minHeight: 50,
    maxWidth: 520,
    paddingHorizontal: 12,
    paddingVertical: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 10,
    backgroundColor: COLORS.white,
  },
  shiftCopy: { flex: 1, minWidth: 110 },
  shiftName: { color: COLORS.text, fontSize: 12, fontWeight: '800' },
  shiftTime: { color: COLORS.muted, fontSize: 11, marginTop: 2 },
  checkOutButton: {
    minHeight: 36,
    paddingHorizontal: 11,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    borderRadius: 8,
    backgroundColor: COLORS.orange,
  },
  checkOutText: { color: COLORS.white, fontSize: 11, fontWeight: '800' },

  floorBar: {
    paddingHorizontal: 18,
    paddingVertical: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: COLORS.white,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  floorLabelWrap: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  floorBarTitle: { color: COLORS.textSecondary, fontSize: 12, fontWeight: '800' },
  floorTabList: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  floorTab: {
    minHeight: 36,
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 9,
    backgroundColor: COLORS.surfaceMuted,
    borderWidth: 1,
    borderColor: COLORS.border,
    justifyContent: 'center',
  },
  floorTabActive: {
    backgroundColor: COLORS.orange,
    borderColor: COLORS.orange,
  },
  floorTabText: { color: COLORS.text, fontSize: 12, fontWeight: '700' },
  floorTabTextActive: { color: COLORS.white, fontWeight: '800' },

  legend: {
    minHeight: 40,
    paddingHorizontal: 16,
    paddingVertical: 8,
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 14,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    backgroundColor: COLORS.white,
  },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  legendDot: { width: 9, height: 9, borderRadius: 5 },
  legendText: { color: COLORS.textSecondary, fontSize: 11, fontWeight: '600' },

  content: { width: '100%', maxWidth: 1600, alignSelf: 'center', padding: 18, paddingBottom: 36, gap: 14 },
  loadingWrap: { paddingVertical: 32, alignItems: 'center', gap: 10 },
  loadingText: { color: COLORS.textSecondary, fontSize: 13, fontWeight: '600' },

  errorBox: {
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.errorBorder,
    borderRadius: 12,
    backgroundColor: COLORS.errorSoft,
    gap: 10,
  },
  errorText: { color: COLORS.error, fontSize: 13, lineHeight: 19 },
  retryButton: {
    alignSelf: 'flex-start',
    minHeight: 38,
    paddingHorizontal: 14,
    justifyContent: 'center',
    borderRadius: 8,
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
  },
  retryText: { color: COLORS.text, fontSize: 12, fontWeight: '800' },

  emptyBox: {
    padding: 24,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 14,
    backgroundColor: COLORS.surfaceSubtle,
    alignItems: 'center',
    gap: 10,
  },
  emptyTitle: { color: COLORS.text, fontSize: 16, fontWeight: '900', textAlign: 'center' },
  emptyText: { color: COLORS.textSecondary, fontSize: 13, lineHeight: 20, textAlign: 'center', maxWidth: 560 },

  floorSectionHeader: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  floorSectionTitle: { color: COLORS.text, fontSize: 16, fontWeight: '900' },
  floorCountPill: {
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 999,
    backgroundColor: COLORS.surfaceMuted,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  floorCountText: { color: COLORS.textSecondary, fontSize: 11, fontWeight: '700' },

  tableGrid: {
    width: '100%',
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'flex-start',
    gap: 12,
  },
  tableCard: {
    minWidth: 0,
    minHeight: 132,
    padding: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 14,
    backgroundColor: COLORS.white,
  },
  tableCardSelected: {
    borderWidth: 1.5,
    borderColor: COLORS.orange,
    backgroundColor: COLORS.orangeSoft,
  },
  tableHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  tableTitleGroup: { flexDirection: 'row', alignItems: 'center', gap: 7, flexShrink: 1 },
  statusAccentDot: { width: 8, height: 8, borderRadius: 4 },
  tableNumber: { color: COLORS.text, fontSize: 17, fontWeight: '900' },
  statusBadge: {
    maxWidth: '55%',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
    borderWidth: 1,
  },
  statusBadgeText: { fontSize: 10, fontWeight: '800' },
  tableMeta: { color: COLORS.textSecondary, fontSize: 12, marginTop: 7, fontWeight: '500' },
  tableFlagsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 8 },
  readyFlag: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    backgroundColor: COLORS.readyBg,
    borderWidth: 1,
    borderColor: COLORS.readyBorder,
  },
  readyFlagText: { color: COLORS.readyText, fontSize: 10, fontWeight: '800' },
  payingFlag: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    backgroundColor: COLORS.payingBg,
    borderWidth: 1,
    borderColor: COLORS.payingBorder,
  },
  payingFlagText: { color: COLORS.payingText, fontSize: 10, fontWeight: '800' },
  tableFoot: { flexDirection: 'row', alignItems: 'center', gap: 7, marginTop: 12 },
  tableFootText: { flex: 1, color: COLORS.text, fontSize: 12, fontWeight: '600' },
  tableTotal: { color: COLORS.orangeDark, fontSize: 13, fontWeight: '900', marginTop: 6 },

  notice: {
    minHeight: 40,
    marginHorizontal: 18,
    marginTop: 10,
    paddingHorizontal: 12,
    paddingVertical: 8,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    borderRadius: 9,
    borderWidth: 1,
    borderColor: COLORS.successBorder,
    backgroundColor: COLORS.successSoft,
  },
  noticeError: { backgroundColor: COLORS.errorSoft, borderColor: COLORS.errorBorder },
  noticeText: { flex: 1, color: COLORS.successText, fontSize: 12, fontWeight: '700' },
  noticeErrorText: { color: COLORS.error },

  modalBackdrop: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 14, backgroundColor: 'rgba(28,25,23,0.48)' },
  tableModal: { width: '100%', maxWidth: 740, maxHeight: '92%', padding: 18, borderRadius: 18, backgroundColor: COLORS.white, borderWidth: 1, borderColor: COLORS.border },
  modalHeader: { paddingBottom: 13, flexDirection: 'row', alignItems: 'center', gap: 12, borderBottomWidth: 1, borderBottomColor: COLORS.border },
  modalHeadingCopy: { flex: 1, gap: 4 },
  modalTitle: { color: COLORS.text, fontSize: 18, fontWeight: '900' },
  modalSubtitle: { color: COLORS.textSecondary, fontSize: 12 },
  closeButton: { width: 38, height: 38, alignItems: 'center', justifyContent: 'center', borderRadius: 10, backgroundColor: COLORS.surfaceMuted, borderWidth: 1, borderColor: COLORS.border },
  quickActions: { marginTop: 12, flexDirection: 'row', gap: 9 },
  quickActionButton: { flex: 1, minHeight: 44, paddingHorizontal: 9, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 7, borderWidth: 1, borderRadius: 9 },
  quickActionDisabled: { borderColor: COLORS.border, backgroundColor: COLORS.surfaceMuted },
  quickActionDisabledText: { color: COLORS.muted, fontSize: 12, fontWeight: '700' },
  blockedNote: { color: COLORS.muted, fontSize: 11, lineHeight: 16, marginTop: 7 },
  orderList: { maxHeight: 380, marginTop: 8 },
  orderListContent: { paddingBottom: 5, gap: 8 },
  primaryAction: { minHeight: 46, marginTop: 10, alignItems: 'center', justifyContent: 'center', borderRadius: 9, backgroundColor: COLORS.orange },
  primaryActionText: { color: COLORS.white, fontSize: 13, fontWeight: '800' },
  secondaryAction: { minHeight: 44, marginTop: 8, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: COLORS.orangeBorder, borderRadius: 9, backgroundColor: COLORS.orangeSoft },
  secondaryActionText: { color: COLORS.orangeDark, fontSize: 12, fontWeight: '800' },
  disabledButton: { opacity: 0.58 },

  alertModal: { width: '100%', height: '82%', maxWidth: 650, maxHeight: '88%', overflow: 'hidden', borderRadius: 18, backgroundColor: COLORS.white, borderWidth: 1, borderColor: COLORS.border },
  alertModalHeader: { minHeight: 60, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: COLORS.white, borderBottomWidth: 1, borderBottomColor: COLORS.border },
  alertTitleBlock: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10 },
  alertModalTitle: { color: COLORS.text, fontSize: 15, fontWeight: '900' },
  alertList: { flex: 1, minHeight: 0, paddingHorizontal: 14 },
  alertListContent: { paddingVertical: 12, gap: 10 },
  alertError: { margin: 14, padding: 12, borderRadius: 10, backgroundColor: COLORS.errorSoft, gap: 8 },
  modalNotice: { marginHorizontal: 14, marginTop: 10, padding: 10, borderRadius: 9, borderWidth: 1, borderColor: COLORS.successBorder, backgroundColor: COLORS.successSoft },

  orderLineCard: { padding: 13, borderWidth: 1, borderColor: COLORS.border, borderRadius: 12, backgroundColor: COLORS.white, gap: 7 },
  orderLineCardReady: { borderColor: COLORS.orangeBorder, backgroundColor: COLORS.orangeSoft },
  orderLineHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
  orderStatus: { fontSize: 11, fontWeight: '800' },
  readyStatus: { color: COLORS.orangeDark },
  otherStatus: { color: COLORS.muted },
  orderTable: { color: COLORS.textSecondary, fontSize: 11, fontWeight: '600' },
  orderLineName: { color: COLORS.text, fontSize: 15, fontWeight: '800' },
  orderCode: { color: COLORS.muted, fontSize: 10 },
  orderNotes: { color: COLORS.textSecondary, fontSize: 11 },
  serveButton: { minHeight: 44, marginTop: 4, paddingHorizontal: 10, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, borderRadius: 9, backgroundColor: COLORS.orange },
  serveText: { color: COLORS.white, fontSize: 12, fontWeight: '800', textAlign: 'center' },
})
