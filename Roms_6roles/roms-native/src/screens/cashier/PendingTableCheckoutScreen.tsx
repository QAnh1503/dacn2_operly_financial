
import React, {
  useMemo,
  useRef,
  useState,
} from 'react'

import {
  Alert,
  Modal,
  Platform,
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

import {
  Banknote,
  CheckCircle2,
  Clock3,
  CreditCard,
  Menu,
  Printer,
  QrCode,
  RefreshCw,
  Scissors,
  Search,
  Users,
  WalletCards,
  X,
} from 'lucide-react-native'

import type { LucideIcon } from 'lucide-react-native'

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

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
import { billingService, type BillingBillDetail } from '@/services/modules/billingService'
import { useCashierBilling } from '@/hooks/useCashierBilling'
import { ROUTES } from '@/constants/routes'
import { useCashierLocale } from '@/contexts/CashierLocaleContext'

import type { Order } from '@/types/order.types'

/* =========================================================
   TYPES
========================================================= */

type CheckoutMethod =
  | 'CASH'
  | 'CARD'
  | 'BANK_TRANSFER'
  | 'E_WALLET'

interface CheckoutRouteParams {
  orderId?: string
}

interface OrderWithBillingSession extends Order {
  sessionId?: string
  billingSessionId?: string
}

interface CompletedReceipt {
  bill?: BillingBillDetail
  order: Order
  payment: { id: string; status: string; amountPaid?: number | string; changeAmount?: number | string }
  sessionClosed: boolean
}

interface PaymentOption {
  id: CheckoutMethod
  label: string
  viLabel: string
  icon: LucideIcon
  supported: boolean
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

const DESKTOP_BREAKPOINT = 1280
const SIDEBAR_WIDTH = 260

const PAYMENT_OPTIONS: PaymentOption[] = [
  {
    id: 'CASH',
    label: 'Cash',
    viLabel: 'Tiền mặt',
    icon: Banknote,
    supported: true,
  },
  {
    id: 'CARD',
    label: 'Card terminal',
    viLabel: 'Thẻ / máy quẹt',
    icon: CreditCard,
    supported: false,
  },
  {
    id: 'BANK_TRANSFER',
    label: 'Bank transfer',
    viLabel: 'Chuyển khoản',
    icon: QrCode,
    supported: false,
  },
  {
    id: 'E_WALLET',
    label: 'E-Wallet',
    viLabel: 'Ví điện tử',
    icon: WalletCards,
    supported: false,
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
  const sessionTable = (order as OrderWithBillingSession).session?.table as { tableNumber?: string | number } | undefined
  if (sessionTable?.tableNumber !== undefined && sessionTable.tableNumber !== null) {
    return `Bàn ${sessionTable.tableNumber}`
  }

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
    candidate.session?.id ||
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

  const { width } = useWindowDimensions()
  const { t } = useCashierLocale()
  const queryClient = useQueryClient()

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

  const [selectedQueueOrderId, setSelectedQueueOrderId] = useState<string | null>(null)
  const [queueSearch, setQueueSearch] = useState('')
  const [floorFilter, setFloorFilter] = useState<number | null>(null)
  const [cashReceived, setCashReceived] = useState('')
  const [splitVisible, setSplitVisible] = useState(false)
  const [splitGuestCount, setSplitGuestCount] = useState('2')
  const [receipt, setReceipt] = useState<CompletedReceipt | null>(null)

  const [selectedPayment, setSelectedPayment] =
    useState<CheckoutMethod>('CASH')

  const [discountCode, setDiscountCode] =
    useState('')

  const [appliedDiscountCode, setAppliedDiscountCode] =
    useState('')

  const [discountPercent, setDiscountPercent] = useState('')
  const [discountReason, setDiscountReason] = useState('')
  const paymentKeyRef = useRef('')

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
    retry: false,
    staleTime: 10_000,
    refetchOnWindowFocus: false,
  })

  const pendingOrders = useMemo(
    () => Array.isArray(pendingOrdersQuery.data) ? pendingOrdersQuery.data : [],
    [pendingOrdersQuery.data],
  )

  const selectedOrder = useMemo(() => {
    const targetId = selectedQueueOrderId ?? requestedOrderId
    return (targetId ? pendingOrders.find(order => order.id === targetId) : undefined)
      ?? pendingOrders[0]
      ?? receipt?.order
      ?? null
  }, [pendingOrders, receipt, requestedOrderId, selectedQueueOrderId])

  const availableFloors = useMemo(() => [...new Set(
    pendingOrders.map(order => (order as OrderWithBillingSession).session?.table?.floor)
      .filter((floor): floor is number => Number.isFinite(floor)),
  )].sort((a, b) => a - b), [pendingOrders])

  const visiblePendingOrders = useMemo(() => {
    const search = queueSearch.trim().toLowerCase()
    return pendingOrders.filter(order => {
      const floor = (order as OrderWithBillingSession).session?.table?.floor
      const matchesFloor = floorFilter === null || floor === floorFilter
      const matchesSearch = !search || `${getTableLabel(order)} ${order.orderCode ?? ''}`.toLowerCase().includes(search)
      return matchesFloor && matchesSearch
    })
  }, [floorFilter, pendingOrders, queueSearch])

  const orderItems = useMemo(() => {
    if (!selectedOrder) return []

    return Array.isArray(selectedOrder.items)
      ? selectedOrder.items
      : []
  }, [selectedOrder])

  const sessionId = selectedOrder ? getBillingSessionId(selectedOrder) : null

  const cashierBilling = useCashierBilling(sessionId, t, {
    onPaymentSuccess: (result, closed, paidBill) => {
      paymentKeyRef.current = ''
      if (result.payment.status === 'SUCCESS' && selectedOrder) {
        setReceipt({ bill: paidBill, order: selectedOrder, payment: result.payment, sessionClosed: closed })
        return
      }
      Alert.alert(
        t('Thanh toán đang chờ xác minh', 'Payment is awaiting verification'),
        t('Backend chưa xác nhận thanh toán thành công. Hóa đơn vẫn chưa được coi là đã thanh toán.', 'The backend has not confirmed a successful payment. The bill is not treated as paid.'),
      )
    },
    onPromotionSuccess: (code) => {
      setAppliedDiscountCode(code)
      setDiscountCode('')
    },
    onDiscountRequestSuccess: () => {
      setDiscountPercent('')
      setDiscountReason('')
      Alert.alert(t('Đã gửi yêu cầu', 'Request submitted'), t('Yêu cầu giảm giá đã được chuyển đến Manager để phê duyệt.', 'The discount request was sent to a Manager for review.'))
    },
  })

  const splitMutation = useMutation({
    mutationFn: async (guestCount: number) => {
      const currentBill = await cashierBilling.prepareBill()
      const allocateCents = (amount: number, count: number) => {
        const totalCents = Math.round(amount * 100)
        const base = Math.floor(totalCents / count)
        const remainder = totalCents - base * count
        return Array.from({ length: count }, (_, index) => base + (index < remainder ? 1 : 0))
      }
      const amounts = allocateCents(Number(currentBill.finalAmount), guestCount)
      const discounts = allocateCents(Number(currentBill.discountAmount), guestCount)
      const parts = amounts.map((amount, index) => ({
        amount: amount / 100,
        discountAmount: discounts[index]! / 100,
      }))
      return billingService.splitBill(currentBill.id, parts)
    },
    onSuccess: async (result) => {
      setSplitVisible(false)
      await queryClient.invalidateQueries({ queryKey: ['cashier', 'pending-payment'] })
      await queryClient.invalidateQueries({ queryKey: ['cashier', 'bill', sessionId] })
      Alert.alert(
        t('Đã tách hóa đơn', 'Bill split'),
        t(`Đã tạo ${result.children.length} hóa đơn thanh toán riêng.`, `${result.children.length} separate bills were created.`),
      )
    },
    onError: (error) => {
      Alert.alert(t('Không thể tách hóa đơn', 'Unable to split bill'), error.message)
    },
  })

  /* -------------------------------------------------------
     ORDER TOTALS
  ------------------------------------------------------- */

  const bill = cashierBilling.bill
  const subtotal = Number(bill?.subtotalAmount ?? selectedOrder?.subtotal ?? 0)

  const discountAmount =
    Number(bill?.discountAmount ?? selectedOrder?.discountAmount ?? 0)

  const total =
    Number(bill?.finalAmount ?? selectedOrder?.totalAmount ?? 0)

  const collectedAmount = bill?.payments.reduce((sum, payment) => {
    const paid = Number(payment.amountPaid) || 0
    const change = Number(payment.changeAmount) || 0
    if (payment.status === 'SUCCESS') return sum + Math.max(0, paid - change)
    if (payment.status === 'PENDING') return sum + paid
    return sum
  }, 0) ?? 0
  const amountDue = Math.max(0, total - collectedAmount)
  const amountReceived = cashReceived.trim() ? Number(cashReceived) : amountDue
  const cashChange = Math.max(0, (Number.isFinite(amountReceived) ? amountReceived : 0) - amountDue)

  const hasOpenDiscountRequest = Boolean(
    bill?.discounts?.some(request => ['PENDING', 'APPROVED'].includes(request.status)),
  )

  const otherCharges = Math.max(
    0,
    total - Math.max(0, subtotal - discountAmount),
  )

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
      return
    }

    if (!sessionId) return
    cashierBilling.applyPromotion(code)
  }

  const handleRequestDiscount = () => {
    const percentage = Number(discountPercent)
    if (!sessionId || !Number.isFinite(percentage) || percentage <= 0 || percentage > 100 || !discountReason.trim()) {
      Alert.alert(t('Thiếu thông tin', 'Missing information'), t('Nhập phần trăm giảm giá và lý do yêu cầu.', 'Enter the requested percentage and a reason.'))
      return
    }
    cashierBilling.requestDiscount(percentage, discountReason.trim())
  }

  const handleSplitBill = () => {
    const count = Number(splitGuestCount)
    if (!Number.isInteger(count) || count < 2 || count > 50) {
      Alert.alert(t('Số khách không hợp lệ', 'Invalid guest count'), t('Nhập số khách từ 2 đến 50.', 'Enter between 2 and 50 guests.'))
      return
    }
    if (hasOpenDiscountRequest) {
      Alert.alert(t('Yêu cầu đang chờ duyệt', 'Discount request is open'), t('Hãy hoàn tất yêu cầu giảm giá trước khi tách hóa đơn.', 'Resolve the discount request before splitting the bill.'))
      return
    }
    splitMutation.mutate(count)
  }

  const handlePrintReceipt = () => {
    if (Platform.OS === 'web' && typeof window !== 'undefined') {
      window.print()
      return
    }
    Alert.alert(
      t('In hóa đơn chưa khả dụng', 'Receipt printing is unavailable'),
      t('Thiết bị này chưa được cấu hình dịch vụ máy in.', 'A printer service is not configured for this device.'),
    )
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

    if (selectedPayment !== 'CASH') {
      Alert.alert(
        t('Phương thức chưa được cấu hình', 'Payment method is not configured'),
        t('Backend hiện chỉ hỗ trợ thanh toán tiền mặt đã xác nhận. Không có giao dịch nào được gửi.', 'The backend currently supports verified cash settlement only. No payment request was sent.'),
      )
      return
    }

    const paymentLabel =
      PAYMENT_OPTIONS.find(
        option => option.id === selectedPayment,
      )?.label ?? selectedPayment

    void cashierBilling.prepareBill()
      .then((bill) => {
        const collected = bill.payments.reduce((sum, payment) => {
          const paid = Number(payment.amountPaid) || 0
          const change = Number(payment.changeAmount) || 0
          if (payment.status === 'SUCCESS') return sum + Math.max(0, paid - change)
          if (payment.status === 'PENDING') return sum + paid
          return sum
        }, 0)
        const due = Math.max(0, Number(bill.finalAmount) - collected)
        const received = cashReceived.trim() ? Number(cashReceived) : due
        if (!Number.isFinite(received) || received < due) {
          Alert.alert(t('Chưa đủ tiền mặt', 'Insufficient cash'), t('Số tiền khách đưa phải bằng hoặc lớn hơn số dư cần thanh toán.', 'Cash received must cover the remaining balance.'))
          return
        }
        Alert.alert(
          t('Xác nhận thanh toán', 'Confirm payment'),
          `${t('Còn phải thu', 'Balance due')}: ${formatCurrency(due)}\n${t('Khách đưa', 'Cash received')}: ${formatCurrency(received)}\n${t('Tiền thừa', 'Change')}: ${formatCurrency(received - due)}\n${t('Phương thức', 'Method')}: ${paymentLabel}`,
          [
            { text: t('Hủy', 'Cancel'), style: 'cancel' },
            {
              text: t('Xác nhận', 'Confirm'),
              onPress: () => {
                if (!paymentKeyRef.current) {
                  paymentKeyRef.current = `cash-${Date.now()}-${Math.random().toString(36).slice(2)}`
                }
                cashierBilling.pay('CASH', paymentKeyRef.current, received)
              },
            },
          ],
        )
      })
      .catch((error: unknown) => {
        Alert.alert(
          t('Chưa thể lập hóa đơn', 'Unable to prepare bill'),
          error instanceof Error ? error.message : t('Hãy xác nhận rằng tất cả món đã được phục vụ.', 'Confirm that all order items have been served.'),
        )
      })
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

  if (!selectedOrder && !receipt) {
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

            <View style={isDesktop ? styles.posColumns : styles.mobilePosColumns}>
              <View style={isDesktop ? styles.queueColumn : undefined}>
                <Panel>
                  <View style={styles.queueHeading}>
                    <View>
                      <Text style={styles.sectionTitle}>{t('Hàng chờ thanh toán', 'Billing queue')}</Text>
                      <Text style={styles.metaText}>{pendingOrders.length} {t('đơn đang mở', 'open orders')}</Text>
                    </View>
                    <View style={styles.queueCount}><Text style={styles.queueCountText}>{pendingOrders.length}</Text></View>
                  </View>
                  <View style={styles.queueSearch}>
                    <Search size={16} color={colors.textMuted} />
                    <TextInput
                      value={queueSearch}
                      onChangeText={setQueueSearch}
                      placeholder={t('Tìm bàn hoặc mã đơn…', 'Search table or order…')}
                      placeholderTextColor={colors.textMuted}
                      style={styles.queueSearchInput}
                      accessibilityLabel={t('Tìm bàn hoặc mã đơn', 'Search table or order')}
                    />
                  </View>
                  <View style={styles.floorFilters}>
                    <Pressable onPress={() => setFloorFilter(null)} style={[styles.floorChip, floorFilter === null && styles.floorChipActive]}>
                      <Text style={[styles.floorChipText, floorFilter === null && styles.floorChipTextActive]}>{t('Tất cả', 'All')}</Text>
                    </Pressable>
                    {availableFloors.map(floor => (
                      <Pressable key={floor} onPress={() => setFloorFilter(floor)} style={[styles.floorChip, floorFilter === floor && styles.floorChipActive]}>
                        <Text style={[styles.floorChipText, floorFilter === floor && styles.floorChipTextActive]}>{t(`Tầng ${floor}`, `Floor ${floor}`)}</Text>
                      </Pressable>
                    ))}
                  </View>
                  {visiblePendingOrders.length ? visiblePendingOrders.map(order => {
                    const active = selectedOrder?.id === order.id
                    return (
                      <Pressable
                        key={order.id}
                        accessibilityRole="button"
                        accessibilityState={{ selected: active }}
                        onPress={() => setSelectedQueueOrderId(order.id)}
                        style={[styles.queueOrder, active && styles.queueOrderActive]}
                      >
                        <View style={styles.queueOrderTop}>
                          <Text style={styles.queueTable}>{getTableLabel(order)}</Text>
                          <Text style={styles.queueOrderAmount}>{formatCurrency(Number(active && bill ? bill.finalAmount : order.totalAmount))}</Text>
                        </View>
                        <View style={styles.queueOrderBottom}>
                          <Text style={styles.queueOrderMeta} numberOfLines={1}>#{getOrderCode(order)}</Text>
                          <Text style={styles.queueOrderMeta}>{order.items.length} {t('món', 'items')}</Text>
                        </View>
                        <View style={styles.queueStatus}>
                          <View style={styles.statusDot} />
                          <Text style={styles.queueStatusText}>{t('Đã phục vụ · chờ thanh toán', 'Served · awaiting payment')}</Text>
                        </View>
                      </Pressable>
                    )
                  }) : (
                    <Text style={styles.queueEmpty}>{t('Không có đơn phù hợp bộ lọc.', 'No orders match this filter.')}</Text>
                  )}
                </Panel>
              </View>

              <View style={isDesktop ? styles.detailsColumn : undefined}>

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

              </View>
              <View style={isDesktop ? styles.settlementColumn : undefined}>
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
              <View style={styles.splitActions}>
                <Pressable
                  accessibilityRole="button"
                  disabled={cashierBilling.paymentPending || splitMutation.isPending || !bill?.id || bill.status !== 'UNPAID'}
                  onPress={() => setSplitVisible(true)}
                  style={styles.splitButton}
                >
                  <Users size={17} color={colors.brand} />
                  <Text style={styles.splitButtonText}>{t('Tách theo số khách', 'Split by guests')}</Text>
                </Pressable>
                <Text style={styles.splitHint}>{t('Tách theo từng món chưa được API hiện tại hỗ trợ.', 'Item-level splitting is not supported by the current API.')}</Text>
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
                      !cashierBilling.paymentPending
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
                  loading={cashierBilling.promotionPending}
                  onPress={handleApplyDiscount}
                  disabled={
                    !discountCode.trim() ||
                    cashierBilling.paymentPending ||
                    cashierBilling.promotionPending ||
                    Boolean(bill?.promotionId) ||
                      discountAmount > 0 ||
                      hasOpenDiscountRequest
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
                      'Đã được Backend xác thực và áp dụng.',
                      'Validated and applied by the backend.',
                    )}
                  </Text>
                </View>
              ) : null}

              {cashierBilling.eligiblePromotionsLoading ? (
                <Text style={styles.metaText}>
                  {t('Đang tải ưu đãi phù hợp...', 'Loading eligible promotions...')}
                </Text>
              ) : null}
              {cashierBilling.eligiblePromotionsError ? (
                <Text style={styles.metaText}>
                  {t('Không thể tải ưu đãi từ Backend.', 'Eligible promotions could not be loaded from the backend.')}
                </Text>
              ) : null}
              {cashierBilling.eligiblePromotions.length > 0 ? (
                <View style={styles.promotionSuggestions}>
                  <Text style={styles.metaText}>
                    {t('Ưu đãi đang hợp lệ cho hóa đơn này', 'Promotions currently eligible for this bill')}
                  </Text>
                  {cashierBilling.eligiblePromotions.map((promotion) => (
                    <View key={promotion.id} style={styles.promotionSuggestion}>
                      <View style={styles.promotionSuggestionCopy}>
                        <Text style={styles.couponNoticeText}>{promotion.code}</Text>
                        <Text style={styles.metaText}>
                          {promotion.description || t('Ưu đãi hiện có', 'Active offer')} · {t('Giảm', 'Save')} {formatCurrency(Number(promotion.discountAmount))}
                        </Text>
                      </View>
                      <AppButton
                        label={t('Dùng mã', 'Use')}
                        variant="secondary"
                        size="sm"
                        loading={cashierBilling.promotionPending}
                        disabled={cashierBilling.paymentPending || cashierBilling.promotionPending || hasOpenDiscountRequest}
                        onPress={() => cashierBilling.applyPromotion(promotion.code)}
                      />
                    </View>
                  ))}
                </View>
              ) : null}
            </Panel>

            <Panel>
              <Text style={styles.sectionTitle}>
                {t('Yêu cầu giảm giá', 'Request a discount')}
              </Text>
              <Text style={styles.metaText}>
                {t('Manager phải phê duyệt trước khi mức giảm được áp dụng.', 'A Manager must approve before the discount can be applied.')}
              </Text>
              <View style={styles.couponRow}>
                <View style={styles.couponInput}>
                  <AppInput
                    value={discountPercent}
                    onChangeText={setDiscountPercent}
                    placeholder={t('Phần trăm (ví dụ 10)', 'Percentage (for example 10)')}
                    keyboardType="decimal-pad"
                    editable={!cashierBilling.discountRequestPending}
                  />
                </View>
              </View>
              <AppInput
                value={discountReason}
                onChangeText={setDiscountReason}
                placeholder={t('Lý do yêu cầu Manager duyệt', 'Reason for Manager review')}
                editable={!cashierBilling.discountRequestPending}
              />
              {bill?.discounts?.map(request => (
                <View key={request.id} style={styles.couponNotice}>
                  <Text style={styles.couponNoticeText}>
                    {`${request.terms.percentage ?? ''}% · ${request.status}`}
                  </Text>
                  {request.status === 'APPROVED' ? (
                    <AppButton
                      label={t('Áp dụng phê duyệt', 'Apply approval')}
                      size="sm"
                      loading={cashierBilling.applyDiscountPending}
                      disabled={cashierBilling.applyDiscountPending || !bill?.id}
                      onPress={() => cashierBilling.applyDiscount(request.id)}
                    />
                  ) : null}
                </View>
              ))}
              <AppButton
                label={t('Gửi yêu cầu đến Manager', 'Send request to Manager')}
                variant="secondary"
                size="sm"
                loading={cashierBilling.discountRequestPending}
                disabled={cashierBilling.discountRequestPending || !discountPercent.trim() || !discountReason.trim() || Boolean(bill?.promotionId) || discountAmount > 0 || hasOpenDiscountRequest}
                onPress={handleRequestDiscount}
              />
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
                        cashierBilling.paymentPending || !option.supported
                      }
                      onPress={() => setSelectedPayment(option.id)}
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
                          {option.supported
                            ? option.label
                            : t('Chưa cấu hình ở Backend', 'Not configured in Backend')}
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
              {selectedPayment === 'CASH' ? (
                <View style={styles.cashPanel}>
                  <Text style={styles.cashLabel}>{t('Tiền mặt khách đưa', 'Cash received')}</Text>
                  <View style={styles.cashInputRow}>
                    <TextInput
                      value={cashReceived}
                      onChangeText={value => setCashReceived(value.replace(/[^0-9]/g, ''))}
                      placeholder={String(Math.round(amountDue))}
                      keyboardType="number-pad"
                      style={styles.cashInput}
                      accessibilityLabel={t('Tiền mặt khách đưa', 'Cash received')}
                    />
                    <Text style={styles.cashCurrency}>VND</Text>
                  </View>
                  <View style={styles.cashSuggestions}>
                    {[
                      { label: t('Đủ tiền', 'Exact'), amount: amountDue },
                      { label: '+10k', amount: amountDue + 10_000 },
                      { label: '+50k', amount: amountDue + 50_000 },
                      { label: '+100k', amount: amountDue + 100_000 },
                    ].map(option => (
                      <Pressable key={option.label} onPress={() => setCashReceived(String(Math.ceil(option.amount)))} style={styles.cashSuggestion}>
                        <Text style={styles.cashSuggestionText}>{option.label}</Text>
                      </Pressable>
                    ))}
                  </View>
                  <View style={styles.changeRow}>
                    <Text style={styles.changeLabel}>{t('Tiền thừa trả khách', 'Change due')}</Text>
                    <Text style={styles.changeValue}>{formatCurrency(cashChange)}</Text>
                  </View>
                </View>
              ) : (
                <View style={styles.unsupportedPayment}>
                  <Text style={styles.unsupportedPaymentText}>
                    {t('Phương thức này chưa có provider và xác minh giao dịch trong backend.', 'This method has no configured backend provider or transaction verification.')}
                  </Text>
                </View>
              )}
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
                    {formatCurrency(amountDue)}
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
                loading={cashierBilling.paymentPending}
                disabled={
                  cashierBilling.paymentPending ||
                  !getBillingSessionId(selectedOrder) ||
                  orderItems.length === 0 ||
                  selectedPayment !== 'CASH' ||
                  amountReceived < amountDue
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
              </View>
            </View>
          </ScrollView>
        </View>
      </View>

      <Modal
        visible={splitVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setSplitVisible(false)}
      >
        <View style={styles.receiptOverlay}>
          <View style={styles.splitModal}>
            <View style={styles.modalHeading}>
              <View style={styles.modalIcon}><Users size={19} color={colors.brand} /></View>
              <View style={styles.modalHeadingCopy}>
                <Text style={styles.modalTitle}>{t('Tách hóa đơn theo số khách', 'Split bill by guests')}</Text>
                <Text style={styles.metaText}>{t('Tổng hóa đơn', 'Bill total')}: {formatCurrency(total)}</Text>
              </View>
              <Pressable accessibilityRole="button" onPress={() => setSplitVisible(false)} style={styles.modalClose}>
                <X size={18} color={colors.textSecondary} />
              </Pressable>
            </View>
            <Text style={styles.modalDescription}>{t('Backend sẽ chia đều số tiền và phân bổ phần lẻ chính xác giữa các hóa đơn.', 'The backend will divide the amount evenly and allocate any remainder across the child bills.')}</Text>
            <Text style={styles.cashLabel}>{t('Số khách', 'Number of guests')}</Text>
            <TextInput
              value={splitGuestCount}
              onChangeText={value => setSplitGuestCount(value.replace(/[^0-9]/g, ''))}
              keyboardType="number-pad"
              style={styles.cashInput}
              accessibilityLabel={t('Số khách', 'Number of guests')}
            />
            <Text style={styles.splitHint}>{t('Hiện backend hỗ trợ tách theo số tiền; tách từng món chưa được hỗ trợ.', 'The backend supports amount-based splits; item-level allocation is not available.')}</Text>
            <View style={styles.modalActions}>
              <AppButton label={t('Hủy', 'Cancel')} variant="secondary" onPress={() => setSplitVisible(false)} />
              <AppButton
                label={t('Tạo hóa đơn phần', 'Create split bills')}
                loading={splitMutation.isPending}
                disabled={splitMutation.isPending || !bill?.id || bill.status !== 'UNPAID'}
                onPress={handleSplitBill}
                leftIcon={<Scissors size={17} color={colors.white} />}
              />
            </View>
          </View>
        </View>
      </Modal>

      <Modal
        visible={Boolean(receipt)}
        transparent
        animationType="fade"
        onRequestClose={() => {
          setReceipt(null)
          navigation.goBack()
        }}
      >
        {receipt ? (
          <View style={styles.receiptOverlay}>
            <View style={styles.receiptCard}>
              <ScrollView contentContainerStyle={styles.receiptContent}>
                <Text style={styles.receiptBrand}>ROMS</Text>
                <Text style={styles.receiptTitle}>{t('HÓA ĐƠN THANH TOÁN', 'PAYMENT RECEIPT')}</Text>
                <Text style={styles.receiptMeta}>{receipt.bill?.billCode ?? getOrderCode(receipt.order)}</Text>
                <Text style={styles.receiptMeta}>{getTableLabel(receipt.order)} · {formatOrderDate(receipt.order.createdAt, 'vi')}</Text>
                <View style={styles.receiptDivider} />
                {(receipt.bill?.receiptLines?.length ? receipt.bill.receiptLines : receipt.order.items).map((item: any, index: number) => (
                  <View key={item.id ?? `${receipt.order.id}-${index}`} style={styles.receiptLine}>
                    <View style={styles.receiptLineCopy}>
                      <Text style={styles.receiptLineName}>{item.menuItem?.name ?? t('Món ăn', 'Menu item')}</Text>
                      <Text style={styles.receiptMeta}>{item.quantity} × {formatCurrency(Number(item.unitPrice))}</Text>
                    </View>
                    <Text style={styles.receiptLineTotal}>{formatCurrency(Number(item.unitPrice) * Number(item.quantity))}</Text>
                  </View>
                ))}
                <View style={styles.receiptDivider} />
                <PriceRow label={t('Tạm tính', 'Subtotal')} value={formatCurrency(Number(receipt.bill?.subtotalAmount ?? receipt.order.subtotal))} />
                {Number(receipt.bill?.discountAmount ?? receipt.order.discountAmount) > 0 ? (
                  <PriceRow label={t('Giảm giá', 'Discount')} value={`-${formatCurrency(Number(receipt.bill?.discountAmount ?? receipt.order.discountAmount))}`} />
                ) : null}
                <View style={styles.receiptTotalRow}>
                  <Text style={styles.receiptTotalLabel}>{t('Đã thanh toán', 'Paid')}</Text>
                  <Text style={styles.receiptTotalValue}>{formatCurrency(Number(receipt.bill?.finalAmount ?? receipt.order.totalAmount))}</Text>
                </View>
                <Text style={styles.receiptMeta}>{t('Tiền khách đưa', 'Cash received')}: {formatCurrency(Number(receipt.payment.amountPaid ?? 0))}</Text>
                <Text style={styles.receiptMeta}>{t('Tiền thừa', 'Change')}: {formatCurrency(Number(receipt.payment.changeAmount ?? 0))}</Text>
                <Text style={styles.receiptSuccess}>{receipt.sessionClosed ? t('ĐÃ THANH TOÁN · ĐÃ ĐÓNG BÀN', 'PAID · SESSION CLOSED') : t('ĐÃ THANH TOÁN', 'PAYMENT SUCCESSFUL')}</Text>
              </ScrollView>
              <View style={styles.modalActions}>
                <AppButton
                  label={t('In hóa đơn', 'Print receipt')}
                  variant="secondary"
                  disabled={Platform.OS !== 'web'}
                  onPress={handlePrintReceipt}
                  leftIcon={<Printer size={17} color={colors.brand} />}
                />
                <AppButton
                  label={t('Hoàn tất', 'Done')}
                  onPress={() => {
                    setReceipt(null)
                    navigation.goBack()
                  }}
                />
              </View>
              {Platform.OS !== 'web' ? <Text style={styles.splitHint}>{t('In từ thiết bị cần cấu hình dịch vụ máy in.', 'Device printing requires a configured printer service.')}</Text> : null}
            </View>
          </View>
        ) : null}
      </Modal>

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

  posColumns: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 14,
  },

  mobilePosColumns: {
    gap: 14,
  },

  queueColumn: {
    width: 260,
    flexShrink: 0,
  },

  detailsColumn: {
    flex: 1,
    minWidth: 280,
    gap: 14,
  },

  settlementColumn: {
    width: 360,
    flexShrink: 0,
    gap: 14,
  },

  queueHeading: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },

  queueCount: {
    minWidth: 28,
    height: 28,
    paddingHorizontal: 8,
    borderRadius: radius.full,
    backgroundColor: colors.brand,
    alignItems: 'center',
    justifyContent: 'center',
  },

  queueCountText: { color: colors.white, fontSize: 12, fontWeight: '900' },
  queueSearch: { minHeight: 42, flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 11, borderRadius: 10, backgroundColor: '#F7F5F2', borderWidth: 1, borderColor: colors.borderWarm },
  queueSearchInput: { flex: 1, minWidth: 0, paddingVertical: 8, color: colors.text, fontSize: 12, outlineStyle: 'none' } as any,
  floorFilters: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  floorChip: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: 8, backgroundColor: '#F1F3F4', borderWidth: 1, borderColor: 'transparent' },
  floorChipActive: { backgroundColor: colors.brandSoft, borderColor: colors.brand },
  floorChipText: { color: colors.textSecondary, fontSize: 10, fontWeight: '700' },
  floorChipTextActive: { color: colors.brandDark },
  queueOrder: { padding: 11, gap: 7, borderRadius: 12, borderWidth: 1, borderColor: colors.borderWarm, backgroundColor: colors.white },
  queueOrderActive: { borderColor: colors.brand, backgroundColor: colors.brandSoft },
  queueOrderTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 7 },
  queueOrderBottom: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 7 },
  queueTable: { flex: 1, color: colors.text, fontSize: 14, fontWeight: '900' },
  queueOrderAmount: { color: colors.brandDark, fontSize: 12, fontWeight: '900' },
  queueOrderMeta: { color: colors.textMuted, fontSize: 10 },
  queueStatus: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingTop: 5, borderTopWidth: 1, borderTopColor: colors.borderWarm },
  statusDot: { width: 7, height: 7, borderRadius: radius.full, backgroundColor: colors.brand },
  queueStatusText: { color: colors.brandDark, fontSize: 9, fontWeight: '700' },
  queueEmpty: { paddingVertical: 20, color: colors.textMuted, fontSize: 12, textAlign: 'center' },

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

  splitActions: { gap: 8, paddingTop: 11, borderTopWidth: 1, borderTopColor: colors.borderWarm },
  splitButton: { minHeight: 44, paddingHorizontal: 12, borderRadius: 10, borderWidth: 1, borderColor: colors.brand, backgroundColor: colors.brandSoft, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  splitButtonText: { color: colors.brandDark, fontSize: 12, fontWeight: '800' },
  splitHint: { color: colors.textMuted, fontSize: 10, lineHeight: 15 },
  cashPanel: { padding: 12, gap: 10, borderRadius: 12, backgroundColor: '#F7F5F2', borderWidth: 1, borderColor: colors.borderWarm },
  cashLabel: { color: colors.text, fontSize: 12, fontWeight: '800' },
  cashInputRow: { flexDirection: 'row', alignItems: 'center', gap: 9 },
  cashInput: { flex: 1, minHeight: 45, paddingHorizontal: 12, borderRadius: 9, borderWidth: 1, borderColor: colors.borderStrong, backgroundColor: colors.white, color: colors.text, fontSize: 16 },
  cashCurrency: { color: colors.textSecondary, fontSize: 11, fontWeight: '800' },
  cashSuggestions: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  cashSuggestion: { paddingHorizontal: 10, paddingVertical: 7, borderRadius: 8, backgroundColor: colors.white, borderWidth: 1, borderColor: colors.borderWarm },
  cashSuggestionText: { color: colors.textSecondary, fontSize: 10, fontWeight: '700' },
  changeRow: { paddingTop: 7, borderTopWidth: 1, borderTopColor: colors.borderWarm, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  changeLabel: { color: colors.textSecondary, fontSize: 11, fontWeight: '700' },
  changeValue: { color: colors.brandDark, fontSize: 15, fontWeight: '900' },
  unsupportedPayment: { padding: 11, borderRadius: 9, backgroundColor: '#F7F5F2', borderWidth: 1, borderColor: colors.borderWarm },
  unsupportedPaymentText: { color: colors.textSecondary, fontSize: 11, lineHeight: 16 },
  receiptOverlay: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 18, backgroundColor: 'rgba(17, 17, 17, 0.58)' },
  splitModal: { width: '100%', maxWidth: 540, padding: 20, gap: 14, borderRadius: 18, backgroundColor: colors.white },
  modalHeading: { flexDirection: 'row', alignItems: 'center', gap: 11 },
  modalIcon: { width: 40, height: 40, borderRadius: 12, backgroundColor: colors.brandSoft, alignItems: 'center', justifyContent: 'center' },
  modalHeadingCopy: { flex: 1, gap: 4 },
  modalTitle: { color: colors.text, fontSize: 17, fontWeight: '900' },
  modalClose: { width: 34, height: 34, borderRadius: 9, alignItems: 'center', justifyContent: 'center', backgroundColor: '#F1F3F4' },
  modalDescription: { color: colors.textSecondary, fontSize: 12, lineHeight: 18 },
  modalActions: { flexDirection: 'row', justifyContent: 'flex-end', gap: 9, marginTop: 3 },
  receiptCard: { width: '100%', maxWidth: 560, maxHeight: '92%', padding: 18, gap: 12, borderRadius: 18, backgroundColor: colors.white },
  receiptContent: { gap: 9, padding: 5 },
  receiptBrand: { color: colors.brand, fontSize: 25, fontWeight: '900', letterSpacing: 2, textAlign: 'center' },
  receiptTitle: { color: colors.text, fontSize: 14, fontWeight: '900', textAlign: 'center' },
  receiptMeta: { color: colors.textSecondary, fontSize: 11, textAlign: 'center' },
  receiptDivider: { height: 1, backgroundColor: colors.borderWarm, marginVertical: 5 },
  receiptLine: { flexDirection: 'row', justifyContent: 'space-between', gap: 12 },
  receiptLineCopy: { flex: 1, gap: 4 },
  receiptLineName: { color: colors.text, fontSize: 12, fontWeight: '700' },
  receiptLineTotal: { color: colors.text, fontSize: 12, fontWeight: '800' },
  receiptTotalRow: { paddingTop: 8, borderTopWidth: 1, borderTopColor: colors.borderWarm, flexDirection: 'row', justifyContent: 'space-between' },
  receiptTotalLabel: { color: colors.text, fontSize: 13, fontWeight: '900' },
  receiptTotalValue: { color: colors.brandDark, fontSize: 16, fontWeight: '900' },
  receiptSuccess: { marginTop: 5, color: colors.brandDark, fontSize: 11, fontWeight: '900', textAlign: 'center' },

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

  promotionSuggestions: {
    gap: spacing.sm,
    marginTop: spacing.sm,
  },

  promotionSuggestion: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
    padding: spacing.sm,
    borderRadius: radius.md,
    backgroundColor: colors.surface,
  },

  promotionSuggestionCopy: {
    flex: 1,
    gap: 3,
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
