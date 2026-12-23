// @ts-nocheck
'use client'

import { useState } from 'react'
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native'
import Svg, { Circle, G, Line, Path, Rect, Text as SvgText } from 'react-native-svg'
import { ArrowDownRight, ArrowUpRight, ChevronRight, CircleAlert, Lightbulb, TrendingUp, UtensilsCrossed } from 'lucide-react-native'
import type { Locale } from '../../../i18n/translations'
import { translations } from '../../../i18n/translations'
import { colors } from '../../../theme/colors'
import { copy, historicalRevenueData, type HistoricalWindow } from './shared'

function RevenueChart({
  locale,
  compact,
  pastWindow,
  onPastWindowChange,
}: {
  locale: Locale
  compact: boolean
  pastWindow: HistoricalWindow
  onPastWindowChange: (window: HistoricalWindow) => void
}) {
  const t = translations[locale]
  const history = historicalRevenueData[pastWindow]
  const historyMaximum = Math.max(...history.actual, ...history.predicted)
  const data = history.labels.map((day, i) => ({ day, actual: history.actual[i], forecast: history.predicted[i] }))
  const xFor = (i: number) => 48 + i * (546 / Math.max(1, data.length - 1))
  const [hoveredDay, setHoveredDay] = useState<number | null>(null)
  const actual = data.map((point, i) => `${i === 0 ? 'M' : 'L'} ${xFor(i)} ${196 - (point.actual / historyMaximum) * 145}`).join(' ')
  const predicted = data.map((point, i) => `${i === 0 ? 'M' : 'L'} ${xFor(i)} ${196 - (point.forecast / historyMaximum) * 145}`).join(' ')

  return (
    <View style={[styles.chartCard, { paddingHorizontal: compact ? 12 : 18 }]}>
      <View style={styles.cardHead}>
        <View style={{ flex: 1 }}>
          <Text style={styles.cardTitle}>{t.chartTitle}</Text>
          <Text style={styles.cardSubtitle}>{t.chartSubtitle}</Text>
        </View>
        <Text style={styles.moreText}>
          {locale === 'VI' ? ({ Yesterday: 'Hôm qua', 'Last Week': 'Tuần trước', 'Last Month': 'Tháng trước' } as const)[pastWindow] : pastWindow}
        </Text>
      </View>

      <View style={styles.pastControls}>
        {(['Yesterday', 'Last Week', 'Last Month'] as const).map((window) => {
          const label = locale === 'VI' ? ({ Yesterday: 'Hôm qua', 'Last Week': 'Tuần trước', 'Last Month': 'Tháng trước' } as const)[window] : window
          const selected = pastWindow === window
          return (
            <Pressable
              key={window}
              accessibilityRole="button"
              accessibilityState={{ selected }}
              onPress={() => onPastWindowChange(window)}
              style={[styles.pastPill, selected ? styles.pastPillSelected : null]}
            >
              <Text style={[styles.pastPillText, selected ? styles.pastPillSelectedText : null]}>{label}</Text>
            </Pressable>
          )
        })}
      </View>

      <View style={styles.chartLegend}>
        <View style={styles.legendItem}>
          <View style={[styles.legendDot, { backgroundColor: '#111827' }]} />
          <Text style={styles.legendText}>{t.actual}</Text>
        </View>
        <View style={styles.legendItem}>
          <View style={[styles.legendDot, { backgroundColor: colors.orange }]} />
          <Text style={styles.legendText}>{t.predicted}</Text>
        </View>
      </View>

      <Svg viewBox="0 0 680 242" width="100%" height={compact ? 185 : 230}>
        {[44, 94, 144, 194].map((y) => (
          <Line key={y} x1={42} y1={y} x2={640} y2={y} stroke="#EEF0F3" strokeWidth={1} strokeDasharray="3 5" />
        ))}
        {[0, 1, 2, 3].map((n) => (
          <SvgText key={n} x={0} y={198 - n * 50} fill="#A0A5AF" fontSize={10}>
            {n === 0 ? '$0' : `$${((historyMaximum * n) / 3).toFixed(0)}M`}
          </SvgText>
        ))}
        <Path d={`${predicted} L ${xFor(data.length - 1)} 196 L ${xFor(0)} 196 Z`} fill="#FF6B00" fillOpacity={0.055} />
        <Path d={actual} fill="none" stroke="#111827" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" />
        <Path d={predicted} fill="none" stroke="#FF6B00" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" strokeDasharray="6 5" />
        {data.map((point, i) => {
          const x = xFor(i)
          const variance = (((point.forecast - point.actual) / point.actual) * 100).toFixed(1)
          const label =
            locale === 'VI'
              ? ({ Mon: 'T2', Tue: 'T3', Wed: 'T4', Thu: 'T5', Fri: 'T6', Sat: 'T7', Sun: 'CN' } as Record<string, string>)[point.day] || point.day
              : point.day
          const active = hoveredDay === i
          const boxX = Math.max(46, Math.min(x - 64, 504))
          const centerX = Math.max(110, Math.min(x, 568))
          return (
            <G key={point.day}>
              <Rect
                x={x - 32}
                y={44}
                width={64}
                height={152}
                fill="transparent"
                onPress={() => setHoveredDay(active ? null : i)}
                {...({ onMouseEnter: () => setHoveredDay(i), onMouseLeave: () => setHoveredDay(null) } as any)}
              />
              <Circle cx={x} cy={196 - (point.actual / historyMaximum) * 145} r={active ? 6 : 3.5} fill="#111827" stroke="#fff" strokeWidth={2} />
              <Circle cx={x} cy={196 - (point.forecast / historyMaximum) * 145} r={active ? 6 : 3.5} fill={colors.orange} stroke="#fff" strokeWidth={2} />
              <SvgText x={x} y={222} fill={active ? colors.orange : '#9298A3'} fontSize={10} textAnchor="middle" fontWeight={active ? '700' : '400'}>
                {label}
              </SvgText>
              {active ? (
                <G>
                  <Rect x={boxX} y={8} width={128} height={58} rx={8} fill="#111827" />
                  <SvgText x={centerX} y={24} fill="#FFFFFF" fontSize={9} textAnchor="middle" fontWeight="700">
                    {point.day} · Actual ${point.actual.toFixed(1)}M
                  </SvgText>
                  <SvgText x={centerX} y={38} fill="#FDBA74" fontSize={9} textAnchor="middle">
                    Forecast ${point.forecast.toFixed(1)}M
                  </SvgText>
                  <SvgText x={centerX} y={52} fill="#D1D5DB" fontSize={8} textAnchor="middle">
                    Variance {Number(variance) >= 0 ? '+' : ''}
                    {variance}%
                  </SvgText>
                </G>
              ) : null}
            </G>
          )
        })}
      </Svg>
    </View>
  )
}

export function OverviewScreen({
  locale,
  horizon,
  compact,
  tablet,
  onViewRecommendations,
}: {
  locale: Locale
  horizon: number
  compact: boolean
  tablet: boolean
  onViewRecommendations: () => void
}) {
  const t = translations[locale]
  const [selectedRecommendation, setSelectedRecommendation] = useState<{ title: string; body: string } | null>(null)
  const [appliedAction, setAppliedAction] = useState('')
  const [hoveredRecommendation, setHoveredRecommendation] = useState<string | null>(null)
  const [hoveredKpi, setHoveredKpi] = useState<string | null>(null)
  const [pastWindow, setPastWindow] = useState<HistoricalWindow>('Last Week')

  const cards = [
    { title: t.revenue, value: ['$11.3M', '$84.1M', '$352.5M'][horizon], change: '+12.8%', note: t.revenueNote, icon: TrendingUp, color: colors.green, up: true },
    { title: t.forecast, value: ['$12.0M', '$85.0M', '$350.0M'][horizon], change: '+9.4%', note: t.forecastNote, icon: ArrowUpRight, color: colors.orange, up: true },
    { title: t.margin, value: ['68.4%', '67.8%', '66.5%'][horizon], change: '+3.2%', note: t.marginNote, icon: UtensilsCrossed, color: colors.green, up: true },
    { title: t.alerts, value: ['03', '04', '06'][horizon], change: t.newAlerts, note: t.alertNote, icon: CircleAlert, color: colors.red, up: false },
  ]
  const recs = [
    { title: t.rec1Title, body: t.rec1Body, tag: t.high, icon: Lightbulb, tone: 'orange' },
    { title: t.rec2Title, body: t.rec2Body, tag: t.medium, icon: CircleAlert, tone: 'red' },
    { title: t.rec3Title, body: t.rec3Body, tag: t.low, icon: TrendingUp, tone: 'green' },
  ]

  return (
    <View style={[styles.page, { paddingHorizontal: compact ? 16 : 36 }]}>
      <View style={[styles.live, { alignSelf: 'flex-end', marginBottom: 14 }]}>
        <View style={styles.liveDot} />
        <Text style={styles.liveText}>{t.updated}</Text>
      </View>

      <View style={[styles.kpiGrid, { gap: compact ? 9 : 13 }]}>
        {cards.map((card, i) => {
          const Icon = card.icon
          const isHovered = hoveredKpi === card.title
          return (
            <Pressable
              key={card.title}
              accessibilityRole="none"
              onHoverIn={() => setHoveredKpi(card.title)}
              onHoverOut={() => setHoveredKpi(null)}
              style={[
                styles.kpi,
                {
                  flexBasis: (tablet ? '48%' : '23%') as any,
                  flexGrow: 1,
                  backgroundColor: isHovered ? '#FFF7ED' : '#FFFFFF',
                  borderColor: isHovered ? '#FF6B00' : '#ECEEF1',
                  transform: [{ scale: isHovered ? 1.01 : 1 }],
                },
              ]}
            >
              <View style={styles.kpiTop}>
                <Text numberOfLines={2} style={styles.kpiTitle}>
                  {card.title}
                </Text>
                <View style={[styles.kpiIcon, { backgroundColor: i === 3 ? '#FEF2F2' : i === 1 ? '#FFF3E9' : '#F0FDF4' }]}>
                  <Icon size={15} color={card.color} strokeWidth={2} />
                </View>
              </View>
              <Text style={styles.kpiValue}>{card.value}</Text>
              <View style={styles.kpiBottom}>
                <View style={[styles.changePill, { backgroundColor: card.up ? '#F0FDF4' : '#FEF2F2' }]}>
                  {card.up ? <ArrowUpRight size={12} color={card.color} /> : <ArrowDownRight size={12} color={card.color} />}
                  <Text style={[styles.changeText, { color: card.color }]}>{card.change}</Text>
                </View>
                <Text numberOfLines={2} style={styles.kpiNote}>
                  {card.note}
                </Text>
              </View>
            </Pressable>
          )
        })}
      </View>

      <RevenueChart locale={locale} compact={compact} pastWindow={pastWindow} onPastWindowChange={setPastWindow} />

      <View style={styles.recsHead}>
        <View>
          <Text style={styles.sectionTitle}>{t.recommendationsTitle}</Text>
          <Text style={styles.sectionSub}>{t.poweredBy}</Text>
        </View>
        <Pressable
          accessibilityRole="button"
          onPress={onViewRecommendations}
          onHoverIn={() => setHoveredRecommendation('all')}
          onHoverOut={() => setHoveredRecommendation(null)}
          style={({ pressed, hovered }: { pressed: boolean; hovered?: boolean }) => [
            styles.seeAll,
            { transform: [{ scale: pressed ? 0.98 : hovered ? 1.03 : 1 }] },
          ]}
        >
          <Text style={styles.seeAllText}>{t.seeAll}</Text>
          <ChevronRight size={14} color={colors.orange} />
        </Pressable>
      </View>

      <View style={[styles.recsGrid, { gap: compact ? 10 : 13 }]}>
        {recs.map((rec) => {
          const isHovered = hoveredRecommendation === rec.title
          return (
            <Pressable
              key={rec.title}
              accessibilityRole="none"
              onHoverIn={() => setHoveredRecommendation(rec.title)}
              onHoverOut={() => setHoveredRecommendation(null)}
              style={[
                styles.recCard,
                {
                  flexBasis: (compact ? '100%' : tablet ? '48%' : '31%') as any,
                  flexGrow: 1,
                  backgroundColor: isHovered ? '#FFF7ED' : '#FFFFFF',
                  borderColor: isHovered ? '#FF6B00' : '#ECEEF1',
                  transform: [{ scale: isHovered ? 1.01 : 1 }],
                },
              ]}
            >
              <View style={styles.recTop}>
                <View
                  style={[
                    styles.recIcon,
                    { backgroundColor: rec.tone === 'orange' ? '#FFF3E9' : rec.tone === 'red' ? '#FEF2F2' : '#F0FDF4' },
                  ]}
                >
                  <rec.icon size={16} color={rec.tone === 'orange' ? colors.orange : rec.tone === 'red' ? colors.red : colors.green} />
                </View>
                <Text style={[styles.recTag, { color: rec.tone === 'orange' ? colors.orange : rec.tone === 'red' ? colors.red : colors.green }]}>
                  {rec.tag}
                </Text>
              </View>
              <Text style={styles.recTitle}>{rec.title}</Text>
              <Text style={styles.recBody}>{rec.body}</Text>
              <Pressable
                accessibilityRole="button"
                onPress={() => {
                  setSelectedRecommendation({ title: rec.title, body: rec.body })
                  setAppliedAction('')
                }}
                style={({ pressed, hovered }: { pressed: boolean; hovered?: boolean }) => [
                  styles.actionLink,
                  { transform: [{ scale: pressed ? 0.98 : hovered ? 1.03 : 1 }], opacity: hovered ? 0.82 : 1 },
                ]}
              >
                <Text style={styles.actionText}>{t.takeAction}</Text>
                <ChevronRight size={13} color={colors.orange} />
              </Pressable>
            </Pressable>
          )
        })}
      </View>

      {appliedAction ? (
        <View
          accessibilityRole="status"
          style={{
            marginTop: 14,
            padding: 12,
            borderRadius: 10,
            borderWidth: 1,
            borderColor: '#BBF7D0',
            backgroundColor: '#F0FDF4',
          }}
        >
          <Text style={{ color: '#15803D', fontSize: 10, fontWeight: '700' }}>{appliedAction}</Text>
        </View>
      ) : null}

      <Modal visible={Boolean(selectedRecommendation)} transparent animationType="fade" onRequestClose={() => setSelectedRecommendation(null)}>
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 18, backgroundColor: 'rgba(15,15,18,.4)' }}>
          <Pressable accessibilityLabel="Close action details" onPress={() => setSelectedRecommendation(null)} style={{ position: 'absolute', top: 0, right: 0, bottom: 0, left: 0 }} />
          <View style={{ width: '100%', maxWidth: 440, padding: 20, borderRadius: 16, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#ECEEF1' }}>
            <Text accessibilityRole="header" style={styles.sectionTitle}>
              {selectedRecommendation?.title}
            </Text>
            <Text style={[styles.recBody, { marginTop: 10, minHeight: 0 }]}>{selectedRecommendation?.body}</Text>
            <View style={{ flexDirection: 'row', justifyContent: 'flex-end', gap: 9, marginTop: 20 }}>
              <Pressable
                accessibilityRole="button"
                onPress={() => setSelectedRecommendation(null)}
                style={({ hovered }: { hovered?: boolean }) => [
                  { paddingHorizontal: 13, paddingVertical: 10, borderRadius: 8, borderWidth: 1, borderColor: '#E5E7EB' },
                  { backgroundColor: hovered ? '#F3F4F6' : '#FFFFFF' },
                ]}
              >
                <Text style={{ fontSize: 10, fontWeight: '700', color: '#596170' }}>{copy(locale, 'Cancel', 'Hủy')}</Text>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                onPress={() => {
                  setAppliedAction(copy(locale, 'Recommendation applied successfully.', 'Đã áp dụng đề xuất thành công.'))
                  setSelectedRecommendation(null)
                }}
                style={({ pressed, hovered }: { pressed: boolean; hovered?: boolean }) => [
                  { paddingHorizontal: 14, paddingVertical: 10, borderRadius: 8, backgroundColor: hovered ? '#E85F00' : '#FF6B00', transform: [{ scale: pressed ? 0.98 : 1 }] },
                ]}
              >
                <Text style={{ fontSize: 10, fontWeight: '800', color: '#FFFFFF' }}>{copy(locale, 'Apply Now', 'Áp dụng ngay')}</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  )
}

const styles = StyleSheet.create({
  page: { paddingHorizontal: 36, paddingTop: 27, paddingBottom: 44, maxWidth: 1420, alignSelf: 'center', width: '100%' },
  live: { flexDirection: 'row', alignItems: 'center', gap: 7 },
  liveDot: { width: 6, height: 6, borderRadius: 5, backgroundColor: colors.green },
  liveText: { fontSize: 10, color: '#868C97' },
  kpiGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 13 },
  kpi: { padding: 17, borderWidth: 1, borderColor: '#ECEEF1', borderRadius: 16, backgroundColor: '#fff', minHeight: 126 },
  kpiTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 6 },
  kpiTitle: { fontSize: 10, color: '#707784', fontWeight: '500', flex: 1 },
  kpiIcon: { height: 29, width: 29, borderRadius: 9, alignItems: 'center', justifyContent: 'center' },
  kpiValue: { fontSize: 24, fontWeight: '700', letterSpacing: -0.7, color: colors.text, marginTop: 10 },
  kpiBottom: { flexDirection: 'row', alignItems: 'center', gap: 7, marginTop: 7 },
  changePill: { height: 19, paddingHorizontal: 5, borderRadius: 5, flexDirection: 'row', alignItems: 'center', gap: 2 },
  changeText: { fontSize: 9, fontWeight: '700' },
  kpiNote: { fontSize: 9, color: '#9CA1AB', flex: 1 },
  chartCard: { marginTop: 17, borderWidth: 1, borderColor: '#ECEEF1', borderRadius: 15, paddingHorizontal: 18, paddingTop: 17, paddingBottom: 8, backgroundColor: '#fff' },
  cardHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  cardTitle: { fontSize: 13, fontWeight: '700', color: colors.text },
  cardSubtitle: { fontSize: 10, color: '#959AA5', marginTop: 4 },
  moreText: { fontSize: 9, color: '#6B7280' },
  pastControls: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 6, marginTop: 10 },
  pastPill: { paddingHorizontal: 11, paddingVertical: 7, borderRadius: 15, backgroundColor: '#F4F5F7' },
  pastPillText: { fontSize: 9, color: '#666E79' },
  pastPillSelected: { backgroundColor: '#FFF2E8' },
  pastPillSelectedText: { color: '#D95D00', fontWeight: '700' },
  chartLegend: { flexDirection: 'row', gap: 16, marginTop: 11 },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  legendDot: { width: 7, height: 7, borderRadius: 5 },
  legendText: { fontSize: 9, color: '#7D8490' },
  recsHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 24, marginBottom: 12 },
  sectionTitle: { fontSize: 14, fontWeight: '700', color: colors.text },
  sectionSub: { fontSize: 10, color: '#969BA6', marginTop: 4 },
  seeAll: { flexDirection: 'row', alignItems: 'center', gap: 2 },
  seeAllText: { fontSize: 10, fontWeight: '600', color: colors.orange },
  recsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 13 },
  recCard: { borderWidth: 1, borderColor: '#ECEEF1', borderRadius: 14, padding: 15, backgroundColor: '#fff' },
  recTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 11 },
  recIcon: { width: 30, height: 30, borderRadius: 9, alignItems: 'center', justifyContent: 'center' },
  recTag: { fontSize: 8, fontWeight: '700', letterSpacing: 0.5 },
  recTitle: { fontSize: 11, fontWeight: '700', color: colors.text, marginBottom: 5 },
  recBody: { fontSize: 10, lineHeight: 15, color: '#7D8490', minHeight: 31 },
  actionLink: { flexDirection: 'row', alignItems: 'center', gap: 2, marginTop: 12 },
  actionText: { fontSize: 9, fontWeight: '700', color: colors.orange },
})