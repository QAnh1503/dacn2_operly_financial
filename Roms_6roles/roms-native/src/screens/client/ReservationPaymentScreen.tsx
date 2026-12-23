import React, { useCallback, useState } from 'react'
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native'
import { useNavigation, useRoute } from '@react-navigation/native'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import {
  ArrowLeft,
  Calendar,
  CheckCircle2,
  Clock,
  Phone,
  QrCode,
  ShieldCheck,
  User as UserIcon,
} from 'lucide-react-native'

import QrMatrixSvg from '@/components/common/QrMatrixSvg'
import { useClientLocale } from '@/contexts/ClientLocaleContext'
import { useSocketMultiple } from '@/hooks/useSocket'
import { reservationService } from '@/services/modules/reservationService'
import { formatCustomerUSD, parseValidPrice } from '@/utils/formatCustomerUSD'

const C = {
  bg: '#F7F5F2',
  surface: '#FFFFFF',
  ink: '#171717',
  muted: '#6B6660',
  border: '#E5E7E8',
  orange: '#D95D16',
  orangeSoft: '#FFF3EC',
  orangeBorder: '#F5C4A7',
  successBg: '#ECFDF5',
  successText: '#047857',
  successBorder: '#A7F3D0',
  warnBg: '#FFFBEB',
  warnText: '#92400E',
  red: '#DC2626',
  redBg: '#FEF2F2',
}

function formatVietnamDateTime(iso: string) {
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return '--'
  return new Intl.DateTimeFormat('vi-VN', {
    timeZone: 'Asia/Ho_Chi_Minh',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(d)
}

export default function ReservationPaymentScreen() {
  const navigation = useNavigation<any>()
  const route = useRoute<any>()
  const queryClient = useQueryClient()
  const { t } = useClientLocale()
  const reservationId = String(route.params?.reservationId ?? '')

  const [transferRefInput, setTransferRefInput] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null)

  const reservationQuery = useQuery({
    queryKey: ['reservation-detail', reservationId],
    queryFn: () => reservationService.getById(reservationId),
    enabled: Boolean(reservationId),
    refetchInterval: 8000,
  })

  const paymentQuery = useQuery({
    queryKey: ['reservation-deposit-payment', reservationId],
    queryFn: () => reservationService.initiateDepositPayment(reservationId),
    enabled:
      Boolean(reservationId) &&
      reservationQuery.data?.status === 'CONFIRMED' &&
      reservationQuery.data?.depositStatus !== 'PAID' &&
      Number(reservationQuery.data?.depositAmount ?? 0) > 0,
    retry: 1,
  })

  const refreshAll = useCallback(() => {
    void queryClient.invalidateQueries({ queryKey: ['reservation-detail', reservationId] })
    void queryClient.invalidateQueries({ queryKey: ['reservation-deposit-payment', reservationId] })
    void queryClient.invalidateQueries({ queryKey: ['my-reservations'] })
  }, [queryClient, reservationId])

  useSocketMultiple([
    {
      name: 'reservation:updated',
      handler: (payload: any) => {
        if (!payload?.reservationId || payload.reservationId === reservationId) {
          refreshAll()
        }
      },
    },
    { name: 'connect', handler: refreshAll },
  ])

  const reservation = reservationQuery.data
  const payment = paymentQuery.data
  const isPaid =
    reservation?.depositStatus === 'PAID' || reservation?.paymentInfo?.paymentStatus === 'PAID'
  const isPendingVerification =
    !isPaid &&
    (reservation?.paymentInfo?.paymentStatus === 'PENDING_VERIFICATION' ||
      payment?.paymentStatus === 'PENDING_VERIFICATION' ||
      Boolean(payment?.transferSubmittedAt))

  const qrPayload = payment?.qrPayload ?? reservation?.paymentInfo?.qrPayload ?? ''
  const paymentReference =
    payment?.paymentReference ?? reservation?.paymentInfo?.paymentReference ?? ''
  const qrSize = 200

  const displayFeedback = isPaid
    ? {
        type: 'ok' as const,
        text: t(
          'Tiền đặt cọc đã được Quản lý / Thu ngân xác nhận thanh toán thành công.',
          'Your deposit payment has been verified and confirmed.',
        ),
      }
    : feedback

  const handleCompletePayment = async () => {
    if (!reservationId || submitting) return
    setSubmitting(true)
    setFeedback(null)
    try {
      const res = await reservationService.completeDepositPayment(reservationId, {
        transferReference: transferRefInput.trim() || undefined,
      })
      refreshAll()
      if (res.paid) {
        setFeedback({
          type: 'ok',
          text: res.emailSent
            ? t(
                'Thanh toán đã được xác nhận và email biên lai đã được gửi tới tài khoản của bạn.',
                'Payment verified and receipt email sent to your account.',
              )
            : t(
                'Thanh toán đặt cọc đã được xác nhận hợp lệ.',
                'Deposit payment verified.',
              ),
        })
      } else {
        setFeedback({
          type: 'ok',
          text:
            res.message ||
            t(
              'Đã gửi yêu cầu hoàn tất thanh toán. Chờ Quản lý hoặc Thu ngân xác nhận giao dịch.',
              'Payment completion submitted. Waiting for Manager/Cashier verification.',
            ),
        })
      }
    } catch (err: any) {
      const msg =
        err?.response?.data?.message ||
        t('Không thể xử lý hoàn tất thanh toán lúc này.', 'Could not complete deposit payment.')
      setFeedback({ type: 'err', text: String(msg) })
    } finally {
      setSubmitting(false)
    }
  }

  if (reservationQuery.isLoading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={C.orange} />
        <Text style={styles.mutedText}>
          {t('Đang tải chi tiết bill đặt cọc...', 'Loading deposit bill...')}
        </Text>
      </View>
    )
  }

  if (!reservation) {
    return (
      <View style={styles.center}>
        <Text style={styles.errorText}>
          {t('Không tìm thấy thông tin đặt bàn.', 'Reservation not found.')}
        </Text>
        <Pressable style={styles.backBtn} onPress={() => navigation.goBack()}>
          <Text style={styles.backBtnText}>{t('Quay lại', 'Go back')}</Text>
        </Pressable>
      </View>
    )
  }

  const items = reservation.reservationItems ?? []
  const computedPreOrder = items.reduce(
    (sum, item) => sum + (parseValidPrice(item.unitPrice) ?? 0) * Number(item.quantity ?? 0),
    0,
  )
  const depositAmt = Number(reservation.depositAmount ?? 0)
  const preOrderTotal = parseValidPrice(reservation.preOrderTotal) ?? computedPreOrder
  const remainingAmt =
    parseValidPrice(reservation.remainingAmount) ?? Math.max(0, preOrderTotal - depositAmt)

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.container}>
      <Pressable style={styles.topBack} onPress={() => navigation.goBack()}>
        <ArrowLeft size={16} color={C.ink} />
        <Text style={styles.topBackText}>
          {t('Quay lại Đặt bàn của tôi', 'Back to My Reservations')}
        </Text>
      </Pressable>

      <View style={styles.headerBanner}>
        <View style={styles.headerBadge}>
          <QrCode size={14} color={C.orange} />
          <Text style={styles.headerBadgeText}>
            {t('CHI TIẾT ĐẶT CỌC', 'RESERVATION DEPOSIT BILL')}
          </Text>
        </View>
        <Text style={styles.headerTitle}>
          #{reservation.id.slice(0, 8).toUpperCase()} — {reservation.guestName}
        </Text>
        <Text style={styles.headerSub}>
          {t(
            'Đặt bàn đã được Quản lý duyệt. Kiểm tra hóa đơn đặt trước và hoàn tất thanh toán cọc 30%.',
            'Approved by Manager. Review the pre-order deposit bill and complete your 30% deposit.',
          )}
        </Text>
      </View>

      {displayFeedback && (
        <View
          style={[
            styles.feedbackBox,
            displayFeedback.type === 'ok' ? styles.feedbackOk : styles.feedbackErr,
          ]}
        >
          <Text
            style={[
              styles.feedbackText,
              { color: displayFeedback.type === 'ok' ? C.successText : C.red },
            ]}
          >
            {displayFeedback.text}
          </Text>
        </View>
      )}

      {/* CUSTOMER & RESERVATION INFO */}
      <View style={styles.card}>
        <View style={styles.statusRow}>
          <Text style={styles.sectionLabel}>
            {t('THÔNG TIN ĐẶT BÀN', 'RESERVATION INFORMATION')}
          </Text>
          <View
            style={[
              styles.statusPill,
              isPaid
                ? styles.pillPaid
                : isPendingVerification
                  ? styles.pillVerify
                  : styles.pillPending,
            ]}
          >
            {isPaid ? (
              <CheckCircle2 size={13} color={C.successText} />
            ) : (
              <Clock size={13} color={isPendingVerification ? C.warnText : C.orange} />
            )}
            <Text
              style={[
                styles.statusPillText,
                { color: isPaid ? C.successText : isPendingVerification ? C.warnText : C.orange },
              ]}
            >
              {isPaid
                ? t('Đã thanh toán', 'Paid')
                : isPendingVerification
                  ? t('Chờ xác nhận giao dịch', 'Awaiting verification')
                  : t('Chờ thanh toán cọc', 'Awaiting deposit')}
            </Text>
          </View>
        </View>

        <View style={styles.infoGrid}>
          <View style={styles.infoLine}>
            <UserIcon size={14} color={C.orange} />
            <Text style={styles.rowLabel}>{t('Khách hàng:', 'Customer:')}</Text>
            <Text style={styles.rowValue}>{reservation.guestName}</Text>
          </View>
          <View style={styles.infoLine}>
            <Phone size={14} color={C.orange} />
            <Text style={styles.rowLabel}>{t('Số điện thoại:', 'Phone:')}</Text>
            <Text style={styles.rowValue}>{reservation.guestPhone}</Text>
          </View>
          <View style={styles.infoLine}>
            <Calendar size={14} color={C.orange} />
            <Text style={styles.rowLabel}>{t('Ngày & giờ:', 'Date & time:')}</Text>
            <Text style={styles.rowValue}>
              {formatVietnamDateTime(reservation.reservationTime)} • {reservation.partySize}{' '}
              {t('khách', 'guests')}
            </Text>
          </View>
        </View>
      </View>

      {/* PRE-ORDER DISHES BILL */}
      <View style={styles.card}>
        <Text style={styles.sectionLabel}>
          {t('HÓA ĐƠN MÓN ĐẶT TRƯỚC', 'PRE-ORDER ITEMS BILL')} ({items.length})
        </Text>

        {items.length > 0 ? (
          <View style={styles.billTable}>
            <View style={styles.billTableHead}>
              <Text style={[styles.billHeadText, { flex: 2 }]}>{t('Món ăn', 'Dish')}</Text>
              <Text style={[styles.billHeadText, { width: 40, textAlign: 'center' }]}>
                {t('SL', 'Qty')}
              </Text>
              <Text style={[styles.billHeadText, { width: 72, textAlign: 'right' }]}>
                {t('Đơn giá', 'Price')}
              </Text>
              <Text style={[styles.billHeadText, { width: 82, textAlign: 'right' }]}>
                {t('Thành tiền', 'Total')}
              </Text>
            </View>

            {items.map((item, idx) => {
              const unit = parseValidPrice(item.unitPrice) ?? 0
              const lineTotal = unit * Number(item.quantity ?? 0)
              return (
                <View key={`${item.menuItemId}-${idx}`} style={styles.billRow}>
                  <Text style={[styles.billCellName, { flex: 2 }]} numberOfLines={2}>
                    {item.menuItem?.name ?? t('Món đặt trước', 'Pre-order item')}
                  </Text>
                  <Text style={[styles.billCell, { width: 40, textAlign: 'center' }]}>
                    {item.quantity}
                  </Text>
                  <Text style={[styles.billCell, { width: 72, textAlign: 'right' }]}>
                    {formatCustomerUSD(unit)}
                  </Text>
                  <Text style={[styles.billCellStrong, { width: 82, textAlign: 'right' }]}>
                    {formatCustomerUSD(lineTotal)}
                  </Text>
                </View>
              )
            })}
          </View>
        ) : (
          <Text style={styles.mutedText}>
            {t('Không có món đặt trước.', 'No pre-order dishes.')}
          </Text>
        )}

        <View style={styles.totalsBox}>
          <View style={styles.rowBetween}>
            <Text style={styles.rowLabel}>{t('Tổng giá trị món đặt trước', 'Pre-order subtotal')}</Text>
            <Text style={styles.rowValue}>{formatCustomerUSD(preOrderTotal)}</Text>
          </View>
          <View style={styles.rowBetween}>
            <Text style={styles.rowLabel}>{t('Số tiền còn lại (thanh toán tại quán)', 'Remaining balance')}</Text>
            <Text style={styles.rowValue}>{formatCustomerUSD(remainingAmt)}</Text>
          </View>
          {paymentReference ? (
            <View style={styles.rowBetween}>
              <Text style={styles.rowLabel}>{t('Mã tham chiếu giao dịch', 'Payment reference')}</Text>
              <Text style={styles.refValue}>{paymentReference}</Text>
            </View>
          ) : null}
          <View style={styles.amountBox}>
            <Text style={styles.amountCaption}>
              {t('Số tiền cần đặt cọc (30% nếu > $50)', 'Required deposit (30% if > $50)')}
            </Text>
            <Text style={styles.amountMain}>{formatCustomerUSD(depositAmt)}</Text>
          </View>
        </View>
      </View>

      {isPaid ? (
        <View style={[styles.card, styles.paidCard]}>
          <CheckCircle2 size={36} color={C.successText} />
          <Text style={styles.paidTitle}>
            {t('Đã thanh toán đặt cọc thành công', 'Deposit payment confirmed')}
          </Text>
          <Text style={styles.paidSub}>
            {t(
              'Giao dịch đặt cọc đã được xác nhận và biên lai thanh toán đã gửi qua email của bạn.',
              'Your deposit payment is verified and receipt email has been dispatched.',
            )}
          </Text>
          <Pressable
            style={[styles.submitBtn, { backgroundColor: C.ink, alignSelf: 'center', marginTop: 6 }]}
            onPress={handleCompletePayment}
            disabled={submitting}
          >
            <ShieldCheck size={16} color="#FFFFFF" />
            <Text style={styles.submitBtnText}>
              {t('Kiểm tra biên lai & Hoàn tất thanh toán', 'Verify Receipt & Complete')}
            </Text>
          </Pressable>
        </View>
      ) : reservation.status !== 'CONFIRMED' ? (
        <View style={styles.card}>
          <Text style={styles.errorText}>
            {t(
              'Đặt bàn phải được Quản lý duyệt trước khi tạo mã QR đặt cọc.',
              'Reservation must be approved by Manager before generating deposit QR.',
            )}
          </Text>
        </View>
      ) : paymentQuery.isLoading ? (
        <View style={styles.card}>
          <ActivityIndicator size="small" color={C.orange} />
          <Text style={styles.mutedText}>
            {t('Đang tạo mã QR gắn với đặt bàn...', 'Generating reservation payment QR...')}
          </Text>
        </View>
      ) : paymentQuery.isError || !qrPayload ? (
        <View style={styles.card}>
          <Text style={styles.errorText}>
            {t('Không thể khởi tạo thông tin thanh toán đặt cọc.', 'Unable to initialize deposit payment.')}
          </Text>
          <Pressable style={styles.retryBtn} onPress={() => paymentQuery.refetch()}>
            <Text style={styles.retryBtnText}>{t('Thử lại', 'Retry')}</Text>
          </Pressable>
        </View>
      ) : (
        <View style={styles.card}>
          <Text style={styles.sectionLabel}>
            {t('MÃ QR CHUYỂN KHOẢN ĐẶT CỌC (MÃ MINH HỌA)', 'DEPOSIT PAYMENT QR')}
          </Text>
          <Text style={styles.qrDesc}>
            {t(
              'Quét mã QR theo đúng mã đặt bàn và số tiền đặt cọc bên dưới. Trạng thái chỉ chuyển sang Đã thanh toán sau khi Quản lý hoặc Thu ngân xác nhận giao dịch.',
              'Use this reservation-bound QR. Status updates to PAID only after Manager/Cashier verification.',
            )}
          </Text>
          <View style={styles.qrWrap}>
            <QrMatrixSvg value={qrPayload} size={qrSize} color={C.ink} />
          </View>
          <Text style={styles.qrCodeText}>{qrPayload}</Text>

          <View style={styles.transferSection}>
            <Text style={styles.inputLabel}>
              {t('Mã giao dịch chuyển khoản / ghi chú (tùy chọn)', 'Transfer reference / note (optional)')}
            </Text>
            <TextInput
              style={styles.input}
              value={transferRefInput}
              onChangeText={setTransferRefInput}
              placeholder={paymentReference || 'ROMS-DEP-...'}
              placeholderTextColor={C.muted}
              editable={!submitting && !isPendingVerification}
            />
            <Pressable
              style={[
                styles.submitBtn,
                submitting && styles.submitBtnDisabled,
                isPendingVerification && { backgroundColor: '#171717' },
              ]}
              onPress={handleCompletePayment}
              disabled={submitting}
            >
              {submitting ? (
                <ActivityIndicator size="small" color="#FFFFFF" />
              ) : (
                <>
                  <ShieldCheck size={16} color="#FFFFFF" />
                  <Text style={styles.submitBtnText}>
                    {isPendingVerification
                      ? t('Hoàn tất thanh toán (Chờ xác nhận)', 'Complete Payment (Awaiting Verification)')
                      : t('Hoàn tất thanh toán', 'Complete Payment')}
                  </Text>
                </>
              )}
            </Pressable>
          </View>
        </View>
      )}
    </ScrollView>
  )
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: C.bg },
  container: { maxWidth: 740, width: '100%', alignSelf: 'center', padding: 16, gap: 14, paddingBottom: 36 },
  center: { flex: 1, backgroundColor: C.bg, alignItems: 'center', justifyContent: 'center', padding: 24, gap: 12 },
  topBack: { flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'flex-start', paddingVertical: 6 },
  topBackText: { fontSize: 13, fontWeight: '700', color: C.ink },
  headerBanner: { backgroundColor: C.ink, borderRadius: 16, padding: 18, gap: 6 },
  headerBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    alignSelf: 'flex-start',
    backgroundColor: '#262626',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  headerBadgeText: { fontSize: 11, fontWeight: '800', color: C.orange, letterSpacing: 0.5 },
  headerTitle: { fontSize: 19, fontWeight: '800', color: '#FFFFFF', marginTop: 2 },
  headerSub: { fontSize: 13, color: '#D4D4D4', lineHeight: 19 },
  feedbackBox: { borderRadius: 12, padding: 12, borderWidth: 1 },
  feedbackOk: { backgroundColor: C.successBg, borderColor: C.successBorder },
  feedbackErr: { backgroundColor: C.redBg, borderColor: '#FECACA' },
  feedbackText: { fontSize: 13, fontWeight: '700' },
  card: {
    backgroundColor: C.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: C.border,
    padding: 18,
    gap: 10,
  },
  statusRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  sectionLabel: { fontSize: 11, fontWeight: '800', color: C.muted, letterSpacing: 0.6 },
  statusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    borderWidth: 1,
  },
  pillPaid: { backgroundColor: C.successBg, borderColor: C.successBorder },
  pillVerify: { backgroundColor: C.warnBg, borderColor: '#FDE68A' },
  pillPending: { backgroundColor: C.orangeSoft, borderColor: C.orangeBorder },
  statusPillText: { fontSize: 11, fontWeight: '800' },
  infoGrid: { gap: 8, marginTop: 2 },
  infoLine: { flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' },
  billTable: { borderWidth: 1, borderColor: C.border, borderRadius: 10, overflow: 'hidden' },
  billTableHead: {
    flexDirection: 'row',
    backgroundColor: '#F5F5F4',
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: C.border,
  },
  billHeadText: { fontSize: 11, fontWeight: '800', color: C.muted },
  billRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 9,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  billCellName: { fontSize: 13, fontWeight: '700', color: C.ink },
  billCell: { fontSize: 12, color: C.muted },
  billCellStrong: { fontSize: 13, fontWeight: '800', color: C.ink },
  totalsBox: { gap: 6, marginTop: 4 },
  amountBox: {
    marginTop: 4,
    backgroundColor: C.orangeSoft,
    borderColor: C.orangeBorder,
    borderWidth: 1,
    borderRadius: 12,
    padding: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  amountCaption: { flex: 1, fontSize: 13, fontWeight: '700', color: C.ink },
  amountMain: { fontSize: 22, fontWeight: '900', color: C.orange },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingTop: 2 },
  rowLabel: { fontSize: 13, color: C.muted },
  rowValue: { fontSize: 13, fontWeight: '700', color: C.ink },
  refValue: { fontSize: 13, fontWeight: '800', color: C.orange },
  paidCard: { alignItems: 'center', paddingVertical: 24, gap: 10 },
  paidTitle: { fontSize: 18, fontWeight: '800', color: C.successText },
  paidSub: { fontSize: 13, color: C.muted, textAlign: 'center', lineHeight: 19 },
  qrDesc: { fontSize: 13, color: C.muted, lineHeight: 19 },
  qrWrap: {
    alignSelf: 'center',
    backgroundColor: '#FFFFFF',
    padding: 14,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: C.border,
    marginVertical: 6,
  },
  qrCodeText: { fontSize: 11, color: C.muted, textAlign: 'center', fontFamily: 'monospace' },
  transferSection: { borderTopWidth: 1, borderTopColor: C.border, paddingTop: 14, gap: 8, marginTop: 4 },
  inputLabel: { fontSize: 12, fontWeight: '700', color: C.ink },
  input: {
    borderWidth: 1,
    borderColor: C.border,
    borderRadius: 10,
    backgroundColor: '#FAFAFA',
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    color: C.ink,
  },
  submitBtn: {
    marginTop: 4,
    backgroundColor: C.orange,
    borderRadius: 12,
    paddingVertical: 13,
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  submitBtnDisabled: { backgroundColor: '#525252' },
  submitBtnText: { fontSize: 14, fontWeight: '800', color: '#FFFFFF' },
  mutedText: { fontSize: 13, color: C.muted },
  errorText: { fontSize: 13, fontWeight: '700', color: C.red },
  backBtn: { backgroundColor: C.ink, paddingHorizontal: 16, paddingVertical: 10, borderRadius: 10 },
  backBtnText: { color: '#FFFFFF', fontWeight: '700' },
  retryBtn: {
    alignSelf: 'flex-start',
    backgroundColor: C.orange,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 8,
  },
  retryBtnText: { color: '#FFFFFF', fontWeight: '700', fontSize: 13 },
})
