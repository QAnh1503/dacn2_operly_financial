import { useMemo, useState } from 'react'
import {
  ActivityIndicator,
  Modal,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  useWindowDimensions,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  Bell,
  CalendarClock,
  Check,
  ChevronDown,
  ClipboardList,
  GitMerge,
  Globe,
  Layers,
  LogIn,
  LogOut,
  RefreshCw,
  Split,
  Users,
  Utensils,
  X,
} from 'lucide-react-native'

import { useAuth } from '@/hooks/useAuth'
import { useSocketMultiple } from '@/hooks/useSocket'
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

// ROMS Brand Palette: Dark header bar, white content surfaces, charcoal ink, light gray borders, restrained orange accent.
const COLORS = {
  headerBg: '#171717',
  headerSurface: '#262626',
  headerBorder: '#404040',
  headerText: '#FFFFFF',
  headerMuted: '#D4D4D8',
  headerSubtle: '#A1A1AA',
  headerSignOut: '#FCA5A5',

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

function orderItemStatusLabel(
  status: WaiterBoardOrderLine['itemStatus'],
  t: (vi: string, en: string) => string,
) {
  switch (status) {
    case 'PENDING': return t('Đang chờ', 'Pending')
    case 'CONFIRMED': return t('Đã xác nhận', 'Confirmed')
    case 'COOKING': return t('Đang nấu', 'Cooking')
    case 'READY': return t('Sẵn sàng', 'Ready')
    case 'SERVED': return t('Đã phục vụ', 'Served')
    case 'REJECTED': return t('Từ chối', 'Rejected')
    case 'CANCELLED': return t('Đã hủy', 'Cancelled')
    default: return status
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

type LocalizedNotice = {
  vi: string
  en: string
  failed?: boolean
}

type AttendanceConfirmKind = 'CHECK_IN' | 'CHECK_OUT' | null

function extractRawErrorMessage(error: unknown): string {
  if (!error || typeof error !== 'object') return ''
  const errObj = error as {
    response?: { data?: { message?: string | string[] } }
    message?: string
  }
  const msg = errObj.response?.data?.message
  if (Array.isArray(msg) && msg.length > 0) return msg.join(', ')
  if (typeof msg === 'string' && msg.trim()) return msg.trim()
  if (typeof errObj.message === 'string' && errObj.message.trim()) return errObj.message.trim()
  return ''
}

function localizeOperationalError(error: unknown, fallbackVi: string, fallbackEn: string): LocalizedNotice {
  const raw = extractRawErrorMessage(error)
  const lower = raw.toLowerCase()
  if (lower.includes('complete your active attendance')) {
    return {
      vi: 'Bạn đang trong một ca chưa check-out. Vui lòng check-out trước khi check-in ca mới.',
      en: 'You already have an active check-in session. Please check out before checking in again.',
      failed: true,
    }
  }
  if (lower.includes('check in before checking out')) {
    return {
      vi: 'Không thể check-out khi chưa check-in.',
      en: 'Cannot check out before checking in.',
      failed: true,
    }
  }
  if (lower.includes('already checked out')) {
    return {
      vi: 'Phiên làm việc này đã được check-out trước đó.',
      en: 'This work session has already been checked out.',
      failed: true,
    }
  }
  if (lower.includes('already checked in')) {
    return {
      vi: 'Bạn đã check-in cho ca này rồi.',
      en: 'You are already checked in for this session.',
      failed: true,
    }
  }
  if (lower.includes('attendance requires a staff account') || lower.includes('forbidden') || lower.includes('permission')) {
    return {
      vi: 'Tài khoản hiện tại không có quyền thực hiện thao tác này.',
      en: 'Your account does not have permission to perform this action.',
      failed: true,
    }
  }
  if (lower.includes('network')) {
    return {
      vi: 'Không thể kết nối máy chủ. Vui lòng kiểm tra lại mạng và thử lại.',
      en: 'Unable to reach the server. Please check your connection and try again.',
      failed: true,
    }
  }
  return { vi: fallbackVi, en: fallbackEn, failed: true }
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
  const [detailModalOpen, setDetailModalOpen] = useState(false)
  const [mergeModalOpen, setMergeModalOpen] = useState(false)
  const [mergeSelectedIds, setMergeSelectedIds] = useState<string[]>([])
  const [mergePrimaryId, setMergePrimaryId] = useState<string>('')
  const [mergeDropdownOpen, setMergeDropdownOpen] = useState(false)
  const [mergeError, setMergeError] = useState<string | null>(null)
  const [splitModalOpen, setSplitModalOpen] = useState(false)
  const [splitTargetId, setSplitTargetId] = useState<string>('')
  const [splitDropdownOpen, setSplitDropdownOpen] = useState(false)
  const [splitQuantities, setSplitQuantities] = useState<Record<string, string>>({})
  const [splitError, setSplitError] = useState<string | null>(null)
  const [seatPreOrderTarget, setSeatPreOrderTarget] = useState<any | null>(null)
  const [seatSelectedTableIds, setSeatSelectedTableIds] = useState<string[]>([])
  const [seatPrimaryTableId, setSeatPrimaryTableId] = useState<string>('')
  const [seatError, setSeatError] = useState<string | null>(null)
  const [alertsVisible, setAlertsVisible] = useState(false)
  const [attendanceConfirm, setAttendanceConfirm] = useState<AttendanceConfirmKind>(null)
  const [actionNotice, setActionNotice] = useState<LocalizedNotice | null>(null)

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
  const alertsQuery = useQuery({
    queryKey: ['waiter', 'alerts'],
    queryFn: orderService.getWaiterAlerts,
    retry: false,
    refetchInterval: 10_000,
  })
  const upcomingPreOrdersQuery = useQuery({
    queryKey: ['waiter', 'upcoming-preorders'],
    queryFn: tableService.getUpcomingPreOrders,
    retry: false,
    refetchInterval: 10_000,
  })

  const refresh = () => Promise.all([
    queryClient.invalidateQueries({ queryKey: TABLE_QUERY_KEY }),
    queryClient.invalidateQueries({ queryKey: ORDER_QUERY_KEY }),
    queryClient.invalidateQueries({ queryKey: ATTENDANCE_QUERY_KEY }),
    queryClient.invalidateQueries({ queryKey: ['waiter', 'alerts'] }),
    queryClient.invalidateQueries({ queryKey: ['waiter', 'upcoming-preorders'] }),
  ])

  useSocketMultiple([
    { name: 'tables:updated', handler: () => void refresh() },
    { name: 'order:new', handler: () => void refresh() },
    { name: 'order:item-updated', handler: () => void refresh() },
    { name: 'order:ready', handler: () => void refresh() },
    { name: 'order:served', handler: () => void refresh() },
    { name: 'waiter:assistance-requested', handler: () => void refresh() },
    { name: 'waiter:payment-requested', handler: () => void refresh() },
    { name: 'waiter:assistance-acknowledged', handler: () => void refresh() },
    {
      name: 'waiter:preorder-due',
      handler: (payload: any) => {
        void refresh()
        setActionNotice({
          vi: `Khách ${payload?.guestName || ''} (${payload?.partySize || ''} khách) đặt bàn có món đặt trước sắp đến giờ. Hãy xếp bàn và đẩy món xuống bếp.`,
          en: `Pre-order reservation for ${payload?.guestName || 'guest'} (${payload?.partySize || ''} guests) is due. Assign table(s) and push items to kitchen.`,
        })
      },
    },
    { name: 'connect', handler: () => void refresh() },
  ])

  const upcomingPreOrders = useMemo(
    () => (Array.isArray(upcomingPreOrdersQuery.data) ? upcomingPreOrdersQuery.data : []),
    [upcomingPreOrdersQuery.data],
  )

  const seatPreOrderMutation = useMutation({
    mutationFn: ({
      reservationId,
      tableIds,
      primaryTableId,
      pushToKitchen,
    }: {
      reservationId: string
      tableIds: string[]
      primaryTableId: string
      pushToKitchen: boolean
    }) =>
      tableService.seatPreOrderReservation(reservationId, {
        tableIds,
        primaryTableId,
        pushToKitchen,
      }),
    onSuccess: async (data, vars) => {
      setSeatPreOrderTarget(null)
      setSeatError(null)
      await refresh()
      setActionNotice({
        vi: vars.pushToKitchen
          ? `Đã xếp bàn ${data?.tableNumbers?.join(' + ') || ''} và đẩy món đặt trước xuống bếp.`
          : `Đã xếp bàn ${data?.tableNumbers?.join(' + ') || ''}. Bấm "Đẩy món xuống bếp" khi sẵn sàng chế biến.`,
        en: vars.pushToKitchen
          ? `Seated table(s) ${data?.tableNumbers?.join(' + ') || ''} and pushed pre-order dishes to kitchen.`
          : `Seated table(s) ${data?.tableNumbers?.join(' + ') || ''}. Tap "Push to Kitchen" when ready.`,
      })
    },
    onError: (error) => {
      const raw = extractRawErrorMessage(error)
      setSeatError(raw || t('Không thể xếp bàn cho đơn đặt bàn này.', 'Could not seat this reservation.'))
    },
  })

  const pushPreOrderMutation = useMutation({
    mutationFn: (reservationId: string) => tableService.pushPreOrderToKitchen(reservationId),
    onSuccess: async () => {
      await refresh()
      setActionNotice({
        vi: 'Đã đẩy toàn bộ món đặt trước xuống bộ phận bếp chế biến.',
        en: 'Pre-order dishes pushed to kitchen display.',
      })
    },
    onError: (error) => {
      const raw = extractRawErrorMessage(error)
      setActionNotice({
        vi: raw || 'Không thể đẩy món đặt trước xuống bếp.',
        en: raw || 'Could not push pre-order dishes to kitchen.',
        failed: true,
      })
    },
  })

  const acknowledgeAlertMutation = useMutation({
    mutationFn: (alertId: string) => orderService.acknowledgeWaiterAlert(alertId),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['waiter', 'alerts'] })
    },
  })

  const waiterAlerts = useMemo(() => (Array.isArray(alertsQuery.data) ? alertsQuery.data : []), [alertsQuery.data])

  const serveMutation = useMutation({
    mutationFn: ({ orderId, itemId }: { orderId: string; itemId: string }) =>
      orderService.serveItem(orderId, itemId),
    onSuccess: async () => {
      await refresh()
      setActionNotice({
        vi: 'Đã đánh dấu món đã được phục vụ.',
        en: 'Dish was marked as served.',
      })
    },
    onError: (error) =>
      setActionNotice(
        localizeOperationalError(
          error,
          'Không thể cập nhật trạng thái phục vụ món. Vui lòng thử lại.',
          'Could not mark dish as served. Please try again.',
        ),
      ),
  })
  const paymentCallMutation = useMutation({
    mutationFn: orderService.callCashier,
    onSuccess: async () => {
      await refresh()
      setActionNotice({
        vi: 'Đã gửi yêu cầu thu ngân.',
        en: 'Cashier request sent.',
      })
    },
    onError: (error) =>
      setActionNotice(
        localizeOperationalError(
          error,
          'Không thể gửi yêu cầu thu ngân. Vui lòng thử lại.',
          'Could not send cashier request. Please try again.',
        ),
      ),
  })
  const cleaningMutation = useMutation({
    mutationFn: (table: Table) => tableService.updateStatus(table.id, 'AVAILABLE', table.updatedAt),
    onSuccess: async () => {
      await refresh()
      setActionNotice({
        vi: 'Trạng thái bàn đã được cập nhật.',
        en: 'Table status was updated.',
      })
    },
    onError: (error) =>
      setActionNotice(
        localizeOperationalError(
          error,
          'Không thể cập nhật trạng thái bàn. Vui lòng tải lại và thử lại.',
          'Could not update table status. Please reload and try again.',
        ),
      ),
  })
  const checkInMutation = useMutation({
    mutationFn: attendanceService.checkIn,
    onSuccess: async () => {
      setAttendanceConfirm(null)
      await queryClient.invalidateQueries({ queryKey: ATTENDANCE_QUERY_KEY })
      setActionNotice({
        vi: 'Đã ghi nhận giờ vào ca.',
        en: 'Shift check-in was recorded.',
      })
    },
    onError: (error) => {
      setAttendanceConfirm(null)
      setActionNotice(
        localizeOperationalError(
          error,
          'Không thể ghi nhận giờ check-in. Vui lòng thử lại.',
          'Could not record shift check-in. Please try again.',
        ),
      )
    },
  })
  const checkOutMutation = useMutation({
    mutationFn: attendanceService.checkOut,
    onSuccess: async () => {
      setAttendanceConfirm(null)
      await queryClient.invalidateQueries({ queryKey: ATTENDANCE_QUERY_KEY })
      setActionNotice({
        vi: 'Đã ghi nhận giờ kết thúc ca.',
        en: 'Shift check-out was recorded.',
      })
    },
    onError: (error) => {
      setAttendanceConfirm(null)
      setActionNotice(
        localizeOperationalError(
          error,
          'Không thể ghi nhận giờ check-out. Vui lòng thử lại.',
          'Could not record shift check-out. Please try again.',
        ),
      )
    },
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

  const attendanceRecordsList = useMemo(
    () => (Array.isArray(attendanceQuery.data) ? attendanceQuery.data : []),
    [attendanceQuery.data],
  )
  const activeAttendance = attendanceRecordsList.find(
    (record: MyAttendanceRecord) => Boolean(record.checkInTime) && !record.checkOutTime,
  )
  const latestCompletedAttendance = !activeAttendance
    ? attendanceRecordsList.find((record: MyAttendanceRecord) => Boolean(record.checkOutTime))
    : undefined

  const formatAttendanceTime = (iso: string | null | undefined) => {
    if (!iso) return ''
    const parsed = new Date(iso)
    if (Number.isNaN(parsed.getTime())) return ''
    return parsed.toLocaleTimeString(locale === 'vi' ? 'vi-VN' : 'en-US', {
      hour: '2-digit',
      minute: '2-digit',
    })
  }

  const selectedTable = tables.find((table) => table.id === selectedTableId) ?? null
  const selectedSummary = selectedTable ? summarizeWaiterTable(selectedTable, orders) : null
  const selectedSession = selectedSummary?.session ?? null
  const selectedOrders = useMemo(
    () => selectedSummary?.tableOrders ?? [],
    [selectedSummary],
  )

  const sessionByTableId = useMemo(() => {
    const map = new Map<string, ReturnType<typeof summarizeWaiterTable>>()
    for (const table of tables) {
      map.set(table.id, summarizeWaiterTable(table, orders))
    }
    return map
  }, [tables, orders])

  const checkTableMergeEligible = (
    table: Table,
    summary?: ReturnType<typeof summarizeWaiterTable>,
  ) => {
    if (table.status !== 'AVAILABLE' && table.status !== 'OCCUPIED') return false
    if (summary?.isAwaitingPayment) return false
    return true
  }
  const isTableMergeEligible = (table: Table) =>
    checkTableMergeEligible(table, sessionByTableId.get(table.id))

  const mergeSelectedTables = useMemo(
    () => tables.filter((table) => mergeSelectedIds.includes(table.id)),
    [tables, mergeSelectedIds],
  )
  const mergeTotalCapacity = useMemo(
    () => mergeSelectedTables.reduce((sum, table) => sum + (Number(table.capacity) || 0), 0),
    [mergeSelectedTables],
  )

  const splittableSourceLines = useMemo(
    () =>
      selectedOrders.flatMap((order) =>
        order.orderItems
          .filter((line) => line.itemStatus !== 'REJECTED' && line.quantity > 0)
          .map((line) => ({ order, line })),
      ),
    [selectedOrders],
  )

  const eligibleSplitTargets = useMemo(
    () =>
      tables.filter((table) => {
        if (!selectedTable || table.id === selectedTable.id) return false
        return checkTableMergeEligible(table, sessionByTableId.get(table.id))
      }),
    [tables, selectedTable, sessionByTableId],
  )

  const splitParsed = useMemo(() => {
    const items: { orderItemId: string; quantity: number }[] = []
    let hasInvalid = false
    for (const { line } of splittableSourceLines) {
      const raw = (splitQuantities[line.id] ?? '').trim()
      if (!raw || raw === '0') continue
      if (!/^\d+$/.test(raw)) {
        hasInvalid = true
        continue
      }
      const qty = Number(raw)
      if (!Number.isInteger(qty) || qty < 1 || qty > line.quantity) {
        hasInvalid = true
        continue
      }
      items.push({ orderItemId: line.id, quantity: qty })
    }
    return { items, hasInvalid }
  }, [splittableSourceLines, splitQuantities])

  const mergeMutation = useMutation({
    mutationFn: ({ tableIds, primaryTableId }: { tableIds: string[]; primaryTableId: string }) =>
      tableService.mergeTables(tableIds, primaryTableId),
    onSuccess: async (data) => {
      setMergeModalOpen(false)
      setMergeDropdownOpen(false)
      setMergeError(null)
      if (data?.primaryTableId) {
        setSelectedTableId(data.primaryTableId)
      }
      await refresh()
      setActionNotice({
        vi: `Đã gộp ${data?.tableNumbers?.join(', ') || ''} vào bàn chính ${data?.primaryTableNumber || ''}.`,
        en: `Merged ${data?.tableNumbers?.join(', ') || 'tables'} into primary table ${data?.primaryTableNumber || ''}.`,
      })
    },
    onError: (error) => {
      const raw = extractRawErrorMessage(error)
      const notice = localizeOperationalError(
        error,
        raw || 'Không thể gộp các bàn đã chọn. Vui lòng kiểm tra trạng thái bàn.',
        raw || 'Could not merge the selected tables. Please check table statuses.',
      )
      setMergeError(isEn ? notice.en : notice.vi)
    },
  })

  const splitMutation = useMutation({
    mutationFn: ({
      sourceTableId,
      targetTableId,
      items,
    }: {
      sourceTableId: string
      targetTableId: string
      items: { orderItemId: string; quantity: number }[]
    }) => tableService.splitOrderItems(sourceTableId, { targetTableId, items }),
    onSuccess: async (data) => {
      setSplitModalOpen(false)
      setSplitDropdownOpen(false)
      setSplitError(null)
      await refresh()
      setActionNotice({
        vi: `Đã tách ${data?.movedItems?.length ?? 0} dòng món từ bàn ${data?.sourceTableNumber || ''} sang bàn ${data?.targetTableNumber || ''}.`,
        en: `Split ${data?.movedItems?.length ?? 0} dish line(s) from table ${data?.sourceTableNumber || ''} to ${data?.targetTableNumber || ''}.`,
      })
    },
    onError: (error) => {
      const raw = extractRawErrorMessage(error)
      const notice = localizeOperationalError(
        error,
        raw || 'Không thể tách món sang bàn đích. Vui lòng kiểm tra lại số lượng.',
        raw || 'Could not split dishes to the target table. Please check quantities.',
      )
      setSplitError(isEn ? notice.en : notice.vi)
    },
  })

  const openMergeModalForTable = (table: Table) => {
    setActionNotice(null)
    setMergeError(null)
    setMergeDropdownOpen(false)
    const preselected = table.mergeGroup?.tableIds?.length
      ? table.mergeGroup.tableIds
      : isTableMergeEligible(table)
        ? [table.id]
        : []
    setMergeSelectedIds(preselected)
    setMergePrimaryId(
      table.mergeGroup?.primaryTableId && preselected.includes(table.mergeGroup.primaryTableId)
        ? table.mergeGroup.primaryTableId
        : preselected[0] ?? '',
    )
    setMergeModalOpen(true)
  }

  const openSplitModalForTable = (table: Table) => {
    setActionNotice(null)
    setSplitError(null)
    setSplitDropdownOpen(false)
    setSelectedTableId(table.id)
    setSplitTargetId('')
    setSplitQuantities({})
    setSplitModalOpen(true)
  }

  const toggleMergeTableId = (table: Table) => {
    if (!isTableMergeEligible(table)) return
    setMergeError(null)
    setMergeSelectedIds((prev) => {
      const exists = prev.includes(table.id)
      const next = exists ? prev.filter((id) => id !== table.id) : [...prev, table.id]
      if (!next.includes(mergePrimaryId)) {
        setMergePrimaryId(next[0] ?? '')
      } else if (!mergePrimaryId && next.length > 0) {
        setMergePrimaryId(next[0])
      }
      return next
    })
  }

  const activeFloorGroup = floors.find((item) => item.floor === activeFloor) ?? null
  const floorSummaryText = activeFloorGroup
    ? `${isEn ? activeFloorGroup.labelEn : activeFloorGroup.labelVi} · ${activeFloorGroup.tableCount} ${t('bàn', 'tables')}`
    : t(`Tất cả các tầng (${floors.length})`, `All floors (${floors.length})`)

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
            accessibilityHint={t('Làm mới sơ đồ bàn và đơn hàng', 'Refresh tables and active orders')}
            disabled={refreshing}
            onPress={() => void refresh()}
            style={[styles.reloadButton, refreshing && styles.disabledButton]}
          >
            {refreshing ? (
              <ActivityIndicator size="small" color={COLORS.headerText} />
            ) : (
              <RefreshCw size={17} color={COLORS.headerText} />
            )}
          </Pressable>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('Thông báo món sẵn sàng', 'Incoming dish alerts')}
            onPress={() => setAlertsVisible(true)}
            style={styles.alertButton}
          >
            <Bell size={16} color={COLORS.white} />
            <Text style={styles.alertButtonText}>{t('Thông báo', 'Alerts')}</Text>
            <View style={styles.alertCountBadge}>
              <Text style={styles.alertCountText}>
                {ordersQuery.isLoading ? '…' : ordersQuery.isError ? '!' : readyLines.length + waiterAlerts.length + upcomingPreOrders.length}
              </Text>
            </View>
          </Pressable>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel={isEn ? 'Switch to Vietnamese' : 'Chuyển sang tiếng Anh'}
            onPress={toggleLocale}
            style={styles.languageButton}
          >
            <Globe size={15} color={COLORS.headerMuted} />
            <Text style={styles.languageText}>{isEn ? 'EN' : 'VI'}</Text>
          </Pressable>

          <View style={styles.userChip}>
            <Text style={styles.userName} numberOfLines={1}>{user?.fullName || '—'}</Text>
            <Text style={styles.userRole}>{t('PHỤC VỤ', 'WAITER')}</Text>
          </View>

          <Pressable accessibilityRole="button" onPress={() => void logout()} style={styles.signOutButton}>
            <LogOut size={15} color={COLORS.headerSignOut} />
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
              {activeAttendance?.shiftAssignment?.shift?.name ||
                latestCompletedAttendance?.shiftAssignment?.shift?.name ||
                t('Phiên làm việc', 'Work Shift')}
            </Text>
            <Text style={styles.shiftTime}>
              {attendanceQuery.isLoading
                ? t('Đang tải trạng thái chấm công...', 'Loading attendance status...')
                : attendanceQuery.isError
                  ? t('Không tải được dữ liệu chấm công', 'Attendance data unavailable')
                  : activeAttendance?.checkInTime
                    ? `${t('Đã check-in lúc', 'Checked in at')} ${formatAttendanceTime(activeAttendance.checkInTime)}`
                    : latestCompletedAttendance?.checkOutTime
                      ? `${t('Đã check-out lúc', 'Checked out at')} ${formatAttendanceTime(latestCompletedAttendance.checkOutTime)}`
                      : t('Chưa check-in', 'Not checked in')}
            </Text>
          </View>
          {activeAttendance ? (
            <Pressable
              accessibilityRole="button"
              disabled={checkOutMutation.isPending}
              onPress={() => setAttendanceConfirm('CHECK_OUT')}
              style={[styles.checkOutButton, checkOutMutation.isPending && styles.disabledButton]}
            >
              {checkOutMutation.isPending ? (
                <ActivityIndicator size="small" color={COLORS.white} />
              ) : (
                <LogOut size={14} color={COLORS.white} />
              )}
              <Text style={styles.checkOutText}>{t('Check-out', 'Check-out')}</Text>
            </Pressable>
          ) : !attendanceQuery.isLoading && !attendanceQuery.isError ? (
            <Pressable
              accessibilityRole="button"
              disabled={checkInMutation.isPending}
              onPress={() => setAttendanceConfirm('CHECK_IN')}
              style={[styles.checkInButton, checkInMutation.isPending && styles.disabledButton]}
            >
              {checkInMutation.isPending ? (
                <ActivityIndicator size="small" color={COLORS.white} />
              ) : (
                <LogIn size={14} color={COLORS.white} />
              )}
              <Text style={styles.checkInText}>{t('Check-in', 'Check-in')}</Text>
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
          <Text style={[styles.noticeText, actionNotice.failed && styles.noticeErrorText]}>
            {t(actionNotice.vi, actionNotice.en)}
          </Text>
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
            <Text style={styles.loadingText}>{t('Đang tải sơ đồ bàn...', 'Loading restaurant tables...')}</Text>
          </View>
        ) : null}

        {hasLiveError ? (
          <View style={styles.errorBox}>
            <Text style={styles.errorText}>
              {t(
                'Không thể tải dữ liệu bàn và đơn hàng. Vui lòng thử lại.',
                'Unable to load tables and active orders. Please try again.',
              )}
            </Text>
            <Pressable accessibilityRole="button" onPress={() => void refresh()} style={styles.retryButton}>
              <Text style={styles.retryText}>{t('Thử lại', 'Retry')}</Text>
            </Pressable>
          </View>
        ) : null}

        {!loading && !tablesQuery.isError && tables.length === 0 ? (
          <View style={styles.emptyBox}>
            <Text style={styles.emptyTitle}>
              {t('Nhà hàng hiện chưa có bàn nào', 'No restaurant tables found')}
            </Text>
            <Text style={styles.emptyText}>
              {t(
                'Danh sách bàn từ hệ thống hiện đang trống. Vui lòng kiểm tra lại dữ liệu bàn hoặc bấm "Tải lại".',
                'The restaurant table list is currently empty. Check the table setup or tap Reload.',
              )}
            </Text>
            <Pressable accessibilityRole="button" onPress={() => void refresh()} style={styles.retryButton}>
              <Text style={styles.retryText}>{t('Tải lại dữ liệu', 'Reload data')}</Text>
            </Pressable>
          </View>
        ) : null}

        {!loading && upcomingPreOrders.length > 0 ? (
          <View style={styles.preOrderBannerWrap}>
            <View style={styles.preOrderBannerHead}>
              <Bell size={17} color={COLORS.orangeDark} />
              <Text style={styles.preOrderBannerHeading}>
                {t(
                  `ĐẶT BÀN CÓ MÓN ĐẶT TRƯỚC SẮP ĐẾN GIỜ (${upcomingPreOrders.length})`,
                  `UPCOMING PRE-ORDER RESERVATIONS (${upcomingPreOrders.length})`,
                )}
              </Text>
            </View>
            {upcomingPreOrders.map((res: any) => {
              const itemsText = Array.isArray(res.items)
                ? res.items.map((it: any) => `${it.quantity}× ${it.menuItemName}`).join(' · ')
                : ''
              const resTimeStr = res.reservationTime
                ? new Date(res.reservationTime).toLocaleTimeString(locale === 'vi' ? 'vi-VN' : 'en-US', {
                    hour: '2-digit',
                    minute: '2-digit',
                  })
                : '--:--'
              const isSeated = Boolean(res.seatedSession?.id)
              return (
                <View key={res.reservationId} style={styles.preOrderBannerCard}>
                  <View style={{ flex: 1, gap: 4 }}>
                    <Text style={styles.preOrderGuestLine}>
                      {res.guestName} · {res.guestPhone} · {res.partySize} {t('khách', 'guests')} · {t('Giờ hẹn', 'Time')}: {resTimeStr}
                    </Text>
                    <Text style={styles.preOrderItemsLine} numberOfLines={2}>
                      {t('Món đặt trước:', 'Pre-order dishes:')} {itemsText}
                    </Text>
                    {isSeated ? (
                      <Text style={styles.preOrderSeatedMeta}>
                        {t(
                          `Đã xếp bàn ${res.seatedSession.tableNumber || ''} (${res.seatedSession.sessionCode}) · Sẵn sàng đẩy bếp`,
                          `Seated at ${res.seatedSession.tableNumber || ''} (${res.seatedSession.sessionCode}) · Ready to push`,
                        )}
                      </Text>
                    ) : null}
                  </View>
                  <View style={styles.preOrderActionCol}>
                    {!isSeated ? (
                      <Pressable
                        accessibilityRole="button"
                        onPress={() => {
                          setSeatError(null)
                          setSeatSelectedTableIds([])
                          setSeatPrimaryTableId('')
                          setSeatPreOrderTarget(res)
                        }}
                        style={styles.preOrderSeatBtn}
                      >
                        <Text style={styles.preOrderSeatBtnText}>
                          {t('Chọn / Ghép bàn', 'Select / Merge Table')}
                        </Text>
                      </Pressable>
                    ) : (
                      <Pressable
                        accessibilityRole="button"
                        disabled={pushPreOrderMutation.isPending}
                        onPress={() => pushPreOrderMutation.mutate(res.reservationId)}
                        style={[styles.preOrderPushBtn, pushPreOrderMutation.isPending && styles.disabledButton]}
                      >
                        <Text style={styles.preOrderPushBtnText}>
                          {t('Đẩy món xuống bếp', 'Push to Kitchen')}
                        </Text>
                      </Pressable>
                    )}
                  </View>
                </View>
              )
            })}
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
                  setDetailModalOpen(false)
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

                {summary.readyCount > 0 || summary.isAwaitingPayment || table.mergeGroup ? (
                  <View style={styles.tableFlagsRow}>
                    {table.mergeGroup ? (
                      <View style={styles.mergeFlag}>
                        <Text style={styles.mergeFlagText}>
                          {t(
                            `Gộp (${table.mergeGroup.tableNumbers.join('+')}) · Chính: ${table.mergeGroup.primaryTableNumber}`,
                            `Merged (${table.mergeGroup.tableNumbers.join('+')}) · Main: ${table.mergeGroup.primaryTableNumber}`,
                          )}
                        </Text>
                      </View>
                    ) : null}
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

                {summary.session ? (
                  <View style={styles.tableFoot}>
                    <ClipboardList size={15} color={COLORS.textSecondary} />
                    <Text style={styles.tableFootText} numberOfLines={1}>
                      {summary.lineCount > 0
                        ? `${summary.tableOrders.length} ${t('đơn', 'orders')} · ${summary.lineCount} ${t('món', 'items')}${typeof summary.session.customerCount === 'number' ? ` · ${summary.session.customerCount} ${t('khách', 'guests')}` : ''}`
                        : t('Phiên đang mở · chưa có món', 'Open session · no items')}
                    </Text>
                  </View>
                ) : null}

                {summary.totalAmount !== null ? (
                  <Text style={styles.tableTotal}>{formatCustomerUSD(summary.totalAmount)}</Text>
                ) : null}
              </Pressable>
            )
          })}
        </View>

        {selectedTable ? (
          <View style={styles.quickActionBar}>
            <View style={styles.quickActionHead}>
              <Text style={styles.quickActionLabel}>
                {t('THAO TÁC NHANH:', 'QUICK ACTIONS:')}{' '}
                <Text style={styles.quickActionTarget}>
                  {t('Bàn', 'Table')} {selectedTable.tableNumber || selectedTable.name || '—'} ({tableStatusLabel(selectedTable.status, t)})
                </Text>
              </Text>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={t('Bỏ chọn bàn', 'Clear table selection')}
                onPress={() => {
                  setDetailModalOpen(false)
                  setSelectedTableId(null)
                }}
                style={styles.quickActionClearBtn}
              >
                <X size={14} color={COLORS.textSecondary} />
              </Pressable>
            </View>

            <View style={styles.quickActionButtons}>
              <Pressable
                accessibilityRole="button"
                onPress={() => openMergeModalForTable(selectedTable)}
                style={styles.quickSecondaryBtn}
              >
                <GitMerge size={15} color={COLORS.text} />
                <Text style={styles.quickSecondaryBtnText}>{t('Gộp bàn', 'Merge tables')}</Text>
              </Pressable>

              <Pressable
                accessibilityRole="button"
                onPress={() => openSplitModalForTable(selectedTable)}
                style={styles.quickSecondaryBtn}
              >
                <Split size={15} color={COLORS.text} />
                <Text style={styles.quickSecondaryBtnText}>{t('Tách bàn', 'Split dishes')}</Text>
              </Pressable>

              <Pressable
                accessibilityRole="button"
                onPress={() => {
                  setActionNotice(null)
                  setDetailModalOpen(true)
                }}
                style={styles.quickPrimaryBtn}
              >
                <ClipboardList size={15} color={COLORS.white} />
                <Text style={styles.quickPrimaryBtnText}>{t('Xem món & Phục vụ', 'View dishes & Serve')}</Text>
              </Pressable>
            </View>
          </View>
        ) : null}
      </ScrollView>

      {/* TABLE DETAIL MODAL */}
      <Modal visible={Boolean(selectedTable) && detailModalOpen} transparent animationType="fade" onRequestClose={() => setDetailModalOpen(false)}>
        <View style={styles.modalBackdrop}>
          <Pressable style={StyleSheet.absoluteFill} onPress={() => setDetailModalOpen(false)} accessibilityRole="button" accessibilityLabel={t('Đóng chi tiết bàn', 'Close table details')} />
          <View style={styles.tableModal}>
            <View style={styles.modalHeader}>
              <View style={styles.modalHeadingCopy}>
                <Text style={styles.modalTitle}>
                  {t('Bàn', 'Table')} {selectedTable?.tableNumber || '—'} · {selectedTable ? tableStatusLabel(selectedTable.status, t) : ''}
                </Text>
                <Text style={styles.modalSubtitle}>
                  {typeof selectedTable?.floor === 'number' ? `${t(`Tầng ${selectedTable.floor}`, `Floor ${selectedTable.floor}`)}` : ''}
                  {selectedSession?.sessionCode ? ` · ${selectedSession.sessionCode}` : ''}
                  {selectedSession && typeof selectedSession.customerCount === 'number' ? ` · ${selectedSession.customerCount} ${t('khách', 'guests')}` : ''}
                </Text>
              </View>
              <Pressable accessibilityRole="button" accessibilityLabel={t('Đóng', 'Close')} onPress={() => setDetailModalOpen(false)} style={styles.closeButton}>
                <X size={20} color={COLORS.text} />
              </Pressable>
            </View>

            {actionNotice ? (
              <View style={[styles.modalNotice, actionNotice.failed && styles.noticeError]}>
                <Text style={[styles.noticeText, actionNotice.failed && styles.noticeErrorText]}>
                  {t(actionNotice.vi, actionNotice.en)}
                </Text>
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
                <Text style={styles.modalEmptyText}>
                  {selectedSession
                    ? t('Phiên bàn này hiện chưa có món nào.', 'No dishes in this session yet.')
                    : t('Bàn hiện chưa có phiên phục vụ.', 'This table currently has no active dining session.')}
                </Text>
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
                <Text style={styles.errorText}>{t('Không thể tải danh sách món sẵn sàng. Vui lòng thử lại.', 'Unable to load ready dishes. Please try again.')}</Text>
                <Pressable accessibilityRole="button" onPress={() => void ordersQuery.refetch()} style={styles.retryButton}>
                  <Text style={styles.retryText}>{t('Thử lại', 'Retry')}</Text>
                </Pressable>
              </View>
            ) : null}
            {!ordersQuery.isLoading && !ordersQuery.isError && readyLines.length === 0 && waiterAlerts.length === 0 ? (
              <Text style={styles.modalEmptyText}>{t('Hiện không có món sẵn sàng hay yêu cầu từ bàn.', 'There are no ready dishes or table requests.')}</Text>
            ) : null}
            {actionNotice ? (
              <View style={[styles.modalNotice, actionNotice.failed && styles.noticeError]}>
                <Text style={[styles.noticeText, actionNotice.failed && styles.noticeErrorText]}>
                  {t(actionNotice.vi, actionNotice.en)}
                </Text>
              </View>
            ) : null}

            <ScrollView style={styles.alertList} contentContainerStyle={styles.alertListContent}>
              {waiterAlerts.map((alert: any) => (
                <View
                  key={alert.id}
                  style={{
                    backgroundColor: alert.type === 'PAYMENT' ? '#F5F5F4' : '#FFF3EC',
                    borderColor: alert.type === 'PAYMENT' ? '#D6D3D1' : '#F5C4A7',
                    borderWidth: 1,
                    borderRadius: 12,
                    padding: 12,
                    marginBottom: 8,
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 10,
                  }}
                >
                  <View style={{ flex: 1, gap: 2 }}>
                    <Text style={{ fontSize: 13, fontWeight: '800', color: '#171717' }}>
                      {alert.type === 'PAYMENT'
                        ? t(`Bàn ${alert.tableNumber} yêu cầu thanh toán`, `Table ${alert.tableNumber} requested payment`)
                        : t(`Bàn ${alert.tableNumber} gọi nhân viên phục vụ`, `Table ${alert.tableNumber} called waiter`)}
                    </Text>
                    {alert.note ? (
                      <Text style={{ fontSize: 12, color: '#57534E' }}>{alert.note}</Text>
                    ) : null}
                  </View>
                  <Pressable
                    disabled={acknowledgeAlertMutation.isPending}
                    onPress={() => acknowledgeAlertMutation.mutate(alert.id)}
                    style={{
                      backgroundColor: '#D95D16',
                      paddingHorizontal: 12,
                      paddingVertical: 8,
                      borderRadius: 8,
                    }}
                  >
                    <Text style={{ fontSize: 12, fontWeight: '800', color: '#FFFFFF' }}>
                      {t('Tiếp nhận', 'Acknowledge')}
                    </Text>
                  </Pressable>
                </View>
              ))}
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

      {/* ATTENDANCE CONFIRMATION MODAL */}
      <Modal
        visible={Boolean(attendanceConfirm)}
        transparent
        animationType="fade"
        onRequestClose={() => {
          if (!checkInMutation.isPending && !checkOutMutation.isPending) {
            setAttendanceConfirm(null)
          }
        }}
      >
        <View style={styles.modalBackdrop}>
          <Pressable
            style={StyleSheet.absoluteFill}
            onPress={() => {
              if (!checkInMutation.isPending && !checkOutMutation.isPending) {
                setAttendanceConfirm(null)
              }
            }}
            accessibilityRole="button"
            accessibilityLabel={t('Đóng xác nhận chấm công', 'Close attendance confirmation')}
          />
          <View style={styles.confirmModal}>
            <View style={styles.modalHeader}>
              <View style={styles.modalHeadingCopy}>
                <Text style={styles.modalTitle}>
                  {attendanceConfirm === 'CHECK_OUT'
                    ? t('Xác nhận Check-out', 'Confirm Check-out')
                    : t('Xác nhận Check-in', 'Confirm Check-in')}
                </Text>
              </View>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={t('Đóng', 'Close')}
                disabled={checkInMutation.isPending || checkOutMutation.isPending}
                onPress={() => setAttendanceConfirm(null)}
                style={styles.closeButton}
              >
                <X size={18} color={COLORS.text} />
              </Pressable>
            </View>

            <Text style={styles.confirmBody}>
              {attendanceConfirm === 'CHECK_OUT'
                ? `${t('Ghi nhận thời điểm check-out hiện tại và kết thúc phiên làm việc đang mở?', 'Record the current check-out time and end your active shift?')}${activeAttendance?.checkInTime ? ` (${t('Đã check-in lúc', 'Checked in at')} ${formatAttendanceTime(activeAttendance.checkInTime)})` : ''}`
                : latestCompletedAttendance
                  ? t('Bắt đầu phiên làm việc mới và ghi nhận thời điểm check-in thực tế hiện tại?', 'Start a new work session and record the current check-in time?')
                  : t('Ghi nhận thời điểm check-in thực tế hiện tại cho phiên làm việc của bạn?', 'Record the current check-in time for your work session?')}
            </Text>

            <View style={styles.confirmActions}>
              <Pressable
                accessibilityRole="button"
                disabled={checkInMutation.isPending || checkOutMutation.isPending}
                onPress={() => setAttendanceConfirm(null)}
                style={[styles.confirmCancelBtn, (checkInMutation.isPending || checkOutMutation.isPending) && styles.disabledButton]}
              >
                <Text style={styles.confirmCancelText}>{t('Hủy', 'Cancel')}</Text>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                disabled={checkInMutation.isPending || checkOutMutation.isPending}
                onPress={() => {
                  if (attendanceConfirm === 'CHECK_OUT' && activeAttendance) {
                    checkOutMutation.mutate(activeAttendance.id)
                  } else if (attendanceConfirm === 'CHECK_IN') {
                    checkInMutation.mutate()
                  }
                }}
                style={[styles.confirmPrimaryBtn, (checkInMutation.isPending || checkOutMutation.isPending) && styles.disabledButton]}
              >
                {checkInMutation.isPending || checkOutMutation.isPending ? (
                  <ActivityIndicator size="small" color={COLORS.white} />
                ) : (
                  <Text style={styles.confirmPrimaryText}>
                    {attendanceConfirm === 'CHECK_OUT'
                      ? t('Xác nhận Check-out', 'Confirm Check-out')
                      : t('Xác nhận Check-in', 'Confirm Check-in')}
                  </Text>
                )}
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>

      {/* MERGE TABLES MODAL */}
      <Modal
        visible={mergeModalOpen}
        transparent
        animationType="fade"
        onRequestClose={() => {
          if (!mergeMutation.isPending) setMergeModalOpen(false)
        }}
      >
        <View style={styles.modalBackdrop}>
          <Pressable
            style={StyleSheet.absoluteFill}
            onPress={() => {
              if (!mergeMutation.isPending) setMergeModalOpen(false)
            }}
            accessibilityRole="button"
            accessibilityLabel={t('Đóng cửa sổ gộp bàn', 'Close merge tables modal')}
          />
          <View style={styles.opsModal}>
            <View style={styles.modalHeader}>
              <View style={styles.modalHeadingCopy}>
                <Text style={styles.modalTitle}>{t('Gộp bàn', 'Merge Tables')}</Text>
                <Text style={styles.modalSubtitle}>
                  {t('Chọn 2 bàn trở lên để gộp nhóm', 'Select 2 or more tables to merge')}
                </Text>
              </View>
              <View style={styles.capacityPill}>
                <Users size={13} color={COLORS.orangeDark} />
                <Text style={styles.capacityPillText}>
                  {t(`Tổng sức chứa: ${mergeTotalCapacity} chỗ`, `Total capacity: ${mergeTotalCapacity} seats`)}
                </Text>
              </View>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={t('Đóng', 'Close')}
                disabled={mergeMutation.isPending}
                onPress={() => setMergeModalOpen(false)}
                style={styles.closeButton}
              >
                <X size={18} color={COLORS.text} />
              </Pressable>
            </View>

            {mergeError ? (
              <View style={[styles.modalNotice, styles.noticeError]}>
                <Text style={[styles.noticeText, styles.noticeErrorText]}>{mergeError}</Text>
              </View>
            ) : null}

            <ScrollView style={styles.opsModalBody} contentContainerStyle={styles.opsModalBodyContent}>
              <View style={styles.mergeGrid}>
                {tables.map((table) => {
                  const checked = mergeSelectedIds.includes(table.id)
                  const eligible = isTableMergeEligible(table)
                  const palette = tableStatusPalette(table.status)
                  const cap = typeof table.capacity === 'number' && Number.isFinite(table.capacity) ? table.capacity : 0
                  return (
                    <Pressable
                      key={table.id}
                      accessibilityRole="checkbox"
                      accessibilityState={{ checked, disabled: !eligible }}
                      disabled={!eligible || mergeMutation.isPending}
                      onPress={() => toggleMergeTableId(table)}
                      style={[
                        styles.mergeTableOption,
                        checked && styles.mergeTableOptionChecked,
                        !eligible && styles.mergeTableOptionDisabled,
                      ]}
                    >
                      <View style={styles.mergeOptionTop}>
                        <View style={[styles.checkboxBox, checked && styles.checkboxBoxChecked]}>
                          {checked ? <Check size={12} color={COLORS.white} /> : null}
                        </View>
                        <Text style={styles.mergeOptionTitle} numberOfLines={1}>
                          {t('Bàn', 'Table')} {table.tableNumber || table.name || '—'}
                        </Text>
                      </View>
                      <View style={styles.mergeOptionMetaRow}>
                        <Text style={styles.mergeOptionSeats}>
                          {typeof table.floor === 'number' ? `T${table.floor} · ` : ''}
                          {cap} {t('ghế', 'seats')}
                        </Text>
                        <View style={[styles.miniStatusBadge, { backgroundColor: palette.bg, borderColor: palette.border }]}>
                          <Text style={[styles.miniStatusText, { color: palette.text }]}>
                            {tableStatusLabel(table.status, t)}
                          </Text>
                        </View>
                      </View>
                    </Pressable>
                  )
                })}
              </View>

              <View style={styles.dropdownSection}>
                <Text style={styles.fieldLabel}>
                  {t('Chọn bàn chính đại diện hóa đơn', 'Select primary table for consolidated bill')}
                </Text>
                <Pressable
                  accessibilityRole="button"
                  disabled={mergeSelectedTables.length === 0 || mergeMutation.isPending}
                  onPress={() => setMergeDropdownOpen((prev) => !prev)}
                  style={[styles.dropdownTrigger, mergeSelectedTables.length === 0 && styles.disabledButton]}
                >
                  <Text style={styles.dropdownTriggerText}>
                    {(() => {
                      const primary = mergeSelectedTables.find((item) => item.id === mergePrimaryId)
                      return primary
                        ? `${t('Bàn', 'Table')} ${primary.tableNumber || primary.name} · ${primary.capacity} ${t('ghế', 'seats')}`
                        : t('Chọn bàn chính', 'Select primary table')
                    })()}
                  </Text>
                  <ChevronDown size={16} color={COLORS.textSecondary} />
                </Pressable>

                {mergeDropdownOpen && mergeSelectedTables.length > 0 ? (
                  <View style={styles.dropdownMenu}>
                    {mergeSelectedTables.map((table) => {
                      const active = table.id === mergePrimaryId
                      return (
                        <Pressable
                          key={table.id}
                          accessibilityRole="button"
                          onPress={() => {
                            setMergePrimaryId(table.id)
                            setMergeDropdownOpen(false)
                          }}
                          style={[styles.dropdownItem, active && styles.dropdownItemActive]}
                        >
                          <Text style={[styles.dropdownItemText, active && styles.dropdownItemTextActive]}>
                            {t('Bàn', 'Table')} {table.tableNumber || table.name} ({table.capacity} {t('ghế', 'seats')})
                          </Text>
                          {active ? <Check size={14} color={COLORS.orangeDark} /> : null}
                        </Pressable>
                      )
                    })}
                  </View>
                ) : null}
              </View>
            </ScrollView>

            <View style={styles.confirmActions}>
              <Pressable
                accessibilityRole="button"
                disabled={mergeMutation.isPending}
                onPress={() => setMergeModalOpen(false)}
                style={[styles.confirmCancelBtn, mergeMutation.isPending && styles.disabledButton]}
              >
                <Text style={styles.confirmCancelText}>{t('Hủy', 'Cancel')}</Text>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                disabled={
                  mergeMutation.isPending ||
                  mergeSelectedIds.length < 2 ||
                  !mergePrimaryId ||
                  !mergeSelectedIds.includes(mergePrimaryId)
                }
                onPress={() => {
                  setMergeError(null)
                  mergeMutation.mutate({ tableIds: mergeSelectedIds, primaryTableId: mergePrimaryId })
                }}
                style={[
                  styles.confirmPrimaryBtn,
                  (mergeMutation.isPending ||
                    mergeSelectedIds.length < 2 ||
                    !mergePrimaryId ||
                    !mergeSelectedIds.includes(mergePrimaryId)) &&
                    styles.disabledButton,
                ]}
              >
                {mergeMutation.isPending ? (
                  <ActivityIndicator size="small" color={COLORS.white} />
                ) : (
                  <Text style={styles.confirmPrimaryText}>{t('Xác nhận gộp bàn', 'Confirm Merge')}</Text>
                )}
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>

      {/* SPLIT ORDER ITEMS MODAL */}
      <Modal
        visible={splitModalOpen}
        transparent
        animationType="fade"
        onRequestClose={() => {
          if (!splitMutation.isPending) setSplitModalOpen(false)
        }}
      >
        <View style={styles.modalBackdrop}>
          <Pressable
            style={StyleSheet.absoluteFill}
            onPress={() => {
              if (!splitMutation.isPending) setSplitModalOpen(false)
            }}
            accessibilityRole="button"
            accessibilityLabel={t('Đóng cửa sổ tách món', 'Close split dishes modal')}
          />
          <View style={styles.opsModal}>
            <View style={styles.modalHeader}>
              <View style={styles.modalHeadingCopy}>
                <Text style={styles.modalTitle}>{t('Tách món sang bàn khác', 'Split Dishes to Another Table')}</Text>
                <Text style={styles.modalSubtitle}>
                  {t('Bàn nguồn:', 'Source table:')} {selectedTable?.tableNumber || selectedTable?.name || '—'}
                </Text>
              </View>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={t('Đóng', 'Close')}
                disabled={splitMutation.isPending}
                onPress={() => setSplitModalOpen(false)}
                style={styles.closeButton}
              >
                <X size={18} color={COLORS.text} />
              </Pressable>
            </View>

            {splitError ? (
              <View style={[styles.modalNotice, styles.noticeError]}>
                <Text style={[styles.noticeText, styles.noticeErrorText]}>{splitError}</Text>
              </View>
            ) : null}

            <ScrollView style={styles.opsModalBody} contentContainerStyle={styles.opsModalBodyContent}>
              <View style={styles.dropdownSection}>
                <Text style={styles.fieldLabel}>{t('Bàn đích', 'Target table')}</Text>
                <Pressable
                  accessibilityRole="button"
                  disabled={eligibleSplitTargets.length === 0 || splitMutation.isPending}
                  onPress={() => setSplitDropdownOpen((prev) => !prev)}
                  style={[styles.dropdownTrigger, eligibleSplitTargets.length === 0 && styles.disabledButton]}
                >
                  <Text style={[styles.dropdownTriggerText, !splitTargetId && styles.dropdownPlaceholder]}>
                    {(() => {
                      const target = eligibleSplitTargets.find((item) => item.id === splitTargetId)
                      return target
                        ? `${t('Bàn', 'Table')} ${target.tableNumber || target.name} · ${tableStatusLabel(target.status, t)}`
                        : t('Chọn bàn', 'Select table')
                    })()}
                  </Text>
                  <ChevronDown size={16} color={COLORS.textSecondary} />
                </Pressable>

                {splitDropdownOpen && eligibleSplitTargets.length > 0 ? (
                  <ScrollView style={styles.splitDropdownScroll} nestedScrollEnabled>
                    {eligibleSplitTargets.map((table) => {
                      const active = table.id === splitTargetId
                      return (
                        <Pressable
                          key={table.id}
                          accessibilityRole="button"
                          onPress={() => {
                            setSplitTargetId(table.id)
                            setSplitDropdownOpen(false)
                            setSplitError(null)
                          }}
                          style={[styles.dropdownItem, active && styles.dropdownItemActive]}
                        >
                          <Text style={[styles.dropdownItemText, active && styles.dropdownItemTextActive]}>
                            {t('Bàn', 'Table')} {table.tableNumber || table.name} · {typeof table.floor === 'number' ? `T${table.floor} · ` : ''}
                            {tableStatusLabel(table.status, t)}
                          </Text>
                          {active ? <Check size={14} color={COLORS.orangeDark} /> : null}
                        </Pressable>
                      )
                    })}
                  </ScrollView>
                ) : null}
              </View>

              <Text style={styles.fieldLabel}>
                {t('Danh sách món đang mở tại bàn nguồn', 'Active dishes on source table')}
              </Text>

              {splittableSourceLines.length === 0 ? (
                <View style={styles.splitEmptyBox}>
                  <Text style={styles.splitEmptyText}>
                    {t('Bàn nguồn hiện chưa có món đang mở để tách.', 'Source table has no active dishes to split.')}
                  </Text>
                </View>
              ) : (
                <View style={styles.splitDishList}>
                  {splittableSourceLines.map(({ order, line }) => {
                    const rawVal = splitQuantities[line.id] ?? ''
                    const trimmed = rawVal.trim()
                    const num = trimmed ? Number(trimmed) : 0
                    const invalidQty =
                      Boolean(trimmed && trimmed !== '0') &&
                      (!/^\d+$/.test(trimmed) || !Number.isInteger(num) || num < 1 || num > line.quantity)
                    return (
                      <View key={line.id} style={[styles.splitDishRow, invalidQty && styles.splitDishRowInvalid]}>
                        <View style={styles.splitDishInfo}>
                          <Text style={styles.splitDishName}>
                            {line.menuItem.name} ({line.quantity})
                          </Text>
                          <Text style={styles.splitDishMeta}>
                            {order.orderCode} · {orderItemStatusLabel(line.itemStatus, t)}
                          </Text>
                          {invalidQty ? (
                            <Text style={styles.splitInvalidHint}>
                              {t(`Nhập số nguyên từ 1 đến ${line.quantity}`, `Enter integer 1–${line.quantity}`)}
                            </Text>
                          ) : null}
                        </View>
                        <TextInput
                          value={rawVal}
                          onChangeText={(text) => {
                            setSplitError(null)
                            setSplitQuantities((prev) => ({ ...prev, [line.id]: text }))
                          }}
                          keyboardType="number-pad"
                          placeholder="0"
                          placeholderTextColor={COLORS.muted}
                          editable={!splitMutation.isPending}
                          style={[styles.splitQtyInput, invalidQty && styles.splitQtyInputInvalid]}
                          accessibilityLabel={`${t('Số lượng tách cho', 'Split quantity for')} ${line.menuItem.name}`}
                        />
                      </View>
                    )
                  })}
                </View>
              )}
            </ScrollView>

            <View style={styles.confirmActions}>
              <Pressable
                accessibilityRole="button"
                disabled={splitMutation.isPending}
                onPress={() => setSplitModalOpen(false)}
                style={[styles.confirmCancelBtn, splitMutation.isPending && styles.disabledButton]}
              >
                <Text style={styles.confirmCancelText}>{t('Hủy', 'Cancel')}</Text>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                disabled={
                  splitMutation.isPending ||
                  !selectedTable ||
                  !splitTargetId ||
                  splitParsed.hasInvalid ||
                  splitParsed.items.length === 0
                }
                onPress={() => {
                  if (!selectedTable || !splitTargetId) return
                  setSplitError(null)
                  splitMutation.mutate({
                    sourceTableId: selectedTable.id,
                    targetTableId: splitTargetId,
                    items: splitParsed.items,
                  })
                }}
                style={[
                  styles.confirmPrimaryBtn,
                  (splitMutation.isPending ||
                    !selectedTable ||
                    !splitTargetId ||
                    splitParsed.hasInvalid ||
                    splitParsed.items.length === 0) &&
                    styles.disabledButton,
                ]}
              >
                {splitMutation.isPending ? (
                  <ActivityIndicator size="small" color={COLORS.white} />
                ) : (
                  <Text style={styles.confirmPrimaryText}>{t('Xác nhận tách món', 'Confirm Split')}</Text>
                )}
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>

      {/* SEAT PRE-ORDER RESERVATION MODAL (SELECT OR MERGE TABLES + PUSH TO KITCHEN) */}
      <Modal
        visible={Boolean(seatPreOrderTarget)}
        transparent
        animationType="fade"
        onRequestClose={() => {
          if (!seatPreOrderMutation.isPending) setSeatPreOrderTarget(null)
        }}
      >
        <View style={styles.modalBackdrop}>
          <Pressable
            style={StyleSheet.absoluteFill}
            onPress={() => {
              if (!seatPreOrderMutation.isPending) setSeatPreOrderTarget(null)
            }}
            accessibilityRole="button"
            accessibilityLabel={t('Đóng xếp bàn đặt trước', 'Close pre-order seating modal')}
          />
          {seatPreOrderTarget ? (
            <View style={styles.opsModal}>
              <View style={styles.modalHeader}>
                <View style={styles.modalHeadingCopy}>
                  <Text style={styles.modalTitle}>
                    {t('Xếp bàn cho đơn đặt bàn có món đặt trước', 'Seat Pre-Order Reservation')}
                  </Text>
                  <Text style={styles.modalSubtitle}>
                    {seatPreOrderTarget.guestName} · {seatPreOrderTarget.guestPhone} · {seatPreOrderTarget.partySize} {t('khách', 'guests')}
                  </Text>
                </View>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={t('Đóng', 'Close')}
                  disabled={seatPreOrderMutation.isPending}
                  onPress={() => setSeatPreOrderTarget(null)}
                  style={styles.closeButton}
                >
                  <X size={18} color={COLORS.text} />
                </Pressable>
              </View>

              {(() => {
                const availableTables = tables.filter((tb) => tb.status === 'AVAILABLE')
                const selectedTables = availableTables.filter((tb) => seatSelectedTableIds.includes(tb.id))
                const selectedCapacity = selectedTables.reduce((sum, tb) => sum + (Number(tb.capacity) || 0), 0)
                const needed = Number(seatPreOrderTarget.partySize || 1)
                const capacityOk = selectedTables.length > 0 && selectedCapacity >= needed
                const effectivePrimaryId =
                  seatPrimaryTableId && seatSelectedTableIds.includes(seatPrimaryTableId)
                    ? seatPrimaryTableId
                    : seatSelectedTableIds[0] ?? ''

                const toggleSeatTable = (tb: Table) => {
                  setSeatError(null)
                  setSeatSelectedTableIds((prev) => {
                    const exists = prev.includes(tb.id)
                    const next = exists ? prev.filter((id) => id !== tb.id) : [...prev, tb.id]
                    if (!next.includes(seatPrimaryTableId)) {
                      setSeatPrimaryTableId(next[0] ?? '')
                    } else if (!seatPrimaryTableId && next.length > 0) {
                      setSeatPrimaryTableId(next[0])
                    }
                    return next
                  })
                }

                return (
                  <>
                    <View style={styles.seatCapacityRow}>
                      <View style={styles.capacityPill}>
                        <Users size={13} color={COLORS.orangeDark} />
                        <Text style={styles.capacityPillText}>
                          {t(`Cần tối thiểu: ${needed} chỗ`, `Required: ${needed} seats`)}
                        </Text>
                      </View>
                      <View
                        style={[
                          styles.capacityPill,
                          !capacityOk && { backgroundColor: COLORS.errorSoft, borderColor: COLORS.errorBorder },
                        ]}
                      >
                        <Text style={[styles.capacityPillText, !capacityOk && { color: COLORS.error }]}>
                          {t(
                            `Đã chọn: ${selectedCapacity}/${needed} chỗ (${selectedTables.length} bàn)`,
                            `Selected: ${selectedCapacity}/${needed} seats (${selectedTables.length} tables)`,
                          )}
                        </Text>
                      </View>
                    </View>

                    {seatError ? (
                      <View style={[styles.modalNotice, styles.noticeError]}>
                        <Text style={[styles.noticeText, styles.noticeErrorText]}>{seatError}</Text>
                      </View>
                    ) : null}

                    <ScrollView style={styles.opsModalBody} contentContainerStyle={styles.opsModalBodyContent}>
                      <View style={styles.preOrderListBox}>
                        <Text style={styles.fieldLabel}>
                          {t('Danh sách món đặt trước sẽ đẩy xuống bếp', 'Pre-order dishes for kitchen')}
                        </Text>
                        {(seatPreOrderTarget.items ?? []).map((it: any, idx: number) => (
                          <Text key={`${it.menuItemId}-${idx}`} style={styles.preOrderDishBullet}>
                            • {it.quantity}× {it.menuItemName}
                          </Text>
                        ))}
                      </View>

                      <Text style={styles.fieldLabel}>
                        {t(
                          'Chọn 1 bàn đủ chỗ hoặc chọn nhiều bàn để tự động ghép bàn:',
                          'Select 1 table or multiple tables to automatically merge:',
                        )}
                      </Text>

                      {availableTables.length === 0 ? (
                        <View style={styles.splitEmptyBox}>
                          <Text style={styles.splitEmptyText}>
                            {t('Hiện không còn bàn Trống nào khả dụng.', 'No available tables right now.')}
                          </Text>
                        </View>
                      ) : (
                        <View style={styles.mergeGrid}>
                          {availableTables.map((tb) => {
                            const checked = seatSelectedTableIds.includes(tb.id)
                            const cap = typeof tb.capacity === 'number' ? tb.capacity : 0
                            return (
                              <Pressable
                                key={tb.id}
                                accessibilityRole="checkbox"
                                accessibilityState={{ checked }}
                                disabled={seatPreOrderMutation.isPending}
                                onPress={() => toggleSeatTable(tb)}
                                style={[
                                  styles.mergeTableOption,
                                  checked && styles.mergeTableOptionChecked,
                                ]}
                              >
                                <View style={styles.mergeOptionTop}>
                                  <View style={[styles.checkboxBox, checked && styles.checkboxBoxChecked]}>
                                    {checked ? <Check size={12} color={COLORS.white} /> : null}
                                  </View>
                                  <Text style={styles.mergeOptionTitle} numberOfLines={1}>
                                    {t('Bàn', 'Table')} {tb.tableNumber || tb.name || '—'}
                                  </Text>
                                </View>
                                <Text style={styles.mergeOptionSeats}>
                                  {typeof tb.floor === 'number' ? `T${tb.floor} · ` : ''}
                                  {cap} {t('ghế', 'seats')}
                                </Text>
                              </Pressable>
                            )
                          })}
                        </View>
                      )}

                      {selectedTables.length >= 2 ? (
                        <View style={styles.dropdownSection}>
                          <Text style={styles.fieldLabel}>
                            {t('Bàn chính đại diện nhóm ghép:', 'Primary table for merged group:')}
                          </Text>
                          <View style={styles.dropdownMenu}>
                            {selectedTables.map((tb) => {
                              const active = tb.id === effectivePrimaryId
                              return (
                                <Pressable
                                  key={tb.id}
                                  onPress={() => setSeatPrimaryTableId(tb.id)}
                                  style={[styles.dropdownItem, active && styles.dropdownItemActive]}
                                >
                                  <Text style={[styles.dropdownItemText, active && styles.dropdownItemTextActive]}>
                                    {t('Bàn', 'Table')} {tb.tableNumber || tb.name} ({tb.capacity} {t('ghế', 'seats')})
                                  </Text>
                                  {active ? <Check size={14} color={COLORS.orangeDark} /> : null}
                                </Pressable>
                              )
                            })}
                          </View>
                        </View>
                      ) : null}
                    </ScrollView>

                    <View style={styles.confirmActions}>
                      <Pressable
                        accessibilityRole="button"
                        disabled={seatPreOrderMutation.isPending || !capacityOk || !effectivePrimaryId}
                        onPress={() => {
                          setSeatError(null)
                          seatPreOrderMutation.mutate({
                            reservationId: seatPreOrderTarget.reservationId,
                            tableIds: seatSelectedTableIds,
                            primaryTableId: effectivePrimaryId,
                            pushToKitchen: false,
                          })
                        }}
                        style={[
                          styles.confirmCancelBtn,
                          (seatPreOrderMutation.isPending || !capacityOk || !effectivePrimaryId) &&
                            styles.disabledButton,
                        ]}
                      >
                        <Text style={styles.confirmCancelText}>
                          {t('Xếp bàn nhận khách', 'Seat Table(s)')}
                        </Text>
                      </Pressable>
                      <Pressable
                        accessibilityRole="button"
                        disabled={seatPreOrderMutation.isPending || !capacityOk || !effectivePrimaryId}
                        onPress={() => {
                          setSeatError(null)
                          seatPreOrderMutation.mutate({
                            reservationId: seatPreOrderTarget.reservationId,
                            tableIds: seatSelectedTableIds,
                            primaryTableId: effectivePrimaryId,
                            pushToKitchen: true,
                          })
                        }}
                        style={[
                          styles.confirmPrimaryBtn,
                          (seatPreOrderMutation.isPending || !capacityOk || !effectivePrimaryId) &&
                            styles.disabledButton,
                        ]}
                      >
                        {seatPreOrderMutation.isPending ? (
                          <ActivityIndicator size="small" color={COLORS.white} />
                        ) : (
                          <Text style={styles.confirmPrimaryText}>
                            {t('Đẩy món xuống bếp', 'Seat & Push to Kitchen')}
                          </Text>
                        )}
                      </Pressable>
                    </View>
                  </>
                )
              })()}
            </View>
          ) : null}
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
    backgroundColor: COLORS.headerBg,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.headerBorder,
  },
  brandBlock: { minHeight: 40, flexDirection: 'row', alignItems: 'center', gap: 10 },
  brandIconWrap: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: COLORS.headerSurface,
    borderWidth: 1,
    borderColor: COLORS.headerBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },
  brand: { color: COLORS.headerText, fontSize: 20, fontWeight: '900', letterSpacing: 0.3 },
  workspaceTag: {
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 7,
    backgroundColor: COLORS.headerSurface,
    borderWidth: 1,
    borderColor: COLORS.headerBorder,
  },
  workspaceText: { color: COLORS.headerMuted, fontSize: 10, fontWeight: '800' },
  topActions: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'flex-end', gap: 8 },
  reloadButton: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 9,
    backgroundColor: COLORS.headerSurface,
    borderWidth: 1,
    borderColor: COLORS.headerBorder,
  },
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
    backgroundColor: COLORS.headerSurface,
    borderWidth: 1,
    borderColor: COLORS.headerBorder,
  },
  languageText: { color: COLORS.headerText, fontWeight: '800', fontSize: 12 },
  userChip: {
    minHeight: 40,
    paddingHorizontal: 10,
    justifyContent: 'center',
    borderRadius: 9,
    borderWidth: 1,
    borderColor: COLORS.headerBorder,
    backgroundColor: COLORS.headerSurface,
  },
  userName: { maxWidth: 170, color: COLORS.headerText, fontSize: 12, fontWeight: '800' },
  userRole: { color: COLORS.headerSubtle, fontSize: 9, fontWeight: '800' },
  signOutButton: {
    minHeight: 40,
    paddingHorizontal: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderRadius: 9,
    backgroundColor: COLORS.headerSurface,
    borderWidth: 1,
    borderColor: COLORS.headerBorder,
  },
  signOutText: { color: COLORS.headerSignOut, fontSize: 11, fontWeight: '800' },

  shiftBar: {
    minHeight: 74,
    paddingHorizontal: 20,
    paddingVertical: 12,
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 14,
    backgroundColor: COLORS.white,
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
    backgroundColor: COLORS.surfaceSubtle,
  },
  shiftCopy: { flex: 1, minWidth: 120 },
  shiftName: { color: COLORS.text, fontSize: 12, fontWeight: '800' },
  shiftTime: { color: COLORS.muted, fontSize: 11, marginTop: 2 },
  checkInButton: {
    minHeight: 36,
    paddingHorizontal: 11,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    borderRadius: 8,
    backgroundColor: COLORS.orange,
  },
  checkInText: { color: COLORS.white, fontSize: 11, fontWeight: '800' },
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
    minHeight: 102,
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
  orderList: { maxHeight: 380, marginTop: 12 },
  orderListContent: { paddingBottom: 5, gap: 8 },
  modalEmptyText: { color: COLORS.textSecondary, fontSize: 13, lineHeight: 20, paddingVertical: 14 },
  confirmModal: { width: '100%', maxWidth: 440, padding: 18, borderRadius: 18, backgroundColor: COLORS.white, borderWidth: 1, borderColor: COLORS.border, gap: 14 },
  confirmBody: { color: COLORS.textSecondary, fontSize: 13, lineHeight: 20 },
  confirmActions: { flexDirection: 'row', gap: 10, marginTop: 2 },
  confirmCancelBtn: { flex: 1, minHeight: 42, alignItems: 'center', justifyContent: 'center', borderRadius: 9, borderWidth: 1, borderColor: COLORS.borderStrong, backgroundColor: COLORS.white },
  confirmCancelText: { color: COLORS.text, fontSize: 12, fontWeight: '700' },
  confirmPrimaryBtn: { flex: 1, minHeight: 42, alignItems: 'center', justifyContent: 'center', borderRadius: 9, backgroundColor: COLORS.orange },
  confirmPrimaryText: { color: COLORS.white, fontSize: 12, fontWeight: '800' },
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

  mergeFlag: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    backgroundColor: COLORS.orangeSoft,
    borderWidth: 1,
    borderColor: COLORS.orangeBorder,
  },
  mergeFlagText: { color: COLORS.orangeDark, fontSize: 10, fontWeight: '800' },

  quickActionBar: {
    marginTop: 14,
    padding: 16,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: COLORS.orangeBorder,
    backgroundColor: COLORS.orangeSoft,
    gap: 12,
  },
  quickActionHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  quickActionLabel: {
    color: COLORS.orangeDark,
    fontSize: 12,
    fontWeight: '900',
    letterSpacing: 0.4,
    flex: 1,
  },
  quickActionTarget: { color: COLORS.text, fontWeight: '900' },
  quickActionClearBtn: {
    width: 28,
    height: 28,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  quickActionButtons: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  quickSecondaryBtn: {
    minHeight: 40,
    paddingHorizontal: 14,
    borderRadius: 9,
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
    backgroundColor: COLORS.white,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
  },
  quickSecondaryBtnText: { color: COLORS.text, fontSize: 12, fontWeight: '800' },
  quickPrimaryBtn: {
    minHeight: 40,
    paddingHorizontal: 16,
    borderRadius: 9,
    backgroundColor: COLORS.orange,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
  },
  quickPrimaryBtnText: { color: COLORS.white, fontSize: 12, fontWeight: '800' },

  opsModal: {
    width: '100%',
    maxWidth: 660,
    maxHeight: '90%',
    padding: 18,
    borderRadius: 18,
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 12,
  },
  capacityPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: COLORS.orangeSoft,
    borderWidth: 1,
    borderColor: COLORS.orangeBorder,
  },
  capacityPillText: { color: COLORS.orangeDark, fontSize: 11, fontWeight: '800' },
  opsModalBody: { maxHeight: 420 },
  opsModalBodyContent: { gap: 14, paddingBottom: 6 },

  mergeGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  mergeTableOption: {
    width: '48.5%',
    padding: 11,
    borderRadius: 11,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.white,
    gap: 8,
  },
  mergeTableOptionChecked: {
    borderColor: COLORS.orange,
    backgroundColor: COLORS.orangeSoft,
  },
  mergeTableOptionDisabled: {
    opacity: 0.48,
    backgroundColor: COLORS.surfaceMuted,
  },
  mergeOptionTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  checkboxBox: {
    width: 18,
    height: 18,
    borderRadius: 5,
    borderWidth: 1.5,
    borderColor: COLORS.borderStrong,
    backgroundColor: COLORS.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkboxBoxChecked: {
    borderColor: COLORS.orange,
    backgroundColor: COLORS.orange,
  },
  mergeOptionTitle: { flex: 1, color: COLORS.text, fontSize: 13, fontWeight: '800' },
  mergeOptionMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 6,
  },
  mergeOptionSeats: { color: COLORS.textSecondary, fontSize: 11, fontWeight: '600' },
  miniStatusBadge: {
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 999,
    borderWidth: 1,
  },
  miniStatusText: { fontSize: 10, fontWeight: '700' },

  dropdownSection: { gap: 6 },
  fieldLabel: { color: COLORS.text, fontSize: 12, fontWeight: '800' },
  dropdownTrigger: {
    minHeight: 42,
    paddingHorizontal: 12,
    borderRadius: 9,
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
    backgroundColor: COLORS.white,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  dropdownTriggerText: { color: COLORS.text, fontSize: 13, fontWeight: '600', flex: 1 },
  dropdownPlaceholder: { color: COLORS.muted },
  dropdownMenu: {
    borderRadius: 10,
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
    backgroundColor: COLORS.white,
    overflow: 'hidden',
  },
  splitDropdownScroll: {
    maxHeight: 165,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
    backgroundColor: COLORS.white,
  },
  dropdownItem: {
    paddingHorizontal: 12,
    paddingVertical: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  dropdownItemActive: { backgroundColor: COLORS.orangeSoft },
  dropdownItemText: { color: COLORS.text, fontSize: 12, fontWeight: '600' },
  dropdownItemTextActive: { color: COLORS.orangeDark, fontWeight: '800' },

  splitEmptyBox: {
    padding: 16,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surfaceSubtle,
  },
  splitEmptyText: { color: COLORS.textSecondary, fontSize: 13, textAlign: 'center' },
  splitDishList: { gap: 8 },
  splitDishRow: {
    padding: 11,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.white,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  splitDishRowInvalid: {
    borderColor: COLORS.errorBorder,
    backgroundColor: COLORS.errorSoft,
  },
  splitDishInfo: { flex: 1, gap: 2 },
  splitDishName: { color: COLORS.text, fontSize: 13, fontWeight: '800' },
  splitDishMeta: { color: COLORS.textSecondary, fontSize: 11 },
  splitInvalidHint: { color: COLORS.error, fontSize: 11, fontWeight: '700' },
  splitQtyInput: {
    width: 72,
    minHeight: 38,
    paddingHorizontal: 10,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
    backgroundColor: COLORS.surfaceSubtle,
    color: COLORS.text,
    fontSize: 14,
    fontWeight: '800',
    textAlign: 'center',
  },
  splitQtyInputInvalid: {
    borderColor: COLORS.error,
    backgroundColor: COLORS.white,
  },

  preOrderBannerWrap: {
    padding: 14,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: COLORS.orange,
    backgroundColor: COLORS.orangeSoft,
    gap: 10,
  },
  preOrderBannerHead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  preOrderBannerHeading: {
    color: COLORS.orangeDark,
    fontSize: 12,
    fontWeight: '900',
    letterSpacing: 0.4,
    flex: 1,
  },
  preOrderBannerCard: {
    padding: 12,
    borderRadius: 11,
    borderWidth: 1,
    borderColor: COLORS.orangeBorder,
    backgroundColor: COLORS.white,
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  preOrderGuestLine: {
    color: COLORS.text,
    fontSize: 13,
    fontWeight: '800',
  },
  preOrderItemsLine: {
    color: COLORS.textSecondary,
    fontSize: 12,
    fontWeight: '600',
  },
  preOrderSeatedMeta: {
    color: COLORS.orangeDark,
    fontSize: 11,
    fontWeight: '800',
  },
  preOrderActionCol: {
    flexDirection: 'row',
    gap: 8,
  },
  preOrderSeatBtn: {
    minHeight: 38,
    paddingHorizontal: 14,
    borderRadius: 9,
    backgroundColor: COLORS.headerBg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  preOrderSeatBtnText: {
    color: COLORS.white,
    fontSize: 12,
    fontWeight: '800',
  },
  preOrderPushBtn: {
    minHeight: 38,
    paddingHorizontal: 14,
    borderRadius: 9,
    backgroundColor: COLORS.orange,
    alignItems: 'center',
    justifyContent: 'center',
  },
  preOrderPushBtnText: {
    color: COLORS.white,
    fontSize: 12,
    fontWeight: '800',
  },
  seatCapacityRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  preOrderListBox: {
    padding: 12,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surfaceSubtle,
    gap: 4,
  },
  preOrderDishBullet: {
    color: COLORS.text,
    fontSize: 12,
    fontWeight: '600',
  },
})
