'use client'

import { useEffect, useRef, useState } from 'react'
import { Animated, ScrollView, Text, View, useWindowDimensions } from './src/lib/native'
import { Sidebar } from './src/components/Sidebar'
import { Header } from './src/components/Header'
import { OverviewScreen } from './src/screens/manager/ai/OverviewScreen'
import { RevenueAnalyticsScreen } from './src/screens/manager/ai/RevenueAnalyticsScreen'
import { RevenueForecastingScreen } from './src/screens/manager/ai/RevenueForecastingScreen'
import { DemandForecastingScreen } from './src/screens/manager/ai/DemandForecastingScreen'
import { ProfitabilityAnalysisScreen } from './src/screens/manager/ai/ProfitabilityAnalysisScreen'
import { InventoryOptimizationScreen } from './src/screens/manager/ai/InventoryOptimizationScreen'
import { AnomalyDetectionScreen } from './src/screens/manager/ai/AnomalyDetectionScreen'
import { RecommendationEngineScreen } from './src/screens/manager/ai/RecommendationEngineScreen'
import { OrderManagementScreen } from './src/screens/manager/operations/OrderManagementScreen'
import { ReservationManagementScreen } from './src/screens/manager/operations/ReservationManagementScreen'
import { TableManagementScreen } from './src/screens/manager/operations/TableManagementScreen'
import { MenuManagementScreen } from './src/screens/manager/operations/MenuManagementScreen'
import { InventoryManagementScreen } from './src/screens/manager/operations/InventoryManagementScreen'
import { StaffManagementScreen } from './src/screens/manager/operations/StaffManagementScreen'
import { FinanceManagementScreen } from './src/screens/manager/operations/FinanceManagementScreen'
import { LogoutModal, MyProfileScreen } from './src/screens/manager/account/AccountViews'
import { logoutSession } from './src/api/client'
import { translations, type Locale } from './src/i18n/translations'
import { colors } from './src/theme/colors'

export default function App() {
  const { width } = useWindowDimensions()
  const [isHydrated, setIsHydrated] = useState(false)
  const isMobile = isHydrated && width <= 760
  const compact = isHydrated && width <= 620
  const tablet = isHydrated && width <= 1100
  const [locale,setLocale]=useState<Locale>('EN')
  const [horizon,setHorizon]=useState<0|1|2>(0)
  const [active,setActive]=useState('Overview')
  const [drawerOpen,setDrawerOpen]=useState(false)
  const [logoutOpen,setLogoutOpen]=useState(false)
  const transition=useRef(new Animated.Value(1)).current
  const t=translations[locale]
  const navigationKeys = ['orders','reservations','tables','menu','inventory','staff','finance','overview','revenueAnalytics','revenueForecast','demandForecast','profitability','inventoryOptimize','anomalies','recommendations','profile','logout'] as const
  const handleLocaleChange = (nextLocale: Locale) => {
    const activeKey = navigationKeys.find((key) => t[key] === active)
    setLocale(nextLocale)
    if (activeKey) setActive(translations[nextLocale][activeKey])
  }
  useEffect(()=>{setIsHydrated(true);transition.setValue(0);Animated.timing(transition,{toValue:1,duration:230}).start()},[active,transition])
  const screen = active===t.overview ? <OverviewScreen locale={locale} horizon={horizon} compact={compact} tablet={tablet} onViewRecommendations={() => setActive(t.recommendations)}/> : active===t.revenueAnalytics ? <RevenueAnalyticsScreen locale={locale}/> : active===t.revenueForecast ? <RevenueForecastingScreen locale={locale} horizon={horizon}/> : active===t.demandForecast ? <DemandForecastingScreen locale={locale} horizon={horizon}/> : active===t.profitability ? <ProfitabilityAnalysisScreen locale={locale}/> : active===t.inventoryOptimize ? <InventoryOptimizationScreen locale={locale} horizon={horizon}/> : active===t.anomalies ? <AnomalyDetectionScreen locale={locale} horizon={horizon}/> : active===t.recommendations ? <RecommendationEngineScreen locale={locale} horizon={horizon}/> : active===t.orders ? <OrderManagementScreen locale={locale}/> : active===t.reservations ? <ReservationManagementScreen locale={locale}/> : active===t.tables ? <TableManagementScreen locale={locale}/> : active===t.menu ? <MenuManagementScreen locale={locale}/> : active===t.inventory ? <InventoryManagementScreen locale={locale}/> : active===t.staff ? <StaffManagementScreen locale={locale}/> : active===t.finance ? <FinanceManagementScreen locale={locale}/> : active===t.profile ? <MyProfileScreen locale={locale}/> : <View style={styles.placeholder}><Text style={styles.placeholderTitle}>{active}</Text></View>
  return <View style={styles.shell}>
    {(!isMobile || drawerOpen) && <Sidebar active={active} onSelect={(item)=>{if(item===t.logout)setLogoutOpen(true);else setActive(item);setDrawerOpen(false)}} locale={locale} open={drawerOpen} isMobile={isMobile} onClose={()=>setDrawerOpen(false)}/>}
    <View className="operly-main" style={{ ...styles.main, marginLeft: isMobile ? 0 : 252 }}>
      <Header title={active===t.overview?t.dashboard:active} locale={locale} onLocaleChange={handleLocaleChange} horizon={horizon} compact={compact} showHorizon={[t.overview,t.revenueForecast,t.demandForecast,t.inventoryOptimize,t.anomalies,t.recommendations].some((item)=>item===active)} onHorizonChange={setHorizon} onMenu={()=>setDrawerOpen(true)}/>
      <ScrollView style={styles.content} contentContainerStyle={styles.contentInner} showsVerticalScrollIndicator={false}>
        <Animated.View style={{opacity:transition,transform:[{translateY:transition.interpolate({inputRange:[0,1],outputRange:[7,0]})}]}}>
          {screen}
        </Animated.View>
      </ScrollView>
    </View>
    <LogoutModal visible={logoutOpen} locale={locale} onClose={()=>setLogoutOpen(false)} onConfirm={()=>{void logoutSession();setLogoutOpen(false);setActive(t.overview)}}/>
  </View>
}
const styles:Record<string,any>={shell:{minHeight:'100vh',display:'flex',flexDirection:'row',backgroundColor:colors.canvas},main:{marginLeft:252,flex:1,minWidth:0,display:'flex',flexDirection:'column',minHeight:'100vh'},content:{flex:1,backgroundColor:'#FAFBFC'},contentInner:{minHeight:'100%',paddingBottom:24},placeholder:{minHeight:500,alignItems:'center',justifyContent:'center'},placeholderIcon:{width:48,height:48,borderRadius:15,backgroundColor:'#FFF3E9',alignItems:'center',justifyContent:'center',marginBottom:14},placeholderGlyph:{color:colors.orange,fontSize:23},placeholderTitle:{fontSize:18,fontWeight:'700',color:colors.text},placeholderText:{fontSize:12,color:'#858B96',marginTop:7}}
