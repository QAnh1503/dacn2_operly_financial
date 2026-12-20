
import React from 'react'
import {
  ActivityIndicator,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native'
import { useNavigation, useRoute } from '@react-navigation/native'
import { useQuery } from '@tanstack/react-query'
import {
  CheckCircle2,
  Clock,
  Users,
  Calendar,
  Phone,
  Utensils,
  RotateCw,
  AlertCircle,
  MapPin,
} from 'lucide-react-native'

import { useClientLocale } from '@/contexts/ClientLocaleContext'
import { reservationService } from '@/services/modules/reservationService'
import { ROUTES } from '@/constants/routes'

interface ReservationDetailRouteParams {
  reservationId?: string
  id?: string
}

const statusConfig: Record<
  string,
  {
    label: string
    backgroundColor: string
    textColor: string
    borderColor: string
    icon: typeof CheckCircle2
  }
> = {
  CONFIRMED: {
    label: 'Confirmed',
    backgroundColor: '#ECFDF5',
    textColor: '#047857',
    borderColor: '#A7F3D0',
    icon: CheckCircle2,
  },
  COMPLETED: {
    label: 'Checked-In',
    backgroundColor: '#EFF6FF',
    textColor: '#1D4ED8',
    borderColor: '#BFDBFE',
    icon: CheckCircle2,
  },
  CANCELLED: {
    label: 'Cancelled',
    backgroundColor: '#F5F5F4',
    textColor: '#57534E',
    borderColor: '#E7E5E4',
    icon: AlertCircle,
  },
  PENDING: {
    label: 'Pending Approval',
    backgroundColor: '#FFFBEB',
    textColor: '#92400E',
    borderColor: '#FDE68A',
    icon: Clock,
  },
}

function formatDateTime(value: string) {
  const date = new Date(value)

  if (Number.isNaN(date.getTime())) {
    return {
      date: '--/--/----',
      time: '--:--',
    }
  }

  return {
    date: [
      String(date.getDate()).padStart(2, '0'),
      String(date.getMonth() + 1).padStart(2, '0'),
      date.getFullYear(),
    ].join('/'),
    time: [
      String(date.getHours()).padStart(2, '0'),
      String(date.getMinutes()).padStart(2, '0'),
    ].join(':'),
  }
}

function formatMoney(value: unknown) {
  const amount = Number(value ?? 0)
  return `$${Number.isFinite(amount) ? amount.toFixed(2) : '0.00'}`
}

export default function ReservationDetailScreen() {
  const navigation = useNavigation<any>()
  const route = useRoute<any>()
  const { t } = useClientLocale()
  const { width } = useWindowDimensions()

  const isTablet = width >= 768
  const isDesktop = width >= 1024

  const params = (route.params ?? {}) as ReservationDetailRouteParams
  const reservationId = params.reservationId || params.id || ''

  const {
    data: reservation,
    isLoading,
    isError,
    refetch,
    isFetching,
  } = useQuery({
    queryKey: ['reservation', reservationId],
    queryFn: () => reservationService.getById(reservationId),
    enabled: Boolean(reservationId),
    refetchInterval: 10000,
  })

  const handleGoHome = () => {
    navigation.navigate('Home')
  }

  const handleGoMenu = () => {
    navigation.navigate(ROUTES.CLIENT.MENU)
  }

  const handleRefresh = () => {
    void refetch()
  }

  if (isLoading) {
    return (
      <View style={styles.stateScreen}>
        <ActivityIndicator size="large" color="#F97316" />
        <Text style={styles.loadingText}>
          {t('Đang tải thông tin đặt bàn...', 'Loading reservation details...')}
        </Text>
      </View>
    )
  }

  if (isError || !reservation) {
    return (
      <View style={styles.stateScreen}>
        <View style={styles.errorIcon}>
          <AlertCircle size={32} color="#DC2626" />
        </View>

        <Text style={styles.errorTitle}>
          {t('Không tìm thấy đơn đặt bàn', 'Reservation Not Found')}
        </Text>

        <Text style={styles.errorDescription}>
          {t(
            'Mã đặt bàn không tồn tại hoặc đã bị xóa.',
            'The reservation code does not exist or has been removed.',
          )}
        </Text>

        <Pressable
          onPress={handleGoHome}
          style={({ pressed }) => [
            styles.homeButton,
            pressed && styles.pressed,
          ]}
        >
          <Text style={styles.homeButtonText}>
            {t('Về trang chủ', 'Go to Home')}
          </Text>
        </Pressable>
      </View>
    )
  }

  const { date, time } = formatDateTime(reservation.reservationTime)

  const status =
    statusConfig[reservation.status] ?? statusConfig.PENDING

  const StatusIcon = status.icon

  const qrCodeUrl =
    `https://api.qrserver.com/v1/create-qr-code/?size=240x240&data=${encodeURIComponent(
      reservation.id,
    )}`

  const reservationItems = reservation.reservationItems ?? []

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={[
        styles.content,
        isTablet && styles.contentTablet,
        isDesktop && styles.contentDesktop,
      ]}
      showsVerticalScrollIndicator={false}
    >
      <View
        style={[
          styles.container,
          isTablet && styles.containerTablet,
          isDesktop && styles.containerDesktop,
        ]}
      >
        <View style={styles.mainIcon}>
          <Utensils size={32} color="#EA580C" />
        </View>

        <View style={styles.heading}>
          <Text style={styles.stepText}>
            {t('BƯỚC 3 / 3 • HOÀN TẤT', 'STEP 3 OF 3 • COMPLETED')}
          </Text>

          <Text style={[styles.title, isDesktop && styles.titleDesktop]}>
            {reservation.status === 'CONFIRMED'
              ? t('Đặt bàn đã được xác nhận!', 'Reservation Confirmed!')
              : t('Đặt bàn thành công!', 'Reservation Submitted!')}
          </Text>

          <Text style={styles.reservationCode}>
            {t('Mã đặt chỗ:', 'Reservation Code:')}{' '}
            <Text style={styles.reservationCodeValue}>
              #{String(reservation.id).slice(0, 8).toUpperCase()}
            </Text>
          </Text>
        </View>

        <View
          style={[
            styles.statusBadge,
            {
              backgroundColor: status.backgroundColor,
              borderColor: status.borderColor,
            },
          ]}
        >
          <View
            style={[
              styles.statusDot,
              { backgroundColor: status.textColor },
            ]}
          />

          <StatusIcon size={16} color={status.textColor} />

          <Text
            style={[
              styles.statusBadgeText,
              { color: status.textColor },
            ]}
          >
            {t(
              reservation.status === 'CONFIRMED'
                ? 'Đã xác nhận đặt bàn'
                : reservation.status === 'COMPLETED'
                  ? 'Đã check-in vào bàn'
                  : reservation.status === 'CANCELLED'
                    ? 'Đã bị hủy'
                    : 'Đang chờ nhà hàng xác nhận',
              status.label,
            )}
          </Text>
        </View>

        <View style={styles.qrSection}>
          <Text style={styles.qrTitle}>
            {t('Mã QR check-in', 'Check-in QR Code')}
          </Text>

          <View style={styles.qrImageContainer}>
            <Image
              source={{ uri: qrCodeUrl }}
              style={styles.qrImage}
              resizeMode="contain"
            />
          </View>

          <Text style={styles.qrDescription}>
            {t(
              'Đưa mã QR này cho nhân viên phục vụ khi đến nhà hàng để nhận bàn.',
              'Present this QR code to the staff when you arrive to be seated.',
            )}
          </Text>
        </View>

        <View style={styles.detailsSection}>
          <Text style={styles.sectionTitle}>
            {t('Thông tin đặt bàn', 'Reservation Details')}
          </Text>

          <View style={styles.detailRow}>
            <View style={styles.detailLabel}>
              <Users size={17} color="#F97316" />
              <Text style={styles.detailLabelText}>
                {t('Khách hàng:', 'Customer:')}
              </Text>
            </View>
            <Text style={styles.detailValue}>
              {reservation.guestName || '--'}
            </Text>
          </View>

          <View style={styles.detailRow}>
            <View style={styles.detailLabel}>
              <Phone size={17} color="#A8A29E" />
              <Text style={styles.detailLabelText}>
                {t('Số điện thoại:', 'Phone:')}
              </Text>
            </View>
            <Text style={styles.detailValue}>
              {reservation.guestPhone || '--'}
            </Text>
          </View>

          <View style={styles.detailRow}>
            <View style={styles.detailLabel}>
              <Calendar size={17} color="#F97316" />
              <Text style={styles.detailLabelText}>
                {t('Ngày hẹn:', 'Date:')}
              </Text>
            </View>
            <Text style={styles.detailValue}>{date}</Text>
          </View>

          <View style={styles.detailRow}>
            <View style={styles.detailLabel}>
              <Clock size={17} color="#F97316" />
              <Text style={styles.detailLabelText}>
                {t('Giờ hẹn:', 'Time:')}
              </Text>
            </View>
            <Text style={styles.detailValue}>{time}</Text>
          </View>

          <View style={styles.detailRow}>
            <View style={styles.detailLabel}>
              <Users size={17} color="#F97316" />
              <Text style={styles.detailLabelText}>
                {t('Số người:', 'Party Size:')}
              </Text>
            </View>
            <Text style={styles.detailValue}>
              {reservation.partySize} {t('khách', 'guests')}
            </Text>
          </View>

          {reservation.table ? (
            <View style={styles.assignedTable}>
              <View style={styles.tableInfo}>
                <View style={styles.tableIcon}>
                  <MapPin size={17} color="#FFFFFF" />
                </View>

                <View style={styles.tableTextContainer}>
                  <Text style={styles.tableCaption}>
                    {t('BÀN ĐÃ ĐƯỢC XẾP', 'SEATED TABLE')}
                  </Text>
                  <Text style={styles.tableNumber}>
                    {reservation.table.tableNumber}
                    {' • '}
                    {t('Tầng', 'Floor')} {reservation.table.floor}
                  </Text>
                </View>
              </View>

              <View style={styles.readyBadge}>
                <Text style={styles.readyText}>
                  {t('Sẵn sàng', 'Ready')}
                </Text>
              </View>
            </View>
          ) : (
            <View style={styles.pendingTable}>
              <Clock size={16} color="#D97706" />
              <Text style={styles.pendingTableText}>
                {t(
                  'Quản lý đang chọn bàn phù hợp với sở thích của bạn...',
                  'Manager is assigning the best table for your preferences...',
                )}
              </Text>
            </View>
          )}

          {Number(reservation.depositAmount) > 0 && (
            <View style={styles.detailRow}>
              <Text style={styles.detailLabelText}>
                {t('Tiền cọc:', 'Deposit:')}
              </Text>
              <Text style={styles.depositValue}>
                {formatMoney(reservation.depositAmount)} ({reservation.depositStatus})
              </Text>
            </View>
          )}

          {reservation.specialRequest && (
            <View style={styles.specialRequestSection}>
              <Text style={styles.specialRequestTitle}>
                {t('Yêu cầu & Sở thích của bạn:', 'Your Preferences & Requests:')}
              </Text>
              <Text style={styles.specialRequestContent}>
                {reservation.specialRequest}
              </Text>
            </View>
          )}

          {reservationItems.length > 0 && (
            <View style={styles.preOrderSection}>
              <View style={styles.preOrderHeader}>
                <View style={styles.preOrderTitleContainer}>
                  <Utensils size={16} color="#F97316" />
                  <Text style={styles.preOrderTitle}>
                    {t('Món ăn đã gọi trước:', 'Pre-ordered Dishes:')}
                  </Text>
                </View>

                <View style={styles.itemCountBadge}>
                  <Text style={styles.itemCountText}>
                    {reservationItems.length} {t('món', 'items')}
                  </Text>
                </View>
              </View>

              {reservationItems.map((item: any) => {
                const unitPrice = Number(item.unitPrice ?? 0)
                const quantity = Number(item.quantity ?? 0)

                return (
                  <View key={item.id} style={styles.preOrderItem}>
                    {item.menuItem?.imageUrl ? (
                      <Image
                        source={{ uri: item.menuItem.imageUrl }}
                        style={styles.dishImage}
                        resizeMode="cover"
                      />
                    ) : (
                      <View style={styles.dishPlaceholder}>
                        <Utensils size={18} color="#78716C" />
                      </View>
                    )}

                    <View style={styles.dishInfo}>
                      <Text style={styles.dishName} numberOfLines={2}>
                        {item.menuItem?.name || t('Món ăn', 'Dish')}
                      </Text>
                      <Text style={styles.dishPrice}>
                        {formatMoney(unitPrice)} × {quantity}
                      </Text>
                    </View>

                    <Text style={styles.dishTotal}>
                      {formatMoney(unitPrice * quantity)}
                    </Text>
                  </View>
                )
              })}
            </View>
          )}
        </View>

        <View style={styles.actions}>
          <Pressable
            onPress={handleRefresh}
            disabled={isFetching}
            style={({ pressed }) => [
              styles.refreshButton,
              isFetching && styles.disabledButton,
              pressed && styles.pressed,
            ]}
          >
            {isFetching ? (
              <ActivityIndicator size="small" color="#57534E" />
            ) : (
              <RotateCw size={16} color="#57534E" />
            )}

            <Text style={styles.refreshButtonText}>
              {isFetching
                ? t('Đang cập nhật...', 'Refreshing...')
                : t('Làm mới trạng thái', 'Refresh Status')}
            </Text>
          </Pressable>

          <Pressable
            onPress={handleGoMenu}
            style={({ pressed }) => [
              styles.menuButton,
              pressed && styles.pressed,
            ]}
          >
            <Text style={styles.menuButtonText}>
              {t('Xem thực đơn nhà hàng', 'Browse Menu')}
            </Text>
          </Pressable>

          <Pressable
            onPress={handleGoHome}
            style={({ pressed }) => [
              styles.homeActionButton,
              pressed && styles.pressed,
            ]}
          >
            <Text style={styles.homeActionText}>
              {t('Trang chủ', 'Home')}
            </Text>
          </Pressable>
        </View>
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
    paddingHorizontal: 16,
    paddingVertical: 28,
    alignItems: 'stretch',
  },

  contentTablet: {
    paddingHorizontal: 32,
    paddingVertical: 36,
  },

  contentDesktop: {
    paddingHorizontal: 48,
    paddingVertical: 48,
  },

  container: {
    width: '100%',
    maxWidth: 560,
    alignSelf: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    padding: 20,
    borderWidth: 1,
    borderColor: '#F5F5F4',
    gap: 22,
    elevation: 2,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
  },

  containerTablet: {
    maxWidth: 620,
    padding: 26,
  },

  containerDesktop: {
    maxWidth: 680,
    padding: 32,
    borderRadius: 28,
    gap: 26,
  },

  stateScreen: {
    flex: 1,
    minHeight: 300,
    backgroundColor: '#FFFAF2',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    gap: 16,
  },

  loadingText: {
    color: '#57534E',
    fontSize: 14,
    fontWeight: '700',
    textAlign: 'center',
  },

  errorIcon: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: '#FEE2E2',
    alignItems: 'center',
    justifyContent: 'center',
  },

  errorTitle: {
    fontSize: 23,
    fontWeight: '800',
    color: '#292524',
    textAlign: 'center',
  },

  errorDescription: {
    color: '#78716C',
    fontSize: 13,
    textAlign: 'center',
    lineHeight: 20,
    maxWidth: 360,
  },

  homeButton: {
    backgroundColor: '#F97316',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 12,
    marginTop: 4,
  },

  homeButtonText: {
    color: '#FFFFFF',
    fontWeight: '800',
    fontSize: 13,
  },

  mainIcon: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: '#FFEDD5',
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
  },

  heading: {
    alignItems: 'center',
    gap: 7,
    width: '100%',
  },

  stepText: {
    color: '#F97316',
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1.3,
    textAlign: 'center',
  },

  title: {
    color: '#292524',
    fontSize: 25,
    fontWeight: '800',
    textAlign: 'center',
    flexShrink: 1,
  },

  titleDesktop: {
    fontSize: 29,
  },

  reservationCode: {
    color: '#78716C',
    fontSize: 12,
    textAlign: 'center',
  },

  reservationCodeValue: {
    color: '#EA580C',
    fontSize: 14,
    fontWeight: '800',
    letterSpacing: 1,
  },

  statusBadge: {
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    flexWrap: 'wrap',
    gap: 7,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 24,
    borderWidth: 1,
    maxWidth: '100%',
  },

  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },

  statusBadgeText: {
    fontSize: 12,
    fontWeight: '800',
    flexShrink: 1,
    textAlign: 'center',
  },

  qrSection: {
    width: '100%',
    maxWidth: 340,
    alignSelf: 'center',
    alignItems: 'center',
    backgroundColor: '#FAFAF9',
    borderWidth: 1,
    borderColor: '#E7E5E4',
    borderRadius: 18,
    padding: 18,
    gap: 12,
  },

  qrTitle: {
    color: '#44403C',
    fontSize: 14,
    fontWeight: '800',
  },

  qrImageContainer: {
    width: 164,
    height: 164,
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 5,
    alignItems: 'center',
    justifyContent: 'center',
  },

  qrImage: {
    width: 150,
    height: 150,
  },

  qrDescription: {
    width: '100%',
    color: '#78716C',
    fontSize: 11,
    fontWeight: '600',
    textAlign: 'center',
    lineHeight: 18,
  },

  detailsSection: {
    width: '100%',
    borderTopWidth: 1,
    borderTopColor: '#F5F5F4',
    paddingTop: 20,
    gap: 17,
  },

  sectionTitle: {
    fontSize: 15,
    color: '#292524',
    fontWeight: '800',
  },

  detailRow: {
    width: '100%',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 12,
  },

  detailLabel: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flexShrink: 0,
  },

  detailLabelText: {
    color: '#78716C',
    fontSize: 12,
    flexShrink: 1,
  },

  detailValue: {
    flex: 1,
    minWidth: 0,
    textAlign: 'right',
    color: '#292524',
    fontSize: 12,
    fontWeight: '700',
  },

  assignedTable: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    backgroundColor: '#ECFDF5',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#A7F3D0',
    padding: 12,
  },

  tableInfo: {
    flex: 1,
    minWidth: 0,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },

  tableIcon: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: '#059669',
    alignItems: 'center',
    justifyContent: 'center',
  },

  tableTextContainer: {
    flex: 1,
    minWidth: 0,
    gap: 3,
  },

  tableCaption: {
    color: '#047857',
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 0.7,
  },

  tableNumber: {
    color: '#064E3B',
    fontSize: 13,
    fontWeight: '800',
    flexWrap: 'wrap',
  },

  readyBadge: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#A7F3D0',
    paddingHorizontal: 9,
    paddingVertical: 6,
    flexShrink: 0,
  },

  readyText: {
    color: '#047857',
    fontSize: 10,
    fontWeight: '800',
  },

  pendingTable: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 9,
    backgroundColor: '#FFFBEB',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#FDE68A',
    padding: 12,
  },

  pendingTableText: {
    flex: 1,
    minWidth: 0,
    color: '#92400E',
    fontSize: 11,
    lineHeight: 17,
    fontWeight: '600',
  },

  depositValue: {
    flex: 1,
    minWidth: 0,
    textAlign: 'right',
    color: '#059669',
    fontSize: 12,
    fontWeight: '800',
  },

  specialRequestSection: {
    width: '100%',
    borderTopWidth: 1,
    borderTopColor: '#F5F5F4',
    paddingTop: 14,
    gap: 8,
  },

  specialRequestTitle: {
    color: '#78716C',
    fontSize: 11,
    fontWeight: '800',
  },

  specialRequestContent: {
    backgroundColor: '#FAFAF9',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E7E5E4',
    padding: 12,
    color: '#292524',
    fontSize: 12,
    lineHeight: 19,
    fontWeight: '500',
  },

  preOrderSection: {
    width: '100%',
    borderTopWidth: 1,
    borderTopColor: '#F5F5F4',
    paddingTop: 15,
    gap: 10,
  },

  preOrderHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },

  preOrderTitleContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    flex: 1,
    minWidth: 0,
  },

  preOrderTitle: {
    color: '#292524',
    fontSize: 11,
    fontWeight: '800',
    flexShrink: 1,
  },

  itemCountBadge: {
    backgroundColor: '#FFF7ED',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#FED7AA',
    paddingHorizontal: 9,
    paddingVertical: 5,
    flexShrink: 0,
  },

  itemCountText: {
    color: '#C2410C',
    fontSize: 10,
    fontWeight: '800',
  },

  preOrderItem: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: '#FAFAF9',
    borderWidth: 1,
    borderColor: '#E7E5E4',
    borderRadius: 12,
    padding: 9,
  },

  dishImage: {
    width: 40,
    height: 40,
    borderRadius: 9,
    backgroundColor: '#E7E5E4',
  },

  dishPlaceholder: {
    width: 40,
    height: 40,
    borderRadius: 9,
    backgroundColor: '#E7E5E4',
    alignItems: 'center',
    justifyContent: 'center',
  },

  dishInfo: {
    flex: 1,
    minWidth: 0,
    gap: 4,
  },

  dishName: {
    color: '#292524',
    fontSize: 12,
    fontWeight: '800',
  },

  dishPrice: {
    color: '#78716C',
    fontSize: 10,
  },

  dishTotal: {
    color: '#292524',
    fontSize: 11,
    fontWeight: '800',
    flexShrink: 0,
  },

  actions: {
    width: '100%',
    borderTopWidth: 1,
    borderTopColor: '#F5F5F4',
    paddingTop: 18,
    gap: 10,
  },

  refreshButton: {
    width: '100%',
    minHeight: 44,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E7E5E4',
    backgroundColor: '#FAFAF9',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },

  refreshButtonText: {
    color: '#57534E',
    fontSize: 12,
    fontWeight: '800',
  },

  menuButton: {
    width: '100%',
    minHeight: 46,
    borderRadius: 12,
    backgroundColor: '#F97316',
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 2,
  },

  menuButtonText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '800',
  },

  homeActionButton: {
    width: '100%',
    minHeight: 44,
    borderRadius: 12,
    backgroundColor: '#F5F5F4',
    alignItems: 'center',
    justifyContent: 'center',
  },

  homeActionText: {
    color: '#57534E',
    fontSize: 12,
    fontWeight: '800',
  },

  disabledButton: {
    opacity: 0.6,
  },

  pressed: {
    opacity: 0.7,
  },
})
