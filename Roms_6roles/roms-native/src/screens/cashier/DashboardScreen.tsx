
import React, { useMemo, useState } from 'react'
import {
  Modal,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native'

import {
  ArrowRight,
  Banknote,
  Clock3,
  ClipboardList,
  Menu,
  RefreshCw,
  Search,
  TrendingUp,
  Wallet,
} from 'lucide-react-native'

import { useNavigation } from '@react-navigation/native'
import { useQuery } from '@tanstack/react-query'

import AppScreen from '@/components/layout/AppScreen'
import AppHeader from '@/components/layout/AppHeader'
import CashierSidebar from '@/components/cashier/CashierSidebar'

import AppButton from '@/components/common/AppButton'
import AppInput from '@/components/common/AppInput'
import EmptyState from '@/components/common/EmptyState'
import ErrorState from '@/components/common/ErrorState'
import Loading from '@/components/common/Loading'

import { colors, radius, spacing } from '@/theme'
import { orderService } from '@/services/modules/orderService'
import { ROUTES } from '@/constants/routes'
import { useCashierLocale } from '@/contexts/CashierLocaleContext'

import type { Order } from '@/types/order.types'

/* =========================================================
 * CONSTANTS
 * ========================================================= */

const DESKTOP_BREAKPOINT = 900
const SIDEBAR_WIDTH = 260

/* =========================================================
 * HELPERS
 * ========================================================= */

const formatCurrency = (value: number): string =>
  `${new Intl.NumberFormat('vi-VN').format(
    Math.round(Number(value) || 0),
  )} đ`

const formatShortCurrency = (value: number): string => {
  const amount = Number(value) || 0

  if (amount >= 1_000_000) {
    return `${(amount / 1_000_000).toFixed(
      amount % 1_000_000 === 0 ? 0 : 1,
    )}M`
  }

  if (amount >= 1_000) {
    return `${Math.round(amount / 1_000)}K`
  }

  return `${Math.round(amount)}`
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

  return order.orderCode || `Đơn ${String(order.id).slice(0, 8)}`
}

const getOrderLabel = (order: Order): string =>
  order.orderCode || String(order.id).slice(0, 8)

const getElapsedLabel = (
  createdAt: string,
  isEnglish: boolean,
): string => {
  const timestamp = new Date(createdAt).getTime()

  if (!Number.isFinite(timestamp)) {
    return '—'
  }

  const minutes = Math.max(
    0,
    Math.floor((Date.now() - timestamp) / 60_000),
  )

  if (minutes < 1) {
    return isEnglish ? 'Just now' : 'Vừa xong'
  }

  if (minutes < 60) {
    return isEnglish
      ? `${minutes} min ago`
      : `${minutes} phút trước`
  }

  const hours = Math.floor(minutes / 60)
  const remainingMinutes = minutes % 60

  if (remainingMinutes === 0) {
    return isEnglish
      ? `${hours} hours ago`
      : `${hours} giờ trước`
  }

  return isEnglish
    ? `${hours}h ${remainingMinutes}m ago`
    : `${hours} giờ ${remainingMinutes} phút trước`
}

/* =========================================================
 * COMPONENTS
 * ========================================================= */

function SummaryCard({
  title,
  value,
  description,
  icon,
  accentColor,
}: {
  title: string
  value: string
  description: string
  icon: React.ReactNode
  accentColor: string
}) {
  return (
    <View style={styles.summaryCard}>
      <View style={styles.summaryIconWrapper}>
        <View
          style={[
            styles.summaryIcon,
            { backgroundColor: `${accentColor}15` },
          ]}
        >
          {icon}
        </View>
      </View>

      <Text style={styles.summaryTitle}>{title}</Text>

      <Text style={styles.summaryValue} numberOfLines={1}>
        {value}
      </Text>

      <Text style={styles.summaryDescription}>
        {description}
      </Text>
    </View>
  )
}

function SectionHeader({
  title,
  trailing,
}: {
  title: string
  trailing?: React.ReactNode
}) {
  return (
    <View style={styles.sectionHeader}>
      <Text style={styles.sectionTitle}>{title}</Text>
      {trailing}
    </View>
  )
}

/* =========================================================
 * SCREEN
 * ========================================================= */

export default function DashboardScreen() {
  const navigation = useNavigation<any>()
  const { width } = useWindowDimensions()

  const { t, isEnglish } = useCashierLocale()

  const isDesktop = width >= DESKTOP_BREAKPOINT

  const [searchQuery, setSearchQuery] = useState('')
  const [drawerVisible, setDrawerVisible] = useState(false)

  /* ---------------------------------------------------------
   * API
   * --------------------------------------------------------- */

  const pendingOrdersQuery = useQuery({
    queryKey: ['cashier', 'pending-payment'],
    queryFn: orderService.getPendingPayment,
    refetchInterval: 30_000,
  })

  // Ensure API data is always an array.
  const pendingOrders: Order[] = Array.isArray(
    pendingOrdersQuery.data,
  )
    ? pendingOrdersQuery.data
    : []

  /* ---------------------------------------------------------
   * FILTER ORDERS
   * --------------------------------------------------------- */

  const filteredOrders = useMemo(() => {
    const keyword = searchQuery.trim().toLowerCase()

    if (!keyword) {
      return pendingOrders
    }

    return pendingOrders.filter((order) => {
      const searchable = [
        order.id,
        order.orderCode ?? '',
        getTableLabel(order),
      ]
        .join(' ')
        .toLowerCase()

      return searchable.includes(keyword)
    })
  }, [pendingOrders, searchQuery])

  /* ---------------------------------------------------------
   * SUMMARY
   * --------------------------------------------------------- */

  const totalPendingAmount = useMemo(
    () =>
      pendingOrders.reduce(
        (sum, order) =>
          sum + (Number(order.totalAmount) || 0),
        0,
      ),
    [pendingOrders],
  )

  const totalPendingItems = useMemo(
    () =>
      pendingOrders.reduce((sum, order) => {
        const items = Array.isArray(order.items)
          ? order.items
          : []

        const itemCount = items.reduce(
          (itemSum, item) =>
            itemSum + (Number(item.quantity) || 0),
          0,
        )

        return sum + itemCount
      }, 0),
    [pendingOrders],
  )

  /* ---------------------------------------------------------
   * ACTIONS
   * --------------------------------------------------------- */

  const handleOpenCheckout = (order: Order) => {
    navigation.navigate(ROUTES.CASHIER.BILL, {
      orderId: order.id,
    })
  }

  const handleOpenFirstOrder = () => {
    if (pendingOrders.length > 0) {
      handleOpenCheckout(pendingOrders[0])
    }
  }

  const handleRefresh = () => {
    void pendingOrdersQuery.refetch()
  }

  const closeDrawer = () => {
    setDrawerVisible(false)
  }

  /* ---------------------------------------------------------
   * SIDEBAR NAVIGATION
   * --------------------------------------------------------- */

  const handleSidebarNavigate = (key: string) => {
    closeDrawer()

    switch (key) {
      case 'dashboard':
        navigation.navigate('Home')
        break

      case 'tables':
        navigation.navigate(ROUTES.CASHIER.TABLE_STATUS)
        break

      case 'checkout':
        navigation.navigate(ROUTES.CASHIER.BILL)
        break

      case 'revenue':
        navigation.navigate(ROUTES.CASHIER.REVENUE_AUDIT)
        break

      case 'end-of-day':
        navigation.navigate(ROUTES.CASHIER.END_OF_DAY)
        break

      default:
        break
    }
  }

  /* ---------------------------------------------------------
   * HEADER ACTIONS
   * --------------------------------------------------------- */

  const headerActions = (
    <View style={styles.headerActions}>
      {!isDesktop && (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('Mở menu', 'Open menu')}
          onPress={() => setDrawerVisible(true)}
          style={styles.headerIconButton}
        >
          <Menu size={19} color={colors.text} />
        </Pressable>
      )}

      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t('Làm mới', 'Refresh')}
        onPress={handleRefresh}
        style={styles.headerIconButton}
      >
        <RefreshCw
          size={18}
          color={
            pendingOrdersQuery.isRefetching
              ? colors.brand
              : colors.textSecondary
          }
        />
      </Pressable>
    </View>
  )

  /* ---------------------------------------------------------
   * PAGE CONTENT
   * --------------------------------------------------------- */

  const renderPageContent = () => {
    if (pendingOrdersQuery.isLoading) {
      return (
        <Loading
          label={t(
            'Đang tải dữ liệu thu ngân...',
            'Loading cashier data...',
          )}
        />
      )
    }

    if (pendingOrdersQuery.isError) {
      return (
        <ErrorState
          title={t(
            'Không thể tải dữ liệu',
            'Unable to load data',
          )}
          message={t(
            'Vui lòng kiểm tra kết nối và thử lại.',
            'Please check your connection and try again.',
          )}
          retryLabel={t('Thử lại', 'Retry')}
          onRetry={handleRefresh}
        />
      )
    }

    return (
      <>
        {/* WELCOME */}

        <View style={styles.welcomeCard}>
          <View style={styles.welcomeContent}>
            <Text style={styles.welcomeEyebrow}>
              {t('KHU VỰC THU NGÂN', 'CASHIER WORKSPACE')}
            </Text>

            <Text style={styles.welcomeTitle}>
              {t('Xin chào, Thu ngân!', 'Welcome, Cashier!')}
            </Text>

            <Text style={styles.welcomeDescription}>
              {t(
                'Theo dõi các đơn hàng đang chờ và xử lý thanh toán tại đây.',
                'Review pending orders and process customer payments here.',
              )}
            </Text>

            <AppButton
              label={t('Mở thanh toán', 'Open checkout')}
              size="md"
              onPress={handleOpenFirstOrder}
              disabled={pendingOrders.length === 0}
              rightIcon={
                <ArrowRight size={17} color={colors.white} />
              }
            />
          </View>

          <View style={styles.welcomeIcon}>
            <Wallet
              size={42}
              color={colors.white}
              strokeWidth={1.6}
            />
          </View>
        </View>

        {/* SUMMARY */}

        <View style={styles.summaryGrid}>
          <SummaryCard
            title={t('Đơn chờ thanh toán', 'Pending orders')}
            value={String(pendingOrders.length)}
            description={t(
              'Đơn cần xử lý',
              'Orders awaiting payment',
            )}
            icon={
              <ClipboardList size={20} color={colors.brand} />
            }
            accentColor={colors.brand}
          />

          <SummaryCard
            title={t('Tổng tiền chờ', 'Pending amount')}
            value={formatShortCurrency(totalPendingAmount)}
            description={t(
              'Giá trị các đơn chưa thanh toán',
              'Total unpaid order value',
            )}
            icon={
              <Banknote size={20} color={colors.success} />
            }
            accentColor={colors.success}
          />

          <SummaryCard
            title={t('Tổng số món', 'Total items')}
            value={String(totalPendingItems)}
            description={t(
              'Món trong các đơn chờ',
              'Items in pending orders',
            )}
            icon={
              <TrendingUp size={20} color={colors.info} />
            }
            accentColor={colors.info}
          />
        </View>

        {/* PENDING ORDERS */}

        <View style={styles.section}>
          <SectionHeader
            title={t(
              'Đơn hàng chờ thanh toán',
              'Pending payments',
            )}
            trailing={
              <View style={styles.countBadge}>
                <Text style={styles.countBadgeText}>
                  {pendingOrders.length}
                </Text>
              </View>
            }
          />

          <AppInput
            value={searchQuery}
            onChangeText={setSearchQuery}
            placeholder={t(
              'Tìm theo mã đơn hoặc tên bàn...',
              'Search by order code or table...',
            )}
            leftElement={
              <Search size={17} color={colors.textMuted} />
            }
            containerStyle={styles.searchInput}
          />

          {filteredOrders.length === 0 ? (
            <EmptyState
              title={
                searchQuery
                  ? t(
                      'Không tìm thấy đơn hàng',
                      'No matching orders',
                    )
                  : t(
                      'Không có đơn chờ',
                      'No pending orders',
                    )
              }
              description={
                searchQuery
                  ? t(
                      'Thử tìm bằng mã đơn hoặc tên bàn khác.',
                      'Try another order code or table name.',
                    )
                  : t(
                      'Hiện tại tất cả đơn hàng đã được thanh toán.',
                      'All current orders have been paid.',
                    )
              }
              icon={
                <ClipboardList
                  size={28}
                  color={colors.brand}
                />
              }
            />
          ) : (
            <View style={styles.orderList}>
              {filteredOrders.map((order) => (
                <Pressable
                  key={order.id}
                  onPress={() => handleOpenCheckout(order)}
                  style={({ pressed }) => [
                    styles.orderCard,
                    pressed && styles.orderCardPressed,
                  ]}
                >
                  <View style={styles.orderCardTop}>
                    <View style={styles.orderIcon}>
                      <ClipboardList
                        size={19}
                        color={colors.brand}
                      />
                    </View>

                    <View style={styles.orderInfo}>
                      <Text
                        style={styles.orderTable}
                        numberOfLines={1}
                      >
                        {getTableLabel(order)}
                      </Text>

                      <Text style={styles.orderCode}>
                        #{getOrderLabel(order)}
                      </Text>
                    </View>

                    <View style={styles.pendingBadge}>
                      <Text style={styles.pendingBadgeText}>
                        {t('Chờ thanh toán', 'Pending')}
                      </Text>
                    </View>
                  </View>

                  <View style={styles.orderDivider} />

                  <View style={styles.orderCardBottom}>
                    <View style={styles.orderMeta}>
                      <Clock3
                        size={13}
                        color={colors.textMuted}
                      />

                      <Text style={styles.orderMetaText}>
                        {getElapsedLabel(
                          order.createdAt,
                          isEnglish,
                        )}
                      </Text>
                    </View>

                    <View style={styles.orderAmountGroup}>
                      <Text style={styles.orderAmount}>
                        {formatCurrency(order.totalAmount)}
                      </Text>

                      <ArrowRight
                        size={17}
                        color={colors.brand}
                      />
                    </View>
                  </View>
                </Pressable>
              ))}
            </View>
          )}
        </View>

        {/* QUICK ACTION */}

        <View style={styles.quickActionCard}>
          <View style={styles.quickActionIcon}>
            <Banknote size={22} color={colors.brand} />
          </View>

          <View style={styles.quickActionContent}>
            <Text style={styles.quickActionTitle}>
              {t(
                'Thanh toán đơn hàng',
                'Process payment',
              )}
            </Text>

            <Text style={styles.quickActionDescription}>
              {t(
                'Chọn đơn hàng để xem chi tiết và xác nhận thanh toán.',
                'Select an order to review details and confirm payment.',
              )}
            </Text>
          </View>
        </View>
      </>
    )
  }

  /* ---------------------------------------------------------
   * RENDER
   * --------------------------------------------------------- */

  return (
    <View style={styles.root}>
      {/* DESKTOP SIDEBAR */}

      {isDesktop && (
        <View style={styles.desktopSidebar}>
          <CashierSidebar
            activeKey="dashboard"
            onNavigate={handleSidebarNavigate}
          />
        </View>
      )}

      {/* MAIN CONTENT */}

      <View style={styles.mainContent}>
        <AppScreen
          safeArea
          padding={spacing.base}
          contentStyle={styles.screenContent}
          scrollViewProps={{
            refreshControl: (
              <RefreshControl
                refreshing={pendingOrdersQuery.isRefetching}
                onRefresh={handleRefresh}
                tintColor={colors.brand}
                colors={[colors.brand]}
              />
            ),
          }}
        >
          <AppHeader
            title={t(
              'Tổng quan thu ngân',
              'Cashier Dashboard',
            )}
            subtitle={t(
              'Quản lý đơn hàng và thanh toán',
              'Manage orders and customer payments',
            )}
            eyebrow="CASHIER POS"
            rightActions={headerActions}
          />

          {renderPageContent()}
        </AppScreen>
      </View>

      {/* MOBILE / TABLET DRAWER */}

      {!isDesktop && (
        <Modal
          visible={drawerVisible}
          transparent
          animationType="fade"
          statusBarTranslucent
          onRequestClose={closeDrawer}
        >
          <View style={styles.drawerOverlay}>
            <Pressable
              style={styles.drawerBackdrop}
              onPress={closeDrawer}
            />

            <View style={styles.drawerContainer}>
              <CashierSidebar
                activeKey="dashboard"
                onNavigate={handleSidebarNavigate}
                onClose={closeDrawer}
                showCloseButton
              />
            </View>
          </View>
        </Modal>
      )}
    </View>
  )
}

/* =========================================================
 * STYLES
 * ========================================================= */

const styles = StyleSheet.create({
  root: {
    flex: 1,
    flexDirection: 'row',
    backgroundColor: '#F8FAFC',
  },

  desktopSidebar: {
    width: SIDEBAR_WIDTH,
    height: '100%',
    backgroundColor: '#111827',
  },

  mainContent: {
    flex: 1,
    minWidth: 0,
    backgroundColor: '#F8FAFC',
  },

  screenContent: {
    gap: spacing.lg,
    paddingBottom: spacing['2xl'],
  },

  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },

  headerIconButton: {
    width: 42,
    height: 42,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.base,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.borderWarm,
  },

  /* WELCOME */

  welcomeCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
    padding: spacing.lg,
    borderRadius: radius['2xl'],
    backgroundColor: '#111827',
    overflow: 'hidden',
  },

  welcomeContent: {
    flex: 1,
    gap: spacing.sm,
  },

  welcomeEyebrow: {
    color: '#FDBA74',
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 1.2,
  },

  welcomeTitle: {
    color: colors.white,
    fontSize: 21,
    fontWeight: '900',
  },

  welcomeDescription: {
    color: '#D6D3D1',
    fontSize: 12,
    lineHeight: 19,
    marginBottom: spacing.sm,
  },

  welcomeIcon: {
    width: 72,
    height: 72,
    borderRadius: radius.xl,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFFFFF18',
  },

  /* SUMMARY */

  summaryGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },

  summaryCard: {
    flex: 1,
    minWidth: 145,
    padding: spacing.base,
    gap: 6,
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: colors.borderWarm,
    backgroundColor: colors.surface,
  },

  summaryIconWrapper: {
    flexDirection: 'row',
    justifyContent: 'flex-start',
  },

  summaryIcon: {
    width: 40,
    height: 40,
    borderRadius: radius.lg,
    alignItems: 'center',
    justifyContent: 'center',
  },

  summaryTitle: {
    color: colors.textSecondary,
    fontSize: 12,
    fontWeight: '600',
    marginTop: 4,
  },

  summaryValue: {
    color: colors.foreground,
    fontSize: 23,
    fontWeight: '900',
  },

  summaryDescription: {
    color: colors.textMuted,
    fontSize: 10,
  },

  /* SECTION */

  section: {
    gap: spacing.md,
  },

  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },

  sectionTitle: {
    flex: 1,
    color: colors.text,
    fontSize: 16,
    fontWeight: '800',
  },

  countBadge: {
    minWidth: 25,
    height: 25,
    paddingHorizontal: 7,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.full,
    backgroundColor: colors.dangerSoft,
  },

  countBadgeText: {
    color: colors.danger,
    fontSize: 11,
    fontWeight: '900',
  },

  searchInput: {
    width: '100%',
  },

  /* ORDER LIST */

  orderList: {
    gap: spacing.sm,
  },

  orderCard: {
    padding: spacing.base,
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: colors.borderWarm,
    backgroundColor: colors.surface,
    gap: spacing.md,
  },

  orderCardPressed: {
    backgroundColor: colors.surfaceSecondary,
    borderColor: colors.brand,
  },

  orderCardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },

  orderIcon: {
    width: 42,
    height: 42,
    borderRadius: radius.lg,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.brandSoft,
  },

  orderInfo: {
    flex: 1,
    minWidth: 0,
    gap: 4,
  },

  orderTable: {
    color: colors.text,
    fontSize: 14,
    fontWeight: '800',
  },

  orderCode: {
    color: colors.textMuted,
    fontSize: 10,
  },

  pendingBadge: {
    paddingHorizontal: 9,
    paddingVertical: 6,
    borderRadius: radius.full,
    backgroundColor: colors.warningSoft,
  },

  pendingBadgeText: {
    color: colors.warningDark,
    fontSize: 9,
    fontWeight: '800',
  },

  orderDivider: {
    height: 1,
    backgroundColor: colors.surfaceMuted,
  },

  orderCardBottom: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },

  orderMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },

  orderMetaText: {
    color: colors.textMuted,
    fontSize: 10,
  },

  orderAmountGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },

  orderAmount: {
    color: colors.brand,
    fontSize: 14,
    fontWeight: '900',
  },

  /* QUICK ACTION */

  quickActionCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.base,
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: colors.borderWarm,
    backgroundColor: colors.surface,
  },

  quickActionIcon: {
    width: 44,
    height: 44,
    borderRadius: radius.lg,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.brandSoft,
  },

  quickActionContent: {
    flex: 1,
    gap: 4,
  },

  quickActionTitle: {
    color: colors.text,
    fontSize: 13,
    fontWeight: '800',
  },

  quickActionDescription: {
    color: colors.textSecondary,
    fontSize: 11,
    lineHeight: 17,
  },

  /* DRAWER */

  drawerOverlay: {
    flex: 1,
    flexDirection: 'row',
    backgroundColor: '#00000066',
  },

  drawerBackdrop: {
    ...StyleSheet.absoluteFill,
  },

  drawerContainer: {
    width: 280,
    maxWidth: '85%',
    height: '100%',
    backgroundColor: '#111827',
  },
})
