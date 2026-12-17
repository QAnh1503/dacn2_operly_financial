// @ts-nocheck
'use client'

import { useMemo, useState } from 'react'
import { ChevronRight, X } from 'lucide-react-native'
import { Modal, Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native'
import { forecastPatternTranslations, menuDishTranslations, type Locale } from '../../../i18n/translations'
import { menuDishes, forecastQuantity, forecastRevenue, type ForecastHorizon, type MenuDish } from '../../../data/menuForecast'
import { cardShadow, copy, Panel, ScreenFrame, Stat, styles, Tag } from './shared'

const number = (value: number) => value.toLocaleString('en-US')

function DetailDrawer({
  dish,
  horizon,
  locale,
  onClose,
}: {
  dish: MenuDish
  horizon: ForecastHorizon
  locale: Locale
  onClose: () => void
}) {
  const quantity = forecastQuantity(dish, horizon)
  const history = [0.8, 0.86, 0.87, 1].map((ratio) => Math.round(quantity * ratio))
  const max = Math.max(...history)
  const basis = dish.weekOverWeek >= 0 ? `+${dish.weekOverWeek}%` : `${dish.weekOverWeek}%`

  return (
    <Modal visible transparent animationType="fade" onRequestClose={onClose}>
      <View style={drawer.overlay}>
        <Pressable accessibilityLabel={copy(locale, 'Close dish details', 'Đóng chi tiết món')} onPress={onClose} style={drawer.backdrop} />
        <ScrollView style={[drawer.panel, cardShadow('#0F0F12', 0.12, 36, 0, 10)]} contentContainerStyle={{ gap: 12, paddingBottom: 24 }}>
          <View style={drawer.header}>
            <View style={{ flex: 1 }}>
              <Text style={drawer.eyebrow}>
                {dish.sku} · {copy(locale, 'FORECAST DETAIL', 'CHI TIẾT DỰ BÁO')}
              </Text>
              <Text style={drawer.title}>{menuDishTranslations[locale][dish.sku]}</Text>
              <Text style={drawer.headline}>
                {copy(locale, 'Forecast', 'Dự báo')}: {number(quantity)} {copy(locale, 'portions', 'phần')}
              </Text>
            </View>
            <Pressable accessibilityLabel={copy(locale, 'Close', 'Đóng')} onPress={onClose} style={drawer.close}>
              <X size={18} color="#596170" />
            </Pressable>
          </View>

          <Panel
            title={copy(locale, '4-week historical comparison', 'So sánh dữ liệu 4 tuần')}
            description={copy(locale, 'Actual sales history compared with the selected forecast.', 'Doanh số thực tế so với dự báo đã chọn.')}
          >
            {history.map((value, index) => (
              <View key={index} style={drawer.barRow}>
                <Text style={drawer.barLabel}>
                  {
                    [
                      copy(locale, '3 Weeks Ago', '3 tuần trước'),
                      copy(locale, '2 Weeks Ago', '2 tuần trước'),
                      copy(locale, 'Last Week', 'Tuần trước'),
                      copy(locale, 'Forecast', 'Dự báo'),
                    ][index]
                  }
                </Text>
                <View style={drawer.track}>
                  <View
                    style={[
                      drawer.fill,
                      {
                        width: `${Math.max(10, (value / max) * 100)}%` as any,
                        backgroundColor: index === 3 ? '#FF6B00' : '#CBD2DA',
                      },
                    ]}
                  />
                </View>
                <Text style={drawer.value}>{number(value)}</Text>
              </View>
            ))}
          </Panel>

          <View style={drawer.callout}>
            <Text style={drawer.calloutTitle}>{copy(locale, 'Forecast rationale', 'Cơ sở dự báo')}</Text>
            <Text style={drawer.body}>
              {locale === 'VI'
                ? `Dự báo đạt ${number(quantity)} phần (${basis} so với tuần trước), nhờ chuỗi tăng trưởng doanh số 3 tuần liên tiếp và nhu cầu cuối tuần cao hơn 28% so với ngày thường.`
                : `Forecast reaches ${number(quantity)} portions (${basis} vs. last week), driven by a continuous 3-week sales growth streak and recurring weekend peak demand (+28% above weekday average).`}
            </Text>
          </View>

          <View style={drawer.prep}>
            <Text style={drawer.calloutTitle}>{copy(locale, 'Kitchen prep recommendation', 'Đề xuất chuẩn bị bếp')}</Text>
            <Text style={drawer.body}>
              {copy(
                locale,
                'High stability level (average error ±25 portions). Recommended ingredient prep range:',
                'Độ ổn định cao (sai số trung bình ±25 phần). Lượng nguyên liệu nên chuẩn bị:',
              )}{' '}
              {number(Math.max(0, quantity - 20))} – {number(quantity + 20)} {copy(locale, 'portions', 'phần')}.
            </Text>
          </View>
        </ScrollView>
      </View>
    </Modal>
  )
}

export function DemandForecastingScreen({ locale, horizon = 0 }: { locale: Locale; horizon?: ForecastHorizon }) {
  const [selected, setSelected] = useState<MenuDish | null>(null)
  const [hovered, setHovered] = useState<string | null>(null)
  const compact = useWindowDimensions().width <= 620
  const totalUnits = useMemo(() => menuDishes.reduce((sum, dish) => sum + forecastQuantity(dish, horizon), 0), [horizon])
  const totalRevenue = forecastRevenue(horizon)

  return (
    <ScreenFrame
      locale={locale}
      title={copy(locale, 'Demand Forecasting', 'Dự báo nhu cầu')}
      subtitle={copy(locale, 'Dish sales projections based on historical patterns', 'Dự báo doanh số món ăn dựa trên dữ liệu lịch sử')}
    >
      <View style={styles.statGrid}>
        <Stat
          label={copy(locale, 'Forecasted portions', 'Sản lượng dự báo')}
          value={number(totalUnits)}
          detail={copy(locale, 'Across all 8 menu dishes', 'Tổng hợp 8 món trong thực đơn')}
        />
        <Stat
          label={copy(locale, 'Expected revenue', 'Doanh thu dự kiến')}
          value={`₫${(totalRevenue / 1e6).toFixed(1)}M`}
          detail={copy(locale, 'Forecast quantity × menu price', 'Sản lượng dự báo × giá bán')}
        />
        <Stat
          label={copy(locale, 'Menu coverage', 'Phạm vi thực đơn')}
          value={copy(locale, '8 dishes', '8 món')}
          detail={copy(locale, 'Historical sales patterns only', 'Chỉ dựa trên dữ liệu bán hàng lịch sử')}
        />
      </View>

      <Panel
        title={copy(locale, 'Dish Sales Forecast', 'Dự báo doanh số món ăn')}
        description={copy(
          locale,
          'Historical patterns inform the quantity, week-over-week trend, and expected revenue.',
          'Dữ liệu lịch sử xác định sản lượng, xu hướng theo tuần và doanh thu dự kiến.',
        )}
      >
        {!compact && (
          <View style={styles.tableHead}>
            <Text style={[styles.th, { flex: 2 }]}>{copy(locale, 'SKU / DISH NAME', 'MÃ / TÊN MÓN')}</Text>
            <Text style={[styles.th, { flex: 1.5 }]}>{copy(locale, 'FORECAST QTY', 'SL DỰ BÁO')}</Text>
            <Text style={[styles.th, { flex: 1.5 }]}>{copy(locale, 'FORECAST BASIS', 'CƠ SỞ DỰ BÁO')}</Text>
            <Text style={[styles.th, { flex: 1.2, textAlign: 'right' }]}>{copy(locale, 'EXPECTED REVENUE', 'DOANH THU DỰ KIẾN')}</Text>
            <View style={{ width: 18 }} />
          </View>
        )}

        {menuDishes.map((dish) => {
          const quantity = forecastQuantity(dish, horizon)
          const isHovered = hovered === dish.sku
          return (
            <Pressable
              key={dish.sku}
              accessibilityRole="button"
              accessibilityLabel={`${menuDishTranslations[locale][dish.sku]}, ${quantity} ${copy(locale, 'portions', 'phần')}, ${copy(locale, 'open forecast details', 'mở chi tiết dự báo')}`}
              onPress={() => setSelected(dish)}
              onHoverIn={() => setHovered(dish.sku)}
              onHoverOut={() => setHovered(null)}
              style={[
                styles.tableRow,
                {
                  minHeight: compact ? 96 : 58,
                  flexDirection: compact ? 'column' : 'row',
                  alignItems: compact ? 'stretch' : 'center',
                  gap: compact ? 8 : 5,
                  backgroundColor: isHovered ? '#FFF7ED' : '#FFFFFF',
                  borderColor: isHovered ? '#FF6B00' : '#F1F2F4',
                  borderWidth: isHovered ? 1 : 0,
                  borderBottomWidth: 1,
                  borderRadius: 8,
                  paddingHorizontal: 7,
                  transform: [{ scale: isHovered ? 1.01 : 1 }],
                },
              ]}
            >
              {compact ? (
                <>
                  <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                    <View style={{ flex: 1 }}>
                      <Text numberOfLines={1} style={[styles.td, styles.bold]}>
                        {menuDishTranslations[locale][dish.sku]}
                      </Text>
                      <Text style={styles.muted}>{dish.sku}</Text>
                    </View>
                    <ChevronRight size={14} color="#A4AAB4" />
                  </View>
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                    <View>
                      <Text style={mobile.label}>{copy(locale, 'FORECAST QTY', 'SL DỰ BÁO')}</Text>
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: 3 }}>
                        <Text style={[styles.td, { fontWeight: '800', flex: 0 }]}>{number(quantity)}</Text>
                        <Text style={{ fontSize: 9, fontWeight: '700', color: dish.weekOverWeek >= 0 ? '#16A34A' : '#DC2626' }}>
                          {dish.weekOverWeek >= 0 ? '↑' : '↓'} {Math.abs(dish.weekOverWeek)}%
                        </Text>
                      </View>
                    </View>
                    <View style={{ alignItems: 'flex-end' }}>
                      <Text style={mobile.label}>{copy(locale, 'EXPECTED REVENUE', 'DOANH THU DỰ KIẾN')}</Text>
                      <Text style={[styles.td, { fontWeight: '700', marginTop: 3, flex: 0 }]}>
                        ₫{((quantity * dish.price) / 1e6).toFixed(1)}M
                      </Text>
                    </View>
                  </View>
                  <View>
                    <Text style={mobile.label}>{copy(locale, 'FORECAST BASIS', 'CƠ SỞ DỰ BÁO')}</Text>
                    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 3, marginTop: 4 }}>
                      {dish.patterns.slice(0, 2).map((pattern) => (
                        <Tag key={pattern.label} tone={pattern.tone}>
                          {forecastPatternTranslations[locale][pattern.label]}
                        </Tag>
                      ))}
                    </View>
                  </View>
                </>
              ) : (
                <>
                  <View style={{ flex: 2, minWidth: 0 }}>
                    <Text numberOfLines={1} style={[styles.td, styles.bold]}>
                      {menuDishTranslations[locale][dish.sku]}
                    </Text>
                    <Text style={styles.muted}>{dish.sku}</Text>
                  </View>
                  <View style={{ flex: 1.5, flexDirection: 'row', alignItems: 'center', gap: 5 }}>
                    <Text style={[styles.td, { fontWeight: '800', flex: 0 }]}>{number(quantity)}</Text>
                    <Text style={{ fontSize: 9, fontWeight: '700', color: dish.weekOverWeek >= 0 ? '#16A34A' : '#DC2626' }}>
                      {dish.weekOverWeek >= 0 ? '↑' : '↓'} {Math.abs(dish.weekOverWeek)}%
                    </Text>
                  </View>
                  <View style={{ flex: 1.5, flexDirection: 'row', flexWrap: 'wrap', gap: 3 }}>
                    {dish.patterns.slice(0, 2).map((pattern) => (
                      <Tag key={pattern.label} tone={pattern.tone}>
                        {forecastPatternTranslations[locale][pattern.label]}
                      </Tag>
                    ))}
                  </View>
                  <Text style={[styles.td, { flex: 1.2, textAlign: 'right', fontWeight: '700' }]}>
                    ₫{((quantity * dish.price) / 1e6).toFixed(1)}M
                  </Text>
                  <ChevronRight size={14} color="#A4AAB4" />
                </>
              )}
            </Pressable>
          )
        })}
      </Panel>

      {selected && <DetailDrawer dish={selected} horizon={horizon} locale={locale} onClose={() => setSelected(null)} />}
    </ScreenFrame>
  )
}

const mobile = StyleSheet.create({
  label: { fontSize: 7, fontWeight: '800', color: '#9298A3', letterSpacing: 0.4 },
})
const drawer = StyleSheet.create({
  overlay: { flex: 1, flexDirection: 'row', justifyContent: 'flex-end', backgroundColor: 'rgba(15,15,18,.38)' },
  backdrop: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0 },
  panel: { height: '100%', width: '100%', maxWidth: 520, backgroundColor: '#FFFFFF', padding: 20 },
  header: { flexDirection: 'row', alignItems: 'flex-start', gap: 12, marginBottom: 2 },
  eyebrow: { fontSize: 9, letterSpacing: 1, fontWeight: '800', color: '#8A909B' },
  title: { fontSize: 19, fontWeight: '800', color: '#0F0F12', marginTop: 6 },
  headline: { fontSize: 14, fontWeight: '800', color: '#FF6B00', marginTop: 7 },
  close: {
    width: 34,
    height: 34,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#ECEEF1',
    alignItems: 'center',
    justifyContent: 'center',
  },
  barRow: { flexDirection: 'row', alignItems: 'center', gap: 9, marginBottom: 11 },
  barLabel: { width: 84, fontSize: 9, color: '#68707D' },
  track: { height: 9, flex: 1, backgroundColor: '#F0F1F3', borderRadius: 6, overflow: 'hidden' },
  fill: { height: '100%', borderRadius: 6 },
  value: { width: 38, textAlign: 'right', fontSize: 10, fontWeight: '700', color: '#333A45' },
  callout: { padding: 14, backgroundColor: '#FFF4EA', borderRadius: 12, borderWidth: 1, borderColor: '#FFD8B7' },
  prep: { padding: 14, backgroundColor: '#F7F8FA', borderRadius: 12, borderWidth: 1, borderColor: '#ECEEF1' },
  calloutTitle: { fontSize: 11, fontWeight: '800', color: '#0F0F12', marginBottom: 6 },
  body: { fontSize: 11, lineHeight: 17, color: '#505866' },
})