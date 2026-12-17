
import React, {
  useEffect,
  useMemo,
  useState,
} from 'react'

import {
  Alert,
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

import {
  Banknote,
  CheckCircle2,
  Clock3,
  CreditCard,
  Menu,
  QrCode,
  RefreshCw,
  WalletCards,
  X,
} from 'lucide-react-native'

import type { LucideIcon } from 'lucide-react-native'

import {
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query'

import {
  useNavigation,
  useRoute,
} from '@react-navigation/native'

import CashierSidebar from '@/components/cashier/CashierSidebar'

import AppHeader from '@/components/layout/AppHeader'
import AppButton from '@/components/common/AppButton'
import AppInput from '@/components/common/AppInput'
import EmptyState from '@/components/common/EmptyState'
import ErrorState from '@/components/common/ErrorState'
import Loading from '@/components/common/Loading'

import { colors, radius, spacing } from '@/theme'
import { orderService } from '@/services/modules/orderService'
import { ROUTES } from '@/constants/routes'
import { useCashierLocale } from '@/contexts/CashierLocaleContext'

import type {
  Order,
  PaymentMethod,
} from '@/types/order.types'

/* =========================================================
   TYPES
========================================================= */

type CheckoutMethod =
  | 'CASH'
  | 'BANK_TRANSFER'
  | 'E_WALLET'

interface CheckoutRouteParams {
  orderId?: string
}

interface OrderWithBillingSession extends Order {
  sessionId?: string
  billingSessionId?: string
}

interface PaymentOption {
  id: CheckoutMethod
  label: string
  viLabel: string
  icon: LucideIcon
}

interface PanelProps {
  children: React.ReactNode
  style?: import('react-native').StyleProp<
    import('react-native').ViewStyle
  >
}

interface PriceRowProps {
  label: string
  value: string
  valueColor?: string
}

/* =========================================================
   CONSTANTS
========================================================= */

const DESKTOP_BREAKPOINT = 900
const SIDEBAR_WIDTH = 260

const PAYMENT_OPTIONS: PaymentOption[] = [
  {
    id: 'CASH',
    label: 'Cash',
    viLabel: 'Tiền mặt',
    icon: Banknote,
  },
  {
    id: 'BANK_TRANSFER',
    label: 'Bank transfer',
    viLabel: 'Chuyển khoản',
    icon: QrCode,
  },
  {
    id: 'E_WALLET',
    label: 'E-Wallet',
    viLabel: 'Ví điện tử',
    icon: WalletCards,
  },
]

/* =========================================================
   HELPERS
========================================================= */

const formatCurrency = (value: number): string => {
  return `${new Intl.NumberFormat('vi-VN').format(
    Math.round(value || 0),
  )} đ`
}

const getTableLabel = (order: Order): string => {
  if (order.table?.name) {
    return order.table.name
  }

  if (
    order.table?.tableNumber !== undefined &&
    order.table?.tableNumber !== null
  ) {
    return `Bàn ${order.table.tableNumber}`
  }

  return (
    order.orderCode ||
    `Đơn ${String(order.id).slice(0, 8)}`
  )
}

const getBillingSessionId = (
  order: Order,
): string | null => {
  const candidate =
    order as OrderWithBillingSession

  return (
    candidate.billingSessionId ||
    candidate.sessionId ||
    null
  )
}

const getOrderCode = (order: Order): string => {
  return (
    order.orderCode ||
    String(order.id).slice(0, 8)
  )
}

const formatOrderDate = (
  value: string,
  locale: 'vi' | 'en',
): string => {
  const date = new Date(value)

  if (Number.isNaN(date.getTime())) {
    return '--'
  }

  return date.toLocaleString(
    locale === 'vi' ? 'vi-VN' : 'en-US',
    {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    },
  )
}

/* =========================================================
   COMMON COMPONENTS
========================================================= */

function Panel({
  children,
  style,
}: PanelProps) {
  return (
    <View style={[styles.panel, style]}>
      {children}
    </View>
  )
}

function PriceRow({
  label,
  value,
  valueColor,
}: PriceRowProps) {
  return (
    <View style={styles.priceRow}>
      <Text style={styles.priceLabel}>
        {label}
      </Text>

      <Text
        style={[
          styles.priceValue,
          valueColor
            ? { color: valueColor }
            : null,
        ]}
      >
        {value}
      </Text>
    </View>
  )
}

/* =========================================================
   SCREEN
========================================================= */

export default function PendingTableCheckoutScreen() {
  const navigation = useNavigation<any>()
  const route = useRoute<any>()
  const queryClient = useQueryClient()

  const { width } = useWindowDimensions()
  const { t } = useCashierLocale()

  const isDesktop = width >= DESKTOP_BREAKPOINT

  const params = (
    route.params ?? {}
  ) as CheckoutRouteParams

  const requestedOrderId = params.orderId

  /* -------------------------------------------------------
     LOCAL STATE
  ------------------------------------------------------- */

  const [sidebarVisible, setSidebarVisible] =
    useState(false)

  const [selectedPayment, setSelectedPayment] =
    useState<CheckoutMethod>('CASH')

  const [discountCode, setDiscountCode] =
    useState('')

  const [appliedDiscountCode, setAppliedDiscountCode] =
    useState('')

  /* -------------------------------------------------------
     NAVIGATION
  ------------------------------------------------------- */

  const handleSidebarNavigation = (
    key: string,
  ) => {
    setSidebarVisible(false)

    switch (key) {
      case 'dashboard':
        navigation.navigate('Home')
        break

      case 'tables':
        navigation.navigate(
          ROUTES.CASHIER.TABLE_STATUS,
        )
        break

      case 'checkout':
        // Đang ở trang Checkout.
        break

      case 'revenue':
        navigation.navigate(
          ROUTES.CASHIER.REVENUE_AUDIT,
        )
        break

      case 'end-of-day':
        navigation.navigate(
          ROUTES.CASHIER.END_OF_DAY,
        )
        break

      default:
        break
    }
  }

  /* -------------------------------------------------------
     LOAD PENDING ORDERS
  ------------------------------------------------------- */

  const pendingOrdersQuery = useQuery({
    queryKey: ['cashier', 'pending-payment'],
    queryFn: orderService.getPendingPayment,
    refetchInterval: 30_000,
  })

  const pendingOrders = Array.isArray(
    pendingOrdersQuery.data,
  )
    ? pendingOrdersQuery.data
    : []

  const selectedOrder = useMemo(() => {
    if (requestedOrderId) {
      return (
        pendingOrders.find(
          order => order.id === requestedOrderId,
        ) ?? null
      )
    }

    return pendingOrders[0] ?? null
  }, [pendingOrders, requestedOrderId])

  const orderItems = useMemo(() => {
    if (!selectedOrder) return []

    return Array.isArray(selectedOrder.items)
      ? selectedOrder.items
      : []
  }, [selectedOrder])

  /* -------------------------------------------------------
     RESET FORM WHEN ORDER CHANGES
  ------------------------------------------------------- */

  useEffect(() => {
    setSelectedPayment('CASH')
    setDiscountCode('')
    setAppliedDiscountCode('')
  }, [selectedOrder?.id])

  /* -------------------------------------------------------
     ORDER TOTALS
  ------------------------------------------------------- */

  const subtotal = selectedOrder?.subtotal ?? 0

  const discountAmount =
    selectedOrder?.discountAmount ?? 0

  const total =
    selectedOrder?.totalAmount ?? 0

  const otherCharges = Math.max(
    0,
    total - Math.max(0, subtotal - discountAmount),
  )

  /* -------------------------------------------------------
     PAYMENT MUTATION
  ------------------------------------------------------- */

  const paymentMutation = useMutation({
    mutationFn: ({
      sessionId,
      paymentMethod,
      couponCode,
    }: {
      sessionId: string
      paymentMethod: PaymentMethod
      couponCode?: string
    }) =>
      orderService.processPayment(sessionId, {
        paymentMethod,
        couponCode,
      }),

    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: [
          'cashier',
          'pending-payment',
        ],
      })

      await queryClient.invalidateQueries({
        queryKey: [
          'cashier',
          'transactions',
        ],
      })

      await queryClient.invalidateQueries({
        queryKey: [
          'cashier',
          'revenue',
        ],
      })

      Alert.alert(
        t(
          'Thanh toán thành công',
          'Payment completed',
        ),
        t(
          'Đơn hàng đã được thanh toán thành công.',
          'The order has been paid successfully.',
        ),
        [
          {
            text: 'OK',
            onPress: () => navigation.goBack(),
          },
        ],
      )
    },

    onError: error => {
      const message =
        error instanceof Error
          ? error.message
          : t(
              'Không thể thực hiện thanh toán. Vui lòng thử lại.',
              'Unable to process payment. Please try again.',
            )

      Alert.alert(
        t(
          'Thanh toán thất bại',
          'Payment failed',
        ),
        message,
      )
    },
  })

  /* -------------------------------------------------------
     HANDLERS
  ------------------------------------------------------- */

  const handleRefresh = () => {
    void pendingOrdersQuery.refetch()
  }

  const handleApplyDiscount = () => {
    const code = discountCode
      .trim()
      .toUpperCase()

    if (!code) {
      setAppliedDiscountCode('')
      return
    }

    // Backend validates the coupon when payment is submitted.
    // Không tự tính giảm giá ở Frontend.
    setAppliedDiscountCode(code)
    setDiscountCode(code)
  }

  const handleRemoveDiscount = () => {
    setAppliedDiscountCode('')
    setDiscountCode('')
  }

  const handlePayment = () => {
    if (!selectedOrder) {
      Alert.alert(
        t(
          'Không có đơn hàng',
          'No order selected',
        ),
        t(
          'Vui lòng chọn một đơn hàng đang chờ thanh toán.',
          'Please select an order awaiting payment.',
        ),
      )
      return
    }

    const sessionId =
      getBillingSessionId(selectedOrder)

    if (!sessionId) {
      Alert.alert(
        t(
          'Thiếu Billing Session ID',
          'Billing session ID missing',
        ),
        t(
          'API thanh toán cần billing session ID. Dữ liệu Order hiện tại chưa có sessionId hoặc billingSessionId. Không thể dùng order.id thay thế. Cần bổ sung billing session ID từ Backend.',
          'The payment API requires a billing session ID. The current Order response does not contain sessionId or billingSessionId. The order ID cannot be used as a substitute. Please expose the billing session ID from the Backend.',
        ),
      )
      return
    }

    const paymentLabel =
      PAYMENT_OPTIONS.find(
        option => option.id === selectedPayment,
      )?.label ?? selectedPayment

    Alert.alert(
      t(
        'Xác nhận thanh toán',
        'Confirm payment',
      ),
      `${t(
        'Tổng thanh toán',
        'Total amount',
      )}: ${formatCurrency(total)}\n${t(
        'Phương thức',
        'Method',
      )}: ${paymentLabel}`,
      [
        {
          text: t('Hủy', 'Cancel'),
          style: 'cancel',
        },
        {
          text: t('Xác nhận', 'Confirm'),
          onPress: () => {
            paymentMutation.mutate({
              sessionId,
              paymentMethod: selectedPayment,
              couponCode:
                appliedDiscountCode || undefined,
            })
          },
        },
      ],
    )
  }

  /* -------------------------------------------------------
     COMMON HEADER
  ------------------------------------------------------- */

  const renderPageHeader = () => (
    <AppHeader
      title={t(
        'Thanh toán đơn hàng',
        'Order checkout',
      )}
      subtitle={t(
        'Kiểm tra đơn hàng trước khi thanh toán',
        'Review the order before processing payment',
      )}
      eyebrow="CASHIER POS"
      onBack={() => navigation.goBack()}
      rightActions={
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t(
            'Làm mới',
            'Refresh',
          )}
          onPress={handleRefresh}
          style={styles.refreshButton}
        >
          <RefreshCw
            size={18}
            color={colors.textSecondary}
          />
        </Pressable>
      }
    />
  )

  /* -------------------------------------------------------
     MOBILE HEADER
  ------------------------------------------------------- */

  const renderMobileHeader = () => (
    <View style={styles.mobileHeader}>
      <Pressable
        onPress={() => setSidebarVisible(true)}
        style={styles.menuButton}
        accessibilityRole="button"
        accessibilityLabel={t(
          'Mở menu',
          'Open menu',
        )}
      >
        <Menu
          size={23}
          color={colors.white}
        />
      </Pressable>

      <View style={styles.mobileBrand}>
        <Text style={styles.mobileBrandTitle}>
          ROMS
        </Text>

        <Text style={styles.mobileBrandSubtitle}>
          CASHIER POS
        </Text>
      </View>

      <Pressable
        onPress={handleRefresh}
        style={styles.mobileRefreshButton}
        accessibilityRole="button"
        accessibilityLabel={t(
          'Làm mới',
          'Refresh',
        )}
      >
        <RefreshCw
          size={19}
          color={colors.white}
        />
      </Pressable>
    </View>
  )

  /* -------------------------------------------------------
     SIDEBAR DRAWER
  ------------------------------------------------------- */

  const renderMobileDrawer = () => (
    <Modal
      visible={sidebarVisible && !isDesktop}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={() =>
        setSidebarVisible(false)
      }
    >
      <View style={styles.drawerOverlay}>
        <Pressable
          style={styles.drawerBackdrop}
          onPress={() =>
            setSidebarVisible(false)
          }
        />

        <View style={styles.drawerContainer}>
          <View style={styles.drawerTop}>
            <View>
              <Text style={styles.drawerBrand}>
                ROMS
              </Text>

              <Text style={styles.drawerSubtitle}>
                CASHIER MANAGEMENT
              </Text>
            </View>

            <Pressable
              onPress={() =>
                setSidebarVisible(false)
              }
              style={styles.drawerCloseButton}
            >
              <X
                size={21}
                color={colors.white}
              />
            </Pressable>
          </View>

          <View style={styles.drawerSidebar}>
            <CashierSidebar
              activeKey="checkout"
              onNavigate={handleSidebarNavigation}
              onClose={() =>
                setSidebarVisible(false)
              }
              showCloseButton={false}
            />
          </View>
        </View>
      </View>
    </Modal>
  )

  /* -------------------------------------------------------
     LOADING
  ------------------------------------------------------- */

  if (pendingOrdersQuery.isLoading) {
    return (
      <SafeAreaView
        style={styles.root}
        edges={['top', 'bottom']}
      >
        <View style={styles.appLayout}>
          {isDesktop && (
            <View style={styles.desktopSidebar}>
              <CashierSidebar
                activeKey="checkout"
                onNavigate={handleSidebarNavigation}
              />
            </View>
          )}

          <View style={styles.mainArea}>
            {!isDesktop && renderMobileHeader()}

            <View style={styles.stateContent}>
              {renderPageHeader()}

              <Loading
                label={t(
                  'Đang tải thông tin đơn hàng...',
                  'Loading order details...',
                )}
              />
            </View>
          </View>
        </View>

        {renderMobileDrawer()}
      </SafeAreaView>
    )
  }

  /* -------------------------------------------------------
     ERROR
  ------------------------------------------------------- */

  if (pendingOrdersQuery.isError) {
    return (
      <SafeAreaView
        style={styles.root}
        edges={['top', 'bottom']}
      >
        <View style={styles.appLayout}>
          {isDesktop && (
            <View style={styles.desktopSidebar}>
              <CashierSidebar
                activeKey="checkout"
                onNavigate={handleSidebarNavigation}
              />
            </View>
          )}

          <View style={styles.mainArea}>
            {!isDesktop && renderMobileHeader()}

            <View style={styles.stateContent}>
              {renderPageHeader()}

              <ErrorState
                title={t(
                  'Không thể tải đơn hàng',
                  'Unable to load order',
                )}
                message={t(
                  'Vui lòng kiểm tra kết nối và thử lại.',
                  'Please check your connection and try again.',
                )}
                retryLabel={t(
                  'Thử lại',
                  'Retry',
                )}
                onRetry={handleRefresh}
              />
            </View>
          </View>
        </View>

        {renderMobileDrawer()}
      </SafeAreaView>
    )
  }

  /* -------------------------------------------------------
     ORDER NOT FOUND
  ------------------------------------------------------- */

  if (!selectedOrder) {
    return (
      <SafeAreaView
        style={styles.root}
        edges={['top', 'bottom']}
      >
        <View style={styles.appLayout}>
          {isDesktop && (
            <View style={styles.desktopSidebar}>
              <CashierSidebar
                activeKey="checkout"
                onNavigate={handleSidebarNavigation}
              />
            </View>
          )}

          <View style={styles.mainArea}>
            {!isDesktop && renderMobileHeader()}

            <View style={styles.stateContent}>
              {renderPageHeader()}

              <EmptyState
                title={t(
                  'Không tìm thấy đơn hàng',
                  'Order not found',
                )}
                description={t(
                  'Đơn hàng có thể đã được thanh toán hoặc không còn trong danh sách chờ.',
                  'The order may already be paid or is no longer pending.',
                )}
                icon={
                  <WalletCards
                    size={30}
                    color={colors.brand}
                  />
                }
                actionLabel={t(
                  'Quay lại',
                  'Go back',
                )}
                onAction={() =>
                  navigation.goBack()
                }
              />
            </View>
          </View>
        </View>

        {renderMobileDrawer()}
      </SafeAreaView>
    )
  }

  /* -------------------------------------------------------
     MAIN RENDER
  ------------------------------------------------------- */

  return (
    <SafeAreaView
      style={styles.root}
      edges={['top', 'bottom']}
    >
      <View style={styles.appLayout}>
        {/* DESKTOP SIDEBAR */}

        {isDesktop && (
          <View style={styles.desktopSidebar}>
            <CashierSidebar
              activeKey="checkout"
              onNavigate={handleSidebarNavigation}
            />
          </View>
        )}

        {/* MAIN CONTENT */}

        <View style={styles.mainArea}>
          {/* MOBILE HEADER */}

          {!isDesktop && renderMobileHeader()}

          <ScrollView
            style={styles.scrollView}
            contentContainerStyle={[
              styles.scrollContent,
              !isDesktop &&
                styles.mobileScrollContent,
            ]}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            refreshControl={
              <RefreshControl
                refreshing={
                  pendingOrdersQuery.isRefetching
                }
                onRefresh={handleRefresh}
                tintColor={colors.brand}
                colors={[colors.brand]}
              />
            }
          >
            {renderPageHeader()}

            {/* ORDER INFORMATION */}

            <Panel>
              <View style={styles.orderHeader}>
                <View
                  style={styles.orderHeaderContent}
                >
                  <Text style={styles.eyebrow}>
                    {t(
                      'THÔNG TIN ĐƠN HÀNG',
                      'ORDER INFORMATION',
                    )}
                  </Text>

                  <Text style={styles.tableName}>
                    {getTableLabel(selectedOrder)}
                  </Text>

                  <Text style={styles.orderCode}>
                    #{getOrderCode(selectedOrder)}
                  </Text>
                </View>

                <View style={styles.statusBadge}>
                  <Text
                    style={styles.statusBadgeText}
                  >
                    {t(
                      'CHỜ THANH TOÁN',
                      'PENDING',
                    )}
                  </Text>
                </View>
              </View>

              <View style={styles.orderMeta}>
                <View style={styles.metaItem}>
                  <Clock3
                    size={14}
                    color={colors.textMuted}
                  />

                  <Text style={styles.metaText}>
                    {formatOrderDate(
                      selectedOrder.createdAt,
                      'vi',
                    )}
                  </Text>
                </View>

                {selectedOrder.waiter?.fullName ? (
                  <Text style={styles.metaText}>
                    {t(
                      'Nhân viên phục vụ',
                      'Waiter',
                    )}
                    : {selectedOrder.waiter.fullName}
                  </Text>
                ) : null}
              </View>
            </Panel>

            {/* ORDER ITEMS */}

            <Panel>
              <View style={styles.sectionHeader}>
                <Text style={styles.sectionTitle}>
                  {t(
                    'Danh sách món',
                    'Order items',
                  )}
                </Text>

                <Text style={styles.itemCount}>
                  {orderItems.length}{' '}
                  {t('món', 'items')}
                </Text>
              </View>

              {orderItems.length === 0 ? (
                <EmptyState
                  title={t(
                    'Đơn hàng chưa có món',
                    'No order items',
                  )}
                  description={t(
                    'Đơn hàng này hiện không có món ăn.',
                    'This order does not contain any items.',
                  )}
                />
              ) : (
                <View style={styles.itemList}>
                  {orderItems.map(item => (
                    <View
                      key={item.id}
                      style={styles.itemRow}
                    >
                      <View style={styles.itemInfo}>
                        <Text style={styles.itemName}>
                          {item.menuItem?.name ??
                            t('Món ăn', 'Menu item')}
                        </Text>

                        {item.note ? (
                          <Text style={styles.itemNote}>
                            {t('Ghi chú', 'Note')}:{' '}
                            {item.note}
                          </Text>
                        ) : null}

                        <Text
                          style={styles.itemUnitPrice}
                        >
                          {formatCurrency(
                            item.unitPrice,
                          )}{' '}
                          × {item.quantity}
                        </Text>
                      </View>

                      <Text style={styles.itemTotal}>
                        {formatCurrency(
                          item.unitPrice *
                            item.quantity,
                        )}
                      </Text>
                    </View>
                  ))}
                </View>
              )}
            </Panel>

            {/* ORDER SUMMARY */}

            <Panel>
              <Text style={styles.sectionTitle}>
                {t(
                  'Tổng kết hóa đơn',
                  'Bill summary',
                )}
              </Text>

              <View style={styles.summaryRows}>
                <PriceRow
                  label={t(
                    'Tạm tính',
                    'Subtotal',
                  )}
                  value={formatCurrency(subtotal)}
                />

                {discountAmount > 0 && (
                  <PriceRow
                    label={t(
                      'Giảm giá',
                      'Discount',
                    )}
                    value={`-${formatCurrency(
                      discountAmount,
                    )}`}
                    valueColor={colors.success}
                  />
                )}

                {otherCharges > 0 && (
                  <PriceRow
                    label={t(
                      'Thuế / phí đã bao gồm',
                      'Tax / fees included',
                    )}
                    value={formatCurrency(
                      otherCharges,
                    )}
                  />
                )}
              </View>

              <View style={styles.totalRow}>
                <Text style={styles.totalLabel}>
                  {t(
                    'Tổng thanh toán',
                    'Total amount',
                  )}
                </Text>

                <Text style={styles.totalValue}>
                  {formatCurrency(total)}
                </Text>
              </View>
            </Panel>

            {/* COUPON */}

            <Panel>
              <Text style={styles.sectionTitle}>
                {t(
                  'Mã giảm giá',
                  'Discount code',
                )}
              </Text>

              <View style={styles.couponRow}>
                <View style={styles.couponInput}>
                  <AppInput
                    value={discountCode}
                    onChangeText={setDiscountCode}
                    placeholder={t(
                      'Nhập mã giảm giá...',
                      'Enter discount code...',
                    )}
                    autoCapitalize="characters"
                    editable={
                      !paymentMutation.isPending
                    }
                  />
                </View>

                <AppButton
                  label={t(
                    'Áp dụng',
                    'Apply',
                  )}
                  variant="secondary"
                  size="sm"
                  onPress={handleApplyDiscount}
                  disabled={
                    !discountCode.trim() ||
                    paymentMutation.isPending
                  }
                />
              </View>

              {appliedDiscountCode ? (
                <View style={styles.couponNotice}>
                  <CheckCircle2
                    size={16}
                    color={colors.success}
                  />

                  <Text
                    style={styles.couponNoticeText}
                  >
                    {appliedDiscountCode} —{' '}
                    {t(
                      'Sẽ được Backend xác thực khi thanh toán.',
                      'Will be validated by the Backend during payment.',
                    )}
                  </Text>

                  <Pressable
                    onPress={handleRemoveDiscount}
                    disabled={
                      paymentMutation.isPending
                    }
                    hitSlop={8}
                  >
                    <Text style={styles.removeCoupon}>
                      {t('Xóa', 'Remove')}
                    </Text>
                  </Pressable>
                </View>
              ) : null}
            </Panel>

            {/* PAYMENT METHOD */}

            <Panel>
              <Text style={styles.sectionTitle}>
                {t(
                  'Phương thức thanh toán',
                  'Payment method',
                )}
              </Text>

              <View style={styles.paymentOptions}>
                {PAYMENT_OPTIONS.map(option => {
                  const active =
                    selectedPayment === option.id

                  const Icon = option.icon

                  return (
                    <Pressable
                      key={option.id}
                      accessibilityRole="button"
                      accessibilityState={{
                        selected: active,
                      }}
                      disabled={
                        paymentMutation.isPending
                      }
                      onPress={() =>
                        setSelectedPayment(option.id)
                      }
                      style={[
                        styles.paymentOption,
                        active &&
                          styles.paymentOptionActive,
                      ]}
                    >
                      <View
                        style={[
                          styles.paymentIcon,
                          active &&
                            styles.paymentIconActive,
                        ]}
                      >
                        <Icon
                          size={22}
                          color={
                            active
                              ? colors.brand
                              : colors.textSecondary
                          }
                        />
                      </View>

                      <View
                        style={
                          styles.paymentOptionContent
                        }
                      >
                        <Text
                          style={[
                            styles.paymentLabel,
                            active &&
                              styles.paymentLabelActive,
                          ]}
                        >
                          {t(
                            option.viLabel,
                            option.label,
                          )}
                        </Text>

                        <Text
                          style={styles.paymentSubLabel}
                        >
                          {option.label}
                        </Text>
                      </View>

                      <View
                        style={[
                          styles.radioOuter,
                          active &&
                            styles.radioOuterActive,
                        ]}
                      >
                        {active && (
                          <View
                            style={styles.radioInner}
                          />
                        )}
                      </View>
                    </Pressable>
                  )
                })}
              </View>
            </Panel>

            {/* BILLING SESSION WARNING */}

            {!getBillingSessionId(selectedOrder) && (
              <View style={styles.warningBox}>
                <Text style={styles.warningTitle}>
                  {t(
                    'Chưa thể gửi thanh toán',
                    'Payment cannot be submitted yet',
                  )}
                </Text>

                <Text style={styles.warningText}>
                  {t(
                    'Order response chưa có billingSessionId hoặc sessionId. Cần bổ sung trường này từ Backend để gọi đúng API thanh toán.',
                    'The Order response does not contain billingSessionId or sessionId. The Backend must expose this field before the payment API can be called.',
                  )}
                </Text>
              </View>
            )}

            {/* PAYMENT ACTION */}

            <Panel style={styles.paymentFooter}>
              <View
                style={styles.paymentFooterTop}
              >
                <View style={styles.amountDue}>
                  <Text style={styles.footerLabel}>
                    {t(
                      'Số tiền cần thanh toán',
                      'Amount due',
                    )}
                  </Text>

                  <Text style={styles.footerTotal}>
                    {formatCurrency(total)}
                  </Text>
                </View>

                <View style={styles.footerMethod}>
                  <Text
                    style={styles.footerMethodLabel}
                  >
                    {t(
                      'Phương thức',
                      'Method',
                    )}
                  </Text>

                  <Text
                    style={styles.footerMethodValue}
                  >
                    {PAYMENT_OPTIONS.find(
                      option =>
                        option.id === selectedPayment,
                    )?.viLabel}
                  </Text>
                </View>
              </View>

              <AppButton
                label={t(
                  'Xác nhận thanh toán',
                  'Confirm payment',
                )}
                size="lg"
                loading={paymentMutation.isPending}
                disabled={
                  paymentMutation.isPending ||
                  !getBillingSessionId(selectedOrder) ||
                  orderItems.length === 0
                }
                onPress={handlePayment}
                leftIcon={
                  <CheckCircle2
                    size={18}
                    color={colors.white}
                  />
                }
              />

              <Text style={styles.footerHint}>
                {t(
                  'Chỉ xác nhận sau khi đã kiểm tra số tiền và phương thức thanh toán.',
                  'Confirm only after reviewing the amount and payment method.',
                )}
              </Text>
            </Panel>

            <View style={styles.bottomSpace} />
          </ScrollView>
        </View>
      </View>

      {/* MOBILE DRAWER */}

      {renderMobileDrawer()}
    </SafeAreaView>
  )
}

/* =========================================================
   STYLES
========================================================= */

const styles = StyleSheet.create({
  /* ROOT LAYOUT */

  root: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },

  appLayout: {
    flex: 1,
    flexDirection: 'row',
    backgroundColor: '#F8FAFC',
  },

  desktopSidebar: {
    width: SIDEBAR_WIDTH,
    height: '100%',
    backgroundColor: '#111827',
    borderRightWidth: 1,
    borderRightColor: '#1F2937',
  },

  mainArea: {
    flex: 1,
    minWidth: 0,
    backgroundColor: '#F8FAFC',
  },

  scrollView: {
    flex: 1,
  },

  scrollContent: {
    width: '100%',
    maxWidth: 1500,
    alignSelf: 'center',
    padding: 24,
    paddingBottom: 40,
    gap: 18,
  },

  mobileScrollContent: {
    padding: 15,
    paddingBottom: 32,
    gap: 14,
  },

  stateContent: {
    flex: 1,
    padding: 24,
    gap: 18,
  },

  bottomSpace: {
    height: 10,
  },

  /* MOBILE HEADER */

  mobileHeader: {
    height: 62,
    backgroundColor: '#111827',
    paddingHorizontal: 15,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderBottomWidth: 1,
    borderBottomColor: '#263244',
  },

  menuButton: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 10,
    backgroundColor: '#1F2937',
  },

  mobileBrand: {
    flex: 1,
    alignItems: 'center',
    gap: 2,
  },

  mobileBrandTitle: {
    color: '#FFFFFF',
    fontSize: 17,
    fontWeight: '900',
    letterSpacing: 1.5,
  },

  mobileBrandSubtitle: {
    color: '#FB923C',
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 1.4,
  },

  mobileRefreshButton: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 10,
    backgroundColor: '#1F2937',
  },

  /* MOBILE DRAWER */

  drawerOverlay: {
    flex: 1,
    flexDirection: 'row',
    backgroundColor: 'rgba(15, 23, 42, 0.55)',
  },

  drawerBackdrop: {
    ...StyleSheet.absoluteFill,
  },

  drawerContainer: {
    width: 290,
    maxWidth: '86%',
    height: '100%',
    backgroundColor: '#111827',
    elevation: 20,
    shadowColor: '#000000',
    shadowOffset: {
      width: 4,
      height: 0,
    },
    shadowOpacity: 0.2,
    shadowRadius: 12,
  },

  drawerTop: {
    height: 74,
    paddingHorizontal: 18,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderBottomWidth: 1,
    borderBottomColor: '#263244',
  },

  drawerBrand: {
    color: '#FFFFFF',
    fontSize: 19,
    fontWeight: '900',
    letterSpacing: 1.5,
  },

  drawerSubtitle: {
    color: '#FB923C',
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 1.2,
    marginTop: 3,
  },

  drawerCloseButton: {
    width: 35,
    height: 35,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#263244',
  },

  drawerSidebar: {
    flex: 1,
    overflow: 'hidden',
  },

  /* REFRESH BUTTON */

  refreshButton: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.base,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.borderWarm,
  },

  /* PANEL */

  panel: {
    padding: spacing.base,
    gap: spacing.md,
    borderRadius: radius['2xl'],
    borderWidth: 1,
    borderColor: colors.borderWarm,
    backgroundColor: colors.surface,
  },

  /* ORDER INFORMATION */

  orderHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: spacing.sm,
  },

  orderHeaderContent: {
    flex: 1,
    gap: 5,
  },

  eyebrow: {
    color: colors.textMuted,
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 1,
  },

  tableName: {
    color: colors.foreground,
    fontSize: 21,
    fontWeight: '900',
  },

  orderCode: {
    color: colors.textSecondary,
    fontSize: 11,
  },

  statusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: radius.full,
    backgroundColor: colors.warningSoft,
  },

  statusBadgeText: {
    color: colors.warningDark,
    fontSize: 9,
    fontWeight: '900',
  },

  orderMeta: {
    gap: spacing.sm,
    paddingTop: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.surfaceMuted,
  },

  metaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },

  metaText: {
    color: colors.textMuted,
    fontSize: 10,
  },

  /* SECTION */

  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },

  sectionTitle: {
    color: colors.text,
    fontSize: 14,
    fontWeight: '800',
  },

  itemCount: {
    color: colors.textMuted,
    fontSize: 11,
  },

  /* ORDER ITEMS */

  itemList: {
    gap: spacing.md,
  },

  itemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
    paddingBottom: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.surfaceMuted,
  },

  itemInfo: {
    flex: 1,
    minWidth: 0,
    gap: 4,
  },

  itemName: {
    color: colors.text,
    fontSize: 13,
    fontWeight: '800',
  },

  itemNote: {
    color: colors.textMuted,
    fontSize: 10,
  },

  itemUnitPrice: {
    color: colors.textSecondary,
    fontSize: 10,
  },

  itemTotal: {
    color: colors.text,
    fontSize: 12,
    fontWeight: '800',
  },

  /* SUMMARY */

  summaryRows: {
    gap: spacing.md,
  },

  priceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },

  priceLabel: {
    color: colors.textSecondary,
    fontSize: 12,
  },

  priceValue: {
    color: colors.text,
    fontSize: 12,
    fontWeight: '700',
  },

  totalRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.surfaceMuted,
  },

  totalLabel: {
    color: colors.text,
    fontSize: 14,
    fontWeight: '800',
  },

  totalValue: {
    color: colors.brand,
    fontSize: 22,
    fontWeight: '900',
  },

  /* COUPON */

  couponRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: spacing.sm,
  },

  couponInput: {
    flex: 1,
    minWidth: 0,
  },

  couponNotice: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    padding: spacing.sm,
    borderRadius: radius.md,
    backgroundColor: colors.successSoft,
  },

  couponNoticeText: {
    flex: 1,
    color: colors.successDark,
    fontSize: 10,
    lineHeight: 15,
  },

  removeCoupon: {
    color: colors.danger,
    fontSize: 10,
    fontWeight: '800',
  },

  /* PAYMENT OPTIONS */

  paymentOptions: {
    gap: spacing.sm,
  },

  paymentOption: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.md,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },

  paymentOptionActive: {
    borderColor: colors.brand,
    backgroundColor: colors.brandSoft,
  },

  paymentIcon: {
    width: 42,
    height: 42,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surfaceMuted,
  },

  paymentIconActive: {
    backgroundColor: colors.white,
  },

  paymentOptionContent: {
    flex: 1,
    minWidth: 0,
    gap: 3,
  },

  paymentLabel: {
    color: colors.text,
    fontSize: 12,
    fontWeight: '800',
  },

  paymentLabelActive: {
    color: colors.brand,
  },

  paymentSubLabel: {
    color: colors.textMuted,
    fontSize: 10,
  },

  radioOuter: {
    width: 19,
    height: 19,
    borderRadius: radius.full,
    borderWidth: 1.5,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },

  radioOuterActive: {
    borderColor: colors.brand,
  },

  radioInner: {
    width: 9,
    height: 9,
    borderRadius: radius.full,
    backgroundColor: colors.brand,
  },

  /* WARNING */

  warningBox: {
    padding: spacing.base,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.warning,
    backgroundColor: colors.warningSoft,
    gap: 5,
  },

  warningTitle: {
    color: colors.warningDark,
    fontSize: 12,
    fontWeight: '900',
  },

  warningText: {
    color: colors.textSecondary,
    fontSize: 11,
    lineHeight: 17,
  },

  /* PAYMENT FOOTER */

  paymentFooter: {
    backgroundColor: colors.brandSoft,
    borderColor: '#F4D9CE',
  },

  paymentFooterTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
    flexWrap: 'wrap',
  },

  amountDue: {
    flex: 1,
    minWidth: 150,
  },

  footerLabel: {
    color: colors.brandDark,
    fontSize: 10,
  },

  footerTotal: {
    color: colors.brand,
    fontSize: 22,
    fontWeight: '900',
    marginTop: 4,
  },

  footerMethod: {
    alignItems: 'flex-end',
    gap: 4,
  },

  footerMethodLabel: {
    color: colors.textMuted,
    fontSize: 10,
  },

  footerMethodValue: {
    color: colors.text,
    fontSize: 12,
    fontWeight: '800',
  },

  footerHint: {
    color: colors.textMuted,
    fontSize: 10,
    lineHeight: 15,
    textAlign: 'center',
  },
})
