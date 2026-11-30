'use client'

import { useState } from 'react'
import { Text, View } from '../../lib/native'
import type { Locale } from '../../i18n/translations'
import { menuDishTranslations } from '../../i18n/translations'
import { forecastQuantity, menuDishes, type ForecastHorizon } from '../../data/menuForecast'
import { copy, Panel, ScreenFrame, Stat, styles, Tag } from './shared'

export function ProfitabilityAnalysisScreen({ locale, horizon = 0 }: { locale: Locale; horizon?: ForecastHorizon }) {
  const [hoveredRow, setHoveredRow] = useState<string | null>(null)
  const rows = menuDishes.map((dish) => { const units = forecastQuantity(dish, horizon); const revenue = units * dish.price; const cogs = Math.round(revenue * (dish.sku === 'CG-03' ? 0.54 : dish.sku === 'BB-02' ? 0.54 : 0.36)); return { dish, units, revenue, cogs, profit: revenue - cogs, margin: Math.round((revenue - cogs) / revenue * 100) } })
  const revenue = rows.reduce((sum, row) => sum + row.revenue, 0)
  const cost = rows.reduce((sum, row) => sum + row.cogs, 0)
  const grossProfit = revenue - cost
  const margin = Math.round(grossProfit / revenue * 100)
  const fmt = (value: number) => `₫${(value / 1e6).toFixed(1)}M`
  const tier = (value: number) => value >= 60 ? { en: 'Excellent', vi: 'Xuất sắc', tone: 'green' } : value >= 50 ? { en: 'Healthy', vi: 'Tốt', tone: 'blue' } : { en: 'Review', vi: 'Cần rà soát', tone: 'orange' }
  return <ScreenFrame locale={locale} title={copy(locale, 'Profitability Analysis', 'Phân tích lợi nhuận')} subtitle={copy(locale, 'Menu-level revenue, recipe cost, and gross margin for the selected horizon.', 'Doanh thu thực đơn, giá vốn công thức và biên lợi nhuận gộp theo kỳ đã chọn.')}>
    <View style={styles.statGrid}><Stat label={copy(locale, 'Revenue', 'Doanh thu')} value={fmt(revenue)} detail={copy(locale, 'Across all 8 dishes', 'Tổng hợp 8 món')} /><Stat label={copy(locale, 'COGS', 'Giá vốn')} value={fmt(cost)} detail={copy(locale, 'Estimated recipe cost', 'Giá vốn theo công thức')} /><Stat label={copy(locale, 'Gross profit', 'Lợi nhuận gộp')} value={fmt(grossProfit)} detail={copy(locale, 'Revenue less COGS', 'Doanh thu trừ giá vốn')} tone="green" /><Stat label={copy(locale, 'Average margin', 'Biên lợi nhuận trung bình')} value={`${margin}%`} detail={copy(locale, 'Selected forecast period', 'Kỳ dự báo đã chọn')} tone="green" /></View>
    <Panel title={copy(locale, 'Dish-level profitability', 'Lợi nhuận theo món')} description={copy(locale, 'Gross margin is calculated using each dish price and estimated recipe cost.', 'Biên lợi nhuận gộp được tính theo giá bán và giá vốn công thức từng món.')}>
      <View style={styles.tableHead}><Text style={[styles.th, { flex: 2 }]}>{copy(locale, 'DISH', 'MÓN')}</Text><Text style={[styles.th, { flex: 1.2, textAlign: 'right' }]}>{copy(locale, 'REVENUE', 'DOANH THU')}</Text><Text style={[styles.th, { flex: 1, textAlign: 'right' }]}>{copy(locale, 'COGS', 'GIÁ VỐN')}</Text><Text style={[styles.th, { flex: 0.9, textAlign: 'right' }]}>{copy(locale, 'GROSS MARGIN', 'BIÊN LỢI NHUẬN')}</Text><Text style={[styles.th, { flex: 1.1, textAlign: 'center' }]}>{copy(locale, 'STATUS', 'TRẠNG THÁI')}</Text></View>
      {rows.map((row) => { const rank = tier(row.margin); const hovered = hoveredRow === row.dish.sku; return <View key={row.dish.sku} onMouseEnter={() => setHoveredRow(row.dish.sku)} onMouseLeave={() => setHoveredRow(null)} style={[styles.tableRow, { minHeight: 49, paddingHorizontal: 7, backgroundColor: hovered ? '#FFF7ED' : '#FFFFFF', borderColor: hovered ? '#FF6B00' : '#F1F2F4', borderWidth: hovered ? 1 : 0, borderBottomWidth: 1, borderRadius: 8, transform: [{ scale: hovered ? 1.005 : 1 }] }]}><View style={{ flex: 2, minWidth: 0 }}><Text numberOfLines={1} style={[styles.td, styles.bold]}>{menuDishTranslations[locale][row.dish.sku]}</Text><Text style={styles.muted}>{row.dish.sku} · {row.units.toLocaleString()} {copy(locale, 'portions', 'phần')}</Text></View><Text style={[styles.td, { flex: 1.2, textAlign: 'right' }]}>{fmt(row.revenue)}</Text><Text style={[styles.td, { flex: 1, textAlign: 'right' }]}>{fmt(row.cogs)}</Text><Text style={[styles.td, styles.bold, { flex: 0.9, textAlign: 'right' }]}>{row.margin}%</Text><View style={{ flex: 1.1, alignItems: 'center' }}><Tag tone={rank.tone as any}>{locale === 'VI' ? rank.vi : rank.en}</Tag></View></View> })}
    </Panel>
  </ScreenFrame>
}
