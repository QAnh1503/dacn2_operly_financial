'use client'

import { useMemo, useState } from 'react'
import { ActivityIndicator, Platform, Pressable, StyleSheet, Text, TextInput, View } from 'react-native'
import { useQuery } from '@tanstack/react-query'
import Svg, { Circle, G, Line, Path, Rect, Text as SvgText } from 'react-native-svg'
import { type Locale } from '../../../i18n/translations'
import { analyticsService } from '@/services/modules/analyticsService'
import { copy, Panel, ScreenFrame, Stat, styles, Tag } from './shared'
import { DATASET_DATE, forecastErrorMessage, useForecastDate } from './useForecastDate'

type ForecastHorizon = 0 | 1 | 2

const HORIZON_DAYS: Record<ForecastHorizon, number> = {
  0: 1,  // Daily
  1: 7,  // Weekly
  2: 30, // Monthly
}

const formatMoney = (amount: number) =>
  `$${Number(amount || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`

function addDays(isoDate: string, delta: number): string {
  const d = new Date(`${isoDate}T00:00:00.000Z`)
  if (!Number.isFinite(d.getTime())) return isoDate
  d.setUTCDate(d.getUTCDate() + delta)
  return d.toISOString().slice(0, 10)
}

function pointEvents(index: number, highlight: (value: number | null) => void) {
  const select = () => highlight(index)
  return Platform.OS === 'web'
    ? { onPress: select, onMouseEnter: select, onMouseLeave: () => highlight(null) }
    : { onPress: select }
}

export function RevenueForecastingScreen({ locale, horizon = 0 }: { locale: Locale; horizon?: ForecastHorizon }) {
  const { startDate, draftDate, setDraftDate, todayIso, applyDate, dateError } = useForecastDate(locale)
  const [hoveredFuture, setHoveredFuture] = useState<number | null>(null)
  const [pastWindow, setPastWindow] = useState<'Yesterday' | 'Last Week' | 'Last Month'>('Last Week')
  const [hoveredPast, setHoveredPast] = useState<number | null>(null)

  const horizonDays = HORIZON_DAYS[horizon] ?? 1
  const histEnd = addDays(startDate, -1)
  const histStart = addDays(startDate, -30)

  const forecastQuery = useQuery({
    retry: false,
    queryKey: ['ai', 'revenue-forecast', startDate, horizonDays],
    queryFn: () => analyticsService.getRevenueForecast(startDate, horizonDays),
  })

  const historyQuery = useQuery({
    queryKey: ['ai', 'revenue-history', histStart, histEnd],
    queryFn: () => analyticsService.getRevenueHistory(histStart, histEnd),
  })

  const points = forecastQuery.data ?? []
  const totalForecast = points.reduce((sum, p) => sum + p.predicted_revenue, 0)
  const avgDailyForecast = points.length ? totalForecast / points.length : 0

  const projected = points.map((p) => Number(p.predicted_revenue || 0))
  const maximum = Math.max(1, ...projected)
  const xFor = (index: number) =>
    projected.length <= 1 ? 310 : 52 + index * (516 / (projected.length - 1))

  const path = projected.length
    ? projected.map((value, index) => `${index ? 'L' : 'M'} ${xFor(index)} ${188 - (value / maximum) * 140}`).join(' ')
    : ''
  const bandPath =
    projected.length > 1
      ? `${projected
          .map((value, index) => `${index ? 'L' : 'M'} ${xFor(index)} ${188 - ((value * 1.1) / maximum) * 140}`)
          .join(' ')} ${projected
          .map((_, index) => `L ${xFor(projected.length - 1 - index)} ${188 - ((projected[projected.length - 1 - index] * 0.9) / maximum) * 140}`)
          .join(' ')} Z`
      : ''

  const period =
    horizon === 0
      ? copy(locale, 'Daily (1 Day)', 'Theo ngày (1 ngày)')
      : horizon === 1
        ? copy(locale, 'Weekly (7 Days)', 'Theo tuần (7 ngày)')
        : copy(locale, 'Monthly (30 Days)', 'Theo tháng (30 ngày)')

  const windowHistory = useMemo(() => {
    const allHistory = historyQuery.data ?? []
    if (pastWindow === 'Yesterday') return allHistory.slice(-1)
    if (pastWindow === 'Last Week') return allHistory.slice(-7)
    return allHistory.slice(-30)
  }, [historyQuery.data, pastWindow])

  const maxHistory = Math.max(1, ...windowHistory.map((h) => Number(h.daily_revenue || 0)))
  const actualPath = windowHistory.length
    ? windowHistory
        .map((h, index) => {
          const x = windowHistory.length <= 1 ? 300 : 48 + index * (500 / (windowHistory.length - 1))
          const y = 185 - (Number(h.daily_revenue || 0) / maxHistory) * 138
          return `${index ? 'L' : 'M'} ${x} ${y}`
        })
        .join(' ')
    : ''

  const runForecast = (date: string) => {
    applyDate(date, () => {
      void forecastQuery.refetch()
      void historyQuery.refetch()
    })
  }

  return (
    <ScreenFrame
      locale={locale}
      title={copy(locale, 'Revenue Forecasting', 'Dự báo doanh thu')}
      subtitle={copy(
        locale,
        'Real XGBoost AI projections from PostgreSQL 30-day revenue history',
        'Dự báo doanh thu bằng mô hình XGBoost từ dữ liệu 30 ngày thực tế trong PostgreSQL',
      )}
    >
      <Panel
        title={copy(locale, 'Forecast Start Date', 'Ngày bắt đầu dự báo')}
        description={copy(
          locale,
          'Select startDate (YYYY-MM-DD). Backend fetches 30 days prior to startDate for XGBoost.',
          'Chọn ngày bắt đầu dự báo (YYYY-MM-DD). Hệ thống lấy 30 ngày liền trước để chạy mô hình XGBoost.',
        )}
      >
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8 }}>
          <TextInput
            value={draftDate}
            onChangeText={setDraftDate}
            placeholder="YYYY-MM-DD"
            style={ui.dateInput}
          />
          <Pressable onPress={() => runForecast(draftDate)} style={ui.applyBtn}>
            <Text style={ui.applyBtnText}>{copy(locale, 'Run Forecast', 'Chạy dự báo')}</Text>
          </Pressable>
          <Pressable
            onPress={() => runForecast(DATASET_DATE)}
            style={[ui.quickBtn, startDate === DATASET_DATE && ui.quickBtnActive]}
          >
            <Text style={ui.quickBtnText}>{DATASET_DATE} (Dataset)</Text>
          </Pressable>
          <Pressable
            onPress={() => runForecast(todayIso)}
            style={[ui.quickBtn, startDate === todayIso && ui.quickBtnActive]}
          >
            <Text style={ui.quickBtnText}>{copy(locale, 'Today', 'Hôm nay')} ({todayIso})</Text>
          </Pressable>
        </View>
        {dateError ? <Text style={ui.errorText}>{dateError}</Text> : null}
      </Panel>

      <View style={styles.statGrid}>
        <Stat label={period} value={forecastQuery.isSuccess ? formatMoney(totalForecast) : '—'} detail={copy(locale, `From ${startDate}`, `Từ ngày ${startDate}`)} />
        <Stat
          label={copy(locale, 'Daily Average', 'Trung bình / ngày')}
          value={forecastQuery.isSuccess ? formatMoney(avgDailyForecast) : '—'}
          detail={copy(locale, `${horizonDays} day(s) horizon`, `Kỳ hạn ${horizonDays} ngày`)}
        />
        <Stat
          label={copy(locale, 'AI Model', 'Mô hình AI')}
          value="XGBoost"
          detail={copy(locale, '30-day PostgreSQL history', 'Dữ liệu lịch sử 30 ngày')}
        />
      </View>

      <Panel
        title={`${copy(locale, 'Future Revenue Projection', 'Dự báo doanh thu tương lai')} — ${period}`}
        description={copy(
          locale,
          'Real-time output from GET /api/v1/ai/revenue-forecast.',
          'Kết quả thực tế từ GET /api/v1/ai/revenue-forecast.',
        )}
      >
        <View style={ui.legendRow}>
          <View style={ui.legend}>
            <View style={[ui.legendDot, { backgroundColor: '#FF6B00' }]} />
            <Text style={styles.muted}>{copy(locale, 'XGBoost Forecast', 'Dự báo XGBoost')}</Text>
          </View>
          <View style={{ flex: 1 }} />
          <Tag tone="orange">{period}</Tag>
        </View>

        {forecastQuery.isFetching ? (
          <View style={{ padding: 36, alignItems: 'center' }}>
            <ActivityIndicator color="#FF6B00" />
          </View>
        ) : forecastQuery.isError ? (
          <View style={ui.errorBox}>
            <Text style={ui.errorText}>
              {forecastErrorMessage(forecastQuery.error, locale) ||
                copy(locale, 'Unable to load revenue forecast from ML service.', 'Không thể kết nối dịch vụ dự báo ML.')}
            </Text>
          </View>
        ) : (
          <Svg viewBox="0 0 620 235" width="100%" height={220} style={{ marginTop: 12 }}>
            {[45, 95, 145, 190].map((y) => (
              <Line key={y} x1={42} y1={y} x2={598} y2={y} stroke="#EEF0F3" strokeDasharray="3 5" />
            ))}
            {bandPath ? <Path d={bandPath} fill="#FF6B00" fillOpacity={0.09} /> : null}
            {projected.length > 1 ? (
              <Path d={`${path} L ${xFor(projected.length - 1)} 188 L ${xFor(0)} 188 Z`} fill="#FF6B00" fillOpacity={0.05} />
            ) : null}
            {projected.length > 1 ? (
              <Path d={path} fill="none" stroke="#FF6B00" strokeWidth={3} strokeDasharray="7 5" strokeLinecap="round" />
            ) : null}
            {points.map((pt, index) => {
              const value = Number(pt.predicted_revenue || 0)
              const x = xFor(index)
              const y = 188 - (value / maximum) * 140
              const showLabel = points.length <= 7 || index === 0 || index === points.length - 1 || index % 5 === 0
              const active = hoveredFuture === index
              return (
                <G key={pt.date}>
                  <Circle
                    cx={x}
                    cy={y}
                    r={active || points.length === 1 ? 6 : 3.5}
                    fill="#FF6B00"
                    stroke="#FFFFFF"
                    strokeWidth={2}
                    {...pointEvents(index, setHoveredFuture)}
                  />
                  {showLabel ? (
                    <SvgText x={x} y={214} textAnchor="middle" fill="#9AA0AA" fontSize={9}>
                      {pt.date.slice(5)}
                    </SvgText>
                  ) : null}
                  {active || points.length === 1 ? (
                    <G>
                      <Rect x={Math.min(Math.max(12, x - 52), 500)} y={Math.max(8, y - 34)} width={104} height={24} rx={6} fill="#111827" />
                      <SvgText x={Math.min(Math.max(64, x), 552)} y={Math.max(24, y - 18)} textAnchor="middle" fill="#FFFFFF" fontSize={10} fontWeight="bold">
                        {pt.date.slice(5)}: {formatMoney(value)}
                      </SvgText>
                    </G>
                  ) : null}
                </G>
              )
            })}
          </Svg>
        )}
      </Panel>

      <Panel
        title={copy(locale, 'Actual Revenue History (30 Days Prior)', 'Lịch sử doanh thu thực tế (30 ngày trước)')}
        description={copy(
          locale,
          `Loaded from PostgreSQL (${histStart} to ${histEnd}).`,
          `Dữ liệu thật từ PostgreSQL (${histStart} đến ${histEnd}).`,
        )}
      >
        <View style={{ flexDirection: 'row', gap: 6, marginBottom: 12 }}>
          {(['Yesterday', 'Last Week', 'Last Month'] as const).map((w) => (
            <Pressable
              key={w}
              onPress={() => setPastWindow(w)}
              style={[ui.quickBtn, pastWindow === w && ui.quickBtnActive]}
            >
              <Text style={ui.quickBtnText}>{w}</Text>
            </Pressable>
          ))}
        </View>

        {historyQuery.isFetching ? (
          <ActivityIndicator color="#FF6B00" style={{ marginVertical: 20 }} />
        ) : historyQuery.isError ? (
          <View style={ui.errorBox}>
            <Text style={ui.errorText}>
              {copy(locale, 'Unable to load revenue history.', 'Không thể tải lịch sử doanh thu.')}
            </Text>
          </View>
        ) : (
          <Svg viewBox="0 0 600 225" width="100%" height={200}>
            {[45, 95, 145, 185].map((y) => (
              <Line key={y} x1={40} y1={y} x2={560} y2={y} stroke="#EEF0F3" strokeDasharray="3 5" />
            ))}
            {windowHistory.length > 1 ? (
              <Path d={actualPath} fill="none" stroke="#111827" strokeWidth={2.5} strokeLinecap="round" />
            ) : null}
            {windowHistory.map((h, index) => {
              const x = windowHistory.length <= 1 ? 300 : 48 + index * (500 / (windowHistory.length - 1))
              const y = 185 - (Number(h.daily_revenue || 0) / maxHistory) * 138
              const showLabel = windowHistory.length <= 7 || index === 0 || index === windowHistory.length - 1 || index % 5 === 0
              const active = hoveredPast === index
              return (
                <G key={h.date}>
                  <Circle
                    cx={x}
                    cy={y}
                    r={active || windowHistory.length === 1 ? 5.5 : 3}
                    fill="#111827"
                    stroke="#FFFFFF"
                    strokeWidth={1.5}
                    {...pointEvents(index, setHoveredPast)}
                  />
                  {showLabel ? (
                    <SvgText x={x} y={208} textAnchor="middle" fill="#9AA0AA" fontSize={9}>
                      {h.date.slice(5)}
                    </SvgText>
                  ) : null}
                  {active || windowHistory.length === 1 ? (
                    <G>
                      <Rect x={Math.min(Math.max(12, x - 52), 480)} y={Math.max(8, y - 34)} width={104} height={24} rx={6} fill="#111827" />
                      <SvgText x={Math.min(Math.max(64, x), 532)} y={Math.max(24, y - 18)} textAnchor="middle" fill="#FFFFFF" fontSize={10} fontWeight="bold">
                        {h.date.slice(5)}: {formatMoney(h.daily_revenue)}
                      </SvgText>
                    </G>
                  ) : null}
                </G>
              )
            })}
          </Svg>
        )}
      </Panel>
    </ScreenFrame>
  )
}

const ui = StyleSheet.create({
  dateInput: { height: 36, width: 140, borderWidth: 1, borderColor: '#E5E7EB', borderRadius: 8, paddingHorizontal: 10, fontSize: 12, color: '#111827', backgroundColor: '#FFFFFF' },
  applyBtn: { height: 36, paddingHorizontal: 14, borderRadius: 8, backgroundColor: '#FF6B00', alignItems: 'center', justifyContent: 'center' },
  applyBtnText: { color: '#FFFFFF', fontSize: 11, fontWeight: '700' },
  quickBtn: { height: 36, paddingHorizontal: 11, borderRadius: 8, borderWidth: 1, borderColor: '#E5E7EB', backgroundColor: '#F9FAFB', alignItems: 'center', justifyContent: 'center' },
  quickBtnActive: { borderColor: '#FF6B00', backgroundColor: '#FFF3E8' },
  quickBtnText: { fontSize: 11, fontWeight: '600', color: '#374151' },
  legendRow: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  legend: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  legendDot: { width: 8, height: 8, borderRadius: 4 },
  errorBox: { padding: 14, borderRadius: 10, backgroundColor: '#FEF2F2', borderWidth: 1, borderColor: '#FECACA', marginTop: 12 },
  errorText: { color: '#DC2626', fontSize: 11, fontWeight: '600' },
})
