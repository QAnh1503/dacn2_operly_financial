
// import React, { useEffect, useMemo, useState } from 'react'
// import {
//   ActivityIndicator,
//   Pressable,
//   RefreshControl,
//   ScrollView,
//   StyleSheet,
//   Text,
//   View,
//   useWindowDimensions,
// } from 'react-native'
// import { useNavigation } from '@react-navigation/native'
// import { useQuery } from '@tanstack/react-query'

// import {
//   Activity,
//   AlertCircle,
//   ArrowRight,
//   ArrowUpRight,
//   Calendar,
//   CheckCircle2,
//   Clock,
//   Clock3,
//   Gauge,
//   Layers,
//   Package,
//   RefreshCw,
//   Sparkles,
//   TrendingDown,
//   TrendingUp,
//   Users,
//   UtensilsCrossed,
//   WalletCards,
//   Zap,
// } from 'lucide-react-native'

// import { analyticsService } from '@/services/modules/analyticsService'
// import { useManagerLocale } from '@/contexts/ManagerLocaleContext'
// import ManagerLayout from '@/components/manager/ManagerLayout'
// import ManagerPageHeading from '@/components/manager/ManagerPageHeading'
// import { ROUTES } from '@/constants/routes'

// type ChartPeriod = '7D' | '30D'

// const COLORS = {
//   background: '#f7f5f2',
//   white: '#ffffff',
//   text: '#1a1714',
//   muted: '#78716c',
//   border: '#e7e2dc',
//   orange: '#ea580c',
//   orangeLight: '#fff7ed',
//   green: '#16a34a',
//   greenLight: '#ecfdf5',
//   red: '#dc2626',
//   redLight: '#fef2f2',
//   amber: '#b45309',
//   amberLight: '#fef3c7',
//   dark: '#1c1917',
// }

// const formatMoney = (value: number) =>
//   new Intl.NumberFormat('en-US', {
//     style: 'currency',
//     currency: 'USD',
//     maximumFractionDigits: 2,
//   }).format(Number(value) || 0)

// export default function OverviewScreen() {
//   const navigation = useNavigation()
//   const { t } = useManagerLocale()
//   const { width } = useWindowDimensions()

//   const isMobile = width < 600
//   const isTablet = width >= 600 && width < 1024
//   const isDesktop = width >= 1024

//   const [chartPeriod, setChartPeriod] = useState<ChartPeriod>('7D')
//   const [selectedPoint, setSelectedPoint] = useState<number | null>(null)
//   const [toast, setToast] = useState<string | null>(null)

//   const {
//     data: stats,
//     isLoading,
//     isError,
//     isFetching,
//     refetch,
//   } = useQuery({
//     queryKey: ['analytics', 'overview'],
//     queryFn: analyticsService.getOverview,
//     refetchInterval: 15000,
//   })

//   useEffect(() => {
//     if (!toast) return

//     const timeout = setTimeout(() => {
//       setToast(null)
//     }, 3000)

//     return () => clearTimeout(timeout)
//   }, [toast])

//   const showToast = (message: string) => {
//     setToast(message)
//   }

//   const navigateTo = (route: string) => {
//     navigation.navigate(route as never)
//   }

//   const chartData = useMemo(() => {
//     if (!stats?.chart?.data) return []

//     const rawData = stats.chart.data

//     // Lưu ý: 30D hiện vẫn dùng dữ liệu được backend trả về.
//     // Khi backend có API riêng cho 30 ngày, hãy thay dữ liệu tại đây.
//     return rawData.map((value) => Number(value) || 0)
//   }, [stats?.chart])

//   const chartLabels = stats?.chart?.labels ?? []

//   const chartMax = Math.max(...chartData, 10)

//   const chartTotal = chartData.reduce(
//     (total, value) => total + value,
//     0,
//   )

//   const handleRefresh = () => {
//     refetch()

//     showToast(
//       t(
//         'Đã làm mới dữ liệu vận hành!',
//         'Operations data refreshed!',
//       ),
//     )
//   }

//   // Responsive KPI card width
//   const kpiCardWidth = isDesktop
//     ? '23.5%'
//     : isTablet
//       ? '48.5%'
//       : '100%'

//   const pagePadding = isMobile ? 12 : isTablet ? 18 : 24

//   // Loading
//   if (isLoading) {
//     return (
//       <ManagerLayout activeKey="overview">
//         <View style={styles.centerScreen}>
//           <ActivityIndicator
//             size="large"
//             color={COLORS.orange}
//           />

//           <Text style={styles.stateText}>
//             {t(
//               'Đang kết nối trung tâm vận hành và tải dữ liệu...',
//               'Connecting to Operations Command Center...',
//             )}
//           </Text>
//         </View>
//       </ManagerLayout>
//     )
//   }

//   // Error
//   if (isError || !stats) {
//     return (
//       <ManagerLayout activeKey="overview">
//         <View style={styles.centerScreen}>
//           <AlertCircle
//             size={42}
//             color={COLORS.red}
//           />

//           <Text style={styles.errorTitle}>
//             {t(
//               'Không thể tải dữ liệu vận hành',
//               'Failed to Load Operations Data',
//             )}
//           </Text>

//           <Text style={styles.stateText}>
//             {t(
//               'Vui lòng kiểm tra lại kết nối backend hoặc thử tải lại.',
//               'Please verify backend server status or click retry.',
//             )}
//           </Text>

//           <Pressable
//             style={styles.primaryButton}
//             onPress={() => refetch()}
//           >
//             <RefreshCw
//               size={16}
//               color={COLORS.white}
//             />

//             <Text style={styles.primaryButtonText}>
//               {t('Tải lại', 'Retry')}
//             </Text>
//           </Pressable>
//         </View>
//       </ManagerLayout>
//     )
//   }

//   return (
//     <ManagerLayout activeKey="overview">
//       <View style={styles.screen}>
//         <ScrollView
//           style={styles.scrollView}
//           contentContainerStyle={[
//             styles.scrollContent,
//             {
//               paddingHorizontal: pagePadding,
//             },
//           ]}
//           showsVerticalScrollIndicator={false}
//           refreshControl={
//             <RefreshControl
//               refreshing={isFetching}
//               onRefresh={handleRefresh}
//               tintColor={COLORS.orange}
//               colors={[COLORS.orange]}
//             />
//           }
//         >
//           {/* PAGE HEADING */}
//           <ManagerPageHeading
//             eyebrow={t(
//               'VẬN HÀNH THÔNG MINH THỜI GIAN THỰC',
//               'INTELLIGENT RESTAURANT OPERATIONS',
//             )}
//             title={t(
//               'Tổng quan vận hành',
//               'Operations Command Center',
//             )}
//             description={t(
//               'Theo dõi nhịp vận hành thời gian thực, quản lý đơn hàng bàn đang mở và tối ưu năng suất làm việc.',
//               'Real-time operational pulse, active dining sessions, inventory health alerts, and kitchen queue monitoring.',
//             )}
//             actions={
//               <>
//                 <Pressable
//                   style={styles.secondaryButton}
//                   onPress={handleRefresh}
//                 >
//                   <RefreshCw
//                     size={15}
//                     color={COLORS.text}
//                   />

//                   <Text style={styles.secondaryButtonText}>
//                     {t('Làm mới', 'Refresh')}
//                   </Text>
//                 </Pressable>

//                 <Pressable
//                   style={styles.secondaryButton}
//                   onPress={() =>
//                     navigateTo(ROUTES.MANAGER.FLOOR_MAP)
//                   }
//                 >
//                   <Layers
//                     size={15}
//                     color={COLORS.text}
//                   />

//                   <Text style={styles.secondaryButtonText}>
//                     {t('Sơ đồ bàn', 'Floor Map')}
//                   </Text>
//                 </Pressable>

//                 <Pressable
//                   style={styles.primaryButton}
//                   onPress={() =>
//                     navigateTo(ROUTES.MANAGER.ANALYTICS)
//                   }
//                 >
//                   <Sparkles
//                     size={15}
//                     color={COLORS.white}
//                   />

//                   <Text style={styles.primaryButtonText}>
//                     {t('Phân tích AI', 'AI Insights')}
//                   </Text>
//                 </Pressable>
//               </>
//             }
//           />

//           {/* KPI */}
//           <View style={styles.section}>
//             <Text style={styles.sectionTitle}>
//               {t(
//                 'Trung tâm chỉ số vận hành',
//                 'Operations Overview',
//               )}
//             </Text>

//             <View style={styles.kpiGrid}>
//               {/* REVENUE */}
//               <Pressable
//                 style={[
//                   styles.kpiCard,
//                   { width: kpiCardWidth },
//                 ]}
//                 onPress={() =>
//                   navigateTo(ROUTES.MANAGER.ORDERS)
//                 }
//               >
//                 <View style={styles.kpiTop}>
//                   <View
//                     style={[
//                       styles.kpiIcon,
//                       { backgroundColor: COLORS.orangeLight },
//                     ]}
//                   >
//                     <WalletCards
//                       size={21}
//                       color={COLORS.orange}
//                     />
//                   </View>

//                   <View style={styles.jumpBadge}>
//                     <Text style={styles.jumpText}>
//                       {t('Đơn hàng', 'Billing')}
//                     </Text>

//                     <ArrowUpRight
//                       size={13}
//                       color={COLORS.muted}
//                     />
//                   </View>
//                 </View>

//                 <Text style={styles.kpiLabel}>
//                   {t('DOANH THU HÔM NAY', "TODAY'S REVENUE")}
//                 </Text>

//                 <Text
//                   style={[
//                     styles.kpiValue,
//                     isMobile && styles.kpiValueMobile,
//                   ]}
//                   numberOfLines={1}
//                   adjustsFontSizeToFit
//                 >
//                   {formatMoney(stats.kpi.revenue.value)}
//                 </Text>

//                 <View style={styles.kpiDetail}>
//                   {stats.kpi.revenue.growth >= 0 ? (
//                     <TrendingUp
//                       size={15}
//                       color={COLORS.green}
//                     />
//                   ) : (
//                     <TrendingDown
//                       size={15}
//                       color={COLORS.red}
//                     />
//                   )}

//                   <Text
//                     style={[
//                       styles.trendText,
//                       {
//                         color:
//                           stats.kpi.revenue.growth >= 0
//                             ? COLORS.green
//                             : COLORS.red,
//                       },
//                     ]}
//                   >
//                     {stats.kpi.revenue.growth >= 0 ? '+' : ''}
//                     {stats.kpi.revenue.growth.toFixed(1)}%
//                   </Text>

//                   <Text style={styles.mutedDetail}>
//                     {t('so với hôm qua', 'vs yesterday')}
//                   </Text>
//                 </View>
//               </Pressable>

//               {/* GUESTS */}
//               <Pressable
//                 style={[
//                   styles.kpiCard,
//                   { width: kpiCardWidth },
//                 ]}
//                 onPress={() =>
//                   navigateTo(ROUTES.MANAGER.FLOOR_MAP)
//                 }
//               >
//                 <View style={styles.kpiTop}>
//                   <View
//                     style={[
//                       styles.kpiIcon,
//                       { backgroundColor: COLORS.greenLight },
//                     ]}
//                   >
//                     <Users
//                       size={21}
//                       color="#059669"
//                     />
//                   </View>

//                   <View style={styles.jumpBadge}>
//                     <Text style={styles.jumpText}>
//                       {t('Sơ đồ bàn', 'Floor')}
//                     </Text>

//                     <ArrowUpRight
//                       size={13}
//                       color={COLORS.muted}
//                     />
//                   </View>
//                 </View>

//                 <Text style={styles.kpiLabel}>
//                   {t(
//                     'LƯỢNG KHÁCH TRONG NGÀY',
//                     'GUEST HEADCOUNT',
//                   )}
//                 </Text>

//                 <Text style={styles.kpiValue}>
//                   {stats.kpi.guests.value}{' '}
//                   <Text style={styles.kpiUnit}>
//                     {t('khách', 'guests')}
//                   </Text>
//                 </Text>

//                 <View style={styles.kpiDetail}>
//                   <Activity
//                     size={15}
//                     color="#059669"
//                   />

//                   <Text style={styles.neutralDetail}>
//                     {stats.kpi.guests.capacity}%{' '}
//                     {t(
//                       'công suất sàn bàn đang dùng',
//                       'capacity utilized',
//                     )}
//                   </Text>
//                 </View>
//               </Pressable>

//               {/* PENDING ORDERS */}
//               <Pressable
//                 style={[
//                   styles.kpiCard,
//                   { width: kpiCardWidth },
//                 ]}
//                 onPress={() =>
//                   navigateTo(ROUTES.MANAGER.ORDERS)
//                 }
//               >
//                 <View style={styles.kpiTop}>
//                   <View
//                     style={[
//                       styles.kpiIcon,
//                       { backgroundColor: COLORS.amberLight },
//                     ]}
//                   >
//                     <Clock3
//                       size={21}
//                       color={COLORS.amber}
//                     />
//                   </View>

//                   <View style={styles.jumpBadge}>
//                     <Text style={styles.jumpText}>
//                       {t('Hàng đợi', 'Queue')}
//                     </Text>

//                     <ArrowUpRight
//                       size={13}
//                       color={COLORS.muted}
//                     />
//                   </View>
//                 </View>

//                 <Text style={styles.kpiLabel}>
//                   {t('ĐƠN CHỜ BẾP', 'PENDING ORDERS')}
//                 </Text>

//                 <Text style={styles.kpiValue}>
//                   {stats.kpi.pendingOrders.value}{' '}
//                   <Text style={styles.kpiUnit}>
//                     {t('đơn', 'orders')}
//                   </Text>
//                 </Text>

//                 <View style={styles.kpiDetail}>
//                   <Clock
//                     size={15}
//                     color={COLORS.amber}
//                   />

//                   <Text style={styles.neutralDetail}>
//                     {t('Thời gian xử lý TB:', 'Avg prep time:')}{' '}
//                     <Text style={styles.boldText}>
//                       {stats.kpi.pendingOrders.avgTime}
//                     </Text>
//                   </Text>
//                 </View>
//               </Pressable>

//               {/* INVENTORY */}
//               <Pressable
//                 style={[
//                   styles.kpiCard,
//                   { width: kpiCardWidth },
//                 ]}
//                 onPress={() =>
//                   navigateTo(ROUTES.MANAGER.INVENTORY)
//                 }
//               >
//                 <View style={styles.kpiTop}>
//                   <View
//                     style={[
//                       styles.kpiIcon,
//                       { backgroundColor: COLORS.redLight },
//                     ]}
//                   >
//                     <Package
//                       size={21}
//                       color={COLORS.red}
//                     />
//                   </View>

//                   <View style={styles.jumpBadge}>
//                     <Text style={styles.jumpText}>
//                       {t('Kho', 'Stock')}
//                     </Text>

//                     <ArrowUpRight
//                       size={13}
//                       color={COLORS.muted}
//                     />
//                   </View>
//                 </View>

//                 <Text style={styles.kpiLabel}>
//                   {t('CẢNH BÁO TỒN KHO', 'INVENTORY HEALTH')}
//                 </Text>

//                 <Text
//                   style={[
//                     styles.kpiValue,
//                     {
//                       color:
//                         stats.kpi.inventory.lowStock > 0
//                           ? COLORS.red
//                           : COLORS.text,
//                     },
//                   ]}
//                 >
//                   {stats.kpi.inventory.lowStock}{' '}
//                   <Text style={styles.kpiUnit}>
//                     {t('mặt hàng', 'items')}
//                   </Text>
//                 </Text>

//                 <View style={styles.kpiDetail}>
//                   <AlertCircle
//                     size={15}
//                     color={
//                       stats.kpi.inventory.lowStock > 0
//                         ? COLORS.red
//                         : COLORS.green
//                     }
//                   />

//                   <Text
//                     style={[
//                       styles.trendText,
//                       {
//                         color:
//                           stats.kpi.inventory.lowStock > 0
//                             ? COLORS.red
//                             : COLORS.green,
//                       },
//                     ]}
//                   >
//                     {stats.kpi.inventory.lowStock > 0
//                       ? t(
//                           'Cần bổ sung nhập hàng gấp',
//                           'Urgent restock needed',
//                         )
//                       : t(
//                           'Tất cả mức tồn ổn định',
//                           'All inventory safe',
//                         )}
//                   </Text>
//                 </View>
//               </Pressable>
//             </View>
//           </View>

//           {/* REVENUE CHART */}
//           <View style={styles.chartCard}>
//             <View style={styles.chartHeader}>
//               <View style={styles.chartHeadingContent}>
//                 <Text style={styles.cardTitle}>
//                   {t(
//                     'Hiệu suất doanh thu',
//                     'Revenue Performance',
//                   )}
//                 </Text>

//                 <Text style={styles.cardSubtitle}>
//                   {chartPeriod === '7D'
//                     ? t(
//                         'Tổng hợp doanh thu 7 ngày gần nhất',
//                         'Revenue over past 7 days',
//                       )
//                     : t(
//                         'Dữ liệu doanh thu 30 ngày',
//                         '30-day revenue data',
//                       )}
//                 </Text>
//               </View>

//               <View style={styles.periodToggle}>
//                 <Pressable
//                   style={[
//                     styles.periodButton,
//                     chartPeriod === '7D' &&
//                       styles.periodButtonActive,
//                   ]}
//                   onPress={() => {
//                     setChartPeriod('7D')
//                     setSelectedPoint(null)
//                   }}
//                 >
//                   <Text
//                     style={[
//                       styles.periodButtonText,
//                       chartPeriod === '7D' &&
//                         styles.periodButtonTextActive,
//                     ]}
//                   >
//                     {t('7 ngày', '7 Days')}
//                   </Text>
//                 </Pressable>

//                 <Pressable
//                   style={[
//                     styles.periodButton,
//                     chartPeriod === '30D' &&
//                       styles.periodButtonActive,
//                   ]}
//                   onPress={() => {
//                     setChartPeriod('30D')
//                     setSelectedPoint(null)
//                   }}
//                 >
//                   <Text
//                     style={[
//                       styles.periodButtonText,
//                       chartPeriod === '30D' &&
//                         styles.periodButtonTextActive,
//                     ]}
//                   >
//                     {t('30 ngày', '30 Days')}
//                   </Text>
//                 </Pressable>
//               </View>
//             </View>

//             <View style={styles.chartSummary}>
//               <Text style={styles.chartSummaryLabel}>
//                 {t(
//                   'Tổng doanh thu hiển thị',
//                   'Displayed revenue total',
//                 )}
//               </Text>

//               <Text style={styles.chartSummaryValue}>
//                 {formatMoney(chartTotal)}
//               </Text>
//             </View>

//             <View style={styles.chartArea}>
//               {chartData.map((value, index) => {
//                 const barHeight = Math.max(
//                   (value / chartMax) * 135,
//                   4,
//                 )

//                 const label =
//                   chartLabels[index] || `D${index + 1}`

//                 const isSelected = selectedPoint === index

//                 return (
//                   <Pressable
//                     key={`${label}-${index}`}
//                     style={styles.chartColumn}
//                     onPress={() =>
//                       setSelectedPoint(
//                         isSelected ? null : index,
//                       )
//                     }
//                   >
//                     {isSelected && (
//                       <Text style={styles.chartTooltip}>
//                         {formatMoney(value)}
//                       </Text>
//                     )}

//                     <View style={styles.chartBarTrack}>
//                       <View
//                         style={[
//                           styles.chartBar,
//                           {
//                             height: barHeight,
//                             backgroundColor: isSelected
//                               ? '#c2410c'
//                               : COLORS.orange,
//                           },
//                         ]}
//                       />
//                     </View>

//                     <Text
//                       numberOfLines={1}
//                       style={[
//                         styles.chartLabel,
//                         isSelected && styles.chartLabelSelected,
//                       ]}
//                     >
//                       {label}
//                     </Text>
//                   </Pressable>
//                 )
//               })}
//             </View>
//           </View>

//           {/* AI INSIGHTS */}
//           <View style={styles.insightCard}>
//             <View style={styles.insightHeader}>
//               <Sparkles
//                 size={18}
//                 color="#fb923c"
//               />

//               <Text style={styles.insightHeaderText}>
//                 {t(
//                   'DỰ BÁO TRÍ TUỆ AI',
//                   'AI SMART INSIGHTS',
//                 )}
//               </Text>
//             </View>

//             <View style={styles.insightBlock}>
//               <Text style={styles.insightBlockTitle}>
//                 {t(
//                   'TỐI ƯU NHÂN SỰ GIỜ CAO ĐIỂM',
//                   'LABOR OPTIMIZATION',
//                 )}
//               </Text>

//               <Text style={styles.insightBlockText}>
//                 {t(
//                   'Dự báo lượng đơn hàng sẽ tăng vọt 20% vào khung giờ 19:00 - 20:30 tối nay. Đề xuất điều động thêm 2 nhân viên phục vụ từ 18:30.',
//                   'Expected 20% spike in orders at 7:00 PM tonight. Suggested deploying 2 extra floor staff from 6:30 PM.',
//                 )}
//               </Text>
//             </View>

//             <View style={styles.insightBlock}>
//               <Text style={styles.insightBlockTitle}>
//                 {t('MÓN ĂN XU HƯỚNG CAO', 'MENU TRENDING')}
//               </Text>

//               <Text style={styles.insightBlockText}>
//                 {t(
//                   "Món 'Mushroom Truffle Risotto' và 'Cá hồi Na Uy' đang có lượt gọi tăng 48% so với tuần trước. Đảm bảo Bếp chuẩn bị thêm +15 suất.",
//                   '“Mushroom Truffle Risotto” is trending 48% higher than last Thursday. Ensure kitchen prep for +15 units.',
//                 )}
//               </Text>
//             </View>

//             <Pressable
//               style={styles.insightButton}
//               onPress={() => {
//                 navigateTo(ROUTES.MANAGER.SCHEDULING)

//                 showToast(
//                   t(
//                     'Chuyển sang điều chỉnh lịch phân ca!',
//                     'Navigating to Shift Scheduling!',
//                   ),
//                 )
//               }}
//             >
//               <Calendar
//                 size={15}
//                 color={COLORS.white}
//               />

//               <Text style={styles.primaryButtonText}>
//                 {t(
//                   'Tự động cân bằng phân ca',
//                   'Automate Schedule Balancing',
//                 )}
//               </Text>
//             </Pressable>
//           </View>

//           {/* LIVE ORDERS */}
//           <View style={styles.liveSection}>
//             <View style={styles.liveHeader}>
//               <View style={styles.liveHeadingContent}>
//                 <Text style={styles.cardTitle}>
//                   {t(
//                     'Đơn hàng đang xử lý thời gian thực',
//                     'Live Order Queue',
//                   )}
//                 </Text>

//                 <Text style={styles.cardSubtitle}>
//                   {t(
//                     'Theo dõi tiến độ ra món của các bàn ăn đang dùng bữa trực tiếp tại nhà hàng',
//                     'Real-time dining session tickets currently active across tables',
//                   )}
//                 </Text>
//               </View>

//               <View style={styles.livePill}>
//                 <View style={styles.liveDot} />

//                 <Text style={styles.livePillText}>
//                   LIVE · {stats.liveOrders.length}{' '}
//                   {t('đơn', 'active')}
//                 </Text>
//               </View>
//             </View>

//             {stats.liveOrders.length === 0 ? (
//               <View style={styles.emptyOrders}>
//                 <CheckCircle2
//                   size={32}
//                   color={COLORS.green}
//                 />

//                 <Text style={styles.emptyOrdersText}>
//                   {t(
//                     'Hiện không có đơn hàng nào đang chờ xử lý.',
//                     'No active orders waiting in queue.',
//                   )}
//                 </Text>
//               </View>
//             ) : (
//               <View style={styles.orderList}>
//                 {stats.liveOrders.map((order) => (
//                   <View
//                     key={order.id}
//                     style={styles.orderCard}
//                   >
//                     <View style={styles.orderTop}>
//                       <Text style={styles.orderCode}>
//                         Order #{order.code.slice(-4)}
//                       </Text>

//                       <Text style={styles.orderTime}>
//                         {order.time}
//                       </Text>
//                     </View>

//                     <View style={styles.orderTable}>
//                       <UtensilsCrossed
//                         size={14}
//                         color={COLORS.orange}
//                       />

//                       <Text style={styles.orderTableText}>
//                         {order.table}
//                       </Text>
//                     </View>

//                     <View style={styles.orderItems}>
//                       {order.items.map((item, index) => (
//                         <Text
//                           key={`${order.id}-${index}`}
//                           style={styles.orderItemText}
//                         >
//                           • {item}
//                         </Text>
//                       ))}
//                     </View>

//                     <Pressable
//                       style={styles.orderButton}
//                       onPress={() =>
//                         navigateTo(ROUTES.MANAGER.ORDERS)
//                       }
//                     >
//                       <Text style={styles.orderButtonText}>
//                         {order.status === 'CREATED'
//                           ? t('Chuyển Bếp nấu', 'Send to Kitchen')
//                           : t('Xem chi tiết đơn', 'View Order')}
//                       </Text>

//                       <ArrowRight
//                         size={13}
//                         color={COLORS.text}
//                       />
//                     </Pressable>
//                   </View>
//                 ))}
//               </View>
//             )}

//             {/* OPERATIONAL HARMONY */}
//             <View style={styles.harmonyCard}>
//               <Gauge
//                 size={28}
//                 color={COLORS.orange}
//               />

//               <Text style={styles.harmonyTitle}>
//                 {t(
//                   'Nhịp điệu vận hành',
//                   'Operational Harmony',
//                 )}
//               </Text>

//               <Text style={styles.harmonyText}>
//                 {t(
//                   'Hệ thống ROMS tự động đồng bộ nhịp độ phục vụ của sảnh với công suất của bếp theo thời gian thực.',
//                   'ROMS synchronizes front-of-house pacing with kitchen capacity in real-time.',
//                 )}
//               </Text>
//             </View>
//           </View>
//         </ScrollView>

//         {/* TOAST */}
//         {toast && (
//           <View
//             style={[
//               styles.toast,
//               isMobile && styles.toastMobile,
//             ]}
//           >
//             <CheckCircle2
//               size={18}
//               color={COLORS.white}
//             />

//             <Text style={styles.toastText}>
//               {toast}
//             </Text>
//           </View>
//         )}
//       </View>
//     </ManagerLayout>
//   )
// }

// const styles = StyleSheet.create({
//   screen: {
//     flex: 1,
//     minWidth: 0,
//     width: '100%',
//     backgroundColor: COLORS.background,
//   },

//   scrollView: {
//     flex: 1,
//     width: '100%',
//   },

//   scrollContent: {
//     width: '100%',
//     maxWidth: 1600,
//     alignSelf: 'center',
//     paddingTop: 20,
//     paddingBottom: 48,
//     gap: 20,
//   },

//   centerScreen: {
//     flex: 1,
//     minHeight: 350,
//     backgroundColor: COLORS.background,
//     alignItems: 'center',
//     justifyContent: 'center',
//     padding: 24,
//     gap: 14,
//   },

//   stateText: {
//     color: COLORS.muted,
//     fontSize: 14,
//     lineHeight: 22,
//     textAlign: 'center',
//     maxWidth: 420,
//   },

//   errorTitle: {
//     color: COLORS.text,
//     fontSize: 19,
//     fontWeight: '800',
//     textAlign: 'center',
//   },

//   // BUTTONS
//   primaryButton: {
//     minHeight: 42,
//     paddingHorizontal: 15,
//     paddingVertical: 9,
//     borderRadius: 8,
//     backgroundColor: COLORS.orange,
//     flexDirection: 'row',
//     alignItems: 'center',
//     justifyContent: 'center',
//     gap: 7,
//   },

//   primaryButtonText: {
//     color: COLORS.white,
//     fontSize: 12,
//     fontWeight: '700',
//     flexShrink: 1,
//     textAlign: 'center',
//   },

//   secondaryButton: {
//     minHeight: 42,
//     paddingHorizontal: 13,
//     paddingVertical: 9,
//     borderRadius: 8,
//     borderWidth: 1,
//     borderColor: COLORS.border,
//     backgroundColor: COLORS.white,
//     flexDirection: 'row',
//     alignItems: 'center',
//     justifyContent: 'center',
//     gap: 7,
//   },

//   secondaryButtonText: {
//     color: '#44403c',
//     fontSize: 12,
//     fontWeight: '600',
//   },

//   // SECTION
//   section: {
//     width: '100%',
//     gap: 12,
//   },

//   sectionTitle: {
//     color: COLORS.text,
//     fontSize: 17,
//     fontWeight: '800',
//   },

//   // KPI
//   kpiGrid: {
//     width: '100%',
//     flexDirection: 'row',
//     flexWrap: 'wrap',
//     justifyContent: 'space-between',
//     alignItems: 'stretch',
//     rowGap: 12,
//   },

//   kpiCard: {
//     minWidth: 0,
//     backgroundColor: COLORS.white,
//     borderWidth: 1,
//     borderColor: COLORS.border,
//     borderRadius: 13,
//     padding: 15,
//     gap: 9,
//   },

//   kpiTop: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     justifyContent: 'space-between',
//     gap: 8,
//     marginBottom: 3,
//   },

//   kpiIcon: {
//     width: 42,
//     height: 42,
//     borderRadius: 10,
//     alignItems: 'center',
//     justifyContent: 'center',
//   },

//   jumpBadge: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     gap: 3,
//   },

//   jumpText: {
//     color: COLORS.muted,
//     fontSize: 11,
//     fontWeight: '600',
//   },

//   kpiLabel: {
//     color: COLORS.muted,
//     fontSize: 10,
//     fontWeight: '800',
//     letterSpacing: 0.4,
//     lineHeight: 15,
//   },

//   kpiValue: {
//     color: COLORS.text,
//     fontSize: 26,
//     fontWeight: '800',
//   },

//   kpiValueMobile: {
//     fontSize: 24,
//   },

//   kpiUnit: {
//     color: '#a8a29e',
//     fontSize: 14,
//     fontWeight: '500',
//   },

//   kpiDetail: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     flexWrap: 'wrap',
//     gap: 5,
//   },

//   trendText: {
//     fontSize: 11,
//     fontWeight: '700',
//     flexShrink: 1,
//   },

//   mutedDetail: {
//     color: COLORS.muted,
//     fontSize: 11,
//   },

//   neutralDetail: {
//     color: COLORS.muted,
//     fontSize: 11,
//     flexShrink: 1,
//   },

//   boldText: {
//     color: COLORS.text,
//     fontWeight: '800',
//   },

//   // CHART
//   chartCard: {
//     width: '100%',
//     backgroundColor: COLORS.white,
//     borderWidth: 1,
//     borderColor: COLORS.border,
//     borderRadius: 13,
//     padding: 16,
//     gap: 14,
//   },

//   chartHeader: {
//     flexDirection: 'row',
//     flexWrap: 'wrap',
//     alignItems: 'flex-start',
//     justifyContent: 'space-between',
//     gap: 12,
//   },

//   chartHeadingContent: {
//     flex: 1,
//     minWidth: 150,
//     gap: 4,
//   },

//   cardTitle: {
//     color: COLORS.text,
//     fontSize: 16,
//     fontWeight: '800',
//     lineHeight: 23,
//   },

//   cardSubtitle: {
//     color: COLORS.muted,
//     fontSize: 12,
//     lineHeight: 19,
//     marginTop: 4,
//   },

//   periodToggle: {
//     flexDirection: 'row',
//     alignSelf: 'flex-start',
//     padding: 3,
//     borderRadius: 8,
//     borderWidth: 1,
//     borderColor: COLORS.border,
//     backgroundColor: '#fafaf9',
//   },

//   periodButton: {
//     paddingHorizontal: 11,
//     paddingVertical: 7,
//     borderRadius: 6,
//   },

//   periodButtonActive: {
//     backgroundColor: COLORS.white,
//   },

//   periodButtonText: {
//     color: COLORS.muted,
//     fontSize: 11,
//     fontWeight: '600',
//   },

//   periodButtonTextActive: {
//     color: COLORS.orange,
//   },

//   chartSummary: {
//     gap: 3,
//   },

//   chartSummaryLabel: {
//     color: COLORS.muted,
//     fontSize: 11,
//   },

//   chartSummaryValue: {
//     color: COLORS.text,
//     fontSize: 20,
//     fontWeight: '800',
//   },

//   chartArea: {
//     width: '100%',
//     minHeight: 190,
//     flexDirection: 'row',
//     alignItems: 'flex-end',
//     justifyContent: 'space-around',
//     borderBottomWidth: 1,
//     borderBottomColor: '#f5f5f4',
//     paddingTop: 12,
//     gap: 3,
//   },

//   chartColumn: {
//     flex: 1,
//     minWidth: 0,
//     alignItems: 'center',
//     justifyContent: 'flex-end',
//   },

//   chartBarTrack: {
//     height: 140,
//     width: '70%',
//     minWidth: 5,
//     justifyContent: 'flex-end',
//     alignItems: 'center',
//   },

//   chartBar: {
//     width: '100%',
//     maxWidth: 30,
//     minWidth: 4,
//     borderTopLeftRadius: 5,
//     borderTopRightRadius: 5,
//   },

//   chartTooltip: {
//     color: COLORS.orange,
//     fontSize: 9,
//     fontWeight: '800',
//     marginBottom: 4,
//     textAlign: 'center',
//   },

//   chartLabel: {
//     color: COLORS.muted,
//     fontSize: 9,
//     marginTop: 8,
//     marginBottom: 8,
//     maxWidth: '100%',
//     textAlign: 'center',
//   },

//   chartLabelSelected: {
//     color: COLORS.orange,
//     fontWeight: '800',
//   },

//   // AI INSIGHTS
//   insightCard: {
//     width: '100%',
//     backgroundColor: COLORS.dark,
//     borderRadius: 13,
//     padding: 17,
//     gap: 12,
//   },

//   insightHeader: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     gap: 8,
//   },

//   insightHeaderText: {
//     color: '#fb923c',
//     fontSize: 12,
//     fontWeight: '800',
//     letterSpacing: 0.5,
//     flexShrink: 1,
//   },

//   insightBlock: {
//     width: '100%',
//     backgroundColor: 'rgba(255,255,255,0.06)',
//     borderWidth: 1,
//     borderColor: 'rgba(255,255,255,0.08)',
//     borderRadius: 9,
//     padding: 13,
//     gap: 7,
//   },

//   insightBlockTitle: {
//     color: '#f97316',
//     fontSize: 11,
//     fontWeight: '800',
//     lineHeight: 17,
//   },

//   insightBlockText: {
//     color: '#e7e5e4',
//     fontSize: 12,
//     lineHeight: 20,
//   },

//   insightButton: {
//     minHeight: 42,
//     width: '100%',
//     backgroundColor: COLORS.orange,
//     borderRadius: 8,
//     paddingHorizontal: 12,
//     paddingVertical: 9,
//     flexDirection: 'row',
//     alignItems: 'center',
//     justifyContent: 'center',
//     gap: 8,
//   },

//   // LIVE ORDERS
//   liveSection: {
//     width: '100%',
//     backgroundColor: COLORS.white,
//     borderWidth: 1,
//     borderColor: COLORS.border,
//     borderRadius: 13,
//     padding: 16,
//     gap: 14,
//   },

//   liveHeader: {
//     width: '100%',
//     flexDirection: 'row',
//     flexWrap: 'wrap',
//     alignItems: 'flex-start',
//     justifyContent: 'space-between',
//     gap: 10,
//   },

//   liveHeadingContent: {
//     flex: 1,
//     minWidth: 180,
//   },

//   livePill: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     gap: 6,
//     backgroundColor: COLORS.greenLight,
//     borderWidth: 1,
//     borderColor: '#a7f3d0',
//     borderRadius: 20,
//     paddingHorizontal: 10,
//     paddingVertical: 6,
//   },

//   liveDot: {
//     width: 7,
//     height: 7,
//     borderRadius: 4,
//     backgroundColor: '#10b981',
//   },

//   livePillText: {
//     color: '#047857',
//     fontSize: 10,
//     fontWeight: '800',
//   },

//   emptyOrders: {
//     alignItems: 'center',
//     justifyContent: 'center',
//     paddingVertical: 28,
//     gap: 9,
//   },

//   emptyOrdersText: {
//     color: COLORS.muted,
//     fontSize: 13,
//     lineHeight: 20,
//     textAlign: 'center',
//   },

//   orderList: {
//     width: '100%',
//     flexDirection: 'row',
//     flexWrap: 'wrap',
//     gap: 12,
//   },

//   orderCard: {
//     flexGrow: 1,
//     flexBasis: 250,
//     minWidth: 0,
//     backgroundColor: '#fafaf9',
//     borderWidth: 1,
//     borderColor: COLORS.border,
//     borderRadius: 10,
//     padding: 13,
//     gap: 10,
//   },

//   orderTop: {
//     flexDirection: 'row',
//     flexWrap: 'wrap',
//     alignItems: 'center',
//     justifyContent: 'space-between',
//     gap: 7,
//   },

//   orderCode: {
//     color: COLORS.text,
//     fontSize: 13,
//     fontWeight: '800',
//   },

//   orderTime: {
//     color: COLORS.orange,
//     backgroundColor: COLORS.orangeLight,
//     overflow: 'hidden',
//     borderRadius: 5,
//     paddingHorizontal: 7,
//     paddingVertical: 4,
//     fontSize: 11,
//     fontWeight: '700',
//   },

//   orderTable: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     gap: 5,
//   },

//   orderTableText: {
//     color: COLORS.orange,
//     fontSize: 12,
//     fontWeight: '800',
//   },

//   orderItems: {
//     gap: 4,
//   },

//   orderItemText: {
//     color: '#57534e',
//     fontSize: 12,
//     lineHeight: 19,
//   },

//   orderButton: {
//     minHeight: 36,
//     backgroundColor: COLORS.white,
//     borderWidth: 1,
//     borderColor: COLORS.border,
//     borderRadius: 7,
//     flexDirection: 'row',
//     alignItems: 'center',
//     justifyContent: 'center',
//     gap: 6,
//     paddingHorizontal: 8,
//   },

//   orderButtonText: {
//     color: COLORS.text,
//     fontSize: 12,
//     fontWeight: '700',
//     flexShrink: 1,
//   },

//   // OPERATIONAL HARMONY
//   harmonyCard: {
//     width: '100%',
//     backgroundColor: COLORS.orangeLight,
//     borderWidth: 1,
//     borderStyle: 'dashed',
//     borderColor: '#fed7aa',
//     borderRadius: 10,
//     padding: 18,
//     alignItems: 'center',
//     gap: 8,
//   },

//   harmonyTitle: {
//     color: '#9a3412',
//     fontSize: 14,
//     fontWeight: '800',
//     textAlign: 'center',
//   },

//   harmonyText: {
//     color: '#7c2d12',
//     fontSize: 12,
//     lineHeight: 20,
//     textAlign: 'center',
//     maxWidth: 600,
//   },

//   // TOAST
//   toast: {
//     position: 'absolute',
//     bottom: 22,
//     right: 24,
//     maxWidth: 420,
//     backgroundColor: COLORS.green,
//     borderRadius: 9,
//     paddingHorizontal: 16,
//     paddingVertical: 13,
//     flexDirection: 'row',
//     alignItems: 'center',
//     gap: 9,
//     elevation: 5,
//     zIndex: 100,
//   },

//   toastMobile: {
//     left: 12,
//     right: 12,
//     bottom: 14,
//     maxWidth: undefined,
//   },

//   toastText: {
//     color: COLORS.white,
//     fontSize: 13,
//     fontWeight: '700',
//     flex: 1,
//     lineHeight: 19,
//   },
// })
import React, { useEffect, useMemo, useState } from 'react'
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native'
import { useNavigation } from '@react-navigation/native'
import { useQuery } from '@tanstack/react-query'
import {
  Activity,
  AlertCircle,
  ArrowRight,
  ArrowUpRight,
  Calendar,
  CheckCircle2,
  Clock,
  Clock3,
  Gauge,
  Layers,
  Package,
  RefreshCw,
  Sparkles,
  TrendingDown,
  TrendingUp,
  Users,
  UtensilsCrossed,
  WalletCards,
} from 'lucide-react-native'

import { analyticsService } from '@/services/modules/analyticsService'
import { useManagerLocale } from '@/contexts/ManagerLocaleContext'
import ManagerLayout from '@/components/manager/ManagerLayout'
import ManagerPageHeading from '@/components/manager/ManagerPageHeading'
import { ROUTES } from '@/constants/routes'

type ChartPeriod = '7D' | '30D'

const COLORS = {
  page: '#ffffff',
  surface: '#ffffff',
  surfaceMuted: '#fafaf9',
  text: '#1c1917',
  muted: '#78716c',
  subtle: '#a8a29e',
  border: '#e7e5e4',
  orange: '#ea580c',
  orangeDark: '#c2410c',
  orangeLight: '#fff7ed',
  green: '#16a34a',
  greenDark: '#047857',
  greenLight: '#ecfdf5',
  red: '#dc2626',
  redLight: '#fef2f2',
  amber: '#b45309',
  amberLight: '#fffbeb',
  dark: '#1c1917',
}

const formatMoney = (value: number) =>
  new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 2,
  }).format(Number(value) || 0)

export default function OverviewScreen() {
  const navigation = useNavigation()
  const { t } = useManagerLocale()
  const { width } = useWindowDimensions()

  const isMobile = width < 600
  const isTablet = width >= 600 && width < 1024
  const pagePadding = isMobile ? 14 : isTablet ? 20 : 28

  const [chartPeriod, setChartPeriod] = useState<ChartPeriod>('7D')
  const [selectedPoint, setSelectedPoint] = useState<number | null>(null)
  const [toast, setToast] = useState<string | null>(null)

  const {
    data: stats,
    isLoading,
    isError,
    isFetching,
    refetch,
  } = useQuery({
    queryKey: ['analytics', 'overview'],
    queryFn: analyticsService.getOverview,
    refetchInterval: 15000,
  })

  useEffect(() => {
    if (!toast) return

    const timeout = setTimeout(() => setToast(null), 3000)
    return () => clearTimeout(timeout)
  }, [toast])

  const showToast = (message: string) => setToast(message)

  const navigateTo = (route: string) => {
    navigation.navigate(route as never)
  }

  const chartData = useMemo(() => {
    if (!stats?.chart?.data) return []
    // 7D/30D currently use the chart data returned by the backend.
    return stats.chart.data.map((value) => Number(value) || 0)
  }, [stats?.chart])

  const chartLabels = stats?.chart?.labels ?? []
  const chartMax = Math.max(...chartData, 10)
  const chartTotal = chartData.reduce((total, value) => total + value, 0)

  const handleRefresh = () => {
    refetch()
    showToast(t('Đã làm mới dữ liệu vận hành!', 'Operations data refreshed!'))
  }

  const renderLoading = () => (
    <ManagerLayout activeKey="overview">
      <View style={styles.centerScreen}>
        <ActivityIndicator size="large" color={COLORS.orange} />
        <Text style={styles.stateText}>
          {t(
            'Đang kết nối trung tâm vận hành và tải dữ liệu...',
            'Connecting to Operations Command Center...',
          )}
        </Text>
      </View>
    </ManagerLayout>
  )

  const renderError = () => (
    <ManagerLayout activeKey="overview">
      <View style={styles.centerScreen}>
        <View style={styles.stateIcon}>
          <AlertCircle size={28} color={COLORS.red} />
        </View>
        <Text style={styles.errorTitle}>
          {t('Không thể tải dữ liệu vận hành', 'Failed to Load Operations Data')}
        </Text>
        <Text style={styles.stateText}>
          {t(
            'Vui lòng kiểm tra lại kết nối backend hoặc thử tải lại.',
            'Please verify backend server status or click retry.',
          )}
        </Text>
        <Pressable
          style={({ pressed }) => [styles.primaryButton, pressed && styles.buttonPressed]}
          onPress={() => refetch()}
        >
          <RefreshCw size={16} color={COLORS.surface} />
          <Text style={styles.primaryButtonText}>{t('Tải lại', 'Retry')}</Text>
        </Pressable>
      </View>
    </ManagerLayout>
  )

  if (isLoading) return renderLoading()
  if (isError || !stats) return renderError()

  const kpis = [
    {
      key: 'revenue',
      label: t('DOANH THU HÔM NAY', "TODAY'S REVENUE"),
      value: formatMoney(stats.kpi.revenue.value),
      detail: t('so với hôm qua', 'vs yesterday'),
      detailValue: `${stats.kpi.revenue.growth >= 0 ? '+' : ''}${stats.kpi.revenue.growth.toFixed(1)}%`,
      icon: WalletCards,
      tone: 'orange' as const,
      link: t('Đơn hàng', 'Billing'),
      route: ROUTES.MANAGER.ORDERS,
      trend: stats.kpi.revenue.growth >= 0 ? 'up' : 'down',
    },
    {
      key: 'guests',
      label: t('LƯỢNG KHÁCH TRONG NGÀY', 'GUEST HEADCOUNT'),
      value: String(stats.kpi.guests.value),
      unit: t('khách', 'guests'),
      detail: `${stats.kpi.guests.capacity}% ${t('công suất sàn bàn đang dùng', 'capacity utilized')}`,
      icon: Users,
      tone: 'green' as const,
      link: t('Sơ đồ bàn', 'Floor'),
      route: ROUTES.MANAGER.FLOOR_MAP,
    },
    {
      key: 'pending',
      label: t('ĐƠN CHỜ BẾP', 'PENDING ORDERS'),
      value: String(stats.kpi.pendingOrders.value),
      unit: t('đơn', 'orders'),
      detail: t('Thời gian xử lý TB:', 'Avg prep time:'),
      detailValue: stats.kpi.pendingOrders.avgTime,
      icon: Clock3,
      tone: 'amber' as const,
      link: t('Hàng đợi', 'Queue'),
      route: ROUTES.MANAGER.ORDERS,
    },
    {
      key: 'inventory',
      label: t('CẢNH BÁO TỒN KHO', 'INVENTORY HEALTH'),
      value: String(stats.kpi.inventory.lowStock),
      unit: t('mặt hàng', 'items'),
      detail:
        stats.kpi.inventory.lowStock > 0
          ? t('Cần bổ sung nhập hàng gấp', 'Urgent restock needed')
          : t('Tất cả mức tồn ổn định', 'All inventory safe'),
      icon: Package,
      tone: stats.kpi.inventory.lowStock > 0 ? 'red' as const : 'green' as const,
      link: t('Kho', 'Stock'),
      route: ROUTES.MANAGER.INVENTORY,
    },
  ]

  return (
    <ManagerLayout
      activeKey="overview"
      title={t('Tổng quan vận hành', 'Operations Command Center')}
      subtitle={t('Trung tâm điều hành nhà hàng', 'Restaurant operations overview')}
    >
      <View style={styles.screen}>
        <ScrollView
          style={styles.scrollView}
          contentContainerStyle={[
            styles.scrollContent,
            { paddingHorizontal: pagePadding },
          ]}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={isFetching}
              onRefresh={handleRefresh}
              tintColor={COLORS.orange}
              colors={[COLORS.orange]}
            />
          }
        >
          <ManagerPageHeading
            eyebrow={t(
              'VẬN HÀNH THÔNG MINH THỜI GIAN THỰC',
              'INTELLIGENT RESTAURANT OPERATIONS',
            )}
            title={t('Tổng quan vận hành', 'Operations Command Center')}
            description={t(
              'Theo dõi nhịp vận hành thời gian thực, quản lý đơn hàng bàn đang mở và tối ưu năng suất làm việc.',
              'Real-time operational pulse, active dining sessions, inventory health alerts, and kitchen queue monitoring.',
            )}
            actions={
              <>
                <Pressable
                  style={({ pressed }) => [styles.secondaryButton, pressed && styles.buttonPressed]}
                  onPress={handleRefresh}
                >
                  <RefreshCw size={15} color={COLORS.text} />
                  <Text style={styles.secondaryButtonText}>{t('Làm mới', 'Refresh')}</Text>
                </Pressable>
                <Pressable
                  style={({ pressed }) => [styles.secondaryButton, pressed && styles.buttonPressed]}
                  onPress={() => navigateTo(ROUTES.MANAGER.FLOOR_MAP)}
                >
                  <Layers size={15} color={COLORS.text} />
                  <Text style={styles.secondaryButtonText}>{t('Sơ đồ bàn', 'Floor Map')}</Text>
                </Pressable>
                <Pressable
                  style={({ pressed }) => [styles.primaryButton, pressed && styles.buttonPressed]}
                  onPress={() => navigateTo(ROUTES.MANAGER.ANALYTICS)}
                >
                  <Sparkles size={15} color={COLORS.surface} />
                  <Text style={styles.primaryButtonText}>{t('Phân tích AI', 'AI Insights')}</Text>
                </Pressable>
              </>
            }
          />

          <View style={styles.section}>
            <View style={styles.sectionHeading}>
              <View style={styles.sectionHeadingText}>
                <Text style={styles.sectionTitle}>
                  {t('Trung tâm chỉ số vận hành', 'Operations Overview')}
                </Text>
                <Text style={styles.sectionSubtitle}>
                  {t('Các chỉ số chính trong ngày', 'Key metrics for today')}
                </Text>
              </View>
              <View style={styles.updatedPill}>
                <View style={styles.updatedDot} />
                <Text style={styles.updatedText}>{t('Đang cập nhật', 'Live updates')}</Text>
              </View>
            </View>

            <View style={styles.kpiGrid}>
              {kpis.map((item) => {
                const Icon = item.icon
                const toneStyle =
                  item.tone === 'orange'
                    ? styles.iconOrange
                    : item.tone === 'green'
                      ? styles.iconGreen
                      : item.tone === 'amber'
                        ? styles.iconAmber
                        : styles.iconRed

                return (
                  <Pressable
                    key={item.key}
                    style={({ pressed }) => [
                      styles.kpiCard,
                      isDesktopWidth(width) ? styles.kpiCardDesktop : null,
                      pressed && styles.cardPressed,
                    ]}
                    onPress={() => navigateTo(item.route)}
                  >
                    <View style={styles.kpiTop}>
                      <View style={[styles.kpiIcon, toneStyle]}>
                        <Icon
                          size={21}
                          color={
                            item.tone === 'orange'
                              ? COLORS.orange
                              : item.tone === 'green'
                                ? COLORS.green
                                : item.tone === 'amber'
                                  ? COLORS.amber
                                  : COLORS.red
                          }
                        />
                      </View>
                      <View style={styles.jumpBadge}>
                        <Text style={styles.jumpText}>{item.link}</Text>
                        <ArrowUpRight size={13} color={COLORS.muted} />
                      </View>
                    </View>

                    <Text style={styles.kpiLabel}>{item.label}</Text>
                    <View style={styles.kpiValueRow}>
                      <Text
                        style={[
                          styles.kpiValue,
                          item.key === 'revenue' && styles.kpiRevenueValue,
                          item.key === 'inventory' && stats.kpi.inventory.lowStock > 0
                            ? styles.kpiDangerValue
                            : null,
                        ]}
                        numberOfLines={1}
                        adjustsFontSizeToFit
                      >
                        {item.value}
                      </Text>
                      {item.unit ? <Text style={styles.kpiUnit}>{item.unit}</Text> : null}
                    </View>

                    <View style={styles.kpiDetail}>
                      {item.key === 'revenue' ? (
                        item.trend === 'up' ? (
                          <TrendingUp size={15} color={COLORS.green} />
                        ) : (
                          <TrendingDown size={15} color={COLORS.red} />
                        )
                      ) : item.key === 'guests' ? (
                        <Activity size={15} color={COLORS.green} />
                      ) : item.key === 'pending' ? (
                        <Clock size={15} color={COLORS.amber} />
                      ) : (
                        <AlertCircle
                          size={15}
                          color={stats.kpi.inventory.lowStock > 0 ? COLORS.red : COLORS.green}
                        />
                      )}
                      {item.detailValue ? (
                        <Text
                          style={[
                            styles.detailEmphasis,
                            item.key === 'revenue'
                              ? item.trend === 'up'
                                ? styles.textGreen
                                : styles.textRed
                              : null,
                          ]}
                        >
                          {item.detailValue}
                        </Text>
                      ) : null}
                      <Text
                        style={[
                          styles.kpiDetailText,
                          item.key === 'inventory'
                            ? stats.kpi.inventory.lowStock > 0
                              ? styles.textRed
                              : styles.textGreen
                            : null,
                        ]}
                      >
                        {item.detail}
                      </Text>
                    </View>
                  </Pressable>
                )
              })}
            </View>
          </View>

          <View style={styles.chartCard}>
            <View style={styles.chartHeader}>
              <View style={styles.chartHeadingContent}>
                <Text style={styles.cardTitle}>{t('Hiệu suất doanh thu', 'Revenue Performance')}</Text>
                <Text style={styles.cardSubtitle}>
                  {chartPeriod === '7D'
                    ? t('Tổng hợp doanh thu 7 ngày gần nhất', 'Revenue over past 7 days')
                    : t('Dữ liệu doanh thu 30 ngày', '30-day revenue data')}
                </Text>
              </View>

              <View style={styles.periodToggle}>
                {(['7D', '30D'] as ChartPeriod[]).map((period) => (
                  <Pressable
                    key={period}
                    style={[
                      styles.periodButton,
                      chartPeriod === period && styles.periodButtonActive,
                    ]}
                    onPress={() => {
                      setChartPeriod(period)
                      setSelectedPoint(null)
                    }}
                  >
                    <Text
                      style={[
                        styles.periodButtonText,
                        chartPeriod === period && styles.periodButtonTextActive,
                      ]}
                    >
                      {period === '7D' ? t('7 ngày', '7 Days') : t('30 ngày', '30 Days')}
                    </Text>
                  </Pressable>
                ))}
              </View>
            </View>

            <View style={styles.chartSummary}>
              <Text style={styles.chartSummaryLabel}>
                {t('Tổng doanh thu hiển thị', 'Displayed revenue total')}
              </Text>
              <Text style={styles.chartSummaryValue}>{formatMoney(chartTotal)}</Text>
            </View>

            {chartData.length === 0 ? (
              <View style={styles.chartEmpty}>
                <Activity size={24} color={COLORS.subtle} />
                <Text style={styles.chartEmptyText}>
                  {t('Chưa có dữ liệu doanh thu để hiển thị.', 'No revenue data available yet.')}
                </Text>
              </View>
            ) : (
              <View style={styles.chartArea}>
                {chartData.map((value, index) => {
                  const barHeight = Math.max((value / chartMax) * 135, 4)
                  const label = chartLabels[index] || `D${index + 1}`
                  const isSelected = selectedPoint === index

                  return (
                    <Pressable
                      key={`${label}-${index}`}
                      style={styles.chartColumn}
                      onPress={() => setSelectedPoint(isSelected ? null : index)}
                    >
                      {isSelected ? (
                        <Text style={styles.chartTooltip}>{formatMoney(value)}</Text>
                      ) : (
                        <View style={styles.chartTooltipPlaceholder} />
                      )}
                      <View style={styles.chartBarTrack}>
                        <View
                          style={[
                            styles.chartBar,
                            {
                              height: barHeight,
                              backgroundColor: isSelected ? COLORS.orangeDark : COLORS.orange,
                            },
                          ]}
                        />
                      </View>
                      <Text
                        numberOfLines={1}
                        style={[
                          styles.chartLabel,
                          isSelected && styles.chartLabelSelected,
                        ]}
                      >
                        {label}
                      </Text>
                    </Pressable>
                  )
                })}
              </View>
            )}
          </View>

          <View style={styles.insightCard}>
            <View style={styles.insightHeader}>
              <View style={styles.insightIcon}>
                <Sparkles size={17} color="#fb923c" />
              </View>
              <View style={styles.insightHeaderCopy}>
                <Text style={styles.insightHeaderText}>
                  {t('DỰ BÁO TRÍ TUỆ AI', 'AI SMART INSIGHTS')}
                </Text>
                <Text style={styles.insightSubheading}>
                  {t('Gợi ý tối ưu hoạt động nhà hàng', 'Recommendations for better operations')}
                </Text>
              </View>
            </View>

            <View style={styles.insightGrid}>
              <View style={styles.insightBlock}>
                <Text style={styles.insightBlockTitle}>
                  {t('TỐI ƯU NHÂN SỰ GIỜ CAO ĐIỂM', 'LABOR OPTIMIZATION')}
                </Text>
                <Text style={styles.insightBlockText}>
                  {t(
                    'Dự báo lượng đơn hàng sẽ tăng vọt 20% vào khung giờ 19:00 - 20:30 tối nay. Đề xuất điều động thêm 2 nhân viên phục vụ từ 18:30.',
                    'Expected 20% spike in orders at 7:00 PM tonight. Suggested deploying 2 extra floor staff from 6:30 PM.',
                  )}
                </Text>
              </View>
              <View style={styles.insightBlock}>
                <Text style={styles.insightBlockTitle}>
                  {t('MÓN ĂN XU HƯỚNG CAO', 'MENU TRENDING')}
                </Text>
                <Text style={styles.insightBlockText}>
                  {t(
                    "Món 'Mushroom Truffle Risotto' và 'Cá hồi Na Uy' đang có lượt gọi tăng 48% so với tuần trước. Đảm bảo Bếp chuẩn bị thêm +15 suất.",
                    '“Mushroom Truffle Risotto” is trending 48% higher than last Thursday. Ensure kitchen prep for +15 units.',
                  )}
                </Text>
              </View>
            </View>

            <Pressable
              style={({ pressed }) => [styles.insightButton, pressed && styles.buttonPressed]}
              onPress={() => {
                navigateTo(ROUTES.MANAGER.SCHEDULING)
                showToast(t('Chuyển sang điều chỉnh lịch phân ca!', 'Navigating to Shift Scheduling!'))
              }}
            >
              <Calendar size={15} color={COLORS.surface} />
              <Text style={styles.primaryButtonText}>
                {t('Tự động cân bằng phân ca', 'Automate Schedule Balancing')}
              </Text>
              <ArrowRight size={15} color={COLORS.surface} />
            </Pressable>
          </View>

          <View style={styles.liveSection}>
            <View style={styles.liveHeader}>
              <View style={styles.liveHeadingContent}>
                <Text style={styles.cardTitle}>
                  {t('Đơn hàng đang xử lý thời gian thực', 'Live Order Queue')}
                </Text>
                <Text style={styles.cardSubtitle}>
                  {t(
                    'Theo dõi tiến độ ra món của các bàn ăn đang dùng bữa trực tiếp tại nhà hàng',
                    'Real-time dining session tickets currently active across tables',
                  )}
                </Text>
              </View>
              <View style={styles.livePill}>
                <View style={styles.liveDot} />
                <Text style={styles.livePillText}>
                  LIVE · {stats.liveOrders.length} {t('đơn', 'active')}
                </Text>
              </View>
            </View>

            {stats.liveOrders.length === 0 ? (
              <View style={styles.emptyOrders}>
                <CheckCircle2 size={30} color={COLORS.green} />
                <Text style={styles.emptyOrdersText}>
                  {t(
                    'Hiện không có đơn hàng nào đang chờ xử lý.',
                    'No active orders waiting in queue.',
                  )}
                </Text>
              </View>
            ) : (
              <View style={styles.orderList}>
                {stats.liveOrders.map((order) => (
                  <View key={order.id} style={styles.orderCard}>
                    <View style={styles.orderTop}>
                      <Text style={styles.orderCode}>Order #{order.code.slice(-4)}</Text>
                      <Text style={styles.orderTime}>{order.time}</Text>
                    </View>
                    <View style={styles.orderTable}>
                      <UtensilsCrossed size={14} color={COLORS.orange} />
                      <Text style={styles.orderTableText}>{order.table}</Text>
                    </View>
                    <View style={styles.orderItems}>
                      {order.items.map((item, index) => (
                        <Text key={`${order.id}-${index}`} style={styles.orderItemText}>
                          • {item}
                        </Text>
                      ))}
                    </View>
                    <Pressable
                      style={({ pressed }) => [styles.orderButton, pressed && styles.buttonPressed]}
                      onPress={() => navigateTo(ROUTES.MANAGER.ORDERS)}
                    >
                      <Text style={styles.orderButtonText}>
                        {order.status === 'CREATED'
                          ? t('Chuyển Bếp nấu', 'Send to Kitchen')
                          : t('Xem chi tiết đơn', 'View Order')}
                      </Text>
                      <ArrowRight size={14} color={COLORS.text} />
                    </Pressable>
                  </View>
                ))}
              </View>
            )}

            <View style={styles.harmonyCard}>
              <View style={styles.harmonyIcon}>
                <Gauge size={25} color={COLORS.orange} />
              </View>
              <Text style={styles.harmonyTitle}>
                {t('Nhịp điệu vận hành', 'Operational Harmony')}
              </Text>
              <Text style={styles.harmonyText}>
                {t(
                  'Hệ thống ROMS tự động đồng bộ nhịp độ phục vụ của sảnh với công suất của bếp theo thời gian thực.',
                  'ROMS synchronizes front-of-house pacing with kitchen capacity in real-time.',
                )}
              </Text>
            </View>
          </View>
        </ScrollView>

        {toast ? (
          <View style={[styles.toast, isMobile && styles.toastMobile]}>
            <CheckCircle2 size={18} color={COLORS.surface} />
            <Text style={styles.toastText}>{toast}</Text>
          </View>
        ) : null}
      </View>
    </ManagerLayout>
  )
}

const isDesktopWidth = (width: number) => width >= 1024

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    minWidth: 0,
    width: '100%',
    backgroundColor: COLORS.page,
  },
  scrollView: {
    flex: 1,
    width: '100%',
    backgroundColor: COLORS.page,
  },
  scrollContent: {
    width: '100%',
    maxWidth: 1600,
    alignSelf: 'center',
    paddingTop: 22,
    paddingBottom: 48,
    gap: 22,
  },
  centerScreen: {
    flex: 1,
    minHeight: 420,
    width: '100%',
    backgroundColor: COLORS.page,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    gap: 14,
  },
  stateIcon: {
    width: 58,
    height: 58,
    borderRadius: 18,
    backgroundColor: COLORS.redLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stateText: {
    color: COLORS.muted,
    fontSize: 13,
    lineHeight: 21,
    textAlign: 'center',
    maxWidth: 440,
  },
  errorTitle: {
    color: COLORS.text,
    fontSize: 19,
    fontWeight: '800',
    textAlign: 'center',
  },
  primaryButton: {
    minHeight: 42,
    paddingHorizontal: 15,
    paddingVertical: 10,
    borderRadius: 9,
    backgroundColor: COLORS.orange,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  primaryButtonText: {
    color: COLORS.surface,
    fontSize: 12,
    fontWeight: '700',
    flexShrink: 1,
    textAlign: 'center',
  },
  secondaryButton: {
    minHeight: 42,
    paddingHorizontal: 13,
    paddingVertical: 9,
    borderRadius: 9,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surface,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
  },
  secondaryButtonText: {
    color: COLORS.text,
    fontSize: 12,
    fontWeight: '700',
  },
  buttonPressed: {
    opacity: 0.78,
  },
  cardPressed: {
    opacity: 0.9,
    transform: [{ scale: 0.995 }],
  },
  section: {
    width: '100%',
    gap: 14,
  },
  sectionHeading: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  sectionHeadingText: {
    flex: 1,
    minWidth: 180,
    gap: 3,
  },
  sectionTitle: {
    color: COLORS.text,
    fontSize: 17,
    fontWeight: '800',
  },
  sectionSubtitle: {
    color: COLORS.muted,
    fontSize: 12,
    lineHeight: 18,
  },
  updatedPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 20,
    backgroundColor: COLORS.greenLight,
    borderWidth: 1,
    borderColor: '#bbf7d0',
  },
  updatedDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: COLORS.green,
  },
  updatedText: {
    color: COLORS.greenDark,
    fontSize: 10,
    fontWeight: '800',
  },
  kpiGrid: {
    width: '100%',
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  kpiCard: {
    flexGrow: 1,
    flexBasis: 230,
    minWidth: 0,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 14,
    padding: 16,
    gap: 11,
    shadowColor: '#292524',
    shadowOpacity: 0.035,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
    elevation: 1,
  },
  kpiCardDesktop: {
    flexBasis: '23%',
  },
  kpiTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  kpiIcon: {
    width: 43,
    height: 43,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconOrange: { backgroundColor: COLORS.orangeLight },
  iconGreen: { backgroundColor: COLORS.greenLight },
  iconAmber: { backgroundColor: COLORS.amberLight },
  iconRed: { backgroundColor: COLORS.redLight },
  jumpBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  jumpText: {
    color: COLORS.muted,
    fontSize: 11,
    fontWeight: '700',
  },
  kpiLabel: {
    color: COLORS.muted,
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.45,
    lineHeight: 16,
  },
  kpiValueRow: {
    minWidth: 0,
    flexDirection: 'row',
    alignItems: 'baseline',
    flexWrap: 'wrap',
    gap: 6,
  },
  kpiValue: {
    color: COLORS.text,
    fontSize: 27,
    fontWeight: '800',
    flexShrink: 1,
  },
  kpiRevenueValue: {
    fontSize: 25,
  },
  kpiDangerValue: {
    color: COLORS.red,
  },
  kpiUnit: {
    color: COLORS.subtle,
    fontSize: 13,
    fontWeight: '600',
  },
  kpiDetail: {
    minHeight: 19,
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 5,
  },
  detailEmphasis: {
    color: COLORS.text,
    fontSize: 11,
    fontWeight: '800',
  },
  kpiDetailText: {
    color: COLORS.muted,
    fontSize: 11,
    lineHeight: 16,
    flexShrink: 1,
  },
  textGreen: { color: COLORS.green },
  textRed: { color: COLORS.red },
  chartCard: {
    width: '100%',
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 14,
    padding: 17,
    gap: 16,
  },
  chartHeader: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 12,
  },
  chartHeadingContent: {
    flex: 1,
    minWidth: 180,
    gap: 4,
  },
  cardTitle: {
    color: COLORS.text,
    fontSize: 16,
    fontWeight: '800',
    lineHeight: 23,
  },
  cardSubtitle: {
    color: COLORS.muted,
    fontSize: 12,
    lineHeight: 19,
    marginTop: 3,
  },
  periodToggle: {
    flexDirection: 'row',
    alignSelf: 'flex-start',
    padding: 3,
    borderRadius: 9,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surfaceMuted,
  },
  periodButton: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 7,
  },
  periodButtonActive: {
    backgroundColor: COLORS.orangeLight,
  },
  periodButtonText: {
    color: COLORS.muted,
    fontSize: 11,
    fontWeight: '700',
  },
  periodButtonTextActive: {
    color: COLORS.orangeDark,
  },
  chartSummary: {
    gap: 3,
  },
  chartSummaryLabel: {
    color: COLORS.muted,
    fontSize: 11,
  },
  chartSummaryValue: {
    color: COLORS.text,
    fontSize: 21,
    fontWeight: '800',
  },
  chartArea: {
    width: '100%',
    minHeight: 190,
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-around',
    borderBottomWidth: 1,
    borderBottomColor: '#f5f5f4',
    paddingTop: 10,
    gap: 4,
  },
  chartColumn: {
    flex: 1,
    minWidth: 0,
    alignItems: 'center',
    justifyContent: 'flex-end',
  },
  chartTooltip: {
    minHeight: 15,
    color: COLORS.orangeDark,
    fontSize: 9,
    fontWeight: '800',
    marginBottom: 4,
    textAlign: 'center',
  },
  chartTooltipPlaceholder: {
    height: 15,
    marginBottom: 4,
  },
  chartBarTrack: {
    height: 140,
    width: '70%',
    minWidth: 5,
    justifyContent: 'flex-end',
    alignItems: 'center',
  },
  chartBar: {
    width: '100%',
    maxWidth: 34,
    minWidth: 4,
    borderTopLeftRadius: 6,
    borderTopRightRadius: 6,
  },
  chartLabel: {
    color: COLORS.muted,
    fontSize: 9,
    marginTop: 8,
    marginBottom: 8,
    maxWidth: '100%',
    textAlign: 'center',
  },
  chartLabelSelected: {
    color: COLORS.orangeDark,
    fontWeight: '800',
  },
  chartEmpty: {
    minHeight: 150,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 9,
  },
  chartEmptyText: {
    color: COLORS.muted,
    fontSize: 12,
    textAlign: 'center',
  },
  insightCard: {
    width: '100%',
    backgroundColor: COLORS.dark,
    borderRadius: 14,
    padding: 18,
    gap: 14,
  },
  insightHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
  },
  insightIcon: {
    width: 38,
    height: 38,
    borderRadius: 11,
    backgroundColor: 'rgba(249,115,22,0.15)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  insightHeaderCopy: {
    flex: 1,
    minWidth: 0,
    gap: 3,
  },
  insightHeaderText: {
    color: '#fb923c',
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  insightSubheading: {
    color: '#d6d3d1',
    fontSize: 11,
    lineHeight: 17,
  },
  insightGrid: {
    width: '100%',
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 11,
  },
  insightBlock: {
    flexGrow: 1,
    flexBasis: 260,
    minWidth: 0,
    backgroundColor: 'rgba(255,255,255,0.06)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.09)',
    borderRadius: 10,
    padding: 14,
    gap: 8,
  },
  insightBlockTitle: {
    color: '#fb923c',
    fontSize: 11,
    fontWeight: '800',
    lineHeight: 17,
  },
  insightBlockText: {
    color: '#e7e5e4',
    fontSize: 12,
    lineHeight: 20,
  },
  insightButton: {
    minHeight: 43,
    alignSelf: 'flex-start',
    maxWidth: '100%',
    backgroundColor: COLORS.orange,
    borderRadius: 9,
    paddingHorizontal: 14,
    paddingVertical: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  liveSection: {
    width: '100%',
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 14,
    padding: 17,
    gap: 15,
  },
  liveHeader: {
    width: '100%',
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 10,
  },
  liveHeadingContent: {
    flex: 1,
    minWidth: 190,
  },
  livePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: COLORS.greenLight,
    borderWidth: 1,
    borderColor: '#bbf7d0',
    borderRadius: 20,
    paddingHorizontal: 10,
    paddingVertical: 7,
  },
  liveDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: '#10b981',
  },
  livePillText: {
    color: COLORS.greenDark,
    fontSize: 10,
    fontWeight: '800',
  },
  emptyOrders: {
    minHeight: 130,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 24,
    gap: 9,
  },
  emptyOrdersText: {
    color: COLORS.muted,
    fontSize: 12,
    lineHeight: 20,
    textAlign: 'center',
  },
  orderList: {
    width: '100%',
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  orderCard: {
    flexGrow: 1,
    flexBasis: 250,
    minWidth: 0,
    backgroundColor: COLORS.surfaceMuted,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 11,
    padding: 14,
    gap: 11,
  },
  orderTop: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 7,
  },
  orderCode: {
    color: COLORS.text,
    fontSize: 13,
    fontWeight: '800',
  },
  orderTime: {
    color: COLORS.orangeDark,
    backgroundColor: COLORS.orangeLight,
    overflow: 'hidden',
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 5,
    fontSize: 11,
    fontWeight: '700',
  },
  orderTable: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  orderTableText: {
    color: COLORS.orangeDark,
    fontSize: 12,
    fontWeight: '800',
  },
  orderItems: {
    gap: 5,
  },
  orderItemText: {
    color: '#57534e',
    fontSize: 12,
    lineHeight: 19,
  },
  orderButton: {
    minHeight: 37,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 8,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    paddingHorizontal: 9,
  },
  orderButtonText: {
    color: COLORS.text,
    fontSize: 12,
    fontWeight: '700',
    flexShrink: 1,
  },
  harmonyCard: {
    width: '100%',
    backgroundColor: COLORS.orangeLight,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: '#fed7aa',
    borderRadius: 11,
    padding: 18,
    alignItems: 'center',
    gap: 8,
  },
  harmonyIcon: {
    width: 44,
    height: 44,
    borderRadius: 13,
    backgroundColor: COLORS.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  harmonyTitle: {
    color: '#9a3412',
    fontSize: 14,
    fontWeight: '800',
    textAlign: 'center',
  },
  harmonyText: {
    color: '#7c2d12',
    fontSize: 12,
    lineHeight: 20,
    textAlign: 'center',
    maxWidth: 620,
  },
  toast: {
    position: 'absolute',
    bottom: 22,
    right: 24,
    maxWidth: 420,
    backgroundColor: COLORS.greenDark,
    borderRadius: 10,
    paddingHorizontal: 16,
    paddingVertical: 13,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    elevation: 5,
    zIndex: 100,
    shadowColor: '#000000',
    shadowOpacity: 0.16,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
  },
  toastMobile: {
    left: 12,
    right: 12,
    bottom: 14,
    maxWidth: undefined,
  },
  toastText: {
    color: COLORS.surface,
    fontSize: 13,
    fontWeight: '700',
    flex: 1,
    lineHeight: 19,
  },
})
