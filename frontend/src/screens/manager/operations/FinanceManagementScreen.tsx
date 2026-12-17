'use client'

import { useState } from 'react'
import { Pressable, StyleSheet, Text, View } from 'react-native'
import { Check } from 'lucide-react-native'
import type { Locale } from '../../../i18n/translations'
import { bills, payments, refunds, type BillStatus } from '../../../data/operations'
import { promotions } from '../../../data/promotions'
import { copy, Panel, ScreenFrame, Stat, styles, Tag } from '../ai/shared'

const statusVi: Record<string, string> = {
  UNPAID: 'Chưa thanh toán',
  PARTIALLY_PAID: 'Thanh toán một phần',
  PAID: 'Đã thanh toán',
  VOIDED: 'Đã hủy',
  CASH: 'Tiền mặt',
  BANK_TRANSFER: 'Chuyển khoản',
  VNPAY: 'VNPAY',
  MOMO: 'Momo',
  COMPLETED: 'Hoàn tất',
  PENDING: 'Đang chờ',
  APPROVED: 'Đã duyệt',
}

const billTone = (status: BillStatus) => (status === 'PAID' ? 'green' : status === 'VOIDED' ? 'red' : 'orange')
const currency = (amount: number) => `₫${amount.toLocaleString('en-US')}`

export function FinanceManagementScreen({ locale }: { locale: Locale }) {
  const [refundState, setRefundState] = useState<Record<string, string>>({})
  const label = (value: string) => (locale === 'VI' ? (statusVi[value] ?? value) : value.replaceAll('_', ' '))
  const sales = bills.reduce((sum, bill) => sum + bill.final_amount, 0)
  const discounts = bills.reduce((sum, bill) => sum + bill.discount_amount, 0)

  return (
    <ScreenFrame
      locale={locale}
      title={copy(locale, 'Finance Management', 'Quản lý tài chính')}
      subtitle={copy(
        locale,
        'Bills, payment methods, promotions, and manager-approved refunds.',
        'Hóa đơn, phương thức thanh toán, khuyến mãi và hoàn tiền cần quản lý duyệt.',
      )}
    >
      <View style={styles.statGrid}>
        <Stat
          label={copy(locale, 'Subtotal amount', 'Tạm tính')}
          value={currency(bills.reduce((sum, bill) => sum + bill.subtotal_amount, 0))}
          detail={copy(locale, 'Before discounts', 'Trước giảm giá')}
        />
        <Stat
          label={copy(locale, 'Discount amount', 'Tổng giảm giá')}
          value={currency(discounts)}
          detail={copy(locale, 'Promotions applied', 'Khuyến mãi đã áp dụng')}
          tone="red"
        />
        <Stat
          label={copy(locale, 'Final amount', 'Thành tiền')}
          value={currency(sales)}
          detail={copy(locale, 'Bill totals', 'Tổng hóa đơn')}
          tone="green"
        />
      </View>

      <Panel
        title={copy(locale, 'Bills', 'Hóa đơn')}
        description={copy(
          locale,
          'BillStatus, subtotal, discount, final amount, and split-bill metadata.',
          'BillStatus, tạm tính, giảm giá, thành tiền và thông tin chia hóa đơn.',
        )}
      >
        {bills.map((bill) => (
          <View key={bill.bill_code} style={financeStyles.card}>
            <View style={financeStyles.billTop}>
              <View style={{ flex: 1 }}>
                <Text style={financeStyles.name}>
                  {bill.bill_code} · {bill.table_number}
                </Text>
                <Text style={financeStyles.meta}>
                  {copy(locale, 'Subtotal', 'Tạm tính')} {currency(bill.subtotal_amount)} · {copy(locale, 'Discount', 'Giảm giá')}{' '}
                  {currency(bill.discount_amount)}
                </Text>
              </View>
              <Tag tone={billTone(bill.status)}>{label(bill.status)}</Tag>
            </View>
            <View style={financeStyles.billBottom}>
              <Text style={financeStyles.final}>
                {copy(locale, 'Final', 'Thành tiền')}: {currency(bill.final_amount)}
              </Text>
              {bill.split_bill ? <Tag tone="blue">{copy(locale, 'Split Bill', 'Chia hóa đơn')}</Tag> : null}
            </View>
          </View>
        ))}
      </Panel>

      <Panel
        title={copy(locale, 'Promotions', 'Khuyến mãi')}
        description={copy(
          locale,
          'Promotion records applied to bills and active schedules.',
          'Mã khuyến mãi áp dụng cho hóa đơn và lịch hoạt động.',
        )}
      >
        {promotions.map((promotion) => (
          <View key={promotion.promotion_code} style={financeStyles.payment}>
            <View style={{ flex: 1 }}>
              <Text style={financeStyles.name}>
                {promotion.promotion_code} ·{' '}
                {locale === 'VI'
                  ? ({ 'Weekday lunch offer': 'Ưu đãi bữa trưa ngày thường', 'Birthday celebration': 'Ưu đãi sinh nhật' } as Record<string, string>)[
                      promotion.name
                    ] ?? promotion.name
                  : promotion.name}
              </Text>
              <Text style={financeStyles.meta}>
                {copy(locale, 'Bill', 'Hóa đơn')}: {promotion.bill_code} · {promotion.starts_at}–{promotion.ends_at}
              </Text>
            </View>
            <View style={{ alignItems: 'flex-end', gap: 5 }}>
              <Tag tone={promotion.is_active ? 'green' : 'gray'}>
                {promotion.is_active ? copy(locale, 'Active', 'Đang áp dụng') : copy(locale, 'Inactive', 'Ngừng áp dụng')}
              </Tag>
              <Text style={financeStyles.final}>−{currency(promotion.discount_amount)}</Text>
            </View>
          </View>
        ))}
      </Panel>

      <Panel
        title={copy(locale, 'Payments', 'Thanh toán')}
        description={copy(
          locale,
          'Cash, bank transfer, VNPAY, and MOMO payment records.',
          'Giao dịch tiền mặt, chuyển khoản, VNPAY và MOMO.',
        )}
      >
        {payments.map((payment) => (
          <View key={payment.payment_code} style={financeStyles.payment}>
            <View style={{ flex: 1 }}>
              <Text style={financeStyles.name}>
                {payment.payment_code} · {payment.bill_code}
              </Text>
              <Text style={financeStyles.meta}>
                {label(payment.method)} · {label(payment.status)}
              </Text>
            </View>
            <Text style={financeStyles.final}>{currency(payment.amount)}</Text>
          </View>
        ))}
      </Panel>

      <Panel
        title={copy(locale, 'Remote refund approval', 'Duyệt hoàn tiền từ xa')}
        description={copy(
          locale,
          'Refund requests require manager approval before processing.',
          'Yêu cầu hoàn tiền cần quản lý duyệt trước khi xử lý.',
        )}
      >
        {refunds.map((refund) => {
          const status = refundState[refund.refund_code] ?? refund.status
          return (
            <View key={refund.refund_code} style={financeStyles.refund}>
              <View style={{ flex: 1 }}>
                <Text style={financeStyles.name}>
                  {refund.refund_code} · {refund.bill_code}
                </Text>
                <Text style={financeStyles.meta}>
                  {locale === 'VI'
                    ? ({ 'Duplicate payment': 'Thanh toán trùng', 'Guest canceled item before preparation': 'Khách hủy món trước khi chế biến' } as Record<
                        string,
                        string
                      >)[refund.reason] ?? refund.reason
                    : refund.reason}
                </Text>
                <Text style={financeStyles.meta}>{currency(refund.amount)}</Text>
              </View>
              {status === 'PENDING' ? (
                <Pressable
                  accessibilityRole="button"
                  onPress={() => setRefundState((previous) => ({ ...previous, [refund.refund_code]: 'APPROVED' }))}
                  style={({ pressed }: { pressed: boolean }) => [financeStyles.approve, { transform: [{ scale: pressed ? 0.98 : 1 }] }]}
                >
                  <Check size={12} color="#FFFFFF" />
                  <Text style={financeStyles.approveText}>{copy(locale, 'Approve', 'Duyệt')}</Text>
                </Pressable>
              ) : (
                <Tag tone="green">{label(status)}</Tag>
              )}
            </View>
          )
        })}
      </Panel>
    </ScreenFrame>
  )
}

const financeStyles = StyleSheet.create({
  card: { padding: 12, borderWidth: 1, borderColor: '#ECEEF1', borderRadius: 11, marginBottom: 8 },
  billTop: { flexDirection: 'row', alignItems: 'flex-start', gap: 8 },
  name: { fontSize: 10, fontWeight: '800', color: '#20242B' },
  meta: { fontSize: 9, color: '#858B96', marginTop: 4 },
  billBottom: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    paddingTop: 9,
    marginTop: 9,
    borderTopWidth: 1,
    borderColor: '#F0F1F3',
  },
  final: { fontSize: 10, fontWeight: '800', color: '#0F0F12' },
  payment: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 10, borderTopWidth: 1, borderColor: '#F0F1F3' },
  refund: { flexDirection: 'row', alignItems: 'center', gap: 9, paddingVertical: 10, borderTopWidth: 1, borderColor: '#F0F1F3' },
  approve: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: 8,
    backgroundColor: '#FF6B00',
  },
  approveText: { color: '#FFFFFF', fontSize: 9, fontWeight: '800' },
})