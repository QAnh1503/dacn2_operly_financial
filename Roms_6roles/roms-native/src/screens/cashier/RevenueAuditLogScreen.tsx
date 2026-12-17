
import React, { useMemo, useState } from 'react'
import {
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native'
import { useQuery } from '@tanstack/react-query'
import { useNavigation } from '@react-navigation/native'
import {
  CalendarDays,
  CreditCard,
  ReceiptText,
  Search,
  Wallet,
} from 'lucide-react-native'

import CashierLayout from '@/components/cashier/CashierLayout'
import AppHeader from '@/components/layout/AppHeader'
import AppInput from '@/components/common/AppInput'
import EmptyState from '@/components/common/EmptyState'
import ErrorState from '@/components/common/ErrorState'
import Loading from '@/components/common/Loading'

import {
  billingService,
  type BillingHistoryItem,
} from '@/services/modules/billingService'

import { ROUTES } from '@/constants/routes'

/* =========================================================
 * TYPES & CONSTANTS
 * ========================================================= */

type DateRange = 'DAY' | 'WEEK' | 'MONTH'
type StatusFilter = 'ALL' | string

const PAGE_SIZE = 8

const COLORS = {
  navy: '#111827',
  primary: '#F97316',
  primaryDark: '#EA580C',
  primarySoft: '#FFF7ED',

  background: '#F8FAFC',
  surface: '#FFFFFF',
  surfaceMuted: '#F1F5F9',

  text: '#1E293B',
  secondary: '#64748B',
  muted: '#94A3B8',

  border: '#E2E8F0',

  success: '#15803D',
  successSoft: '#DCFCE7',

  danger: '#B91C1C',
  dangerSoft: '#FEE2E2',

  warning: '#A16207',
  warningSoft: '#FEF3C7',

  purple: '#7E22CE',
  purpleSoft: '#F3E8FF',
}

const DATE_OPTIONS: {
  label: string
  value: DateRange
}[] = [
  { label: 'Today', value: 'DAY' },
  { label: 'Last 7 Days', value: 'WEEK' },
  { label: 'This Month', value: 'MONTH' },
]

/* =========================================================
 * NAVIGATION
 * ========================================================= */

function useCashierSidebarNavigation() {
  const navigation = useNavigation<any>()

  return (key: string) => {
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
}

/* =========================================================
 * FORMAT HELPERS
 * ========================================================= */

function toNumber(
  value: number | string | null | undefined,
): number {
  const parsed = Number(value ?? 0)

  return Number.isFinite(parsed) ? parsed : 0
}

function formatCurrency(
  value: number | string | null | undefined,
): string {
  return `${new Intl.NumberFormat('vi-VN', {
    maximumFractionDigits: 0,
  }).format(toNumber(value))} VND`
}

function formatDate(value: string): string {
  const date = new Date(value)

  if (Number.isNaN(date.getTime())) {
    return 'Unknown date'
  }

  return new Intl.DateTimeFormat('en-GB', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date)
}

/* =========================================================
 * BILL STATUS
 * ========================================================= */

function getBillStatus(status: string) {
  const normalized = (status || '').toUpperCase()

  if (
    ['PAID', 'COMPLETED', 'SUCCESS', 'SUCCEEDED'].includes(
      normalized,
    )
  ) {
    return {
      label: 'Completed',
      color: COLORS.success,
      background: COLORS.successSoft,
    }
  }

  if (
    ['CANCELLED', 'CANCELED', 'VOID'].includes(normalized)
  ) {
    return {
      label: 'Cancelled',
      color: COLORS.danger,
      background: COLORS.dangerSoft,
    }
  }

  if (['REFUNDED', 'REFUND'].includes(normalized)) {
    return {
      label: 'Refunded',
      color: COLORS.purple,
      background: COLORS.purpleSoft,
    }
  }

  if (
    ['PENDING', 'UNPAID', 'PROCESSING'].includes(normalized)
  ) {
    return {
      label: 'Pending',
      color: COLORS.warning,
      background: COLORS.warningSoft,
    }
  }

  return {
    label: status || 'Unknown',
    color: '#57534E',
    background: '#F5F5F4',
  }
}

/* =========================================================
 * PAYMENT HELPERS
 * ========================================================= */

function getPaymentMethod(method: string): string {
  switch ((method || '').toUpperCase()) {
    case 'CASH':
      return 'Cash'

    case 'BANK_TRANSFER':
      return 'Bank Transfer'

    case 'E_WALLET':
      return 'E-Wallet'

    default:
      return method || 'Unknown'
  }
}

function isSuccessfulPayment(status: string): boolean {
  return (status || '').toUpperCase() === 'SUCCESS'
}

function getSuccessfulPaymentTotal(
  item: BillingHistoryItem,
): number {
  return (item.payments || [])
    .filter(payment =>
      isSuccessfulPayment(payment.status),
    )
    .reduce((total, payment) => {
      const paid = toNumber(payment.amountPaid)
      const change = toNumber(payment.changeAmount)

      return total + Math.max(0, paid - change)
    }, 0)
}

/* =========================================================
 * DATE FILTER
 * ========================================================= */

function isWithinRange(
  dateValue: string,
  range: DateRange,
): boolean {
  const date = new Date(dateValue)

  if (Number.isNaN(date.getTime())) {
    return false
  }

  const now = new Date()
  const start = new Date(now)

  if (range === 'DAY') {
    start.setHours(0, 0, 0, 0)
  } else if (range === 'WEEK') {
    start.setDate(now.getDate() - 6)
    start.setHours(0, 0, 0, 0)
  } else {
    start.setDate(1)
    start.setHours(0, 0, 0, 0)
  }

  return date >= start && date <= now
}

/* =========================================================
 * BILL HELPERS
 * ========================================================= */

function getTableName(item: BillingHistoryItem): string {
  const table = item.session?.table

  return String(
    table?.tableNumber ||
      table?.name ||
      'Unknown Table',
  )
}

/* =========================================================
 * SMALL COMPONENTS
 * ========================================================= */

function KpiCard({
  icon,
  label,
  value,
  description,
  accent,
}: {
  icon: React.ReactNode
  label: string
  value: string
  description: string
  accent: string
}) {
  return (
    <View style={styles.kpiCard}>
      <View
        style={[
          styles.kpiIcon,
          { backgroundColor: `${accent}15` },
        ]}
      >
        {icon}
      </View>

      <Text style={styles.kpiLabel}>
        {label}
      </Text>

      <Text
        style={styles.kpiValue}
        numberOfLines={1}
        adjustsFontSizeToFit
      >
        {value}
      </Text>

      <Text style={styles.kpiDescription}>
        {description}
      </Text>
    </View>
  )
}

/* =========================================================
 * TRANSACTION CARD
 * ========================================================= */

function TransactionCard({
  item,
}: {
  item: BillingHistoryItem
}) {
  const status = getBillStatus(item.status)

  const payments = item.payments || []

  return (
    <View style={styles.transactionCard}>
      {/* CARD HEADER */}

      <View style={styles.transactionTop}>
        <View style={styles.transactionIdentity}>
          <View style={styles.receiptIcon}>
            <ReceiptText
              size={19}
              color={COLORS.primaryDark}
            />
          </View>

          <View style={styles.transactionHeading}>
            <Text
              style={styles.billCode}
              numberOfLines={1}
            >
              {item.billCode || 'Invoice'}
            </Text>

            <Text style={styles.transactionDate}>
              {formatDate(item.createdAt)}
            </Text>
          </View>
        </View>

        <View
          style={[
            styles.billStatusBadge,
            { backgroundColor: status.background },
          ]}
        >
          <Text
            style={[
              styles.billStatusText,
              { color: status.color },
            ]}
          >
            {status.label}
          </Text>
        </View>
      </View>

      <View style={styles.transactionDivider} />

      {/* BILL DETAILS */}

      <View style={styles.transactionDetailRow}>
        <Text style={styles.detailLabel}>
          Table
        </Text>

        <Text style={styles.detailValue}>
          {getTableName(item)}
        </Text>
      </View>

      {item.session?.sessionCode ? (
        <View style={styles.transactionDetailRow}>
          <Text style={styles.detailLabel}>
            Session Code
          </Text>

          <Text style={styles.detailValue}>
            {item.session.sessionCode}
          </Text>
        </View>
      ) : null}

      <View style={styles.transactionDetailRow}>
        <Text style={styles.detailLabel}>
          Subtotal
        </Text>

        <Text style={styles.detailValue}>
          {formatCurrency(item.subtotalAmount)}
        </Text>
      </View>

      {toNumber(item.discountAmount) > 0 ? (
        <View style={styles.transactionDetailRow}>
          <Text style={styles.detailLabel}>
            Discount
          </Text>

          <Text style={styles.discountValue}>
            -{formatCurrency(item.discountAmount)}
          </Text>
        </View>
      ) : null}

      {/* TOTAL */}

      <View style={styles.transactionTotalRow}>
        <Text style={styles.totalLabel}>
          Total Amount
        </Text>

        <Text style={styles.totalValue}>
          {formatCurrency(item.finalAmount)}
        </Text>
      </View>

      {/* PAYMENT INFORMATION */}

      {payments.length > 0 ? (
        <View style={styles.paymentInfo}>
          <View style={styles.paymentInfoHeader}>
            <CreditCard
              size={15}
              color={COLORS.secondary}
            />

            <Text style={styles.paymentInfoTitle}>
              Payment Transactions
            </Text>
          </View>

          {payments.map(payment => (
            <View
              key={payment.id}
              style={styles.paymentRow}
            >
              <Text
                style={styles.paymentMethod}
                numberOfLines={1}
              >
                {getPaymentMethod(payment.paymentMethod)}
              </Text>

              <View style={styles.paymentRight}>
                <Text style={styles.paymentAmount}>
                  {formatCurrency(payment.amountPaid)}
                </Text>

                <Text
                  style={[
                    styles.paymentStatus,
                    isSuccessfulPayment(payment.status)
                      ? styles.paymentSuccess
                      : styles.paymentOther,
                  ]}
                >
                  {payment.status}
                </Text>
              </View>
            </View>
          ))}
        </View>
      ) : null}
    </View>
  )
}

/* =========================================================
 * MAIN SCREEN
 * ========================================================= */

export default function RevenueAuditLogScreen() {
  const { width } = useWindowDimensions()

  const isDesktop = width >= 900
  const isTablet = width >= 600

  const handleNavigate = useCashierSidebarNavigation()

  /* ---------------------------------------------------------
   * FILTER STATES
   * --------------------------------------------------------- */

  const [dateRange, setDateRange] =
    useState<DateRange>('MONTH')

  const [search, setSearch] = useState('')

  const [statusFilter, setStatusFilter] =
    useState<StatusFilter>('ALL')

  const [page, setPage] = useState(1)

  /* ---------------------------------------------------------
   * QUERY
   * --------------------------------------------------------- */

  const historyQuery = useQuery({
    queryKey: ['billing-history'],
    queryFn: billingService.getHistory,
  })

  const allHistory = historyQuery.data ?? []

  /* ---------------------------------------------------------
   * DATE FILTER
   * --------------------------------------------------------- */

  const dateFilteredHistory = useMemo(() => {
    return allHistory.filter(item =>
      isWithinRange(item.createdAt, dateRange),
    )
  }, [allHistory, dateRange])

  /* ---------------------------------------------------------
   * AVAILABLE STATUSES
   * --------------------------------------------------------- */

  const availableStatuses = useMemo(() => {
    return Array.from(
      new Set(
        dateFilteredHistory
          .map(item => item.status)
          .filter(Boolean),
      ),
    )
  }, [dateFilteredHistory])

  /* ---------------------------------------------------------
   * SEARCH & STATUS FILTER
   * --------------------------------------------------------- */

  const filteredHistory = useMemo(() => {
    const keyword = search.trim().toLowerCase()

    return dateFilteredHistory.filter(item => {
      const matchesSearch =
        !keyword ||
        (item.billCode || '')
          .toLowerCase()
          .includes(keyword) ||
        getTableName(item)
          .toLowerCase()
          .includes(keyword) ||
        (item.session?.sessionCode || '')
          .toLowerCase()
          .includes(keyword)

      const matchesStatus =
        statusFilter === 'ALL' ||
        item.status === statusFilter

      return matchesSearch && matchesStatus
    })
  }, [
    dateFilteredHistory,
    search,
    statusFilter,
  ])

  /* ---------------------------------------------------------
   * PAGINATION
   * --------------------------------------------------------- */

  const totalPages = Math.max(
    1,
    Math.ceil(filteredHistory.length / PAGE_SIZE),
  )

  const currentPage = Math.min(page, totalPages)

  const paginatedHistory = useMemo(() => {
    const startIndex = (currentPage - 1) * PAGE_SIZE

    return filteredHistory.slice(
      startIndex,
      startIndex + PAGE_SIZE,
    )
  }, [filteredHistory, currentPage])

  /* ---------------------------------------------------------
   * REVENUE SUMMARY
   * --------------------------------------------------------- */

  const totalBillValue = useMemo(() => {
    return dateFilteredHistory.reduce(
      (total, item) =>
        total + toNumber(item.finalAmount),
      0,
    )
  }, [dateFilteredHistory])

  const successfulPayments = useMemo(() => {
    return dateFilteredHistory.flatMap(item =>
      (item.payments || []).filter(payment =>
        isSuccessfulPayment(payment.status),
      ),
    )
  }, [dateFilteredHistory])

  const successfulPaymentTotal = useMemo(() => {
    return dateFilteredHistory.reduce(
      (total, item) =>
        total + getSuccessfulPaymentTotal(item),
      0,
    )
  }, [dateFilteredHistory])

  /* ---------------------------------------------------------
   * PAYMENT BREAKDOWN
   * --------------------------------------------------------- */

  const paymentBreakdown = useMemo(() => {
    const totals = new Map<string, number>()

    successfulPayments.forEach(payment => {
      const method = payment.paymentMethod || 'OTHER'

      const netAmount = Math.max(
        0,
        toNumber(payment.amountPaid) -
          toNumber(payment.changeAmount),
      )

      totals.set(
        method,
        (totals.get(method) || 0) + netAmount,
      )
    })

    return Array.from(totals.entries())
      .map(([method, amount]) => ({
        method,
        label: getPaymentMethod(method),
        amount,
        percentage:
          successfulPaymentTotal > 0
            ? (amount / successfulPaymentTotal) * 100
            : 0,
      }))
      .sort((a, b) => b.amount - a.amount)
  }, [
    successfulPayments,
    successfulPaymentTotal,
  ])

  /* ---------------------------------------------------------
   * COMPLETED BILLS
   * --------------------------------------------------------- */

  const completedBillCount =
    dateFilteredHistory.filter(item =>
      [
        'PAID',
        'COMPLETED',
        'SUCCESS',
        'SUCCEEDED',
      ].includes((item.status || '').toUpperCase()),
    ).length

  /* ---------------------------------------------------------
   * FILTER HANDLERS
   * --------------------------------------------------------- */

  const handleDateChange = (value: DateRange) => {
    setDateRange(value)
    setPage(1)
    setStatusFilter('ALL')
  }

  const handleSearchChange = (value: string) => {
    setSearch(value)
    setPage(1)
  }

  const handleStatusChange = (value: StatusFilter) => {
    setStatusFilter(value)
    setPage(1)
  }

  const handleRefresh = async () => {
    await historyQuery.refetch()
  }

  /* ---------------------------------------------------------
   * DATE RANGE DESCRIPTION
   * --------------------------------------------------------- */

  const dateRangeLabel =
    dateRange === 'DAY'
      ? 'today'
      : dateRange === 'WEEK'
        ? 'the last 7 days'
        : 'this month'

  /* ---------------------------------------------------------
   * LOADING STATE
   * --------------------------------------------------------- */

  if (historyQuery.isLoading) {
    return (
      <CashierLayout
        activeKey="revenue"
        onNavigate={handleNavigate}
      >
        <View style={styles.statePage}>
          <AppHeader
            eyebrow="CASHIER REPORTS"
            title="Revenue & Audit Log"
            subtitle="Monitor invoices and payment transactions"
          />

          <Loading label="Loading payment history..." />
        </View>
      </CashierLayout>
    )
  }

  /* ---------------------------------------------------------
   * ERROR STATE
   * --------------------------------------------------------- */

  if (historyQuery.isError) {
    return (
      <CashierLayout
        activeKey="revenue"
        onNavigate={handleNavigate}
      >
        <View style={styles.statePage}>
          <AppHeader
            eyebrow="CASHIER REPORTS"
            title="Revenue & Audit Log"
            subtitle="Monitor invoices and payment transactions"
          />

          <ErrorState
            title="Unable to Load Payment History"
            message="Please check your connection and try again."
            onRetry={() => {
              void historyQuery.refetch()
            }}
          />
        </View>
      </CashierLayout>
    )
  }

  /* ---------------------------------------------------------
   * MAIN RENDER
   * --------------------------------------------------------- */

  return (
    <CashierLayout
      activeKey="revenue"
      onNavigate={handleNavigate}
    >
      <View style={styles.page}>
        <ScrollView
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={historyQuery.isRefetching}
              onRefresh={handleRefresh}
              tintColor={COLORS.primary}
              colors={[COLORS.primary]}
            />
          }
          contentContainerStyle={[
            styles.scrollContent,
            {
              paddingHorizontal: isDesktop
                ? 30
                : isTablet
                  ? 24
                  : 16,
            },
          ]}
        >
          <View
            style={[
              styles.content,
              isDesktop && styles.contentDesktop,
            ]}
          >
            {/* PAGE HEADER */}

            <AppHeader
              eyebrow="CASHIER REPORTS"
              title="Revenue & Audit Log"
              subtitle="Monitor invoices and payment transactions"
            />

            {/* DATE RANGE FILTER */}

            <View style={styles.filterSection}>
              <View style={styles.filterHeading}>
                <View style={styles.filterTitleGroup}>
                  <CalendarDays
                    size={17}
                    color={COLORS.primary}
                  />

                  <Text style={styles.filterTitle}>
                    Date Range
                  </Text>
                </View>

                <Text style={styles.filterSubtitle}>
                  Filter report data
                </Text>
              </View>

              <View style={styles.rangeRow}>
                {DATE_OPTIONS.map(option => {
                  const selected =
                    dateRange === option.value

                  return (
                    <Pressable
                      key={option.value}
                      onPress={() =>
                        handleDateChange(option.value)
                      }
                      accessibilityRole="button"
                      accessibilityState={{
                        selected,
                      }}
                      style={[
                        styles.rangeButton,
                        selected &&
                          styles.rangeButtonActive,
                      ]}
                    >
                      <Text
                        style={[
                          styles.rangeText,
                          selected &&
                            styles.rangeTextActive,
                        ]}
                      >
                        {option.label}
                      </Text>
                    </Pressable>
                  )
                })}
              </View>
            </View>

            {/* KPI SUMMARY */}

            <View style={styles.section}>
              <View style={styles.sectionHeading}>
                <View>
                  <Text style={styles.sectionTitle}>
                    Revenue Overview
                  </Text>

                  <Text style={styles.sectionSubtitle}>
                    Statistics for {dateRangeLabel}
                  </Text>
                </View>
              </View>

              <View
                style={[
                  styles.kpiGrid,
                  isDesktop && styles.kpiGridDesktop,
                ]}
              >
                <KpiCard
                  icon={
                    <Wallet
                      size={19}
                      color={COLORS.primaryDark}
                    />
                  }
                  accent={COLORS.primary}
                  label="Total Invoice Value"
                  value={formatCurrency(totalBillValue)}
                  description={`${dateFilteredHistory.length} invoices in this period`}
                />

                <KpiCard
                  icon={
                    <CreditCard
                      size={19}
                      color={COLORS.success}
                    />
                  }
                  accent={COLORS.success}
                  label="Successful Payments"
                  value={formatCurrency(
                    successfulPaymentTotal,
                  )}
                  description={`${successfulPayments.length} successful transactions`}
                />

                <KpiCard
                  icon={
                    <ReceiptText
                      size={19}
                      color="#2563EB"
                    />
                  }
                  accent="#2563EB"
                  label="Completed Invoices"
                  value={String(completedBillCount)}
                  description={`During ${dateRangeLabel}`}
                />
              </View>
            </View>

            {/* PAYMENT BREAKDOWN */}

            <View style={styles.section}>
              <View style={styles.sectionHeading}>
                <View>
                  <Text style={styles.sectionTitle}>
                    Payment Methods
                  </Text>

                  <Text style={styles.sectionSubtitle}>
                    Successful transaction breakdown by payment method
                  </Text>
                </View>
              </View>

              {paymentBreakdown.length === 0 ? (
                <View style={styles.emptyBreakdown}>
                  <View style={styles.emptyBreakdownIcon}>
                    <CreditCard
                      size={22}
                      color={COLORS.secondary}
                    />
                  </View>

                  <Text style={styles.emptyBreakdownText}>
                    No successful payment transactions found
                    for this period.
                  </Text>
                </View>
              ) : (
                <View
                  style={[
                    styles.breakdownCard,
                    isDesktop &&
                      styles.breakdownCardDesktop,
                  ]}
                >
                  {paymentBreakdown.map(item => (
                    <View
                      key={item.method}
                      style={styles.breakdownItem}
                    >
                      <View style={styles.breakdownTop}>
                        <Text style={styles.breakdownLabel}>
                          {item.label}
                        </Text>

                        <Text style={styles.breakdownAmount}>
                          {formatCurrency(item.amount)}
                        </Text>
                      </View>

                      <View style={styles.progressTrack}>
                        <View
                          style={[
                            styles.progressFill,
                            {
                              width: `${Math.min(
                                100,
                                item.percentage,
                              )}%`,
                            },
                          ]}
                        />
                      </View>

                      <Text style={styles.percentageText}>
                        {item.percentage.toFixed(1)}%
                      </Text>
                    </View>
                  ))}
                </View>
              )}
            </View>

            {/* BILL HISTORY */}

            <View style={styles.section}>
              <View style={styles.sectionHeading}>
                <View>
                  <Text style={styles.sectionTitle}>
                    Invoice History
                  </Text>

                  <Text style={styles.sectionSubtitle}>
                    Search and monitor payment transactions
                  </Text>
                </View>

                <View style={styles.recordCountBadge}>
                  <Text style={styles.recordCount}>
                    {filteredHistory.length} results
                  </Text>
                </View>
              </View>

              {/* SEARCH */}

              <View style={styles.searchContainer}>
                <AppInput
                  value={search}
                  onChangeText={handleSearchChange}
                  placeholder="Search by invoice code, session code or table..."
                  leftElement={
                    <Search
                      size={18}
                      color={COLORS.muted}
                    />
                  }
                />
              </View>

              {/* STATUS FILTER */}

              <View style={styles.statusFilterSection}>
                <Text style={styles.filterLabel}>
                  Invoice Status
                </Text>

                <View style={styles.statusFilters}>
                  <Pressable
                    onPress={() =>
                      handleStatusChange('ALL')
                    }
                    style={[
                      styles.statusFilter,
                      statusFilter === 'ALL' &&
                        styles.statusFilterActive,
                    ]}
                  >
                    <Text
                      style={[
                        styles.statusFilterText,
                        statusFilter === 'ALL' &&
                          styles.statusFilterTextActive,
                      ]}
                    >
                      All
                    </Text>
                  </Pressable>

                  {availableStatuses.map(status => {
                    const selected =
                      statusFilter === status

                    return (
                      <Pressable
                        key={status}
                        onPress={() =>
                          handleStatusChange(status)
                        }
                        style={[
                          styles.statusFilter,
                          selected &&
                            styles.statusFilterActive,
                        ]}
                      >
                        <Text
                          style={[
                            styles.statusFilterText,
                            selected &&
                              styles.statusFilterTextActive,
                          ]}
                        >
                          {getBillStatus(status).label}
                        </Text>
                      </Pressable>
                    )
                  })}
                </View>
              </View>

              {/* TRANSACTION LIST */}

              {filteredHistory.length === 0 ? (
                <EmptyState
                  title="No Matching Invoices"
                  description="No invoices were found for the selected date range or filter criteria."
                  icon={
                    <ReceiptText
                      size={28}
                      color={COLORS.primary}
                    />
                  }
                  containerStyle={styles.emptyState}
                />
              ) : (
                <>
                  <View
                    style={[
                      styles.transactionList,
                      isDesktop &&
                        styles.transactionListDesktop,
                    ]}
                  >
                    {paginatedHistory.map(item => (
                      <TransactionCard
                        key={item.id}
                        item={item}
                      />
                    ))}
                  </View>

                  {/* PAGINATION */}

                  <View style={styles.pagination}>
                    <Pressable
                      disabled={currentPage <= 1}
                      onPress={() =>
                        setPage(current =>
                          Math.max(1, current - 1),
                        )
                      }
                      style={[
                        styles.pageButton,
                        currentPage <= 1 &&
                          styles.pageButtonDisabled,
                      ]}
                    >
                      <Text style={styles.pageButtonText}>
                        Previous
                      </Text>
                    </Pressable>

                    <View style={styles.pageInfo}>
                      <Text style={styles.pageLabel}>
                        Page {currentPage} of {totalPages}
                      </Text>

                      <Text style={styles.pageSubLabel}>
                        {filteredHistory.length} invoices
                      </Text>
                    </View>

                    <Pressable
                      disabled={currentPage >= totalPages}
                      onPress={() =>
                        setPage(current =>
                          Math.min(
                            totalPages,
                            current + 1,
                          ),
                        )
                      }
                      style={[
                        styles.pageButton,
                        currentPage >= totalPages &&
                          styles.pageButtonDisabled,
                      ]}
                    >
                      <Text style={styles.pageButtonText}>
                        Next
                      </Text>
                    </Pressable>
                  </View>
                </>
              )}
            </View>

            {/* FOOTER */}

            <View style={styles.footer}>
              <Text style={styles.footerBrand}>
                ROMS
              </Text>

              <Text style={styles.footerText}>
                Revenue Report & Cashier Audit Log
              </Text>
            </View>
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
  /* PAGE */

  page: {
    flex: 1,
    backgroundColor: COLORS.background,
  },

  statePage: {
    flex: 1,
    padding: 20,
    backgroundColor: COLORS.background,
    gap: 20,
  },

  scrollContent: {
    flexGrow: 1,
    paddingTop: 24,
    paddingBottom: 36,
  },

  content: {
    width: '100%',
    maxWidth: 1200,
    alignSelf: 'center',
    gap: 24,
  },

  contentDesktop: {
    gap: 26,
  },

  /* SECTION */

  section: {
    gap: 14,
  },

  sectionHeading: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },

  sectionTitle: {
    color: COLORS.text,
    fontSize: 16,
    fontWeight: '900',
  },

  sectionSubtitle: {
    color: COLORS.secondary,
    fontSize: 11,
    lineHeight: 17,
    marginTop: 4,
  },

  /* DATE FILTER */

  filterSection: {
    padding: 15,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surface,
    gap: 13,
  },

  filterHeading: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 8,
  },

  filterTitleGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },

  filterTitle: {
    color: COLORS.text,
    fontSize: 13,
    fontWeight: '800',
  },

  filterSubtitle: {
    color: COLORS.muted,
    fontSize: 11,
  },

  rangeRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },

  rangeButton: {
    flex: 1,
    minWidth: 85,
    minHeight: 40,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surface,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 8,
  },

  rangeButtonActive: {
    backgroundColor: COLORS.primarySoft,
    borderColor: COLORS.primary,
  },

  rangeText: {
    color: COLORS.secondary,
    fontSize: 12,
    fontWeight: '700',
  },

  rangeTextActive: {
    color: COLORS.primaryDark,
  },

  /* KPI */

  kpiGrid: {
    gap: 12,
  },

  kpiGridDesktop: {
    flexDirection: 'row',
    alignItems: 'stretch',
  },

  kpiCard: {
    flex: 1,
    minWidth: 0,
    padding: 17,
    borderRadius: 15,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surface,
    gap: 8,
    shadowColor: '#0F172A',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.025,
    shadowRadius: 7,
    elevation: 1,
  },

  kpiIcon: {
    width: 39,
    height: 39,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 2,
  },

  kpiLabel: {
    color: COLORS.secondary,
    fontSize: 12,
    fontWeight: '600',
  },

  kpiValue: {
    color: COLORS.text,
    fontSize: 21,
    fontWeight: '900',
  },

  kpiDescription: {
    color: COLORS.muted,
    fontSize: 11,
    lineHeight: 16,
  },

  /* PAYMENT BREAKDOWN */

  breakdownCard: {
    padding: 16,
    borderRadius: 15,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surface,
    gap: 18,
  },

  breakdownCardDesktop: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },

  breakdownItem: {
    flex: 1,
    minWidth: 220,
    gap: 8,
  },

  breakdownTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8,
  },

  breakdownLabel: {
    color: COLORS.secondary,
    fontSize: 12,
    fontWeight: '700',
  },

  breakdownAmount: {
    color: COLORS.text,
    fontSize: 13,
    fontWeight: '900',
  },

  progressTrack: {
    height: 9,
    borderRadius: 10,
    overflow: 'hidden',
    backgroundColor: COLORS.surfaceMuted,
  },

  progressFill: {
    height: '100%',
    borderRadius: 10,
    backgroundColor: COLORS.primary,
  },

  percentageText: {
    color: COLORS.muted,
    fontSize: 11,
    textAlign: 'right',
  },

  emptyBreakdown: {
    padding: 22,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surface,
    gap: 10,
  },

  emptyBreakdownIcon: {
    width: 44,
    height: 44,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.surfaceMuted,
  },

  emptyBreakdownText: {
    color: COLORS.secondary,
    fontSize: 12,
    lineHeight: 18,
    textAlign: 'center',
  },

  /* SEARCH */

  searchContainer: {
    width: '100%',
  },

  filterLabel: {
    color: COLORS.secondary,
    fontSize: 11,
    fontWeight: '700',
  },

  /* STATUS FILTER */

  statusFilterSection: {
    gap: 9,
  },

  statusFilters: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },

  statusFilter: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surface,
  },

  statusFilterActive: {
    borderColor: COLORS.primary,
    backgroundColor: COLORS.primarySoft,
  },

  statusFilterText: {
    color: COLORS.secondary,
    fontSize: 11,
    fontWeight: '700',
  },

  statusFilterTextActive: {
    color: COLORS.primaryDark,
  },

  recordCountBadge: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 18,
    backgroundColor: COLORS.surfaceMuted,
  },

  recordCount: {
    color: COLORS.secondary,
    fontSize: 11,
    fontWeight: '700',
  },

  /* TRANSACTION LIST */

  transactionList: {
    gap: 12,
  },

  transactionListDesktop: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'stretch',
  },

  transactionCard: {
    flex: 1,
    minWidth: 280,
    padding: 15,
    borderRadius: 15,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surface,
    gap: 12,
    shadowColor: '#0F172A',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.025,
    shadowRadius: 6,
    elevation: 1,
  },

  transactionTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },

  transactionIdentity: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },

  receiptIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: COLORS.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },

  transactionHeading: {
    flex: 1,
    gap: 4,
  },

  billCode: {
    color: COLORS.text,
    fontSize: 13,
    fontWeight: '900',
  },

  transactionDate: {
    color: COLORS.muted,
    fontSize: 10,
  },

  billStatusBadge: {
    paddingHorizontal: 9,
    paddingVertical: 6,
    borderRadius: 18,
  },

  billStatusText: {
    fontSize: 10,
    fontWeight: '800',
  },

  transactionDivider: {
    height: 1,
    backgroundColor: COLORS.border,
  },

  transactionDetailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 10,
  },

  detailLabel: {
    color: COLORS.secondary,
    fontSize: 11,
  },

  detailValue: {
    flex: 1,
    color: COLORS.text,
    fontSize: 11,
    fontWeight: '700',
    textAlign: 'right',
  },

  discountValue: {
    color: COLORS.success,
    fontSize: 11,
    fontWeight: '800',
  },

  /* TOTAL */

  transactionTotalRow: {
    paddingTop: 11,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 10,
  },

  totalLabel: {
    color: COLORS.text,
    fontSize: 12,
    fontWeight: '800',
  },

  totalValue: {
    color: COLORS.primaryDark,
    fontSize: 15,
    fontWeight: '900',
  },

  /* PAYMENT INFORMATION */

  paymentInfo: {
    marginTop: 2,
    padding: 12,
    borderRadius: 11,
    backgroundColor: '#F8FAFC',
    gap: 10,
  },

  paymentInfoHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },

  paymentInfoTitle: {
    color: COLORS.secondary,
    fontSize: 11,
    fontWeight: '800',
  },

  paymentRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 10,
  },

  paymentMethod: {
    flex: 1,
    color: COLORS.secondary,
    fontSize: 11,
  },

  paymentRight: {
    alignItems: 'flex-end',
    gap: 3,
  },

  paymentAmount: {
    color: COLORS.text,
    fontSize: 11,
    fontWeight: '800',
  },

  paymentStatus: {
    fontSize: 10,
    fontWeight: '700',
  },

  paymentSuccess: {
    color: COLORS.success,
  },

  paymentOther: {
    color: COLORS.warning,
  },

  /* EMPTY STATE */

  emptyState: {
    borderRadius: 15,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
  },

  /* PAGINATION */

  pagination: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    paddingTop: 5,
  },

  pageButton: {
    minWidth: 76,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 15,
    paddingVertical: 10,
    borderRadius: 9,
    backgroundColor: COLORS.primarySoft,
    borderWidth: 1,
    borderColor: '#FED7AA',
  },

  pageButtonDisabled: {
    opacity: 0.4,
  },

  pageButtonText: {
    color: COLORS.primaryDark,
    fontSize: 12,
    fontWeight: '800',
  },

  pageInfo: {
    alignItems: 'center',
    gap: 3,
  },

  pageLabel: {
    color: COLORS.text,
    fontSize: 12,
    fontWeight: '800',
  },

  pageSubLabel: {
    color: COLORS.muted,
    fontSize: 10,
  },

  /* FOOTER */

  footer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: 8,
    paddingBottom: 10,
    gap: 4,
  },

  footerBrand: {
    color: COLORS.navy,
    fontSize: 16,
    fontWeight: '900',
    letterSpacing: 2,
  },

  footerText: {
    color: COLORS.muted,
    fontSize: 10,
  },
})
