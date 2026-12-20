import React from 'react';
import {
  Image,
  ScrollView,
  StyleSheet,
  Text,
  View,
  Pressable,
  useWindowDimensions,
} from 'react-native';

import {
  BrainCircuit,
  CheckCircle2,
  ChevronDown,
  Lightbulb,
  Sparkles,
  Users,
  Zap,
} from 'lucide-react-native';

import ManagerLayout from '@/components/manager/ManagerLayout';

type Dish = {
  name: string;
  category: string;
  price: string;
  image: string;
  tag: string;
  tagClass?: 'high' | 'risk';
  metric: string;
  change: string;
};

const dishes: Dish[] = [
  {
    name: 'Truffle Risotto',
    category: 'ENTRÉE',
    price: '$32',
    image:
      'https://hebbkx1anhila5yf.public.blob.vercel-storage.com/image-w5jd69lAMSGZcdU7PIJZYewujcWavO.png',
    tag: 'Trending',
    metric: '42%',
    change: '+12%',
  },
  {
    name: 'Deconstructed Caprese',
    category: 'APPETIZER',
    price: '$21',
    image:
      'https://hebbkx1anhila5yf.public.blob.vercel-storage.com/image-w5jd69lAMSGZcdU7PIJZYewujcWavO.png',
    tag: 'High Margin',
    tagClass: 'high',
    metric: 'Stable',
    change: '12 min',
  },
  {
    name: 'Wagyu Striploin',
    category: 'MAINS',
    price: '$85',
    image:
      'https://hebbkx1anhila5yf.public.blob.vercel-storage.com/image-w5jd69lAMSGZcdU7PIJZYewujcWavO.png',
    tag: 'Inventory Risk',
    tagClass: 'risk',
    metric: '-8%',
    change: '26 min',
  },
];

const chartData = [
  { day: 'MON', actual: 35, forecast: 36 },
  { day: 'TUE', actual: 38, forecast: 39 },
  { day: 'WED', actual: 43, forecast: 44 },
  { day: 'THU', actual: 67, forecast: 70 },
  { day: 'FRI', actual: 61, forecast: 65 },
  { day: 'SAT', actual: 58, forecast: 78 },
  { day: 'SUN', actual: 72, forecast: 92 },
];

function SectionTitle({
  title,
  subtitle,
}: {
  title: string;
  subtitle?: string;
}) {
  return (
    <View style={styles.sectionTitle}>
      <Text style={styles.sectionTitleText}>{title}</Text>

      {subtitle ? (
        <Text style={styles.sectionSubtitle}>{subtitle}</Text>
      ) : null}
    </View>
  );
}

/* =====================================================
   ANALYTICS HERO
===================================================== */

function Header() {
  return (
    <View style={styles.header}>
      <View style={styles.headerMain}>
        <View style={styles.eyebrow}>
          <Sparkles size={15} color="#a56e16" />
          <Text style={styles.eyebrowText}>INTELLIGENT INSIGHTS</Text>
        </View>

        <Text style={styles.headerTitle}>
          Culinary Intelligence <Text style={styles.headerItalic}>&</Text>
        </Text>

        <Text style={styles.headerEmphasis}>Forecasting</Text>

        <Text style={styles.headerDescription}>
          Leveraging real demand modeling to optimize your floor, kitchen, and
          inventory. ROMS AI analyzes historical patterns, local events, and
          seasonal trends to predict culinary decisions.
        </Text>
      </View>

      <View style={styles.confidenceCard}>
        <Text style={styles.confidenceLabel}>SYSTEM CONFIDENCE</Text>

        <Text style={styles.confidenceValue}>94.6%</Text>

        <View style={styles.confidenceTrack}>
          <View style={styles.confidenceProgress} />
        </View>
      </View>
    </View>
  );
}

/* =====================================================
   REVENUE CHART
===================================================== */

function RevenueChart() {
  return (
    <View style={styles.card}>
      <View style={styles.chartHeader}>
        <View style={styles.chartHeading}>
          <Text style={styles.cardTitle}>Revenue vs. AI Forecast</Text>

          <Text style={styles.cardSubtitle}>
            7-Day Projection based on regional food festival & weather
          </Text>
        </View>
      </View>

      <View style={styles.legend}>
        <View style={styles.legendItem}>
          <View style={styles.actualLegend} />
          <Text style={styles.legendText}>Actual</Text>
        </View>

        <View style={styles.legendItem}>
          <View style={styles.forecastLegend} />
          <Text style={styles.legendText}>Forecast</Text>
        </View>
      </View>

      <View style={styles.chart}>
        <View style={styles.chartGrid}>
          {[0, 1, 2, 3].map((item) => (
            <View key={item} style={styles.gridLine} />
          ))}
        </View>

        <View style={styles.barContainer}>
          {chartData.map((item) => (
            <View key={item.day} style={styles.barGroup}>
              <View style={styles.bars}>
                <View
                  style={[
                    styles.actualBar,
                    { height: `${item.actual}%` },
                  ]}
                />

                <View
                  style={[
                    styles.forecastBar,
                    { height: `${item.forecast}%` },
                  ]}
                />
              </View>

              <Text style={styles.chartDay}>{item.day}</Text>
            </View>
          ))}
        </View>
      </View>
    </View>
  );
}

/* =====================================================
   AI INSIGHTS
===================================================== */

function InsightRail() {
  return (
    <View style={styles.insightContainer}>
      <View style={styles.inventoryCard}>
        <View style={styles.insightHeading}>
          <Lightbulb size={19} color="#a56e16" />

          <Text style={styles.insightTitle}>Inventory Suggestion</Text>
        </View>

        <Text style={styles.insightDescription}>
          Expected 3% surge in Sea Bass orders this weekend due to the local
          culinary festival. Your current stock covers 1.5 days.
        </Text>

        <Pressable style={styles.executeButton}>
          <Text style={styles.executeButtonText}>Execute Order</Text>

          <ChevronDown size={16} color="#ffffff" />
        </Pressable>
      </View>

      <View style={styles.wasteCard}>
        <Text style={styles.wasteLabel}>WASTE REDUCTION</Text>

        <View style={styles.wasteValueRow}>
          <Text style={styles.wasteValue}>-$1,420</Text>

          <Text style={styles.wastePeriod}>this week</Text>
        </View>

        <View style={styles.wasteIcon}>
          <CheckCircle2 size={24} color="#4d9167" />
        </View>
      </View>
    </View>
  );
}

/* =====================================================
   DISH CARD
===================================================== */

function DishCard({ dish }: { dish: Dish }) {
  const tagStyle =
    dish.tagClass === 'high'
      ? styles.highTag
      : dish.tagClass === 'risk'
        ? styles.riskTag
        : styles.trendingTag;

  const progressWidth = dish.metric === 'Stable' ? '65%' : '42%';

  return (
    <View style={styles.dishCard}>
      <View style={styles.dishImageContainer}>
        <Image
          source={{ uri: dish.image }}
          style={styles.dishImage}
          resizeMode="cover"
        />

        <View style={[styles.dishTag, tagStyle]}>
          <Text style={styles.dishTagText}>{dish.tag}</Text>
        </View>
      </View>

      <View style={styles.dishContent}>
        <View style={styles.dishTitleRow}>
          <View style={styles.dishNameContainer}>
            <Text style={styles.dishCategory}>{dish.category}</Text>

            <Text style={styles.dishName}>{dish.name}</Text>
          </View>

          <Text style={styles.dishPrice}>{dish.price}</Text>
        </View>

        <View style={styles.dishStats}>
          <View style={styles.dishStat}>
            <Text style={styles.dishStatLabel}>DEMAND TREND</Text>

            <Text style={styles.dishStatValue}>{dish.metric}</Text>
          </View>

          <View style={styles.dishStat}>
            <Text style={styles.dishStatLabel}>PREP TIME</Text>

            <Text style={styles.dishStatValue}>{dish.change}</Text>
          </View>
        </View>

        <View style={styles.dishProgressTrack}>
          <View
            style={[
              styles.dishProgress,
              { width: progressWidth },
            ]}
          />
        </View>
      </View>
    </View>
  );
}

/* =====================================================
   DISH PERFORMANCE
===================================================== */

function DishCards() {
  return (
    <View style={styles.dishesSection}>
      <SectionTitle title="Signature Item Performance" />

      <View style={styles.dishFilters}>
        <Pressable style={styles.selectedFilter}>
          <Text style={styles.selectedFilterText}>Popularity</Text>
        </Pressable>

        <Pressable style={styles.normalFilter}>
          <Text style={styles.normalFilterText}>Profitability</Text>
        </Pressable>
      </View>

      <View style={styles.dishList}>
        {dishes.map((dish) => (
          <DishCard key={dish.name} dish={dish} />
        ))}
      </View>
    </View>
  );
}

/* =====================================================
   STAFFING RECOMMENDATION
===================================================== */

function StaffingRecommendation({
  number,
  title,
  description,
}: {
  number: string;
  title: string;
  description: string;
}) {
  return (
    <View style={styles.recommendation}>
      <View style={styles.recommendationNumber}>
        <Text style={styles.recommendationNumberText}>{number}</Text>
      </View>

      <View style={styles.recommendationContent}>
        <Text style={styles.recommendationTitle}>{title}</Text>

        <Text style={styles.recommendationDescription}>
          {description}
        </Text>
      </View>
    </View>
  );
}

/* =====================================================
   KITCHEN HEATMAP
===================================================== */

function HeatmapPanel() {
  return (
    <View style={styles.heatmapPanel}>
      <View style={styles.heatmapHeading}>
        <Text style={styles.heatmapTitle}>KITCHEN WORKLOAD HEATMAP</Text>

        <View style={styles.heatmapStatus} />
      </View>

      <View style={styles.heatmapGrid}>
        {Array.from({ length: 20 }).map((_, index) => {
          const level = (index % 5) + 1;

          return (
            <View
              key={index}
              style={[
                styles.heatCell,
                level === 1 && styles.heat1,
                level === 2 && styles.heat2,
                level === 3 && styles.heat3,
                level === 4 && styles.heat4,
                level === 5 && styles.heat5,
              ]}
            />
          );
        })}
      </View>

      <Text style={styles.heatmapDescription}>
        Predicted Congestion at{' '}
        <Text style={styles.heatmapDescriptionBold}>
          Grill Station @ 20:00
        </Text>
      </Text>
    </View>
  );
}

/* =====================================================
   STAFFING OPTIMIZATION
===================================================== */

function StaffingOptimization() {
  return (
    <View style={styles.staffingCard}>
      <View style={styles.eyebrow}>
        <Users size={16} color="#a56e16" />

        <Text style={styles.eyebrowText}>STAFFING INTELLIGENCE</Text>
      </View>

      <Text style={styles.staffingTitle}>
        Staffing <Text style={styles.headerItalic}>Optimization</Text>
      </Text>

      <Text style={styles.staffingDescription}>
        AI analysis of guest dwell times and course volume suggests you are
        over-staffed on the patio between 2 PM and 4 PM. Re-assigning 2
        servers to the bar section could significantly reduce labor costs.
      </Text>

      <View style={styles.recommendations}>
        <StaffingRecommendation
          number="1"
          title="Peak Arrival Forecast"
          description="Expected 7:15 PM arrival wave"
        />

        <StaffingRecommendation
          number="2"
          title="Floor Efficiency"
          description="Recommended: 12 active floor agents"
        />
      </View>

      <HeatmapPanel />

      <View style={styles.aiChatBubble}>
        <BrainCircuit size={18} color="#a56e16" />

        <Text style={styles.aiChatText}>
          Ask AI: “Show me a plan to reduce labor cost”
        </Text>
      </View>
    </View>
  );
}

/* =====================================================
   ANALYTICS SCREEN
===================================================== */

export default function AnalyticsScreen() {
  const { width } = useWindowDimensions();

  const isWideScreen = width >= 1100;

  return (
    <ManagerLayout
      activeKey="analytics"
      title="AI Analytics"
      subtitle="Intelligent insights and restaurant performance forecasting"
    >
      <View style={styles.screen}>
        <ScrollView
          style={styles.scrollView}
          contentContainerStyle={[
            styles.content,
            isWideScreen && styles.contentWide,
          ]}
          showsVerticalScrollIndicator={false}
        >
          <Header />

          <View
            style={[
              styles.topGrid,
              isWideScreen && styles.topGridWide,
            ]}
          >
            <View style={styles.chartColumn}>
              <RevenueChart />
            </View>

            <View style={styles.insightColumn}>
              <InsightRail />
            </View>
          </View>

          <DishCards />

          <StaffingOptimization />

          <View style={styles.livePill}>
            <Zap size={15} color="#a56e16" />

            <Text style={styles.liveText}>AI Live View</Text>

            <Text style={styles.liveSubtext}>
              ANALYZING FLOOR MOVEMENT
            </Text>
          </View>
        </ScrollView>
      </View>
    </ManagerLayout>
  );
}

/* =====================================================
   STYLES
===================================================== */

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    minWidth: 0,
    backgroundColor: '#f7f5f2',
  },

  scrollView: {
    flex: 1,
    minWidth: 0,
  },

  content: {
    padding: 16,
    paddingBottom: 40,
    gap: 22,
    width: '100%',
  },

  contentWide: {
    padding: 24,
    paddingBottom: 48,
  },

  header: {
    gap: 18,
    width: '100%',
  },

  headerMain: {
    gap: 8,
    maxWidth: 850,
  },

  eyebrow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    flexWrap: 'wrap',
  },

  eyebrowText: {
    color: '#a56e16',
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1.5,
  },

  headerTitle: {
    color: '#29241f',
    fontSize: 27,
    fontWeight: '700',
    lineHeight: 36,
    flexWrap: 'wrap',
  },

  headerItalic: {
    fontStyle: 'italic',
    fontWeight: '400',
  },

  headerEmphasis: {
    color: '#a56e16',
    fontSize: 31,
    fontWeight: '700',
    fontStyle: 'italic',
  },

  headerDescription: {
    color: '#81796f',
    fontSize: 13,
    lineHeight: 21,
    marginTop: 5,
    maxWidth: 850,
  },

  confidenceCard: {
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#eee5d8',
    borderRadius: 12,
    padding: 16,
    gap: 9,
    width: '100%',
    maxWidth: 420,
  },

  confidenceLabel: {
    color: '#91877a',
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1.2,
  },

  confidenceValue: {
    color: '#29241f',
    fontSize: 27,
    fontWeight: '800',
  },

  confidenceTrack: {
    height: 5,
    borderRadius: 5,
    backgroundColor: '#eee5d8',
    overflow: 'hidden',
  },

  confidenceProgress: {
    width: '94.6%',
    height: '100%',
    backgroundColor: '#a56e16',
    borderRadius: 5,
  },

  topGrid: {
    width: '100%',
    gap: 14,
  },

  topGridWide: {
    flexDirection: 'row',
    alignItems: 'stretch',
  },

  chartColumn: {
    flex: 1.5,
    minWidth: 0,
  },

  insightColumn: {
    flex: 1,
    minWidth: 0,
  },

  card: {
    backgroundColor: '#ffffff',
    borderRadius: 13,
    borderWidth: 1,
    borderColor: '#eee5d8',
    padding: 16,
    minWidth: 0,
    flex: 1,
  },

  chartHeader: {
    gap: 5,
  },

  chartHeading: {
    gap: 5,
  },

  cardTitle: {
    color: '#29241f',
    fontSize: 17,
    fontWeight: '700',
  },

  cardSubtitle: {
    color: '#948b80',
    fontSize: 11,
    lineHeight: 17,
  },

  legend: {
    flexDirection: 'row',
    gap: 18,
    marginTop: 16,
    marginBottom: 10,
  },

  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },

  actualLegend: {
    width: 9,
    height: 9,
    borderRadius: 5,
    backgroundColor: '#a56e16',
  },

  forecastLegend: {
    width: 9,
    height: 9,
    borderRadius: 5,
    backgroundColor: '#e6d5bb',
  },

  legendText: {
    color: '#81796f',
    fontSize: 11,
  },

  chart: {
    height: 175,
    justifyContent: 'flex-end',
    position: 'relative',
    minWidth: 0,
  },

  chartGrid: {
    ...StyleSheet.absoluteFill,
    justifyContent: 'space-between',
    paddingBottom: 26,
    paddingTop: 8,
  },

  gridLine: {
    height: 1,
    backgroundColor: '#eee5d8',
  },

  barContainer: {
    height: 150,
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    paddingHorizontal: 2,
  },

  barGroup: {
    flex: 1,
    minWidth: 0,
    alignItems: 'center',
    justifyContent: 'flex-end',
    height: '100%',
  },

  bars: {
    flex: 1,
    width: '65%',
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'center',
    gap: 3,
  },

  actualBar: {
    flex: 1,
    maxWidth: 13,
    backgroundColor: '#a56e16',
    borderTopLeftRadius: 4,
    borderTopRightRadius: 4,
  },

  forecastBar: {
    flex: 1,
    maxWidth: 13,
    backgroundColor: '#e6d5bb',
    borderTopLeftRadius: 4,
    borderTopRightRadius: 4,
  },

  chartDay: {
    color: '#91877a',
    fontSize: 9,
    fontWeight: '700',
    marginTop: 7,
  },

  insightContainer: {
    gap: 12,
    minWidth: 0,
  },

  inventoryCard: {
    backgroundColor: '#fffaf1',
    borderWidth: 1,
    borderColor: '#ead9b8',
    borderRadius: 13,
    padding: 16,
    gap: 13,
  },

  insightHeading: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flexWrap: 'wrap',
  },

  insightTitle: {
    color: '#5d4828',
    fontSize: 14,
    fontWeight: '700',
    flexShrink: 1,
  },

  insightDescription: {
    color: '#76664e',
    fontSize: 12,
    lineHeight: 19,
  },

  executeButton: {
    backgroundColor: '#a56e16',
    borderRadius: 8,
    minHeight: 40,
    paddingHorizontal: 13,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    alignSelf: 'flex-start',
  },

  executeButtonText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '700',
  },

  wasteCard: {
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#eee5d8',
    borderRadius: 13,
    padding: 16,
    gap: 9,
  },

  wasteLabel: {
    color: '#91877a',
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1.2,
  },

  wasteValueRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    flexWrap: 'wrap',
    gap: 8,
  },

  wasteValue: {
    color: '#4d9167',
    fontSize: 26,
    fontWeight: '800',
  },

  wastePeriod: {
    color: '#91877a',
    fontSize: 11,
  },

  wasteIcon: {
    alignSelf: 'flex-end',
  },

  dishesSection: {
    gap: 14,
    minWidth: 0,
  },

  sectionTitle: {
    gap: 5,
  },

  sectionTitleText: {
    color: '#29241f',
    fontSize: 19,
    fontWeight: '800',
  },

  sectionSubtitle: {
    color: '#91877a',
    fontSize: 12,
  },

  dishFilters: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flexWrap: 'wrap',
  },

  selectedFilter: {
    backgroundColor: '#a56e16',
    borderRadius: 7,
    paddingHorizontal: 13,
    paddingVertical: 8,
  },

  selectedFilterText: {
    color: '#ffffff',
    fontSize: 11,
    fontWeight: '700',
  },

  normalFilter: {
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#eee5d8',
    borderRadius: 7,
    paddingHorizontal: 13,
    paddingVertical: 8,
  },

  normalFilterText: {
    color: '#81796f',
    fontSize: 11,
    fontWeight: '600',
  },

  dishList: {
    gap: 13,
    width: '100%',
  },

  dishCard: {
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#eee5d8',
    borderRadius: 13,
    overflow: 'hidden',
    width: '100%',
  },

  dishImageContainer: {
    height: 150,
    backgroundColor: '#e9e2d8',
    position: 'relative',
  },

  dishImage: {
    width: '100%',
    height: '100%',
  },

  dishTag: {
    position: 'absolute',
    top: 12,
    left: 12,
    borderRadius: 6,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },

  trendingTag: {
    backgroundColor: '#a56e16',
  },

  highTag: {
    backgroundColor: '#4d9167',
  },

  riskTag: {
    backgroundColor: '#b65c4c',
  },

  dishTagText: {
    color: '#ffffff',
    fontSize: 10,
    fontWeight: '800',
  },

  dishContent: {
    padding: 15,
    gap: 14,
  },

  dishTitleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 10,
  },

  dishNameContainer: {
    flex: 1,
    minWidth: 0,
    gap: 5,
  },

  dishCategory: {
    color: '#a56e16',
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 1.2,
  },

  dishName: {
    color: '#29241f',
    fontSize: 16,
    fontWeight: '700',
    flexShrink: 1,
  },

  dishPrice: {
    color: '#29241f',
    fontSize: 17,
    fontWeight: '800',
  },

  dishStats: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 10,
  },

  dishStat: {
    flex: 1,
    minWidth: 0,
    gap: 5,
  },

  dishStatLabel: {
    color: '#91877a',
    fontSize: 9,
    fontWeight: '700',
    letterSpacing: 0.7,
  },

  dishStatValue: {
    color: '#4b4339',
    fontSize: 13,
    fontWeight: '700',
  },

  dishProgressTrack: {
    height: 5,
    backgroundColor: '#eee5d8',
    borderRadius: 5,
    overflow: 'hidden',
  },

  dishProgress: {
    height: '100%',
    backgroundColor: '#a56e16',
    borderRadius: 5,
  },

  staffingCard: {
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#eee5d8',
    borderRadius: 14,
    padding: 17,
    gap: 15,
    minWidth: 0,
  },

  staffingTitle: {
    color: '#29241f',
    fontSize: 23,
    fontWeight: '800',
    flexWrap: 'wrap',
  },

  staffingDescription: {
    color: '#81796f',
    fontSize: 12,
    lineHeight: 20,
  },

  recommendations: {
    gap: 12,
  },

  recommendation: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: '#faf8f5',
    borderRadius: 9,
    padding: 12,
  },

  recommendationNumber: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: '#f0e4d0',
    alignItems: 'center',
    justifyContent: 'center',
  },

  recommendationNumberText: {
    color: '#a56e16',
    fontWeight: '800',
    fontSize: 13,
  },

  recommendationContent: {
    flex: 1,
    minWidth: 0,
    gap: 4,
  },

  recommendationTitle: {
    color: '#40372e',
    fontSize: 12,
    fontWeight: '800',
  },

  recommendationDescription: {
    color: '#91877a',
    fontSize: 11,
    flexShrink: 1,
  },

  heatmapPanel: {
    backgroundColor: '#faf8f5',
    borderRadius: 10,
    padding: 13,
    gap: 13,
    minWidth: 0,
  },

  heatmapHeading: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },

  heatmapTitle: {
    color: '#81796f',
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 1,
    flexShrink: 1,
  },

  heatmapStatus: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: '#4d9167',
  },

  heatmapGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    width: '100%',
  },

  heatCell: {
    width: '17%',
    minWidth: 0,
    height: 24,
    borderRadius: 4,
  },

  heat1: {
    backgroundColor: '#f1e6d5',
  },

  heat2: {
    backgroundColor: '#e9cda5',
  },

  heat3: {
    backgroundColor: '#d9a66b',
  },

  heat4: {
    backgroundColor: '#bf794c',
  },

  heat5: {
    backgroundColor: '#a94e3f',
  },

  heatmapDescription: {
    color: '#81796f',
    fontSize: 10,
    lineHeight: 16,
  },

  heatmapDescriptionBold: {
    color: '#40372e',
    fontWeight: '800',
  },

  aiChatBubble: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    backgroundColor: '#fffaf1',
    borderWidth: 1,
    borderColor: '#ead9b8',
    borderRadius: 9,
    padding: 12,
  },

  aiChatText: {
    color: '#765a2d',
    fontSize: 11,
    fontWeight: '600',
    flex: 1,
    minWidth: 0,
  },

  livePill: {
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    flexWrap: 'wrap',
    gap: 8,
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#eee5d8',
    borderRadius: 30,
    paddingHorizontal: 14,
    paddingVertical: 10,
    maxWidth: '100%',
  },

  liveText: {
    color: '#40372e',
    fontSize: 11,
    fontWeight: '800',
  },

  liveSubtext: {
    color: '#a39a8e',
    fontSize: 8,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
});