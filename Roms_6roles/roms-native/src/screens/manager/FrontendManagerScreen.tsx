import { useState } from 'react'
import { ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useAuth } from '@/hooks/useAuth'
import { Sidebar } from '@/frontendManager/components/Sidebar'
import { Header } from '@/frontendManager/components/Header'
import type { Locale } from '@/frontendManager/i18n/translations'
import { translations } from '@/frontendManager/i18n/translations'
import { OverviewScreen as Overview } from '@/frontendManager/screens/manager/ai/OverviewScreen'
import { RevenueAnalyticsScreen } from '@/frontendManager/screens/manager/ai/RevenueAnalyticsScreen'
import { RevenueForecastingScreen } from '@/frontendManager/screens/manager/ai/RevenueForecastingScreen'
import { DemandForecastingScreen } from '@/frontendManager/screens/manager/ai/DemandForecastingScreen'
import { ProfitabilityAnalysisScreen } from '@/frontendManager/screens/manager/ai/ProfitabilityAnalysisScreen'
import { InventoryOptimizationScreen } from '@/frontendManager/screens/manager/ai/InventoryOptimizationScreen'
import { AnomalyDetectionScreen } from '@/frontendManager/screens/manager/ai/AnomalyDetectionScreen'
import { RecommendationEngineScreen } from '@/frontendManager/screens/manager/ai/RecommendationEngineScreen'
import { OrderManagementScreen } from '@/frontendManager/screens/manager/operations/OrderManagementScreen'
import { ReservationManagementScreen } from '@/frontendManager/screens/manager/operations/ReservationManagementScreen'
import { TableManagementScreen } from '@/frontendManager/screens/manager/operations/TableManagementScreen'
import { MenuManagementScreen } from '@/frontendManager/screens/manager/operations/MenuManagementScreen'
import { InventoryManagementScreen } from '@/frontendManager/screens/manager/operations/InventoryManagementScreen'
import { StaffManagementScreen } from '@/frontendManager/screens/manager/operations/StaffManagementScreen'
import { FinanceManagementScreen } from '@/frontendManager/screens/manager/operations/FinanceManagementScreen'
import { MyProfileScreen, LogoutModal } from '@/frontendManager/screens/manager/account/AccountViews'

type ScreenProps = {
  locale: Locale
  horizon: 0 | 1 | 2
  onViewRecommendations: () => void
}

function OverviewWrapper({ locale, horizon, onViewRecommendations }: ScreenProps) {
  return <Overview locale={locale} horizon={horizon} compact={false} tablet={false} onViewRecommendations={onViewRecommendations} />
}

const componentByKey: Record<string, React.ComponentType<ScreenProps>> = {
  overview: OverviewWrapper,
  revenueAnalytics: RevenueAnalyticsScreen as React.ComponentType<ScreenProps>,
  revenueForecast: RevenueForecastingScreen as React.ComponentType<ScreenProps>,
  demandForecast: DemandForecastingScreen as React.ComponentType<ScreenProps>,
  profitability: ProfitabilityAnalysisScreen as React.ComponentType<ScreenProps>,
  inventoryOptimize: InventoryOptimizationScreen as React.ComponentType<ScreenProps>,
  anomalies: AnomalyDetectionScreen as React.ComponentType<ScreenProps>,
  recommendations: RecommendationEngineScreen as React.ComponentType<ScreenProps>,
  orders: OrderManagementScreen as React.ComponentType<ScreenProps>,
  reservations: ReservationManagementScreen as React.ComponentType<ScreenProps>,
  tables: TableManagementScreen as React.ComponentType<ScreenProps>,
  menu: MenuManagementScreen as React.ComponentType<ScreenProps>,
  inventory: InventoryManagementScreen as React.ComponentType<ScreenProps>,
  staff: StaffManagementScreen as React.ComponentType<ScreenProps>,
  finance: FinanceManagementScreen as React.ComponentType<ScreenProps>,
  profile: MyProfileScreen as React.ComponentType<ScreenProps>,
}

const titles: Record<string, keyof typeof translations.EN> = {
  overview: 'overview', revenueAnalytics: 'revenueAnalytics', revenueForecast: 'revenueForecast', demandForecast: 'demandForecast',
  profitability: 'profitability', inventoryOptimize: 'inventoryOptimize', anomalies: 'anomalies', recommendations: 'recommendations',
  orders: 'orders', reservations: 'reservations', tables: 'tables', menu: 'menu', inventory: 'inventory', staff: 'staff', finance: 'finance', profile: 'profile',
}

export default function FrontendManagerScreen() {
  const width = useWindowDimensions().width
  const isMobile = width < 900
  const [active, setActive] = useState('overview')
  const [locale, setLocale] = useState<Locale>('EN')
  const [horizon, setHorizon] = useState<0 | 1 | 2>(0)
  const [menuOpen, setMenuOpen] = useState(false)
  const [logoutOpen, setLogoutOpen] = useState(false)
  const { logout } = useAuth()
  const title = String(translations[locale][titles[active]] ?? active)
  const ActiveScreen = componentByKey[active] ?? OverviewWrapper

  const select = (key: string) => {
    if (key === 'logout') setLogoutOpen(true)
    else if (componentByKey[key]) setActive(key)
    setMenuOpen(false)
  }

  return (
    <SafeAreaView edges={['top']} style={styles.root}>
      {!isMobile ? <View style={styles.desktopRail}><Sidebar active={active} onSelect={select} locale={locale} open isMobile={false} onClose={() => {}} /></View> : null}
      <View style={styles.main}>
        <Header title={title} locale={locale} onLocaleChange={setLocale} horizon={horizon} compact={isMobile} showHorizon={active.includes('Forecast') || active === 'overview' || active === 'demandForecast' || active === 'inventoryOptimize'} onHorizonChange={setHorizon} onMenu={() => setMenuOpen(true)} />
        <ScrollView style={styles.content} contentContainerStyle={styles.contentInner}>
          <ActiveScreen key={active} locale={locale} horizon={horizon} onViewRecommendations={() => setActive('recommendations')} />
        </ScrollView>
      </View>
      {isMobile && menuOpen ? <Sidebar active={active} onSelect={select} locale={locale} open isMobile onClose={() => setMenuOpen(false)} /> : null}
      <LogoutModal visible={logoutOpen} locale={locale} onClose={() => setLogoutOpen(false)} onConfirm={() => { setLogoutOpen(false); void logout() }} />
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  root: { flex: 1, flexDirection: 'row', backgroundColor: '#FFFFFF', minHeight: 0, minWidth: 0 },
  desktopRail: { width: 252, position: 'relative', backgroundColor: '#101114' },
  main: { flex: 1, minWidth: 0, minHeight: 0 },
  content: { flex: 1 },
  contentInner: { minHeight: '100%' },
})
