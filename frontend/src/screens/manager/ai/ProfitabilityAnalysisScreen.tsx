'use client'

import { useCallback, useEffect, useState } from 'react'
import { Pressable, Text, TextInput, View } from '../../../lib/native'
import type { Locale } from '../../../i18n/translations'
import { copy, Panel, ScreenFrame, Stat, styles, Tag } from './shared'
import { AuthPromptPanel } from '../../../components/AuthPromptPanel'
import { ApiError, getAccessToken } from '../../../api/client'
import {
  fetchDishProfitability,
  type DishCostingStatus,
  type DishProfitabilityResponseDto,
} from '../../../api/dishProfitability'
import {
  clampHistoricalDateRange,
  getEffectiveQueryRange,
  getHistoricalPresetRange,
  MAX_PROFITABILITY_RANGE_DAYS,
  VIETNAM_TIMEZONE,
  type HistoricalPreset,
} from './profitabilityDateRange'

const PAGE_LIMIT = 50

export function ProfitabilityAnalysisScreen({ locale }: { locale: Locale }) {
  const initialRange = getHistoricalPresetRange('30d')
  const [preset, setPreset] = useState<HistoricalPreset>('30d')
  const [startDate, setStartDate] = useState<string>(initialRange.startDate)
  const [endDate, setEndDate] = useState<string>(initialRange.endDate)
  const [rangeNotice, setRangeNotice] = useState<boolean>(false)
  const [selectedCategoryId, setSelectedCategoryId] = useState<string | null>(null)
  const [knownCategories, setKnownCategories] = useState<Array<{ id: string; name: string }>>([])
  const [offset, setOffset] = useState<number>(0)

  const [hoveredRow, setHoveredRow] = useState<string | null>(null)
  const [data, setData] = useState<DishProfitabilityResponseDto | null>(null)
  const [loading, setLoading] = useState<boolean>(true)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [genericError, setGenericError] = useState<boolean>(false)
  const [authRequired, setAuthRequired] = useState<boolean>(false)
  const [reloadTick, setReloadTick] = useState(0)

  const { validStartDate, validEndDate } = getEffectiveQueryRange(startDate, endDate)

  const reload = useCallback(() => setReloadTick((tick) => tick + 1), [])

  useEffect(() => {
    let cancelled = false

    const load = async () => {
      if (!getAccessToken()) {
        setAuthRequired(true)
        setLoading(false)
        setErrorMessage(null)
        setGenericError(false)
        return
      }

      setLoading(true)
      setErrorMessage(null)
      setGenericError(false)
      setAuthRequired(false)

      try {
        const res = await fetchDishProfitability({
          startDate: validStartDate,
          endDate: validEndDate,
          timezone: VIETNAM_TIMEZONE,
          categoryId: selectedCategoryId ?? undefined,
          sortBy: 'grossProfit',
          sortOrder: 'desc',
          limit: PAGE_LIMIT,
          offset,
        })
        if (cancelled) return
        setData(res)

        if (!selectedCategoryId && offset === 0) {
          const catMap = new Map<string, string>()
          for (const dish of res.dishes) {
            if (dish.categoryId && dish.categoryName) {
              catMap.set(dish.categoryId, dish.categoryName)
            }
          }
          setKnownCategories(
            Array.from(catMap.entries())
              .map(([id, name]) => ({ id, name }))
              .sort((a, b) => a.name.localeCompare(b.name)),
          )
        }
      } catch (err) {
        if (cancelled) return
        if (err instanceof ApiError && err.status === 401) {
          setAuthRequired(true)
          setErrorMessage(null)
          setGenericError(false)
        } else if (err instanceof ApiError) {
          setErrorMessage(err.message)
          setGenericError(false)
        } else {
          setErrorMessage(null)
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
  }, [validStartDate, validEndDate, selectedCategoryId, offset, reloadTick])

  const selectPreset = (nextPreset: Exclude<HistoricalPreset, 'custom'>) => {
    const nextRange = getHistoricalPresetRange(nextPreset)
    setPreset(nextPreset)
    setStartDate(nextRange.startDate)
    setEndDate(nextRange.endDate)
    setRangeNotice(false)
    setOffset(0)
  }

  const updateStartDate = (value: string) => {
    setPreset('custom')
    setOffset(0)
    const clamped = clampHistoricalDateRange(value, endDate, 'start', MAX_PROFITABILITY_RANGE_DAYS)
    setStartDate(clamped.startDate)
    setEndDate(clamped.endDate)
    setRangeNotice(clamped.wasClamped)
  }

  const updateEndDate = (value: string) => {
    setPreset('custom')
    setOffset(0)
    const clamped = clampHistoricalDateRange(startDate, value, 'end', MAX_PROFITABILITY_RANGE_DAYS)
    setStartDate(clamped.startDate)
    setEndDate(clamped.endDate)
    setRangeNotice(clamped.wasClamped)
  }

  const fmt = (value: number) => {
    if (value === 0) return '₫0'
    if (Math.abs(value) < 1_000_000) {
      return `₫${(value / 1000).toFixed(1).replace(/\.0$/, '')}K`
    }
    return `₫${(value / 1e6).toFixed(1)}M`
  }

  const getRowStatus = (
    realizedMargin: number | null,
    unitsSold: number,
    costingStatus: DishCostingStatus,
  ) => {
    if (costingStatus === 'MISSING_BOM') {
      return { en: 'Missing BOM', vi: 'Thiếu công thức', tone: 'gray' as const }
    }
    if (costingStatus === 'MISSING_LPP') {
      return { en: 'Missing Price', vi: 'Thiếu giá nhập', tone: 'red' as const }
    }
    if (costingStatus === 'PARTIAL_PRICING') {
      return { en: 'Partial Costing', vi: 'Thiếu một phần giá', tone: 'orange' as const }
    }
    if (unitsSold === 0 || realizedMargin === null) {
      return { en: 'No Period Sales', vi: 'Chưa bán trong kỳ', tone: 'gray' as const }
    }
    return realizedMargin >= 60
      ? { en: 'Excellent', vi: 'Xuất sắc', tone: 'green' as const }
      : realizedMargin >= 50
        ? { en: 'Healthy', vi: 'Tốt', tone: 'blue' as const }
        : { en: 'Review', vi: 'Cần rà soát', tone: 'orange' as const }
  }

  const summary = data?.summary
  const dishes = data?.dishes ?? []
  const revenue = summary?.totalDishRevenue ?? 0
  const cost = summary?.estimatedTotalBomCogs ?? 0
  const grossProfit = summary?.estimatedGrossProfit ?? 0
  const margin = summary?.estimatedGrossProfitMargin ?? 0
  const includedCount = summary?.dishesIncludedCount ?? 0
  const excludedCount = summary?.dishesExcludedCount ?? 0
  const totalDishesCount = includedCount + excludedCount
  const hasRealizedPortfolioSales = (summary?.totalValidServedQuantity ?? 0) > 0 && revenue > 0
  const periodLabel = data?.metadata.period
    ? `${data.metadata.period.startDate} — ${data.metadata.period.endDate}`
    : `${validStartDate} — ${validEndDate}`

  const resolvedError = genericError
    ? copy(
        locale,
        'Failed to load dish profitability analysis from the backend.',
        'Không thể tải phân tích lợi nhuận món ăn từ backend.',
      )
    : errorMessage

  const presetItems: Array<{ key: Exclude<HistoricalPreset, 'custom'>; en: string; vi: string }> = [
    { key: 'today', en: 'Today', vi: 'Hôm nay' },
    { key: '7d', en: 'Last 7 days', vi: '7 ngày qua' },
    { key: '30d', en: 'Last 30 days', vi: '30 ngày qua' },
  ]

  return (
    <ScreenFrame
      locale={locale}
      title={copy(locale, 'Profitability Analysis', 'Phân tích lợi nhuận')}
      subtitle={copy(
        locale,
        'Historical dish revenue, estimated BOM cost, and realized gross margin.',
        'Doanh thu thực tế theo món, giá vốn BOM ước tính và biên lợi nhuận gộp thực đạt.',
      )}
    >
      <View style={ui.controlBar}>
        <View style={ui.presetWrap}>
          <Text style={ui.controlLabel}>
            {copy(locale, 'Historical Lookback Period (VN Time)', 'Kỳ đối chiếu lịch sử (Giờ VN)')}
          </Text>
          <View style={ui.pills}>
            {presetItems.map((item) => (
              <Text
                key={item.key}
                accessibilityRole="button"
                accessibilityState={{ selected: preset === item.key }}
                onPress={() => selectPreset(item.key)}
                style={[ui.pill, preset === item.key ? ui.pillSelected : null]}
              >
                {copy(locale, item.en, item.vi)}
              </Text>
            ))}
            {preset === 'custom' ? (
              <Text style={[ui.pill, ui.pillSelected]}>
                {copy(locale, 'Custom', 'Tùy chọn')}
              </Text>
            ) : null}
          </View>
        </View>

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

        <Text style={ui.periodCaption}>
          {copy(
            locale,
            `Querying historical served orders (${VIETNAM_TIMEZONE}): ${validStartDate} to ${validEndDate}`,
            `Truy vấn đơn hàng đã phục vụ trong lịch sử (${VIETNAM_TIMEZONE}): ${validStartDate} đến ${validEndDate}`,
          )}
        </Text>

        {rangeNotice ? (
          <Text style={ui.rangeNotice}>
            {copy(
              locale,
              `Adjusted end date to keep range within 1–${MAX_PROFITABILITY_RANGE_DAYS} days.`,
              `Đã điều chỉnh ngày kết thúc để phạm vi nằm trong 1–${MAX_PROFITABILITY_RANGE_DAYS} ngày.`,
            )}
          </Text>
        ) : null}
      </View>

      {authRequired ? (
        <AuthPromptPanel locale={locale} onAuthenticated={reload} />
      ) : resolvedError ? (
        <Panel
          title={copy(locale, 'Unable to Load Dish Profitability', 'Không thể tải phân tích lợi nhuận món')}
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
      ) : loading && !data ? (
        <Panel
          title={copy(locale, 'Loading Dish Profitability...', 'Đang tải lợi nhuận theo món...')}
          description={copy(
            locale,
            'Calculating BOM-based COGS and gross margins from backend records.',
            'Đang tính giá vốn theo công thức BOM và biên lợi nhuận gộp từ dữ liệu backend.',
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

          <View style={styles.statGrid}>
            <Stat
              label={copy(locale, 'Realized revenue', 'Doanh thu thực tế')}
              value={fmt(revenue)}
              detail={
                excludedCount > 0
                  ? `${includedCount} ${copy(locale, 'costed', 'đủ định mức')} · ${excludedCount} ${copy(locale, 'excluded (incomplete cost)', 'loại trừ (thiếu giá vốn)')}`
                  : `${includedCount} ${copy(locale, 'costed dishes', 'món đủ định mức')}`
              }
            />
            <Stat
              label={copy(locale, 'Estimated BOM COGS', 'Giá vốn BOM ước tính')}
              value={fmt(cost)}
              detail={copy(
                locale,
                'Latest purchase price · complete dishes only',
                'Giá nhập gần nhất · chỉ tính món đủ ĐM',
              )}
            />
            <Stat
              label={copy(locale, 'Gross profit', 'Lợi nhuận gộp')}
              value={fmt(grossProfit)}
              detail={copy(locale, 'Realized revenue less BOM COGS', 'Doanh thu trừ giá vốn BOM')}
              tone={grossProfit < 0 ? 'red' : 'green'}
            />
            <Stat
              label={copy(locale, 'Realized margin', 'Biên lợi nhuận thực đạt')}
              value={hasRealizedPortfolioSales ? `${margin.toFixed(1)}%` : '—'}
              detail={
                hasRealizedPortfolioSales
                  ? periodLabel
                  : `${periodLabel} · ${copy(locale, 'No realized sales', 'Chưa có doanh thu')}`
              }
              tone={hasRealizedPortfolioSales ? (grossProfit < 0 ? 'red' : 'green') : 'orange'}
            />
          </View>

          <Panel
            title={copy(locale, 'Dish-level profitability', 'Lợi nhuận theo món')}
            description={`${periodLabel} · ${
              data?.metadata.calculationNote ??
              copy(
                locale,
                'COGS is estimated using latest available ingredient purchase prices; dish revenue is pre-discount.',
                'Giá vốn ước tính theo giá nhập nguyên liệu gần nhất; doanh thu món chưa trừ giảm giá hóa đơn.',
              )
            }`}
          >
            {knownCategories.length > 0 ? (
              <View style={ui.categoryPills}>
                <Text
                  accessibilityRole="button"
                  accessibilityState={{ selected: selectedCategoryId === null }}
                  onPress={() => {
                    setSelectedCategoryId(null)
                    setOffset(0)
                  }}
                  style={[
                    ui.categoryPill,
                    selectedCategoryId === null ? ui.categoryPillActive : null,
                  ]}
                >
                  {copy(locale, 'All categories', 'Tất cả danh mục')}
                </Text>
                {knownCategories.map((cat) => (
                  <Text
                    key={cat.id}
                    accessibilityRole="button"
                    accessibilityState={{ selected: selectedCategoryId === cat.id }}
                    onPress={() => {
                      setSelectedCategoryId(cat.id)
                      setOffset(0)
                    }}
                    style={[
                      ui.categoryPill,
                      selectedCategoryId === cat.id ? ui.categoryPillActive : null,
                    ]}
                  >
                    {cat.name}
                  </Text>
                ))}
              </View>
            ) : null}

            {summary && summary.dishesExcludedCount > 0 ? (
              <View style={ui.warningBanner}>
                <Text style={ui.warningText}>
                  {copy(
                    locale,
                    `${summary.dishesExcludedCount} dish(es) with missing BOM or missing/partial ingredient prices are excluded from portfolio Revenue, COGS, and Profit totals so partial costs are never mixed with complete costing.`,
                    `${summary.dishesExcludedCount} món thiếu công thức hoặc thiếu/thiếu một phần giá nhập nguyên liệu đã được loại khỏi tổng Doanh thu, Giá vốn và Lợi nhuận danh mục để tránh trộn chi phí thiếu.`,
                  )}
                </Text>
              </View>
            ) : null}

            {dishes.length === 0 ? (
              <Text style={[styles.muted, { paddingVertical: 20, textAlign: 'center' }]}>
                {copy(
                  locale,
                  'No menu items matched the selected filter and historical period.',
                  'Không tìm thấy món ăn nào phù hợp với bộ lọc và kỳ đã chọn.',
                )}
              </Text>
            ) : (
              <>
                {summary && summary.totalValidServedQuantity === 0 ? (
                  <View style={ui.infoBanner}>
                    <Text style={ui.infoText}>
                      {copy(
                        locale,
                        `No served orders recorded in ${periodLabel}. Realized revenue, total COGS, and realized profit are ₫0 / —; complete-cost dishes below display theoretical unit BOM cost and theoretical unit margin only.`,
                        `Không có đơn hàng được phục vụ trong kỳ ${periodLabel}. Doanh thu thực tế, tổng giá vốn và lợi nhuận thực đạt là ₫0 / —; các món đủ định mức bên dưới chỉ hiển thị chi phí và biên lợi nhuận đơn vị lý thuyết.`,
                      )}
                    </Text>
                  </View>
                ) : null}

                <View style={styles.tableHead}>
                  <Text style={[styles.th, { flex: 2.1 }]}>{copy(locale, 'DISH', 'MÓN')}</Text>
                  <Text style={[styles.th, { flex: 1.1, textAlign: 'right' }]}>{copy(locale, 'REVENUE', 'DOANH THU')}</Text>
                  <Text style={[styles.th, { flex: 1.1, textAlign: 'right' }]}>{copy(locale, 'COGS', 'GIÁ VỐN')}</Text>
                  <Text style={[styles.th, { flex: 1.1, textAlign: 'right' }]}>{copy(locale, 'REALIZED MARGIN', 'BIÊN LỢI NHUẬN')}</Text>
                  <Text style={[styles.th, { flex: 1.2, textAlign: 'center' }]}>{copy(locale, 'STATUS', 'TRẠNG THÁI')}</Text>
                </View>

                {dishes.map((row) => {
                  const complete = row.costingStatus === 'COMPLETE'
                  const hasSales = row.unitsSold > 0
                  const realizedMargin =
                    complete && hasSales
                      ? (row.realizedGrossProfitMargin ?? row.estimatedGrossProfitMargin)
                      : null
                  const theoreticalMargin =
                    complete && typeof row.theoreticalUnitMarginPct === 'number'
                      ? row.theoreticalUnitMarginPct
                      : null
                  const rank = getRowStatus(realizedMargin, row.unitsSold, row.costingStatus)
                  const hovered = hoveredRow === row.menuItemId
                  const categoryLabel =
                    row.categoryName ?? copy(locale, 'Uncategorized', 'Chưa phân loại')

                  return (
                    <View
                      key={row.menuItemId}
                      onMouseEnter={() => setHoveredRow(row.menuItemId)}
                      onMouseLeave={() => setHoveredRow(null)}
                      style={[
                        styles.tableRow,
                        {
                          minHeight: 52,
                          paddingHorizontal: 7,
                          backgroundColor: hovered ? '#FFF7ED' : '#FFFFFF',
                          borderColor: hovered ? '#FF6B00' : '#F1F2F4',
                          borderWidth: hovered ? 1 : 0,
                          borderBottomWidth: 1,
                          borderRadius: 8,
                          transform: [{ scale: hovered ? 1.005 : 1 }],
                        },
                      ]}
                    >
                      <View style={{ flex: 2.1, minWidth: 0 }}>
                        <Text numberOfLines={1} style={[styles.td, styles.bold]}>
                          {row.dishName}
                        </Text>
                        <Text style={styles.muted}>
                          {categoryLabel} · {row.unitsSold.toLocaleString()}{' '}
                          {copy(locale, 'portions', 'phần')} ·{' '}
                          {copy(locale, 'Price', 'Giá bán')} {fmt(row.sellingPrice)}
                        </Text>
                      </View>

                      <View style={{ flex: 1.1, alignItems: 'flex-end' }}>
                        <Text style={[styles.td, { textAlign: 'right' }]}>
                          {fmt(row.dishRevenue)}
                        </Text>
                        {!complete && hasSales ? (
                          <Text style={[styles.muted, { textAlign: 'right' }]}>
                            {copy(locale, 'Excluded from summary', 'Không cộng tổng')}
                          </Text>
                        ) : null}
                      </View>

                      <View style={{ flex: 1.1, alignItems: 'flex-end' }}>
                        <Text style={[styles.td, { textAlign: 'right' }]}>
                          {complete && hasSales ? fmt(row.estimatedTotalBomCogs) : '—'}
                        </Text>
                        {complete ? (
                          <Text style={[styles.muted, { textAlign: 'right' }]}>
                            {hasSales
                              ? `${copy(locale, 'Unit BOM', 'ĐM đơn vị')}: ${fmt(row.estimatedUnitBomCogs)}`
                              : `${copy(locale, 'Theo. unit BOM', 'ĐM đơn vị LT')}: ${fmt(row.estimatedUnitBomCogs)}`}
                          </Text>
                        ) : null}
                      </View>

                      <View style={{ flex: 1.1, alignItems: 'flex-end' }}>
                        <Text style={[styles.td, styles.bold, { textAlign: 'right' }]}>
                          {realizedMargin !== null ? `${realizedMargin.toFixed(1)}%` : '—'}
                        </Text>
                        {complete && hasSales ? (
                          <Text style={[styles.muted, { textAlign: 'right' }]}>
                            {copy(locale, 'Profit', 'Lãi gộp')}: {fmt(row.estimatedGrossProfit)}
                          </Text>
                        ) : complete && theoreticalMargin !== null ? (
                          <Text style={[styles.muted, { textAlign: 'right' }]}>
                            {copy(locale, 'Theo. unit', 'Biên lý thuyết')}: {theoreticalMargin.toFixed(1)}%
                          </Text>
                        ) : null}
                      </View>

                      <View style={{ flex: 1.2, alignItems: 'center' }}>
                        <Tag tone={rank.tone} style={{ alignSelf: 'center' }}>{locale === 'VI' ? rank.vi : rank.en}</Tag>
                        {row.missingIngredients.length > 0 ? (
                          <Text numberOfLines={1} style={[styles.muted, { marginTop: 3, textAlign: 'center' }]}>
                            {row.missingIngredients.slice(0, 2).join(', ')}
                            {row.missingIngredients.length > 2
                              ? ` +${row.missingIngredients.length - 2}`
                              : ''}
                          </Text>
                        ) : null}
                      </View>
                    </View>
                  )
                })}

                {totalDishesCount > dishes.length || offset > 0 ? (
                  <View style={ui.paginationBar}>
                    <Text style={styles.muted}>
                      {copy(
                        locale,
                        `Showing ${offset + 1}–${offset + dishes.length} of ${totalDishesCount} dishes (summary cards aggregate all ${includedCount} costed dishes).`,
                        `Hiển thị ${offset + 1}–${offset + dishes.length} trên ${totalDishesCount} món (thẻ tổng hợp tính toàn bộ ${includedCount} món đủ định mức).`,
                      )}
                    </Text>
                    <View style={styles.row}>
                      <Pressable
                        accessibilityRole="button"
                        disabled={offset === 0}
                        onPress={() => setOffset((prev) => Math.max(0, prev - PAGE_LIMIT))}
                        style={[styles.secondaryAction, offset === 0 ? { opacity: 0.45 } : null]}
                      >
                        <Text style={styles.secondaryText}>{copy(locale, 'Previous', 'Trước')}</Text>
                      </Pressable>
                      <Pressable
                        accessibilityRole="button"
                        disabled={offset + dishes.length >= totalDishesCount}
                        onPress={() => setOffset((prev) => prev + PAGE_LIMIT)}
                        style={[
                          styles.secondaryAction,
                          offset + dishes.length >= totalDishesCount ? { opacity: 0.45 } : null,
                        ]}
                      >
                        <Text style={styles.secondaryText}>{copy(locale, 'Next', 'Sau')}</Text>
                      </Pressable>
                    </View>
                  </View>
                ) : null}
              </>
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
  presetWrap: { flex: 1.5, minWidth: 260 },
  dateControl: { minWidth: 145, flex: 1 },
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
  pills: { display: 'flex', flexDirection: 'row', gap: 4, padding: 3, backgroundColor: '#F5F6F8', borderRadius: 9 },
  pill: { flex: 1, textAlign: 'center', fontSize: 10, color: '#747A86', paddingVertical: 9, paddingHorizontal: 8, borderRadius: 7, cursor: 'pointer' },
  pillSelected: {
    backgroundColor: '#fff',
    color: '#17181C',
    fontWeight: '700',
    shadowColor: '#111827',
    shadowOpacity: 0.08,
    shadowRadius: 4,
  },
  periodCaption: { width: '100%', fontSize: 9, color: '#747A86' },
  rangeNotice: { width: '100%', fontSize: 10, color: '#A35B29', marginTop: 0 },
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
  infoBanner: {
    padding: 10,
    borderRadius: 9,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    marginBottom: 10,
  },
  infoText: { fontSize: 10, color: '#475569' },
  warningBanner: {
    padding: 10,
    borderRadius: 9,
    backgroundColor: '#FFF7ED',
    borderWidth: 1,
    borderColor: '#FED7AA',
    marginBottom: 10,
  },
  warningText: { fontSize: 10, color: '#9A3412' },
  paginationBar: {
    marginTop: 12,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: '#F1F2F4',
    display: 'flex',
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
}
