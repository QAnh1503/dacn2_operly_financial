
import React, { useMemo, useState } from 'react'
import {
  Alert,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  useWindowDimensions,
} from 'react-native'

import {
  Search,
  Bell,
  SlidersHorizontal,
  Users,
  Utensils,
  Sparkles,
  TrendingUp,
  AlertCircle,
  Calendar,
  Recycle,
  Package,
  ChevronRight,
} from 'lucide-react-native'

import KitchenLayout from '@/components/kitchen/KitchenLayout'

interface ForecastItem {
  id: string
  name: string
  range: string
  confidence: string
  trend: string
  image: string
  progress: number
}

interface HeatmapItem {
  station: string
  values: number[]
}

const FORECAST_ITEMS: ForecastItem[] = [
  {
    id: 'f-1',
    name: 'Wagyu Ribeye',
    range: '45-50',
    confidence: 'High confidence',
    trend: 'Trending up',
    image:
      'https://images.unsplash.com/photo-1544025162-d76694265947?w=300&auto=format&fit=crop&q=80',
    progress: 0.75,
  },
  {
    id: 'f-2',
    name: 'Pan-Seared Scallops',
    range: '30-35',
    confidence: 'Medium confidence',
    trend: 'Stable',
    image:
      'https://images.unsplash.com/photo-1532550907401-a500c9a57435?w=300&auto=format&fit=crop&q=80',
    progress: 0.55,
  },
  {
    id: 'f-3',
    name: 'Truffle Risotto',
    range: '20-25',
    confidence: 'Low confidence',
    trend: 'Weather dependent',
    image:
      'https://images.unsplash.com/photo-1633964913295-ceb43826e7c9?w=300&auto=format&fit=crop&q=80',
    progress: 0.35,
  },
]

const HEATMAP_DATA: HeatmapItem[] = [
  { station: 'Grill', values: [1, 2, 4, 5, 3, 1] },
  { station: 'Sauté', values: [0, 2, 5, 5, 2, 0] },
  { station: 'Garde Manger', values: [3, 4, 2, 1, 0, 0] },
  { station: 'Pastry', values: [0, 1, 1, 2, 4, 5] },
]

const HOURS = ['17:00', '18:00', '19:00', '20:00', '21:00', '22:00']

const getHeatmapColor = (level: number): string => {
  switch (level) {
    case 5:
      return '#70420D'
    case 4:
      return '#8B5A19'
    case 3:
      return '#B6894C'
    case 2:
      return '#D8BE98'
    case 1:
      return '#EDE5D8'
    default:
      return '#F7F5F0'
  }
}

export default function ChefAIAnalyticsScreen() {
  const [search, setSearch] = useState('')
  const { width } = useWindowDimensions()

  const isTablet = width >= 768
  const isDesktop = width >= 1200

  const filteredForecast = useMemo(() => {
    const keyword = search.trim().toLowerCase()

    if (!keyword) return FORECAST_ITEMS

    return FORECAST_ITEMS.filter((item) =>
      item.name.toLowerCase().includes(keyword),
    )
  }, [search])

  const showComingSoon = (feature: string) => {
    Alert.alert(
      feature,
      'Chức năng này chưa được kết nối với module backend.',
    )
  }

  return (
    <KitchenLayout
      activeKey="analytics"
      chefName="Chef One"
      chefRole="Executive Chef"
    >
      <View style={styles.screen}>
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={[
            styles.scrollContent,
            isTablet && styles.scrollContentTablet,
          ]}
          keyboardShouldPersistTaps="handled"
        >
          {/* PAGE HEADER */}
          <View style={styles.topHeader}>
            <View style={styles.searchContainer}>
              <Search size={18} color="#94A3B8" />

              <TextInput
                value={search}
                onChangeText={setSearch}
                placeholder="Search forecasts..."
                placeholderTextColor="#94A3B8"
                style={styles.searchInput}
                returnKeyType="search"
              />

              {search.length > 0 && (
                <Pressable
                  onPress={() => setSearch('')}
                  hitSlop={8}
                >
                  <Text style={styles.clearSearch}>×</Text>
                </Pressable>
              )}
            </View>

            <View style={styles.headerActions}>
              <Pressable
                style={styles.headerIconButton}
                onPress={() => showComingSoon('Notifications')}
              >
                <Bell size={19} color="#64748B" />
                <View style={styles.notificationDot} />
              </Pressable>

              <Pressable
                style={styles.headerIconButton}
                onPress={() => showComingSoon('Analytics Settings')}
              >
                <SlidersHorizontal size={19} color="#64748B" />
              </Pressable>
            </View>
          </View>

          {/* PAGE TITLE */}
          <View style={styles.pageHeading}>
            <View style={styles.titleRow}>
              <View style={styles.titleContent}>
                <Text style={styles.pageTitle}>
                  Kitchen Intelligence
                </Text>

                <Text style={styles.pageDescription}>
                  Predictive insights and operational forecasts tailored
                  for executive culinary management.
                </Text>
              </View>

              <View style={styles.liveBadge}>
                <View style={styles.liveDot} />
                <Text style={styles.liveBadgeText}>AI INSIGHTS</Text>
              </View>
            </View>
          </View>

          {/* KPI CARDS */}
          <View
            style={[
              styles.kpiContainer,
              isTablet && styles.kpiContainerTablet,
            ]}
          >
            {/* ESTIMATED COVERS */}
            <View
              style={[
                styles.kpiCard,
                isTablet && styles.kpiCardTablet,
              ]}
            >
              <View style={styles.kpiHeader}>
                <Text style={styles.kpiLabel}>EST. COVERS</Text>

                <View style={[styles.kpiIcon, styles.iconAmber]}>
                  <Users size={17} color="#B45309" />
                </View>
              </View>

              <Text style={styles.kpiValue}>284</Text>

              <View style={styles.kpiTrend}>
                <TrendingUp size={14} color="#92400E" />

                <Text style={styles.kpiTrendText}>
                  +12% vs last Friday
                </Text>
              </View>
            </View>

            {/* PREP LOAD */}
            <View
              style={[
                styles.kpiCard,
                isTablet && styles.kpiCardTablet,
              ]}
            >
              <View style={styles.kpiHeader}>
                <Text style={styles.kpiLabel}>PREP LOAD</Text>

                <View style={[styles.kpiIcon, styles.iconRed]}>
                  <Utensils size={17} color="#B91C1C" />
                </View>
              </View>

              <Text style={styles.kpiValue}>High</Text>

              <View style={styles.kpiTrend}>
                <AlertCircle size={14} color="#DC2626" />

                <Text style={[styles.kpiTrendText, styles.redText]}>
                  Peak at 19:30
                </Text>
              </View>
            </View>

            {/* WASTE RISK */}
            <View
              style={[
                styles.kpiCard,
                isTablet && styles.kpiCardTablet,
              ]}
            >
              <View style={styles.kpiHeader}>
                <Text style={styles.kpiLabel}>WASTE RISK</Text>

                <View style={[styles.kpiIcon, styles.iconGray]}>
                  <Recycle size={17} color="#475569" />
                </View>
              </View>

              <Text style={styles.kpiValue}>4.2%</Text>

              <Text style={styles.kpiSubText}>
                ↘ Below average
              </Text>
            </View>
          </View>

          {/* MAIN ANALYTICS CONTENT */}
          <View
            style={[
              styles.mainAnalytics,
              isDesktop && styles.mainAnalyticsDesktop,
            ]}
          >
            {/* LEFT COLUMN */}
            <View style={styles.primaryColumn}>
              {/* KITCHEN HEATMAP */}
              <View style={styles.card}>
                <View style={styles.sectionHeader}>
                  <View style={styles.sectionHeaderText}>
                    <Text style={styles.sectionTitle}>
                      Kitchen Workload Heatmap
                    </Text>

                    <Text style={styles.sectionDescription}>
                      Projected station stress levels for tonight's service.
                    </Text>
                  </View>

                  <Pressable
                    style={styles.tonightButton}
                    onPress={() => showComingSoon('Select Date')}
                  >
                    <Calendar size={14} color="#64748B" />

                    <Text style={styles.tonightText}>Tonight</Text>
                  </Pressable>
                </View>

                {/* HEATMAP ROWS */}
                <View style={styles.heatmapContainer}>
                  {HEATMAP_DATA.map((row) => (
                    <View
                      key={row.station}
                      style={styles.heatmapRow}
                    >
                      <Text
                        numberOfLines={1}
                        style={styles.stationName}
                      >
                        {row.station}
                      </Text>

                      <View style={styles.heatmapCells}>
                        {row.values.map((value, index) => (
                          <View
                            key={`${row.station}-${index}`}
                            style={[
                              styles.heatmapCell,
                              {
                                backgroundColor: getHeatmapColor(value),
                              },
                            ]}
                          />
                        ))}
                      </View>
                    </View>
                  ))}

                  {/* TIME LABELS */}
                  <View style={styles.heatmapRow}>
                    <View style={styles.stationLabelSpacer} />

                    <View style={styles.heatmapCells}>
                      {HOURS.map((hour) => (
                        <Text
                          key={hour}
                          style={styles.hourLabel}
                        >
                          {hour}
                        </Text>
                      ))}
                    </View>
                  </View>
                </View>

                {/* HEATMAP LEGEND */}
                <View style={styles.legendContainer}>
                  <Text style={styles.legendTitle}>Workload:</Text>

                  {[
                    { label: 'Low', color: '#EDE5D8' },
                    { label: 'Medium', color: '#B6894C' },
                    { label: 'High', color: '#70420D' },
                  ].map((item) => (
                    <View
                      key={item.label}
                      style={styles.legendItem}
                    >
                      <View
                        style={[
                          styles.legendDot,
                          { backgroundColor: item.color },
                        ]}
                      />

                      <Text style={styles.legendText}>
                        {item.label}
                      </Text>
                    </View>
                  ))}
                </View>
              </View>

              {/* ACTIONABLE INSIGHTS */}
              <View style={styles.insightsSection}>
                <View style={styles.insightsHeading}>
                  <View style={styles.insightsHeadingIcon}>
                    <Sparkles size={17} color="#B45309" />
                  </View>

                  <View>
                    <Text style={styles.sectionTitle}>
                      Actionable Insights
                    </Text>

                    <Text style={styles.sectionDescription}>
                      AI-powered operational recommendations
                    </Text>
                  </View>
                </View>

                {/* STAFFING OPTIMIZATION */}
                <View style={styles.insightCard}>
                  <View style={styles.insightIcon}>
                    <Users size={20} color="#92400E" />
                  </View>

                  <View style={styles.insightContent}>
                    <View style={styles.insightTitleRow}>
                      <Text style={styles.insightTitle}>
                        Staffing Optimization
                      </Text>

                      <View style={styles.recommendationBadge}>
                        <Text style={styles.recommendationBadgeText}>
                          RECOMMENDED
                        </Text>
                      </View>
                    </View>

                    <Text style={styles.insightDescription}>
                      Model predicts a 30% surge in grill orders between
                      19:00 and 20:30 due to local event. Recommend
                      scheduling a floater to support the Grill station.
                    </Text>

                    <Pressable
                      style={styles.insightButton}
                      onPress={() => showComingSoon('Review Roster')}
                    >
                      <Text style={styles.insightButtonText}>
                        Review Roster
                      </Text>

                      <ChevronRight size={14} color="#44403C" />
                    </Pressable>
                  </View>
                </View>

                {/* WASTE REDUCTION */}
                <View style={styles.insightCard}>
                  <View style={styles.insightIcon}>
                    <Package size={20} color="#475569" />
                  </View>

                  <View style={styles.insightContent}>
                    <Text style={styles.insightTitle}>
                      Waste Reduction: Sea Bass
                    </Text>

                    <Text style={styles.insightDescription}>
                      Historical data indicates lower demand for seafood
                      on rainy Tuesdays. Suggest reducing prep quantity
                      of Chilean Sea Bass by 15% to minimize potential spoilage.
                    </Text>

                    <Pressable
                      style={styles.insightButton}
                      onPress={() => showComingSoon('Adjust Preparation')}
                    >
                      <Text style={styles.insightButtonText}>
                        Adjust Prep
                      </Text>

                      <ChevronRight size={14} color="#44403C" />
                    </Pressable>
                  </View>
                </View>
              </View>
            </View>

            {/* RIGHT COLUMN */}
            <View style={styles.secondaryColumn}>
              {/* DEMAND FORECAST */}
              <View style={styles.card}>
                <View style={styles.forecastHeading}>
                  <View style={styles.forecastTitleRow}>
                    <View style={styles.forecastTitleIcon}>
                      <TrendingUp size={18} color="#B45309" />
                    </View>

                    <Text style={styles.forecastTitle}>
                      Demand Forecast
                    </Text>
                  </View>

                  <Text style={styles.sectionDescription}>
                    Predicted volume for signature items based on weather,
                    bookings, and historical trends.
                  </Text>
                </View>

                {/* FORECAST LIST */}
                <View style={styles.forecastList}>
                  {filteredForecast.length > 0 ? (
                    filteredForecast.map((item) => (
                      <View
                        key={item.id}
                        style={styles.forecastItem}
                      >
                        <Image
                          source={{ uri: item.image }}
                          style={styles.forecastImage}
                          resizeMode="cover"
                        />

                        <View style={styles.forecastContent}>
                          <View style={styles.forecastTopRow}>
                            <Text
                              numberOfLines={1}
                              style={styles.forecastName}
                            >
                              {item.name}
                            </Text>

                            <Text style={styles.forecastRange}>
                              {item.range}
                            </Text>
                          </View>

                          <Text style={styles.forecastMeta}>
                            {item.confidence} • {item.trend}
                          </Text>

                          <View style={styles.progressBackground}>
                            <View
                              style={[
                                styles.progressFill,
                                {
                                  width: `${item.progress * 100}%`,
                                },
                              ]}
                            />
                          </View>
                        </View>
                      </View>
                    ))
                  ) : (
                    <View style={styles.noResults}>
                      <Search size={23} color="#CBD5E1" />

                      <Text style={styles.noResultsText}>
                        No matching forecast items found.
                      </Text>
                    </View>
                  )}
                </View>

                {/* MODEL ACCURACY */}
                <View style={styles.accuracyContainer}>
                  <View>
                    <Text style={styles.accuracyLabel}>
                      MODEL ACCURACY
                    </Text>

                    <Text style={styles.accuracyValue}>94.2%</Text>

                    <Text style={styles.accuracyDescription}>
                      Prediction performance
                    </Text>
                  </View>

                  <View style={styles.accuracyRing}>
                    <View style={styles.accuracyRingInner} />
                  </View>
                </View>
              </View>

              {/* FORECAST SUMMARY */}
              <View style={styles.summaryCard}>
                <View style={styles.summaryHeader}>
                  <View style={styles.summaryIcon}>
                    <Sparkles size={17} color="#B45309" />
                  </View>

                  <Text style={styles.summaryTitle}>
                    Forecast Summary
                  </Text>
                </View>

                <Text style={styles.summaryDescription}>
                  Tonight's service is expected to have elevated grill
                  activity. Prepare key ingredients in advance and
                  monitor station workload during peak hours.
                </Text>

                <View style={styles.summaryFooter}>
                  <View style={styles.summaryStatusDot} />

                  <Text style={styles.summaryStatus}>
                    Operational forecast available
                  </Text>
                </View>
              </View>
            </View>
          </View>

          {/* FOOTER */}
          <View style={styles.footer}>
            <Text style={styles.footerText}>
              ROMS • Kitchen Intelligence
            </Text>

            <Text style={styles.footerVersion}>
              AI Operational Insights
            </Text>
          </View>
        </ScrollView>
      </View>
    </KitchenLayout>
  )
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    minWidth: 0,
    minHeight: 0,
    backgroundColor: '#F8F9FA',
  },

  scrollContent: {
    padding: 16,
    paddingBottom: 35,
    gap: 20,
  },

  scrollContentTablet: {
    padding: 24,
    paddingBottom: 40,
    gap: 22,
  },

  // HEADER

  topHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },

  searchContainer: {
    flex: 1,
    minWidth: 0,
    height: 43,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 12,
    paddingHorizontal: 11,
  },

  searchInput: {
    flex: 1,
    minWidth: 0,
    paddingVertical: 0,
    color: '#1E293B',
    fontSize: 12,
  },

  clearSearch: {
    color: '#64748B',
    fontSize: 23,
    lineHeight: 25,
  },

  headerActions: {
    flexDirection: 'row',
    gap: 7,
  },

  headerIconButton: {
    width: 40,
    height: 40,
    borderRadius: 11,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },

  notificationDot: {
    position: 'absolute',
    top: 8,
    right: 8,
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: '#EF4444',
  },

  // PAGE HEADING

  pageHeading: {
    gap: 7,
  },

  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },

  titleContent: {
    flex: 1,
    minWidth: 0,
    gap: 5,
  },

  pageTitle: {
    color: '#0F172A',
    fontSize: 27,
    fontWeight: '800',
    letterSpacing: -0.6,
  },

  pageDescription: {
    color: '#64748B',
    fontSize: 11,
    lineHeight: 18,
  },

  liveBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: '#FFF7ED',
    borderWidth: 1,
    borderColor: '#FED7AA',
  },

  liveDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: '#EA580C',
  },

  liveBadgeText: {
    color: '#C2410C',
    fontSize: 9,
    fontWeight: '900',
    letterSpacing: 0.5,
  },

  // KPI

  kpiContainer: {
    gap: 11,
  },

  kpiContainerTablet: {
    flexDirection: 'row',
    alignItems: 'stretch',
  },

  kpiCard: {
    flex: 1,
    minWidth: 0,
    backgroundColor: '#FFFFFF',
    borderRadius: 17,
    padding: 16,
    borderWidth: 1,
    borderColor: '#F1F5F9',
    gap: 9,
    elevation: 1,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 4,
  },

  kpiCardTablet: {
    padding: 17,
  },

  kpiHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 5,
  },

  kpiLabel: {
    color: '#94A3B8',
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1,
  },

  kpiIcon: {
    width: 34,
    height: 34,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },

  iconAmber: {
    backgroundColor: '#FFFBEB',
  },

  iconRed: {
    backgroundColor: '#FCEDEA',
  },

  iconGray: {
    backgroundColor: '#F1F5F9',
  },

  kpiValue: {
    color: '#0F172A',
    fontSize: 30,
    fontWeight: '800',
  },

  kpiTrend: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 5,
  },

  kpiTrendText: {
    color: '#92400E',
    fontSize: 11,
    fontWeight: '700',
  },

  redText: {
    color: '#DC2626',
  },

  kpiSubText: {
    color: '#64748B',
    fontSize: 11,
    fontWeight: '600',
  },

  // MAIN ANALYTICS LAYOUT

  mainAnalytics: {
    gap: 20,
  },

  mainAnalyticsDesktop: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },

  primaryColumn: {
    flex: 1.25,
    minWidth: 0,
    gap: 20,
  },

  secondaryColumn: {
    flex: 0.85,
    minWidth: 0,
    gap: 20,
  },

  // COMMON CARD

  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 17,
    borderWidth: 1,
    borderColor: '#F1F5F9',
    gap: 19,
    elevation: 1,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 4,
  },

  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 8,
  },

  sectionHeaderText: {
    flex: 1,
    minWidth: 0,
    gap: 5,
  },

  sectionTitle: {
    color: '#0F172A',
    fontSize: 17,
    fontWeight: '800',
  },

  sectionDescription: {
    color: '#64748B',
    fontSize: 10,
    lineHeight: 16,
  },

  tonightButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#F1F5F9',
    paddingHorizontal: 9,
    paddingVertical: 8,
    borderRadius: 10,
  },

  tonightText: {
    color: '#475569',
    fontSize: 10,
    fontWeight: '700',
  },

  // HEATMAP

  heatmapContainer: {
    gap: 13,
  },

  heatmapRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },

  stationName: {
    width: 83,
    color: '#475569',
    fontSize: 9,
    fontWeight: '700',
  },

  stationLabelSpacer: {
    width: 83,
  },

  heatmapCells: {
    flex: 1,
    minWidth: 0,
    flexDirection: 'row',
    gap: 4,
  },

  heatmapCell: {
    flex: 1,
    minWidth: 0,
    height: 34,
    borderRadius: 7,
  },

  hourLabel: {
    flex: 1,
    textAlign: 'center',
    color: '#94A3B8',
    fontSize: 8,
    fontWeight: '700',
  },

  legendContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 12,
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
    paddingTop: 13,
  },

  legendTitle: {
    color: '#64748B',
    fontSize: 10,
    fontWeight: '700',
  },

  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },

  legendDot: {
    width: 10,
    height: 10,
    borderRadius: 3,
  },

  legendText: {
    color: '#64748B',
    fontSize: 9,
  },

  // INSIGHTS

  insightsSection: {
    gap: 12,
  },

  insightsHeading: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },

  insightsHeadingIcon: {
    width: 36,
    height: 36,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFF7ED',
  },

  insightCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 17,
    padding: 14,
  },

  insightIcon: {
    width: 39,
    height: 39,
    borderRadius: 11,
    backgroundColor: '#F5F0E6',
    alignItems: 'center',
    justifyContent: 'center',
  },

  insightContent: {
    flex: 1,
    minWidth: 0,
    gap: 8,
  },

  insightTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 7,
  },

  insightTitle: {
    color: '#0F172A',
    fontSize: 13,
    fontWeight: '800',
  },

  recommendationBadge: {
    paddingHorizontal: 7,
    paddingVertical: 4,
    borderRadius: 6,
    backgroundColor: '#FFF7ED',
  },

  recommendationBadgeText: {
    color: '#C2410C',
    fontSize: 8,
    fontWeight: '900',
  },

  insightDescription: {
    color: '#475569',
    fontSize: 10,
    lineHeight: 17,
  },

  insightButton: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: 10,
    marginTop: 3,
  },

  insightButtonText: {
    color: '#334155',
    fontSize: 10,
    fontWeight: '800',
  },

  // FORECAST

  forecastHeading: {
    gap: 9,
  },

  forecastTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
  },

  forecastTitleIcon: {
    width: 35,
    height: 35,
    borderRadius: 10,
    backgroundColor: '#FFF7ED',
    alignItems: 'center',
    justifyContent: 'center',
  },

  forecastTitle: {
    color: '#0F172A',
    fontSize: 19,
    fontWeight: '800',
  },

  forecastList: {
    gap: 17,
  },

  forecastItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
  },

  forecastImage: {
    width: 62,
    height: 62,
    borderRadius: 12,
    backgroundColor: '#E2E8F0',
  },

  forecastContent: {
    flex: 1,
    minWidth: 0,
    gap: 5,
  },

  forecastTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 5,
  },

  forecastName: {
    flex: 1,
    minWidth: 0,
    color: '#0F172A',
    fontSize: 11,
    fontWeight: '800',
  },

  forecastRange: {
    color: '#0F172A',
    fontSize: 12,
    fontWeight: '800',
  },

  forecastMeta: {
    color: '#94A3B8',
    fontSize: 9,
  },

  progressBackground: {
    height: 6,
    backgroundColor: '#F1F5F9',
    borderRadius: 5,
    overflow: 'hidden',
    marginTop: 3,
  },

  progressFill: {
    height: '100%',
    backgroundColor: '#8B5A19',
    borderRadius: 5,
  },

  noResults: {
    paddingVertical: 24,
    alignItems: 'center',
    gap: 9,
  },

  noResultsText: {
    color: '#94A3B8',
    fontSize: 11,
    textAlign: 'center',
  },

  // MODEL ACCURACY

  accuracyContainer: {
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
    paddingTop: 18,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },

  accuracyLabel: {
    color: '#94A3B8',
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 1.5,
  },

  accuracyValue: {
    color: '#0F172A',
    fontSize: 26,
    fontWeight: '800',
    marginTop: 4,
  },

  accuracyDescription: {
    color: '#94A3B8',
    fontSize: 9,
    marginTop: 3,
  },

  accuracyRing: {
    width: 49,
    height: 49,
    borderRadius: 25,
    borderWidth: 5,
    borderColor: '#E2E8F0',
    borderTopColor: '#8B5A19',
    borderRightColor: '#8B5A19',
    alignItems: 'center',
    justifyContent: 'center',
    transform: [{ rotate: '-45deg' }],
  },

  accuracyRingInner: {
    width: 27,
    height: 27,
    borderRadius: 14,
    backgroundColor: '#FFFFFF',
  },

  // SUMMARY CARD

  summaryCard: {
    padding: 17,
    borderRadius: 18,
    backgroundColor: '#FFF7ED',
    borderWidth: 1,
    borderColor: '#FED7AA',
    gap: 12,
  },

  summaryHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
  },

  summaryIcon: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: '#FFEDD5',
    alignItems: 'center',
    justifyContent: 'center',
  },

  summaryTitle: {
    color: '#9A3412',
    fontSize: 13,
    fontWeight: '800',
  },

  summaryDescription: {
    color: '#7C2D12',
    fontSize: 10,
    lineHeight: 17,
  },

  summaryFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: '#FED7AA',
  },

  summaryStatusDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: '#EA580C',
  },

  summaryStatus: {
    color: '#9A3412',
    fontSize: 9,
    fontWeight: '700',
  },

  // FOOTER

  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 8,
    paddingTop: 5,
  },

  footerText: {
    color: '#94A3B8',
    fontSize: 10,
  },

  footerVersion: {
    color: '#CBD5E1',
    fontSize: 9,
  },
})
