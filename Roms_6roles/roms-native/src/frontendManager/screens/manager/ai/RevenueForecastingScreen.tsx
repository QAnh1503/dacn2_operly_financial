// @ts-nocheck
'use client'

import { useState } from 'react'
import { Pressable, StyleSheet, Text, View } from 'react-native'
import Svg, { Circle, G, Line, Path, Rect, Text as SvgText } from 'react-native-svg'
import { type Locale } from '../../../i18n/translations'
import { forecastQuantity, menuDishes, type ForecastHorizon } from '../../../data/menuForecast'
import { copy, historicalRevenueData, Panel, ScreenFrame, Stat, styles, Tag } from './shared'

const projectionWeights: Record<ForecastHorizon, number[]> = {
  0: [0.04, 0.07, 0.12, 0.13, 0.16, 0.26, 0.22],
  1: [0.12, 0.13, 0.14, 0.13, 0.15, 0.18, 0.15],
  2: [0.22, 0.24, 0.25, 0.29],
}
const formatMoney = (amount: number) => `₫${amount.toFixed(1)}M`

export function RevenueForecastingScreen({ locale, horizon = 0 }: { locale: Locale; horizon?: ForecastHorizon }) {
  const [hoveredFuture, setHoveredFuture] = useState<number | null>(null)
  const [pastWindow, setPastWindow] = useState<'Yesterday' | 'Last Week' | 'Last Month'>('Last Week')
  const [hoveredPast, setHoveredPast] = useState<number | null>(null)

  const total = menuDishes.reduce((sum, dish) => sum + forecastQuantity(dish, horizon) * dish.price, 0) / 1e6
  const projected = projectionWeights[horizon].map((weight) => total * weight)
  const maximum = Math.max(...projected)
  const xFor = (index: number) => 52 + index * (516 / Math.max(1, projected.length - 1))
  const path = projected.map((value, index) => `${index ? 'L' : 'M'} ${xFor(index)} ${188 - (value / maximum) * 140}`).join(' ')
  const bandPath = `${projected
    .map((value, index) => `${index ? 'L' : 'M'} ${xFor(index)} ${188 - ((value * 1.13) / maximum) * 140}`)
    .join(' ')} ${projected
    .map((_, index) => `L ${xFor(projected.length - 1 - index)} ${188 - ((projected[projected.length - 1 - index] * 0.87) / maximum) * 140}`)
    .join(' ')} Z`

  const axisLabels =
    horizon === 0
      ? ['08:00', '10:00', '12:00', '14:00', '16:00', '18:00', '20:00']
      : horizon === 1
        ? locale === 'VI'
          ? ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN']
          : ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
        : locale === 'VI'
          ? ['Tuần 1', 'Tuần 2', 'Tuần 3', 'Tuần 4']
          : ['Week 1', 'Week 2', 'Week 3', 'Week 4']

  const period =
    horizon === 0
      ? copy(locale, 'Tomorrow', 'Ngày mai')
      : horizon === 1
        ? copy(locale, 'Next Week', 'Tuần tới')
        : copy(locale, 'Next Month', 'Tháng tới')

  const history = historicalRevenueData[pastWindow]
  const maxHistory = Math.max(...history.actual, ...history.predicted)
  const actualPath = history.actual.map((value, index) => `${index ? 'L' : 'M'} ${48 + index * (500 / (history.actual.length - 1))} ${185 - (value / maxHistory) * 138}`).join(' ')
  const predictedPath = history.predicted.map((value, index) => `${index ? 'L' : 'M'} ${48 + index * (500 / (history.predicted.length - 1))} ${185 - (value / maxHistory) * 138}`).join(' ')

  return (
    <ScreenFrame
      locale={locale}
      title={copy(locale, 'Revenue Forecasting', 'Dự báo doanh thu')}
      subtitle={copy(locale, 'AI-powered future projections and historical model accuracy', 'Dự báo tương lai bằng AI và độ chính xác lịch sử của mô hình')}
    >
      <View style={styles.statGrid}>
        <Stat label={period} value={formatMoney(total)} detail={copy(locale, 'Forecast revenue', 'Doanh thu dự báo')} />
        <Stat
          label={copy(locale, 'Forecasted portions', 'Sản lượng dự báo')}
          value={menuDishes.reduce((sum, dish) => sum + forecastQuantity(dish, horizon), 0).toLocaleString()}
          detail={copy(locale, 'Across all 8 menu dishes', 'Trên toàn bộ 8 món ăn')}
        />
        <Stat label={copy(locale, 'Forecast coverage', 'Phạm vi dự báo')} value={copy(locale, '8 dishes', '8 món')} detail={copy(locale, 'Menu-wide projection', 'Dự báo toàn thực đơn')} />
      </View>

      <Panel
        title={`${copy(locale, 'Future Revenue Projection', 'Dự báo doanh thu tương lai')} — ${period}`}
        description={copy(
          locale,
          'Forecast curve with confidence range for the selected future horizon.',
          'Đường dự báo cùng khoảng tin cậy cho kỳ tương lai đã chọn.',
        )}
      >
        <View style={ui.legendRow}>
          <View style={ui.legend}>
            <View style={[ui.legendDot, { backgroundColor: '#FF6B00' }]} />
            <Text style={styles.muted}>{copy(locale, 'AI Forecast', 'Dự báo AI')}</Text>
          </View>
          <View style={{ flex: 1 }} />
          <Tag tone="orange">{period}</Tag>
        </View>

        <Svg viewBox="0 0 620 235" width="100%" height={220} style={{ marginTop: 12 }}>
          {[45, 95, 145, 190].map((y) => (
            <Line key={y} x1={42} y1={y} x2={598} y2={y} stroke="#EEF0F3" strokeDasharray="3 5" />
          ))}
          <Path d={bandPath} fill="#FF6B00" fillOpacity={0.09} />
          <Path d={`${path} L ${xFor(projected.length - 1)} 188 L ${xFor(0)} 188 Z`} fill="#FF6B00" fillOpacity={0.05} />
          <Path d={path} fill="none" stroke="#FF6B00" strokeWidth={3} strokeDasharray="7 5" strokeLinecap="round" />
          {projected.map((value, index) => {
            const x = xFor(index)
            const y = 188 - (value / maximum) * 140
            const label = axisLabels[index]
            const active = hoveredFuture === index
            const boxX = Math.max(4, Math.min(468, x - 65))
            const boxY = Math.max(5, y - 63)
            const centerX = Math.max(69, Math.min(533, x))
            return (
              <G key={index}>
                <Circle cx={x} cy={y} r={active ? 5 : 3.5} fill="#FF6B00" stroke="#fff" strokeWidth={2} />
                <SvgText x={x} y={216} fill="#9298A3" fontSize={10} textAnchor="middle">
                  {label}
                </SvgText>
                <Rect
                  x={x - 38}
                  y={35}
                  width={76}
                  height={158}
                  fill="transparent"
                  onPress={() => setHoveredFuture(active ? null : index)}
                  {...({ onMouseEnter: () => setHoveredFuture(index), onMouseLeave: () => setHoveredFuture(null) } as any)}
                />
                {active && (
                  <G>
                    <Rect x={boxX} y={boxY} width={130} height={49} rx={8} fill="#17181C" />
                    <SvgText x={centerX} y={boxY + 17} textAnchor="middle" fill="#fff" fontSize={9}>
                      {label} · {formatMoney(value)}
                    </SvgText>
                    <SvgText x={centerX} y={boxY + 34} textAnchor="middle" fill="#FF9A50" fontSize={8}>
                      {copy(locale, 'Confidence range', 'Khoảng tin cậy')}: {formatMoney(value * 0.87)}–{formatMoney(value * 1.13)}
                    </SvgText>
                  </G>
                )}
              </G>
            )
          })}
        </Svg>
        <Text style={ui.note}>
          {copy(
            locale,
            'Future horizon — Actual revenue will populate once the period concludes',
            'Kỳ dự báo tương lai — Doanh thu thực tế sẽ hiển thị khi kỳ kết thúc',
          )}
        </Text>
      </Panel>

      <Panel
        title={copy(locale, 'Past Forecast vs. Actual Revenue', 'Dự báo quá khứ so với doanh thu thực tế')}
        description={copy(
          locale,
          'Compare model predictions with completed-period revenue.',
          'So sánh dự đoán mô hình với doanh thu của kỳ đã hoàn tất.',
        )}
      >
        <View style={ui.pastControls}>
          {(['Yesterday', 'Last Week', 'Last Month'] as const).map((window) => {
            const label = locale === 'VI' ? ({ Yesterday: 'Hôm qua', 'Last Week': 'Tuần trước', 'Last Month': 'Tháng trước' } as const)[window] : window
            const selected = pastWindow === window
            return (
              <Pressable
                key={window}
                accessibilityRole="button"
                accessibilityState={{ selected }}
                onPress={() => {
                  setPastWindow(window)
                  setHoveredPast(null)
                }}
                style={[ui.pastPill, selected ? ui.pastPillSelected : null]}
              >
                <Text style={[ui.pastPillText, selected ? ui.pastPillSelectedText : null]}>{label}</Text>
              </Pressable>
            )
          })}
          <View style={{ flex: 1 }} />
          <Tag tone="green">
            {history.accuracy} {copy(locale, 'Accuracy', 'Chính xác')}
          </Tag>
        </View>

        <View style={ui.legendRow}>
          <View style={ui.legend}>
            <View style={[ui.legendDot, { backgroundColor: '#0F0F12' }]} />
            <Text style={styles.muted}>{copy(locale, 'Actual Revenue', 'Doanh thu thực tế')}</Text>
          </View>
          <View style={ui.legend}>
            <View style={[ui.legendDot, { backgroundColor: '#FF6B00' }]} />
            <Text style={styles.muted}>{copy(locale, 'AI Predicted Revenue', 'Doanh thu dự đoán AI')}</Text>
          </View>
        </View>

        <Svg viewBox="0 0 600 235" width="100%" height={220} style={{ marginTop: 12 }}>
          {[45, 95, 145, 190].map((y) => (
            <Line key={y} x1={40} y1={y} x2={570} y2={y} stroke="#EEF0F3" strokeDasharray="3 5" />
          ))}
          <Path d={actualPath} fill="none" stroke="#0F0F12" strokeWidth={2.7} strokeLinecap="round" />
          <Path d={predictedPath} fill="none" stroke="#FF6B00" strokeWidth={2.7} strokeDasharray="7 5" strokeLinecap="round" />
          {history.actual.map((actual, index) => {
            const step = 500 / (history.actual.length - 1)
            const x = 48 + index * step
            const ay = 185 - (actual / maxHistory) * 138
            const py = 185 - (history.predicted[index] / maxHistory) * 138
            const active = hoveredPast === index
            const boxX = Math.max(3, Math.min(455, x - 58))
            const centerX = Math.max(73, Math.min(525, x + 12))
            const dayLabel =
              locale === 'VI'
                ? ({ Mon: 'T2', Tue: 'T3', Wed: 'T4', Thu: 'T5', Fri: 'T6', Sat: 'T7', Sun: 'CN' } as Record<string, string>)[history.labels[index]] ||
                  history.labels[index]
                : history.labels[index]
            return (
              <G key={history.labels[index]}>
                <Circle cx={x} cy={ay} r={active ? 5 : 3} fill="#0F0F12" />
                <Circle cx={x} cy={py} r={active ? 5 : 3} fill="#FF6B00" />
                <SvgText x={x} y={215} fill="#9298A3" fontSize={9} textAnchor="middle">
                  {dayLabel}
                </SvgText>
                <Rect
                  x={x - step / 2}
                  y={35}
                  width={step}
                  height={160}
                  fill="transparent"
                  onPress={() => setHoveredPast(active ? null : index)}
                  {...({ onMouseEnter: () => setHoveredPast(index), onMouseLeave: () => setHoveredPast(null) } as any)}
                />
                {active && (
                  <G>
                    <Rect x={boxX} y={7} width={140} height={62} rx={8} fill="#17181C" />
                    <SvgText x={centerX} y={23} textAnchor="middle" fill="#fff" fontSize={9}>
                      {history.labels[index]} · {history.accuracy} {copy(locale, 'accuracy', 'độ chính xác')}
                    </SvgText>
                    <SvgText x={centerX} y={41} textAnchor="middle" fill="#E5E7EB" fontSize={8}>
                      {copy(locale, 'Actual', 'Thực tế')}: {formatMoney(actual)}
                    </SvgText>
                    <SvgText x={centerX} y={57} textAnchor="middle" fill="#FF9A50" fontSize={8}>
                      {copy(locale, 'Predicted', 'Dự đoán')}: {formatMoney(history.predicted[index])}
                    </SvgText>
                  </G>
                )}
              </G>
            )
          })}
        </Svg>
      </Panel>
    </ScreenFrame>
  )
}

const ui = StyleSheet.create({
  legendRow: { flexDirection: 'row', alignItems: 'center', gap: 14, flexWrap: 'wrap' },
  legend: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  legendDot: { width: 7, height: 7, borderRadius: 5 },
  note: { fontSize: 9, color: '#9298A3', marginTop: 3 },
  pastControls: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 6, marginBottom: 14 },
  pastPill: { paddingHorizontal: 11, paddingVertical: 7, borderRadius: 15, backgroundColor: '#F4F5F7' },
  pastPillText: { fontSize: 9, color: '#666E79' },
  pastPillSelected: { backgroundColor: '#FFF2E8' },
  pastPillSelectedText: { color: '#D95D00', fontWeight: '700' },
})