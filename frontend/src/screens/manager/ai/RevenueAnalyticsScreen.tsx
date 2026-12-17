'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { Pressable, Text, TextInput, View } from '../../../lib/native'
import type { Locale } from '../../../i18n/translations'
import { copy, Panel, ScreenFrame, Stat, styles, Tag } from './shared'
import { AuthPromptPanel } from '../../../components/AuthPromptPanel'
import { ApiError, getAccessToken } from '../../../api/client'
import {
  fetchRevenueOverview,
  fetchRevenueSalesBreakdown,
  fetchRevenueTrends,
  type DishSalesItemDto,
  type RevenueOverviewResponseDto,
  type RevenueSalesBreakdownResponseDto,
  type RevenueTrendsResponseDto,
} from '../../../api/revenueAnalytics'

type Granularity = 'Daily' | 'Weekly'

const categoryVi: Record<string, string> = {
  All: 'Tất cả',
  'Main Courses': 'Món chính',
  Appetizers: 'Món khai vị',
  Beverages: 'Đồ uống',
  'Side Dishes & Rice': 'Món phụ & cơm',
  'Seafood Specialties': 'Hải sản đặc biệt',
  Desserts: 'Tráng miệng',
  Uncategorized: 'Chưa phân loại',
}

const format = (amount: number) =>
  Math.abs(amount) > 0 && Math.abs(amount) < 100_000
    ? `₫${Math.round(amount / 1000).toLocaleString()}K`
    : `₫${(amount / 1e6).toFixed(1)}M`

const dayMs = 86400000
const parseDate = (value: string) => {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value)
  if (!match) return null
  const year = Number(match[1])
  const month = Number(match[2])
  const day = Number(match[3])
  const date = new Date(Date.UTC(year, month - 1, day))
  if (
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() !== month - 1 ||
    date.getUTCDate() !== day
  ) {
    return null
  }
  return date
}
const dateInputValue = (date: Date) =>
  `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, '0')}-${String(date.getUTCDate()).padStart(2, '0')}`

export function RevenueAnalyticsScreen({ locale }: { locale: Locale }) {
  const [startDate, setStartDate] = useState('2026-10-01')
  const [endDate, setEndDate] = useState('2026-10-31')
  const [rangeNotice, setRangeNotice] = useState(false)
  const [granularity, setGranularity] = useState<Granularity>('Daily')
  const [category, setCategory] = useState<string>('All')
  const [hoveredBar, setHoveredBar] = useState<number | null>(null)
  const [hoveredMonth, setHoveredMonth] = useState<number | null>(null)
  const [hoveredRow, setHoveredRow] = useState<string | null>(null)
  const [hoveredCard, setHoveredCard] = useState<string | null>(null)
  const [hoveredRankRow, setHoveredRankRow] = useState<string | null>(null)

  const [overview, setOverview] = useState<RevenueOverviewResponseDto | null>(null)
  const [trends, setTrends] = useState<RevenueTrendsResponseDto | null>(null)
  const [monthlyTrends, setMonthlyTrends] = useState<RevenueTrendsResponseDto | null>(null)
  const [breakdown, setBreakdown] = useState<RevenueSalesBreakdownResponseDto | null>(null)
  const [loading, setLoading] = useState<boolean>(true)
  const [error, setError] = useState<string | null>(null)
  const [genericError, setGenericError] = useState<boolean>(false)
  const [authRequired, setAuthRequired] = useState<boolean>(false)
  const [reloadTick, setReloadTick] = useState(0)

  const start = parseDate(startDate) ?? new Date(Date.UTC(2026, 9, 1))
  const end = parseDate(endDate) ?? start
  const validStartDate = dateInputValue(start)
  const validEndDate = dateInputValue(end >= start ? end : start)
  const comparisonYear = validEndDate.slice(0, 4)

  const reload = useCallback(() => setReloadTick((tick) => tick + 1), [])

  useEffect(() => {
    let cancelled = false

    const load = async () => {
      if (!getAccessToken()) {
        setAuthRequired(true)
        setLoading(false)
        setError(null)
        setGenericError(false)
        return
      }

      setLoading(true)
      setError(null)
      setGenericError(false)
      setAuthRequired(false)

      try {
        const interval = granularity === 'Daily' ? 'day' : 'week'
        const [overviewRes, trendsRes, breakdownRes, monthlyRes] = await Promise.all([
          fetchRevenueOverview({ startDate: validStartDate, endDate: validEndDate }),
          fetchRevenueTrends({ startDate: validStartDate, endDate: validEndDate, interval }),
          fetchRevenueSalesBreakdown({ startDate: validStartDate, endDate: validEndDate, limit: 100 }),
          fetchRevenueTrends({
            startDate: `${comparisonYear}-01-01`,
            endDate: `${comparisonYear}-12-31`,
            interval: 'month',
          }),
        ])

        if (cancelled) return
        setOverview(overviewRes)
        setTrends(trendsRes)
        setBreakdown(breakdownRes)
        setMonthlyTrends(monthlyRes)
      } catch (err) {
        if (cancelled) return
        if (err instanceof ApiError && err.status === 401) {
          setAuthRequired(true)
          setError(null)
          setGenericError(false)
        } else if (err instanceof ApiError) {
          setError(err.message)
          setGenericError(false)
        } else {
          setError(null)
          setGenericError(true)
        }
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    void load()
    return () => {
      cancelled = true
    }
  }, [validStartDate, validEndDate, comparisonYear, granularity, reloadTick])

  const resolvedError = genericError
    ? copy(
        locale,
        'Failed to load revenue analytics data from the backend.',
        'Không thể tải dữ liệu phân tích doanh thu từ backend.',
      )
    : error

  const allDishes = useMemo(() => breakdown?.dishSales.topSellers ?? [], [breakdown])
  const dishesByRevenue = useMemo(
    () => [...allDishes].sort((a, b) => b.grossRevenue - a.grossRevenue),
    [allDishes],
  )
  const categories = useMemo(() => {
    const names = breakdown?.categoryBreakdown.categories.map((c) => c.categoryName) ?? []
    return ['All', ...names]
  }, [breakdown])

  useEffect(() => {
    if (category !== 'All' && !categories.includes(category)) {
      setCategory('All')
    }
  }, [categories, category])

  const filtered = useMemo(
    () =>
      dishesByRevenue.filter(
        (dish) => category === 'All' || (dish.categoryName || 'Uncategorized') === category,
      ),
    [dishesByRevenue, category],
  )

  const bestThree = useMemo(
    () => (breakdown?.dishSales.topSellers ?? []).slice(0, 3),
    [breakdown],
  )
  const lowestThree = useMemo(
    () => (breakdown?.dishSales.bottomSellers ?? []).slice(0, 3),
    [breakdown],
  )
  const highest = dishesByRevenue[0] ?? null
  const lowest = dishesByRevenue.length > 0 ? dishesByRevenue[dishesByRevenue.length - 1] : null
  const total = overview?.collected.netCollectedRevenue ?? 0

  const trend = useMemo(() => {
    const buckets = trends?.data ?? []
    return buckets.map((bucket, index) => {
      const periodStart = parseDate(bucket.bucketStartDate) ?? start
      const periodEnd = parseDate(bucket.bucketEndDate) ?? periodStart
      const dateLocale = locale === 'VI' ? 'vi-VN' : 'en-US'
      const label =
        granularity === 'Daily'
          ? periodStart.toLocaleDateString(dateLocale, { month: 'short', day: 'numeric', timeZone: 'UTC' })
          : `${copy(locale, 'Week', 'Tuần')} ${index + 1} (${periodStart.toLocaleDateString(dateLocale, { month: 'short', day: 'numeric', timeZone: 'UTC' })}–${periodEnd.toLocaleDateString(dateLocale, { month: 'short', day: 'numeric', timeZone: 'UTC' })})`
      return {
        index,
        value: bucket.netCollectedRevenue,
        label,
      }
    })
  }, [trends, granularity, locale, start])

  const maxTrend = Math.max(1, ...trend.map((point) => point.value))
  const hasTrendRevenue = trend.some((point) => point.value > 0)
  const maxBarWidth = granularity === 'Daily' ? 14 : 44
  const minimumBarGap = granularity === 'Daily' ? 6 : 24
  const safeTrendLen = Math.max(1, trend.length)
  const barWidth = Math.min(
    maxBarWidth,
    Math.max(4, (620 - minimumBarGap * Math.max(0, safeTrendLen - 1)) / safeTrendLen),
  )
  const chartGap =
    safeTrendLen > 1
      ? Math.max(minimumBarGap, (620 - barWidth * safeTrendLen) / (safeTrendLen - 1))
      : 0
  const chartX = (index: number) =>
    42 + (trend.length === 1 ? (620 - barWidth) / 2 : index * (barWidth + chartGap))
  const labelStep = trend.length <= 15 ? 1 : trend.length <= 22 ? 2 : 3

  const monthly = useMemo(() => {
    const buckets = monthlyTrends?.data ?? []
    if (buckets.length === 0) return Array.from({ length: 12 }, () => 0)
    return buckets.map((bucket) => bucket.netCollectedRevenue / 1e6)
  }, [monthlyTrends])

  const selectedMonth = end.getUTCMonth()
  const peakRevenue = Math.max(1, ...monthly)
  const hasMonthlyRevenue = monthly.some((v) => v > 0)
  const monthName = (i: number) =>
    locale === 'VI'
      ? ['T1', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'T8', 'T9', 'T10', 'T11', 'T12'][i] ?? `T${i + 1}`
      : ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][i] ?? `M${i + 1}`

  const hoveredPoint = hoveredBar === null ? null : trend[hoveredBar]
  const tooltipWidth = granularity === 'Daily' ? 140 : 220
  const tooltipX = hoveredPoint
    ? Math.max(8, Math.min(692 - tooltipWidth, chartX(hoveredPoint.index) + barWidth / 2 - tooltipWidth / 2))
    : 8

  const updateStartDate = (value: string) => {
    setStartDate(value)
    const nextStart = parseDate(value)
    const currentEnd = parseDate(endDate)
    if (!nextStart) return
    if (!currentEnd || currentEnd < nextStart || currentEnd.getTime() - nextStart.getTime() > 30 * dayMs) {
      const clamped = new Date(nextStart.getTime())
      clamped.setUTCDate(nextStart.getUTCDate() + 30)
      setEndDate(dateInputValue(clamped))
      setRangeNotice(true)
    } else setRangeNotice(false)
  }

  const updateEndDate = (value: string) => {
    setEndDate(value)
    const nextEnd = parseDate(value)
    if (!nextEnd) return
    if (nextEnd < start || nextEnd.getTime() - start.getTime() > 30 * dayMs) {
      const clamped = new Date(start.getTime())
      clamped.setUTCDate(start.getUTCDate() + 30)
      setEndDate(dateInputValue(clamped))
      setRangeNotice(true)
    } else setRangeNotice(false)
  }

  const comparison = overview?.comparison
  const revenueGrowthDetail =
    comparison?.revenueGrowthRatePct !== null && comparison?.revenueGrowthRatePct !== undefined
      ? `${comparison.revenueGrowthRatePct >= 0 ? '+' : ''}${comparison.revenueGrowthRatePct.toFixed(1)}% ${copy(locale, 'vs prior period', 'so với kỳ trước')}`
      : copy(locale, 'No prior period data', 'Không có dữ liệu kỳ trước')
  const revenueTone = comparison?.revenueComparisonStatus === 'DECLINE' ? 'red' : 'green'

  const renderRankedList = (items: DishSalesItemDto[], lowestList = false) => {
    const cardKey = lowestList ? 'lowest-sellers' : 'best-sellers'
    return (
      <View
        onMouseEnter={() => setHoveredCard(cardKey)}
        onMouseLeave={() => setHoveredCard(null)}
        style={[ui.sellerCard, hoveredCard === cardKey ? ui.cardHover : null]}
      >
        <Text style={[ui.rankHeading, { color: lowestList ? '#A35B29' : '#21834A' }]}>
          {copy(
            locale,
            lowestList ? 'Top 3 Lowest Sellers' : 'Top 3 Best Sellers',
            lowestList ? '3 món bán chậm nhất' : '3 món bán chạy nhất',
          )}
        </Text>
        {items.length === 0 ? (
          <Text style={[styles.muted, { paddingVertical: 14 }]}>
            {copy(locale, 'No dish sales in this period.', 'Không có dữ liệu bán hàng trong kỳ này.')}
          </Text>
        ) : (
          items.map((dish, index) => {
            const rowKey = `${cardKey}-${dish.menuItemId}`
            const badgeStyle = lowestList
              ? index % 2 === 0
                ? ui.lowRoseBadge
                : ui.lowAmberBadge
              : index % 2 === 0
                ? ui.bestGreenBadge
                : ui.bestOrangeBadge
            return (
              <View
                key={dish.menuItemId}
                onMouseEnter={() => setHoveredRankRow(rowKey)}
                onMouseLeave={() => setHoveredRankRow(null)}
                style={[ui.rankRow, hoveredRankRow === rowKey ? ui.rankRowHover : null]}
              >
                <Text style={ui.rankNumber}>#{index + 1}</Text>
                <View style={ui.rankDetails}>
                  <Text numberOfLines={1} style={ui.rankName}>
                    {dish.dishName}
                  </Text>
                  <Text style={ui.rankRevenue}>{format(dish.grossRevenue)}</Text>
                </View>
                <Text style={[ui.unitsBadge, badgeStyle]}>
                  {dish.quantitySold.toLocaleString()} {copy(locale, 'units', 'đơn vị')}
                </Text>
              </View>
            )
          })
        )}
      </View>
    )
  }

  return (
    <ScreenFrame
      locale={locale}
      title="Revenue Analytics"
      subtitle={copy(
        locale,
        'Historical revenue performance and menu item contribution',
        'Hiệu suất doanh thu lịch sử và đóng góp theo món ăn',
      )}
    >
      <View style={ui.controlBar}>
        <View style={ui.dateControl}>
          <Text style={ui.controlLabel}>{copy(locale, 'Start Date', 'Ngày bắt đầu')}</Text>
          <TextInput
            accessibilityLabel={copy(locale, 'Start Date', 'Ngày bắt đầu')}
            value={startDate}
            onChangeText={updateStartDate}
            placeholder="YYYY-MM-DD"
            style={ui.dateInput}
          />
        </View>
        <View style={ui.dateControl}>
          <Text style={ui.controlLabel}>{copy(locale, 'End Date', 'Ngày kết thúc')}</Text>
          <TextInput
            accessibilityLabel={copy(locale, 'End Date', 'Ngày kết thúc')}
            value={endDate}
            onChangeText={updateEndDate}
            placeholder="YYYY-MM-DD"
            style={ui.dateInput}
          />
        </View>
        <View style={ui.granularityWrap}>
          <Text style={ui.controlLabel}>
            {copy(locale, 'Trend Granularity', 'Độ chi tiết xu hướng')}
          </Text>
          <View style={ui.pills}>
            {(['Daily', 'Weekly'] as Granularity[]).map((item) => (
              <Text
                key={item}
                accessibilityRole="button"
                accessibilityState={{ selected: granularity === item }}
                onPress={() => setGranularity(item)}
                style={[ui.pill, granularity === item ? ui.pillSelected : null]}
              >
                {copy(locale, item, item === 'Daily' ? 'Hàng ngày' : 'Hàng tuần')}
              </Text>
            ))}
          </View>
        </View>
        {rangeNotice && (
          <Text accessibilityRole="alert" style={ui.rangeNotice}>
            {copy(
              locale,
              'Maximum selectable range is 31 days (1 month).',
              'Khoảng thời gian tối đa là 31 ngày (1 tháng).',
            )}
          </Text>
        )}
      </View>

      {authRequired ? (
        <AuthPromptPanel locale={locale} onAuthenticated={reload} />
      ) : resolvedError ? (
        <Panel
          title={copy(locale, 'Unable to Load Revenue Analytics', 'Không thể tải phân tích doanh thu')}
          description={resolvedError}
        >
          <Pressable
            accessibilityRole="button"
            onPress={reload}
            style={[styles.action, { alignSelf: 'flex-start' }]}
          >
            <Text style={styles.actionText}>{copy(locale, 'Retry', 'Thử lại')}</Text>
          </Pressable>
        </Panel>
      ) : loading && !overview ? (
        <Panel
          title={copy(locale, 'Loading Revenue Analytics...', 'Đang tải dữ liệu doanh thu...')}
          description={copy(
            locale,
            'Fetching overview, trends, and sales breakdown from the backend.',
            'Đang tải tổng quan, xu hướng và chi tiết bán hàng từ backend.',
          )}
        >
          <Text style={styles.muted}>{copy(locale, 'Please wait...', 'Vui lòng chờ...')}</Text>
        </Panel>
      ) : (
        <>
          {loading ? (
            <Text style={[styles.muted, { marginBottom: 10 }]}>
              {copy(locale, 'Refreshing data...', 'Đang cập nhật dữ liệu...')}
            </Text>
          ) : null}

          <View style={ui.summarySection}>
            <View style={ui.kpiGrid}>
              <Stat
                style={ui.kpiCard}
                label={copy(locale, 'Total Revenue', 'Tổng doanh thu')}
                value={format(total)}
                detail={revenueGrowthDetail}
                tone={revenueTone}
              />
              <Stat
                style={ui.kpiCard}
                valueStyle={ui.dishKpiValue}
                label={copy(locale, 'Highest Revenue Dish', 'Món có doanh thu cao nhất')}
                value={highest ? highest.dishName : '—'}
                detail={highest ? format(highest.grossRevenue) : copy(locale, 'No sales data', 'Chưa có dữ liệu')}
              />
              <Stat
                style={ui.kpiCard}
                valueStyle={ui.dishKpiValue}
                label={copy(locale, 'Lowest Revenue Dish', 'Món có doanh thu thấp nhất')}
                value={lowest ? lowest.dishName : '—'}
                detail={lowest ? format(lowest.grossRevenue) : copy(locale, 'No sales data', 'Chưa có dữ liệu')}
              />
            </View>
            <View style={ui.sellerGrid}>
              {renderRankedList(bestThree)}
              {renderRankedList(lowestThree, true)}
            </View>
          </View>

          <Panel
            title={copy(locale, 'Revenue Trend', 'Xu hướng doanh thu')}
            description={`${validStartDate} — ${validEndDate} · ${copy(
              locale,
              granularity,
              granularity === 'Daily' ? 'Hàng ngày' : 'Hàng tuần',
            )}`}
          >
            {trend.length === 0 || !hasTrendRevenue ? (
              <Text style={[styles.muted, { paddingVertical: 24, textAlign: 'center' }]}>
                {copy(
                  locale,
                  'No collected revenue transactions found in this date range.',
                  'Không có giao dịch doanh thu nào trong khoảng thời gian này.',
                )}
              </Text>
            ) : (
              <View style={ui.chartWrap}>
                <svg
                  viewBox="0 0 700 245"
                  width="100%"
                  height="230"
                  role="img"
                  aria-label={copy(locale, 'Historical revenue trend chart', 'Biểu đồ xu hướng doanh thu lịch sử')}
                >
                  {[45, 95, 145, 195].map((y) => (
                    <line key={y} x1="38" y1={y} x2="680" y2={y} stroke="#EEF0F3" strokeDasharray="3 5" />
                  ))}
                  {trend.map((point, index) => {
                    const x = chartX(index)
                    const height = Math.max(0, (point.value / maxTrend) * 150)
                    return (
                      <g key={point.index}>
                        <rect
                          x={x}
                          y={195 - height}
                          width={barWidth}
                          height={height}
                          rx="6"
                          fill={hoveredBar === index ? '#FF6B00' : '#FFA96B'}
                          style={{ transition: 'all 160ms ease' }}
                        />
                        {(granularity === 'Weekly' || index % labelStep === 0 || index === trend.length - 1) && (
                          <text
                            x={x + barWidth / 2}
                            y="218"
                            fill="#9298A3"
                            fontSize={trend.length > 15 ? '8' : '9'}
                            textAnchor="middle"
                          >
                            {granularity === 'Weekly' ? `${copy(locale, 'Week', 'Tuần')} ${index + 1}` : point.label}
                          </text>
                        )}
                        <rect
                          x={x - 4}
                          y="35"
                          width={barWidth + 8}
                          height="162"
                          fill="transparent"
                          style={{ cursor: 'pointer' }}
                          onMouseEnter={() => setHoveredBar(index)}
                          onMouseLeave={() => setHoveredBar(null)}
                          onTouchStart={() => setHoveredBar(index)}
                        />
                      </g>
                    )
                  })}
                  {hoveredPoint && (
                    <g pointerEvents="none">
                      <rect x={tooltipX} y="12" width={tooltipWidth} height="34" rx="9" fill="#0F0F12" />
                      <text x={tooltipX + tooltipWidth / 2} y="33" textAnchor="middle" fill="#FFFFFF" fontSize="11">
                        {hoveredPoint.label} • {format(hoveredPoint.value)}
                      </text>
                    </g>
                  )}
                </svg>
              </View>
            )}
          </Panel>

          <Panel
            title={`${copy(locale, 'Monthly Revenue Comparison', 'So sánh doanh thu hàng tháng')} — ${comparisonYear}`}
            description={copy(
              locale,
              'Month-over-month revenue performance across the calendar year.',
              'Hiệu suất doanh thu theo tháng trong năm.',
            )}
          >
            {!hasMonthlyRevenue ? (
              <Text style={[styles.muted, { paddingVertical: 24, textAlign: 'center' }]}>
                {copy(
                  locale,
                  `No monthly revenue recorded for ${comparisonYear}.`,
                  `Không có doanh thu hàng tháng nào được ghi nhận cho năm ${comparisonYear}.`,
                )}
              </Text>
            ) : (
              <View style={ui.monthlyChart}>
                <svg
                  viewBox="0 0 700 220"
                  width="100%"
                  height="210"
                  role="img"
                  aria-label={copy(
                    locale,
                    `Monthly revenue comparison chart for ${comparisonYear}`,
                    `Biểu đồ so sánh doanh thu hàng tháng năm ${comparisonYear}`,
                  )}
                >
                  {[45, 95, 145, 190].map((y) => (
                    <line key={y} x1="35" y1={y} x2="680" y2={y} stroke="#EEF0F3" strokeDasharray="3 5" />
                  ))}
                  {monthly.map((value, index) => {
                    const bw = 24
                    const gap = 28
                    const x = 42 + index * (bw + gap)
                    const height = Math.max(0, (value / peakRevenue) * 145)
                    const prev = index > 0 ? monthly[index - 1] : 0
                    const growth = index === 0 || prev <= 0 ? null : ((value - prev) / prev) * 100
                    return (
                      <g key={index}>
                        <rect
                          x={x}
                          y={190 - height}
                          width={bw}
                          height={height}
                          rx="4"
                          fill={
                            selectedMonth === index
                              ? '#FF6B00'
                              : hoveredMonth === index
                                ? '#FF9A50'
                                : '#E7E9ED'
                          }
                          style={{ transition: 'fill 160ms ease' }}
                        />
                        <text x={x + bw / 2} y="210" fill="#9298A3" fontSize="9" textAnchor="middle">
                          {monthName(index)}
                        </text>
                        <rect
                          x={x - 3}
                          y="30"
                          width={bw + 6}
                          height="162"
                          fill="transparent"
                          style={{ cursor: 'pointer' }}
                          onMouseEnter={() => setHoveredMonth(index)}
                          onMouseLeave={() => setHoveredMonth(null)}
                          onTouchStart={() => setHoveredMonth(index)}
                        />
                        {hoveredMonth === index && (
                          <g pointerEvents="none">
                            <rect x={Math.min(530, Math.max(8, x - 45))} y="12" width="142" height="38" rx="8" fill="#0F0F12" />
                            <text
                              x={Math.min(530, Math.max(8, x - 45)) + 71}
                              y="28"
                              textAnchor="middle"
                              fill="#fff"
                              fontSize="9"
                            >
                              {monthName(index)} {comparisonYear} · ₫{value.toFixed(1)}M
                            </text>
                            <text
                              x={Math.min(530, Math.max(8, x - 45)) + 71}
                              y="42"
                              textAnchor="middle"
                              fill="#FF9A50"
                              fontSize="8"
                            >
                              {growth === null
                                ? copy(locale, 'Baseline', 'Mốc cơ sở')
                                : `${growth >= 0 ? '+' : ''}${growth.toFixed(1)}% MoM`}
                            </text>
                          </g>
                        )}
                      </g>
                    )
                  })}
                </svg>
              </View>
            )}
          </Panel>

          <Panel
            title={copy(locale, 'REVENUE CONTRIBUTION BY MENU ITEM', 'ĐÓNG GÓP DOANH THU THEO MÓN')}
            description={`${filtered.length} ${copy(locale, 'menu items', 'món trong thực đơn')}${
              breakdown && breakdown.dishSales.distinctDishCount > allDishes.length
                ? ` (${copy(locale, `top ${allDishes.length} of ${breakdown.dishSales.distinctDishCount}`, `top ${allDishes.length}/${breakdown.dishSales.distinctDishCount}`)} )`
                : ''
            } · ${copy(
              locale,
              'Ranked by pre-discount gross revenue (KPI Total Revenue reflects net collected revenue after discounts and refunds).',
              'Xếp hạng theo tổng doanh thu trước giảm giá (Tổng doanh thu KPI là thực thu ròng sau giảm giá và hoàn tiền).',
            )}`}
          >
            <View style={ui.categoryPills}>
              {categories.map((item) => (
                <Text
                  key={item}
                  accessibilityRole="button"
                  accessibilityState={{ selected: category === item }}
                  onPress={() => setCategory(item)}
                  style={[ui.categoryPill, category === item ? ui.categoryPillActive : null]}
                >
                  {locale === 'VI' ? (categoryVi[item] ?? item) : item}
                </Text>
              ))}
            </View>
            {filtered.length === 0 ? (
              <Text style={[styles.muted, { paddingVertical: 20, textAlign: 'center' }]}>
                {copy(
                  locale,
                  'No served dishes recorded for the selected period and category.',
                  'Không có món ăn nào được phục vụ trong kỳ và danh mục đã chọn.',
                )}
              </Text>
            ) : (
              <View style={ui.tableScroll}>
                <View style={ui.tableHead}>
                  <Text style={[ui.th, { width: 42 }]}>{copy(locale, 'Rank', 'Hạng')}</Text>
                  <Text style={[ui.th, { flex: 2 }]}>{copy(locale, 'Dish Name', 'Tên món')}</Text>
                  <Text style={[ui.th, { flex: 1 }]}>{copy(locale, 'Category', 'Danh mục')}</Text>
                  <Text style={[ui.th, { width: 75, textAlign: 'right' }]}>{copy(locale, 'Units Sold', 'Đã bán')}</Text>
                  <Text style={[ui.th, { width: 90, textAlign: 'right' }]}>{copy(locale, 'Gross Revenue', 'Tổng doanh thu')}</Text>
                  <Text style={[ui.th, { width: 78, textAlign: 'right' }]}>{copy(locale, 'Avg Price / Unit', 'Giá TB / món')}</Text>
                  <Text style={[ui.th, { width: 110 }]}>{copy(locale, 'Revenue Share', 'Tỷ trọng')}</Text>
                  <Text style={[ui.th, { width: 100 }]}>{copy(locale, 'Classification', 'Phân loại')}</Text>
                </View>
                {filtered.map((dish, index) => {
                  const avgUnit = dish.quantitySold > 0 ? dish.grossRevenue / dish.quantitySold : 0
                  const share = dish.revenueSharePct
                  const catName = dish.categoryName || 'Uncategorized'
                  const kind =
                    bestThree[0] && dish.menuItemId === bestThree[0].menuItemId
                      ? 'BEST SELLER'
                      : highest && dish.menuItemId === highest.menuItemId
                        ? 'TOP DRIVER'
                        : lowestThree[0] && dish.menuItemId === lowestThree[0].menuItemId
                          ? 'LOWEST SELLER'
                          : 'CORE MENU'
                  const kindVi =
                    kind === 'BEST SELLER'
                      ? 'BÁN CHẠY NHẤT'
                      : kind === 'TOP DRIVER'
                        ? 'ĐÓNG GÓP CAO'
                        : kind === 'LOWEST SELLER'
                          ? 'BÁN CHẬM NHẤT'
                          : 'THỰC ĐƠN CỐT LÕI'
                  const tone =
                    kind === 'BEST SELLER'
                      ? 'green'
                      : kind === 'TOP DRIVER'
                        ? 'orange'
                        : kind === 'LOWEST SELLER'
                          ? 'red'
                          : 'gray'
                  return (
                    <View
                      key={dish.menuItemId}
                      onMouseEnter={() => setHoveredRow(dish.menuItemId)}
                      onMouseLeave={() => setHoveredRow(null)}
                      style={[
                        ui.tableRow,
                        {
                          backgroundColor: hoveredRow === dish.menuItemId ? '#FFF7ED' : '#fff',
                          borderColor: hoveredRow === dish.menuItemId ? '#FF6B00' : '#F1F2F4',
                          borderWidth: hoveredRow === dish.menuItemId ? 1 : 0,
                          borderBottomWidth: 1,
                          borderRadius: 7,
                          transition: 'background-color 160ms ease,border-color 160ms ease,transform 160ms ease',
                          transform: [{ scale: hoveredRow === dish.menuItemId ? 1.004 : 1 }],
                        },
                      ]}
                    >
                      <Text style={[ui.td, { width: 42, color: '#9298A3' }]}>#{index + 1}</Text>
                      <View style={{ flex: 2, minWidth: 130 }}>
                        <Text numberOfLines={1} style={[ui.td, { fontWeight: '700', color: '#22262D' }]}>
                          {dish.dishName}
                        </Text>
                        <Text style={{ fontSize: 8, color: '#9298A3', marginTop: 3 }}>
                          {copy(locale, 'Unit rank', 'Hạng sản lượng')} #{dish.rank}
                        </Text>
                      </View>
                      <Text numberOfLines={1} style={[ui.td, { flex: 1, color: '#6E7580' }]}>
                        {locale === 'VI' ? (categoryVi[catName] ?? catName) : catName}
                      </Text>
                      <Text style={[ui.td, { width: 75, textAlign: 'right' }]}>
                        {dish.quantitySold.toLocaleString()}
                      </Text>
                      <Text style={[ui.td, { width: 90, textAlign: 'right', fontWeight: '800', color: '#E96500' }]}>
                        {format(dish.grossRevenue)}
                      </Text>
                      <Text style={[ui.td, { width: 78, textAlign: 'right' }]}>
                        {avgUnit > 0 ? `₫${Math.round(avgUnit / 1000).toLocaleString()}K` : '—'}
                      </Text>
                      <View style={{ width: 110, flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                        <View style={ui.shareTrack}>
                          <View style={[ui.shareFill, { width: `${Math.min(100, share * 4)}%` }]} />
                        </View>
                        <Text style={{ fontSize: 8, color: '#68707C', width: 28 }}>{share.toFixed(1)}%</Text>
                      </View>
                      <View style={{ width: 100 }}>
                        <Tag tone={tone as 'green' | 'orange' | 'red' | 'gray'}>
                          {locale === 'VI' ? kindVi : kind}
                        </Tag>
                      </View>
                    </View>
                  )
                })}
              </View>
            )}
          </Panel>
        </>
      )}
    </ScreenFrame>
  )
}

const ui: Record<string, any> = {
  controlBar: {
    display: 'flex',
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'flex-end',
    gap: 14,
    padding: 14,
    marginBottom: 14,
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#ECEEF1',
    borderRadius: 14,
  },
  dateControl: { minWidth: 155, flex: 1 },
  controlLabel: { fontSize: 9, fontWeight: '700', color: '#707782', marginBottom: 6 },
  dateInput: {
    height: 36,
    borderWidth: 1,
    borderColor: '#E7E9ED',
    borderRadius: 8,
    paddingHorizontal: 10,
    fontSize: 11,
    color: '#22262D',
    backgroundColor: '#fff',
  },
  granularityWrap: { flex: 1, minWidth: 240 },
  pills: { display: 'flex', flexDirection: 'row', gap: 4, padding: 3, backgroundColor: '#F5F6F8', borderRadius: 9 },
  pill: { flex: 1, textAlign: 'center', fontSize: 10, color: '#747A86', paddingVertical: 9, borderRadius: 7, cursor: 'pointer' },
  pillSelected: {
    backgroundColor: '#fff',
    color: '#17181C',
    fontWeight: '700',
    shadowColor: '#111827',
    shadowOpacity: 0.08,
    shadowRadius: 4,
  },
  rangeNotice: { width: '100%', fontSize: 10, color: '#A35B29', marginTop: 0 },
  summarySection: { display: 'flex', flexDirection: 'column', gap: 16, marginBottom: 14 },
  kpiGrid: { display: 'flex', flexDirection: 'row', flexWrap: 'nowrap', gap: 16 },
  kpiCard: { flex: 1, flexBasis: 0, minWidth: 0, height: 120, padding: 14, borderRadius: 14 },
  dishKpiValue: { fontSize: 12, lineHeight: 16, marginTop: 7 },
  sellerGrid: { display: 'flex', flexDirection: 'row', flexWrap: 'nowrap', gap: 16 },
  sellerCard: {
    flex: 1,
    flexBasis: 0,
    minWidth: 0,
    padding: 14,
    borderWidth: 1,
    borderColor: '#ECEEF1',
    borderRadius: 16,
    backgroundColor: '#fff',
    transition: 'background-color 160ms ease, border-color 160ms ease, transform 160ms ease',
  },
  cardHover: { backgroundColor: '#FFF7ED', borderColor: '#FF6B00', transform: [{ scale: 1.005 }] },
  rankHeading: { fontSize: 10, fontWeight: '800', marginBottom: 7 },
  rankRow: {
    display: 'flex',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    paddingVertical: 7,
    paddingHorizontal: 5,
    borderWidth: 1,
    borderColor: 'transparent',
    borderRadius: 8,
    transition: 'background-color 160ms ease, border-color 160ms ease',
  },
  rankRowHover: { backgroundColor: '#FFF7ED', borderColor: '#FF6B00' },
  rankNumber: { fontSize: 9, fontWeight: '800', color: '#858B95', width: 20 },
  rankDetails: { flex: 1, minWidth: 0 },
  rankName: { fontSize: 9, fontWeight: '700', color: '#252A32' },
  rankRevenue: { fontSize: 8, color: '#707782', marginTop: 2 },
  unitsBadge: { fontSize: 8, fontWeight: '700', paddingHorizontal: 6, paddingVertical: 4, borderRadius: 10, whiteSpace: 'nowrap' },
  bestGreenBadge: { color: '#21834A', backgroundColor: '#EAF8EF' },
  bestOrangeBadge: { color: '#D95D00', backgroundColor: '#FFF2E8' },
  lowRoseBadge: { color: '#A63D53', backgroundColor: '#FCE9ED' },
  lowAmberBadge: { color: '#A35B29', backgroundColor: '#FFF1D8' },
  chartWrap: { position: 'relative', width: '100%', paddingHorizontal: 16 },
  monthlyChart: { width: '100%' },
  categoryPills: { display: 'flex', flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: 12 },
  categoryPill: {
    fontSize: 9,
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: 15,
    backgroundColor: '#F4F5F7',
    color: '#666E79',
    cursor: 'pointer',
  },
  categoryPillActive: { backgroundColor: '#FFF2E8', color: '#D95D00', fontWeight: '700' },
  tableScroll: { width: '100%', overflowX: 'auto' },
  tableHead: {
    minWidth: 830,
    display: 'flex',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 9,
    borderBottomWidth: 1,
    borderBottomColor: '#ECEEF1',
  },
  th: { fontSize: 8, color: '#868C97', fontWeight: '700' },
  tableRow: { minWidth: 830, display: 'flex', flexDirection: 'row', alignItems: 'center', gap: 6, paddingVertical: 10, paddingHorizontal: 4 },
  td: { fontSize: 9, color: '#333A45' },
  shareTrack: { height: 5, borderRadius: 5, backgroundColor: '#F0F1F3', flex: 1, overflow: 'hidden' },
  shareFill: { height: '100%', backgroundColor: '#FF6B00', borderRadius: 5 },
}
