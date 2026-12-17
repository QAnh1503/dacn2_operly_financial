// @ts-nocheck
'use client'

import { useState } from 'react'
import { Pressable, StyleSheet, Text, View } from 'react-native'
import { Filter } from 'lucide-react-native'
import { recommendationTranslations, type Locale } from '../../../i18n/translations'
import type { ForecastHorizon } from '../../../data/menuForecast'
import { copy, Panel, ScreenFrame, styles, Tag } from './shared'

const modules = ['All', 'Demand', 'Inventory', 'Revenue', 'Profitability', 'Anomaly'] as const

export function RecommendationEngineScreen({ locale, horizon = 0 }: { locale: Locale; horizon?: ForecastHorizon }) {
  const [filter, setFilter] = useState<(typeof modules)[number]>('All')
  const [decisions, setDecisions] = useState<Record<string, string>>({})
  const [hoveredRule, setHoveredRule] = useState<string | null>(null)
  const dictionary = recommendationTranslations[locale]
  const forecastPortions = horizon === 0 ? '45' : horizon === 1 ? '500' : '2,100'
  const findings = [
    { id: 'RULE-01', module: 'Demand', impact: 'High' },
    { id: 'RULE-02', module: 'Inventory', impact: 'High' },
    { id: 'RULE-03', module: 'Revenue', impact: 'Medium' },
    { id: 'RULE-04', module: 'Profitability', impact: 'Medium' },
    { id: 'RULE-05', module: 'Anomaly', impact: 'High' },
  ] as const
  const visible = filter === 'All' ? findings : findings.filter((item) => item.module === filter)
  const moduleVi: Record<string, string> = {
    All: 'Tất cả',
    Demand: 'Nhu cầu',
    Inventory: 'Kho hàng',
    Revenue: 'Doanh thu',
    Profitability: 'Lợi nhuận',
    Anomaly: 'Bất thường',
  }
  const choose = (id: string, decision: string) => setDecisions((previous) => ({ ...previous, [id]: decision }))

  return (
    <ScreenFrame
      locale={locale}
      title={copy(locale, 'Recommendation Engine', 'Công cụ đề xuất')}
      subtitle={dictionary.subtitle}
    >
      <View style={engine.badgeRow}>
        <Tag tone="black">{dictionary.badge}</Tag>
        <Text style={engine.context}>
          {copy(locale, 'Recommendations reflect current upstream findings.', 'Đề xuất phản ánh các phát hiện hiện tại từ mô-đun liên quan.')}
        </Text>
      </View>

      <Panel title={copy(locale, 'Source module filter', 'Lọc theo mô-đun nguồn')}>
        <View style={[styles.row, { flexWrap: 'wrap', gap: 7 }]}>
          <Filter size={15} color="#9298A3" />
          {modules.map((module) => (
            <Pressable
              key={module}
              accessibilityRole="button"
              accessibilityState={{ selected: filter === module }}
              onPress={() => setFilter(module)}
              style={({ pressed, hovered }: { pressed: boolean; hovered?: boolean }) => [
                engine.filter,
                {
                  backgroundColor: filter === module ? '#FFF2E8' : hovered ? '#F9FAFB' : '#F4F5F6',
                  borderColor: filter === module || hovered ? '#FF6B00' : 'transparent',
                  transform: [{ scale: pressed ? 0.98 : 1 }],
                },
              ]}
            >
              <Text style={{ fontSize: 9, fontWeight: '700', color: filter === module ? '#E96500' : '#727985' }}>
                {locale === 'VI' ? moduleVi[module] : module}
              </Text>
            </Pressable>
          ))}
        </View>
      </Panel>

      <Panel
        title={copy(locale, 'Five active rules', '5 quy tắc đang hoạt động')}
        description={copy(
          locale,
          'Each item is an observed upstream finding with an actionable next step.',
          'Mỗi mục là một phát hiện thực tế kèm theo bước hành động tiếp theo.',
        )}
      >
        <View style={{ gap: 10 }}>
          {visible.map((rule) => {
            const decision = decisions[rule.id]
            const isHovered = hoveredRule === rule.id
            return (
              <Pressable
                key={rule.id}
                accessibilityRole="none"
                onHoverIn={() => setHoveredRule(rule.id)}
                onHoverOut={() => setHoveredRule(null)}
                style={[
                  engine.rule,
                  {
                    backgroundColor: isHovered ? '#FFF7ED' : '#FFFFFF',
                    borderColor: isHovered ? '#FF6B00' : '#ECEEF1',
                    transform: [{ scale: isHovered ? 1.005 : 1 }],
                  },
                ]}
              >
                <View style={engine.ruleHead}>
                  <Text style={engine.ruleId}>{rule.id}</Text>
                  <Tag tone={rule.impact === 'High' ? 'orange' : 'blue'}>
                    {copy(locale, rule.impact.toUpperCase(), rule.impact === 'High' ? 'ƯU TIÊN CAO' : 'CẦN THEO DÕI')}
                  </Tag>
                  <Text style={engine.source}>
                    {copy(locale, 'Source', 'Nguồn')}: {locale === 'VI' ? moduleVi[rule.module] : rule.module}
                  </Text>
                </View>

                <Text style={engine.finding}>{dictionary.findings[rule.id](forecastPortions)}</Text>

                <View style={engine.actionBox}>
                  <Text style={engine.actionLabel}>{copy(locale, 'RECOMMENDED ACTION', 'HÀNH ĐỘNG ĐỀ XUẤT')}</Text>
                  <Text style={engine.actionText}>{dictionary.actions[rule.id]}</Text>
                </View>

                <View style={engine.buttons}>
                  {decision === 'Approved' ? (
                    <Tag tone="green">{copy(locale, 'Approved', 'Đã duyệt')}</Tag>
                  ) : decision === 'Dismissed' ? (
                    <View
                      style={{
                        paddingHorizontal: 8,
                        paddingVertical: 4,
                        borderRadius: 6,
                        borderWidth: 1,
                        borderColor: '#D1D5DB',
                        backgroundColor: '#F3F4F6',
                      }}
                    >
                      <Text style={{ fontSize: 8, fontWeight: '700', color: '#6B7280' }}>
                        {copy(locale, 'Dismissed', 'Đã bỏ qua')}
                      </Text>
                    </View>
                  ) : (
                    <>
                      <Pressable
                        accessibilityRole="button"
                        onPress={() => choose(rule.id, 'Approved')}
                        style={({ pressed, hovered }: { pressed: boolean; hovered?: boolean }) => [
                          engine.approve,
                          {
                            backgroundColor: hovered ? '#E85F00' : '#FF6B00',
                            transform: [{ scale: pressed ? 0.98 : hovered ? 1.02 : 1 }],
                          },
                        ]}
                      >
                        <Text style={engine.approveText}>{copy(locale, 'Approve action', 'Duyệt hành động')}</Text>
                      </Pressable>
                      <Pressable
                        accessibilityRole="button"
                        onPress={() => choose(rule.id, 'Dismissed')}
                        style={({ pressed, hovered }: { pressed: boolean; hovered?: boolean }) => [
                          engine.dismiss,
                          {
                            backgroundColor: hovered ? '#FFF7ED' : '#FFFFFF',
                            borderColor: hovered ? '#FF6B00' : '#E6E8EC',
                            transform: [{ scale: pressed ? 0.98 : hovered ? 1.02 : 1 }],
                          },
                        ]}
                      >
                        <Text style={engine.dismissText}>{copy(locale, 'Dismiss', 'Bỏ qua')}</Text>
                      </Pressable>
                    </>
                  )}
                </View>
              </Pressable>
            )
          })}
        </View>
      </Panel>
    </ScreenFrame>
  )
}

const engine = StyleSheet.create({
  badgeRow: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 10, marginBottom: 14 },
  context: { fontSize: 10, color: '#858B96' },
  filter: { paddingHorizontal: 10, paddingVertical: 7, borderRadius: 7, borderWidth: 1 },
  rule: { padding: 14, borderWidth: 1, borderColor: '#ECEEF1', borderRadius: 12, backgroundColor: '#FFFFFF' },
  ruleHead: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 8 },
  ruleId: { fontSize: 10, fontWeight: '800', color: '#0F0F12' },
  source: { fontSize: 9, color: '#858B96', marginLeft: 'auto' },
  finding: { fontSize: 12, fontWeight: '700', color: '#20242B', marginTop: 12, lineHeight: 18 },
  actionBox: { marginTop: 10, padding: 11, borderRadius: 9, backgroundColor: '#F8F9FA' },
  actionLabel: { fontSize: 8, fontWeight: '800', letterSpacing: 0.6, color: '#9298A3' },
  actionText: { fontSize: 11, fontWeight: '700', color: '#252A32', marginTop: 5 },
  buttons: { flexDirection: 'row', gap: 7, alignItems: 'center', marginTop: 12 },
  approve: { paddingHorizontal: 11, paddingVertical: 8, borderRadius: 8, backgroundColor: '#FF6B00' },
  approveText: { fontSize: 9, color: '#FFFFFF', fontWeight: '800' },
  dismiss: { paddingHorizontal: 11, paddingVertical: 8, borderRadius: 8, borderWidth: 1, borderColor: '#E6E8EC' },
  dismissText: { fontSize: 9, color: '#6F7681', fontWeight: '700' },
})