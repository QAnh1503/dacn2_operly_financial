// @ts-nocheck
'use client'

import { useMemo, useState } from 'react'
import { ActivityIndicator, Modal, Pressable, ScrollView, StyleSheet, Text, TextInput, View, useWindowDimensions } from 'react-native'
import { useQuery } from '@tanstack/react-query'
import { ChevronRight, X } from 'lucide-react-native'
import { type Locale } from '../../../i18n/translations'
import { analyticsService, type DemandForecastItem } from '@/services/modules/analyticsService'
import { cardShadow, copy, Panel, ScreenFrame, Stat, styles, Tag } from './shared'

type ForecastHorizon = 0 | 1 | 2

const HORIZON_DAYS: Record<ForecastHorizon, number> = {
  0: 1,  // Daily
  1: 7,  // Weekly
  2: 30, // Monthly
}

const number = (value: number) => Number(value || 0).toLocaleString('en-US', { maximumFractionDigits: 1 })
const money = (value: number) =>
  `$${Number(value || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`

function DetailDrawer({
  dish,
  locale,
  onClose,
}: {
  dish: DemandForecastItem
  locale: Locale
  onClose: () => void
}) {
  const h = dish.history30 ?? []
  const weekBuckets = [
    h.slice(0, 7).reduce((a, b) => a + b, 0),
    h.slice(7, 14).reduce((a, b) => a + b, 0),
    h.slice(14, 21).reduce((a, b) => a + b, 0),
    h.slice(21, 30).reduce((a, b) => a + b, 0),
  ]
  const maxBucket = Math.max(1, ...weekBuckets, dish.totalPredictedDemand)

  return (
    <Modal visible transparent animationType="fade" onRequestClose={onClose}>
      <View style={drawer.overlay}>
        <Pressable accessibilityLabel={copy(locale, 'Close dish details', 'Đóng chi tiết món')} onPress={onClose} style={drawer.backdrop} />
        <ScrollView style={[drawer.panel, cardShadow('#0F0F12', 0.12, 36, 0, 10)]} contentContainerStyle={{ gap: 12, paddingBottom: 24 }}>
          <View style={drawer.header}>
            <View style={{ flex: 1 }}>
              <Text style={drawer.eyebrow}>
                {dish.category} · {copy(locale, 'XGBOOST FORECAST DETAIL', 'CHI TIẾT DỰ BÁO XGBOOST')}
              </Text>
              <Text style={drawer.title}>{dish.name}</Text>
              <Text style={drawer.headline}>
                {copy(locale, 'Forecast', 'Dự báo')}: {number(dish.totalPredictedDemand)} {copy(locale, 'portions', 'phần')}
              </Text>
            </View>
            <Pressable accessibilityLabel={copy(locale, 'Close', 'Đóng')} onPress={onClose} style={drawer.close}>
              <X size={18} color="#596170" />
            </Pressable>
          </View>

          <Panel
            title={copy(locale, '30-day historical demand (by week)', 'Lịch sử nhu cầu 30 ngày (theo tuần)')}
            description={copy(locale, 'Actual units served from PostgreSQL.', 'Số phần thực tế đã phục vụ từ PostgreSQL.')}
          >
            {weekBuckets.map((value, index) => (
              <View key={index} style={drawer.barRow}>
                <Text style={drawer.barLabel}>
                  {[copy(locale, 'Week 1', 'Tuần 1'), copy(locale, 'Week 2', 'Tuần 2'), copy(locale, 'Week 3', 'Tuần 3'), copy(locale, 'Week 4', 'Tuần 4')][index]}
                </Text>
                <View style={drawer.track}>
                  <View
                    style={[
                      drawer.fill,
                      { width: `${Math.max(6, (value / maxBucket) * 100)}%` as any, backgroundColor: '#CBD2DA' },
                    ]}
                  />
                </View>
                <Text style={drawer.value}>{number(value)}</Text>
              </View>
            ))}
          </Panel>

          <Panel title={copy(locale, 'Daily XGBoost Breakdown', 'Chi tiết dự báo từng ngày')}>
            {(dish.daily ?? []).slice(0, 14).map((d) => (
              <View key={d.date} style={drawer.barRow}>
                <Text style={drawer.barLabel}>{d.date}</Text>
                <View style={drawer.track}>
                  <View
                    style={[
                      drawer.fill,
                      {
                        width: `${Math.max(6, (Number(d.predicted_demand) / Math.max(1, ...dish.daily.map((x) => Number(x.predicted_demand)))) * 100)}%` as any,
                        backgroundColor: '#FF6B00',
                      },
                    ]}
                  />
                </View>
                <Text style={drawer.value}>{number(d.predicted_demand)}</Text>
              </View>
            ))}
          </Panel>
        </ScrollView>
      </View>
    </Modal>
  )
}

export function DemandForecastingScreen({ locale, horizon = 0 }: { locale: Locale; horizon?: ForecastHorizon }) {
  const todayIso = useMemo(() => new Date().toISOString().slice(0, 10), [])
  const [startDate, setStartDate] = useState('2026-01-01')
  const [draftDate, setDraftDate] = useState('2026-01-01')
  const [selected, setSelected] = useState<DemandForecastItem | null>(null)
  const [hovered, setHovered] = useState<string | null>(null)
  const compact = useWindowDimensions().width <= 620

  const horizonDays = HORIZON_DAYS[horizon] ?? 1

  const demandQuery = useQuery({
    queryKey: ['ai', 'demand-forecast', startDate, horizonDays],
    queryFn: () => analyticsService.getDemandForecast(startDate, horizonDays),
  })

  const items = demandQuery.data?.items ?? []
  const totalUnits = useMemo(
    () => items.reduce((sum, item) => sum + Number(item.totalPredictedDemand || 0), 0),
    [items],
  )
  const totalRevenue = useMemo(
    () => items.reduce((sum, item) => sum + Number(item.expectedRevenue || 0), 0),
    [items],
  )

  const periodLabel =
    horizon === 0
      ? copy(locale, 'Daily (1 Day)', 'Theo ngày (1 ngày)')
      : horizon === 1
        ? copy(locale, 'Weekly (7 Days)', 'Theo tuần (7 ngày)')
        : copy(locale, 'Monthly (30 Days)', 'Theo tháng (30 ngày)')

  const applyDate = () => {
    if (/^\d{4}-\d{2}-\d{2}$/.test(draftDate.trim())) {
      setStartDate(draftDate.trim())
    }
  }

  return (
    <ScreenFrame
      locale={locale}
      title={copy(locale, 'Demand Forecasting', 'Dự báo nhu cầu')}
      subtitle={copy(
        locale,
        'Real XGBoost dish-level demand projections from PostgreSQL history',
        'Dự báo nhu cầu từng món ăn bằng XGBoost từ dữ liệu lịch sử PostgreSQL',
      )}
    >
      <Panel
        title={copy(locale, 'Forecast Start Date', 'Ngày bắt đầu dự báo')}
        description={copy(
          locale,
          `Mode: ${periodLabel} · Start Date: ${startDate}`,
          `Chế độ: ${periodLabel} · Ngày bắt đầu: ${startDate}`,
        )}
      >
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8 }}>
          <TextInput value={draftDate} onChangeText={setDraftDate} placeholder="YYYY-MM-DD" style={mobile.dateInput} />
          <Pressable onPress={applyDate} style={mobile.applyBtn}>
            <Text style={mobile.applyBtnText}>{copy(locale, 'Run Forecast', 'Chạy dự báo')}</Text>
          </Pressable>
          <Pressable
            onPress={() => {
              setDraftDate('2026-01-01')
              setStartDate('2026-01-01')
            }}
            style={[mobile.quickBtn, startDate === '2026-01-01' && mobile.quickBtnActive]}
          >
            <Text style={mobile.quickBtnText}>2026-01-01 (Dataset)</Text>
          </Pressable>
          <Pressable
            onPress={() => {
              setDraftDate(todayIso)
              setStartDate(todayIso)
            }}
            style={[mobile.quickBtn, startDate === todayIso && mobile.quickBtnActive]}
          >
            <Text style={mobile.quickBtnText}>{copy(locale, 'Today', 'Hôm nay')} ({todayIso})</Text>
          </Pressable>
        </View>
      </Panel>

      <View style={styles.statGrid}>
        <Stat
          label={copy(locale, 'Forecasted portions', 'Sản lượng dự báo')}
          value={number(totalUnits)}
          detail={periodLabel}
        />
        <Stat
          label={copy(locale, 'Expected revenue', 'Doanh thu dự kiến')}
          value={money(totalRevenue)}
          detail={copy(locale, 'Forecast quantity × menu price', 'Sản lượng dự báo × giá bán')}
        />
        <Stat
          label={copy(locale, 'Menu coverage', 'Phạm vi thực đơn')}
          value={`${items.length} ${copy(locale, 'dishes', 'món')}`}
          detail={copy(locale, 'XGBoost demand model', 'Mô hình nhu cầu XGBoost')}
        />
      </View>

      <Panel
        title={copy(locale, 'Dish Sales Forecast', 'Dự báo doanh số món ăn')}
        description={copy(
          locale,
          'Real-time output from GET /api/v1/ai/demand-forecast.',
          'Kết quả thực tế từ GET /api/v1/ai/demand-forecast.',
        )}
      >
        {demandQuery.isLoading ? (
          <View style={{ padding: 36, alignItems: 'center' }}>
            <ActivityIndicator color="#FF6B00" />
          </View>
        ) : demandQuery.isError ? (
          <View style={mobile.errorBox}>
            <Text style={mobile.errorText}>
              {(demandQuery.error as any)?.response?.data?.message ||
                (demandQuery.error as any)?.message ||
                copy(locale, 'Unable to load demand forecast from ML service.', 'Không thể kết nối dịch vụ dự báo ML.')}
            </Text>
          </View>
        ) : (
          <>
            {!compact && (
              <View style={styles.tableHead}>
                <Text style={[styles.th, { flex: 2 }]}>{copy(locale, 'CATEGORY / DISH NAME', 'DANH MỤC / TÊN MÓN')}</Text>
                <Text style={[styles.th, { flex: 1.3 }]}>{copy(locale, 'FORECAST QTY', 'SL DỰ BÁO')}</Text>
                <Text style={[styles.th, { flex: 1.2 }]}>{copy(locale, 'UNIT PRICE', 'ĐƠN GIÁ')}</Text>
                <Text style={[styles.th, { flex: 1.3, textAlign: 'right' }]}>{copy(locale, 'EXPECTED REVENUE', 'DOANH THU DỰ KIẾN')}</Text>
                <View style={{ width: 18 }} />
              </View>
            )}

            {items.map((dish) => {
              const isHovered = hovered === dish.menuItemId
              return (
                <Pressable
                  key={dish.menuItemId}
                  accessibilityRole="button"
                  onPress={() => setSelected(dish)}
                  onHoverIn={() => setHovered(dish.menuItemId)}
                  onHoverOut={() => setHovered(null)}
                  style={[
                    styles.tableRow,
                    {
                      minHeight: compact ? 88 : 58,
                      flexDirection: compact ? 'column' : 'row',
                      alignItems: compact ? 'stretch' : 'center',
                      gap: compact ? 8 : 5,
                      backgroundColor: isHovered ? '#FFF7ED' : '#FFFFFF',
                      borderColor: isHovered ? '#FF6B00' : '#F1F2F4',
                      borderWidth: isHovered ? 1 : 0,
                      borderBottomWidth: 1,
                      borderRadius: 8,
                      paddingHorizontal: 7,
                    },
                  ]}
                >
                  {compact ? (
                    <>
                      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                        <View style={{ flex: 1 }}>
                          <Text numberOfLines={1} style={[styles.td, styles.bold]}>{dish.name}</Text>
                          <Text style={styles.muted}>{dish.category}</Text>
                        </View>
                        <ChevronRight size={14} color="#A4AAB4" />
                      </View>
                      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                        <Text style={[styles.td, { fontWeight: '800', flex: 0 }]}>{number(dish.totalPredictedDemand)} {copy(locale, 'portions', 'phần')}</Text>
                        <Text style={[styles.td, { fontWeight: '800', flex: 0 }]}>{money(dish.expectedRevenue)}</Text>
                      </View>
                    </>
                  ) : (
                    <>
                      <View style={{ flex: 2 }}>
                        <Text style={[styles.td, styles.bold, { flex: 0 }]}>{dish.name}</Text>
                        <Text style={styles.muted}>{dish.category}</Text>
                      </View>
                      <View style={{ flex: 1.3 }}>
                        <Tag tone="orange">{number(dish.totalPredictedDemand)} {copy(locale, 'portions', 'phần')}</Tag>
                      </View>
                      <Text style={[styles.td, { flex: 1.2 }]}>{money(dish.price)}</Text>
                      <Text style={[styles.td, styles.bold, { flex: 1.3, textAlign: 'right' }]}>{money(dish.expectedRevenue)}</Text>
                      <ChevronRight size={14} color={isHovered ? '#FF6B00' : '#A4AAB4'} />
                    </>
                  )}
                </Pressable>
              )
            })}
          </>
        )}
      </Panel>

      {selected ? <DetailDrawer dish={selected} locale={locale} onClose={() => setSelected(null)} /> : null}
    </ScreenFrame>
  )
}

const mobile = StyleSheet.create({
  dateInput: { height: 36, width: 140, borderWidth: 1, borderColor: '#E5E7EB', borderRadius: 8, paddingHorizontal: 10, fontSize: 12, color: '#111827', backgroundColor: '#FFFFFF' },
  applyBtn: { height: 36, paddingHorizontal: 14, borderRadius: 8, backgroundColor: '#FF6B00', alignItems: 'center', justifyContent: 'center' },
  applyBtnText: { color: '#FFFFFF', fontSize: 11, fontWeight: '700' },
  quickBtn: { height: 36, paddingHorizontal: 11, borderRadius: 8, borderWidth: 1, borderColor: '#E5E7EB', backgroundColor: '#F9FAFB', alignItems: 'center', justifyContent: 'center' },
  quickBtnActive: { borderColor: '#FF6B00', backgroundColor: '#FFF3E8' },
  quickBtnText: { fontSize: 11, fontWeight: '600', color: '#374151' },
  errorBox: { padding: 14, borderRadius: 10, backgroundColor: '#FEF2F2', borderWidth: 1, borderColor: '#FECACA', marginTop: 12 },
  errorText: { color: '#DC2626', fontSize: 11, fontWeight: '600' },
})

const drawer = StyleSheet.create({
  overlay: { flex: 1, alignItems: 'flex-end', backgroundColor: 'rgba(15,15,18,.38)' },
  backdrop: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0 },
  panel: { width: '100%', maxWidth: 460, height: '100%', backgroundColor: '#FFFFFF', padding: 20 },
  header: { flexDirection: 'row', alignItems: 'flex-start', gap: 12, marginBottom: 4 },
  eyebrow: { fontSize: 9, fontWeight: '800', color: '#9298A3', letterSpacing: 0.6 },
  title: { fontSize: 18, fontWeight: '800', color: '#0F0F12', marginTop: 4 },
  headline: { fontSize: 12, fontWeight: '700', color: '#FF6B00', marginTop: 5 },
  close: { width: 32, height: 32, borderRadius: 16, backgroundColor: '#F4F5F6', alignItems: 'center', justifyContent: 'center' },
  barRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 9 },
  barLabel: { width: 84, fontSize: 10, color: '#555D69', fontWeight: '600' },
  track: { flex: 1, height: 8, borderRadius: 5, backgroundColor: '#F0F1F3', overflow: 'hidden' },
  fill: { height: '100%', borderRadius: 5 },
  value: { width: 52, textAlign: 'right', fontSize: 10, fontWeight: '800', color: '#0F0F12' },
})
