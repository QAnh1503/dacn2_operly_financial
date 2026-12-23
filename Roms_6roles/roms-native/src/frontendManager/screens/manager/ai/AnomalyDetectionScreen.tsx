// @ts-nocheck
'use client'

import { useState } from 'react'
import { Modal, Platform, Pressable, StyleSheet, Text, View } from 'react-native'
import { FileSearch, X } from 'lucide-react-native'
import type { Locale } from '../../../i18n/translations'
import type { ForecastHorizon } from '../../../data/menuForecast'
import { cardShadow, copy, Panel, ScreenFrame, styles, Tag } from './shared'

export function AnomalyDetectionScreen({ locale, horizon = 0 }: { locale: Locale; horizon?: ForecastHorizon }) {
  const [logsOpen, setLogsOpen] = useState(false)
  const severity = [94, 88, 84][horizon]

  return (
    <ScreenFrame
      locale={locale}
      title={copy(locale, 'Anomaly Detection', 'Phát hiện bất thường')}
      subtitle={copy(
        locale,
        'Statistical outlier detection with manager verification',
        'Phát hiện ngoại lệ thống kê và yêu cầu quản lý xác minh',
      )}
    >
      <Pressable
        accessibilityRole="none"
        style={({ hovered }: { hovered?: boolean }) => [
          anomaly.card,
          {
            backgroundColor: hovered ? '#FEF2F2' : '#FFFFFF',
            borderColor: hovered ? '#EF4444' : '#ECEEF1',
          },
          hovered ? cardShadow('#EF4444', 0.1, 20, 7, 4) : null,
        ]}
      >
        <View style={styles.panelHead}>
          <View>
            <Text style={styles.panelTitle}>{copy(locale, 'Top alert summary', 'Tóm tắt cảnh báo')}</Text>
            <Text style={styles.panelDescription}>
              {copy(
                locale,
                'Ingredient usage exceeds the bill-of-materials standard.',
                'Mức sử dụng nguyên liệu vượt định mức công thức.',
              )}
            </Text>
          </View>
        </View>
        <View style={summary.row}>
          <View style={[summary.score, { borderColor: '#DC2626' }]}>
            <Text style={summary.scoreValue}>{severity}</Text>
            <Text style={summary.scoreCaption}>{copy(locale, 'SCORE', 'ĐIỂM')}</Text>
          </View>
          <View style={{ flex: 1 }}>
            <View style={summary.badges}>
              <Tag tone="red">ANOMALY</Tag>
              <Text style={summary.decimal}>{(severity / 100).toFixed(2)}</Text>
            </View>
            <Text style={summary.category}>
              {copy(locale, 'Ingredient usage exceeds BOM standard', 'Mức sử dụng nguyên liệu vượt định mức')}
            </Text>
            <Text style={summary.note}>
              {copy(
                locale,
                'Observed stock variance is outside expected operating limits.',
                'Chênh lệch tồn kho thực tế vượt giới hạn vận hành dự kiến.',
              )}
            </Text>
          </View>
        </View>
      </Pressable>

      <Panel
        title={copy(locale, 'Actual vs. expected features', 'Chỉ số thực tế và dự kiến')}
        description={copy(
          locale,
          'Three paired comparisons explain the outlier classification.',
          'Ba cặp chỉ số giải thích phân loại ngoại lệ.',
        )}
      >
        <View style={features.grid}>
          <FeaturePair
            locale={locale}
            title={copy(locale, 'Daily Revenue', 'Doanh thu ngày')}
            fieldKeys="daily_revenue · expected_revenue"
            observed="$42.8M"
            expected="$27.2M"
            variance={copy(locale, '+27% variance', 'Chênh lệch +27%')}
          />
          <FeaturePair
            locale={locale}
            title={copy(locale, 'Ingredient Usage', 'Mức sử dụng nguyên liệu')}
            fieldKeys="ingredient_usage · expected_usage"
            observed="68.4 kg"
            expected="51.0 kg"
            variance={copy(locale, '+34% vs standard', 'Vượt định mức +34%')}
          />
        </View>
        <Pressable
          accessibilityRole="none"
          style={({ hovered }: { hovered?: boolean }) => [
            features.pair,
            {
              backgroundColor: hovered ? '#FEF2F2' : '#FFFFFF',
              borderColor: hovered ? '#EF4444' : '#ECEEF1',
            },
            hovered ? cardShadow('#EF4444', 0.1, 20, 7, 4) : null,
          ]}
        >
          <Text style={features.pairTitle}>
            {copy(locale, 'Stock Variance & Wastage', 'Chênh lệch tồn kho và hao hụt')}
          </Text>
          <Text style={features.keyLabel}>stock_difference · wastage_rate</Text>
          <View style={features.metrics}>
            <View style={{ flex: 1 }}>
              <Text style={features.label}>{copy(locale, 'Stock difference', 'Chênh lệch tồn kho')}</Text>
              <Text style={features.value}>
                +17.4 kg <Text style={features.limit}>({copy(locale, 'limit ±4.0 kg', 'giới hạn ±4,0 kg')})</Text>
              </Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={features.label}>{copy(locale, 'Wastage rate', 'Tỷ lệ hao hụt')}</Text>
              <Text style={features.value}>
                8.2% <Text style={features.limit}>({copy(locale, 'limit < 3.0%', 'giới hạn < 3,0%')})</Text>
              </Text>
            </View>
          </View>
        </Pressable>
      </Panel>

      <Pressable
        accessibilityRole="none"
        style={({ hovered }: { hovered?: boolean }) => [
          summary.explanation,
          {
            backgroundColor: hovered ? '#FFF7ED' : '#FFF8F2',
            borderColor: hovered ? '#FF6B00' : '#FFD8B7',
          },
          hovered ? cardShadow('#FF6B00', 0.1, 20, 7, 4) : null,
        ]}
      >
        <Text style={summary.explanationTitle}>
          {copy(locale, 'Verification & root-cause evidence', 'Xác minh và bằng chứng nguyên nhân')}
        </Text>
        <Text style={summary.note}>
          {copy(
            locale,
            'Isolation Forest flags observations that differ statistically from normal operating patterns. It identifies outliers, not causes, so a manager should verify POS sales and warehouse movements before taking action.',
            'Isolation Forest phát hiện dữ liệu khác biệt thống kê so với hoạt động bình thường. Thuật toán chỉ xác định ngoại lệ, không xác định nguyên nhân, vì vậy quản lý cần đối chiếu doanh số POS và xuất kho trước khi xử lý.',
          )}
        </Text>
      </Pressable>

      <Pressable
        accessibilityRole="button"
        onPress={() => setLogsOpen(true)}
        style={({ pressed, hovered }: { pressed: boolean; hovered?: boolean }) => [
          summary.action,
          {
            backgroundColor: hovered ? '#FFF3E8' : '#FFFFFF',
            borderColor: hovered ? '#FF6B00' : '#E6E8EC',
            transform: [{ scale: pressed ? 0.98 : 1 }],
          },
        ]}
      >
        <FileSearch size={14} color="#FF6B00" />
        <Text style={summary.actionText}>{copy(locale, 'Inspect Raw Logs', 'Kiểm tra nhật ký gốc')}</Text>
      </Pressable>

      <Modal visible={logsOpen} transparent animationType="fade" onRequestClose={() => setLogsOpen(false)}>
        <View style={modal.overlay}>
          <Pressable accessibilityLabel={copy(locale, 'Close raw logs', 'Đóng nhật ký')} onPress={() => setLogsOpen(false)} style={modal.backdrop} />
          <View style={[modal.card, cardShadow('#0F0F12', 0.18, 60, 20, 12)]}>
            <View style={modal.head}>
              <Text style={modal.title}>{copy(locale, 'POS vs. warehouse records', 'Đối chiếu POS và kho')}</Text>
              <Pressable accessibilityLabel={copy(locale, 'Close', 'Đóng')} onPress={() => setLogsOpen(false)}>
                <X size={18} color="#68707D" />
              </Pressable>
            </View>
            <LogRow locale={locale} label={copy(locale, 'POS orders recorded', 'Đơn hàng ghi nhận trên POS')} value={copy(locale, '$42.8M · 238 orders', '$42,8M · 238 đơn hàng')} tone="green" />
            <LogRow locale={locale} label={copy(locale, 'Warehouse stock-out records', 'Phiếu xuất kho')} value={copy(locale, '68.4 kg · 17.4 kg above BOM', '68,4 kg · vượt định mức 17,4 kg')} tone="red" />
            <LogRow locale={locale} label={copy(locale, 'Theoretical usage from recipes', 'Định mức sử dụng theo công thức')} value={copy(locale, '51.0 kg · difference +17.4 kg', '51,0 kg · chênh lệch +17,4 kg')} tone="orange" />
            <Text style={modal.note}>
              {copy(
                locale,
                'Review voided orders, unrecorded waste, and recipe portion sizes before closing the alert.',
                'Kiểm tra đơn bị hủy, hao hụt chưa ghi nhận và định lượng công thức trước khi đóng cảnh báo.',
              )}
            </Text>
          </View>
        </View>
      </Modal>
    </ScreenFrame>
  )
}

function FeaturePair({
  locale,
  title,
  fieldKeys,
  observed,
  expected,
  variance,
}: {
  locale: Locale
  title: string
  fieldKeys: string
  observed: string
  expected: string
  variance: string
}) {
  return (
    <Pressable
      accessibilityRole="none"
      style={({ hovered }: { hovered?: boolean }) => [
        features.pair,
        {
          backgroundColor: hovered ? '#FEF2F2' : '#FFFFFF',
          borderColor: hovered ? '#EF4444' : '#ECEEF1',
        },
        hovered ? cardShadow('#EF4444', 0.1, 20, 7, 4) : null,
      ]}
    >
      <Text style={features.pairTitle}>{title}</Text>
      <Text style={features.keyLabel}>{fieldKeys}</Text>
      <View style={features.metrics}>
        <View style={{ flex: 1 }}>
          <Text style={features.label}>{copy(locale, 'Observed', 'Thực tế')}</Text>
          <Text style={features.value}>{observed}</Text>
        </View>
        <View style={{ flex: 1 }}>
          <Text style={features.label}>{copy(locale, 'Expected', 'Dự kiến')}</Text>
          <Text style={features.value}>{expected}</Text>
        </View>
      </View>
      <Tag tone="red">{variance}</Tag>
    </Pressable>
  )
}

function LogRow({
  locale,
  label,
  value,
  tone,
}: {
  locale: Locale
  label: string
  value: string
  tone: 'green' | 'red' | 'orange'
}) {
  return (
    <View style={modal.logRow}>
      <View style={{ flex: 1 }}>
        <Text style={modal.logLabel}>{label}</Text>
        <Text style={modal.logValue}>{value}</Text>
      </View>
      <Tag tone={tone}>
        {locale === 'VI'
          ? tone === 'red'
            ? 'RÀ SOÁT'
            : tone === 'green'
              ? 'POS'
              : 'ĐỊNH MỨC'
          : tone === 'red'
            ? 'REVIEW'
            : tone === 'green'
              ? 'POS'
              : 'BOM'}
      </Tag>
    </View>
  )
}

const anomaly = StyleSheet.create({
  card: { marginBottom: 15, borderWidth: 1, borderRadius: 16, padding: 18 },
})
const summary = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  score: {
    width: 76,
    height: 76,
    borderRadius: 38,
    borderWidth: 5,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFF7F7',
  },
  scoreValue: { fontSize: 20, fontWeight: '800', color: '#DC2626' },
  scoreCaption: { fontSize: 7, fontWeight: '800', color: '#9298A3', letterSpacing: 1 },
  badges: { flexDirection: 'row', alignItems: 'center', gap: 9 },
  decimal: { fontSize: 11, fontWeight: '800', color: '#DC2626' },
  category: { fontSize: 13, lineHeight: 18, fontWeight: '700', color: '#0F0F12', marginTop: 8 },
  note: { fontSize: 10, lineHeight: 16, color: '#707784', marginTop: 6 },
  explanation: {
    padding: 16,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#FFD8B7',
    backgroundColor: '#FFF8F2',
    marginBottom: 15,
  },
  explanationTitle: { fontSize: 12, fontWeight: '800', color: '#0F0F12' },
  action: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderRadius: 9,
    paddingHorizontal: 11,
    paddingVertical: 9,
    marginTop: 12,
  },
  actionText: { fontSize: 10, fontWeight: '700', color: '#D85D00' },
})
const features = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  pair: {
    flexGrow: 1,
    flexBasis: 240,
    padding: 13,
    borderWidth: 1,
    borderColor: '#ECEEF1',
    borderRadius: 12,
    marginBottom: 8,
    gap: 9,
  },
  pairTitle: { fontSize: 11, fontWeight: '800', color: '#0F0F12' },
  keyLabel: { fontSize: 8, fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace', color: '#9298A3' },
  metrics: { flexDirection: 'row', gap: 8 },
  label: { fontSize: 9, color: '#858B96' },
  value: { fontSize: 11, fontWeight: '800', color: '#20242B', marginTop: 4 },
  limit: { fontSize: 8, fontWeight: '500', color: '#858B96' },
})
const modal = StyleSheet.create({
  overlay: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 16, backgroundColor: 'rgba(15,15,18,.4)' },
  backdrop: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0 },
  card: { width: '100%', maxWidth: 500, padding: 19, borderRadius: 16, backgroundColor: '#FFFFFF' },
  head: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  title: { fontSize: 15, fontWeight: '800', color: '#0F0F12' },
  logRow: { flexDirection: 'row', alignItems: 'center', gap: 10, borderTopWidth: 1, borderColor: '#F0F1F3', paddingVertical: 12 },
  logLabel: { fontSize: 10, color: '#777E89' },
  logValue: { fontSize: 11, fontWeight: '700', color: '#252A32', marginTop: 4 },
  note: { fontSize: 10, lineHeight: 16, color: '#707784', marginTop: 8 },
})