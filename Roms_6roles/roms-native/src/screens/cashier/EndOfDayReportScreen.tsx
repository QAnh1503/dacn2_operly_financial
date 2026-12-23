
import React, { useCallback, useEffect, useMemo, useState } from 'react'
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native'

import {
  ArrowLeft,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  CreditCard,
  Receipt,
  RefreshCw,
  Wallet,
} from 'lucide-react-native'

import CashierLayout from '@/components/cashier/CashierLayout'

import { billingService } from '@/services/modules/billingService'
import type { BillingHistoryItem } from '@/services/modules/billingService'

import { useCashierLocale } from '@/contexts/CashierLocaleContext'
import { ROUTES } from '@/constants/routes'
import { formatCustomerUSD } from '@/utils/formatCustomerUSD'

/* =========================================================
 * TYPES
 * ========================================================= */

type PaymentSummary = {
  method: string
  amount: number
  count: number
}

type DailyReport = {
  revenue: number
  subtotal: number
  discount: number
  billCount: number
  payments: PaymentSummary[]
  bills: BillingHistoryItem[]
}

/* =========================================================
 * CONSTANTS
 * ========================================================= */

const COLORS = {
  primary: '#F97316',
  primaryDark: '#EA580C',
  primarySoft: '#FFF7ED',

  background: '#F8FAFC',
  surface: '#FFFFFF',

  text: '#111827',
  secondary: '#64748B',
  muted: '#94A3B8',

  border: '#E5E7EB',

  green: '#16A34A',
  greenSoft: '#F0FDF4',

  red: '#DC2626',
  redSoft: '#FEF2F2',

  navy: '#111827',
}

const toNumber = (value: number | string | null | undefined) => {
  const parsed = Number(value ?? 0)
  return Number.isFinite(parsed) ? parsed : 0
}

const startOfDay = (date: Date) => {
  const result = new Date(date)
  result.setHours(0, 0, 0, 0)
  return result
}

const isSameDay = (first: Date, second: Date) =>
  first.getFullYear() === second.getFullYear() &&
  first.getMonth() === second.getMonth() &&
  first.getDate() === second.getDate()

const formatCurrency = (amount: number) => formatCustomerUSD(amount)

const formatDate = (date: Date, locale: string) =>
  date.toLocaleDateString(locale === 'vi' ? 'vi-VN' : 'en-US', {
    weekday: 'long',
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  })

const getPaymentLabel = (method: string, isEnglish: boolean) => {
  const normalized = method.toUpperCase()

  if (normalized === 'CASH') {
    return isEnglish ? 'Cash' : 'Tiền mặt'
  }

  if (normalized === 'BANK_TRANSFER') {
    return isEnglish ? 'Bank transfer' : 'Chuyển khoản'
  }

  if (normalized === 'E_WALLET') {
    return isEnglish ? 'E-wallet' : 'Ví điện tử'
  }

  return method
}

const getLatestSuccessfulPayment = (
  bill: BillingHistoryItem,
) => {
  const successfulPayments = (bill.payments || []).filter(
    (payment) => payment.status === 'SUCCESS',
  )

  if (successfulPayments.length === 0) return null

  return successfulPayments.reduce((latest, payment) => {
    return new Date(payment.createdAt).getTime() >
      new Date(latest.createdAt).getTime()
      ? payment
      : latest
  })
}

/* =========================================================
 * SUMMARY CARD
 * ========================================================= */

function SummaryCard({
  title,
  value,
  subtitle,
  icon,
  accent = COLORS.primary,
}: {
  title: string
  value: string
  subtitle: string
  icon: React.ReactNode
  accent?: string
}) {
  return (
    <View style={styles.summaryCard}>
      <View style={styles.summaryTop}>
        <Text style={styles.summaryTitle}>{title}</Text>

        <View
          style={[
            styles.summaryIcon,
            { backgroundColor: `${accent}15` },
          ]}
        >
          {icon}
        </View>
      </View>

      <Text style={styles.summaryValue} numberOfLines={1}>
        {value}
      </Text>

      <Text style={styles.summarySubtitle}>
        {subtitle}
      </Text>
    </View>
  )
}

/* =========================================================
 * MAIN SCREEN
 * ========================================================= */

export default function EndOfDayReportScreen({
  navigation,
}: any) {
  const { width } = useWindowDimensions()
  const { locale, isEnglish, t } = useCashierLocale()

  const isMobile = width < 600

  /* -------------------------------------------------------
   * STATE
   * ------------------------------------------------------- */

  const [selectedDate, setSelectedDate] = useState(
    () => startOfDay(new Date()),
  )

  const [history, setHistory] = useState<BillingHistoryItem[]>([])

  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [error, setError] = useState('')

  /* -------------------------------------------------------
   * NAVIGATION
   * ------------------------------------------------------- */

  const handleSidebarNavigate = (key: string) => {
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
        // Đang ở trang báo cáo cuối ngày.
        break

      default:
        break
    }
  }

  /* -------------------------------------------------------
   * LOAD BILLING HISTORY
   * ------------------------------------------------------- */

  const loadHistory = useCallback(
    async (isRefresh = false) => {
      try {
        if (isRefresh) {
          setRefreshing(true)
        } else {
          setLoading(true)
        }

        setError('')

        const result = await billingService.getHistory()

        setHistory(Array.isArray(result) ? result : [])
      } catch (err: any) {
        setError(
          err?.response?.data?.message ||
            (isEnglish
              ? 'Unable to load payment history.'
              : 'Không thể tải lịch sử thanh toán.'),
        )
      } finally {
        setLoading(false)
        setRefreshing(false)
      }
    },
    [isEnglish],
  )

  useEffect(() => {
    const id = setTimeout(() => {
      void loadHistory()
    }, 0)
    return () => clearTimeout(id)
  }, [loadHistory])

  /* -------------------------------------------------------
   * GENERATE DAILY REPORT
   * ------------------------------------------------------- */

  const report = useMemo<DailyReport>(() => {
    const paymentGroups = new Map<string, PaymentSummary>()

    const paidBills = history.filter((bill) => {
      if (bill.status !== 'PAID') return false

      const latestPayment = getLatestSuccessfulPayment(bill)

      if (!latestPayment) return false

      const paymentDate = new Date(latestPayment.createdAt)

      if (Number.isNaN(paymentDate.getTime())) return false

      // Ghi nhận hóa đơn vào ngày thanh toán thành công cuối cùng.
      return isSameDay(paymentDate, selectedDate)
    })

    let revenue = 0
    let subtotal = 0
    let discount = 0

    paidBills.forEach((bill) => {
      revenue += toNumber(bill.finalAmount)
      subtotal += toNumber(bill.subtotalAmount)
      discount += toNumber(bill.discountAmount)

      ;(bill.payments || [])
        .filter((payment) => payment.status === 'SUCCESS')
        .forEach((payment) => {
          const method = payment.paymentMethod

          const netAmount = Math.max(
            0,
            toNumber(payment.amountPaid) -
              toNumber(payment.changeAmount),
          )

          const existing = paymentGroups.get(method)

          if (existing) {
            existing.amount += netAmount
            existing.count += 1
          } else {
            paymentGroups.set(method, {
              method,
              amount: netAmount,
              count: 1,
            })
          }
        })
    })

    return {
      revenue,
      subtotal,
      discount,
      billCount: paidBills.length,

      payments: Array.from(paymentGroups.values()).sort(
        (a, b) => b.amount - a.amount,
      ),

      bills: [...paidBills].sort(
        (a, b) =>
          new Date(b.updatedAt).getTime() -
          new Date(a.updatedAt).getTime(),
      ),
    }
  }, [history, selectedDate])

  /* -------------------------------------------------------
   * DATE FILTER
   * ------------------------------------------------------- */

  const previousDay = () => {
    setSelectedDate((current) => {
      const next = new Date(current)
      next.setDate(next.getDate() - 1)
      return next
    })
  }

  const nextDay = () => {
    setSelectedDate((current) => {
      const next = new Date(current)
      next.setDate(next.getDate() + 1)

      if (next > startOfDay(new Date())) {
        return current
      }

      return next
    })
  }

  const goToToday = () => {
    setSelectedDate(startOfDay(new Date()))
  }

  const isToday = isSameDay(selectedDate, new Date())

  const paymentTotal = report.payments.reduce(
    (sum, payment) => sum + payment.amount,
    0,
  )

  /* -------------------------------------------------------
   * RENDER
   * ------------------------------------------------------- */

  return (
    <CashierLayout
      activeKey="end-of-day"
      onNavigate={handleSidebarNavigate}
    >
      <View style={styles.screen}>
        {/* PAGE HEADER */}

        <View style={styles.header}>
          <View style={styles.headerLeft}>
            <Pressable
              onPress={() => navigation.goBack()}
              style={styles.backButton}
              accessibilityRole="button"
              accessibilityLabel={t('Quay lại', 'Go back')}
            >
              <ArrowLeft size={19} color={COLORS.text} />
            </Pressable>

            <View style={styles.headerText}>
              <Text style={styles.headerTitle}>
                {t('Báo cáo cuối ngày', 'End of day report')}
              </Text>

              <Text style={styles.headerSubtitle}>
                {t(
                  'Tổng hợp hoạt động thanh toán và doanh thu',
                  'Payment activity and revenue summary',
                )}
              </Text>
            </View>
          </View>

          <Pressable
            onPress={() => void loadHistory(true)}
            style={[
              styles.refreshButton,
              refreshing && styles.disabledButton,
            ]}
            disabled={refreshing}
            accessibilityRole="button"
            accessibilityLabel={t('Làm mới', 'Refresh')}
          >
            {refreshing ? (
              <ActivityIndicator
                size="small"
                color={COLORS.primary}
              />
            ) : (
              <RefreshCw
                size={18}
                color={COLORS.primary}
              />
            )}

            {!isMobile && (
              <Text style={styles.refreshText}>
                {t('Làm mới', 'Refresh')}
              </Text>
            )}
          </Pressable>
        </View>

        {/* SCROLLABLE CONTENT */}

        <ScrollView
          style={styles.scrollView}
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => void loadHistory(true)}
              tintColor={COLORS.primary}
              colors={[COLORS.primary]}
            />
          }
        >
          <View style={styles.contentInner}>
            {/* DATE FILTER */}

            <View style={styles.dateCard}>
              <View style={styles.dateHeading}>
                <View style={styles.dateIcon}>
                  <CalendarDays
                    size={18}
                    color={COLORS.primary}
                  />
                </View>

                <View>
                  <Text style={styles.dateLabel}>
                    {t('Ngày báo cáo', 'Report date')}
                  </Text>

                  <Text style={styles.dateHint}>
                    {t(
                      'Chọn ngày để xem dữ liệu thanh toán',
                      'Select a date to view payment data',
                    )}
                  </Text>
                </View>
              </View>

              <View style={styles.dateControls}>
                <Pressable
                  onPress={previousDay}
                  style={styles.dateArrow}
                  accessibilityRole="button"
                  accessibilityLabel={t(
                    'Ngày trước',
                    'Previous day',
                  )}
                >
                  <ChevronLeft
                    size={21}
                    color={COLORS.text}
                  />
                </Pressable>

                <View style={styles.dateValueContainer}>
                  <Text style={styles.dateValue}>
                    {formatDate(selectedDate, locale)}
                  </Text>

                  {isToday && (
                    <View style={styles.todayBadge}>
                      <View style={styles.todayDot} />

                      <Text style={styles.todayLabel}>
                        {t('Hôm nay', 'Today')}
                      </Text>
                    </View>
                  )}
                </View>

                <Pressable
                  onPress={nextDay}
                  disabled={isToday}
                  style={[
                    styles.dateArrow,
                    isToday && styles.disabledButton,
                  ]}
                  accessibilityRole="button"
                  accessibilityLabel={t(
                    'Ngày tiếp theo',
                    'Next day',
                  )}
                >
                  <ChevronRight
                    size={21}
                    color={isToday ? COLORS.muted : COLORS.text}
                  />
                </Pressable>
              </View>

              {!isToday && (
                <Pressable
                  onPress={goToToday}
                  style={styles.todayButton}
                >
                  <Text style={styles.todayButtonText}>
                    {t('Về hôm nay', 'Go to today')}
                  </Text>
                </Pressable>
              )}
            </View>

            {/* LOADING */}

            {loading ? (
              <View style={styles.stateContainer}>
                <ActivityIndicator
                  size="large"
                  color={COLORS.primary}
                />

                <Text style={styles.stateText}>
                  {t(
                    'Đang tải báo cáo...',
                    'Loading report...',
                  )}
                </Text>
              </View>
            ) : error ? (
              /* ERROR */

              <View style={styles.errorCard}>
                <View style={styles.errorIcon}>
                  <RefreshCw
                    size={23}
                    color={COLORS.red}
                  />
                </View>

                <Text style={styles.errorTitle}>
                  {t(
                    'Không thể tải báo cáo',
                    'Unable to load report',
                  )}
                </Text>

                <Text style={styles.errorMessage}>
                  {error}
                </Text>

                <Pressable
                  onPress={() => void loadHistory()}
                  style={styles.retryButton}
                >
                  <RefreshCw size={16} color="#FFFFFF" />

                  <Text style={styles.retryText}>
                    {t('Thử lại', 'Try again')}
                  </Text>
                </Pressable>
              </View>
            ) : (
              <>
                {/* REVENUE OVERVIEW */}

                <View style={styles.sectionHeading}>
                  <View>
                    <Text style={styles.sectionTitle}>
                      {t(
                        'Tổng quan doanh thu',
                        'Revenue overview',
                      )}
                    </Text>

                    <Text style={styles.sectionCaption}>
                      {t(
                        'Thống kê theo hóa đơn đã thanh toán',
                        'Statistics based on paid bills',
                      )}
                    </Text>
                  </View>

                  <View style={styles.sectionTag}>
                    <Text style={styles.sectionTagText}>
                      {t('Tổng hợp', 'Overview')}
                    </Text>
                  </View>
                </View>

                {/* MAIN REVENUE CARD */}

                <View style={styles.revenueCard}>
                  <View style={styles.revenueTop}>
                    <View style={styles.revenueInfo}>
                      <Text style={styles.revenueLabel}>
                        {t('Doanh thu thuần', 'Net revenue')}
                      </Text>

                      <Text
                        style={styles.revenueAmount}
                        numberOfLines={1}
                        adjustsFontSizeToFit
                      >
                        {formatCurrency(report.revenue)}
                      </Text>

                      <Text style={styles.revenueDescription}>
                        {t(
                          'Tổng giá trị hóa đơn đã thanh toán',
                          'Total value of paid bills',
                        )}
                      </Text>
                    </View>

                    <View style={styles.revenueIcon}>
                      <Wallet
                        size={25}
                        color={COLORS.primary}
                      />
                    </View>
                  </View>

                  <View style={styles.revenueDivider} />

                  <View
                    style={[
                      styles.revenueFooter,
                      isMobile && styles.revenueFooterMobile,
                    ]}
                  >
                    <View style={styles.revenueFooterItem}>
                      <Text style={styles.revenueFooterLabel}>
                        {t(
                          'Tổng tiền trước giảm giá',
                          'Subtotal',
                        )}
                      </Text>

                      <Text style={styles.revenueFooterValue}>
                        {formatCurrency(report.subtotal)}
                      </Text>
                    </View>

                    <View
                      style={[
                        styles.discountBlock,
                        isMobile && styles.discountBlockMobile,
                      ]}
                    >
                      <Text style={styles.revenueFooterLabel}>
                        {t('Giảm giá', 'Discount')}
                      </Text>

                      <Text
                        style={[
                          styles.revenueFooterValue,
                          styles.discountValue,
                        ]}
                      >
                        -{formatCurrency(report.discount)}
                      </Text>
                    </View>
                  </View>
                </View>

                {/* SUMMARY CARDS */}

                <View
                  style={[
                    styles.summaryGrid,
                    isMobile && styles.summaryGridMobile,
                  ]}
                >
                  <SummaryCard
                    title={t('Tổng hóa đơn', 'Total bills')}
                    value={String(report.billCount)}
                    subtitle={t(
                      'Hóa đơn đã thanh toán',
                      'Paid bills',
                    )}
                    icon={
                      <Receipt
                        size={19}
                        color={COLORS.primary}
                      />
                    }
                  />

                  <SummaryCard
                    title={t(
                      'Trung bình / hóa đơn',
                      'Average / bill',
                    )}
                    value={formatCurrency(
                      report.billCount > 0
                        ? report.revenue / report.billCount
                        : 0,
                    )}
                    subtitle={t(
                      'Giá trị trung bình',
                      'Average value',
                    )}
                    icon={
                      <CreditCard
                        size={19}
                        color={COLORS.green}
                      />
                    }
                    accent={COLORS.green}
                  />
                </View>

                {/* PAYMENT METHODS */}

                <View style={styles.sectionHeading}>
                  <View>
                    <Text style={styles.sectionTitle}>
                      {t(
                        'Phương thức thanh toán',
                        'Payment methods',
                      )}
                    </Text>

                    <Text style={styles.sectionCaption}>
                      {t(
                        'Cơ cấu theo giao dịch thành công',
                        'Breakdown by successful transactions',
                      )}
                    </Text>
                  </View>
                </View>

                <View style={styles.panel}>
                  {report.payments.length === 0 ? (
                    <View style={styles.emptyContainer}>
                      <View style={styles.emptyIcon}>
                        <CreditCard
                          size={25}
                          color={COLORS.muted}
                        />
                      </View>

                      <Text style={styles.emptyTitle}>
                        {t(
                          'Chưa có giao dịch',
                          'No transactions',
                        )}
                      </Text>

                      <Text style={styles.emptyText}>
                        {t(
                          'Chưa có giao dịch thanh toán trong ngày này.',
                          'No payment transactions for this date.',
                        )}
                      </Text>
                    </View>
                  ) : (
                    report.payments.map((payment) => {
                      const percentage =
                        paymentTotal > 0
                          ? (payment.amount / paymentTotal) * 100
                          : 0

                      return (
                        <View
                          key={payment.method}
                          style={styles.paymentRow}
                        >
                          <View style={styles.paymentTop}>
                            <View style={styles.paymentNameContainer}>
                              <View style={styles.paymentDot} />

                              <Text style={styles.paymentName}>
                                {getPaymentLabel(
                                  payment.method,
                                  isEnglish,
                                )}
                              </Text>
                            </View>

                            <Text style={styles.paymentAmount}>
                              {formatCurrency(payment.amount)}
                            </Text>
                          </View>

                          <View style={styles.progressTrack}>
                            <View
                              style={[
                                styles.progressFill,
                                {
                                  width: `${Math.min(
                                    percentage,
                                    100,
                                  )}%`,
                                },
                              ]}
                            />
                          </View>

                          <View style={styles.paymentBottom}>
                            <Text style={styles.paymentMeta}>
                              {payment.count}{' '}
                              {t('giao dịch', 'transactions')}
                            </Text>

                            <Text style={styles.paymentPercentage}>
                              {percentage.toFixed(1)}%
                            </Text>
                          </View>
                        </View>
                      )
                    })
                  )}
                </View>

                {/* BILL HISTORY */}

                <View style={styles.sectionHeading}>
                  <View>
                    <Text style={styles.sectionTitle}>
                      {t(
                        'Hóa đơn trong ngày',
                        'Bills for the day',
                      )}
                    </Text>

                    <Text style={styles.sectionCaption}>
                      {t(
                        'Danh sách hóa đơn đã thanh toán',
                        'List of paid bills',
                      )}
                    </Text>
                  </View>

                  <View style={styles.billCountBadge}>
                    <Text style={styles.billCountText}>
                      {report.billCount}
                    </Text>
                  </View>
                </View>

                <View style={styles.panel}>
                  {report.bills.length === 0 ? (
                    <View style={styles.emptyContainer}>
                      <View style={styles.emptyIcon}>
                        <Receipt
                          size={25}
                          color={COLORS.muted}
                        />
                      </View>

                      <Text style={styles.emptyTitle}>
                        {t(
                          'Không có hóa đơn',
                          'No bills found',
                        )}
                      </Text>

                      <Text style={styles.emptyText}>
                        {t(
                          'Không có hóa đơn đã thanh toán trong ngày này.',
                          'No paid bills for this date.',
                        )}
                      </Text>
                    </View>
                  ) : (
                    report.bills.map((bill, index) => {
                      const latestPayment =
                        getLatestSuccessfulPayment(bill)

                      const paymentTime = latestPayment
                        ? new Date(latestPayment.createdAt)
                        : null

                      return (
                        <View
                          key={bill.id}
                          style={[
                            styles.billRow,
                            index === report.bills.length - 1 &&
                              styles.billRowLast,
                          ]}
                        >
                          <View style={styles.billLeft}>
                            <View style={styles.billIcon}>
                              <Receipt
                                size={17}
                                color={COLORS.primary}
                              />
                            </View>

                            <View style={styles.billInfo}>
                              <Text
                                style={styles.billCode}
                                numberOfLines={1}
                              >
                                {bill.billCode}
                              </Text>

                              <Text style={styles.billMeta}>
                                {paymentTime &&
                                !Number.isNaN(paymentTime.getTime())
                                  ? paymentTime.toLocaleTimeString(
                                      locale === 'vi'
                                        ? 'vi-VN'
                                        : 'en-US',
                                      {
                                        hour: '2-digit',
                                        minute: '2-digit',
                                      },
                                    )
                                  : ''}

                                {bill.session?.table?.tableNumber != null
                                  ? ` · ${t('Bàn', 'Table')} ${bill.session.table.tableNumber}`
                                  : ''}
                              </Text>
                            </View>
                          </View>

                          <View style={styles.billRight}>
                            <Text
                              style={styles.billAmount}
                              numberOfLines={1}
                            >
                              {formatCurrency(
                                toNumber(bill.finalAmount),
                              )}
                            </Text>

                            <View style={styles.paidBadge}>
                              <View style={styles.paidDot} />

                              <Text style={styles.paidStatus}>
                                {t('Đã thanh toán', 'Paid')}
                              </Text>
                            </View>
                          </View>
                        </View>
                      )
                    })
                  )}
                </View>

                {/* REPORT INFORMATION */}

                <View style={styles.noteCard}>
                  <View style={styles.noteHeader}>
                    <View style={styles.noteIcon}>
                      <Receipt
                        size={17}
                        color={COLORS.primary}
                      />
                    </View>

                    <Text style={styles.noteTitle}>
                      {t(
                        'Thông tin báo cáo',
                        'Report information',
                      )}
                    </Text>
                  </View>

                  <Text style={styles.noteText}>
                    {t(
                      'Báo cáo được tổng hợp từ lịch sử hóa đơn đã thanh toán. Doanh thu được tính theo tổng finalAmount của hóa đơn. Cơ cấu thanh toán dựa trên các giao dịch SUCCESS và đã trừ tiền thối lại.',
                      'This report is based on paid bill history. Revenue uses each bill finalAmount. Payment breakdown uses SUCCESS transactions after subtracting change.',
                    )}
                  </Text>

                  <View style={styles.noteDivider} />

                  <Text style={styles.noteText}>
                    {t(
                      'Báo cáo hiện chưa bao gồm top món, doanh thu theo danh mục hoặc hiệu suất nhân viên vì API chưa cung cấp dữ liệu này.',
                      'Top items, category revenue and employee performance are not included because the current API does not provide those details.',
                    )}
                  </Text>
                </View>
              </>
            )}
          </View>
        </ScrollView>
      </View>
    </CashierLayout>
  )
}

/* =========================================================
 * STYLES
 * ========================================================= */

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    minWidth: 0,
    minHeight: 0,
    backgroundColor: COLORS.background,
  },

  /* HEADER */

  header: {
    minHeight: 78,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 24,
    paddingVertical: 14,
    backgroundColor: COLORS.surface,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    gap: 12,
  },

  headerLeft: {
    flex: 1,
    minWidth: 0,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 13,
  },

  backButton: {
    width: 40,
    height: 40,
    borderRadius: 11,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
  },

  headerText: {
    flex: 1,
    minWidth: 0,
  },

  headerTitle: {
    color: COLORS.text,
    fontSize: 19,
    fontWeight: '900',
  },

  headerSubtitle: {
    color: COLORS.secondary,
    fontSize: 12,
    marginTop: 4,
  },

  refreshButton: {
    minWidth: 42,
    height: 40,
    paddingHorizontal: 12,
    borderRadius: 10,
    backgroundColor: COLORS.primarySoft,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },

  refreshText: {
    color: COLORS.primaryDark,
    fontSize: 12,
    fontWeight: '800',
  },

  disabledButton: {
    opacity: 0.45,
  },

  /* CONTENT */

  scrollView: {
    flex: 1,
    minHeight: 0,
  },

  content: {
    padding: 22,
    paddingBottom: 40,
  },

  contentInner: {
    width: '100%',
    maxWidth: 1440,
    alignSelf: 'center',
  },

  /* DATE FILTER */

  dateCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 18,
    marginBottom: 25,
  },

  dateHeading: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
  },

  dateIcon: {
    width: 38,
    height: 38,
    borderRadius: 11,
    backgroundColor: COLORS.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },

  dateLabel: {
    color: COLORS.text,
    fontSize: 13,
    fontWeight: '800',
  },

  dateHint: {
    color: COLORS.secondary,
    fontSize: 11,
    marginTop: 3,
  },

  dateControls: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 17,
  },

  dateArrow: {
    width: 40,
    height: 40,
    borderRadius: 11,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
  },

  dateValueContainer: {
    flex: 1,
    alignItems: 'center',
    paddingHorizontal: 8,
  },

  dateValue: {
    color: COLORS.text,
    fontSize: 14,
    fontWeight: '800',
    textAlign: 'center',
  },

  todayBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginTop: 7,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 20,
    backgroundColor: COLORS.greenSoft,
  },

  todayDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: COLORS.green,
  },

  todayLabel: {
    color: COLORS.green,
    fontSize: 10,
    fontWeight: '800',
  },

  todayButton: {
    alignSelf: 'center',
    paddingVertical: 9,
    paddingHorizontal: 14,
    marginTop: 10,
  },

  todayButtonText: {
    color: COLORS.primaryDark,
    fontSize: 12,
    fontWeight: '800',
  },

  /* SECTION HEADING */

  sectionHeading: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
    marginTop: 5,
    gap: 10,
  },

  sectionTitle: {
    color: COLORS.text,
    fontSize: 16,
    fontWeight: '900',
  },

  sectionCaption: {
    color: COLORS.secondary,
    fontSize: 11,
    marginTop: 4,
  },

  sectionTag: {
    backgroundColor: COLORS.primarySoft,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
  },

  sectionTagText: {
    color: COLORS.primaryDark,
    fontSize: 10,
    fontWeight: '800',
  },

  /* REVENUE CARD */

  revenueCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 17,
    padding: 21,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 14,
  },

  revenueTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 15,
  },

  revenueInfo: {
    flex: 1,
    minWidth: 0,
  },

  revenueLabel: {
    color: COLORS.secondary,
    fontSize: 12,
    fontWeight: '700',
  },

  revenueAmount: {
    color: COLORS.text,
    fontSize: 30,
    fontWeight: '900',
    marginTop: 9,
  },

  revenueDescription: {
    color: COLORS.muted,
    fontSize: 11,
    marginTop: 6,
  },

  revenueIcon: {
    width: 52,
    height: 52,
    borderRadius: 15,
    backgroundColor: COLORS.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },

  revenueDivider: {
    height: 1,
    backgroundColor: COLORS.border,
    marginVertical: 18,
  },

  revenueFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 15,
  },

  revenueFooterMobile: {
    flexWrap: 'wrap',
  },

  revenueFooterItem: {
    flex: 1,
  },

  revenueFooterLabel: {
    color: COLORS.secondary,
    fontSize: 11,
  },

  revenueFooterValue: {
    color: COLORS.text,
    fontSize: 14,
    fontWeight: '900',
    marginTop: 6,
  },

  discountBlock: {
    alignItems: 'flex-end',
  },

  discountBlockMobile: {
    alignItems: 'flex-start',
  },

  discountValue: {
    color: COLORS.red,
  },

  /* SUMMARY GRID */

  summaryGrid: {
    flexDirection: 'row',
    gap: 14,
    marginBottom: 25,
  },

  summaryGridMobile: {
    flexWrap: 'wrap',
  },

  summaryCard: {
    flex: 1,
    minWidth: 0,
    backgroundColor: COLORS.surface,
    borderRadius: 15,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
  },

  summaryTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },

  summaryTitle: {
    flex: 1,
    color: COLORS.secondary,
    fontSize: 11,
    fontWeight: '700',
  },

  summaryIcon: {
    width: 35,
    height: 35,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },

  summaryValue: {
    color: COLORS.text,
    fontSize: 19,
    fontWeight: '900',
    marginTop: 14,
  },

  summarySubtitle: {
    color: COLORS.secondary,
    fontSize: 10,
    marginTop: 5,
  },

  /* PANEL */

  panel: {
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    paddingHorizontal: 17,
    paddingVertical: 7,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 25,
  },

  /* PAYMENT METHODS */

  paymentRow: {
    paddingVertical: 15,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },

  paymentTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 10,
  },

  paymentNameContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    flex: 1,
  },

  paymentDot: {
    width: 9,
    height: 9,
    borderRadius: 5,
    backgroundColor: COLORS.primary,
  },

  paymentName: {
    color: COLORS.text,
    fontSize: 13,
    fontWeight: '800',
  },

  paymentAmount: {
    color: COLORS.text,
    fontSize: 13,
    fontWeight: '900',
  },

  progressTrack: {
    height: 7,
    borderRadius: 5,
    backgroundColor: '#F1F5F9',
    overflow: 'hidden',
    marginTop: 11,
  },

  progressFill: {
    height: 7,
    borderRadius: 5,
    backgroundColor: COLORS.primary,
  },

  paymentBottom: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 7,
  },

  paymentMeta: {
    color: COLORS.secondary,
    fontSize: 10,
  },

  paymentPercentage: {
    color: COLORS.primaryDark,
    fontSize: 10,
    fontWeight: '800',
  },

  /* BILL COUNT */

  billCountBadge: {
    minWidth: 29,
    height: 27,
    paddingHorizontal: 8,
    borderRadius: 8,
    backgroundColor: COLORS.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },

  billCountText: {
    color: COLORS.primaryDark,
    fontSize: 11,
    fontWeight: '900',
  },

  /* BILL ROW */

  billRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
    gap: 10,
  },

  billRowLast: {
    borderBottomWidth: 0,
  },

  billLeft: {
    flex: 1,
    minWidth: 0,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
  },

  billIcon: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: COLORS.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },

  billInfo: {
    flex: 1,
    minWidth: 0,
  },

  billCode: {
    color: COLORS.text,
    fontSize: 12,
    fontWeight: '900',
  },

  billMeta: {
    color: COLORS.secondary,
    fontSize: 10,
    marginTop: 5,
  },

  billRight: {
    alignItems: 'flex-end',
    marginLeft: 5,
  },

  billAmount: {
    color: COLORS.text,
    fontSize: 12,
    fontWeight: '900',
  },

  paidBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginTop: 5,
  },

  paidDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: COLORS.green,
  },

  paidStatus: {
    color: COLORS.green,
    fontSize: 10,
    fontWeight: '800',
  },

  /* EMPTY STATE */

  emptyContainer: {
    alignItems: 'center',
    paddingVertical: 28,
    paddingHorizontal: 12,
  },

  emptyIcon: {
    width: 53,
    height: 53,
    borderRadius: 16,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },

  emptyTitle: {
    color: COLORS.text,
    fontSize: 13,
    fontWeight: '800',
  },

  emptyText: {
    color: COLORS.secondary,
    fontSize: 11,
    lineHeight: 18,
    textAlign: 'center',
    marginTop: 6,
  },

  /* REPORT NOTE */

  noteCard: {
    backgroundColor: COLORS.primarySoft,
    borderRadius: 15,
    padding: 17,
    marginTop: 1,
    borderWidth: 1,
    borderColor: '#FFEDD5',
  },

  noteHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    marginBottom: 11,
  },

  noteIcon: {
    width: 31,
    height: 31,
    borderRadius: 9,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },

  noteTitle: {
    color: COLORS.primaryDark,
    fontSize: 13,
    fontWeight: '900',
  },

  noteText: {
    color: '#78716C',
    fontSize: 11,
    lineHeight: 19,
    marginBottom: 7,
  },

  noteDivider: {
    height: 1,
    backgroundColor: '#FED7AA',
    marginVertical: 7,
  },

  /* LOADING */

  stateContainer: {
    paddingVertical: 75,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 13,
  },

  stateText: {
    color: COLORS.secondary,
    fontSize: 12,
    fontWeight: '600',
  },

  /* ERROR */

  errorCard: {
    padding: 25,
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
  },

  errorIcon: {
    width: 48,
    height: 48,
    borderRadius: 15,
    backgroundColor: COLORS.redSoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 13,
  },

  errorTitle: {
    color: COLORS.red,
    fontWeight: '900',
    fontSize: 15,
  },

  errorMessage: {
    color: COLORS.secondary,
    fontSize: 12,
    lineHeight: 19,
    textAlign: 'center',
    marginTop: 8,
  },

  retryButton: {
    flexDirection: 'row',
    gap: 8,
    alignItems: 'center',
    backgroundColor: COLORS.primaryDark,
    borderRadius: 10,
    paddingVertical: 11,
    paddingHorizontal: 18,
    marginTop: 17,
  },

  retryText: {
    color: '#FFFFFF',
    fontWeight: '800',
    fontSize: 12,
  },
})
