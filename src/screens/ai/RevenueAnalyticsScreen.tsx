'use client'

import { useMemo, useState } from 'react'
import { Text, TextInput, View } from '../../lib/native'
import type { Locale } from '../../i18n/translations'
import { menuDishTranslations } from '../../i18n/translations'
import { menuDishes } from '../../data/menuForecast'
import { copy, Panel, ScreenFrame, Stat, styles, Tag } from './shared'

type Granularity = 'Daily' | 'Weekly'
type Category = 'All' | 'Main Courses' | 'Appetizers' | 'Beverages' | 'Side Dishes & Rice' | 'Seafood Specialties' | 'Desserts'
const categories: Category[] = ['All', 'Main Courses', 'Appetizers', 'Beverages', 'Side Dishes & Rice', 'Seafood Specialties', 'Desserts']
const baseUnits = [1120, 640, 535, 760, 94, 510, 420, 1420]
const format = (amount: number) => `₫${(amount / 1e6).toFixed(1)}M`
const categoryFor = (dish: typeof menuDishes[number]): Category => dish.category === 'Appetizers' ? 'Appetizers' : dish.category === 'Beverages' ? 'Beverages' : dish.sku === 'LT-05' ? 'Seafood Specialties' : dish.sku === 'CG-03' ? 'Side Dishes & Rice' : 'Main Courses'
const categoryVi: Record<Category, string> = { All: 'Tất cả', 'Main Courses': 'Món chính', Appetizers: 'Món khai vị', Beverages: 'Đồ uống', 'Side Dishes & Rice': 'Món phụ & cơm', 'Seafood Specialties': 'Hải sản đặc biệt', Desserts: 'Tráng miệng' }
const dayMs = 86400000
const parseDate = (value: string) => /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(`${value}T00:00:00`)) ? new Date(`${value}T00:00:00`) : null
const dateInputValue = (date: Date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`

export function RevenueAnalyticsScreen({ locale }: { locale: Locale }) {
  const [startDate, setStartDate] = useState('2026-10-01')
  const [endDate, setEndDate] = useState('2026-10-31')
  const [rangeNotice, setRangeNotice] = useState(false)
  const [granularity, setGranularity] = useState<Granularity>('Daily')
  const [category, setCategory] = useState<Category>('All')
  const [hoveredBar, setHoveredBar] = useState<number | null>(null)
  const [hoveredMonth, setHoveredMonth] = useState<number | null>(null)
  const [hoveredRow, setHoveredRow] = useState<string | null>(null)
  const [hoveredCard, setHoveredCard] = useState<string | null>(null)
  const [hoveredRankRow, setHoveredRankRow] = useState<string | null>(null)
  const start = parseDate(startDate) ?? new Date('2026-10-01T00:00:00')
  const end = parseDate(endDate) ?? start
  const rangeDays = Math.min(31, Math.max(1, Math.floor((end.getTime() - start.getTime()) / dayMs) + 1))
  const rangeFactor = Math.min(1.55, Math.max(.35, rangeDays / 31))
  const baselineRevenue = menuDishes.reduce((sum, dish, index) => sum + baseUnits[index] * dish.price, 0)
  const normalizedRevenueScale = 122_000_000 / baselineRevenue
  const dishes = useMemo(() => menuDishes.map((dish, index) => ({ ...dish, units: Math.round(baseUnits[index] * rangeFactor), revenue: Math.round(baseUnits[index] * rangeFactor * dish.price * normalizedRevenueScale) })).sort((a, b) => b.revenue - a.revenue), [rangeFactor, normalizedRevenueScale])
  const total = dishes.reduce((sum, dish) => sum + dish.revenue, 0)
  const filtered = dishes.filter((dish) => category === 'All' || categoryFor(dish) === category)
  const byUnits = [...dishes].sort((a, b) => b.units - a.units)
  const bestThree = byUnits.slice(0, 3)
  const lowestThree = [...byUnits].reverse().slice(0, 3)
  const highest = dishes[0]
  const lowest = dishes[dishes.length - 1]
  const trend = Array.from({ length: granularity === 'Daily' ? rangeDays : Math.ceil(rangeDays / 7) }, (_, index) => {
    const periodStart = new Date(start)
    periodStart.setDate(start.getDate() + (granularity === 'Daily' ? index : index * 7))
    const span = granularity === 'Daily' ? 1 : Math.min(7, rangeDays - index * 7)
    const periodEnd = new Date(periodStart)
    periodEnd.setDate(periodStart.getDate() + span - 1)
    const label = granularity === 'Daily'
      ? periodStart.toLocaleDateString(locale === 'VI' ? 'vi-VN' : 'en-US', { month: 'short', day: 'numeric' })
      : `${copy(locale, 'Week', 'Tuần')} ${index + 1} (${periodStart.toLocaleDateString(locale === 'VI' ? 'vi-VN' : 'en-US', { month: 'short', day: 'numeric' })}–${periodEnd.toLocaleDateString(locale === 'VI' ? 'vi-VN' : 'en-US', { month: 'short', day: 'numeric' })})`
    const value = total / rangeDays * span * (.68 + ((index * 17 + 11) % 31) / 100)
    return { index, value, label }
  })
  const maxTrend = Math.max(...trend.map((point) => point.value))
  const maxBarWidth = granularity === 'Daily' ? 14 : 44
  const minimumBarGap = granularity === 'Daily' ? 6 : 24
  const barWidth = Math.min(maxBarWidth, (620 - minimumBarGap * Math.max(0, trend.length - 1)) / trend.length)
  const chartGap = trend.length > 1 ? Math.max(minimumBarGap, (620 - barWidth * trend.length) / (trend.length - 1)) : 0
  const chartX = (index: number) => 42 + (trend.length === 1 ? (620 - barWidth) / 2 : index * (barWidth + chartGap))
  const labelStep = trend.length <= 15 ? 1 : trend.length <= 22 ? 2 : 3
  const monthly = [198, 214, 228, 207, 244, 259, 271, 266, 296, 348.5, 322]
  const selectedMonth = end.getMonth()
  const peakRevenue = Math.max(...monthly)
  const monthName = (i: number) => locale === 'VI' ? ['T1','T2','T3','T4','T5','T6','T7','T8','T9','T10','T11'][i] : ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov'][i]
  const hoveredPoint = hoveredBar === null ? null : trend[hoveredBar]
  const tooltipWidth = granularity === 'Daily' ? 140 : 220
  const tooltipX = hoveredPoint ? Math.max(8, Math.min(692 - tooltipWidth, chartX(hoveredPoint.index) + barWidth / 2 - tooltipWidth / 2)) : 8
  const updateStartDate = (value: string) => {
    setStartDate(value)
    const nextStart = parseDate(value)
    const currentEnd = parseDate(endDate)
    if (!nextStart) return
    if (!currentEnd || currentEnd < nextStart || currentEnd.getTime() - nextStart.getTime() > 30 * dayMs) {
      const clamped = new Date(nextStart)
      clamped.setDate(nextStart.getDate() + 30)
      setEndDate(dateInputValue(clamped))
      setRangeNotice(true)
    } else setRangeNotice(false)
  }
  const updateEndDate = (value: string) => {
    setEndDate(value)
    const nextEnd = parseDate(value)
    if (!nextEnd) return
    if (nextEnd < start || nextEnd.getTime() - start.getTime() > 30 * dayMs) {
      const clamped = new Date(start)
      clamped.setDate(start.getDate() + 30)
      setEndDate(dateInputValue(clamped))
      setRangeNotice(true)
    } else setRangeNotice(false)
  }
  const rankedName = (dish: typeof dishes[number]) => locale === 'VI' ? dish.nameVi : menuDishTranslations[locale][dish.sku]
  const renderRankedList = (items: typeof dishes, lowestList = false) => {
    const cardKey = lowestList ? 'lowest-sellers' : 'best-sellers'
    return <View onMouseEnter={() => setHoveredCard(cardKey)} onMouseLeave={() => setHoveredCard(null)} style={[ui.sellerCard, hoveredCard === cardKey ? ui.cardHover : null]}>
      <Text style={[ui.rankHeading, { color: lowestList ? '#A35B29' : '#21834A' }]}>{copy(locale, lowestList ? 'Top 3 Lowest Sellers' : 'Top 3 Best Sellers', lowestList ? '3 món bán chậm nhất' : '3 món bán chạy nhất')}</Text>
      {items.map((dish, index) => {
        const rowKey = `${cardKey}-${dish.sku}`
        const badgeStyle = lowestList ? (index % 2 === 0 ? ui.lowRoseBadge : ui.lowAmberBadge) : (index % 2 === 0 ? ui.bestGreenBadge : ui.bestOrangeBadge)
        return <View key={dish.sku} onMouseEnter={() => setHoveredRankRow(rowKey)} onMouseLeave={() => setHoveredRankRow(null)} style={[ui.rankRow, hoveredRankRow === rowKey ? ui.rankRowHover : null]}>
          <Text style={ui.rankNumber}>#{index + 1}</Text>
          <View style={ui.rankDetails}><Text numberOfLines={1} style={ui.rankName}>{rankedName(dish)}</Text><Text style={ui.rankRevenue}>{format(dish.revenue)}</Text></View>
          <Text style={[ui.unitsBadge, badgeStyle]}>{dish.units.toLocaleString()} {copy(locale, 'units', 'đơn vị')}</Text>
        </View>
      })}
    </View>
  }

  return <ScreenFrame locale={locale} title="Revenue Analytics" subtitle={copy(locale, 'Historical revenue performance and menu item contribution', 'Hiệu suất doanh thu lịch sử và đóng góp theo món ăn')}>
    <View style={ui.controlBar}>
      <View style={ui.dateControl}><Text style={ui.controlLabel}>{copy(locale, 'Start Date', 'Ngày bắt đầu')}</Text><TextInput accessibilityLabel={copy(locale, 'Start Date', 'Ngày bắt đầu')} value={startDate} onChangeText={updateStartDate} placeholder="YYYY-MM-DD" style={ui.dateInput} /></View>
      <View style={ui.dateControl}><Text style={ui.controlLabel}>{copy(locale, 'End Date', 'Ngày kết thúc')}</Text><TextInput accessibilityLabel={copy(locale, 'End Date', 'Ngày kết thúc')} value={endDate} onChangeText={updateEndDate} placeholder="YYYY-MM-DD" style={ui.dateInput} /></View>
      <View style={ui.granularityWrap}><Text style={ui.controlLabel}>{copy(locale, 'Trend Granularity', 'Độ chi tiết xu hướng')}</Text><View style={ui.pills}>{(['Daily', 'Weekly'] as Granularity[]).map((item) => <Text key={item} accessibilityRole="button" accessibilityState={{ selected: granularity === item }} onPress={() => setGranularity(item)} style={[ui.pill, granularity === item ? ui.pillSelected : null]}>{copy(locale, item, item === 'Daily' ? 'Hàng ngày' : 'Hàng tuần')}</Text>)}</View></View>
      {rangeNotice && <Text accessibilityRole="alert" style={ui.rangeNotice}>{copy(locale, 'Maximum selectable range is 31 days (1 month).', 'Khoảng thời gian tối đa là 31 ngày (1 tháng).')}</Text>}
    </View>
    <View style={ui.summarySection}>
      <View style={ui.kpiGrid}>
        <Stat style={ui.kpiCard} label={copy(locale, 'Total Revenue', 'Tổng doanh thu')} value={format(total)} detail={copy(locale, '+14.2% vs prior period', '+14,2% so với kỳ trước')} tone="green" />
        <Stat style={ui.kpiCard} valueStyle={ui.dishKpiValue} label={copy(locale, 'Highest Revenue Dish', 'Món có doanh thu cao nhất')} value={locale === 'VI' ? highest.nameVi : highest.name} detail={format(highest.revenue)} />
        <Stat style={ui.kpiCard} valueStyle={ui.dishKpiValue} label={copy(locale, 'Lowest Revenue Dish', 'Món có doanh thu thấp nhất')} value={locale === 'VI' ? lowest.nameVi : lowest.name} detail={format(lowest.revenue)} />
      </View>
      <View style={ui.sellerGrid}>{renderRankedList(bestThree)}{renderRankedList(lowestThree, true)}</View>
    </View>
    <Panel title={copy(locale, 'Revenue Trend', 'Xu hướng doanh thu')} description={`${startDate} — ${endDate} · ${copy(locale, granularity, granularity === 'Daily' ? 'Hàng ngày' : 'Hàng tuần')}`}>
      <View style={ui.chartWrap}><svg viewBox="0 0 700 245" width="100%" height="230" role="img" aria-label={copy(locale, 'Historical revenue trend chart', 'Biểu đồ xu hướng doanh thu lịch sử')}>
        {[45,95,145,195].map((y) => <line key={y} x1="38" y1={y} x2="680" y2={y} stroke="#EEF0F3" strokeDasharray="3 5"/>)}
        {trend.map((point, index) => { const x = chartX(index); const height = point.value / maxTrend * 150; return <g key={point.index}>
          <rect x={x} y={195 - height} width={barWidth} height={height} rx="6" fill={hoveredBar === index ? '#FF6B00' : '#FFA96B'} style={{ transition: 'all 160ms ease' }}/>
          {(granularity === 'Weekly' || index % labelStep === 0 || index === trend.length - 1) && <text x={x + barWidth / 2} y="218" fill="#9298A3" fontSize={trend.length > 15 ? '8' : '9'} textAnchor="middle">{granularity === 'Weekly' ? `${copy(locale, 'Week', 'Tuần')} ${index + 1}` : point.label}</text>}
          <rect x={x - 4} y="35" width={barWidth + 8} height="162" fill="transparent" style={{ cursor: 'pointer' }} onMouseEnter={() => setHoveredBar(index)} onMouseLeave={() => setHoveredBar(null)} onTouchStart={() => setHoveredBar(index)}/>
        </g>})}
        {hoveredPoint && <g pointerEvents="none"><rect x={tooltipX} y="12" width={tooltipWidth} height="34" rx="9" fill="#0F0F12"/><text x={tooltipX + tooltipWidth / 2} y="33" textAnchor="middle" fill="#FFFFFF" fontSize="11">{hoveredPoint.label} • {format(hoveredPoint.value)}</text></g>}
      </svg></View>
    </Panel>
    <Panel title={copy(locale, 'Monthly Revenue Comparison — 2026', 'So sánh doanh thu hàng tháng — 2026')} description={copy(locale, 'Month-over-month revenue performance, January through November.', 'Hiệu suất doanh thu theo tháng, từ tháng 1 đến tháng 11.')}>
      <View style={ui.monthlyChart}><svg viewBox="0 0 700 220" width="100%" height="210" role="img" aria-label={copy(locale, 'Monthly revenue comparison chart for 2026', 'Biểu đồ so sánh doanh thu hàng tháng năm 2026')}>
        {[45,95,145,190].map((y) => <line key={y} x1="35" y1={y} x2="680" y2={y} stroke="#EEF0F3" strokeDasharray="3 5"/>)}
        {monthly.map((value,index) => { const bw=24; const gap=30; const x=48+index*(bw+gap); const height=value/peakRevenue*145; const growth=index===0?0:(value-monthly[index-1])/monthly[index-1]*100; return <g key={index}><rect x={x} y={190-height} width={bw} height={height} rx="4" fill={selectedMonth===index?'#FF6B00':hoveredMonth===index?'#FF9A50':'#E7E9ED'} style={{transition:'fill 160ms ease'}}/><text x={x+bw/2} y="210" fill="#9298A3" fontSize="9" textAnchor="middle">{monthName(index)}</text><rect x={x-3} y="30" width={bw+6} height="162" fill="transparent" style={{cursor:'pointer'}} onMouseEnter={()=>setHoveredMonth(index)} onMouseLeave={()=>setHoveredMonth(null)} onTouchStart={()=>setHoveredMonth(index)}/>{hoveredMonth===index&&<g pointerEvents="none"><rect x={Math.min(530,x-45)} y="12" width="142" height="38" rx="8" fill="#0F0F12"/><text x={Math.min(530,x-45)+71} y="28" textAnchor="middle" fill="#fff" fontSize="9">{monthName(index)} 2026 · ₫{value.toFixed(1)}M</text><text x={Math.min(530,x-45)+71} y="42" textAnchor="middle" fill="#FF9A50" fontSize="8">{index===0?'Baseline':`${growth>=0?'+':''}${growth.toFixed(1)}% MoM`}</text></g>}</g>})}
      </svg></View>
    </Panel>
    <Panel title={copy(locale, 'REVENUE CONTRIBUTION BY MENU ITEM', 'ĐÓNG GÓP DOANH THU THEO MÓN')} description={`${filtered.length} ${copy(locale, 'menu items', 'món trong thực đơn')} · ${copy(locale, 'Ranked by gross revenue', 'Xếp hạng theo tổng doanh thu')}`}>
      <View style={ui.categoryPills}>{categories.map((item)=><Text key={item} accessibilityRole="button" accessibilityState={{selected:category===item}} onPress={()=>setCategory(item)} style={[ui.categoryPill,category===item?ui.categoryPillActive:null]}>{locale==='VI'?categoryVi[item]:item}</Text>)}</View>
      <View style={ui.tableScroll}><View style={ui.tableHead}><Text style={[ui.th,{width:42}]}>{copy(locale,'Rank','Hạng')}</Text><Text style={[ui.th,{flex:2}]}>{copy(locale,'Dish Name','Tên món')}</Text><Text style={[ui.th,{flex:1}]}>{copy(locale,'Category','Danh mục')}</Text><Text style={[ui.th,{width:75,textAlign:'right'}]}>{copy(locale,'Units Sold','Đã bán')}</Text><Text style={[ui.th,{width:90,textAlign:'right'}]}>{copy(locale,'Gross Revenue','Tổng doanh thu')}</Text><Text style={[ui.th,{width:78,textAlign:'right'}]}>{copy(locale,'Avg Price / Unit','Giá TB / món')}</Text><Text style={[ui.th,{width:110}]}>{copy(locale,'Revenue Share','Tỷ trọng')}</Text><Text style={[ui.th,{width:100}]}>{copy(locale,'Classification','Phân loại')}</Text></View>
      {filtered.map((dish,index)=>{const share=total?dish.revenue/total*100:0; const kind=dish.sku===bestThree[0].sku?'BEST SELLER':dish.sku===highest.sku?'TOP DRIVER':dish.sku===lowestThree[0].sku?'LOWEST SELLER':'CORE MENU'; const kindVi=kind==='BEST SELLER'?'BÁN CHẠY NHẤT':kind==='TOP DRIVER'?'ĐÓNG GÓP CAO':kind==='LOWEST SELLER'?'BÁN CHẬM NHẤT':'THỰC ĐƠN CỐT LÕI'; const tone=kind==='BEST SELLER'?'green':kind==='TOP DRIVER'?'orange':kind==='LOWEST SELLER'?'red':'gray'; return <View key={dish.sku} onMouseEnter={()=>setHoveredRow(dish.sku)} onMouseLeave={()=>setHoveredRow(null)} style={[ui.tableRow,{backgroundColor:hoveredRow===dish.sku?'#FFF7ED':'#fff',borderColor:hoveredRow===dish.sku?'#FF6B00':'#F1F2F4',borderWidth:hoveredRow===dish.sku?1:0,borderBottomWidth:1,borderRadius:7,transition:'background-color 160ms ease,border-color 160ms ease,transform 160ms ease',transform:[{scale:hoveredRow===dish.sku?1.004:1}]}]}><Text style={[ui.td,{width:42,color:'#9298A3'}]}>#{index+1}</Text><View style={{flex:2,minWidth:130}}><Text numberOfLines={1} style={[ui.td,{fontWeight:'700',color:'#22262D'}]}>{locale==='VI'?dish.nameVi:menuDishTranslations[locale][dish.sku]}</Text><Text style={{fontSize:8,color:'#9298A3',marginTop:3}}>{dish.sku}</Text></View><Text numberOfLines={1} style={[ui.td,{flex:1,color:'#6E7580'}]}>{locale==='VI'?categoryVi[categoryFor(dish)]:categoryFor(dish)}</Text><Text style={[ui.td,{width:75,textAlign:'right'}]}>{dish.units.toLocaleString()}</Text><Text style={[ui.td,{width:90,textAlign:'right',fontWeight:'800',color:'#E96500'}]}>{format(dish.revenue)}</Text><Text style={[ui.td,{width:78,textAlign:'right'}]}>{`₫${(dish.price/1000).toFixed(0)}K`}</Text><View style={{width:110,flexDirection:'row',alignItems:'center',gap:6}}><View style={ui.shareTrack}><View style={[ui.shareFill,{width:`${Math.min(100,share*4)}%`}]} /></View><Text style={{fontSize:8,color:'#68707C',width:28}}>{share.toFixed(1)}%</Text></View><View style={{width:100}}><Tag tone={tone as 'green'|'orange'|'red'|'gray'}>{locale==='VI'?kindVi:kind}</Tag></View></View>})}</View>
    </Panel>
  </ScreenFrame>
}

const ui:Record<string,any>={controlBar:{display:'flex',flexDirection:'row',flexWrap:'wrap',alignItems:'flex-end',gap:14,padding:14,marginBottom:14,backgroundColor:'#fff',borderWidth:1,borderColor:'#ECEEF1',borderRadius:14},dateControl:{minWidth:155,flex:1},controlLabel:{fontSize:9,fontWeight:'700',color:'#707782',marginBottom:6},dateInput:{height:36,borderWidth:1,borderColor:'#E7E9ED',borderRadius:8,paddingHorizontal:10,fontSize:11,color:'#22262D',backgroundColor:'#fff'},granularityWrap:{flex:1,minWidth:240},pills:{display:'flex',flexDirection:'row',gap:4,padding:3,backgroundColor:'#F5F6F8',borderRadius:9},pill:{flex:1,textAlign:'center',fontSize:10,color:'#747A86',paddingVertical:9,borderRadius:7,cursor:'pointer'},pillSelected:{backgroundColor:'#fff',color:'#17181C',fontWeight:'700',shadowColor:'#111827',shadowOpacity:.08,shadowRadius:4},rangeNotice:{width:'100%',fontSize:10,color:'#A35B29',marginTop:0},summarySection:{display:'flex',flexDirection:'column',gap:16,marginBottom:14},kpiGrid:{display:'flex',flexDirection:'row',flexWrap:'nowrap',gap:16},kpiCard:{flex:1,flexBasis:0,minWidth:0,height:120,padding:14,borderRadius:14},dishKpiValue:{fontSize:12,lineHeight:16,marginTop:7},sellerGrid:{display:'flex',flexDirection:'row',flexWrap:'nowrap',gap:16},sellerCard:{flex:1,flexBasis:0,minWidth:0,padding:14,borderWidth:1,borderColor:'#ECEEF1',borderRadius:16,backgroundColor:'#fff',transition:'background-color 160ms ease,border-color 160ms ease,transform 160ms ease'},cardHover:{backgroundColor:'#FFF7ED',borderColor:'#FF6B00',transform:[{scale:1.005}]},rankHeading:{fontSize:10,fontWeight:'800',marginBottom:7},rankRow:{display:'flex',flexDirection:'row',alignItems:'center',gap:7,paddingVertical:7,paddingHorizontal:5,borderWidth:1,borderColor:'transparent',borderRadius:8,transition:'background-color 160ms ease,border-color 160ms ease'},rankRowHover:{backgroundColor:'#FFF7ED',borderColor:'#FF6B00'},rankNumber:{fontSize:9,fontWeight:'800',color:'#858B95',width:20},rankDetails:{flex:1,minWidth:0},rankName:{fontSize:9,fontWeight:'700',color:'#252A32'},rankRevenue:{fontSize:8,color:'#707782',marginTop:2},unitsBadge:{fontSize:8,fontWeight:'700',paddingHorizontal:6,paddingVertical:4,borderRadius:10,whiteSpace:'nowrap'},bestGreenBadge:{color:'#21834A',backgroundColor:'#EAF8EF'},bestOrangeBadge:{color:'#D95D00',backgroundColor:'#FFF2E8'},lowRoseBadge:{color:'#A63D53',backgroundColor:'#FCE9ED'},lowAmberBadge:{color:'#A35B29',backgroundColor:'#FFF1D8'},chartWrap:{position:'relative',width:'100%',paddingHorizontal:16},monthlyChart:{width:'100%'},categoryPills:{display:'flex',flexDirection:'row',flexWrap:'wrap',gap:6,marginBottom:12},categoryPill:{fontSize:9,paddingHorizontal:11,paddingVertical:7,borderRadius:15,backgroundColor:'#F4F5F7',color:'#666E79',cursor:'pointer'},categoryPillActive:{backgroundColor:'#FFF2E8',color:'#D95D00',fontWeight:'700'},tableScroll:{width:'100%',overflowX:'auto'},tableHead:{minWidth:830,display:'flex',flexDirection:'row',alignItems:'center',gap:6,paddingVertical:9,borderBottomWidth:1,borderBottomColor:'#ECEEF1'},th:{fontSize:8,color:'#868C97',fontWeight:'700'},tableRow:{minWidth:830,display:'flex',flexDirection:'row',alignItems:'center',gap:6,paddingVertical:10,paddingHorizontal:4},td:{fontSize:9,color:'#333A45'},shareTrack:{height:5,borderRadius:5,backgroundColor:'#F0F1F3',flex:1,overflow:'hidden'},shareFill:{height:'100%',backgroundColor:'#FF6B00',borderRadius:5}}
