// @ts-nocheck
'use client'

import { useMemo, useState } from 'react'
import { ChevronRight, X } from 'lucide-react-native'
import { Modal, Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native'
import { ingredientTranslations, type Locale } from '../../../i18n/translations'
import { aggregateIngredients, forecastQuantity, menuDishes, type ForecastHorizon } from '../../../data/menuForecast'
import { cardShadow, copy, Panel, ScreenFrame, Stat, styles, Tag } from './shared'

const stockLevels: Record<string, { current: number; rop: number; unit: string }> = {
  Beef: { current: 34, rop: 48, unit: 'kg' },
  'Rice noodles': { current: 42, rop: 40, unit: 'kg' },
  'Fresh herbs': { current: 6, rop: 5, unit: 'kg' },
  Chicken: { current: 22, rop: 30, unit: 'kg' },
  'Jasmine rice': { current: 82, rop: 25, unit: 'kg' },
  Shrimp: { current: 9, rop: 8, unit: 'kg' },
  Pork: { current: 18, rop: 16, unit: 'kg' },
  Seafood: { current: 15, rop: 18, unit: 'kg' },
  'Fish sauce': { current: 16, rop: 8, unit: 'L' },
  Tea: { current: 4, rop: 3, unit: 'kg' },
  Peach: { current: 12, rop: 8, unit: 'kg' },
  Lemongrass: { current: 3, rop: 2, unit: 'kg' },
}

export function InventoryOptimizationScreen({ locale, horizon = 0 }: { locale: Locale; horizon?: ForecastHorizon }) {
  const [filter, setFilter] = useState('All dishes')
  const compact = useWindowDimensions().width <= 620
  const ropScale = [1, 7, 30][horizon]
  const [alertsOpen, setAlertsOpen] = useState(false)
  const [orderCreated, setOrderCreated] = useState(false)
  const [confirmation, setConfirmation] = useState('')
  const [hoveredIngredient, setHoveredIngredient] = useState<string | null>(null)

  const ingredients = useMemo(() => {
    const source =
      filter === 'All dishes'
        ? aggregateIngredients(horizon)
        : (() => {
            const dish = menuDishes.find((item) => item.sku === filter)
            if (!dish) return []
            return dish.recipe.map((ingredient) => ({
              name: ingredient.ingredient,
              unit: ingredient.unit,
              quantity: forecastQuantity(dish, horizon) * ingredient.quantity,
            }))
          })()
    return source.map((item) => ({ ...item, stock: stockLevels[item.name] ?? { current: 0, rop: 0, unit: item.unit } }))
  }, [filter, horizon])

  const shortages = ingredients.filter((item) => item.stock.current < item.stock.rop * ropScale)
  const totalPortions = menuDishes.reduce((total, dish) => total + forecastQuantity(dish, horizon), 0)
  const fmt = (quantity: number) => `${quantity.toLocaleString('en-US', { maximumFractionDigits: 1 })}`

  return (
    <ScreenFrame
      locale={locale}
      title={copy(locale, 'Inventory Optimization', 'Tối ưu tồn kho')}
      subtitle={copy(
        locale,
        'Full-menu bill of materials, reorder points, and suggested purchasing',
        'Định mức toàn thực đơn, điểm đặt hàng và đề xuất mua nguyên liệu',
      )}
    >
      {confirmation ? (
        <View
          accessibilityRole="status"
          style={{
            marginBottom: 14,
            padding: 13,
            borderRadius: 10,
            borderWidth: 1,
            borderColor: '#BBF7D0',
            backgroundColor: '#F0FDF4',
          }}
        >
          <Text style={{ color: '#15803D', fontSize: 11, fontWeight: '800' }}>{confirmation}</Text>
          <Text style={{ color: '#166534', fontSize: 10, marginTop: 5 }}>Beef +14kg · Chicken +8kg · Seafood +3kg</Text>
        </View>
      ) : null}

      <View style={styles.statGrid}>
        <Stat
          label={copy(locale, 'Forecasted portions', 'Sản lượng dự báo')}
          value={totalPortions.toLocaleString()}
          detail={copy(locale, 'All 8 dishes · selected horizon', 'Tổng 8 món · kỳ dự báo đã chọn')}
        />
        <Stat
          label={copy(locale, 'Total ingredient lines', 'Số nguyên liệu cần dùng')}
          value={`${ingredients.length}`}
          detail={copy(locale, 'Aggregated from dish recipes', 'Tổng hợp từ công thức món ăn')}
        />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={copy(
            locale,
            `View details for ${shortages.length} restock alerts`,
            `Xem chi tiết ${shortages.length} cảnh báo nhập hàng`,
          )}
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
          <Text style={[styles.statValue, { color: '#DC2626' }]}>
            {shortages.length} {copy(locale, 'items', 'mặt hàng')}
          </Text>
          <Text style={styles.statDetail}>{copy(locale, 'View details', 'Xem chi tiết')}</Text>
        </Pressable>
      </View>

      <Panel
        title={copy(locale, 'Full-menu BOM demand converter', 'Quy đổi định mức toàn thực đơn')}
        description={copy(
          locale,
          'Forecast quantities are multiplied by each dish recipe and aggregated by raw ingredient.',
          'Sản lượng dự báo được nhân với định mức từng món và cộng gộp theo nguyên liệu.',
        )}
      >
        <View style={[styles.row, { flexWrap: 'wrap', gap: 7, marginBottom: 14 }]}>
          {['All dishes', ...menuDishes.map((dish) => dish.sku)].map((option) => (
            <Pressable
              key={option}
              accessibilityRole="button"
              accessibilityState={{ selected: filter === option }}
              onPress={() => setFilter(option)}
              style={({ pressed, hovered }: { pressed: boolean; hovered?: boolean }) => [
                styles.filterPill,
                {
                  backgroundColor: filter === option ? '#FFF3E8' : hovered ? '#F9FAFB' : '#F4F5F6',
                  borderColor: filter === option || hovered ? '#FF6B00' : 'transparent',
                  transform: [{ scale: pressed ? 0.98 : 1 }],
                },
              ]}
            >
              <Text style={{ color: filter === option ? '#E96500' : '#717782', fontSize: 9, fontWeight: '700' }}>
                {option === 'All dishes' ? copy(locale, option, 'Toàn bộ món') : option}
              </Text>
            </Pressable>
          ))}
        </View>

        {!compact && (
          <View style={styles.tableHead}>
            <Text style={[styles.th, { flex: 2 }]}>{copy(locale, 'INGREDIENT', 'NGUYÊN LIỆU')}</Text>
            <Text style={[styles.th, { flex: 1.5 }]}>{copy(locale, 'FORECAST NEED', 'NHU CẦU DỰ BÁO')}</Text>
            <Text style={[styles.th, { flex: 1.5 }]}>{copy(locale, 'CURRENT STOCK', 'TỒN HIỆN TẠI')}</Text>
            <View style={{ flex: 1.2, alignItems: 'center' }}>
              <Text style={[styles.th, { flex: 0, textAlign: 'center' }]}>{copy(locale, 'ROP STATUS', 'TRẠNG THÁI ROP')}</Text>
            </View>
            <View style={{ flex: 1, alignItems: 'center' }}>
              <Text style={[styles.th, { flex: 0, textAlign: 'center' }]}>{copy(locale, 'RESTOCK QTY', 'SL NHẬP')}</Text>
            </View>
          </View>
        )}

        {ingredients.map((item) => {
          const reorderPoint = item.stock.rop * ropScale
          const below = item.stock.current < reorderPoint
          const restock = Math.max(0, reorderPoint - item.stock.current)
          const ordered = orderCreated && ['Beef', 'Chicken', 'Seafood'].includes(item.name)
          const isHovered = hoveredIngredient === item.name

          return (
            <Pressable
              key={item.name}
              accessibilityRole="none"
              onHoverIn={() => setHoveredIngredient(item.name)}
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
                  transform: [{ scale: isHovered ? 1.005 : 1 }],
                },
              ]}
            >
              {compact ? (
                <>
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                    <Text style={[styles.td, styles.bold, { flex: 1 }]}>
                      {ingredientTranslations[locale][item.name] ?? item.name}
                    </Text>
                    <Tag tone={ordered ? 'blue' : below ? 'red' : 'green'}>
                      {ordered ? 'PO Ordered' : below ? copy(locale, 'Below ROP', 'Dưới ROP') : copy(locale, 'Healthy', 'Đủ hàng')}
                    </Tag>
                  </View>
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 8 }}>
                    <View>
                      <Text style={mobile.label}>{copy(locale, 'FORECAST NEED', 'NHU CẦU DỰ BÁO')}</Text>
                      <Text style={mobile.value}>
                        {fmt(item.quantity)} {item.unit}
                      </Text>
                    </View>
                    <View>
                      <Text style={mobile.label}>
                        {copy(locale, 'CURRENT STOCK', 'TỒN HIỆN TẠI')} · ROP {fmt(reorderPoint)}
                      </Text>
                      <Text style={mobile.value}>
                        {fmt(item.stock.current)} {item.stock.unit}
                      </Text>
                    </View>
                    <View style={{ alignItems: 'flex-end' }}>
                      <Text style={mobile.label}>{copy(locale, 'RESTOCK QTY', 'SL NHẬP')}</Text>
                      {below ? (
                        <View style={[styles.quantityBadge, { marginTop: 4 }]}>
                          <Text style={styles.quantityText}>
                            {fmt(restock)} {item.stock.unit}
                          </Text>
                        </View>
                      ) : (
                        <Text style={styles.muted}>—</Text>
                      )}
                    </View>
                  </View>
                </>
              ) : (
                <>
                  <Text style={[styles.td, styles.bold, { flex: 2 }]}>
                    {ingredientTranslations[locale][item.name] ?? item.name}
                  </Text>
                  <Text style={[styles.td, { flex: 1.5 }]}>
                    {fmt(item.quantity)} {item.unit}
                  </Text>
                  <Text style={[styles.td, { flex: 1.5 }]}>
                    {fmt(item.stock.current)} {item.stock.unit}
                  </Text>
                  <View style={{ flex: 1.2, alignItems: 'center' }}>
                    <Tag tone={ordered ? 'blue' : below ? 'red' : 'green'}>
                      {ordered ? 'PO Ordered' : below ? copy(locale, 'Below ROP', 'Dưới ROP') : copy(locale, 'Healthy', 'Đủ hàng')}
                    </Tag>
                  </View>
                  <View style={{ flex: 1, alignItems: 'center' }}>
                    {below ? (
                      <View style={styles.quantityBadge}>
                        <Text style={styles.quantityText}>
                          {fmt(restock)} {item.stock.unit}
                        </Text>
                      </View>
                    ) : (
                      <Text style={styles.muted}>—</Text>
                    )}
                  </View>
                </>
              )}
            </Pressable>
          )
        })}
      </Panel>

      <Modal visible={alertsOpen} transparent animationType="fade" onRequestClose={() => setAlertsOpen(false)}>
        <View style={modal.overlay}>
          <Pressable accessibilityLabel={copy(locale, 'Close restock alerts', 'Đóng cảnh báo nhập hàng')} onPress={() => setAlertsOpen(false)} style={modal.backdrop} />
          <ScrollView style={[modal.card, cardShadow('#0F0F12', 0.18, 60, 20, 12)]}>
            <View style={modal.heading}>
              <View style={{ flex: 1 }}>
                <Text style={modal.title}>{copy(locale, 'Restock shortage breakdown', 'Chi tiết nguyên liệu thiếu')}</Text>
                <Text style={modal.subtitle}>
                  {copy(locale, 'Every ingredient currently below its reorder point.', 'Tất cả nguyên liệu đang dưới điểm đặt hàng.')}
                </Text>
              </View>
              <Pressable accessibilityLabel={copy(locale, 'Close', 'Đóng')} onPress={() => setAlertsOpen(false)}>
                <X size={19} color="#68707D" />
              </Pressable>
            </View>
            {shortages.length ? (
              shortages.map((item) => (
                <View key={item.name} style={modal.line}>
                  <View style={{ flex: 1 }}>
                    <Text style={modal.ingredient}>{ingredientTranslations[locale][item.name] ?? item.name}</Text>
                    <Text style={modal.detail}>
                      {copy(locale, 'Current', 'Hiện có')} {fmt(item.stock.current)}
                      {item.stock.unit} / ROP {fmt(item.stock.rop * ropScale)}
                      {item.stock.unit}
                    </Text>
                  </View>
                  <Tag tone="red">
                    −{fmt(item.stock.rop * ropScale - item.stock.current)}
                    {item.stock.unit}
                  </Tag>
                </View>
              ))
            ) : (
              <Text style={modal.detail}>
                {copy(locale, 'No ingredients are currently below ROP.', 'Không có nguyên liệu nào dưới ROP.')}
              </Text>
            )}
            <Pressable
              accessibilityRole="button"
              disabled={orderCreated}
              onPress={() => {
                setOrderCreated(true)
                setConfirmation('Purchase Order PO-20261129-01 created and sent to Inventory')
                setAlertsOpen(false)
              }}
              style={({ pressed, hovered }: { pressed: boolean; hovered?: boolean }) => [
                modal.action,
                {
                  backgroundColor: hovered && !orderCreated ? '#E85F00' : '#FF6B00',
                  opacity: orderCreated ? 0.7 : 1,
                  transform: [{ scale: pressed ? 0.98 : hovered ? 1.01 : 1 }],
                },
              ]}
            >
              <Text style={modal.actionText}>Purchase order suggested</Text>
            </Pressable>
          </ScrollView>
        </View>
      </Modal>
    </ScreenFrame>
  )
}

const mobile = StyleSheet.create({
  label: { fontSize: 7, fontWeight: '800', color: '#9298A3' },
  value: { fontSize: 10, fontWeight: '700', color: '#252A32', marginTop: 4 },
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