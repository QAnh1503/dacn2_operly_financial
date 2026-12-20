import { useCallback, useMemo } from 'react'
import { Alert } from 'react-native'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { billingService, type BillingBillDetail } from '@/services/modules/billingService'
import { orderService } from '@/services/modules/orderService'
import type { PaymentMethod } from '@/types/order.types'

type Translation = (vietnamese: string, english: string) => string

type PaymentResult = {
  billId: string
  payment: {
    id: string
    billId: string
    status: string
    amountPaid?: number | string
    changeAmount?: number | string
    transactionCode?: string | null
  }
}

function remainingBalance(bill: BillingBillDetail): number {
  const collected = bill.payments.reduce((sum, payment) => {
    const amount = Number(payment.amountPaid) || 0
    const change = Number(payment.changeAmount) || 0
    if (payment.status === 'SUCCESS') return sum + Math.max(0, amount - change)
    if (payment.status === 'PENDING') return sum + amount
    return sum
  }, 0)
  return Math.max(0, Number(bill.finalAmount) - collected)
}

export function useCashierBilling(
  sessionId: string | null,
  t: Translation,
  callbacks: {
    onPaymentSuccess: (result: PaymentResult, closed: boolean, bill: BillingBillDetail | undefined) => void
    onPromotionSuccess: (code: string) => void
    onDiscountRequestSuccess: () => void
  },
) {
  const queryClient = useQueryClient()
  const billKey = useMemo(() => ['cashier', 'bill', sessionId] as const, [sessionId])
  const billQuery = useQuery({
    queryKey: billKey,
    queryFn: () => billingService.getBySession(sessionId!),
    enabled: Boolean(sessionId),
    refetchInterval: 30_000,
  })
  const eligiblePromotionsQuery = useQuery({
    queryKey: ['cashier', 'eligible-promotions', sessionId],
    queryFn: () => billingService.getEligiblePromotions(sessionId!),
    enabled: Boolean(sessionId),
    staleTime: 30_000,
  })

  const prepareBill = useCallback(async () => {
    if (!sessionId) throw new Error('Dining session ID is missing.')
    const bill = await billingService.ensureForSession(sessionId)
    queryClient.setQueryData(billKey, bill)
    return bill
  }, [billKey, queryClient, sessionId])

  const paymentMutation = useMutation<
    PaymentResult,
    Error,
    { paymentMethod: PaymentMethod; idempotencyKey: string; amountPaid: number }
  >({
    mutationFn: async ({ paymentMethod, idempotencyKey, amountPaid }) => {
      if (!sessionId) throw new Error('Dining session ID is missing.')
      const bill = await prepareBill()
      const amountDue = remainingBalance(bill)
      if (amountDue <= 0) throw new Error('This bill has no remaining balance.')
      if (!Number.isFinite(amountPaid) || amountPaid < amountDue) throw new Error('Amount received is less than the remaining balance.')
      return orderService.processPayment(sessionId, {
        paymentMethod,
        idempotencyKey,
        amountPaid,
      })
    },
    onSuccess: async (result) => {
      const paidBill = queryClient.getQueryData<BillingBillDetail>(billKey)
      let closed = false
      if (result.payment.status === 'SUCCESS') {
        try {
          await billingService.closeBill(result.billId)
          closed = true
        } catch {
          // Payment success and bill closure are separate backend transitions.
        }
      }
      await queryClient.invalidateQueries({ queryKey: ['cashier', 'pending-payment'] })
      await queryClient.invalidateQueries({ queryKey: ['cashier', 'transactions'] })
      await queryClient.invalidateQueries({ queryKey: ['cashier', 'revenue'] })
      await queryClient.invalidateQueries({ queryKey: ['cashier', 'bill'] })
      await queryClient.invalidateQueries({ queryKey: ['cashier', 'eligible-promotions', sessionId] })
      callbacks.onPaymentSuccess(result, closed, paidBill)
    },
    onError: (error) => {
      Alert.alert(t('Thanh toán thất bại', 'Payment failed'), error.message || t('Vui lòng thử lại.', 'Please try again.'))
    },
  })

  const promotionMutation = useMutation<BillingBillDetail, Error, string>({
    mutationFn: async (code) => {
      const bill = await prepareBill()
      return billingService.applyPromotion(bill.id, code)
    },
    onSuccess: async (bill, code) => {
      queryClient.setQueryData(billKey, bill)
      await queryClient.invalidateQueries({ queryKey: billKey })
      await queryClient.invalidateQueries({ queryKey: ['cashier', 'eligible-promotions', sessionId] })
      callbacks.onPromotionSuccess(code)
    },
    onError: (error) => {
      Alert.alert(t('Không áp dụng được mã', 'Promotion could not be applied'), error.message || t('Mã không hợp lệ hoặc hóa đơn chưa đủ điều kiện.', 'The code is invalid or this bill is not eligible.'))
    },
  })

  const discountRequestMutation = useMutation<
    unknown,
    Error,
    { percentage: number; reason: string }
  >({
    mutationFn: async ({ percentage, reason }) => {
      const bill = await prepareBill()
      return billingService.requestDiscount(bill.id, percentage, reason)
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: billKey })
      await queryClient.invalidateQueries({ queryKey: ['cashier', 'eligible-promotions', sessionId] })
      callbacks.onDiscountRequestSuccess()
    },
    onError: (error) => {
      Alert.alert(t('Không gửi được yêu cầu', 'Request could not be submitted'), error.message || t('Vui lòng thử lại.', 'Please try again.'))
    },
  })

  const applyDiscountMutation = useMutation<BillingBillDetail, Error, string>({
    mutationFn: async (requestId) => {
      const bill = await prepareBill()
      return billingService.applyDiscountRequest(bill.id, requestId)
    },
    onSuccess: async (bill) => {
      queryClient.setQueryData(billKey, bill)
      await queryClient.invalidateQueries({ queryKey: billKey })
      await queryClient.invalidateQueries({ queryKey: ['cashier', 'eligible-promotions', sessionId] })
    },
    onError: (error) => {
      Alert.alert(t('Không áp dụng được phê duyệt', 'Approval could not be applied'), error.message || t('Vui lòng tải lại hóa đơn.', 'Please refresh the bill.'))
    },
  })

  return {
    bill: billQuery.data,
    billLoading: billQuery.isLoading,
    eligiblePromotions: eligiblePromotionsQuery.data?.promotions ?? [],
    eligiblePromotionsLoading: eligiblePromotionsQuery.isLoading,
    eligiblePromotionsError: eligiblePromotionsQuery.isError,
    prepareBill,
    pay: (paymentMethod: PaymentMethod, idempotencyKey: string, amountPaid: number) => paymentMutation.mutate({ paymentMethod, idempotencyKey, amountPaid }),
    paymentPending: paymentMutation.isPending,
    applyPromotion: (code: string) => promotionMutation.mutate(code),
    promotionPending: promotionMutation.isPending,
    requestDiscount: (percentage: number, reason: string) => discountRequestMutation.mutate({ percentage, reason }),
    discountRequestPending: discountRequestMutation.isPending,
    applyDiscount: (requestId: string) => applyDiscountMutation.mutate(requestId),
    applyDiscountPending: applyDiscountMutation.isPending,
  }
}
