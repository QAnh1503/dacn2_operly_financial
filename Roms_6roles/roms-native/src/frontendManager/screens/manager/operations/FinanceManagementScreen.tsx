// @ts-nocheck
'use client'

import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Check } from 'lucide-react-native'
import type { Locale } from '../../../i18n/translations'
import { billingService } from '@/services/modules/billingService'
import { usersService } from '@/services/modules/usersService'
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
  SUCCESS: 'Thành công',
  COMPLETED: 'Hoàn tất',
  PENDING: 'Đang chờ',
  APPROVED: 'Đã duyệt',
  REJECTED: 'Từ chối',
}

const billTone = (status: string) => (status === 'PAID' ? 'green' : status === 'VOIDED' ? 'red' : 'orange')
const currency = (amount: number | string) =>
  `$${Number(amount || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`

export function FinanceManagementScreen({ locale }: { locale: Locale }) {
  const queryClient = useQueryClient()

  const billsQuery = useQuery({
    queryKey: ['manager', 'bills'],
    queryFn: () => billingService.getHistory(),
  })

  const promotionsQuery = useQuery({
    queryKey: ['manager', 'promotions'],
    queryFn: () => usersService.getPromotions(),
  })

  const refundsQuery = useQuery({
    queryKey: ['manager', 'refund-requests'],
    queryFn: () => billingService.getRefundRequests(),
  })

  const decideRefundMutation = useMutation({
    mutationFn: ({ id, decision }: { id: string; decision: 'APPROVED' | 'REJECTED' }) =>
      billingService.decideRefund(id, decision),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['manager', 'refund-requests'] })
    },
  })

  const bills = Array.isArray(billsQuery.data) ? billsQuery.data : []
  const promotions = Array.isArray(promotionsQuery.data) ? promotionsQuery.data : []
  const refunds = Array.isArray(refundsQuery.data) ? refundsQuery.data : []

  const label = (value: string) => (locale === 'VI' ? (statusVi[value] ?? value) : value.replaceAll('_', ' '))
  const subtotal = bills.reduce((sum: number, bill: any) => sum + Number(bill.subtotalAmount || 0), 0)
  const discounts = bills.reduce((sum: number, bill: any) => sum + Number(bill.discountAmount || 0), 0)
  const sales = bills.reduce((sum: number, bill: any) => sum + Number(bill.finalAmount || 0), 0)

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
          value={currency(subtotal)}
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
        title={copy(locale, 'Recent Bills', 'Hóa đơn gần đây')}
        description={copy(
          locale,
          `Showing latest 30 of ${bills.length} bills from PostgreSQL.`,
          `Hiển thị 30 hóa đơn mới nhất trong tổng số ${bills.length} hóa đơn từ PostgreSQL.`,
        )}
      >
        {billsQuery.isLoading ? <ActivityIndicator color="#FF6B00" style={{ marginVertical: 16 }} /> : null}
        {bills.slice(0, 30).map((bill: any) => (
          <View key={bill.id} style={financeStyles.card}>
            <View style={financeStyles.billTop}>
              <View style={{ flex: 1 }}>
                <Text style={financeStyles.name}>
                  {bill.billCode} · {bill.session?.sessionCode ?? '--'}
                </Text>
                <Text style={financeStyles.meta}>
                  {copy(locale, 'Subtotal', 'Tạm tính')} {currency(bill.subtotalAmount)} · {copy(locale, 'Discount', 'Giảm giá')}{' '}
                  {currency(bill.discountAmount)}
                </Text>
              </View>
              <Tag tone={billTone(bill.status)}>{label(bill.status)}</Tag>
            </View>
            <View style={financeStyles.billBottom}>
              <Text style={financeStyles.final}>
                {copy(locale, 'Final', 'Thành tiền')}: {currency(bill.finalAmount)}
              </Text>
              <Text style={financeStyles.meta}>
                {bill.createdAt ? new Date(bill.createdAt).toLocaleDateString() : ''}
              </Text>
            </View>
          </View>
        ))}
      </Panel>

      <Panel
        title={copy(locale, 'Promotions', 'Khuyến mãi')}
        description={copy(
          locale,
          'Active promotion campaigns from PostgreSQL.',
          'Các chương trình khuyến mãi từ PostgreSQL.',
        )}
      >
        {promotions.map((promotion: any) => (
          <View key={promotion.id} style={financeStyles.payment}>
            <View style={{ flex: 1 }}>
              <Text style={financeStyles.name}>
                {promotion.code} · {promotion.description ?? ''}
              </Text>
              <Text style={financeStyles.meta}>
                {promotion.startDate ? new Date(promotion.startDate).toLocaleDateString() : ''} –{' '}
                {promotion.endDate ? new Date(promotion.endDate).toLocaleDateString() : ''}
              </Text>
            </View>
            <View style={{ alignItems: 'flex-end', gap: 5 }}>
              <Tag tone={promotion.isActive ? 'green' : 'gray'}>
                {promotion.isActive ? copy(locale, 'Active', 'Đang áp dụng') : copy(locale, 'Inactive', 'Ngừng áp dụng')}
              </Tag>
              <Text style={financeStyles.final}>
                {promotion.discountPercent ? `-${promotion.discountPercent}%` : `-${currency(promotion.discountAmount)}`}
              </Text>
            </View>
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
        {!refunds.length ? (
          <Text style={financeStyles.meta}>{copy(locale, 'No refund requests.', 'Không có yêu cầu hoàn tiền.')}</Text>
        ) : (
          refunds.map((refund: any) => (
            <View key={refund.id} style={financeStyles.refund}>
              <View style={{ flex: 1 }}>
                <Text style={financeStyles.name}>{refund.bill?.billCode ?? refund.billId?.slice(0, 8)}</Text>
                <Text style={financeStyles.meta}>{refund.reason}</Text>
                <Text style={financeStyles.meta}>{currency(refund.amount)}</Text>
              </View>
              {refund.status === 'PENDING' ? (
                <Pressable
                  accessibilityRole="button"
                  onPress={() => decideRefundMutation.mutate({ id: refund.id, decision: 'APPROVED' })}
                  style={({ pressed }: { pressed: boolean }) => [financeStyles.approve, { transform: [{ scale: pressed ? 0.98 : 1 }] }]}
                >
                  <Check size={12} color="#FFFFFF" />
                  <Text style={financeStyles.approveText}>{copy(locale, 'Approve', 'Duyệt')}</Text>
                </Pressable>
              ) : (
                <Tag tone="green">{label(refund.status)}</Tag>
              )}
            </View>
          ))
        )}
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
