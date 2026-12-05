'use client'

import { useState } from 'react'
import { Text, View } from '../../lib/native'
import { type Locale } from '../../i18n/translations'
import { forecastQuantity, menuDishes, type ForecastHorizon } from '../../data/menuForecast'
import { copy, Panel, ScreenFrame, Stat, styles, Tag } from './shared'

const projection = [11.7,12.2,12.8,13.1,14.4,16,15.3]
const pastAccuracy: Record<'Yesterday'|'Last Week'|'Last Month', { labels: string[]; actual: number[]; predicted: number[]; accuracy: string }> = {
  Yesterday: { labels: ['Breakfast','Lunch','Afternoon','Dinner'], actual: [3.8,8.4,4.9,10.2], predicted: [3.6,8.7,4.7,10.5], accuracy: '96.4%' },
  'Last Week': { labels: ['Mon','Tue','Wed','Thu','Fri','Sat','Sun'], actual: [10.2,11.4,11.8,12.6,14.3,16.1,13.4], predicted: [10.5,11.1,12.2,12.1,14.8,15.7,13.1], accuracy: '96.4%' },
  'Last Month': { labels: ['Week 1','Week 2','Week 3','Week 4'], actual: [72,78,81,86], predicted: [70,80,79,89], accuracy: '95.8%' },
}
const formatMoney=(amount:number)=>`₫${amount.toFixed(1)}M`

export function RevenueForecastingScreen({ locale, horizon = 0 }: { locale: Locale; horizon?: ForecastHorizon }) {
  const [hoveredFuture,setHoveredFuture]=useState<number|null>(null)
  const [pastWindow,setPastWindow]=useState<'Yesterday'|'Last Week'|'Last Month'>('Last Week')
  const [hoveredPast,setHoveredPast]=useState<number|null>(null)
  const total=menuDishes.reduce((sum,dish)=>sum+forecastQuantity(dish,horizon)*dish.price,0)/1e6
  const scale=[1,7.2,29.3][horizon]
  const projected=projection.map((value)=>value*scale)
  const maximum=Math.max(...projected)
  const path=projected.map((value,index)=>`${index?'L':'M'} ${52+index*86} ${188-value/maximum*140}`).join(' ')
  const period=horizon===0?copy(locale,'Tomorrow','Ngày mai'):horizon===1?copy(locale,'Next Week','Tuần tới'):copy(locale,'Next Month','Tháng tới')
  const history=pastAccuracy[pastWindow]
  const maxHistory=Math.max(...history.actual,...history.predicted)
  const actualPath=history.actual.map((value,index)=>`${index?'L':'M'} ${48+index*(500/(history.actual.length-1))} ${185-value/maxHistory*138}`).join(' ')
  const predictedPath=history.predicted.map((value,index)=>`${index?'L':'M'} ${48+index*(500/(history.predicted.length-1))} ${185-value/maxHistory*138}`).join(' ')
  return <ScreenFrame locale={locale} title={copy(locale,'Revenue Forecasting','Dự báo doanh thu')} subtitle={copy(locale,'AI-powered future projections and historical model accuracy','Dự báo tương lai bằng AI và độ chính xác lịch sử của mô hình')}>
    <View style={styles.statGrid}><Stat label={period} value={formatMoney(total)} detail={copy(locale,'Forecast revenue','Doanh thu dự báo')} /><Stat label={copy(locale,'Forecasted portions','Sản lượng dự báo')} value={menuDishes.reduce((sum,dish)=>sum+forecastQuantity(dish,horizon),0).toLocaleString()} detail={copy(locale,'Across all 8 menu dishes','Trên toàn bộ 8 món ăn')} /><Stat label={copy(locale,'Forecast coverage','Phạm vi dự báo')} value={copy(locale,'8 dishes','8 món')} detail={copy(locale,'Menu-wide projection','Dự báo toàn thực đơn')} /></View>
    <Panel title={`${copy(locale,'Future Revenue Projection','Dự báo doanh thu tương lai')} — ${period}`} description={copy(locale,'Forecast curve with confidence range for the selected future horizon.','Đường dự báo cùng khoảng tin cậy cho kỳ tương lai đã chọn.')}>
      <View style={ui.legendRow}><View style={ui.legend}><View style={[ui.legendDot,{backgroundColor:'#FF6B00'}]}/><Text style={styles.muted}>{copy(locale,'AI Forecast','Dự báo AI')}</Text></View><View style={{flex:1}}/><Tag tone="orange">{period}</Tag></View>
      <svg viewBox="0 0 620 235" width="100%" height="220" role="img" aria-label={copy(locale,'Future revenue projection chart','Biểu đồ dự báo doanh thu tương lai')} style={{marginTop:12}}>
        {[45,95,145,190].map((y)=><line key={y} x1="42" y1={y} x2="598" y2={y} stroke="#EEF0F3" strokeDasharray="3 5"/>)}
        <path d={`${projected.map((value,index)=>`${index?'L':'M'} ${52+index*86} ${188-(value*1.13)/maximum*140}`).join(' ')} ${projected.map((_,index)=>`${index?'L':'L'} ${52+(projected.length-1-index)*86} ${188-(projected[projected.length-1-index]*.87)/maximum*140}`).join(' ')} Z`} fill="#FF6B00" fillOpacity=".09"/>
        <path d={`${path} L 568 188 L 52 188 Z`} fill="#FF6B00" fillOpacity=".05"/><path d={path} fill="none" stroke="#FF6B00" strokeWidth="3" strokeDasharray="7 5" strokeLinecap="round"/>
        {projected.map((value,index)=>{const x=52+index*86;const y=188-value/maximum*140;const label=locale==='VI'?['T2','T3','T4','T5','T6','T7','CN'][index]:['Mon','Tue','Wed','Thu','Fri','Sat','Sun'][index];return <g key={index}><circle cx={x} cy={y} r={hoveredFuture===index?5:3.5} fill="#FF6B00" stroke="#fff" strokeWidth="2"/><text x={x} y="216" fill="#9298A3" fontSize="10" textAnchor="middle">{label}</text><rect x={x-38} y="35" width="76" height="158" fill="transparent" style={{cursor:'crosshair'}} onMouseEnter={()=>setHoveredFuture(index)} onMouseLeave={()=>setHoveredFuture(null)} onTouchStart={()=>setHoveredFuture(index)}/>{hoveredFuture===index&&<g pointerEvents="none"><rect x={Math.max(4,Math.min(468,x-65))} y={Math.max(5,y-63)} width="130" height="49" rx="8" fill="#17181C"/><text x={Math.max(69,Math.min(533,x))} y={Math.max(22,y-43)} textAnchor="middle" fill="#fff" fontSize="9">{label} · {formatMoney(value)}</text><text x={Math.max(69,Math.min(533,x))} y={Math.max(39,y-26)} textAnchor="middle" fill="#FF9A50" fontSize="8">{copy(locale,'Confidence range','Khoảng tin cậy')}: {formatMoney(value*.87)}–{formatMoney(value*1.13)}</text></g>}</g>})}
      </svg>
      <Text style={ui.note}>{copy(locale,'Future horizon — Actual revenue will populate once the period concludes','Kỳ dự báo tương lai — Doanh thu thực tế sẽ hiển thị khi kỳ kết thúc')}</Text>
    </Panel>
    <Panel title={copy(locale,'Past Forecast vs. Actual Revenue','Dự báo quá khứ so với doanh thu thực tế')} description={copy(locale,'Compare model predictions with completed-period revenue.','So sánh dự đoán mô hình với doanh thu của kỳ đã hoàn tất.')}>
      <View style={ui.pastControls}>{(['Yesterday','Last Week','Last Month'] as const).map((window)=>{const label=locale==='VI'?({Yesterday:'Hôm qua','Last Week':'Tuần trước','Last Month':'Tháng trước'} as const)[window]:window;return <Text key={window} accessibilityRole="button" accessibilityState={{selected:pastWindow===window}} onPress={()=>{setPastWindow(window);setHoveredPast(null)}} style={[ui.pastPill,pastWindow===window?ui.pastPillSelected:null]}>{label}</Text>})}<View style={{flex:1}}/><Tag tone="green">{history.accuracy} {copy(locale,'Accuracy','Chính xác')}</Tag></View>
      <View style={ui.legendRow}><View style={ui.legend}><View style={[ui.legendDot,{backgroundColor:'#0F0F12'}]}/><Text style={styles.muted}>{copy(locale,'Actual Revenue','Doanh thu thực tế')}</Text></View><View style={ui.legend}><View style={[ui.legendDot,{backgroundColor:'#FF6B00'}]}/><Text style={styles.muted}>{copy(locale,'AI Predicted Revenue','Doanh thu dự đoán AI')}</Text></View></View>
      <svg viewBox="0 0 600 235" width="100%" height="220" role="img" aria-label={copy(locale,'Historical forecast accuracy chart comparing actual and predicted revenue','Biểu đồ độ chính xác dự báo lịch sử so sánh doanh thu thực tế và dự đoán')} style={{marginTop:12}}>
        {[45,95,145,190].map(y=><line key={y} x1="40" y1={y} x2="570" y2={y} stroke="#EEF0F3" strokeDasharray="3 5"/>)}<path d={actualPath} fill="none" stroke="#0F0F12" strokeWidth="2.7" strokeLinecap="round"/><path d={predictedPath} fill="none" stroke="#FF6B00" strokeWidth="2.7" strokeDasharray="7 5" strokeLinecap="round"/>
        {history.actual.map((actual,index)=>{const step=500/(history.actual.length-1);const x=48+index*step;const ay=185-actual/maxHistory*138;const py=185-history.predicted[index]/maxHistory*138;return <g key={history.labels[index]}><circle cx={x} cy={ay} r={hoveredPast===index?5:3} fill="#0F0F12"/><circle cx={x} cy={py} r={hoveredPast===index?5:3} fill="#FF6B00"/><text x={x} y="215" fill="#9298A3" fontSize="9" textAnchor="middle">{locale==='VI'?({Mon:'T2',Tue:'T3',Wed:'T4',Thu:'T5',Fri:'T6',Sat:'T7',Sun:'CN'} as Record<string,string>)[history.labels[index]]||history.labels[index]:history.labels[index]}</text><rect x={x-step/2} y="35" width={step} height="160" fill="transparent" style={{cursor:'crosshair'}} onMouseEnter={()=>setHoveredPast(index)} onMouseLeave={()=>setHoveredPast(null)} onTouchStart={()=>setHoveredPast(index)}/>{hoveredPast===index&&<g pointerEvents="none"><rect x={Math.max(3,Math.min(455,x-58))} y="7" width="140" height="62" rx="8" fill="#17181C"/><text x={Math.max(73,Math.min(525,x+12))} y="23" textAnchor="middle" fill="#fff" fontSize="9">{history.labels[index]} · {history.accuracy} {copy(locale,'accuracy','độ chính xác')}</text><text x={Math.max(73,Math.min(525,x+12))} y="41" textAnchor="middle" fill="#E5E7EB" fontSize="8">{copy(locale,'Actual','Thực tế')}: {formatMoney(actual)}</text><text x={Math.max(73,Math.min(525,x+12))} y="57" textAnchor="middle" fill="#FF9A50" fontSize="8">{copy(locale,'Predicted','Dự đoán')}: {formatMoney(history.predicted[index])}</text></g>}</g>})}
      </svg>
    </Panel>
  </ScreenFrame>
}

const ui:Record<string,any>={legendRow:{display:'flex',flexDirection:'row',alignItems:'center',gap:14,flexWrap:'wrap'},legend:{display:'flex',flexDirection:'row',alignItems:'center',gap:6},legendDot:{width:7,height:7,borderRadius:5},note:{fontSize:9,color:'#9298A3',marginTop:3},pastControls:{display:'flex',flexDirection:'row',alignItems:'center',flexWrap:'wrap',gap:6,marginBottom:14},pastPill:{fontSize:9,paddingHorizontal:11,paddingVertical:7,borderRadius:15,backgroundColor:'#F4F5F7',color:'#666E79',cursor:'pointer'},pastPillSelected:{backgroundColor:'#FFF2E8',color:'#D95D00',fontWeight:'700'}}
