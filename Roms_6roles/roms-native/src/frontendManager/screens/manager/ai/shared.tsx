// @ts-nocheck
'use client'

import { useState } from 'react'
import { Platform, View, Text, type ViewStyle } from 'react-native'
import { colors } from '../../../theme/colors'
import { translate, type Locale } from '../../../i18n/translations'

export const cardShadow = (
  color = '#0F0F12',
  opacity = 0.12,
  radius = 24,
  offsetY = 10,
  elevation = 6,
): ViewStyle =>
  Platform.select<ViewStyle>({
    web: { boxShadow: `0 ${offsetY}px ${radius}px rgba(15, 15, 18, ${opacity})` } as ViewStyle,
    default: {
      shadowColor: color,
      shadowOffset: { width: 0, height: offsetY },
      shadowOpacity: opacity,
      shadowRadius: radius,
      elevation,
    },
  }) ?? {}

export const copy = (locale: Locale, en: string, vi: string) => translate(locale, en, vi)
export const money = (amount: number) => `$${amount}M`
export const historicalRevenueData = {
 Yesterday: { labels: ['Breakfast','Lunch','Afternoon','Dinner'], actual: [3.8,8.4,4.9,10.2], predicted: [4.5,7.3,5.8,8.9], accuracy: '86.7%' },
 'Last Week': { labels: ['Mon','Tue','Wed','Thu','Fri','Sat','Sun'], actual: [10.2,11.4,11.8,12.6,14.3,16.1,13.4], predicted: [11.5,10.2,13.1,11.4,15.6,14.2,14.8], accuracy: '87.9%' },
 'Last Month': { labels: ['Week 1','Week 2','Week 3','Week 4'], actual: [72,78,81,86], predicted: [65,86,74,96], accuracy: '85.6%' },
} as const
export type HistoricalWindow = keyof typeof historicalRevenueData

export function ScreenFrame({ locale, children }: { locale: Locale; title: string; subtitle: string; children: React.ReactNode }) {
  return <View style={styles.page}><View style={[styles.live, { alignSelf: 'flex-end', marginBottom: 14 }]}><View style={styles.dot}/><Text style={styles.liveText}>{copy(locale, 'LIVE DATA', 'DỮ LIỆU TRỰC TIẾP')}</Text></View>{children}</View>
}
export function Panel({ title, description, children }: { title: string; description?: string; children: React.ReactNode }) {
  return <View style={styles.panel}><View style={styles.panelHead}><View><Text style={styles.panelTitle}>{title}</Text>{description ? <Text style={styles.panelDescription}>{description}</Text> : null}</View></View>{children}</View>
}
export function Tag({ children, tone = 'orange', style }: { children: React.ReactNode; tone?: 'orange' | 'green' | 'red' | 'gray' | 'blue' | 'black'; style?: any }) {
  const palette = { orange: ['#FFF2E8', '#E96500'], green: ['#EAF8EF', '#21834A'], red: ['#FFF0F0', '#C94343'], gray: ['#F1F2F4', '#6F7681'], blue: ['#EEF5FF', '#4777C5'], black: ['#17181C', '#FFFFFF'] }[tone]
  return <View style={[styles.tag, { backgroundColor: palette[0] }, style]}><Text style={[styles.tagText, { color: palette[1] }]}>{children}</Text></View>
}
export function Stat({ label, value, detail, tone = 'orange', style, valueStyle, detailStyle }: { label: string; value: string; detail?: string; tone?: 'orange' | 'green' | 'red'; style?: any; valueStyle?: any; detailStyle?: any }) {
  const [hovered, setHovered] = useState(false)
  return <View onMouseEnter={() => setHovered(true)} onMouseLeave={() => setHovered(false)} style={[styles.stat, { backgroundColor: hovered ? '#FFF7ED' : '#FFFFFF', borderColor: hovered ? '#FF6B00' : '#ECEEF1', transform: [{ scale: hovered ? 1.01 : 1 }], transition: 'background-color 160ms ease, border-color 160ms ease, transform 160ms ease' }, style]}><Text style={styles.statLabel}>{label}</Text><Text style={[styles.statValue, { color: tone === 'green' ? colors.green : tone === 'red' ? colors.red : colors.text }, valueStyle]}>{value}</Text>{detail ? <Text style={[styles.statDetail, detailStyle]}>{detail}</Text> : null}</View>
}
export const styles: Record<string, any> = {
 page:{paddingHorizontal:36,paddingTop:27,paddingBottom:44,maxWidth:1420,alignSelf:'center',width:'100%'}, heading:{display:'flex',flexDirection:'row',alignItems:'center',justifyContent:'space-between',gap:12,marginBottom:20}, title:{fontSize:20,fontWeight:'700',letterSpacing:-.5,color:colors.text}, subtitle:{fontSize:11,color:'#8B919D',marginTop:5},live:{display:'flex',flexDirection:'row',alignItems:'center',gap:7},dot:{width:6,height:6,borderRadius:5,backgroundColor:colors.green},liveText:{fontSize:9,color:'#868C97',fontWeight:'700',letterSpacing:.5}, panel:{marginBottom:15,borderWidth:1,borderColor:'#ECEEF1',borderRadius:16,padding:18,backgroundColor:'#fff'},panelHead:{display:'flex',flexDirection:'row',alignItems:'center',justifyContent:'space-between',marginBottom:15},panelTitle:{fontSize:13,fontWeight:'700',color:colors.text},panelDescription:{fontSize:10,color:'#9298A3',marginTop:4},statGrid:{display:'flex',flexDirection:'row',flexWrap:'wrap',gap:10,marginBottom:14},stat:{flexGrow:1,flexBasis:140,padding:14,borderWidth:1,borderColor:'#ECEEF1',borderRadius:16,backgroundColor:'#fff'},statLabel:{fontSize:10,color:'#777E89'},statValue:{fontSize:20,fontWeight:'700',letterSpacing:-.5,color:colors.text,marginTop:7},statDetail:{fontSize:9,color:'#959AA5',marginTop:4},tableWrap:{width:'100%'},tableHead:{display:'flex',flexDirection:'row',paddingVertical:10,borderBottomWidth:1,borderBottomColor:'#ECEEF1'},tableRow:{display:'flex',flexDirection:'row',alignItems:'center',paddingVertical:12,borderBottomWidth:1,borderBottomColor:'#F1F2F4',gap:5},th:{fontSize:9,color:'#868C97',fontWeight:'700',flex:1},td:{fontSize:10,color:'#333A45',flex:1},bold:{fontWeight:'700',color:colors.text},tag:{alignSelf:'flex-start',paddingHorizontal:8,paddingVertical:4,borderRadius:6},tagText:{fontSize:8,fontWeight:'700'},progressTrack:{height:7,borderRadius:6,backgroundColor:'#F0F1F3',overflow:'hidden',flex:1},progressFill:{height:7,borderRadius:6,backgroundColor:colors.orange},muted:{fontSize:9,color:'#9298A3'},action:{display:'flex',flexDirection:'row',alignItems:'center',justifyContent:'center',paddingHorizontal:12,paddingVertical:9,borderRadius:8,backgroundColor:colors.orange},actionText:{fontSize:10,color:'#fff',fontWeight:'700'},secondaryAction:{display:'flex',flexDirection:'row',alignItems:'center',justifyContent:'center',paddingHorizontal:12,paddingVertical:9,borderRadius:8,borderWidth:1,borderColor:'#E5E7EB',backgroundColor:'#fff'},secondaryText:{fontSize:10,color:'#555D69',fontWeight:'700'},row:{display:'flex',flexDirection:'row',alignItems:'center',gap:8},spacer:{flex:1},filterPill:{paddingHorizontal:10,paddingVertical:7,borderRadius:8,borderWidth:1},alertTop:{display:'flex',flexDirection:'row',alignItems:'center',justifyContent:'space-between'},quantityBadge:{paddingHorizontal:8,paddingVertical:5,borderRadius:7,backgroundColor:'#FFF0E0'},quantityText:{fontSize:9,fontWeight:'800',color:'#D85D00'}, divider:{height:1,backgroundColor:'#F0F1F3',marginVertical:12}
}
