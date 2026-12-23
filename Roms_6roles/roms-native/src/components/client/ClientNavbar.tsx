
import React, { useMemo, useState } from 'react'
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  useWindowDimensions,
} from 'react-native'
import { useQuery, useQueryClient } from '@tanstack/react-query'

import { useSafeAreaInsets } from 'react-native-safe-area-context'

import {
  Bell,
  ChefHat,
  Search,
  ShoppingBag,
  Globe,
  CalendarDays,
  UserRound,
  LogOut,
  Menu,
  X,
} from 'lucide-react-native'

import { useAuth } from '@/hooks/useAuth'
import { useSocketMultiple } from '@/hooks/useSocket'
import { reservationService } from '@/services/modules/reservationService'
import { useCartStore } from '@/stores/cartStore'
import { useNotificationStore } from '@/stores/notificationStore'
import { useClientLocale } from '@/contexts/ClientLocaleContext'
import { ROUTES } from '@/constants/routes'
import { formatCustomerUSD } from '@/utils/formatCustomerUSD'

interface ClientNavbarProps {
  navigation: any
}

const COLORS = {
  orange: '#F97316',
  dark: '#292524',
  text: '#44403C',
  muted: '#78716C',
  white: '#FFFFFF',
  border: '#E7E5E4',
  lightOrange: '#FFF7ED',
  red: '#DC2626',
  lightRed: '#FEF2F2',
}

const MENU_WIDTH = 250

export default function ClientNavbar({
  navigation,
}: ClientNavbarProps) {
  const { width } = useWindowDimensions()
  const insets = useSafeAreaInsets()

  const { user, logout } = useAuth()
  const { locale, toggleLocale, t } = useClientLocale()

  const cartItems = useCartStore((state) => state.items)

  const cartQuantity = cartItems.reduce(
    (total, item) => total + item.quantity,
    0,
  )

  const [isSearchOpen, setIsSearchOpen] = useState(false)
  const [searchTerm, setSearchTerm] = useState('')

  const [isNotifOpen, setIsNotifOpen] = useState(false)
  const [liveToast, setLiveToast] = useState<{
    titleVi: string
    titleEn: string
    messageVi: string
    messageEn: string
    reservationId?: string
    orderId?: string
  } | null>(null)
  const [isAccountMenuOpen, setIsAccountMenuOpen] = useState(false)
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false)
  const [isLoggingOut, setIsLoggingOut] = useState(false)
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false)

  const queryClient = useQueryClient()
  const { notifications: liveNotifications, unreadCount, addNotification, markAllAsRead } =
    useNotificationStore()

  const notifQuery = useQuery({
    queryKey: ['customer', 'notifications'],
    queryFn: reservationService.getMyNotifications,
    enabled: Boolean(user),
    refetchInterval: 15000,
  })

  useSocketMultiple([
    {
      name: 'reservation:updated',
      handler: (payload: any) => {
        if (payload?.customerId && user?.id && payload.customerId !== user.id) {
          return
        }
        void queryClient.invalidateQueries({ queryKey: ['customer', 'notifications'] })
        void queryClient.invalidateQueries({ queryKey: ['my-reservations'] })
        if (payload?.reservationId) {
          void queryClient.invalidateQueries({ queryKey: ['reservation', payload.reservationId] })
          void queryClient.invalidateQueries({ queryKey: ['reservation-detail', payload.reservationId] })
        }

        const code = payload?.reservationId
          ? `#${String(payload.reservationId).slice(0, 8).toUpperCase()}`
          : ''
        if (payload?.rejectionReason) {
          const titleVi = 'Đặt bàn bị từ chối'
          const titleEn = 'Reservation Rejected'
          const messageVi = `Yêu cầu đặt bàn ${code} đã bị từ chối. Lý do: ${payload.rejectionReason}`
          const messageEn = `Reservation ${code} was rejected. Reason: ${payload.rejectionReason}`
          addNotification({
            type: 'RESERVATION_REJECTED',
            title: t(titleVi, titleEn),
            message: t(messageVi, messageEn),
            titleVi,
            titleEn,
            messageVi,
            messageEn,
            reservationId: payload.reservationId,
          })
          setLiveToast({ titleVi, titleEn, messageVi, messageEn, reservationId: payload.reservationId })
        } else if (payload?.depositStatus === 'PAID') {
          const titleVi = 'Đặt cọc đã xác nhận'
          const titleEn = 'Deposit Confirmed'
          const messageVi = `Tiền đặt cọc cho đặt bàn ${code} đã được xác nhận thành công.`
          const messageEn = `Deposit payment for reservation ${code} is confirmed.`
          addNotification({
            type: 'RESERVATION_PAID',
            title: t(titleVi, titleEn),
            message: t(messageVi, messageEn),
            titleVi,
            titleEn,
            messageVi,
            messageEn,
            reservationId: payload.reservationId,
          })
          setLiveToast({ titleVi, titleEn, messageVi, messageEn, reservationId: payload.reservationId })
        } else if (payload?.status === 'CONFIRMED') {
          const timeVi = payload.reservationTime
            ? new Date(payload.reservationTime).toLocaleString('vi-VN')
            : ''
          const timeEn = payload.reservationTime
            ? new Date(payload.reservationTime).toLocaleString('en-US')
            : ''
          const tableVi = payload.tableNumber
            ? `Bàn ${payload.tableNumber}`
            : 'Nhà hàng sẽ xếp bàn phù hợp'
          const tableEn = payload.tableNumber
            ? `Table ${payload.tableNumber}`
            : 'Table assignment pending'
          const preOrderVi = payload.hasPreOrder ? 'Có món đặt trước' : 'Không đặt món trước'
          const preOrderEn = payload.hasPreOrder ? 'Includes pre-ordered dishes' : 'No pre-order'
          const depAmt = Number(payload.depositAmount ?? 0)
          const depositGuideVi =
            depAmt > 0
              ? `Vui lòng mở Đặt bàn của tôi -> Tiến hành đặt cọc (${formatCustomerUSD(depAmt)}).`
              : 'Sẵn sàng đón tiếp bạn tại ROMS.'
          const depositGuideEn =
            depAmt > 0
              ? `Open My Reservations -> Proceed to Deposit (${formatCustomerUSD(depAmt)}).`
              : 'Ready to welcome you at ROMS.'
          const titleVi = 'Đặt bàn đã được duyệt'
          const titleEn = 'Reservation Approved'
          const messageVi = `${code}${timeVi ? ` (${timeVi})` : ''} · ${tableVi} · ${preOrderVi}. ${depositGuideVi}`
          const messageEn = `${code}${timeEn ? ` (${timeEn})` : ''} · ${tableEn} · ${preOrderEn}. ${depositGuideEn}`
          addNotification({
            type: 'RESERVATION_CONFIRMED',
            title: t(titleVi, titleEn),
            message: t(messageVi, messageEn),
            titleVi,
            titleEn,
            messageVi,
            messageEn,
            reservationId: payload.reservationId,
          })
          setLiveToast({ titleVi, titleEn, messageVi, messageEn, reservationId: payload.reservationId })
        }
      },
    },
    {
      name: 'order:ready',
      handler: (payload: any) => {
        void queryClient.invalidateQueries({ queryKey: ['customer', 'notifications'] })
        if (payload?.dishName) {
          const titleVi = 'Món ăn đã sẵn sàng'
          const titleEn = 'Dish Ready'
          const messageVi = `${payload.quantity ?? 1}× ${payload.dishName} đã nấu xong!`
          const messageEn = `${payload.quantity ?? 1}× ${payload.dishName} is ready!`
          addNotification({
            type: 'ORDER_READY',
            title: t(titleVi, titleEn),
            message: t(messageVi, messageEn),
            titleVi,
            titleEn,
            messageVi,
            messageEn,
            orderId: payload.orderId,
          })
        }
      },
    },
    {
      name: 'bill:paid',
      handler: (payload: any) => {
        const customerIds = Array.isArray(payload?.customerIds) ? payload.customerIds : []
        if (customerIds.length > 0 && user?.id && !customerIds.includes(user.id)) {
          return
        }
        void queryClient.invalidateQueries({ queryKey: ['customer', 'notifications'] })
        void queryClient.invalidateQueries({ queryKey: ['customer-active-orders'] })
        void queryClient.invalidateQueries({ queryKey: ['customer-tables'] })
        const titleVi = 'Thanh toán hóa đơn thành công'
        const titleEn = 'Payment Confirmed'
        const tablePartVi = payload?.tableNumber ? `Bàn ${payload.tableNumber}` : 'bàn của bạn'
        const tablePartEn = payload?.tableNumber ? `Table ${payload.tableNumber}` : 'your table'
        const amountStr = payload?.finalAmount ? ` (${formatCustomerUSD(Number(payload.finalAmount))})` : ''
        const billCode = payload?.billCode ? ` ${payload.billCode}` : ''
        const messageVi = `Hóa đơn${billCode} cho ${tablePartVi}${amountStr} đã được thu ngân xác nhận thanh toán thành công. Cảm ơn quý khách!`
        const messageEn = `Bill${billCode} for ${tablePartEn}${amountStr} has been confirmed paid by the cashier. Thank you!`
        addNotification({
          type: 'BILL_PAID',
          title: t(titleVi, titleEn),
          message: t(messageVi, messageEn),
          titleVi,
          titleEn,
          messageVi,
          messageEn,
          tableId: payload?.tableId,
        })
        setLiveToast({ titleVi, titleEn, messageVi, messageEn })
      },
    },
    {
      name: 'connect',
      handler: () => {
        if (user) {
          void queryClient.invalidateQueries({ queryKey: ['customer', 'notifications'] })
        }
      },
    },
  ])

  const mergedNotifications = useMemo(() => {
    const serverRows = (notifQuery.data ?? [])
      .filter((row) =>
        [
          'RESERVATION_CONFIRMED',
          'RESERVATION_REJECTED',
          'RESERVATION_DEPOSIT_CONFIRMED',
          'WAITER_ALERT_ACKNOWLEDGED',
          'CUSTOMER_PAYMENT_NOTIFIED',
        ].includes(row.action),
      )
      .map((row) => {
        const val = (row.newValues ?? {}) as Record<string, unknown>
        const code = row.entityId ? `#${row.entityId.slice(0, 8).toUpperCase()}` : ''
        if (row.action === 'RESERVATION_REJECTED') {
          return {
            id: `srv-${row.id}`,
            title: t('Đặt bàn bị từ chối', 'Reservation Rejected'),
            message: t(
              `Đặt bàn ${code} bị từ chối. Lý do: ${String(val.reason ?? '')}`,
              `Reservation ${code} rejected. Reason: ${String(val.reason ?? '')}`,
            ),
            createdAt: row.createdAt,
            reservationId: row.entityId ?? undefined,
            tone: 'red' as const,
          }
        }
        if (row.action === 'RESERVATION_DEPOSIT_CONFIRMED') {
          return {
            id: `srv-${row.id}`,
            title: t('Đặt cọc đã xác nhận', 'Deposit Confirmed'),
            message: t(
              `Đặt bàn ${code} đã xác nhận thanh toán cọc ${val.amount ? formatCustomerUSD(Number(val.amount)) : ''}.`,
              `Deposit confirmed for ${code}.`,
            ),
            createdAt: row.createdAt,
            reservationId: row.entityId ?? undefined,
            tone: 'green' as const,
          }
        }
        if (row.action === 'WAITER_ALERT_ACKNOWLEDGED') {
          return {
            id: `srv-${row.id}`,
            title: t('Nhân viên phục vụ đã tiếp nhận', 'Waiter Acknowledged'),
            message: t('Nhân viên đã tiếp nhận yêu cầu hỗ trợ bàn của bạn.', 'A waiter acknowledged your request.'),
            createdAt: row.createdAt,
            tone: 'orange' as const,
          }
        }
        if (row.action === 'CUSTOMER_PAYMENT_NOTIFIED') {
          const billCode = typeof val.billCode === 'string' ? ` ${val.billCode}` : ''
          const tableStr = typeof val.tableNumber === 'string' ? val.tableNumber : ''
          const amountNum = Number(val.finalAmount ?? 0)
          const amountPart = Number.isFinite(amountNum) && amountNum > 0 ? ` (${formatCustomerUSD(amountNum)})` : ''
          return {
            id: `srv-${row.id}`,
            title: t('Thanh toán hóa đơn thành công', 'Payment Confirmed'),
            message: t(
              `Hóa đơn${billCode}${tableStr ? ` tại Bàn ${tableStr}` : ''}${amountPart} đã được thu ngân xác nhận thanh toán thành công.`,
              `Bill${billCode}${tableStr ? ` for Table ${tableStr}` : ''}${amountPart} was confirmed paid by the cashier.`,
            ),
            createdAt: row.createdAt,
            tone: 'green' as const,
          }
        }
        const depAmt = Number(val.depositAmount ?? 0)
        const timeStr =
          typeof val.reservationTime === 'string'
            ? new Date(val.reservationTime).toLocaleString(locale === 'vi' ? 'vi-VN' : 'en-US')
            : ''
        return {
          id: `srv-${row.id}`,
          title: t('Đặt bàn đã được xác nhận', 'Reservation Confirmed'),
          message: `${code}${timeStr ? ` (${timeStr})` : ''}${depAmt > 0 ? t(` · Cần đặt cọc ${formatCustomerUSD(depAmt)}`, ` · Deposit ${formatCustomerUSD(depAmt)} required`) : ''}`,
          createdAt: row.createdAt,
          reservationId: row.entityId ?? undefined,
          tone: 'green' as const,
        }
      })

    const liveMapped = liveNotifications.map((n) => ({
      id: n.id,
      title: locale === 'vi' ? (n.titleVi ?? n.title) : (n.titleEn ?? n.title),
      message: locale === 'vi' ? (n.messageVi ?? n.message) : (n.messageEn ?? n.message),
      createdAt: n.timestamp instanceof Date ? n.timestamp.toISOString() : String(n.timestamp),
      reservationId: n.reservationId,
      tone: (n.type === 'RESERVATION_REJECTED' ? 'red' : n.type === 'RESERVATION_CONFIRMED' || n.type === 'RESERVATION_PAID' || n.type === 'BILL_PAID' ? 'green' : 'orange') as 'red' | 'green' | 'orange',
    }))

    return [...liveMapped, ...serverRows].slice(0, 20)
  }, [liveNotifications, locale, notifQuery.data, t])

  const isMobile = width < 768
  const isCompact = width < 900

  // Safe area cho iPhone có Dynamic Island / notch
  const safeTop = isMobile ? insets.top : 0

  const navigate = (screen: string, params?: object) => {
    navigation.navigate(screen, params)
  }

  const navItems = [
    {
      label: t('Trang chủ', 'Home'),
      screen: 'Home',
    },
    {
      label: t('Thực đơn', 'Menu'),
      screen: ROUTES.CLIENT.MENU,
    },
    {
      label: t('Đặt bàn', 'Reservation'),
      screen: ROUTES.RESERVATION,
    },
    {
      label: t('Đơn tại bàn', 'My Order'),
      screen: ROUTES.CLIENT.ORDER_STATUS,
    },
    {
      label: t('Giới thiệu', 'About'),
      screen: 'About',
    },
  ]

  const openAccountMenu = () => {
    if (!user) return
    setIsAccountMenuOpen(true)
  }

  const openReservations = () => {
    setIsAccountMenuOpen(false)
    navigate('MyReservations')
  }

  const openProfile = () => {
    setIsAccountMenuOpen(false)
    navigate('CustomerProfile')
  }

  const handleLogout = () => {
    setIsAccountMenuOpen(false)
    setShowLogoutConfirm(true)
  }

  const handleConfirmLogout = async () => {
    if (isLoggingOut) return

    try {
      setIsLoggingOut(true)
      await logout()
      setShowLogoutConfirm(false)
    } catch (error) {
      console.error('Logout error:', error)
    } finally {
      setIsLoggingOut(false)
    }
  }

  const handleSearch = () => {
    const query = searchTerm.trim()

    setIsSearchOpen(false)
    setIsMobileMenuOpen(false)

    if (query) {
      navigate(ROUTES.CLIENT.MENU, {
        search: query,
      })
    } else {
      navigate(ROUTES.CLIENT.MENU)
    }

    setSearchTerm('')
  }

  return (
    <>
      <View
        style={[
          styles.container,
          {
            paddingTop: safeTop,
          },
        ]}
      >
        {/* MAIN HEADER */}
        <View
          style={[
            styles.header,
            isMobile && styles.mobileHeader,
            {
              paddingHorizontal: isMobile
                ? 12
                : isCompact
                  ? 20
                  : 40,
            },
          ]}
        >
          {/* LOGO */}
          <Pressable
            style={styles.brand}
            onPress={() => {
              setIsMobileMenuOpen(false)
              navigate('Home')
            }}
          >
            <View
              style={[
                styles.logoIcon,
                isMobile && styles.mobileLogoIcon,
              ]}
            >
              <ChefHat
                size={isMobile ? 23 : 29}
                color={COLORS.orange}
                strokeWidth={2}
              />
            </View>

            <View>
              <Text
                style={[
                  styles.logoText,
                  isMobile && styles.mobileLogoText,
                ]}
              >
                ROMS
              </Text>

              <Text style={styles.logoSubText}>
                RESTAURANT
              </Text>
            </View>
          </Pressable>

          {/* DESKTOP NAVIGATION */}
          {!isMobile && (
            <View
              style={[
                styles.navigation,
                isCompact && styles.compactNavigation,
              ]}
            >
              {navItems.map((item) => (
                <Pressable
                  key={item.screen}
                  style={styles.navItem}
                  onPress={() => navigate(item.screen)}
                >
                  <Text style={styles.navText}>
                    {item.label}
                  </Text>
                </Pressable>
              ))}
            </View>
          )}

          {/* RIGHT ACTIONS */}
          <View
            style={[
              styles.actions,
              isMobile && styles.mobileActions,
            ]}
          >
            {/* SEARCH - DESKTOP */}
            {!isMobile && (
              <Pressable
                style={styles.iconButton}
                onPress={() =>
                  setIsSearchOpen((prev) => !prev)
                }
                accessibilityLabel="Search"
              >
                <Search
                  size={23}
                  color={COLORS.dark}
                />
              </Pressable>
            )}

            {/* LANGUAGE */}
            <Pressable
              style={[
                styles.languageButton,
                isMobile && styles.mobileLanguageButton,
              ]}
              onPress={toggleLocale}
              accessibilityLabel="Change language"
            >
              <Globe
                size={isMobile ? 15 : 18}
                color={COLORS.orange}
              />

              <Text
                style={[
                  styles.languageText,
                  isMobile && styles.mobileLanguageText,
                  locale === 'en' && styles.activeLanguage,
                ]}
              >
                EN
              </Text>

              <Text style={styles.languageDivider}>
                |
              </Text>

              <Text
                style={[
                  styles.languageText,
                  isMobile && styles.mobileLanguageText,
                  locale === 'vi' && styles.activeLanguage,
                ]}
              >
                VI
              </Text>
            </Pressable>

            {/* NOTIFICATIONS */}
            {user && (
              <Pressable
                style={[
                  styles.iconButton,
                  isMobile && styles.mobileIconButton,
                ]}
                onPress={() => {
                  setIsNotifOpen(true)
                  markAllAsRead()
                }}
                accessibilityLabel={t('Thông báo', 'Notifications')}
              >
                <Bell
                  size={isMobile ? 20 : 22}
                  color={COLORS.dark}
                />
                {unreadCount > 0 && (
                  <View style={styles.cartBadge}>
                    <Text style={styles.cartBadgeText}>
                      {unreadCount > 99 ? '99+' : unreadCount}
                    </Text>
                  </View>
                )}
              </Pressable>
            )}

            {/* CART */}
            <Pressable
              style={[
                styles.iconButton,
                isMobile && styles.mobileIconButton,
              ]}
              onPress={() => navigate(ROUTES.CLIENT.CART)}
              accessibilityLabel="Shopping cart"
            >
              <ShoppingBag
                size={isMobile ? 21 : 23}
                color={COLORS.dark}
              />

              {cartQuantity > 0 && (
                <View style={styles.cartBadge}>
                  <Text style={styles.cartBadgeText}>
                    {cartQuantity > 99 ? '99+' : cartQuantity}
                  </Text>
                </View>
              )}
            </Pressable>

            {/* ACCOUNT */}
            {user && (
              <Pressable
                style={[
                  styles.accountButton,
                  isMobile && styles.mobileAccountButton,
                ]}
                onPress={openAccountMenu}
                accessibilityLabel="My account"
              >
                <Text
                  style={[
                    styles.accountInitial,
                    isMobile && styles.mobileAccountInitial,
                  ]}
                >
                  {user.fullName?.trim()?.charAt(0).toUpperCase() || 'U'}
                </Text>
              </Pressable>
            )}

            {/* MOBILE MENU BUTTON */}
            {isMobile && (
              <Pressable
                style={styles.mobileMenuButton}
                onPress={() => {
                  setIsMobileMenuOpen((prev) => !prev)
                  setIsSearchOpen(false)
                }}
                accessibilityLabel="Toggle navigation menu"
              >
                {isMobileMenuOpen ? (
                  <X size={24} color={COLORS.dark} />
                ) : (
                  <Menu size={24} color={COLORS.dark} />
                )}
              </Pressable>
            )}
          </View>
        </View>

        {/* MOBILE NAVIGATION */}
        {isMobile && isMobileMenuOpen && (
          <View style={styles.mobileNavigation}>
            {navItems.map((item) => (
              <Pressable
                key={item.screen}
                style={styles.mobileNavItem}
                onPress={() => {
                  setIsMobileMenuOpen(false)
                  navigate(item.screen)
                }}
              >
                <Text style={styles.mobileNavText}>
                  {item.label}
                </Text>
              </Pressable>
            ))}

            <View style={styles.mobileNavDivider} />

            <Pressable
              style={styles.mobileSearchButton}
              onPress={() => {
                setIsMobileMenuOpen(false)
                setIsSearchOpen(true)
              }}
            >
              <Search
                size={19}
                color={COLORS.orange}
              />

              <Text style={styles.mobileSearchText}>
                {t('Tìm kiếm món ăn', 'Search dishes')}
              </Text>
            </Pressable>
          </View>
        )}

        {/* SEARCH INPUT */}
        {isSearchOpen && (
          <View style={styles.searchContainer}>
            <View style={styles.searchBox}>
              <Search
                size={19}
                color={COLORS.orange}
              />

              <TextInput
                style={styles.searchInput}
                value={searchTerm}
                onChangeText={setSearchTerm}
                placeholder={t(
                  'Tìm món ăn và danh mục...',
                  'Search dishes and categories...',
                )}
                placeholderTextColor={COLORS.muted}
                returnKeyType="search"
                onSubmitEditing={handleSearch}
              />

              <Pressable onPress={handleSearch}>
                <Text style={styles.searchAction}>
                  {t('Tìm', 'Search')}
                </Text>
              </Pressable>

              <Pressable
                onPress={() => {
                  setIsSearchOpen(false)
                  setSearchTerm('')
                }}
              >
                <Text style={styles.closeSearch}>
                  {t('Đóng', 'Close')}
                </Text>
              </Pressable>
            </View>
          </View>
        )}
      </View>

      {liveToast && (
        <View
          style={{
            backgroundColor: '#171717',
            borderBottomWidth: 1,
            borderBottomColor: '#D95D16',
            paddingHorizontal: 16,
            paddingVertical: 10,
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 10,
          }}
        >
          <Pressable
            style={{ flex: 1 }}
            onPress={() => {
              const resId = liveToast.reservationId
              setLiveToast(null)
              if (resId) navigate('MyReservations')
            }}
          >
            <Text style={{ color: '#F97316', fontSize: 12, fontWeight: '800' }}>
              {t(liveToast.titleVi, liveToast.titleEn)}
            </Text>
            <Text style={{ color: '#FFFFFF', fontSize: 12, marginTop: 2 }}>
              {t(liveToast.messageVi, liveToast.messageEn)}
            </Text>
          </Pressable>
          <Pressable onPress={() => setLiveToast(null)}>
            <X size={16} color="#D4D4D4" />
          </Pressable>
        </View>
      )}

      {/* NOTIFICATIONS MODAL */}
      <Modal
        visible={isNotifOpen}
        transparent
        animationType="fade"
        statusBarTranslucent
        onRequestClose={() => setIsNotifOpen(false)}
      >
        <View style={styles.accountModalRoot}>
          <Pressable
            style={StyleSheet.absoluteFill}
            onPress={() => setIsNotifOpen(false)}
          />
          <View
            style={[
              styles.accountMenu,
              {
                top: isMobile ? safeTop + 78 : 94,
                right: isCompact ? 12 : 40,
                width: Math.min(340, width - 24),
                maxHeight: 420,
              },
            ]}
          >
            <View style={[styles.accountInfo, { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }]}>
              <Text style={styles.accountName}>{t('Thông báo của bạn', 'Notifications')}</Text>
              <Pressable onPress={() => setIsNotifOpen(false)}>
                <X size={17} color={COLORS.muted} />
              </Pressable>
            </View>
            <ScrollView style={{ maxHeight: 340 }}>
              {mergedNotifications.length === 0 ? (
                <Text style={{ padding: 16, fontSize: 12, color: COLORS.muted, textAlign: 'center' }}>
                  {t('Chưa có thông báo mới.', 'No notifications yet.')}
                </Text>
              ) : (
                mergedNotifications.map((item) => (
                  <Pressable
                    key={item.id}
                    style={{
                      paddingHorizontal: 14,
                      paddingVertical: 10,
                      borderBottomWidth: 1,
                      borderBottomColor: '#F5F5F4',
                      gap: 3,
                    }}
                    onPress={() => {
                      setIsNotifOpen(false)
                      if (item.reservationId) navigate('MyReservations')
                    }}
                  >
                    <Text
                      style={{
                        fontSize: 12,
                        fontWeight: '800',
                        color: item.tone === 'red' ? '#DC2626' : item.tone === 'green' ? '#047857' : '#D95D16',
                      }}
                    >
                      {item.title}
                    </Text>
                    <Text style={{ fontSize: 12, color: COLORS.dark, lineHeight: 17 }}>{item.message}</Text>
                    <Text style={{ fontSize: 10, color: COLORS.muted }}>
                      {new Date(item.createdAt).toLocaleString(locale === 'vi' ? 'vi-VN' : 'en-US')}
                    </Text>
                  </Pressable>
                ))
              )}
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* ACCOUNT DROPDOWN */}
      <Modal
        visible={isAccountMenuOpen}
        transparent
        animationType="fade"
        statusBarTranslucent
        onRequestClose={() => setIsAccountMenuOpen(false)}
      >
        <View style={styles.accountModalRoot}>
          <Pressable
            style={StyleSheet.absoluteFill}
            onPress={() => setIsAccountMenuOpen(false)}
          />

          <View
            style={[
              styles.accountMenu,
              {
                top: isMobile ? safeTop + 78 : 94,
                right: isCompact ? 12 : 40,
                width: Math.min(MENU_WIDTH, width - 24),
              },
            ]}
            pointerEvents="auto"
          >
            <View style={styles.accountInfo}>
              <Text
                style={styles.accountName}
                numberOfLines={1}
              >
                {user?.fullName || 'Account'}
              </Text>

              <Text
                style={styles.accountContact}
                numberOfLines={1}
              >
                {user?.phone || user?.email || ''}
              </Text>
            </View>

            <Pressable
              style={styles.menuItem}
              onPress={openReservations}
            >
              <CalendarDays
                size={19}
                color={COLORS.text}
              />

              <Text style={styles.menuItemText}>
                {t('Đặt bàn của tôi', 'My Reservations')}
              </Text>
            </Pressable>

            <Pressable
              style={styles.menuItem}
              onPress={openProfile}
              accessibilityRole="button"
              accessibilityLabel={t('Mở hồ sơ cá nhân', 'Open personal profile')}
              hitSlop={6}
            >
              <UserRound
                size={19}
                color={COLORS.text}
              />

              <Text style={styles.menuItemText}>
                {t('Hồ sơ cá nhân', 'My Profile')}
              </Text>
            </Pressable>

            <Pressable
              style={styles.logoutItem}
              onPress={handleLogout}
            >
              <LogOut
                size={19}
                color={COLORS.red}
              />

              <Text style={styles.logoutText}>
                {t('Đăng xuất', 'Log Out')}
              </Text>
            </Pressable>
          </View>
        </View>
      </Modal>

      {/* LOGOUT CONFIRMATION */}
      <Modal
        visible={showLogoutConfirm}
        transparent
        animationType="fade"
        statusBarTranslucent
        onRequestClose={() => {
          if (!isLoggingOut) {
            setShowLogoutConfirm(false)
          }
        }}
      >
        <View style={styles.logoutOverlay}>
          <Pressable
            style={StyleSheet.absoluteFill}
            disabled={isLoggingOut}
            onPress={() => setShowLogoutConfirm(false)}
          />

          <View style={styles.logoutModal}>
            <View style={styles.logoutIcon}>
              <LogOut
                size={24}
                color={COLORS.red}
              />
            </View>

            <Text style={styles.logoutTitle}>
              {t(
                'Xác nhận đăng xuất',
                'Sign Out Confirmation',
              )}
            </Text>

            <Text style={styles.logoutDescription}>
              {t(
                'Bạn có chắc chắn muốn đăng xuất khỏi tài khoản này không?',
                'Are you sure you want to sign out of this account?',
              )}
            </Text>

            {user && (
              <View style={styles.logoutUser}>
                <View style={styles.logoutAvatar}>
                  <Text style={styles.logoutAvatarText}>
                    {user.fullName?.trim()?.charAt(0).toUpperCase() || 'U'}
                  </Text>
                </View>

                <View style={styles.logoutUserContent}>
                  <Text
                    style={styles.logoutUserName}
                    numberOfLines={1}
                  >
                    {user.fullName}
                  </Text>

                  <Text
                    style={styles.logoutUserContact}
                    numberOfLines={1}
                  >
                    {user.phone || user.email || ''}
                  </Text>
                </View>
              </View>
            )}

            <View style={styles.logoutActions}>
              <Pressable
                style={styles.cancelButton}
                disabled={isLoggingOut}
                onPress={() => setShowLogoutConfirm(false)}
              >
                <Text style={styles.cancelButtonText}>
                  {t('Hủy', 'Cancel')}
                </Text>
              </Pressable>

              <Pressable
                style={[
                  styles.confirmLogoutButton,
                  isLoggingOut && styles.disabledButton,
                ]}
                disabled={isLoggingOut}
                onPress={handleConfirmLogout}
              >
                <LogOut
                  size={16}
                  color={COLORS.white}
                />

                <Text style={styles.confirmLogoutText}>
                  {isLoggingOut
                    ? t('Đang đăng xuất...', 'Signing out...')
                    : t('Đăng xuất', 'Sign Out')}
                </Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </>
  )
}

const styles = StyleSheet.create({
  // CONTAINER
  container: {
    backgroundColor: COLORS.white,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    elevation: 3,
    zIndex: 20,
  },

  // HEADER
  header: {
    minHeight: 86,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 20,
  },

  mobileHeader: {
    minHeight: 70,
    height: 70,
    gap: 6,
  },

  // LOGO
  brand: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    flexShrink: 0,
  },

  logoIcon: {
    width: 58,
    height: 58,
    borderRadius: 15,
    backgroundColor: COLORS.lightOrange,
    alignItems: 'center',
    justifyContent: 'center',
  },

  mobileLogoIcon: {
    width: 42,
    height: 42,
    borderRadius: 12,
  },

  logoText: {
    fontSize: 25,
    fontWeight: '900',
    color: COLORS.dark,
    letterSpacing: 1,
  },

  mobileLogoText: {
    fontSize: 20,
  },

  logoSubText: {
    fontSize: 10,
    fontWeight: '800',
    color: COLORS.muted,
    letterSpacing: 2,
  },

  // DESKTOP NAVIGATION
  navigation: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 32,
  },

  compactNavigation: {
    gap: 14,
  },

  navItem: {
    paddingVertical: 14,
    paddingHorizontal: 3,
  },

  navText: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.text,
  },

  // ACTIONS
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 13,
    flexShrink: 0,
  },

  mobileActions: {
    gap: 5,
  },

  iconButton: {
    width: 42,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },

  mobileIconButton: {
    width: 36,
    height: 40,
  },

  // LANGUAGE
  languageButton: {
    height: 48,
    paddingHorizontal: 13,
    borderRadius: 14,
    backgroundColor: COLORS.lightOrange,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },

  mobileLanguageButton: {
    height: 36,
    paddingHorizontal: 6,
    borderRadius: 9,
    gap: 3,
  },

  languageText: {
    fontSize: 13,
    fontWeight: '800',
    color: COLORS.muted,
  },

  mobileLanguageText: {
    fontSize: 10,
  },

  activeLanguage: {
    color: COLORS.orange,
  },

  languageDivider: {
    color: '#D6D3D1',
    fontSize: 13,
  },

  // CART
  cartBadge: {
    position: 'absolute',
    top: 0,
    right: 0,
    minWidth: 17,
    height: 17,
    borderRadius: 10,
    backgroundColor: COLORS.orange,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 3,
  },

  cartBadgeText: {
    color: COLORS.white,
    fontSize: 9,
    fontWeight: '900',
  },

  // ACCOUNT
  accountButton: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: '#171717',
    alignItems: 'center',
    justifyContent: 'center',
  },

  mobileAccountButton: {
    width: 34,
    height: 34,
  },

  accountInitial: {
    fontSize: 20,
    fontWeight: '800',
    color: COLORS.orange,
  },

  mobileAccountInitial: {
    fontSize: 15,
  },

  // MOBILE MENU
  mobileMenuButton: {
    width: 36,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 10,
  },

  mobileNavigation: {
    paddingHorizontal: 18,
    paddingTop: 8,
    paddingBottom: 14,
    backgroundColor: COLORS.white,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },

  mobileNavItem: {
    minHeight: 48,
    justifyContent: 'center',
    borderBottomWidth: 1,
    borderBottomColor: '#F5F5F4',
  },

  mobileNavText: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.dark,
  },

  mobileNavDivider: {
    height: 1,
    backgroundColor: COLORS.border,
    marginVertical: 8,
  },

  mobileSearchButton: {
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },

  mobileSearchText: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.orange,
  },

  // SEARCH
  searchContainer: {
    paddingHorizontal: 20,
    paddingBottom: 12,
  },

  searchBox: {
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 13,
    backgroundColor: COLORS.white,
  },

  searchInput: {
    flex: 1,
    minWidth: 0,
    fontSize: 13,
    color: COLORS.dark,
    paddingVertical: 10,
  },

  searchAction: {
    fontSize: 12,
    fontWeight: '800',
    color: COLORS.orange,
  },

  closeSearch: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.muted,
  },

  // ACCOUNT DROPDOWN
  accountModalRoot: {
    flex: 1,
  },

  accountMenu: {
    position: 'absolute',
    zIndex: 2,
    backgroundColor: COLORS.white,
    borderRadius: 16,
    padding: 8,
    borderWidth: 1,
    borderColor: '#F0EFED',
    shadowColor: '#000000',
    shadowOffset: {
      width: 0,
      height: 8,
    },
    shadowOpacity: 0.16,
    shadowRadius: 16,
    elevation: 12,
  },

  accountInfo: {
    paddingHorizontal: 10,
    paddingTop: 10,
    paddingBottom: 13,
    borderBottomWidth: 1,
    borderBottomColor: '#F0EFED',
    marginBottom: 5,
  },

  accountName: {
    fontSize: 16,
    fontWeight: '800',
    color: COLORS.dark,
    marginBottom: 3,
  },

  accountContact: {
    fontSize: 13,
    fontWeight: '500',
    color: COLORS.muted,
  },

  menuItem: {
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 10,
    borderRadius: 10,
  },

  menuItemText: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.text,
  },

  logoutItem: {
    minHeight: 49,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 10,
    borderRadius: 10,
    marginTop: 7,
    backgroundColor: COLORS.lightRed,
  },

  logoutText: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.red,
  },

  // LOGOUT CONFIRMATION
  logoutOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.55)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },

  logoutModal: {
    width: '100%',
    maxWidth: 420,
    backgroundColor: COLORS.white,
    borderRadius: 20,
    padding: 24,
    borderWidth: 1,
    borderColor: COLORS.border,
    elevation: 15,
  },

  logoutIcon: {
    width: 48,
    height: 48,
    borderRadius: 13,
    backgroundColor: COLORS.lightRed,
    borderWidth: 1,
    borderColor: '#FECACA',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },

  logoutTitle: {
    fontSize: 19,
    fontWeight: '800',
    color: COLORS.dark,
  },

  logoutDescription: {
    fontSize: 14,
    color: COLORS.muted,
    lineHeight: 21,
    marginTop: 9,
  },

  logoutUser: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 12,
    marginTop: 18,
    backgroundColor: '#F5F5F4',
    borderRadius: 12,
  },

  logoutAvatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#171717',
    alignItems: 'center',
    justifyContent: 'center',
  },

  logoutAvatarText: {
    color: COLORS.orange,
    fontSize: 16,
    fontWeight: '800',
  },

  logoutUserContent: {
    flex: 1,
  },

  logoutUserName: {
    color: COLORS.dark,
    fontSize: 14,
    fontWeight: '700',
  },

  logoutUserContact: {
    color: COLORS.muted,
    fontSize: 12,
    marginTop: 3,
  },

  logoutActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 10,
    marginTop: 22,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: '#F0EFED',
  },

  cancelButton: {
    paddingHorizontal: 17,
    paddingVertical: 12,
    borderRadius: 10,
    backgroundColor: '#F5F5F4',
  },

  cancelButtonText: {
    color: COLORS.text,
    fontSize: 13,
    fontWeight: '700',
  },

  confirmLogoutButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingHorizontal: 17,
    paddingVertical: 12,
    borderRadius: 10,
    backgroundColor: COLORS.red,
  },

  confirmLogoutText: {
    color: COLORS.white,
    fontSize: 13,
    fontWeight: '700',
  },

  disabledButton: {
    opacity: 0.6,
  },
})
