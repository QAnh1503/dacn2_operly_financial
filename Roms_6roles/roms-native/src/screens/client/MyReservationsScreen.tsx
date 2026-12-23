
import React from 'react'
import {
  ActivityIndicator,
  Alert,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native'
import { useNavigation } from '@react-navigation/native'
import {
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query'
import {
  Calendar,
  Clock,
  Users,
  MapPin,
  Utensils,
  RefreshCw,
  XCircle,
  AlertCircle,
  ChevronRight,
  ShieldCheck,
} from 'lucide-react-native'

import { reservationService } from '@/services/modules/reservationService'
import { useAuth } from '@/hooks/useAuth'
import { useSocketMultiple } from '@/hooks/useSocket'
import { useClientLocale } from '@/contexts/ClientLocaleContext'
import { ROUTES } from '@/constants/routes'
import {
  calculateReservationRemainingUSD,
  formatCustomerUSD,
  parseValidPrice,
} from '@/utils/formatCustomerUSD'
import type { Reservation } from '@/types/reservation.types'

const COLORS = {
  background: '#FAF8F5',
  white: '#FFFFFF',
  dark: '#1C1917',
  muted: '#78716C',
  orange: '#F97316',
  orangeDark: '#EA580C',
  orangeLight: '#FFF7ED',
  border: '#E7E5E4',
  green: '#059669',
  greenLight: '#ECFDF5',
  blue: '#2563EB',
  blueLight: '#EFF6FF',
  amber: '#D97706',
  amberLight: '#FFFBEB',
  red: '#DC2626',
  redLight: '#FEF2F2',
  grayLight: '#F5F5F4',
}

const QUERY_KEY = ['my-reservations']

const formatMoney = (value: unknown) => {
  const valid = parseValidPrice(value)
  return valid === null ? '--' : formatCustomerUSD(valid)
}

type ReservationStatusStyle = {
  label: string
  color: string
  backgroundColor: string
  borderColor: string
  dotColor: string
}

export default function MyReservationsScreen() {
  const { t } = useClientLocale()
  const navigation = useNavigation<any>()
  const { user } = useAuth()
  const queryClient = useQueryClient()

  // Load current user's reservations
  const {
    data: reservations = [],
    isLoading,
    isError,
    isRefetching,
    refetch,
  } = useQuery<Reservation[]>({
    queryKey: QUERY_KEY,
    queryFn: reservationService.getMyReservations,
    enabled: Boolean(user),
  })

  // Cancel reservation mutation
  const cancelMutation = useMutation({
    mutationFn: (id: string) =>
      reservationService.cancel(id, 'Khách hàng tự huỷ'),

    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: QUERY_KEY,
      })

      Alert.alert(
        t('Đã hủy đặt bàn', 'Reservation cancelled'),
        t(
          'Đơn đặt bàn của bạn đã được hủy.',
          'Your reservation has been cancelled.',
        ),
      )
    },

    onError: () => {
      Alert.alert(
        t('Không thể hủy đặt bàn', 'Unable to cancel reservation'),
        t(
          'Đã xảy ra lỗi khi hủy đơn. Vui lòng thử lại.',
          'Something went wrong. Please try again.',
        ),
      )
    },
  })

  useSocketMultiple([
    {
      name: 'reservation:updated',
      handler: () => {
        void queryClient.invalidateQueries({ queryKey: QUERY_KEY })
      },
    },
    {
      name: 'connect',
      handler: () => {
        void queryClient.invalidateQueries({ queryKey: QUERY_KEY })
      },
    },
  ])

  const getStatusStyle = (
    status: string,
    isRejected?: boolean,
  ): ReservationStatusStyle => {
    if (isRejected) {
      return {
        label: t('Bị từ chối', 'Rejected'),
        color: '#DC2626',
        backgroundColor: '#FEF2F2',
        borderColor: '#FECACA',
        dotColor: '#DC2626',
      }
    }
    switch (status) {
      case 'CONFIRMED':
        return {
          label: t('Đã xác nhận', 'Confirmed'),
          color: '#047857',
          backgroundColor: COLORS.greenLight,
          borderColor: '#A7F3D0',
          dotColor: COLORS.green,
        }

      case 'COMPLETED':
        return {
          label: t('Đã check-in vào bàn', 'Completed'),
          color: COLORS.blue,
          backgroundColor: COLORS.blueLight,
          borderColor: '#BFDBFE',
          dotColor: COLORS.blue,
        }

      case 'CANCELLED':
        return {
          label: t('Đã hủy', 'Cancelled'),
          color: COLORS.muted,
          backgroundColor: COLORS.grayLight,
          borderColor: COLORS.border,
          dotColor: '#A8A29E',
        }

      case 'PENDING':
      default:
        return {
          label: t(
            'Chờ nhà hàng xác nhận',
            'Pending Approval',
          ),
          color: '#92400E',
          backgroundColor: COLORS.amberLight,
          borderColor: '#FDE68A',
          dotColor: COLORS.amber,
        }
    }
  }

  const formatDate = (value: string | Date) => {
    const date = new Date(value)

    if (Number.isNaN(date.getTime())) {
      return '--/--/----'
    }

    const day = String(date.getDate()).padStart(2, '0')
    const month = String(date.getMonth() + 1).padStart(2, '0')
    const year = date.getFullYear()

    return `${day}/${month}/${year}`
  }

  const formatTime = (value: string | Date) => {
    const date = new Date(value)

    if (Number.isNaN(date.getTime())) {
      return '--:--'
    }

    const hours = String(date.getHours()).padStart(2, '0')
    const minutes = String(date.getMinutes()).padStart(2, '0')

    return `${hours}:${minutes}`
  }

  const handleOpenLogin = () => {
    navigation.navigate(ROUTES.AUTH.LOGIN)
  }

  const handleBookTable = () => {
    navigation.navigate(ROUTES.RESERVATION)
  }

  const handleOpenReservation = (reservation: Reservation) => {
    navigation.navigate('ReservationDetail', {
      reservationId: reservation.id,
    })
  }

  const handleCancelReservation = (reservation: Reservation) => {
    Alert.alert(
      t('Xác nhận hủy đặt bàn?', 'Cancel Reservation?'),
      t(
        'Bạn có chắc chắn muốn hủy đơn đặt bàn này không? Thao tác này không thể hoàn tác.',
        'Are you sure you want to cancel this booking? This action cannot be undone.',
      ),
      [
        {
          text: t('Giữ lại', 'Keep'),
          style: 'cancel',
        },
        {
          text: t('Xác nhận hủy', 'Yes, Cancel'),
          style: 'destructive',
          onPress: () => {
            cancelMutation.mutate(reservation.id)
          },
        },
      ],
    )
  }

  // Not logged in
  if (!user) {
    return (
      <View style={styles.screen}>
        <View style={styles.loginContainer}>
          <View style={styles.loginIcon}>
            <Utensils size={30} color={COLORS.orange} />
          </View>

          <Text style={styles.loginTitle}>
            {t('Vui lòng đăng nhập', 'Please Log In')}
          </Text>

          <Text style={styles.loginDescription}>
            {t(
              'Đăng nhập để xem lịch sử đặt bàn, món đặt trước và trạng thái đặt cọc.',
              'Log in to view reservation history, pre-orders, and deposit status.',
            )}
          </Text>

          <Pressable
            style={styles.loginButton}
            onPress={handleOpenLogin}
          >
            <Text style={styles.loginButtonText}>
              {t('Đăng nhập ngay', 'Log In Now')}
            </Text>
          </Pressable>
        </View>
      </View>
    )
  }

  return (
    <View style={styles.screen}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        refreshControl={
            <RefreshControl
              refreshing={isRefetching}
              onRefresh={async () => {
                await refetch()
              }}
              colors={[COLORS.orange]}
              tintColor={COLORS.orange}
            />
          }
        contentContainerStyle={styles.scrollContent}
      >
        {/* PAGE HEADER */}
        <View style={styles.pageHeader}>
          <Text style={styles.pageTitle}>
            {t(
              'Lịch sử đặt bàn & món đặt trước',
              'Reservation & Pre-order History',
            )}
          </Text>

          <Text style={styles.pageDescription}>
            {t(
              'Theo dõi trạng thái đặt bàn, món đặt trước và tiền cọc của bạn.',
              'Review reservation status, pre-ordered dishes, and deposit details.',
            )}
          </Text>

          <View style={styles.headerActions}>
            <Pressable
              style={[
                styles.refreshButton,
                isRefetching && styles.disabledButton,
              ]}
              onPress={() => refetch()}
              disabled={isRefetching}
            >
              {isRefetching ? (
                <ActivityIndicator
                  size="small"
                  color={COLORS.orange}
                />
              ) : (
                <RefreshCw
                  size={15}
                  color={COLORS.dark}
                />
              )}

              <Text style={styles.refreshButtonText}>
                {t('Làm mới', 'Refresh')}
              </Text>
            </Pressable>

            <Pressable
              style={styles.bookButton}
              onPress={handleBookTable}
            >
              <Text style={styles.bookButtonText}>
                {t('Đặt bàn mới', 'Book a Table')}
              </Text>

              <ChevronRight
                size={16}
                color={COLORS.white}
              />
            </Pressable>
          </View>
        </View>

        {/* LOADING */}
        {isLoading ? (
          <View style={styles.stateCard}>
            <ActivityIndicator
              size="large"
              color={COLORS.orange}
            />

            <Text style={styles.stateText}>
              {t(
                'Đang tải danh sách đặt bàn...',
                'Loading your reservations...',
              )}
            </Text>
          </View>
        ) : isError ? (
          /* ERROR */
          <View style={styles.stateCard}>
            <AlertCircle
              size={36}
              color={COLORS.red}
            />

            <Text style={styles.emptyTitle}>
              {t(
                'Không thể tải danh sách đặt bàn',
                'Unable to load reservations',
              )}
            </Text>

            <Text style={styles.stateText}>
              {t(
                'Vui lòng kiểm tra kết nối và thử lại.',
                'Please check your connection and try again.',
              )}
            </Text>

            <Pressable
              style={styles.retryButton}
              onPress={() => refetch()}
            >
              <Text style={styles.retryButtonText}>
                {t('Thử lại', 'Try Again')}
              </Text>
            </Pressable>
          </View>
        ) : reservations.length === 0 ? (
          /* EMPTY */
          <View style={styles.emptyCard}>
            <View style={styles.emptyIcon}>
              <Calendar
                size={32}
                color={COLORS.orange}
              />
            </View>

            <Text style={styles.emptyTitle}>
              {t(
                'Bạn chưa có đơn đặt bàn nào',
                'No Reservations Found',
              )}
            </Text>

            <Text style={styles.emptyDescription}>
              {t(
                'Hãy lên lịch cho bữa tiệc hoặc bữa tối ẩm thực tuyệt vời tại ROMS Restaurant ngay hôm nay.',
                'Book your unforgettable dining experience with us today.',
              )}
            </Text>

            <Pressable
              style={styles.emptyBookButton}
              onPress={handleBookTable}
            >
              <Utensils
                size={16}
                color={COLORS.white}
              />

              <Text style={styles.emptyBookButtonText}>
                {t('Đặt bàn ngay', 'Reserve a Table Now')}
              </Text>
            </Pressable>
          </View>
        ) : (
          /* RESERVATION LIST */
          <View style={styles.reservationList}>
            {reservations.map((res) => {
              const badge = getStatusStyle(res.status, res.isRejected)

              return (
                <View
                  key={res.id}
                  style={styles.reservationCard}
                >
                  {/* RESERVATION ID + STATUS */}
                  <View style={styles.reservationTop}>
                    <View style={styles.reservationIdBadge}>
                      <Text style={styles.reservationIdText}>
                        #{res.id.slice(0, 8).toUpperCase()}
                      </Text>
                    </View>

                    <View
                      style={[
                        styles.statusBadge,
                        {
                          backgroundColor: badge.backgroundColor,
                          borderColor: badge.borderColor,
                        },
                      ]}
                    >
                      <View
                        style={[
                          styles.statusDot,
                          { backgroundColor: badge.dotColor },
                        ]}
                      />

                      <Text
                        style={[
                          styles.statusText,
                          { color: badge.color },
                        ]}
                      >
                        {badge.label}
                      </Text>
                    </View>
                  </View>

                  {/* DATE / TIME / GUESTS */}
                  <View style={styles.detailsGrid}>
                    <View style={styles.detailItem}>
                      <Calendar
                        size={17}
                        color={COLORS.orange}
                      />

                      <View style={styles.detailTextContainer}>
                        <Text style={styles.detailLabel}>
                          {t('Ngày hẹn', 'Date')}
                        </Text>

                        <Text style={styles.detailValue}>
                          {formatDate(res.reservationTime)}
                        </Text>
                      </View>
                    </View>

                    <View style={styles.detailItem}>
                      <Clock
                        size={17}
                        color={COLORS.orange}
                      />

                      <View style={styles.detailTextContainer}>
                        <Text style={styles.detailLabel}>
                          {t('Giờ hẹn', 'Time')}
                        </Text>

                        <Text style={styles.detailValue}>
                          {formatTime(res.reservationTime)}
                        </Text>
                      </View>
                    </View>

                    <View style={styles.detailItem}>
                      <Users
                        size={17}
                        color={COLORS.orange}
                      />

                      <View style={styles.detailTextContainer}>
                        <Text style={styles.detailLabel}>
                          {t('Số khách', 'Guests')}
                        </Text>

                        <Text style={styles.detailValue}>
                          {res.partySize} {t('người', 'guests')}
                        </Text>
                      </View>
                    </View>
                  </View>

                  {/* TABLE INFORMATION */}
                  {res.table ? (
                    <View style={styles.tableInfo}>
                      <MapPin
                        size={16}
                        color={COLORS.green}
                      />

                      <Text style={styles.tableInfoText}>
                        {t('Bàn của bạn:', 'Your Table:')}{' '}
                        <Text style={styles.tableInfoStrong}>
                          {res.table.tableNumber || res.table.name}
                          {' '}
                          ({t('Tầng', 'Floor')} {res.table.floor})
                        </Text>
                      </Text>
                    </View>
                  ) : (
                    <View style={styles.tablePending}>
                      <Clock
                        size={14}
                        color={COLORS.amber}
                      />

                      <Text style={styles.tablePendingText}>
                        {t(
                          'Nhà hàng đang sắp xếp vị trí bàn phù hợp nhất...',
                          'Table assignment in progress...',
                        )}
                      </Text>
                    </View>
                  )}

                  {/* SPECIAL REQUEST */}
                  {res.specialRequest ? (
                    <View style={styles.specialRequest}>
                      <Text style={styles.specialRequestLabel}>
                        {t('Yêu cầu đặc biệt', 'Special Request')}
                      </Text>

                      <Text style={styles.specialRequestText}>
                        {res.specialRequest}
                      </Text>
                    </View>
                  ) : null}

                  {res.reservationItems?.length ? (
                    <View style={styles.preOrderSection}>
                      <Text style={styles.specialRequestLabel}>
                        {t('Món đặt trước', 'Pre-ordered dishes')}
                      </Text>
                      {res.reservationItems.map((item) => (
                        <Text key={`${res.id}-${item.menuItemId}`} style={styles.specialRequestText}>
                          {item.quantity} × {item.menuItem?.name ?? t('Món ăn', 'Dish')} · {formatMoney(item.unitPrice)}
                        </Text>
                      ))}
                    </View>
                  ) : null}

                  {res.isRejected ? (
                    <View
                      style={{
                        backgroundColor: '#FEF2F2',
                        borderColor: '#FECACA',
                        borderWidth: 1,
                        borderRadius: 10,
                        paddingHorizontal: 12,
                        paddingVertical: 8,
                      }}
                    >
                      <Text style={{ fontSize: 12, fontWeight: '800', color: '#DC2626' }}>
                        {t('Lý do từ chối: ', 'Rejection reason: ')}
                        {res.rejectionReason || t('Không thể tiếp nhận đặt bàn.', 'Unable to accommodate.')}
                      </Text>
                    </View>
                  ) : null}

                  {Number(res.depositAmount) > 0 ? (
                    <View style={styles.depositInfo}>
                      <Text style={styles.depositInfoText}>
                        {(() => {
                          const total = parseValidPrice(res.preOrderTotal)
                          const deposit = parseValidPrice(res.depositAmount) ?? 0
                          const remaining =
                            total !== null
                              ? (parseValidPrice(res.remainingAmount) ??
                                calculateReservationRemainingUSD(total, deposit))
                              : null
                          const depStatusText =
                            res.depositStatus === 'PAID'
                              ? t('Đã thanh toán', 'Paid')
                              : res.paymentInfo?.paymentStatus === 'PENDING_VERIFICATION'
                                ? t('Chờ xác nhận chuyển khoản', 'Awaiting verification')
                                : res.status === 'PENDING'
                                  ? t('Chờ Quản lý duyệt đơn', 'Awaiting Manager approval')
                                  : t('Chưa thanh toán cọc', 'Deposit unpaid')
                          const parts = [
                            ...(total !== null ? [`${t('Tổng', 'Total')}: ${formatMoney(total)}`] : []),
                            `${t('Tiền cọc', 'Deposit')}: ${formatMoney(deposit)}`,
                            ...(remaining !== null ? [`${t('Còn lại', 'Remaining')}: ${formatMoney(remaining)}`] : []),
                            `${t('Trạng thái', 'Status')}: ${depStatusText}`,
                          ]
                          return parts.join(' · ')
                        })()}
                      </Text>
                    </View>
                  ) : null}

                  {/* ACTIONS */}
                  <View style={styles.cardActions}>
                    {res.status === 'CONFIRMED' &&
                    Number(res.depositAmount) > 0 &&
                    res.depositStatus === 'PENDING' ? (
                      <Pressable
                        style={{
                          flexDirection: 'row',
                          alignItems: 'center',
                          gap: 6,
                          backgroundColor: '#D95D16',
                          paddingHorizontal: 14,
                          paddingVertical: 10,
                          borderRadius: 10,
                        }}
                        onPress={() =>
                          navigation.navigate('ReservationPayment', {
                            reservationId: res.id,
                          })
                        }
                      >
                        <Text style={{ fontSize: 13, fontWeight: '800', color: '#FFFFFF' }}>
                          {t('Tiến hành đặt cọc', 'Proceed to Deposit')}
                        </Text>

                        <ChevronRight
                          size={15}
                          color={COLORS.white}
                        />
                      </Pressable>
                    ) : (
                      <Pressable
                        style={styles.detailsButton}
                        onPress={() =>
                          handleOpenReservation(res)
                        }
                      >
                        <Text style={styles.detailsButtonText}>
                          {t('Xem chi tiết', 'View details')}
                        </Text>

                        <ChevronRight
                          size={15}
                          color={COLORS.white}
                        />
                      </Pressable>
                    )}

                    {res.status === 'PENDING' && (
                      <Pressable
                        style={styles.cancelButton}
                        onPress={() =>
                          handleCancelReservation(res)
                        }
                        disabled={cancelMutation.isPending}
                      >
                        {cancelMutation.isPending ? (
                          <ActivityIndicator
                            size="small"
                            color={COLORS.red}
                          />
                        ) : (
                          <XCircle
                            size={16}
                            color={COLORS.red}
                          />
                        )}

                        <Text style={styles.cancelButtonText}>
                          {t('Hủy đặt bàn', 'Cancel')}
                        </Text>
                      </Pressable>
                    )}
                  </View>
                </View>
              )
            })}
          </View>
        )}

        {/* FOOTER NOTE */}
        <View style={styles.footerNote}>
          <ShieldCheck
            size={17}
            color={COLORS.green}
          />

          <Text style={styles.footerNoteText}>
            {t(
              'Thông tin đặt bàn được đồng bộ từ hệ thống ROMS.',
              'Reservation information is synchronized with the ROMS system.',
            )}
          </Text>
        </View>
      </ScrollView>
    </View>
  )
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: COLORS.background,
  },

  scrollContent: {
    paddingHorizontal: 16,
    paddingTop: 18,
    paddingBottom: 35,
  },

  // Login
  loginContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 28,
  },

  loginIcon: {
    width: 70,
    height: 70,
    borderRadius: 35,
    backgroundColor: '#FFEDD5',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 20,
  },

  loginTitle: {
    fontSize: 23,
    fontWeight: '800',
    color: COLORS.dark,
    textAlign: 'center',
  },

  loginDescription: {
    fontSize: 13,
    color: COLORS.muted,
    textAlign: 'center',
    lineHeight: 21,
    marginTop: 10,
  },

  loginButton: {
    width: '100%',
    backgroundColor: COLORS.orange,
    paddingVertical: 15,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 22,
  },

  loginButtonText: {
    color: COLORS.white,
    fontSize: 14,
    fontWeight: '800',
  },

  // Profile
  profileCard: {
    backgroundColor: COLORS.white,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 17,
    marginBottom: 25,
    gap: 16,
  },

  profileMain: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },

  avatar: {
    width: 62,
    height: 62,
    borderRadius: 16,
    backgroundColor: COLORS.dark,
    alignItems: 'center',
    justifyContent: 'center',
  },

  avatarText: {
    color: '#FDBA74',
    fontSize: 27,
    fontWeight: '800',
  },

  profileInfo: {
    flex: 1,
    gap: 5,
  },

  profileNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },

  profileName: {
    flexShrink: 1,
    color: COLORS.dark,
    fontSize: 17,
    fontWeight: '800',
  },

  roleBadge: {
    alignSelf: 'flex-start',
    backgroundColor: COLORS.orangeLight,
    borderWidth: 1,
    borderColor: '#FED7AA',
    borderRadius: 20,
    paddingHorizontal: 9,
    paddingVertical: 3,
  },

  roleBadgeText: {
    color: COLORS.orangeDark,
    fontSize: 9,
    fontWeight: '800',
  },

  profileContact: {
    color: COLORS.muted,
    fontSize: 11,
  },

  bookingTotal: {
    backgroundColor: '#FAFAF9',
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    paddingHorizontal: 13,
    paddingVertical: 11,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },

  bookingTotalLabel: {
    color: COLORS.muted,
    fontSize: 12,
  },

  bookingTotalValue: {
    color: COLORS.orangeDark,
    fontSize: 17,
    fontWeight: '900',
  },

  // Header
  pageHeader: {
    marginBottom: 19,
    paddingBottom: 18,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },

  pageTitle: {
    color: COLORS.dark,
    fontSize: 22,
    fontWeight: '900',
    lineHeight: 30,
  },

  pageDescription: {
    color: COLORS.muted,
    fontSize: 12,
    lineHeight: 19,
    marginTop: 7,
  },

  headerActions: {
    flexDirection: 'row',
    gap: 9,
    marginTop: 15,
  },

  refreshButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 11,
    paddingHorizontal: 13,
    paddingVertical: 11,
  },

  disabledButton: {
    opacity: 0.6,
  },

  refreshButtonText: {
    color: COLORS.dark,
    fontSize: 11,
    fontWeight: '800',
  },

  bookButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    backgroundColor: COLORS.orange,
    borderRadius: 11,
    paddingHorizontal: 10,
    paddingVertical: 11,
  },

  bookButtonText: {
    color: COLORS.white,
    fontSize: 11,
    fontWeight: '800',
  },

  // States
  stateCard: {
    minHeight: 190,
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 25,
  },

  stateText: {
    color: COLORS.muted,
    fontSize: 12,
    textAlign: 'center',
    lineHeight: 19,
    marginTop: 12,
  },

  retryButton: {
    backgroundColor: COLORS.orange,
    borderRadius: 10,
    paddingHorizontal: 20,
    paddingVertical: 11,
    marginTop: 16,
  },

  retryButtonText: {
    color: COLORS.white,
    fontSize: 12,
    fontWeight: '800',
  },

  // Empty
  emptyCard: {
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 20,
    paddingHorizontal: 20,
    paddingVertical: 35,
    alignItems: 'center',
  },

  emptyIcon: {
    width: 68,
    height: 68,
    borderRadius: 34,
    backgroundColor: COLORS.orangeLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 17,
  },

  emptyTitle: {
    color: COLORS.dark,
    fontSize: 17,
    fontWeight: '800',
    textAlign: 'center',
  },

  emptyDescription: {
    color: COLORS.muted,
    fontSize: 12,
    textAlign: 'center',
    lineHeight: 20,
    marginTop: 8,
  },

  emptyBookButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: COLORS.dark,
    borderRadius: 11,
    paddingHorizontal: 18,
    paddingVertical: 13,
    marginTop: 21,
  },

  emptyBookButtonText: {
    color: COLORS.white,
    fontSize: 12,
    fontWeight: '800',
  },

  // Reservation cards
  reservationList: {
    gap: 15,
  },

  reservationCard: {
    backgroundColor: COLORS.white,
    borderRadius: 17,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 15,
    gap: 16,
  },

  reservationTop: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 8,
  },

  reservationIdBadge: {
    backgroundColor: COLORS.orangeLight,
    borderWidth: 1,
    borderColor: '#FED7AA',
    borderRadius: 7,
    paddingHorizontal: 9,
    paddingVertical: 6,
  },

  reservationIdText: {
    color: COLORS.orangeDark,
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 0.5,
  },

  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderWidth: 1,
    borderRadius: 20,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },

  statusDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },

  statusText: {
    fontSize: 10,
    fontWeight: '800',
  },

  // Details
  detailsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 15,
  },

  detailItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    minWidth: '43%',
  },

  detailTextContainer: {
    flex: 1,
  },

  detailLabel: {
    color: '#A8A29E',
    fontSize: 9,
    fontWeight: '800',
    textTransform: 'uppercase',
    marginBottom: 4,
  },

  detailValue: {
    color: COLORS.dark,
    fontSize: 12,
    fontWeight: '700',
  },

  // Table
  tableInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: COLORS.greenLight,
    borderWidth: 1,
    borderColor: '#A7F3D0',
    borderRadius: 10,
    paddingHorizontal: 11,
    paddingVertical: 10,
  },

  tableInfoText: {
    flex: 1,
    color: '#065F46',
    fontSize: 11,
  },

  tableInfoStrong: {
    color: '#064E3B',
    fontWeight: '900',
  },

  tablePending: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    backgroundColor: '#FAFAF9',
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 9,
    paddingHorizontal: 10,
    paddingVertical: 9,
  },

  tablePendingText: {
    flex: 1,
    color: COLORS.muted,
    fontSize: 10,
    lineHeight: 16,
  },

  // Special request
  specialRequest: {
    backgroundColor: '#FFFBEB',
    borderWidth: 1,
    borderColor: '#FDE68A',
    borderRadius: 9,
    padding: 10,
    gap: 5,
  },

  specialRequestLabel: {
    color: '#92400E',
    fontSize: 10,
    fontWeight: '800',
  },

  specialRequestText: {
    color: '#57534E',
    fontSize: 11,
    lineHeight: 17,
  },

  preOrderSection: {
    backgroundColor: COLORS.grayLight,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 9,
    padding: 10,
    gap: 5,
  },

  depositInfo: {
    backgroundColor: COLORS.blueLight,
    borderWidth: 1,
    borderColor: '#BFDBFE',
    borderRadius: 9,
    padding: 10,
  },

  depositInfoText: {
    color: COLORS.blue,
    fontSize: 11,
    fontWeight: '700',
  },

  // Actions
  cardActions: {
    borderTopWidth: 1,
    borderTopColor: '#F0EEEB',
    paddingTop: 13,
    gap: 10,
  },

  detailsButton: {
    backgroundColor: COLORS.orange,
    borderRadius: 10,
    minHeight: 43,
    paddingHorizontal: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },

  detailsButtonText: {
    color: COLORS.white,
    fontSize: 11,
    fontWeight: '800',
  },

  cancelButton: {
    alignSelf: 'flex-end',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 8,
    paddingVertical: 7,
  },

  cancelButtonText: {
    color: COLORS.red,
    fontSize: 11,
    fontWeight: '700',
  },

  // Footer
  footerNote: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginTop: 22,
    paddingHorizontal: 10,
  },

  footerNoteText: {
    flex: 1,
    color: COLORS.muted,
    fontSize: 10,
    lineHeight: 16,
  },
})
