// @ts-nocheck
'use client'

import { useMemo, useState } from 'react'
import { ActivityIndicator, Modal, Pressable, ScrollView, StyleSheet, Text, TextInput, View, useWindowDimensions } from 'react-native'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { ChevronRight, X } from 'lucide-react-native'
import { type Locale } from '../../../i18n/translations'
import { analyticsService } from '@/services/modules/analyticsService'
import { inventoryService } from '@/services/modules/inventoryService'
import { cardShadow, copy, Panel, ScreenFrame, Stat, styles, Tag } from './shared'

type ForecastHorizon = 0 | 1 | 2

const HORIZON_CONFIG: Record<ForecastHorizon, { days: number; period: 'daily' | 'weekly' | 'monthly' }> = {
  0: { days: 1, period: 'daily' },
  1: { days: 7, period: 'weekly' },
  2: { days: 30, period: 'monthly' },
}

export function InventoryOptimizationScreen({ locale, horizon = 0 }: { locale: Locale; horizon?: ForecastHorizon }) {
  const queryClient = useQueryClient()
  const compact = useWindowDimensions().width <= 620
  const todayIso = useMemo(() => new Date().toISOString().slice(0, 10), [])
  const [startDate, setStartDate] = useState('2026-01-01')
  const [draftDate, setDraftDate] = useState('2026-01-01')
  const [alertsOpen, setAlertsOpen] = useState(false)
  const [confirmation, setConfirmation] = useState('')
  const [hoveredIngredient, setHoveredIngredient] = useState<string | null>(null)

  const cfg = HORIZON_CONFIG[horizon] ?? HORIZON_CONFIG[0]

  const forecastQuery = useQuery({
    queryKey: ['ai', 'ingredient-forecast', startDate, cfg.days, cfg.period],
    queryFn: () => analyticsService.getIngredientForecast(startDate, cfg.days, cfg.period),
  })

  const ingredients = forecastQuery.data?.ingredients ?? []
  const shortages = useMemo(() => ingredients.filter((item) => item.alert), [ingredients])
  const totalRequiredKg = useMemo(
    () => ingredients.reduce((sum, item) => sum + Number(item.total_required || 0), 0),
    [ingredients],
  )

  const createRestockMutation = useMutation({
    mutationFn: async () => {
      const details = shortages.map((item) => ({
        inventoryItemId: item.ingredientId,
        quantity: Number(Math.max(1, item.min_alert_threshold + item.total_required - item.current_stock).toFixed(2)),
        unitPrice: 1,
      }))
      if (!details.length) return null
      return inventoryService.createReceipt({
        supplierName: 'AI Restock Suggestion',
        details,
      })
    },
    onSuccess: (res) => {
      if (res) {
        setConfirmation(
          copy(
            locale,
            `Purchase receipt ${res.receiptCode} created in Inventory`,
            `Đã tạo phiếu nhập kho ${res.receiptCode}`,
          ),
        )
        void queryClient.invalidateQueries({ queryKey: ['ai', 'ingredient-forecast'] })
        void queryClient.invalidateQueries({ queryKey: ['manager', 'inventory-items'] })
      }
      setAlertsOpen(false)
    },
  })

  const fmt = (quantity: number) => `${Number(quantity || 0).toLocaleString('en-US', { maximumFractionDigits: 2 })}`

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
      title={copy(locale, 'Inventory Optimization', 'Dự báo & tối ưu nguyên liệu')}
      subtitle={copy(
        locale,
        'Real-time BOM ingredient demand from XGBoost dish forecasts & PostgreSQL stock',
        'Dự báo nhu cầu nguyên liệu từ mô hình XGBoost và tồn kho thực tế trong PostgreSQL',
      )}
    >
      {confirmation ? (
        <View accessibilityRole="status" style={ui.confirmBox}>
          <Text style={ui.confirmTitle}>{confirmation}</Text>
        </View>
      ) : null}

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
          label={copy(locale, 'Total forecasted need', 'Tổng nhu cầu nguyên liệu')}
          value={`${fmt(totalRequiredKg)} kg`}
          detail={periodLabel}
        />
        <Stat
          label={copy(locale, 'Tracked ingredients', 'Nguyên liệu theo dõi')}
          value={`${ingredients.length}`}
          detail={copy(locale, 'Calculated from BOM recipes', 'Tính từ định mức công thức')}
        />
        <Pressable
          accessibilityRole="button"
          onPress={() => setAlertsOpen(true)}
          style={({ pressed, hovered }: { pressed: boolean; hovered?: boolean }) => [
            styles.stat,
            {
              borderColor: hovered ? '#FF6B00' : '#ECEEF1',
              backgroundColor: hovered ? '#FFF3E8' : '#FFFFFF',
              transform: [{ scale: pressed ? 0.98 : hovered ? 1.01 : 1 }],
            },
          ]}
        >
          <View style={styles.alertTop}>
            <Text style={styles.statLabel}>{copy(locale, 'Restock Alerts', 'Cảnh báo nhập hàng')}</Text>
            <ChevronRight size={14} color="#FF6B00" />
          </View>
          <Text style={[styles.statValue, { color: shortages.length ? '#DC2626' : '#16A34A' }]}>
            {shortages.length} {copy(locale, 'items', 'mặt hàng')}
          </Text>
          <Text style={styles.statDetail}>{copy(locale, 'View details', 'Xem chi tiết')}</Text>
        </Pressable>
      </View>

      <Panel
        title={copy(locale, 'Ingredient Demand Forecast', 'Dự báo nhu cầu nguyên liệu')}
        description={copy(
          locale,
          'Real-time output from GET /api/v1/ai/ingredient-forecast.',
          'Kết quả thực tế từ GET /api/v1/ai/ingredient-forecast.',
        )}
      >
        {forecastQuery.isLoading ? (
          <View style={{ padding: 36, alignItems: 'center' }}>
            <ActivityIndicator color="#FF6B00" />
          </View>
        ) : forecastQuery.isError ? (
          <View style={mobile.errorBox}>
            <Text style={mobile.errorText}>
              {(forecastQuery.error as any)?.response?.data?.message ||
                (forecastQuery.error as any)?.message ||
                copy(locale, 'Unable to load ingredient forecast from ML service.', 'Không thể kết nối dịch vụ dự báo nguyên liệu.')}
            </Text>
          </View>
        ) : (
          <>
            {!compact && (
              <View style={styles.tableHead}>
                <Text style={[styles.th, { flex: 1.8 }]}>{copy(locale, 'INGREDIENT', 'NGUYÊN LIỆU')}</Text>
                <Text style={[styles.th, { flex: 1.3 }]}>{copy(locale, 'FORECAST NEED', 'NHU CẦU DỰ BÁO')}</Text>
                <Text style={[styles.th, { flex: 1.3 }]}>{copy(locale, 'CURRENT STOCK', 'TỒN HIỆN TẠI')}</Text>
                <Text style={[styles.th, { flex: 1.3 }]}>{copy(locale, 'PROJECTED STOCK', 'TỒN DỰ KIẾN')}</Text>
                <View style={{ flex: 1.1, alignItems: 'center' }}>
                  <Text style={[styles.th, { flex: 0, textAlign: 'center' }]}>{copy(locale, 'STATUS', 'TRẠNG THÁI')}</Text>
                </View>
              </View>
            )}

            {ingredients.map((item) => {
              const isHovered = hoveredIngredient === item.ingredientId
              const restockQty = Math.max(0, item.min_alert_threshold + item.total_required - item.current_stock)
              return (
                <Pressable
                  key={item.ingredientId}
                  onHoverIn={() => setHoveredIngredient(item.ingredientId)}
                  onHoverOut={() => setHoveredIngredient(null)}
                  style={[
                    styles.tableRow,
                    {
                      minHeight: compact ? 88 : 50,
                      flexDirection: compact ? 'column' : 'row',
                      alignItems: compact ? 'stretch' : 'center',
                      gap: compact ? 8 : 5,
                      paddingHorizontal: 7,
                      backgroundColor: isHovered ? '#FFF7ED' : '#FFFFFF',
                      borderColor: isHovered ? '#FF6B00' : '#F1F2F4',
                      borderWidth: isHovered ? 1 : 0,
                      borderBottomWidth: 1,
                      borderRadius: 8,
                    },
                  ]}
                >
                  {compact ? (
                    <>
                      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                        <Text style={[styles.td, styles.bold, { flex: 1 }]}>{item.ingredient}</Text>
                        <Tag tone={item.alert ? 'red' : 'green'}>
                          {item.alert ? copy(locale, 'Below ROP', 'Cần nhập') : copy(locale, 'Healthy', 'Đủ hàng')}
                        </Tag>
                      </View>
                      <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 8 }}>
                        <View>
                          <Text style={mobile.label}>{copy(locale, 'NEED', 'NHU CẦU')}</Text>
                          <Text style={mobile.value}>{fmt(item.total_required)} {item.unit}</Text>
                        </View>
                        <View>
                          <Text style={mobile.label}>{copy(locale, 'CURRENT', 'HIỆN TẠI')}</Text>
                          <Text style={mobile.value}>{fmt(item.current_stock)} {item.unit}</Text>
                        </View>
                        <View>
                          <Text style={mobile.label}>{copy(locale, 'PROJECTED', 'DỰ KIẾN')}</Text>
                          <Text style={mobile.value}>{fmt(item.projected_stock)} {item.unit}</Text>
                        </View>
                      </View>
                    </>
                  ) : (
                    <>
                      <Text style={[styles.td, styles.bold, { flex: 1.8 }]}>{item.ingredient}</Text>
                      <Text style={[styles.td, { flex: 1.3 }]}>{fmt(item.total_required)} {item.unit}</Text>
                      <Text style={[styles.td, { flex: 1.3 }]}>{fmt(item.current_stock)} {item.unit}</Text>
                      <Text style={[styles.td, { flex: 1.3, color: item.alert ? '#DC2626' : '#16A34A', fontWeight: '700' }]}>
                        {fmt(item.projected_stock)} {item.unit}
                      </Text>
                      <View style={{ flex: 1.1, alignItems: 'center' }}>
                        <Tag tone={item.alert ? 'red' : 'green'}>
                          {item.alert
                            ? `${copy(locale, 'Restock', 'Nhập')} +${fmt(restockQty)}`
                            : copy(locale, 'Healthy', 'Đủ hàng')}
                        </Tag>
                      </View>
                    </>
                  )}
                </Pressable>
              )
            })}
          </>
        )}
      </Panel>

      <Modal visible={alertsOpen} transparent animationType="fade" onRequestClose={() => setAlertsOpen(false)}>
        <View style={modal.overlay}>
          <Pressable onPress={() => setAlertsOpen(false)} style={modal.backdrop} />
          <ScrollView style={[modal.card, cardShadow('#0F0F12', 0.18, 60, 20, 12)]}>
            <View style={modal.heading}>
              <View style={{ flex: 1 }}>
                <Text style={modal.title}>{copy(locale, 'Restock shortage breakdown', 'Chi tiết nguyên liệu cần nhập')}</Text>
                <Text style={modal.subtitle}>
                  {copy(locale, 'Ingredients projected below minimum alert threshold.', 'Nguyên liệu dự kiến xuống dưới ngưỡng tối thiểu.')}
                </Text>
              </View>
              <Pressable onPress={() => setAlertsOpen(false)}><X size={19} color="#68707D" /></Pressable>
            </View>
            {shortages.length ? (
              shortages.map((item) => {
                const needQty = Math.max(0, item.min_alert_threshold + item.total_required - item.current_stock)
                return (
                  <View key={item.ingredientId} style={modal.line}>
                    <View style={{ flex: 1 }}>
                      <Text style={modal.ingredient}>{item.ingredient}</Text>
                      <Text style={modal.detail}>
                        {copy(locale, 'Current', 'Hiện có')}: {fmt(item.current_stock)} {item.unit} · {copy(locale, 'Need', 'Cần')}: {fmt(item.total_required)} {item.unit}
                      </Text>
                    </View>
                    <Tag tone="red">+{fmt(needQty)} {item.unit}</Tag>
                  </View>
                )
              })
            ) : (
              <Text style={modal.detail}>{copy(locale, 'All ingredients are sufficient for this horizon.', 'Tất cả nguyên liệu đều đủ cho kỳ dự báo này.')}</Text>
            )}
            {shortages.length ? (
              <Pressable
                onPress={() => createRestockMutation.mutate()}
                disabled={createRestockMutation.isPending}
                style={[modal.action, { backgroundColor: '#FF6B00' }]}
              >
                <Text style={modal.actionText}>{copy(locale, 'Create Stock Receipt', 'Tạo phiếu nhập kho')}</Text>
              </Pressable>
            ) : null}
          </ScrollView>
        </View>
      </Modal>
    </ScreenFrame>
  )
}

const ui = StyleSheet.create({
  confirmBox: { marginBottom: 14, padding: 13, borderRadius: 10, borderWidth: 1, borderColor: '#BBF7D0', backgroundColor: '#F0FDF4' },
  confirmTitle: { color: '#15803D', fontSize: 11, fontWeight: '800' },
})

const mobile = StyleSheet.create({
  dateInput: { height: 36, width: 140, borderWidth: 1, borderColor: '#E5E7EB', borderRadius: 8, paddingHorizontal: 10, fontSize: 12, color: '#111827', backgroundColor: '#FFFFFF' },
  applyBtn: { height: 36, paddingHorizontal: 14, borderRadius: 8, backgroundColor: '#FF6B00', alignItems: 'center', justifyContent: 'center' },
  applyBtnText: { color: '#FFFFFF', fontSize: 11, fontWeight: '700' },
  quickBtn: { height: 36, paddingHorizontal: 11, borderRadius: 8, borderWidth: 1, borderColor: '#E5E7EB', backgroundColor: '#F9FAFB', alignItems: 'center', justifyContent: 'center' },
  quickBtnActive: { borderColor: '#FF6B00', backgroundColor: '#FFF3E8' },
  quickBtnText: { fontSize: 11, fontWeight: '600', color: '#374151' },
  errorBox: { padding: 14, borderRadius: 10, backgroundColor: '#FEF2F2', borderWidth: 1, borderColor: '#FECACA', marginTop: 12 },
  errorText: { color: '#DC2626', fontSize: 11, fontWeight: '600' },
  label: { fontSize: 8, fontWeight: '800', color: '#9298A3' },
  value: { fontSize: 11, fontWeight: '700', color: '#252A32', marginTop: 4 },
})

const modal = StyleSheet.create({
  overlay: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 16, backgroundColor: 'rgba(15,15,18,.4)' },
  backdrop: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0 },
  card: { width: '100%', maxWidth: 520, maxHeight: '90%', padding: 20, borderRadius: 16, backgroundColor: '#FFFFFF' },
  heading: { flexDirection: 'row', alignItems: 'flex-start', marginBottom: 14 },
  title: { fontSize: 16, fontWeight: '800', color: '#0F0F12' },
  subtitle: { fontSize: 10, color: '#858B96', marginTop: 5 },
  line: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12, borderTopWidth: 1, borderColor: '#F0F1F3' },
  ingredient: { fontSize: 12, fontWeight: '700', color: '#20242B' },
  detail: { fontSize: 10, color: '#747B87', marginTop: 4 },
  action: { minHeight: 42, borderRadius: 10, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 12, marginTop: 16 },
  actionText: { fontSize: 11, fontWeight: '800', color: '#FFFFFF' },
})
