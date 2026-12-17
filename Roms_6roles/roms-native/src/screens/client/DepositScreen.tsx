
import React, { useEffect, useMemo, useState } from 'react'
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native'
import { useNavigation, useRoute } from '@react-navigation/native'
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  CreditCard,
  QrCode,
  ShieldCheck,
} from 'lucide-react-native'

import { reservationService } from '@/services/modules/reservationService'
import { useCartStore } from '@/stores/cartStore'
import { useClientLocale } from '@/contexts/ClientLocaleContext'
import { useAuth } from '@/hooks/useAuth'
import type { CreateReservationPayload } from '@/types/reservation.types'
import { ROUTES } from '@/constants/routes'

type PaymentMethod = 'vietqr' | 'momo' | 'card'

interface BookingData {
  partySize?: number
  selectedTime?: string
  selectedDate?: number
  selectedMonth?: number
  selectedYear?: number
  fullName?: string
  phone?: string
  note?: string
  preOrderTotal?: number
  preferredFloor?: number
  seatingPreferences?: string[]
  items?: Array<{
    menuItem: {
      id: string
      price: number | string
    }
    quantity: number
    notes?: string
  }>
}

const formatPrice = (value: number) => `$${value.toFixed(2)}`

export default function DepositScreen() {
  const navigation = useNavigation<any>()
  const route = useRoute<any>()

  const { t } = useClientLocale()
  const { user } = useAuth()
  const { clearCart } = useCartStore()

  // Nhận dữ liệu đặt bàn từ màn hình Reservation.
  const bookingData: BookingData = route.params?.reservationDraft
    ?? route.params
    ?? {}

  const [paymentMethod, setPaymentMethod] =
    useState<PaymentMethod>('vietqr')

  const [isSubmitting, setIsSubmitting] = useState(false)
  const [errorMessage, setErrorMessage] = useState('')

  // Tính tiền cọc.
  const preOrderTotal = Number(bookingData.preOrderTotal || 0)

  const depositAmount = useMemo(
    () =>
      preOrderTotal >= 50
        ? Number((preOrderTotal * 0.3).toFixed(2))
        : 0,
    [preOrderTotal],
  )

  // Ghép ngày giờ đặt bàn.
  const now = new Date()

  const year = bookingData.selectedYear || now.getFullYear()
  const month = bookingData.selectedMonth || now.getMonth() + 1
  const day = bookingData.selectedDate || now.getDate()
  const timeStr = bookingData.selectedTime || '18:30'

  const [hours, mins] = timeStr.split(':').map(Number)

  const reservationDateTime = new Date(
    year,
    month - 1,
    day,
    Number.isNaN(hours) ? 12 : hours,
    Number.isNaN(mins) ? 0 : mins,
  )

  // Nếu chưa đăng nhập, chuyển tới Login và giữ bản nháp.
  useEffect(() => {
    if (!user) {
      navigation.replace(ROUTES.AUTH.LOGIN, {
        redirectTo: 'Deposit',
        reservationDraft: bookingData,
        message: t(
          'Vui lòng đăng nhập tài khoản để hoàn tất đặt bàn.',
          'Please log in to complete your table reservation.',
        ),
      })
    }
  }, [user, navigation])

  const getGuestName = () => {
    const authUser = user as any

    return (
      bookingData.fullName?.trim() ||
      authUser?.fullName ||
      authUser?.name ||
      ''
    )
  }

  const getGuestPhone = () => {
    const authUser = user as any

    return (
      bookingData.phone?.trim() ||
      authUser?.phone ||
      ''
    )
  }

  const getFloorName = (floor?: number) => {
    const areaLabels: Record<number, string> = {
      1: t('Tầng 1 - Sảnh chính', 'Floor 1 - Main Hall'),
      2: t('Tầng 2 - Lầu thoáng', 'Floor 2 - Balcony'),
      3: t('Tầng 3 - VIP Rooftop', 'Floor 3 - VIP Rooftop'),
    }

    return floor
      ? areaLabels[floor] || areaLabels[1]
      : areaLabels[1]
  }

  const handleGoBack = () => {
    navigation.navigate(ROUTES.RESERVATION, {
      reservationDraft: bookingData,
    })
  }

  const handleConfirmReservation = async () => {
    if (isSubmitting) return

    const guestName = getGuestName()
    const guestPhone = getGuestPhone()

    if (!guestName || !guestPhone) {
      setErrorMessage(
        t(
          'Thiếu thông tin người đặt. Vui lòng quay lại Bước 1 để điền đầy đủ.',
          'Missing customer information. Please return to Step 1 to fill in your details.',
        ),
      )
      return
    }

    if (!user) {
      navigation.navigate(ROUTES.AUTH.LOGIN, {
        redirectTo: 'Deposit',
        reservationDraft: bookingData,
      })
      return
    }

    try {
      setIsSubmitting(true)
      setErrorMessage('')

      const floorName = bookingData.preferredFloor
        ? getFloorName(bookingData.preferredFloor)
        : null

      const prefList = bookingData.seatingPreferences || []

      const noteParts: string[] = []

      if (floorName) {
        noteParts.push(`[Khu vực: ${floorName}]`)
      }

      if (prefList.length > 0) {
        noteParts.push(`[Sở thích: ${prefList.join(', ')}]`)
      }

      if (bookingData.note?.trim()) {
        noteParts.push(`[Ghi chú: ${bookingData.note.trim()}]`)
      }

      const combinedNotes =
        noteParts.length > 0
          ? noteParts.join(' ')
          : undefined

      if (reservationDateTime.getTime() <= Date.now()) {
        setErrorMessage(
          t(
            'Thời gian đặt bàn phải ở tương lai. Vui lòng quay lại chọn giờ khác.',
            'Reservation time must be in the future. Please select a later time.',
          ),
        )
        setIsSubmitting(false)
        return
      }

      const preOrderItems = (bookingData.items || []).map((item) => ({
        menuItemId: item.menuItem.id,
        quantity: item.quantity,
      }))

      const payload: any = {
        ...(preOrderItems.length > 0 ? { preOrderItems } : {}),
        partySize: bookingData.partySize || 2,
        reservationTime: reservationDateTime.toISOString(),
        ...(combinedNotes ? { specialRequest: combinedNotes } : {}),
      }

      const response = await reservationService.create(payload)

      // Chỉ xóa giỏ hàng sau khi API tạo đặt bàn thành công.
      clearCart()

      // Điều hướng đến màn hình chi tiết đặt bàn.
      navigation.replace('ReservationDetail', {
        reservationId: response.id,
      })
    } catch (error: any) {
      console.error('Lỗi tạo đặt bàn:', error)

      const message = error?.response?.data?.message

      setErrorMessage(
        Array.isArray(message)
          ? message.join(', ')
          : message ||
              t(
                'Không thể tạo đơn đặt bàn. Vui lòng thử lại sau.',
                'Could not create reservation. Please try again later.',
              ),
      )
    } finally {
      setIsSubmitting(false)
    }
  }

  if (!user) {
    return (
      <View style={styles.authLoading}>
        <ActivityIndicator size="large" color="#F97316" />
        <Text style={styles.authLoadingText}>
          {t('Đang chuyển đến đăng nhập...', 'Redirecting to login...')}
        </Text>
      </View>
    )
  }

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      {/* BACK BUTTON */}
      <Pressable
        onPress={handleGoBack}
        style={({ pressed }) => [
          styles.backButton,
          pressed && styles.pressed,
        ]}
      >
        <ArrowLeft size={17} color="#78716C" />
        <Text style={styles.backButtonText}>
          {t('Quay lại chỉnh sửa thông tin', 'Back to Edit Details')}
        </Text>
      </Pressable>

      {/* HEADER */}
      <View style={styles.header}>
        <Text style={styles.stepLabel}>
          {t('BƯỚC 2 / 3', 'STEP 2 OF 3')}
        </Text>

        <Text style={styles.headerTitle}>
          {t(
            'Xác nhận Đặt bàn & Đặt cọc',
            'Reservation Confirmation & Deposit',
          )}
        </Text>

        <Text style={styles.headerDescription}>
          {depositAmount > 0
            ? t(
                'Hoàn tất thanh toán tiền cọc để giữ bàn tại ROMS Restaurant.',
                'Complete your deposit to confirm your table reservation at ROMS Restaurant.',
              )
            : t(
                'Không cần đặt cọc cho đơn dưới $50. Xác nhận để hoàn tất đặt chỗ.',
                'No deposit required for orders under $50. Confirm to complete your reservation.',
              )}
        </Text>
      </View>

      {/* ERROR MESSAGE */}
      {errorMessage !== '' && (
        <View style={styles.errorBox}>
          <AlertCircle size={19} color="#DC2626" />
          <Text style={styles.errorText}>{errorMessage}</Text>
        </View>
      )}

      {/* RESERVATION SUMMARY */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>
          {t('Tóm tắt đặt bàn', 'Reservation Summary')}
        </Text>

        <View style={styles.divider} />

        <SummaryRow
          label={t('Khách hàng:', 'Customer:')}
          value={
            bookingData.fullName ||
            t('Chưa có tên', 'No name')
          }
        />

        <SummaryRow
          label={t('Số điện thoại:', 'Phone:')}
          value={
            bookingData.phone ||
            t('Chưa có SĐT', 'No phone')
          }
        />

        <SummaryRow
          label={t('Số người:', 'Party Size:')}
          value={`${bookingData.partySize || 2} ${t('Khách', 'Guests')}`}
        />

        <SummaryRow
          label={t('Ngày & Giờ:', 'Date & Time:')}
          value={`${timeStr} • ${day}/${month}/${year}`}
        />

        <SummaryRow
          label={t('Khu vực mong muốn:', 'Preferred Area:')}
          value={getFloorName(bookingData.preferredFloor)}
          valueColor="#EA580C"
        />

        {/* SEATING PREFERENCES */}
        {!!bookingData.seatingPreferences?.length && (
          <View style={styles.summaryBlock}>
            <Text style={styles.summaryLabel}>
              {t('Sở thích chỗ ngồi:', 'Preferences:')}
            </Text>

            <View style={styles.preferenceList}>
              {bookingData.seatingPreferences.map((preference) => (
                <View key={preference} style={styles.preferenceTag}>
                  <Text style={styles.preferenceText}>
                    {preference}
                  </Text>
                </View>
              ))}
            </View>
          </View>
        )}

        {/* NOTES */}
        {!!bookingData.note?.trim() && (
          <SummaryRow
            label={t('Ghi chú:', 'Notes:')}
            value={bookingData.note}
          />
        )}

        <View style={styles.divider} />

        <SummaryRow
          label={t('Tổng tiền gọi trước:', 'Pre-Order Total:')}
          value={formatPrice(preOrderTotal)}
          bold
        />

        <View style={styles.depositRow}>
          <Text style={styles.depositLabel}>
            {t('Tiền cọc yêu cầu:', 'Deposit Required:')}
          </Text>

          <Text
            style={[
              styles.depositValue,
              depositAmount === 0 && styles.freeDeposit,
            ]}
          >
            {depositAmount > 0
              ? `${formatPrice(depositAmount)} (30%)`
              : t('Miễn phí ($0.00)', 'Free ($0.00)')}
          </Text>
        </View>

        {preOrderTotal < 50 && (
          <Text style={styles.depositHint}>
            *{' '}
            {t(
              'Đơn gọi món dưới $50 không yêu cầu đặt cọc trước.',
              'Pre-orders under $50 do not require a deposit.',
            )}
          </Text>
        )}
      </View>

      {/* PAYMENT METHODS / CONFIRMATION */}
      <View style={styles.card}>
        {depositAmount > 0 ? (
          <>
            <Text style={styles.cardTitle}>
              {t(
                'Phương thức thanh toán cọc',
                'Deposit Payment Methods',
              )}
            </Text>

            <View style={styles.divider} />

            {/* VIETQR */}
            <PaymentOption
              selected={paymentMethod === 'vietqr'}
              onPress={() => setPaymentMethod('vietqr')}
              icon={<QrCode size={24} color="#F97316" />}
              title={t(
                'Chuyển khoản VietQR',
                'Transfer via QR Code (VietQR)',
              )}
              description={t(
                'Quét mã QR để thanh toán',
                'Scan QR code to pay',
              )}
            />

            {/* MOMO */}
            <PaymentOption
              selected={paymentMethod === 'momo'}
              onPress={() => setPaymentMethod('momo')}
              icon={<CreditCard size={24} color="#DB2777" />}
              title="Ví điện tử MoMo / ZaloPay"
              description={t(
                'Thanh toán qua ví điện tử',
                'Pay via digital wallet',
              )}
            />

            {/* CARD */}
            <PaymentOption
              selected={paymentMethod === 'card'}
              onPress={() => setPaymentMethod('card')}
              icon={<CreditCard size={24} color="#57534E" />}
              title={t('Thẻ ngân hàng', 'Bank Card')}
              description={t(
                'Thanh toán bằng thẻ',
                'Pay with bank card',
              )}
            />

            <Pressable
              onPress={handleConfirmReservation}
              disabled={isSubmitting}
              style={({ pressed }) => [
                styles.confirmButton,
                pressed && styles.pressed,
                isSubmitting && styles.disabledButton,
              ]}
            >
              {isSubmitting ? (
                <>
                  <ActivityIndicator color="#FFFFFF" size="small" />
                  <Text style={styles.confirmButtonText}>
                    {t(
                      'Đang xử lý đặt bàn...',
                      'Processing reservation...',
                    )}
                  </Text>
                </>
              ) : (
                <>
                  <ShieldCheck size={19} color="#FFFFFF" />
                  <Text style={styles.confirmButtonText}>
                    {t(
                      `Xác nhận & Cọc $${depositAmount.toFixed(2)}`,
                      `Confirm Payment $${depositAmount.toFixed(2)}`,
                    )}
                  </Text>
                </>
              )}
            </Pressable>
          </>
        ) : (
          <View style={styles.freeDepositContainer}>
            <View style={styles.successIcon}>
              <CheckCircle2 size={33} color="#16A34A" />
            </View>

            <Text style={styles.freeTitle}>
              {t(
                'Sẵn sàng hoàn tất đặt bàn',
                'Ready to Confirm',
              )}
            </Text>

            <Text style={styles.freeDescription}>
              {t(
                'Đơn đặt bàn của bạn không yêu cầu cọc. Bấm nút dưới đây để gửi yêu cầu đặt bàn đến nhà hàng.',
                'Your reservation does not require a deposit. Click below to submit your reservation directly to the restaurant.',
              )}
            </Text>

            <Pressable
              onPress={handleConfirmReservation}
              disabled={isSubmitting}
              style={({ pressed }) => [
                styles.freeConfirmButton,
                pressed && styles.pressed,
                isSubmitting && styles.disabledButton,
              ]}
            >
              {isSubmitting ? (
                <>
                  <ActivityIndicator color="#FBBF24" size="small" />
                  <Text style={styles.freeConfirmText}>
                    {t('Đang gửi đặt bàn...', 'Submitting reservation...')}
                  </Text>
                </>
              ) : (
                <Text style={styles.freeConfirmText}>
                  {t(
                    'Xác nhận đặt bàn ngay',
                    'Confirm Reservation Now',
                  )}
                </Text>
              )}
            </Pressable>
          </View>
        )}
      </View>
    </ScrollView>
  )
}

// SUMMARY ROW
function SummaryRow({
  label,
  value,
  bold = false,
  valueColor,
}: {
  label: string
  value: string
  bold?: boolean
  valueColor?: string
}) {
  return (
    <View style={styles.summaryRow}>
      <Text style={styles.summaryLabel}>{label}</Text>

      <Text
        style={[
          styles.summaryValue,
          bold && styles.boldValue,
          valueColor ? { color: valueColor } : undefined,
        ]}
      >
        {value}
      </Text>
    </View>
  )
}

// PAYMENT OPTION
function PaymentOption({
  selected,
  onPress,
  icon,
  title,
  description,
}: {
  selected: boolean
  onPress: () => void
  icon: React.ReactNode
  title: string
  description: string
}) {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.paymentOption,
        selected && styles.paymentOptionSelected,
        pressed && styles.pressed,
      ]}
    >
      {icon}

      <View style={styles.paymentInfo}>
        <Text style={styles.paymentTitle}>{title}</Text>
        <Text style={styles.paymentDescription}>{description}</Text>
      </View>

      <View
        style={[
          styles.radioOuter,
          selected && styles.radioOuterSelected,
        ]}
      >
        {selected && <View style={styles.radioInner} />}
      </View>
    </Pressable>
  )
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFAF2',
  },
  content: {
    padding: 18,
    paddingBottom: 40,
  },

  authLoading: {
    flex: 1,
    backgroundColor: '#FFFAF2',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
  },
  authLoadingText: {
    color: '#78716C',
    fontSize: 13,
  },

  // Back
  backButton: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 8,
    paddingVertical: 10,
    marginBottom: 20,
  },
  backButtonText: {
    color: '#78716C',
    fontSize: 12,
    fontWeight: '700',
  },
  pressed: {
    opacity: 0.7,
  },

  // Header
  header: {
    alignItems: 'center',
    marginBottom: 25,
    gap: 9,
  },
  stepLabel: {
    color: '#F97316',
    fontSize: 11,
    fontWeight: '900',
    letterSpacing: 2,
  },
  headerTitle: {
    color: '#1C1917',
    fontSize: 26,
    lineHeight: 34,
    fontWeight: '900',
    textAlign: 'center',
  },
  headerDescription: {
    color: '#78716C',
    fontSize: 12,
    lineHeight: 20,
    textAlign: 'center',
  },

  // Card
  card: {
    padding: 19,
    marginBottom: 20,
    backgroundColor: '#FFFFFF',
    borderRadius: 22,
    borderWidth: 1,
    borderColor: '#F5F5F4',
    elevation: 2,
  },
  cardTitle: {
    color: '#1C1917',
    fontSize: 17,
    fontWeight: '800',
  },
  divider: {
    height: 1,
    backgroundColor: '#F5F5F4',
    marginVertical: 16,
  },

  // Summary
  summaryRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 12,
    marginBottom: 14,
  },
  summaryLabel: {
    flex: 1,
    color: '#78716C',
    fontSize: 12,
    lineHeight: 19,
  },
  summaryValue: {
    flex: 1.2,
    color: '#292524',
    fontSize: 12,
    lineHeight: 19,
    fontWeight: '700',
    textAlign: 'right',
  },
  boldValue: {
    fontWeight: '900',
  },
  summaryBlock: {
    marginBottom: 14,
    gap: 8,
  },
  preferenceList: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'flex-end',
    gap: 6,
  },
  preferenceTag: {
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 7,
    backgroundColor: '#F5F5F4',
  },
  preferenceText: {
    color: '#57534E',
    fontSize: 10,
    fontWeight: '700',
  },

  // Deposit
  depositRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    marginTop: 4,
  },
  depositLabel: {
    flex: 1,
    color: '#1C1917',
    fontSize: 13,
    fontWeight: '800',
  },
  depositValue: {
    color: '#F97316',
    fontSize: 19,
    fontWeight: '900',
    textAlign: 'right',
  },
  freeDeposit: {
    color: '#16A34A',
    fontSize: 14,
  },
  depositHint: {
    color: '#A8A29E',
    fontSize: 10,
    fontStyle: 'italic',
    marginTop: 12,
  },

  // Payment
  paymentOption: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 14,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#E7E5E4',
    borderRadius: 16,
    backgroundColor: '#FFFFFF',
  },
  paymentOptionSelected: {
    borderColor: '#F97316',
    backgroundColor: '#FFF7ED',
  },
  paymentInfo: {
    flex: 1,
    gap: 5,
  },
  paymentTitle: {
    color: '#292524',
    fontSize: 12,
    fontWeight: '800',
  },
  paymentDescription: {
    color: '#A8A29E',
    fontSize: 10,
  },
  radioOuter: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: '#D6D3D1',
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioOuterSelected: {
    borderColor: '#F97316',
  },
  radioInner: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: '#F97316',
  },

  // Confirm
  confirmButton: {
    minHeight: 51,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 9,
    padding: 14,
    marginTop: 10,
    borderRadius: 12,
    backgroundColor: '#F97316',
    elevation: 3,
  },
  confirmButtonText: {
    flexShrink: 1,
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '900',
    textAlign: 'center',
  },
  disabledButton: {
    opacity: 0.6,
  },

  // Free deposit
  freeDepositContainer: {
    alignItems: 'center',
    paddingVertical: 10,
    gap: 15,
  },
  successIcon: {
    width: 62,
    height: 62,
    borderRadius: 31,
    backgroundColor: '#DCFCE7',
    alignItems: 'center',
    justifyContent: 'center',
  },
  freeTitle: {
    color: '#1C1917',
    fontSize: 19,
    fontWeight: '900',
    textAlign: 'center',
  },
  freeDescription: {
    color: '#78716C',
    fontSize: 12,
    lineHeight: 20,
    textAlign: 'center',
  },
  freeConfirmButton: {
    width: '100%',
    minHeight: 50,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 13,
    marginTop: 5,
    borderRadius: 12,
    backgroundColor: '#1C1917',
  },
  freeConfirmText: {
    color: '#FBBF24',
    fontSize: 13,
    fontWeight: '900',
  },

  // Error
  errorBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    padding: 14,
    marginBottom: 18,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#FECACA',
    backgroundColor: '#FEF2F2',
  },
  errorText: {
    flex: 1,
    color: '#B91C1C',
    fontSize: 12,
    lineHeight: 19,
  },
})
