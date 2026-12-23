import React, { useCallback, useMemo, useState } from 'react'
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native'
import { useNavigation, useRoute } from '@react-navigation/native'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import {
  AlertCircle,
  Bell,
  Check,
  CheckCircle2,
  CreditCard,
  Flame,
  RefreshCw,
  UtensilsCrossed,
} from 'lucide-react-native'

import { ROUTES } from '@/constants/routes'
import { useClientLocale } from '@/contexts/ClientLocaleContext'
import { useSocketMultiple } from '@/hooks/useSocket'
import { orderService } from '@/services/modules/orderService'
import { useCartStore } from '@/stores/cartStore'
import { formatCustomerUSD, parseValidPrice } from '@/utils/formatCustomerUSD'

const C = {
  headerBg: '#171717',
  headerPillBg: '#262626',
  headerBorder: '#333333',
  bg: '#F7F5F2',
  surface: '#FFFFFF',
  ink: '#171717',
  muted: '#6B6660',
  border: '#E5E7E8',
  orange: '#D95D16',
  orangeLight: '#F97316',
  orangeSoft: '#FFF3EC',
  orangeBorder: '#F5C4A7',
  red: '#DC2626',
  redSoft: '#FEF2F2',
  redBorder: '#FECACA',
  successBg: '#ECFDF5',
  successText: '#047857',
  successBorder: '#A7F3D0',
  disabledBg: '#F3F4F6',
  disabledText: '#9CA3AF',
}

interface CustomerTableRow {
  id: string
  tableNumber: string
  floor: number
  capacity: number
  status: string
  isOwnActiveSession?: boolean
  diningSessions?: { id: string; sessionCode: string; status: string }[]
}

interface ActiveOrderRow {
  id: string
  orderCode: string
  sessionId: string
  status: string
  totalAmount: string | number
  createdAt: string
  waiterCall?: { createdAt: string; acknowledged: boolean } | null
  paymentCall?: { createdAt: string; acknowledged: boolean } | null
  session?: {
    id: string
    sessionCode: string
    table?: { id: string; tableNumber: string; floor: number }
  }
  orderItems?: {
    id: string
    menuItemId: string
    quantity: number
    unitPrice: string | number
    notes?: string | null
    itemStatus: 'PENDING' | 'COOKING' | 'READY' | 'SERVED' | 'REJECTED'
    rejectionReason?: string | null
    menuItem?: { name: string; category?: { name: string } | null }
  }[]
}

type ViewMode = 'tracking' | 'tables'

export default function OrderStatusScreen() {
  const navigation = useNavigation<any>()
  const route = useRoute<any>()
  const queryClient = useQueryClient()
  const { width } = useWindowDimensions()
  const { locale, t } = useClientLocale()
  const setSelectedDineInTable = useCartStore((state) => state.setSelectedDineInTable)

  const isWide = width >= 860

  const [mode, setMode] = useState<ViewMode | null>(null)
  const [selectedTableId, setSelectedTableId] = useState<string | null>(
    route.params?.tableId ?? null,
  )
  const [selectedFloor, setSelectedFloor] = useState<number | 'ALL'>('ALL')
  const [callingWaiter, setCallingWaiter] = useState(false)
  const [callingPayment, setCallingPayment] = useState(false)
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null)

  const activeOrdersQuery = useQuery({
    queryKey: ['customer-active-orders'],
    queryFn: () => orderService.getCustomerActiveOrders(),
    refetchInterval: 10000,
  })

  const tablesQuery = useQuery({
    queryKey: ['customer-tables'],
    queryFn: () => orderService.getCustomerTables(),
    refetchInterval: 15000,
  })

  const invalidateLiveState = useCallback(() => {
    void queryClient.invalidateQueries({ queryKey: ['customer-active-orders'] })
    void queryClient.invalidateQueries({ queryKey: ['customer-tables'] })
  }, [queryClient])

  useSocketMultiple([
    { name: 'order:new', handler: invalidateLiveState },
    {
      name: 'order:item-updated',
      handler: (payload: any) => {
        invalidateLiveState()
        if (payload?.itemStatus === 'REJECTED' && payload?.dishName) {
          setFeedback({
            type: 'err',
            text: t(
              `Bếp đã từ chối món ${payload.dishName}${payload.rejectionReason ? `: ${payload.rejectionReason}` : ''}`,
              `Kitchen rejected ${payload.dishName}${payload.rejectionReason ? `: ${payload.rejectionReason}` : ''}`,
            ),
          })
        } else if (payload?.itemStatus === 'READY' && payload?.dishName) {
          setFeedback({
            type: 'ok',
            text: t(
              `Món ${payload.dishName} đã nấu xong và sẵn sàng phục vụ!`,
              `${payload.dishName} is ready to be served!`,
            ),
          })
        }
      },
    },
    { name: 'order:ready', handler: invalidateLiveState },
    { name: 'order:served', handler: invalidateLiveState },
    {
      name: 'waiter:assistance-acknowledged',
      handler: () => {
        invalidateLiveState()
        setFeedback({
          type: 'ok',
          text: t(
            'Nhân viên phục vụ đã tiếp nhận yêu cầu của bàn bạn.',
            'A waiter has acknowledged your table request.',
          ),
        })
      },
    },
    {
      name: 'menu:availability-updated',
      handler: () => {
        void queryClient.invalidateQueries({ queryKey: ['customer-menu-dinein'] })
      },
    },
    {
      name: 'bill:paid',
      handler: (payload: any) => {
        invalidateLiveState()
        const tableLabel = payload?.tableNumber ? `Bàn ${payload.tableNumber}` : 'bàn của bạn'
        const tableLabelEn = payload?.tableNumber ? `Table ${payload.tableNumber}` : 'your table'
        setFeedback({
          type: 'ok',
          text: t(
            `Hóa đơn cho ${tableLabel} đã được thu ngân xác nhận thanh toán thành công!`,
            `Bill for ${tableLabelEn} has been confirmed paid by the cashier!`,
          ),
        })
      },
    },
    { name: 'connect', handler: invalidateLiveState },
  ])

  const activeOrders = useMemo(
    () => (activeOrdersQuery.data ?? []) as ActiveOrderRow[],
    [activeOrdersQuery.data],
  )
  const tables = useMemo(
    () => (tablesQuery.data ?? []) as CustomerTableRow[],
    [tablesQuery.data],
  )

  const effectiveTableId =
    selectedTableId ??
    activeOrders[0]?.session?.table?.id ??
    (route.params?.tableId ? String(route.params.tableId) : null)

  const resolvedMode: ViewMode =
    route.params?.pickTable && mode !== 'tracking'
      ? 'tables'
      : mode ?? (activeOrders.length > 0 ? 'tracking' : 'tables')

  const floors = useMemo(() => {
    const set = new Set<number>()
    tables.forEach((tb) => {
      if (typeof tb.floor === 'number') set.add(tb.floor)
    })
    return Array.from(set).sort((a, b) => a - b)
  }, [tables])

  const filteredTables = useMemo(() => {
    if (selectedFloor === 'ALL') return tables
    return tables.filter((tb) => tb.floor === selectedFloor)
  }, [selectedFloor, tables])

  const selectedTable = useMemo(
    () => tables.find((tb) => tb.id === effectiveTableId) ?? null,
    [effectiveTableId, tables],
  )

  // Active session & tracking aggregation
  const currentSessionId = activeOrders[0]?.sessionId ?? null
  const currentTableNumber =
    activeOrders[0]?.session?.table?.tableNumber ?? selectedTable?.tableNumber ?? '--'
  const currentOrderCode = activeOrders[0]?.orderCode ?? ''

  const allOrderedLines = useMemo(() => {
    const lines: {
      id: string
      orderCode: string
      dishName: string
      quantity: number
      unitPrice: number
      itemStatus: 'PENDING' | 'COOKING' | 'READY' | 'SERVED' | 'REJECTED'
      rejectionReason?: string | null
    }[] = []
    for (const order of activeOrders) {
      for (const item of order.orderItems ?? []) {
        lines.push({
          id: item.id,
          orderCode: order.orderCode,
          dishName: item.menuItem?.name ?? t('Món ăn', 'Dish'),
          quantity: item.quantity,
          unitPrice: parseValidPrice(item.unitPrice) ?? 0,
          itemStatus: item.itemStatus,
          rejectionReason: item.rejectionReason,
        })
      }
    }
    return lines
  }, [activeOrders, t])

  const activeSessionSubtotal = useMemo(() => {
    return allOrderedLines
      .filter((line) => line.itemStatus !== 'REJECTED')
      .reduce((acc, line) => acc + line.unitPrice * line.quantity, 0)
  }, [allOrderedLines])

  const progressSummary = useMemo(() => {
    const valid = allOrderedLines.filter((l) => l.itemStatus !== 'REJECTED')
    if (!valid.length) {
      return {
        step: 1,
        label: allOrderedLines.length
          ? t('Món đã bị từ chối', 'Dishes rejected')
          : t('Đã đặt', 'Placed'),
      }
    }
    const hasCooking = valid.some((l) => l.itemStatus === 'COOKING')
    const allReadyOrServed = valid.every(
      (l) => l.itemStatus === 'READY' || l.itemStatus === 'SERVED',
    )
    const allServed = valid.every((l) => l.itemStatus === 'SERVED')
    if (allServed) return { step: 3, label: t('Đã phục vụ', 'Served') }
    if (allReadyOrServed) return { step: 3, label: t('Sẵn sàng phục vụ', 'Ready to serve') }
    if (hasCooking || valid.some((l) => l.itemStatus === 'READY' || l.itemStatus === 'SERVED')) {
      return { step: 2, label: t('Đang chế biến', 'Cooking') }
    }
    return { step: 1, label: t('Đang chờ bếp nhận', 'Waiting for kitchen') }
  }, [allOrderedLines, t])

  const waiterCallState = activeOrders[0]?.waiterCall ?? null
  const paymentCallState = activeOrders[0]?.paymentCall ?? null

  const handleSelectTable = (table: CustomerTableRow) => {
    setFeedback(null)
    if (table.isOwnActiveSession) {
      const ownSessionId = table.diningSessions?.[0]?.id ?? null
      setSelectedTableId(table.id)
      setSelectedDineInTable({
        id: table.id,
        tableNumber: table.tableNumber,
        floor: table.floor,
        sessionId: ownSessionId,
      })
      setMode('tracking')
      return
    }
    if (table.status !== 'AVAILABLE') {
      return
    }
    setSelectedTableId(table.id)
    setSelectedDineInTable({
      id: table.id,
      tableNumber: table.tableNumber,
      floor: table.floor,
      sessionId: null,
    })
    navigation.navigate(ROUTES.CLIENT.MENU, {
      tableId: table.id,
      tableNumber: table.tableNumber,
    })
  }

  const handleOpenAddMore = () => {
    if (!currentSessionId || !activeOrders[0]?.session?.table?.id) return
    const tbl = activeOrders[0].session.table
    setFeedback(null)
    setSelectedDineInTable({
      id: tbl.id,
      tableNumber: tbl.tableNumber,
      floor: tbl.floor,
      sessionId: currentSessionId,
    })
    navigation.navigate(ROUTES.CLIENT.MENU, {
      tableId: tbl.id,
      tableNumber: tbl.tableNumber,
      sessionId: currentSessionId,
    })
  }

  const handleCallWaiter = async () => {
    if (!currentSessionId || callingWaiter) return
    setCallingWaiter(true)
    setFeedback(null)
    try {
      const res = await orderService.customerCallWaiter(currentSessionId)
      await queryClient.invalidateQueries({ queryKey: ['customer-active-orders'] })
      setFeedback({
        type: 'ok',
        text: res.cooldownActive
          ? t(
              'Bạn vừa gọi nhân viên phục vụ. Nhân viên đang tới hỗ trợ.',
              'Assistance request was recently sent. A waiter is on the way.',
            )
          : t(
              'Đã gửi yêu cầu gọi nhân viên phục vụ tới bàn của bạn.',
              'Waiter assistance request sent for your table.',
            ),
      })
    } catch (err: any) {
      const rawMsg = String(err?.response?.data?.message || '').toLowerCase()
      setFeedback({
        type: 'err',
        text: rawMsg.includes('no active customer orders')
          ? t('Chưa tìm thấy đơn đang mở của bạn ở bàn này.', 'No active orders found for your table.')
          : rawMsg.includes('session not found')
            ? t('Không tìm thấy phiên bàn đang mở.', 'Dining session not found.')
            : t('Không thể gửi yêu cầu gọi nhân viên. Vui lòng thử lại.', 'Could not call waiter. Please try again.'),
      })
    } finally {
      setCallingWaiter(false)
    }
  }

  const handleCallPayment = async () => {
    if (!currentSessionId || callingPayment) return
    setCallingPayment(true)
    setFeedback(null)
    try {
      await orderService.customerCallForPayment(currentSessionId)
      await queryClient.invalidateQueries({ queryKey: ['customer-active-orders'] })
      setFeedback({
        type: 'ok',
        text: t(
          'Đã gửi yêu cầu thanh toán tới thu ngân và nhân viên phục vụ.',
          'Payment request sent to cashier and waiter.',
        ),
      })
    } catch (err: any) {
      const rawMsg = String(err?.response?.data?.message || '').toLowerCase()
      setFeedback({
        type: 'err',
        text: rawMsg.includes('open session with orders required')
          ? t('Bàn cần có món đang phục vụ trước khi yêu cầu thanh toán.', 'An open session with orders is required before requesting payment.')
          : t('Không thể gửi yêu cầu thanh toán. Vui lòng thử lại.', 'Could not request payment. Please try again.'),
      })
    } finally {
      setCallingPayment(false)
    }
  }

  const renderItemStatusBadge = (
    status: NonNullable<ActiveOrderRow['orderItems']>[number]['itemStatus'],
  ) => {
    switch (status) {
      case 'PENDING':
        return {
          label: t('Đang chờ', 'Pending'),
          bg: '#F3F4F6',
          text: '#374151',
          border: '#E5E7EB',
        }
      case 'COOKING':
        return {
          label: t('Đang nấu', 'Cooking'),
          bg: C.orangeSoft,
          text: C.orange,
          border: C.orangeBorder,
        }
      case 'READY':
        return {
          label: t('Sẵn sàng', 'Ready'),
          bg: C.successBg,
          text: C.successText,
          border: C.successBorder,
        }
      case 'SERVED':
        return {
          label: t('Đã phục vụ', 'Served'),
          bg: '#171717',
          text: '#FFFFFF',
          border: '#171717',
        }
      case 'REJECTED':
      default:
        return {
          label: t('Từ chối', 'Rejected'),
          bg: C.redSoft,
          text: C.red,
          border: C.redBorder,
        }
    }
  }

  const renderTableStatusLabel = (table: CustomerTableRow) => {
    if (table.isOwnActiveSession) {
      return {
        label: t('Bàn của bạn', 'Your Table'),
        color: C.orange,
        bg: C.orangeSoft,
        border: C.orangeBorder,
      }
    }
    switch (table.status) {
      case 'AVAILABLE':
        return {
          label: t('Bàn trống', 'Available'),
          color: C.successText,
          bg: C.successBg,
          border: C.successBorder,
        }
      case 'OCCUPIED':
        return {
          label: t('Đang có khách', 'Occupied'),
          color: C.disabledText,
          bg: C.disabledBg,
          border: C.border,
        }
      case 'RESERVED':
        return {
          label: t('Đã đặt trước', 'Reserved'),
          color: '#92400E',
          bg: '#FFFBEB',
          border: '#FDE68A',
        }
      default:
        return {
          label: t('Không khả dụng', 'Unavailable'),
          color: C.disabledText,
          bg: C.disabledBg,
          border: C.border,
        }
    }
  }

  return (
    <View style={styles.root}>
      {feedback && (
        <View style={styles.feedbackWrap}>
          <View
            style={[
              styles.feedbackBanner,
              feedback.type === 'ok' ? styles.feedbackOk : styles.feedbackErr,
            ]}
          >
            <Text
              style={[
                styles.feedbackText,
                { color: feedback.type === 'ok' ? C.successText : C.red },
              ]}
            >
              {feedback.text}
            </Text>
          </View>
        </View>
      )}

      {activeOrdersQuery.isLoading && resolvedMode === 'tracking' ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={C.orange} />
          <Text style={styles.mutedText}>{t('Đang tải đơn tại bàn...', 'Loading dine-in order...')}</Text>
        </View>
      ) : resolvedMode === 'tracking' && activeOrders.length > 0 ? (
        <ScrollView style={styles.scroll} contentContainerStyle={styles.trackingContainer}>
          {/* Table Code + Order Code + "+ Gọi thêm món" */}
          <View style={styles.tableTopRow}>
            <View>
              <Text style={styles.tableHeroTitle}>{currentTableNumber}</Text>
              <Text style={styles.tableHeroOrderCode}>{currentOrderCode}</Text>
            </View>
            <View style={styles.topActionRow}>
              <Pressable
                style={styles.refreshIconBtn}
                onPress={invalidateLiveState}
                accessibilityLabel={t('Tải lại', 'Refresh')}
              >
                <RefreshCw size={16} color={C.ink} />
              </Pressable>
              <Pressable style={styles.addMoreBtn} onPress={handleOpenAddMore}>
                <UtensilsCrossed size={15} color="#FFFFFF" />
                <Text style={styles.addMoreBtnText}>{t('+ Gọi thêm món', '+ Add dishes')}</Text>
              </Pressable>
            </View>
          </View>

          {/* TIẾN TRÌNH CHUẨN BỊ MÓN ĂN Card */}
          <View style={styles.card}>
            <View style={styles.progressHeaderRow}>
              <Text style={styles.progressTitle}>
                {t('TIẾN TRÌNH CHUẨN BỊ MÓN ĂN:', 'DISH PREPARATION PROGRESS:')}
              </Text>
              <Text style={styles.progressStatusLabel}>{progressSummary.label}</Text>
            </View>

            <View style={styles.stepperRow}>
              {/* Step 1: Đã đặt */}
              <View style={styles.stepItem}>
                <View
                  style={[
                    styles.stepCircle,
                    progressSummary.step >= 1 && styles.stepCircleDone,
                  ]}
                >
                  <CheckCircle2
                    size={22}
                    color={progressSummary.step >= 1 ? C.orange : C.disabledText}
                  />
                </View>
                <Text
                  style={[
                    styles.stepLabel,
                    progressSummary.step >= 1 && styles.stepLabelActive,
                  ]}
                >
                  {t('Đã đặt', 'Ordered')}
                </Text>
              </View>

              <View
                style={[
                  styles.stepConnector,
                  progressSummary.step >= 2 && styles.stepConnectorActive,
                ]}
              />

              {/* Step 2: Đang nấu */}
              <View style={styles.stepItem}>
                <View
                  style={[
                    styles.stepCircle,
                    progressSummary.step >= 2 && styles.stepCircleDone,
                  ]}
                >
                  <Flame
                    size={22}
                    color={progressSummary.step >= 2 ? C.orange : C.disabledText}
                  />
                </View>
                <Text
                  style={[
                    styles.stepLabel,
                    progressSummary.step >= 2 && styles.stepLabelActive,
                  ]}
                >
                  {t('Đang nấu', 'Cooking')}
                </Text>
              </View>

              <View
                style={[
                  styles.stepConnector,
                  progressSummary.step >= 3 && styles.stepConnectorActive,
                ]}
              />

              {/* Step 3: Sẵn sàng */}
              <View style={styles.stepItem}>
                <View
                  style={[
                    styles.stepCircle,
                    progressSummary.step >= 3 && styles.stepCircleDone,
                  ]}
                >
                  <CheckCircle2
                    size={22}
                    color={progressSummary.step >= 3 ? C.orange : C.disabledText}
                  />
                </View>
                <Text
                  style={[
                    styles.stepLabel,
                    progressSummary.step >= 3 && styles.stepLabelActive,
                  ]}
                >
                  {t('Sẵn sàng', 'Ready')}
                </Text>
              </View>
            </View>
          </View>

          {/* TRẠNG THÁI CÁC MÓN ĐÃ ĐẶT */}
          <Text style={styles.sectionHeading}>
            {t(
              `TRẠNG THÁI CÁC MÓN ĐÃ ĐẶT (${allOrderedLines.length}):`,
              `ORDERED DISH STATUS (${allOrderedLines.length}):`,
            )}
          </Text>

          <View style={styles.itemsStack}>
            {allOrderedLines.map((line) => {
              const badge = renderItemStatusBadge(line.itemStatus)
              return (
                <View key={line.id} style={styles.dishStatusCard}>
                  <View style={styles.dishStatusRow}>
                    <View style={styles.dishStatusLeft}>
                      <Text style={styles.dishStatusName}>
                        {line.quantity}× {line.dishName}
                      </Text>
                      <Text style={styles.dishStatusOrderCode}>
                        {line.orderCode} • {formatCustomerUSD(line.unitPrice * line.quantity)}
                      </Text>
                    </View>
                    <View
                      style={[
                        styles.statusBadge,
                        { backgroundColor: badge.bg, borderColor: badge.border },
                      ]}
                    >
                      <Text style={[styles.statusBadgeText, { color: badge.text }]}>
                        {badge.label}
                      </Text>
                    </View>
                  </View>

                  {line.itemStatus === 'REJECTED' && (
                    <View style={styles.rejectionBox}>
                      <AlertCircle size={14} color={C.red} />
                      <Text style={styles.rejectionText}>
                        {t('Lý do từ chối: ', 'Rejection reason: ')}
                        {line.rejectionReason || t('Món tạm thời không phục vụ', 'Item unavailable')}
                      </Text>
                    </View>
                  )}
                </View>
              )
            })}
          </View>

          {/* Bottom Summary + Waiter / Payment Action Card */}
          <View style={styles.summaryCard}>
            <View style={styles.summaryTotalRow}>
              <Text style={styles.summaryLabel}>
                {t(`Tổng tạm tính của ${currentTableNumber}:`, `Subtotal for ${currentTableNumber}:`)}
              </Text>
              <Text style={styles.summaryTotalValue}>
                {formatCustomerUSD(activeSessionSubtotal)}
              </Text>
            </View>

            {(waiterCallState || paymentCallState) && (
              <View style={styles.alertStatusRow}>
                {waiterCallState && (
                  <View style={styles.alertChip}>
                    <Bell size={12} color={C.orange} />
                    <Text style={styles.alertChipText}>
                      {waiterCallState.acknowledged
                        ? t('Nhân viên đã tiếp nhận gọi phục vụ', 'Waiter acknowledged assistance')
                        : t('Đã gửi yêu cầu gọi nhân viên', 'Waiter requested')}
                    </Text>
                  </View>
                )}
                {paymentCallState && (
                  <View style={[styles.alertChip, styles.alertChipDark]}>
                    <CreditCard size={12} color={C.ink} />
                    <Text style={[styles.alertChipText, { color: C.ink }]}>
                      {paymentCallState.acknowledged
                        ? t('Đã tiếp nhận yêu cầu thanh toán', 'Payment request acknowledged')
                        : t('Đã yêu cầu thanh toán tại bàn', 'Payment requested')}
                    </Text>
                  </View>
                )}
              </View>
            )}

            <View style={[styles.actionBtnRow, !isWide && styles.actionBtnStack]}>
              <Pressable
                style={[
                  styles.callWaiterBtn,
                  waiterCallState && {
                    backgroundColor: waiterCallState.acknowledged ? C.successBg : C.orangeSoft,
                    borderWidth: 1,
                    borderColor: waiterCallState.acknowledged ? C.successBorder : C.orangeBorder,
                  },
                  callingWaiter && styles.btnDisabled,
                ]}
                onPress={handleCallWaiter}
                disabled={callingWaiter || Boolean(waiterCallState)}
              >
                {callingWaiter ? (
                  <>
                    <ActivityIndicator size="small" color="#FFFFFF" />
                    <Text style={styles.actionBtnText}>
                      {t('Đang gửi yêu cầu...', 'Sending request...')}
                    </Text>
                  </>
                ) : waiterCallState ? (
                  <>
                    <Check
                      size={16}
                      color={waiterCallState.acknowledged ? C.successText : C.orange}
                    />
                    <Text
                      style={[
                        styles.actionBtnText,
                        { color: waiterCallState.acknowledged ? C.successText : C.orange },
                      ]}
                    >
                      {waiterCallState.acknowledged
                        ? t('Nhân viên đã tiếp nhận', 'Waiter acknowledged')
                        : t('Đã gọi nhân viên phục vụ', 'Waiter called')}
                    </Text>
                  </>
                ) : (
                  <>
                    <Bell size={16} color="#FFFFFF" />
                    <Text style={styles.actionBtnText}>
                      {t('Gọi nhân viên phục vụ', 'Call waiter')}
                    </Text>
                  </>
                )}
              </Pressable>

              <Pressable
                style={[
                  styles.callPaymentBtn,
                  paymentCallState && {
                    backgroundColor: paymentCallState.acknowledged ? C.successBg : '#262626',
                    borderWidth: 1,
                    borderColor: paymentCallState.acknowledged ? C.successBorder : '#404040',
                  },
                  callingPayment && styles.btnDisabled,
                ]}
                onPress={handleCallPayment}
                disabled={callingPayment || Boolean(paymentCallState)}
              >
                {callingPayment ? (
                  <>
                    <ActivityIndicator size="small" color="#FFFFFF" />
                    <Text style={styles.actionBtnText}>
                      {t('Đang gửi yêu cầu...', 'Sending request...')}
                    </Text>
                  </>
                ) : paymentCallState ? (
                  <>
                    <Check
                      size={16}
                      color={paymentCallState.acknowledged ? C.successText : '#FFFFFF'}
                    />
                    <Text
                      style={[
                        styles.actionBtnText,
                        paymentCallState.acknowledged ? { color: C.successText } : undefined,
                      ]}
                    >
                      {paymentCallState.acknowledged
                        ? t('Đã tiếp nhận thanh toán', 'Payment acknowledged')
                        : t('Đã yêu cầu thanh toán', 'Payment requested')}
                    </Text>
                  </>
                ) : (
                  <>
                    <CreditCard size={16} color="#FFFFFF" />
                    <Text style={styles.actionBtnText}>
                      {t('Yêu cầu thanh toán', 'Request payment')}
                    </Text>
                  </>
                )}
              </Pressable>
            </View>
          </View>
        </ScrollView>
      ) : (
        /* Table List View (Danh sách bàn -> Chọn bàn -> Quay về Menu) */
        <ScrollView style={styles.scroll} contentContainerStyle={styles.tablesContainer}>
          <View style={styles.tablesHeaderRow}>
            <View>
              <Text style={styles.tablesHeroTitle}>
                {t('Chọn bàn để bắt đầu gọi món', 'Select a table to start ordering')}
              </Text>
              <Text style={styles.tablesHeroSub}>
                {t(
                  'Chọn một bàn đang trống bên dưới. Bàn đang có khách sẽ được khóa để tránh trùng bàn.',
                  'Pick an available table below. Occupied tables are disabled to prevent conflicts.',
                )}
              </Text>
            </View>
            <Pressable
              style={styles.refreshBtn}
              onPress={() => tablesQuery.refetch()}
            >
              <RefreshCw size={15} color={C.ink} />
              <Text style={styles.refreshBtnText}>{t('Làm mới', 'Refresh')}</Text>
            </Pressable>
          </View>

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.catRow}
          >
            <Pressable
              style={[styles.catChip, selectedFloor === 'ALL' && styles.catChipActive]}
              onPress={() => setSelectedFloor('ALL')}
            >
              <Text
                style={[
                  styles.catChipText,
                  selectedFloor === 'ALL' && styles.catChipTextActive,
                ]}
              >
                {t(`Tất cả (${tables.length})`, `All (${tables.length})`)}
              </Text>
            </Pressable>
            {floors.map((fl) => {
              const count = tables.filter((tb) => tb.floor === fl).length
              return (
                <Pressable
                  key={fl}
                  style={[styles.catChip, selectedFloor === fl && styles.catChipActive]}
                  onPress={() => setSelectedFloor(fl)}
                >
                  <Text
                    style={[
                      styles.catChipText,
                      selectedFloor === fl && styles.catChipTextActive,
                    ]}
                  >
                    {t(`Tầng ${fl} (${count})`, `Floor ${fl} (${count})`)}
                  </Text>
                </Pressable>
              )
            })}
          </ScrollView>

          {tablesQuery.isLoading ? (
            <View style={styles.center}>
              <ActivityIndicator size="large" color={C.orange} />
              <Text style={styles.mutedText}>{t('Đang tải sơ đồ bàn...', 'Loading tables...')}</Text>
            </View>
          ) : tablesQuery.isError ? (
            <View style={styles.card}>
              <Text style={styles.rejectionText}>
                {t('Không thể tải danh sách bàn từ máy chủ.', 'Could not load tables from server.')}
              </Text>
            </View>
          ) : (
            <View style={styles.tableGrid}>
              {filteredTables.map((tb) => {
                const st = renderTableStatusLabel(tb)
                const clickable = tb.status === 'AVAILABLE' || Boolean(tb.isOwnActiveSession)
                return (
                  <Pressable
                    key={tb.id}
                    disabled={!clickable}
                    onPress={() => handleSelectTable(tb)}
                    style={[
                      styles.tableCard,
                      !clickable && styles.tableCardDisabled,
                      tb.isOwnActiveSession && styles.tableCardOwn,
                    ]}
                  >
                    <View style={styles.tableCardTop}>
                      <Text
                        style={[
                          styles.tableCardNumber,
                          !clickable && { color: C.disabledText },
                        ]}
                      >
                        {tb.tableNumber}
                      </Text>
                      <View
                        style={[
                          styles.tableStatusBadge,
                          { backgroundColor: st.bg, borderColor: st.border },
                        ]}
                      >
                        <Text style={[styles.tableStatusText, { color: st.color }]}>
                          {st.label}
                        </Text>
                      </View>
                    </View>
                    <Text style={styles.tableCardMeta}>
                      {t(`Tầng ${tb.floor}`, `Floor ${tb.floor}`)} • {tb.capacity}{' '}
                      {t('chỗ ngồi', 'seats')}
                    </Text>
                    <Text
                      style={[
                        styles.tableCardAction,
                        !clickable && { color: C.disabledText },
                      ]}
                    >
                      {tb.isOwnActiveSession
                        ? t('Xem đơn đang phục vụ →', 'View active order →')
                        : tb.status === 'AVAILABLE'
                          ? t('Nhấn để chọn bàn & gọi món →', 'Tap to choose table →')
                          : t('Hiện không thể chọn', 'Unavailable')}
                    </Text>
                  </Pressable>
                )
              })}
            </View>
          )}
        </ScrollView>
      )}
    </View>
  )
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: C.bg },
  flex1: { flex: 1 },
  scroll: { flex: 1 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 28, gap: 10 },
  mutedText: { fontSize: 13, color: C.muted },

  // Top Header matching Reference Image 1 layout + ROMS Black/Orange/White
  topHeader: {
    backgroundColor: C.headerBg,
    borderBottomWidth: 1,
    borderBottomColor: C.headerBorder,
    paddingVertical: 10,
    paddingHorizontal: 16,
  },
  topHeaderInner: {
    maxWidth: 1200,
    width: '100%',
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 10,
  },
  brandBtn: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  brandIconBox: {
    width: 30,
    height: 30,
    borderRadius: 8,
    backgroundColor: C.orange,
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandText: { fontSize: 17, fontWeight: '900', color: '#FFFFFF', letterSpacing: 0.6 },
  headerRightCluster: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 8 },
  rolePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#292524',
    borderColor: C.orange,
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
  },
  rolePillText: { fontSize: 12, fontWeight: '700', color: '#FFFFFF' },
  headerPillBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: C.headerPillBg,
    borderColor: C.headerBorder,
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    maxWidth: 160,
  },
  headerPillText: { fontSize: 12, fontWeight: '700', color: '#F5F5F4' },
  logoutPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#2A1818',
    borderColor: '#7F1D1D',
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
  },
  logoutPillText: { fontSize: 12, fontWeight: '700', color: '#FECACA' },

  feedbackWrap: { maxWidth: 1120, width: '100%', alignSelf: 'center', paddingHorizontal: 16, paddingTop: 12 },
  feedbackBanner: { borderRadius: 10, padding: 12, borderWidth: 1 },
  feedbackOk: { backgroundColor: C.successBg, borderColor: C.successBorder },
  feedbackErr: { backgroundColor: C.redSoft, borderColor: C.redBorder },
  feedbackText: { fontSize: 13, fontWeight: '700' },

  // Tracking view (Reference Image 1)
  trackingContainer: {
    maxWidth: 1120,
    width: '100%',
    alignSelf: 'center',
    padding: 16,
    gap: 16,
    paddingBottom: 32,
  },
  tableTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  tableHeroTitle: { fontSize: 22, fontWeight: '900', color: C.ink },
  tableHeroOrderCode: { fontSize: 13, color: C.muted, marginTop: 2 },
  topActionRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  refreshIconBtn: {
    width: 38,
    height: 38,
    borderRadius: 10,
    backgroundColor: C.surface,
    borderWidth: 1,
    borderColor: C.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  addMoreBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: C.orange,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 10,
  },
  addMoreBtnText: { fontSize: 13, fontWeight: '800', color: '#FFFFFF' },

  card: {
    backgroundColor: C.surface,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: C.border,
    padding: 18,
    gap: 14,
  },
  progressHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  progressTitle: { fontSize: 12, fontWeight: '800', color: C.ink, letterSpacing: 0.4 },
  progressStatusLabel: { fontSize: 13, fontWeight: '700', color: C.orange },
  stepperRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 6,
  },
  stepItem: { alignItems: 'center', gap: 6, minWidth: 72 },
  stepCircle: {
    width: 42,
    height: 42,
    borderRadius: 21,
    borderWidth: 1.5,
    borderColor: C.border,
    backgroundColor: C.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepCircleDone: {
    borderColor: C.orangeBorder,
    backgroundColor: C.orangeSoft,
  },
  stepLabel: { fontSize: 12, fontWeight: '600', color: C.muted },
  stepLabelActive: { color: C.ink, fontWeight: '800' },
  stepConnector: { flex: 1, height: 2, backgroundColor: C.border, marginBottom: 20 },
  stepConnectorActive: { backgroundColor: C.orange },

  sectionHeading: { fontSize: 12, fontWeight: '800', color: C.ink, letterSpacing: 0.4, marginTop: 2 },
  itemsStack: { gap: 10 },
  dishStatusCard: {
    backgroundColor: C.surface,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: C.border,
    paddingHorizontal: 16,
    paddingVertical: 14,
    gap: 8,
  },
  dishStatusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  dishStatusLeft: { flex: 1, gap: 2 },
  dishStatusName: { fontSize: 15, fontWeight: '800', color: C.ink },
  dishStatusOrderCode: { fontSize: 12, color: C.muted },
  statusBadge: {
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 8,
    borderWidth: 1,
  },
  statusBadgeText: { fontSize: 12, fontWeight: '800' },
  rejectionBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: C.redSoft,
    borderColor: C.redBorder,
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 7,
  },
  rejectionText: { flex: 1, fontSize: 12, fontWeight: '700', color: C.red },

  summaryCard: {
    backgroundColor: C.surface,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: C.border,
    padding: 18,
    gap: 14,
    marginTop: 4,
  },
  summaryTotalRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  summaryLabel: { fontSize: 14, color: C.muted, fontWeight: '600' },
  summaryTotalValue: { fontSize: 20, fontWeight: '900', color: C.orange },
  alertStatusRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  alertChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: C.orangeSoft,
    borderColor: C.orangeBorder,
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  alertChipDark: {
    backgroundColor: '#F5F5F4',
    borderColor: C.border,
  },
  alertChipText: { fontSize: 11, fontWeight: '700', color: C.orange },
  actionBtnRow: { flexDirection: 'row', gap: 12 },
  actionBtnStack: { flexDirection: 'column' },
  callWaiterBtn: {
    flex: 1,
    backgroundColor: C.orange,
    borderRadius: 10,
    paddingVertical: 14,
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  callPaymentBtn: {
    flex: 1,
    backgroundColor: C.ink,
    borderRadius: 10,
    paddingVertical: 14,
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  actionBtnText: { fontSize: 14, fontWeight: '800', color: '#FFFFFF' },
  btnDisabled: { opacity: 0.5 },

  // Table Picker View
  tablesContainer: { maxWidth: 1120, width: '100%', alignSelf: 'center', padding: 16, gap: 14, paddingBottom: 32 },
  tablesHeaderRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 12,
  },
  tablesHeroTitle: { fontSize: 20, fontWeight: '900', color: C.ink },
  tablesHeroSub: { fontSize: 13, color: C.muted, marginTop: 3 },
  refreshBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: C.surface,
    borderWidth: 1,
    borderColor: C.border,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
  },
  refreshBtnText: { fontSize: 12, fontWeight: '700', color: C.ink },
  tableGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  tableCard: {
    width: '31.5%',
    minWidth: 190,
    flexGrow: 1,
    backgroundColor: C.surface,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: C.border,
    padding: 14,
    gap: 8,
  },
  tableCardOwn: { borderColor: C.orange, borderWidth: 1.5 },
  tableCardDisabled: { backgroundColor: C.disabledBg, opacity: 0.72 },
  tableCardTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 6 },
  tableCardNumber: { fontSize: 18, fontWeight: '900', color: C.ink },
  tableStatusBadge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 999, borderWidth: 1 },
  tableStatusText: { fontSize: 11, fontWeight: '800' },
  tableCardMeta: { fontSize: 12, color: C.muted, fontWeight: '600' },
  tableCardAction: { fontSize: 12, fontWeight: '800', color: C.orange, marginTop: 2 },

  // Menu Builder View
  menuContainer: { maxWidth: 1120, width: '100%', alignSelf: 'center', padding: 16, gap: 12, paddingBottom: 110 },
  menuHeaderBar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
  backPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: C.surface,
    borderWidth: 1,
    borderColor: C.border,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
  },
  backPillText: { fontSize: 13, fontWeight: '700', color: C.ink },
  selectedTablePill: {
    backgroundColor: C.ink,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
  },
  selectedTablePillText: { fontSize: 12, fontWeight: '800', color: '#FFFFFF' },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: C.surface,
    borderWidth: 1,
    borderColor: C.border,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  searchInput: { flex: 1, fontSize: 14, color: C.ink },
  catRow: { gap: 8, paddingVertical: 4 },
  catChip: {
    backgroundColor: C.surface,
    borderWidth: 1,
    borderColor: C.border,
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 999,
  },
  catChipActive: { backgroundColor: C.ink, borderColor: C.ink },
  catChipText: { fontSize: 12, fontWeight: '700', color: C.ink },
  catChipTextActive: { color: '#FFFFFF' },
  menuGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  menuCard: {
    width: '48.8%',
    minWidth: 260,
    flexGrow: 1,
    backgroundColor: C.surface,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: C.border,
    padding: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  menuCardDisabled: { backgroundColor: C.disabledBg, opacity: 0.7 },
  menuCardInfo: { flex: 1, gap: 3 },
  menuCardName: { fontSize: 15, fontWeight: '800', color: C.ink },
  menuCardCat: { fontSize: 11, color: C.muted },
  menuCardPrice: { fontSize: 14, fontWeight: '800', color: C.orange, marginTop: 2 },
  soldOutBadge: {
    backgroundColor: C.redSoft,
    borderColor: C.redBorder,
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
  },
  soldOutText: { fontSize: 11, fontWeight: '800', color: C.red },
  addDishBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: C.orange,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
  },
  addDishBtnText: { fontSize: 12, fontWeight: '800', color: '#FFFFFF' },
  qtyControl: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  qtyBtn: {
    width: 30,
    height: 30,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: C.border,
    backgroundColor: '#FAFAFA',
    alignItems: 'center',
    justifyContent: 'center',
  },
  qtyValue: { fontSize: 14, fontWeight: '800', color: C.ink, minWidth: 18, textAlign: 'center' },
  bottomSubmitBar: {
    backgroundColor: C.surface,
    borderTopWidth: 1,
    borderTopColor: C.border,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  bottomSubmitInner: {
    maxWidth: 1120,
    width: '100%',
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  bottomBarMeta: { fontSize: 12, color: C.muted, fontWeight: '600' },
  bottomBarTotal: { fontSize: 18, fontWeight: '900', color: C.ink },
  submitKitchenBtn: {
    backgroundColor: C.orange,
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 10,
  },
  submitKitchenBtnText: { fontSize: 14, fontWeight: '800', color: '#FFFFFF' },
})
