
import React, { useCallback, useEffect, useState } from 'react'
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native'
import { useNavigation, useRoute } from '@react-navigation/native'
import { useMutation, useQuery } from '@tanstack/react-query'
import {
  ChefHat,
  CheckCircle2,
  Clock,
  CreditCard,
  RefreshCw,
  UtensilsCrossed,
  AlertCircle,
} from 'lucide-react-native'

import { orderService } from '@/services/modules/orderService'
import { queryKeys } from '@/constants/queryKeys'
import { getSocket } from '@/lib/socket'
import { ROUTES } from '@/constants/routes'
import { useClientLocale } from '@/contexts/ClientLocaleContext'
import { formatCustomerUSD, parseValidPrice } from '@/utils/formatCustomerUSD'
import DemoQrCard from '@/components/client/DemoQrCard'

const statusLabels: Record<string, string> = {
  CREATED: 'Order received',
  CONFIRMED: 'Order confirmed',
  IN_PROGRESS: 'Being prepared',
  COOKING: 'Being prepared',
  READY: 'Ready to serve',
  SERVED: 'Served',
  COMPLETED: 'Completed',
  CANCELLED: 'Cancelled',
}

const statusRank: Record<string, number> = {
  CREATED: 0,
  CONFIRMED: 1,
  IN_PROGRESS: 2,
  COOKING: 2,
  READY: 3,
  SERVED: 4,
  COMPLETED: 4,
}

const steps = [
  { label: 'Order received', icon: CheckCircle2 },
  { label: 'Being prepared', icon: ChefHat },
  { label: 'Ready to serve', icon: UtensilsCrossed },
]

interface OrderStatusRouteParams {
  tableId?: string
  orderId?: string
}

export default function OrderStatusScreen() {
  const navigation = useNavigation<any>()
  const route = useRoute<any>()
  const { t } = useClientLocale()

  const { tableId, orderId } = (route.params ?? {}) as OrderStatusRouteParams
  const [paymentRequested, setPaymentRequested] = useState(false)

  const {
    data: order,
    isLoading,
    isError,
    isRefetching,
    refetch,
  } = useQuery({
    queryKey: orderId ? queryKeys.orders.byId(orderId) : ['customer', 'active-order', tableId ?? 'any'],
    queryFn: async () => {
      if (orderId) return orderService.getById(orderId)
      const activeList = await orderService.getCustomerActiveOrders(tableId)
      return activeList[0] ?? null
    },
    refetchInterval: 3000,
  })

  const paymentMutation = useMutation({
    mutationFn: (sessionId: string) => orderService.customerCallForPayment(sessionId),
    onSuccess: () => {
      setPaymentRequested(true)
    },
  })

  const refreshOrder = useCallback(() => {
    if (orderId || tableId) void refetch()
  }, [refetch, orderId, tableId])

  // Listen for order updates through Socket.IO.
  useEffect(() => {
    if (!tableId || !process.env.EXPO_PUBLIC_SOCKET_URL?.trim()) return

    const socket = getSocket()

    socket.connect()
    socket.emit('table:join', { tableId })
    socket.on('order:item-updated', refreshOrder)

    return () => {
      socket.off('order:item-updated', refreshOrder)
      socket.emit('table:leave', { tableId })
      socket.disconnect()
    }
  }, [tableId, refreshOrder])

  const orderItems = order?.orderItems ?? []
  const orderStatus = order?.status ?? 'CREATED'
  const currentRank = statusRank[orderStatus] ?? 0

  const formatMoney = (value: unknown) => {
    const amount = parseValidPrice(value)
    return amount === null ? '--' : formatCustomerUSD(amount)
  }

  const getStatusLabel = (status?: string) => {
    if (!status) return t('Không xác định', 'Unknown')
    return statusLabels[status] ?? status
  }

  const handleAddMore = () => {
    const activeTableId = tableId ?? (order as any)?.session?.table?.id
    if (!activeTableId) {
      navigation.navigate(ROUTES.CLIENT.MENU)
      return
    }
    navigation.navigate(ROUTES.CLIENT.MENU, { tableId: activeTableId })
  }

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={styles.content}
      refreshControl={
        <RefreshControl
          refreshing={isRefetching}
          onRefresh={refreshOrder}
          tintColor="#F97316"
          colors={['#F97316']}
        />
      }
    >
      <View style={styles.container}>
        {/* Header */}
        <View style={styles.header}>
          <View style={styles.headerIcon}>
            <UtensilsCrossed size={25} color="#EA580C" />
          </View>

          <Text style={styles.title}>
            {t('Đơn hàng của bạn', 'Your order')}
          </Text>

          {order && (
            <Text style={styles.orderCode}>
              {t('Mã đơn hàng', 'Order')} {order.orderCode || order.id}
            </Text>
          )}

          <View style={styles.statusBadge}>
            <Text style={styles.statusText}>
              {getStatusLabel(orderStatus)}
            </Text>
          </View>
        </View>

        {/* Missing table ID */}
        {!tableId && (
          <View style={styles.warningBox}>
            <AlertCircle size={20} color="#B45309" />
            <Text style={styles.warningText}>
              {t(
                'Vui lòng mở trang này bằng cách quét mã QR tại bàn để theo dõi đơn hàng.',
                'Open this page from the QR code at your table to track an order.',
              )}
            </Text>
          </View>
        )}

        {/* Loading */}
        {isLoading && (
          <View style={styles.centerState}>
            <ActivityIndicator size="large" color="#F97316" />
            <Text style={styles.mutedText}>
              {t('Đang tải đơn hàng...', 'Loading your order...')}
            </Text>
          </View>
        )}

        {/* Error */}
        {isError && (
          <View style={styles.errorBox}>
            <AlertCircle size={21} color="#DC2626" />

            <Text style={styles.errorText}>
              {t(
                'Không thể tải trạng thái đơn hàng.',
                'We could not load the order status.',
              )}
            </Text>

            <Pressable
              onPress={refreshOrder}
              style={styles.retryButton}
            >
              <Text style={styles.retryText}>
                {t('Thử lại', 'Try again')}
              </Text>
            </Pressable>
          </View>
        )}

        {/* Order progress */}
        {order && orderStatus !== 'CANCELLED' && (
          <View style={styles.progressSection}>
            <Text style={styles.sectionTitle}>
              {t('Tiến trình đơn hàng', 'Order progress')}
            </Text>

            <View style={styles.progressContainer}>
              {steps.map((step, index) => {
                const StepIcon = step.icon
                const done = currentRank >= index

                return (
                  <View key={step.label} style={styles.progressStep}>
                    <View
                      style={[
                        styles.progressIcon,
                        done
                          ? styles.progressIconActive
                          : styles.progressIconInactive,
                      ]}
                    >
                      <StepIcon
                        size={19}
                        color={done ? '#FFFFFF' : '#A8A29E'}
                      />
                    </View>

                    <Text
                      style={[
                        styles.progressLabel,
                        done && styles.progressLabelActive,
                      ]}
                    >
                      {t(
                        index === 0
                          ? 'Đã tiếp nhận'
                          : index === 1
                            ? 'Đang chuẩn bị'
                            : 'Sẵn sàng phục vụ',
                        step.label,
                      )}
                    </Text>
                  </View>
                )
              })}
            </View>
          </View>
        )}

        {/* Cancelled order */}
        {orderStatus === 'CANCELLED' && order && (
          <View style={styles.cancelledBox}>
            <AlertCircle size={21} color="#DC2626" />
            <Text style={styles.cancelledText}>
              {t('Đơn hàng đã bị hủy.', 'This order has been cancelled.')}
            </Text>
          </View>
        )}

        {/* Order items */}
        {order && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>
              {t('Các món trong đơn hàng', 'Items in this order')}
            </Text>

            {orderItems.length > 0 ? (
              orderItems.map((item: any) => (
                <View key={item.id} style={styles.orderItem}>
                  <View style={styles.itemInfo}>
                    <Text style={styles.itemName}>
                      {item.quantity} × {item.menuItem?.name ?? 'Unknown item'}
                    </Text>
                  </View>

                  <View style={styles.itemStatusBadge}>
                    <Text style={styles.itemStatusText}>
                      {getStatusLabel(item.itemStatus)}
                    </Text>
                  </View>
                </View>
              ))
            ) : (
              <Text style={styles.mutedText}>
                {t(
                  'Các món trong đơn hàng sẽ hiển thị tại đây.',
                  'Order items will appear here.',
                )}
              </Text>
            )}
          </View>
        )}

        {/* Total */}
        {order && (
          <View style={styles.totalSection}>
            <View style={styles.totalLabel}>
              <Clock size={17} color="#78716C" />
              <Text style={styles.totalLabelText}>
                {t('Tổng đơn hàng', 'Order total')}
              </Text>
            </View>

            <Text style={styles.totalAmount}>
              {formatMoney(order.totalAmount)}
            </Text>
          </View>
        )}

        {/* Demo Receipt & QR */}
        {order && (
          <View style={styles.demoReceiptSection}>
            <View style={styles.paymentStatusRow}>
              <Text style={styles.paymentStatusLabel}>
                {t('Trạng thái thanh toán:', 'Payment status:')}
              </Text>
              <Text style={styles.paymentStatusUnpaid}>
                {t('Chưa xác nhận thanh toán (Thanh toán tại quầy)', 'Unpaid (Pay with cashier)')}
              </Text>
            </View>
            <DemoQrCard
              kind="ORDER"
              referenceCode={order.orderCode || String(order.id).slice(0, 8).toUpperCase()}
              totalFormatted={formatMoney(order.totalAmount)}
              paymentStatus="UNPAID"
            />
          </View>
        )}

        {/* Looking for order */}
        {orderId && !order && !isLoading && !isError && (
          <Text style={styles.lookupText}>
            {t('Đang tìm đơn hàng', 'Looking for order')} {orderId}.
          </Text>
        )}

        {/* Actions */}
        {order && (order as any).sessionId && orderStatus !== 'COMPLETED' && orderStatus !== 'CANCELLED' && (
          <View style={{ marginTop: 10, marginBottom: 6 }}>
            {paymentRequested ? (
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, padding: 14, borderRadius: 12, backgroundColor: '#ECFDF5', borderWidth: 1, borderColor: '#BBF7D0' }}>
                <CheckCircle2 size={18} color="#15803D" />
                <Text style={{ flex: 1, fontSize: 13, fontWeight: '700', color: '#15803D' }}>
                  {t('Đã gửi yêu cầu thanh toán đến Thu ngân! Vui lòng đợi trong giây lát.', 'Payment request sent to Cashier! Please wait a moment.')}
                </Text>
              </View>
            ) : (
              <Pressable
                onPress={() => paymentMutation.mutate((order as any).sessionId)}
                disabled={paymentMutation.isPending}
                style={({ pressed }) => [
                  {
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 8,
                    paddingVertical: 14,
                    borderRadius: 12,
                    backgroundColor: '#1C1917',
                    opacity: paymentMutation.isPending ? 0.6 : pressed ? 0.9 : 1,
                  },
                ]}
              >
                <CreditCard size={18} color="#FFFFFF" />
                <Text style={{ fontSize: 14, fontWeight: '800', color: '#FFFFFF' }}>
                  {paymentMutation.isPending
                    ? t('Đang gửi yêu cầu...', 'Sending request...')
                    : t('Yêu cầu thanh toán', 'Request Payment')}
                </Text>
              </Pressable>
            )}
          </View>
        )}

        <View style={styles.actions}>
          <Pressable
            onPress={handleAddMore}
            style={({ pressed }) => [
              styles.addMoreButton,
              pressed && styles.pressedButton,
            ]}
          >
            <Text style={styles.addMoreText}>
              {t('Gọi thêm món', 'Add more dishes')}
            </Text>
          </Pressable>

          <Pressable
            onPress={refreshOrder}
            style={({ pressed }) => [
              styles.refreshButton,
              pressed && styles.pressedButton,
            ]}
            accessibilityRole="button"
            accessibilityLabel="Refresh order"
          >
            <RefreshCw size={19} color="#44403C" />
          </Pressable>
        </View>

        <Text style={styles.autoRefreshText}>
          {t(
            'Trạng thái đơn hàng được tự động cập nhật.',
            'Order status updates automatically.',
          )}
        </Text>
      </View>
    </ScrollView>
  )
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: '#FFFAF2',
  },
  content: {
    flexGrow: 1,
    padding: 16,
    justifyContent: 'center',
  },
  container: {
    width: '100%',
    maxWidth: 600,
    alignSelf: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    borderWidth: 1,
    borderColor: '#F5F5F4',
    padding: 20,
    gap: 24,
    elevation: 2,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
  },
  header: {
    alignItems: 'center',
    gap: 8,
  },
  headerIcon: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: '#FFF7ED',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  title: {
    fontSize: 25,
    fontWeight: '800',
    color: '#292524',
  },
  orderCode: {
    fontSize: 12,
    color: '#78716C',
  },
  statusBadge: {
    backgroundColor: '#FFF7ED',
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 20,
    marginTop: 4,
  },
  statusText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#EA580C',
  },
  warningBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 14,
    borderRadius: 12,
    backgroundColor: '#FFFBEB',
  },
  warningText: {
    flex: 1,
    color: '#92400E',
    fontSize: 13,
    lineHeight: 20,
  },
  centerState: {
    alignItems: 'center',
    gap: 12,
    paddingVertical: 24,
  },
  mutedText: {
    color: '#78716C',
    fontSize: 13,
    lineHeight: 20,
  },
  errorBox: {
    alignItems: 'center',
    gap: 10,
    backgroundColor: '#FEF2F2',
    borderRadius: 12,
    padding: 16,
  },
  errorText: {
    color: '#B91C1C',
    fontSize: 13,
    textAlign: 'center',
  },
  retryButton: {
    paddingVertical: 8,
    paddingHorizontal: 16,
  },
  retryText: {
    color: '#B91C1C',
    fontWeight: '700',
    textDecorationLine: 'underline',
  },
  progressSection: {
    gap: 18,
  },
  sectionTitle: {
    color: '#292524',
    fontSize: 15,
    fontWeight: '800',
  },
  progressContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 4,
  },
  progressStep: {
    flex: 1,
    alignItems: 'center',
    gap: 9,
  },
  progressIcon: {
    width: 42,
    height: 42,
    borderRadius: 21,
    alignItems: 'center',
    justifyContent: 'center',
  },
  progressIconActive: {
    backgroundColor: '#F97316',
  },
  progressIconInactive: {
    backgroundColor: '#F5F5F4',
  },
  progressLabel: {
    fontSize: 10,
    color: '#78716C',
    textAlign: 'center',
    lineHeight: 15,
  },
  progressLabelActive: {
    color: '#44403C',
    fontWeight: '700',
  },
  section: {
    borderTopWidth: 1,
    borderTopColor: '#F5F5F4',
    paddingTop: 20,
    gap: 14,
  },
  orderItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  itemInfo: {
    flex: 1,
  },
  itemName: {
    color: '#44403C',
    fontSize: 13,
    fontWeight: '600',
  },
  itemStatusBadge: {
    backgroundColor: '#FFF7ED',
    borderRadius: 20,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  itemStatusText: {
    color: '#C2410C',
    fontSize: 10,
    fontWeight: '700',
  },
  totalSection: {
    borderTopWidth: 1,
    borderTopColor: '#F5F5F4',
    paddingTop: 18,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  totalLabel: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  totalLabelText: {
    color: '#78716C',
    fontSize: 13,
  },
  totalAmount: {
    color: '#292524',
    fontSize: 19,
    fontWeight: '800',
  },
  demoReceiptSection: {
    gap: 10,
  },
  paymentStatusRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
    padding: 12,
    borderRadius: 12,
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#FECACA',
  },
  paymentStatusLabel: {
    color: '#78716C',
    fontSize: 12,
    fontWeight: '700',
  },
  paymentStatusUnpaid: {
    flex: 1,
    textAlign: 'right',
    color: '#B91C1C',
    fontSize: 12,
    fontWeight: '800',
  },
  cancelledBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 14,
    borderRadius: 12,
    backgroundColor: '#FEF2F2',
  },
  cancelledText: {
    color: '#B91C1C',
    fontSize: 13,
    fontWeight: '600',
  },
  lookupText: {
    color: '#A8A29E',
    fontSize: 12,
    textAlign: 'center',
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  addMoreButton: {
    flex: 1,
    height: 48,
    borderRadius: 12,
    backgroundColor: '#F97316',
    alignItems: 'center',
    justifyContent: 'center',
  },
  addMoreText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '800',
  },
  disabledButton: {
    opacity: 0.5,
  },
  refreshButton: {
    width: 48,
    height: 48,
    borderRadius: 12,
    backgroundColor: '#F5F5F4',
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressedButton: {
    opacity: 0.7,
  },
  autoRefreshText: {
    color: '#A8A29E',
    fontSize: 11,
    textAlign: 'center',
  },
})
