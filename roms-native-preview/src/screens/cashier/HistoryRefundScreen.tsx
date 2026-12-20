
import React, {
  useCallback,
  useEffect,
  useMemo,
  useState,
} from 'react'

import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  useWindowDimensions,
} from 'react-native'

import { SafeAreaView } from 'react-native-safe-area-context'

import {
  AlertCircle,
  Banknote,
  CalendarDays,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  CreditCard,
  FileText,
  RefreshCw,
  Receipt,
  Search,
  Smartphone,
  Wallet,
} from 'lucide-react-native'

import type { LucideIcon } from 'lucide-react-native'

import { billingService } from '@/services/modules/billingService'
import { useCashierLocale } from '@/contexts/CashierLocaleContext'

/* =====================================================
   TYPES
===================================================== */

interface BillingPaymentHistory {
  id?: string
  paymentMethod: string
  status: string
  amountPaid: number
  changeAmount: number
  createdAt: string
}

interface BillingHistoryItem {
  id: string
  billCode?: string
  sessionId: string
  createdAt: string
  subtotalAmount: number
  discountAmount: number
  finalAmount: number
  payments?: BillingPaymentHistory[]
  session?: {
    table?: {
      tableNumber?: string | number
    }
  }
}

interface BillingHistoryResponse {
  data?: BillingHistoryItem[]
}

type PaymentMethod = 'CASH' | 'BANK_TRANSFER' | 'E_WALLET'

interface PaymentSummaryItem {
  method: PaymentMethod
  label: string
  count: number
  amount: number
}

interface SummaryCardProps {
  title: string
  value: string
  description: string
  icon: LucideIcon
  accent: 'orange' | 'blue' | 'green' | 'purple'
  compact?: boolean
}

/* =====================================================
   COLORS
===================================================== */

const COLORS = {
  navy: '#111827',
  navyLight: '#1F2937',

  orange: '#F97316',
  orangeLight: '#FFF7ED',
  orangeBorder: '#FED7AA',

  background: '#F8FAFC',
  white: '#FFFFFF',
  border: '#E5E7EB',

  text: '#1F2937',
  secondary: '#64748B',
  muted: '#94A3B8',

  green: '#16A34A',
  greenLight: '#F0FDF4',

  red: '#DC2626',
  redLight: '#FEF2F2',

  blue: '#2563EB',
  blueLight: '#EFF6FF',
}

/* =====================================================
   HELPERS
===================================================== */

const toNumber = (value: unknown): number => {
  const numberValue = Number(value ?? 0)

  return Number.isFinite(numberValue)
    ? numberValue
    : 0
}

const formatCurrency = (value: number): string => {
  return `${toNumber(value).toLocaleString('vi-VN')} ₫`
}

const isValidDate = (date: Date): boolean => {
  return !Number.isNaN(date.getTime())
}

const toDateKey = (date: Date): string => {
  if (!isValidDate(date)) return ''

  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')

  return `${year}-${month}-${day}`
}

const formatDate = (
  date: Date,
  locale: 'vi' | 'en',
): string => {
  if (!isValidDate(date)) return '--'

  return date.toLocaleDateString(
    locale === 'vi' ? 'vi-VN' : 'en-US',
    {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
    },
  )
}

const formatTime = (
  date: Date,
  locale: 'vi' | 'en',
): string => {
  if (!isValidDate(date)) return '--:--'

  return date.toLocaleTimeString(
    locale === 'vi' ? 'vi-VN' : 'en-US',
    {
      hour: '2-digit',
      minute: '2-digit',
    },
  )
}

/* =====================================================
   RESPONSE NORMALIZER
===================================================== */

const isRecord = (
  value: unknown,
): value is Record<string, unknown> => {
  return (
    typeof value === 'object' &&
    value !== null &&
    !Array.isArray(value)
  )
}

const normalizePayment = (
  value: unknown,
): BillingPaymentHistory | null => {
  if (!isRecord(value)) return null

  return {
    id: typeof value.id === 'string'
      ? value.id
      : undefined,

    paymentMethod:
      typeof value.paymentMethod === 'string'
        ? value.paymentMethod
        : 'UNKNOWN',

    status:
      typeof value.status === 'string'
        ? value.status
        : '',

    amountPaid: toNumber(value.amountPaid),
    changeAmount: toNumber(value.changeAmount),

    createdAt:
      typeof value.createdAt === 'string'
        ? value.createdAt
        : '',
  }
}

const normalizeBill = (
  value: unknown,
): BillingHistoryItem | null => {
  if (!isRecord(value)) return null

  if (
    typeof value.id !== 'string' &&
    typeof value.id !== 'number'
  ) {
    return null
  }

  const rawSession = isRecord(value.session)
    ? value.session
    : undefined

  const rawTable =
    rawSession && isRecord(rawSession.table)
      ? rawSession.table
      : undefined

  const rawPayments = Array.isArray(value.payments)
    ? value.payments
    : []

  return {
    id: String(value.id),

    billCode:
      typeof value.billCode === 'string'
        ? value.billCode
        : undefined,

    sessionId:
      value.sessionId !== undefined &&
      value.sessionId !== null
        ? String(value.sessionId)
        : '',

    createdAt:
      typeof value.createdAt === 'string'
        ? value.createdAt
        : '',

    subtotalAmount: toNumber(value.subtotalAmount),
    discountAmount: toNumber(value.discountAmount),
    finalAmount: toNumber(value.finalAmount),

    payments: rawPayments
      .map(normalizePayment)
      .filter(
        (payment): payment is BillingPaymentHistory =>
          payment !== null,
      ),

    session: rawTable
      ? {
          table: {
            tableNumber:
              typeof rawTable.tableNumber === 'string' ||
              typeof rawTable.tableNumber === 'number'
                ? rawTable.tableNumber
                : undefined,
          },
        }
      : undefined,
  }
}

const normalizeHistoryResponse = (
  response: unknown,
): BillingHistoryItem[] => {
  let rawData: unknown = response

  if (isRecord(response) && 'data' in response) {
    rawData = response.data
  }

  if (!Array.isArray(rawData)) {
    return []
  }

  return rawData
    .map(normalizeBill)
    .filter(
      (bill): bill is BillingHistoryItem =>
        bill !== null,
    )
}

/* =====================================================
   PAYMENT HELPERS
===================================================== */

const getSuccessfulPayments = (
  bill: BillingHistoryItem,
): BillingPaymentHistory[] => {
  if (!Array.isArray(bill.payments)) {
    return []
  }

  return bill.payments.filter(
    (payment: BillingPaymentHistory) =>
      payment.status === 'SUCCESS',
  )
}

const getCompletedAt = (
  bill: BillingHistoryItem,
): Date => {
  const payments = getSuccessfulPayments(bill)

  const validPayments = payments
    .map(payment => ({
      payment,
      date: new Date(payment.createdAt),
    }))
    .filter(item => isValidDate(item.date))

  if (validPayments.length > 0) {
    validPayments.sort(
      (a, b) => b.date.getTime() - a.date.getTime(),
    )

    return validPayments[0].date
  }

  const createdDate = new Date(bill.createdAt)

  return isValidDate(createdDate)
    ? createdDate
    : new Date(0)
}

const getPaymentLabel = (
  method: string,
  locale: 'vi' | 'en',
): string => {
  const labels: Record<
    string,
    { vi: string; en: string }
  > = {
    CASH: {
      vi: 'Tiền mặt',
      en: 'Cash',
    },

    BANK_TRANSFER: {
      vi: 'Chuyển khoản',
      en: 'Bank transfer',
    },

    E_WALLET: {
      vi: 'Ví điện tử',
      en: 'E-wallet',
    },

    UNKNOWN: {
      vi: 'Không xác định',
      en: 'Unknown',
    },
  }

  return labels[method]?.[locale] ?? method
}

const getPaymentIcon = (
  method: string,
): LucideIcon => {
  switch (method) {
    case 'CASH':
      return Banknote

    case 'BANK_TRANSFER':
      return CreditCard

    case 'E_WALLET':
      return Smartphone

    default:
      return Wallet
  }
}

const getBillReference = (
  bill: BillingHistoryItem,
): string => {
  return bill.billCode || bill.id
}

const getSessionLabel = (
  bill: BillingHistoryItem,
  locale: 'vi' | 'en',
): string => {
  const tableNumber = bill.session?.table?.tableNumber

  if (
    tableNumber !== undefined &&
    tableNumber !== null
  ) {
    return locale === 'vi'
      ? `Bàn ${tableNumber}`
      : `Table ${tableNumber}`
  }

  return locale === 'vi'
    ? `Phiên ${bill.sessionId || '--'}`
    : `Session ${bill.sessionId || '--'}`
}

const getPaymentNetAmount = (
  payment: BillingPaymentHistory,
): number => {
  return Math.max(
    0,
    toNumber(payment.amountPaid) -
      toNumber(payment.changeAmount),
  )
}

/* =====================================================
   MAIN SCREEN
===================================================== */

export default function PosHistoryAndRefundScreen() {
  const { width } = useWindowDimensions()

  const isDesktop = width >= 1100
  const isTablet = width >= 700

  const { locale, t } = useCashierLocale()

  const currentLocale: 'vi' | 'en' =
    locale === 'vi' ? 'vi' : 'en'

  const [history, setHistory] = useState<
    BillingHistoryItem[]
  >([])

  const [selectedBillId, setSelectedBillId] =
    useState<string | null>(null)

  const [searchQuery, setSearchQuery] = useState('')
  const [selectedDate, setSelectedDate] =
    useState(new Date())

  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const today = useMemo(() => new Date(), [])

  /* LOAD HISTORY */

  const loadHistory = useCallback(async () => {
    try {
      setError(null)

      const response: unknown =
        await billingService.getHistory()

      const data = normalizeHistoryResponse(response)

      setHistory(data)

      setSelectedBillId(currentId => {
        if (
          currentId &&
          data.some(item => item.id === currentId)
        ) {
          return currentId
        }

        return data[0]?.id ?? null
      })
    } catch (err) {
      console.error(
        'Load billing history error:',
        err,
      )

      setError(
        currentLocale === 'vi'
          ? 'Không thể tải lịch sử giao dịch. Vui lòng thử lại.'
          : 'Unable to load transaction history. Please try again.',
      )
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }, [currentLocale])

  useEffect(() => {
    loadHistory()
  }, [loadHistory])

  const handleRefresh = useCallback(() => {
    setRefreshing(true)
    loadHistory()
  }, [loadHistory])

  /* DATE FILTER */

  const handlePreviousDay = () => {
    setSelectedDate(current => {
      const next = new Date(current)
      next.setDate(next.getDate() - 1)
      return next
    })
  }

  const handleNextDay = () => {
    setSelectedDate(current => {
      const next = new Date(current)
      next.setDate(next.getDate() + 1)
      return next
    })
  }

  const handleToday = () => {
    setSelectedDate(new Date())
  }

  const isToday =
    toDateKey(selectedDate) === toDateKey(today)

  /* FILTERED BILLS */

  const dateBills = useMemo(() => {
    return history.filter(bill => {
      return (
        toDateKey(getCompletedAt(bill)) ===
        toDateKey(selectedDate)
      )
    })
  }, [history, selectedDate])

  const filteredBills = useMemo(() => {
    const keyword = searchQuery.trim().toLowerCase()

    if (!keyword) return dateBills

    return dateBills.filter(bill => {
      const successfulPayments =
        getSuccessfulPayments(bill)

      const searchableValues = [
        bill.billCode,
        bill.id,
        bill.sessionId,
        getSessionLabel(bill, currentLocale),

        ...successfulPayments.map(payment =>
          getPaymentLabel(
            payment.paymentMethod,
            currentLocale,
          ),
        ),
      ]

      return searchableValues.some(value =>
        String(value ?? '')
          .toLowerCase()
          .includes(keyword),
      )
    })
  }, [
    dateBills,
    searchQuery,
    currentLocale,
  ])

  const selectedBill = useMemo(() => {
    if (!selectedBillId) return null

    return (
      filteredBills.find(
        bill => bill.id === selectedBillId,
      ) ??
      dateBills.find(
        bill => bill.id === selectedBillId,
      ) ??
      null
    )
  }, [
    selectedBillId,
    filteredBills,
    dateBills,
  ])

  useEffect(() => {
    if (filteredBills.length === 0) {
      setSelectedBillId(null)
      return
    }

    const selectedStillExists =
      filteredBills.some(
        bill => bill.id === selectedBillId,
      )

    if (!selectedStillExists) {
      setSelectedBillId(filteredBills[0].id)
    }
  }, [filteredBills, selectedBillId])

  /* DAILY SUMMARY */

  const dailySummary = useMemo(() => {
    const subtotal = dateBills.reduce(
      (sum, bill) =>
        sum + toNumber(bill.subtotalAmount),
      0,
    )

    const discount = dateBills.reduce(
      (sum, bill) =>
        sum + toNumber(bill.discountAmount),
      0,
    )

    const total = dateBills.reduce(
      (sum, bill) =>
        sum + toNumber(bill.finalAmount),
      0,
    )

    const count = dateBills.length

    return {
      subtotal,
      discount,
      total,
      count,
      average: count > 0 ? total / count : 0,
    }
  }, [dateBills])

  /* PAYMENT SUMMARY */

  const paymentSummary =
    useMemo<PaymentSummaryItem[]>(() => {
      const methods: PaymentMethod[] = [
        'CASH',
        'BANK_TRANSFER',
        'E_WALLET',
      ]

      return methods.map(method => {
        const payments = dateBills.flatMap(bill =>
          getSuccessfulPayments(bill).filter(
            payment =>
              payment.paymentMethod === method,
          ),
        )

        return {
          method,
          label: getPaymentLabel(
            method,
            currentLocale,
          ),
          count: payments.length,
          amount: payments.reduce(
            (sum, payment) =>
              sum + getPaymentNetAmount(payment),
            0,
          ),
        }
      })
    }, [dateBills, currentLocale])

  const selectedPayments = useMemo(() => {
    if (!selectedBill) return []

    return getSuccessfulPayments(selectedBill)
  }, [selectedBill])

  /* TEXT */

  const pageTitle = t(
    'Lịch sử giao dịch',
    'Transaction History',
  )

  const pageSubtitle = t(
    'Theo dõi hóa đơn và các giao dịch thanh toán',
    'Track bills and payment transactions',
  )

  const emptyMessage = searchQuery.trim()
    ? t(
        'Không tìm thấy giao dịch phù hợp',
        'No matching transactions found',
      )
    : t(
        'Không có giao dịch trong ngày này',
        'No transactions found for this day',
      )

  /* LOADING */

  if (loading) {
    return (
      <SafeAreaView
        style={styles.loadingContainer}
        edges={['bottom']}
      >
        <ActivityIndicator
          size="large"
          color={COLORS.orange}
        />

        <Text style={styles.loadingText}>
          {t(
            'Đang tải lịch sử giao dịch...',
            'Loading transactions...',
          )}
        </Text>
      </SafeAreaView>
    )
  }

  /* RENDER */

  return (
    <SafeAreaView
      style={styles.safeArea}
      edges={['bottom']}
    >
      <ScrollView
        style={styles.screen}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            tintColor={COLORS.orange}
            colors={[COLORS.orange]}
          />
        }
      >
        {/* PAGE HEADER */}

        <View style={styles.pageHeader}>
          <View style={styles.headerTitleGroup}>
            <View style={styles.headerIcon}>
              <Receipt
                size={23}
                color={COLORS.orange}
              />
            </View>

            <View style={styles.headerTextGroup}>
              <Text style={styles.pageTitle}>
                {pageTitle}
              </Text>

              <Text style={styles.pageSubtitle}>
                {pageSubtitle}
              </Text>
            </View>
          </View>

          <Pressable
            style={({ pressed }) => [
              styles.refreshButton,
              pressed && styles.pressed,
            ]}
            onPress={handleRefresh}
          >
            <RefreshCw
              size={17}
              color={COLORS.navy}
            />

            <Text style={styles.refreshButtonText}>
              {t('Làm mới', 'Refresh')}
            </Text>
          </Pressable>
        </View>

        {/* ERROR */}

        {error && (
          <View style={styles.errorBanner}>
            <AlertCircle
              size={19}
              color={COLORS.red}
            />

            <Text style={styles.errorText}>
              {error}
            </Text>

            <Pressable onPress={handleRefresh}>
              <Text style={styles.retryText}>
                {t('Thử lại', 'Retry')}
              </Text>
            </Pressable>
          </View>
        )}

        {/* SEARCH + DATE */}

        <View style={styles.filterCard}>
          <View style={styles.searchContainer}>
            <Search
              size={19}
              color={COLORS.muted}
            />

            <TextInput
              value={searchQuery}
              onChangeText={setSearchQuery}
              placeholder={t(
                'Tìm mã hóa đơn, bàn, phương thức thanh toán...',
                'Search bill code, table, payment method...',
              )}
              placeholderTextColor={COLORS.muted}
              style={styles.searchInput}
              returnKeyType="search"
            />

            {searchQuery.length > 0 && (
              <Pressable
                onPress={() => setSearchQuery('')}
              >
                <Text style={styles.clearSearch}>
                  {t('Xóa', 'Clear')}
                </Text>
              </Pressable>
            )}
          </View>

          <View style={styles.filterDivider} />

          <View style={styles.dateFilter}>
            <View style={styles.dateLabel}>
              <CalendarDays
                size={18}
                color={COLORS.orange}
              />

              <Text style={styles.dateLabelText}>
                {t(
                  'Ngày giao dịch',
                  'Transaction date',
                )}
              </Text>
            </View>

            <View style={styles.dateControls}>
              <Pressable
                style={styles.dateArrow}
                onPress={handlePreviousDay}
              >
                <ChevronLeft
                  size={20}
                  color={COLORS.navy}
                />
              </Pressable>

              <Text style={styles.dateValue}>
                {formatDate(
                  selectedDate,
                  currentLocale,
                )}
              </Text>

              <Pressable
                style={[
                  styles.dateArrow,
                  isToday && styles.disabledButton,
                ]}
                onPress={handleNextDay}
                disabled={isToday}
              >
                <ChevronRight
                  size={20}
                  color={
                    isToday
                      ? COLORS.muted
                      : COLORS.navy
                  }
                />
              </Pressable>

              <Pressable
                style={[
                  styles.todayButton,
                  isToday &&
                    styles.todayButtonActive,
                ]}
                onPress={handleToday}
              >
                <Text
                  style={[
                    styles.todayButtonText,
                    isToday &&
                      styles.todayButtonTextActive,
                  ]}
                >
                  {t('Hôm nay', 'Today')}
                </Text>
              </Pressable>
            </View>
          </View>
        </View>

        {/* DAILY SUMMARY */}

        <View style={styles.sectionHeader}>
          <View>
            <Text style={styles.sectionTitle}>
              {t(
                'Tổng quan giao dịch',
                'Transaction Overview',
              )}
            </Text>

            <Text style={styles.sectionSubtitle}>
              {t(
                'Thống kê trong ngày đã chọn',
                'Statistics for the selected date',
              )}
            </Text>
          </View>
        </View>

        <View style={styles.summaryGrid}>
          <SummaryCard
            title={t(
              'Tổng doanh thu',
              'Total Revenue',
            )}
            value={formatCurrency(
              dailySummary.total,
            )}
            description={t(
              'Tổng giá trị hóa đơn',
              'Total bill value',
            )}
            icon={Wallet}
            accent="orange"
            compact={!isTablet}
          />

          <SummaryCard
            title={t('Số hóa đơn', 'Total Bills')}
            value={String(dailySummary.count)}
            description={t(
              'Hóa đơn trong ngày',
              'Bills for the day',
            )}
            icon={Receipt}
            accent="blue"
            compact={!isTablet}
          />

          <SummaryCard
            title={t('Giảm giá', 'Discounts')}
            value={formatCurrency(
              dailySummary.discount,
            )}
            description={t(
              'Tổng tiền giảm',
              'Total discount',
            )}
            icon={CreditCard}
            accent="green"
            compact={!isTablet}
          />

          <SummaryCard
            title={t(
              'Giá trị trung bình',
              'Average Bill',
            )}
            value={formatCurrency(
              dailySummary.average,
            )}
            description={t(
              'Trung bình mỗi hóa đơn',
              'Average per bill',
            )}
            icon={FileText}
            accent="purple"
            compact={!isTablet}
          />
        </View>

        {/* TRANSACTION CONTENT */}

        <View
          style={[
            styles.mainGrid,
            isDesktop && styles.mainGridDesktop,
          ]}
        >
          {/* TRANSACTION LIST */}

          <View
            style={[
              styles.listPanel,
              isDesktop && styles.listPanelDesktop,
            ]}
          >
            <View style={styles.panelHeader}>
              <View>
                <Text style={styles.panelTitle}>
                  {t(
                    'Danh sách giao dịch',
                    'Transaction List',
                  )}
                </Text>

                <Text style={styles.panelSubtitle}>
                  {filteredBills.length}{' '}
                  {t('giao dịch', 'transactions')}
                </Text>
              </View>

              <View style={styles.countBadge}>
                <Text style={styles.countBadgeText}>
                  {filteredBills.length}
                </Text>
              </View>
            </View>

            {filteredBills.length === 0 ? (
              <View style={styles.emptyState}>
                <View style={styles.emptyIcon}>
                  <Receipt
                    size={30}
                    color={COLORS.muted}
                  />
                </View>

                <Text style={styles.emptyTitle}>
                  {emptyMessage}
                </Text>

                <Text style={styles.emptyDescription}>
                  {t(
                    'Hãy thử thay đổi ngày hoặc từ khóa tìm kiếm.',
                    'Try changing the date or search keyword.',
                  )}
                </Text>
              </View>
            ) : (
              <View style={styles.transactionList}>
                {filteredBills.map(bill => {
                  const active =
                    selectedBillId === bill.id

                  const completedAt =
                    getCompletedAt(bill)

                  const payments =
                    getSuccessfulPayments(bill)

                  return (
                    <Pressable
                      key={bill.id}
                      onPress={() =>
                        setSelectedBillId(bill.id)
                      }
                      style={({ pressed }) => [
                        styles.transactionItem,
                        active &&
                          styles.transactionItemActive,
                        pressed && styles.pressed,
                      ]}
                    >
                      <View style={styles.transactionTop}>
                        <View
                          style={styles.transactionIdentity}
                        >
                          <View
                            style={[
                              styles.transactionIcon,
                              active &&
                                styles.transactionIconActive,
                            ]}
                          >
                            <Receipt
                              size={19}
                              color={
                                active
                                  ? COLORS.orange
                                  : COLORS.secondary
                              }
                            />
                          </View>

                          <View
                            style={styles.transactionInfo}
                          >
                            <Text
                              style={styles.transactionCode}
                              numberOfLines={1}
                            >
                              {getBillReference(bill)}
                            </Text>

                            <Text
                              style={styles.transactionTable}
                            >
                              {getSessionLabel(
                                bill,
                                currentLocale,
                              )}
                            </Text>
                          </View>
                        </View>

                        <View style={styles.paidBadge}>
                          <CheckCircle2
                            size={13}
                            color={COLORS.green}
                          />

                          <Text
                            style={styles.paidBadgeText}
                          >
                            {t(
                              'Đã thanh toán',
                              'Paid',
                            )}
                          </Text>
                        </View>
                      </View>

                      <View
                        style={styles.transactionBottom}
                      >
                        <View
                          style={styles.transactionMeta}
                        >
                          <Text
                            style={styles.transactionTime}
                          >
                            {formatTime(
                              completedAt,
                              currentLocale,
                            )}
                          </Text>

                          <Text
                            style={styles.transactionPayment}
                          >
                            {payments.length > 0
                              ? getPaymentLabel(
                                  payments[0].paymentMethod,
                                  currentLocale,
                                )
                              : t(
                                  'Chưa có thông tin',
                                  'No information',
                                )}
                          </Text>
                        </View>

                        <Text
                          style={styles.transactionAmount}
                        >
                          {formatCurrency(
                            bill.finalAmount,
                          )}
                        </Text>
                      </View>
                    </Pressable>
                  )
                })}
              </View>
            )}
          </View>

          {/* BILL DETAIL */}

          <View
            style={[
              styles.detailPanel,
              isDesktop &&
                styles.detailPanelDesktop,
            ]}
          >
            <View style={styles.panelHeader}>
              <View>
                <Text style={styles.panelTitle}>
                  {t(
                    'Chi tiết hóa đơn',
                    'Bill Details',
                  )}
                </Text>

                <Text style={styles.panelSubtitle}>
                  {t(
                    'Thông tin thanh toán',
                    'Payment information',
                  )}
                </Text>
              </View>

              <View style={styles.detailHeaderIcon}>
                <FileText
                  size={19}
                  color={COLORS.orange}
                />
              </View>
            </View>

            {selectedBill ? (
              <View style={styles.detailContent}>
                {/* BILL IDENTIFICATION */}

                <View style={styles.billIdentityCard}>
                  <View
                    style={styles.billIdentityTop}
                  >
                    <View>
                      <Text style={styles.billCodeLabel}>
                        {t('Mã hóa đơn', 'Bill Code')}
                      </Text>

                      <Text style={styles.billCode}>
                        {getBillReference(selectedBill)}
                      </Text>
                    </View>

                    <View style={styles.paidBadgeLarge}>
                      <CheckCircle2
                        size={15}
                        color={COLORS.green}
                      />

                      <Text
                        style={styles.paidBadgeLargeText}
                      >
                        {t(
                          'Đã thanh toán',
                          'Paid',
                        )}
                      </Text>
                    </View>
                  </View>

                  <View
                    style={styles.billIdentityDivider}
                  />

                  <View style={styles.billInfoRow}>
                    <Text style={styles.billInfoLabel}>
                      {t(
                        'Bàn / Phiên',
                        'Table / Session',
                      )}
                    </Text>

                    <Text style={styles.billInfoValue}>
                      {getSessionLabel(
                        selectedBill,
                        currentLocale,
                      )}
                    </Text>
                  </View>

                  <View style={styles.billInfoRow}>
                    <Text style={styles.billInfoLabel}>
                      {t(
                        'Thời gian thanh toán',
                        'Payment time',
                      )}
                    </Text>

                    <Text style={styles.billInfoValue}>
                      {formatDate(
                        getCompletedAt(selectedBill),
                        currentLocale,
                      )}{' '}
                      {formatTime(
                        getCompletedAt(selectedBill),
                        currentLocale,
                      )}
                    </Text>
                  </View>
                </View>

                {/* AMOUNT BREAKDOWN */}

                <View style={styles.detailSection}>
                  <Text style={styles.detailSectionTitle}>
                    {t(
                      'Tổng kết hóa đơn',
                      'Bill Summary',
                    )}
                  </Text>

                  <View style={styles.amountRow}>
                    <Text style={styles.amountLabel}>
                      {t('Tạm tính', 'Subtotal')}
                    </Text>

                    <Text style={styles.amountValue}>
                      {formatCurrency(
                        selectedBill.subtotalAmount,
                      )}
                    </Text>
                  </View>

                  <View style={styles.amountRow}>
                    <Text style={styles.amountLabel}>
                      {t('Giảm giá', 'Discount')}
                    </Text>

                    <Text style={styles.discountValue}>
                      -{formatCurrency(
                        selectedBill.discountAmount,
                      )}
                    </Text>
                  </View>

                  <View style={styles.amountDivider} />

                  <View style={styles.totalAmountRow}>
                    <Text
                      style={styles.totalAmountLabel}
                    >
                      {t(
                        'Tổng thanh toán',
                        'Total Payment',
                      )}
                    </Text>

                    <Text
                      style={styles.totalAmountValue}
                    >
                      {formatCurrency(
                        selectedBill.finalAmount,
                      )}
                    </Text>
                  </View>
                </View>

                {/* PAYMENT HISTORY */}

                <View style={styles.detailSection}>
                  <View
                    style={styles.paymentHistoryHeader}
                  >
                    <Text
                      style={styles.detailSectionTitle}
                    >
                      {t(
                        'Lịch sử thanh toán',
                        'Payment History',
                      )}
                    </Text>

                    <View
                      style={styles.paymentCountBadge}
                    >
                      <Text
                        style={styles.paymentCountText}
                      >
                        {selectedPayments.length}
                      </Text>
                    </View>
                  </View>

                  {selectedPayments.length === 0 ? (
                    <Text style={styles.noPaymentText}>
                      {t(
                        'Không có thông tin thanh toán thành công.',
                        'No successful payment information.',
                      )}
                    </Text>
                  ) : (
                    selectedPayments.map(
                      (payment, index) => {
                        const PaymentIcon =
                          getPaymentIcon(
                            payment.paymentMethod,
                          )

                        const paymentDate =
                          new Date(payment.createdAt)

                        return (
                          <View
                            key={
                              payment.id ??
                              `${payment.createdAt}-${index}`
                            }
                            style={styles.paymentItem}
                          >
                            <View
                              style={styles.paymentItemLeft}
                            >
                              <View
                                style={styles.paymentIcon}
                              >
                                <PaymentIcon
                                  size={18}
                                  color={COLORS.orange}
                                />
                              </View>

                              <View
                                style={styles.paymentInfo}
                              >
                                <Text
                                  style={styles.paymentMethod}
                                >
                                  {getPaymentLabel(
                                    payment.paymentMethod,
                                    currentLocale,
                                  )}
                                </Text>

                                <Text
                                  style={styles.paymentTime}
                                >
                                  {formatTime(
                                    paymentDate,
                                    currentLocale,
                                  )}
                                </Text>
                              </View>
                            </View>

                            <View
                              style={styles.paymentItemRight}
                            >
                              <Text
                                style={styles.paymentAmount}
                              >
                                {formatCurrency(
                                  getPaymentNetAmount(
                                    payment,
                                  ),
                                )}
                              </Text>

                              <Text
                                style={styles.paymentSuccess}
                              >
                                {t(
                                  'Thành công',
                                  'Successful',
                                )}
                              </Text>
                            </View>
                          </View>
                        )
                      },
                    )
                  )}
                </View>
              </View>
            ) : (
              <View style={styles.detailEmptyState}>
                <FileText
                  size={34}
                  color={COLORS.muted}
                />

                <Text
                  style={styles.detailEmptyTitle}
                >
                  {t(
                    'Chưa chọn hóa đơn',
                    'No bill selected',
                  )}
                </Text>

                <Text
                  style={styles.detailEmptyDescription}
                >
                  {t(
                    'Chọn một giao dịch trong danh sách để xem chi tiết.',
                    'Select a transaction to view its details.',
                  )}
                </Text>
              </View>
            )}
          </View>
        </View>

        {/* PAYMENT METHOD SUMMARY */}

        <View style={styles.paymentSummaryPanel}>
          <View style={styles.panelHeader}>
            <View>
              <Text style={styles.panelTitle}>
                {t(
                  'Thống kê phương thức thanh toán',
                  'Payment Method Breakdown',
                )}
              </Text>

              <Text style={styles.panelSubtitle}>
                {t(
                  'Dựa trên các giao dịch thanh toán thành công',
                  'Based on successful payment transactions',
                )}
              </Text>
            </View>
          </View>

          <View style={styles.paymentSummaryGrid}>
            {paymentSummary.map(item => {
              const PaymentIcon =
                getPaymentIcon(item.method)

              return (
                <View
                  key={item.method}
                  style={styles.paymentSummaryItem}
                >
                  <View
                    style={styles.paymentSummaryTop}
                  >
                    <View
                      style={styles.paymentSummaryIcon}
                    >
                      <PaymentIcon
                        size={19}
                        color={COLORS.orange}
                      />
                    </View>

                    <Text
                      style={styles.paymentSummaryLabel}
                    >
                      {item.label}
                    </Text>
                  </View>

                  <Text
                    style={styles.paymentSummaryAmount}
                  >
                    {formatCurrency(item.amount)}
                  </Text>

                  <Text
                    style={styles.paymentSummaryCount}
                  >
                    {item.count}{' '}
                    {t(
                      'giao dịch',
                      'transactions',
                    )}
                  </Text>
                </View>
              )
            })}
          </View>
        </View>

        {/* API LIMITATION NOTICE */}

        <View style={styles.notice}>
          <AlertCircle
            size={18}
            color={COLORS.secondary}
          />

          <Text style={styles.noticeText}>
            {t(
              'Lịch sử hiện hiển thị thông tin hóa đơn và thanh toán do hệ thống cung cấp. Chức năng hoàn tiền chưa được triển khai vì backend hiện chưa có API tương ứng.',
              'History displays bill and payment information provided by the system. Refund functionality is not available because the backend does not currently provide a corresponding API.',
            )}
          </Text>
        </View>

        <View style={styles.bottomSpace} />
      </ScrollView>
    </SafeAreaView>
  )
}

/* =====================================================
   SUMMARY CARD
===================================================== */

function SummaryCard({
  title,
  value,
  description,
  icon: Icon,
  accent,
  compact,
}: SummaryCardProps) {
  const accentColors = {
    orange: {
      background: '#FFF7ED',
      foreground: '#EA580C',
    },

    blue: {
      background: '#EFF6FF',
      foreground: '#2563EB',
    },

    green: {
      background: '#F0FDF4',
      foreground: '#16A34A',
    },

    purple: {
      background: '#FAF5FF',
      foreground: '#9333EA',
    },
  }

  const color = accentColors[accent]

  return (
    <View
      style={[
        styles.summaryCard,
        compact && styles.summaryCardCompact,
      ]}
    >
      <View style={styles.summaryCardTop}>
        <View
          style={[
            styles.summaryIcon,
            {
              backgroundColor: color.background,
            },
          ]}
        >
          <Icon
            size={20}
            color={color.foreground}
          />
        </View>
      </View>

      <Text style={styles.summaryTitle}>
        {title}
      </Text>

      <Text
        style={styles.summaryValue}
        numberOfLines={1}
        adjustsFontSizeToFit
      >
        {value}
      </Text>

      <Text style={styles.summaryDescription}>
        {description}
      </Text>
    </View>
  )
}

/* =====================================================
   STYLES
===================================================== */

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: COLORS.background,
  },

  screen: {
    flex: 1,
    backgroundColor: COLORS.background,
  },

  content: {
    padding: 22,
    paddingBottom: 40,
    gap: 22,
  },

  loadingContainer: {
    flex: 1,
    backgroundColor: COLORS.background,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 14,
  },

  loadingText: {
    fontSize: 14,
    color: COLORS.secondary,
    fontWeight: '500',
  },

  /* HEADER */

  pageHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 14,
  },

  headerTitleGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 13,
    flex: 1,
    minWidth: 220,
  },

  headerIcon: {
    width: 48,
    height: 48,
    borderRadius: 14,
    backgroundColor: COLORS.orangeLight,
    alignItems: 'center',
    justifyContent: 'center',
  },

  headerTextGroup: {
    flex: 1,
    gap: 4,
  },

  pageTitle: {
    fontSize: 23,
    fontWeight: '800',
    color: COLORS.navy,
  },

  pageSubtitle: {
    fontSize: 13,
    color: COLORS.secondary,
    lineHeight: 19,
  },

  refreshButton: {
    minHeight: 42,
    paddingHorizontal: 15,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.white,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },

  refreshButtonText: {
    color: COLORS.navy,
    fontSize: 13,
    fontWeight: '700',
  },

  pressed: {
    opacity: 0.75,
  },

  /* ERROR */

  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 14,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#FECACA',
    backgroundColor: COLORS.redLight,
  },

  errorText: {
    flex: 1,
    color: COLORS.red,
    fontSize: 13,
    lineHeight: 19,
  },

  retryText: {
    color: COLORS.red,
    fontSize: 13,
    fontWeight: '800',
  },

  /* FILTER */

  filterCard: {
    backgroundColor: COLORS.white,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 17,
    paddingVertical: 15,
    gap: 14,
  },

  searchContainer: {
    minHeight: 43,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
  },

  searchInput: {
    flex: 1,
    minWidth: 0,
    fontSize: 14,
    color: COLORS.text,
    paddingVertical: 8,
  },

  clearSearch: {
    color: COLORS.orange,
    fontSize: 12,
    fontWeight: '700',
  },

  filterDivider: {
    height: 1,
    backgroundColor: COLORS.border,
  },

  dateFilter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 12,
  },

  dateLabel: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },

  dateLabelText: {
    color: COLORS.text,
    fontSize: 13,
    fontWeight: '700',
  },

  dateControls: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    flexWrap: 'wrap',
  },

  dateArrow: {
    width: 34,
    height: 34,
    borderRadius: 9,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
  },

  disabledButton: {
    opacity: 0.45,
  },

  dateValue: {
    minWidth: 95,
    textAlign: 'center',
    color: COLORS.navy,
    fontSize: 13,
    fontWeight: '800',
  },

  todayButton: {
    paddingHorizontal: 13,
    height: 34,
    borderRadius: 9,
    borderWidth: 1,
    borderColor: COLORS.orangeBorder,
    backgroundColor: COLORS.white,
    alignItems: 'center',
    justifyContent: 'center',
  },

  todayButtonActive: {
    backgroundColor: COLORS.orange,
    borderColor: COLORS.orange,
  },

  todayButtonText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.orange,
  },

  todayButtonTextActive: {
    color: COLORS.white,
  },

  /* SECTION */

  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: -8,
  },

  sectionTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: COLORS.navy,
  },

  sectionSubtitle: {
    marginTop: 4,
    fontSize: 12,
    color: COLORS.secondary,
  },

  /* SUMMARY */

  summaryGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 13,
  },

  summaryCard: {
    flexGrow: 1,
    flexBasis: 190,
    minWidth: 0,
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 14,
    padding: 17,
    gap: 7,
  },

  summaryCardCompact: {
    flexBasis: '46%',
    padding: 13,
  },

  summaryCardTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 3,
  },

  summaryIcon: {
    width: 39,
    height: 39,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },

  summaryTitle: {
    color: COLORS.secondary,
    fontSize: 12,
    fontWeight: '600',
  },

  summaryValue: {
    color: COLORS.navy,
    fontSize: 19,
    fontWeight: '800',
  },

  summaryDescription: {
    color: COLORS.muted,
    fontSize: 11,
  },

  /* MAIN GRID */

  mainGrid: {
    gap: 18,
  },

  mainGridDesktop: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },

  listPanel: {
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 14,
    padding: 17,
    gap: 15,
  },

  listPanelDesktop: {
    flex: 1,
    minWidth: 0,
  },

  detailPanel: {
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 14,
    padding: 17,
    gap: 15,
  },

  detailPanelDesktop: {
    flex: 1.1,
    minWidth: 0,
  },

  panelHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },

  panelTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: COLORS.navy,
  },

  panelSubtitle: {
    marginTop: 4,
    fontSize: 12,
    color: COLORS.secondary,
  },

  countBadge: {
    minWidth: 30,
    height: 30,
    paddingHorizontal: 8,
    borderRadius: 9,
    backgroundColor: COLORS.orangeLight,
    alignItems: 'center',
    justifyContent: 'center',
  },

  countBadgeText: {
    color: COLORS.orange,
    fontWeight: '800',
    fontSize: 13,
  },

  detailHeaderIcon: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: COLORS.orangeLight,
    alignItems: 'center',
    justifyContent: 'center',
  },

  /* TRANSACTION LIST */

  transactionList: {
    gap: 10,
  },

  transactionItem: {
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    padding: 13,
    gap: 12,
    backgroundColor: COLORS.white,
  },

  transactionItemActive: {
    borderColor: COLORS.orange,
    backgroundColor: '#FFFBF7',
  },

  transactionTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },

  transactionIdentity: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
    minWidth: 0,
  },

  transactionIcon: {
    width: 37,
    height: 37,
    borderRadius: 10,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
  },

  transactionIconActive: {
    backgroundColor: COLORS.orangeLight,
  },

  transactionInfo: {
    flex: 1,
    minWidth: 0,
    gap: 4,
  },

  transactionCode: {
    color: COLORS.navy,
    fontSize: 13,
    fontWeight: '800',
  },

  transactionTable: {
    color: COLORS.secondary,
    fontSize: 12,
  },

  paidBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: 20,
    backgroundColor: COLORS.greenLight,
  },

  paidBadgeText: {
    color: COLORS.green,
    fontSize: 10,
    fontWeight: '800',
  },

  transactionBottom: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    gap: 8,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
  },

  transactionMeta: {
    gap: 4,
    flex: 1,
  },

  transactionTime: {
    color: COLORS.secondary,
    fontSize: 11,
  },

  transactionPayment: {
    color: COLORS.muted,
    fontSize: 11,
  },

  transactionAmount: {
    color: COLORS.orange,
    fontSize: 14,
    fontWeight: '800',
  },

  /* EMPTY STATE */

  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 38,
    paddingHorizontal: 15,
  },

  emptyIcon: {
    width: 62,
    height: 62,
    borderRadius: 18,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 13,
  },

  emptyTitle: {
    color: COLORS.navy,
    fontSize: 14,
    fontWeight: '800',
    textAlign: 'center',
  },

  emptyDescription: {
    color: COLORS.secondary,
    fontSize: 12,
    textAlign: 'center',
    lineHeight: 19,
    marginTop: 6,
  },

  /* DETAIL */

  detailContent: {
    gap: 18,
  },

  billIdentityCard: {
    padding: 15,
    borderRadius: 12,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 13,
  },

  billIdentityTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 10,
  },

  billCodeLabel: {
    color: COLORS.secondary,
    fontSize: 11,
    marginBottom: 5,
  },

  billCode: {
    color: COLORS.navy,
    fontSize: 16,
    fontWeight: '800',
  },

  paidBadgeLarge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: COLORS.greenLight,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 20,
  },

  paidBadgeLargeText: {
    color: COLORS.green,
    fontSize: 11,
    fontWeight: '800',
  },

  billIdentityDivider: {
    height: 1,
    backgroundColor: COLORS.border,
  },

  billInfoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 10,
  },

  billInfoLabel: {
    color: COLORS.secondary,
    fontSize: 12,
    flex: 1,
  },

  billInfoValue: {
    color: COLORS.text,
    fontSize: 12,
    fontWeight: '700',
    textAlign: 'right',
    flex: 1,
  },

  detailSection: {
    gap: 12,
  },

  detailSectionTitle: {
    color: COLORS.navy,
    fontSize: 13,
    fontWeight: '800',
  },

  amountRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },

  amountLabel: {
    color: COLORS.secondary,
    fontSize: 12,
  },

  amountValue: {
    color: COLORS.text,
    fontSize: 12,
    fontWeight: '600',
  },

  discountValue: {
    color: COLORS.green,
    fontSize: 12,
    fontWeight: '700',
  },

  amountDivider: {
    height: 1,
    backgroundColor: COLORS.border,
    marginVertical: 2,
  },

  totalAmountRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },

  totalAmountLabel: {
    color: COLORS.navy,
    fontSize: 13,
    fontWeight: '800',
  },

  totalAmountValue: {
    color: COLORS.orange,
    fontSize: 18,
    fontWeight: '900',
  },

  /* PAYMENT HISTORY */

  paymentHistoryHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
  },

  paymentCountBadge: {
    minWidth: 22,
    height: 22,
    paddingHorizontal: 6,
    borderRadius: 7,
    backgroundColor: COLORS.orangeLight,
    alignItems: 'center',
    justifyContent: 'center',
  },

  paymentCountText: {
    color: COLORS.orange,
    fontSize: 11,
    fontWeight: '800',
  },

  paymentItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    paddingVertical: 11,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },

  paymentItemLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
    minWidth: 0,
  },

  paymentIcon: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: COLORS.orangeLight,
    alignItems: 'center',
    justifyContent: 'center',
  },

  paymentInfo: {
    flex: 1,
    gap: 4,
  },

  paymentMethod: {
    color: COLORS.navy,
    fontSize: 12,
    fontWeight: '700',
  },

  paymentTime: {
    color: COLORS.secondary,
    fontSize: 11,
  },

  paymentItemRight: {
    alignItems: 'flex-end',
    gap: 4,
  },

  paymentAmount: {
    color: COLORS.navy,
    fontSize: 12,
    fontWeight: '800',
  },

  paymentSuccess: {
    color: COLORS.green,
    fontSize: 10,
    fontWeight: '700',
  },

  noPaymentText: {
    color: COLORS.secondary,
    fontSize: 12,
    lineHeight: 19,
  },

  detailEmptyState: {
    minHeight: 260,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    padding: 20,
  },

  detailEmptyTitle: {
    color: COLORS.navy,
    fontSize: 14,
    fontWeight: '800',
  },

  detailEmptyDescription: {
    color: COLORS.secondary,
    fontSize: 12,
    textAlign: 'center',
    lineHeight: 19,
  },

  /* PAYMENT SUMMARY */

  paymentSummaryPanel: {
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 14,
    padding: 17,
    gap: 18,
  },

  paymentSummaryGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },

  paymentSummaryItem: {
    flexGrow: 1,
    flexBasis: 180,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    padding: 14,
    gap: 9,
  },

  paymentSummaryTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
  },

  paymentSummaryIcon: {
    width: 34,
    height: 34,
    borderRadius: 9,
    backgroundColor: COLORS.orangeLight,
    alignItems: 'center',
    justifyContent: 'center',
  },

  paymentSummaryLabel: {
    color: COLORS.secondary,
    fontSize: 12,
    fontWeight: '700',
    flex: 1,
  },

  paymentSummaryAmount: {
    color: COLORS.navy,
    fontSize: 16,
    fontWeight: '800',
  },

  paymentSummaryCount: {
    color: COLORS.muted,
    fontSize: 11,
  },

  /* NOTICE */

  notice: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    padding: 14,
    backgroundColor: '#F1F5F9',
    borderRadius: 11,
    borderWidth: 1,
    borderColor: COLORS.border,
  },

  noticeText: {
    flex: 1,
    color: COLORS.secondary,
    fontSize: 11,
    lineHeight: 18,
  },

  bottomSpace: {
    height: 8,
  },
})
