'use client'

import { Pressable, Text, View } from '../lib/native'
import { Bell, ChevronDown, Menu } from 'lucide-react'
import type { Locale } from '../i18n/translations'
import { translations } from '../i18n/translations'
import { colors } from '../theme/colors'

type Props = { title: string; locale: Locale; onLocaleChange: (locale: Locale) => void; horizon: 0 | 1 | 2; compact: boolean; showHorizon: boolean; onHorizonChange: (horizon: 0 | 1 | 2) => void; onMenu: () => void }
export function Header({ title, locale, onLocaleChange, horizon, compact, showHorizon, onHorizonChange, onMenu }: Props) {
  const t = translations[locale]
  const periods = [{ title: t.tomorrow, subtitle: t.daily }, { title: t.week, subtitle: t.weekly }, { title: t.month, subtitle: t.monthly }]
  const currentDate = new Date()
  const dateLong = currentDate.toLocaleDateString(locale === 'VI' ? 'vi-VN' : 'en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' }).toUpperCase()
  const dateShort = currentDate.toLocaleDateString(locale === 'VI' ? 'vi-VN' : 'en-US', { month: 'short', day: 'numeric', year: 'numeric' })
  const horizonControls = <View className="operly-horizon" style={[styles.horizon, compact ? styles.mobileHorizon : null]}>{periods.map((period, i) => <Pressable key={period.title} accessibilityRole="button" accessibilityState={{selected:horizon===i}} onPress={() => onHorizonChange(i as 0 | 1 | 2)} style={[styles.period, compact ? styles.mobilePeriod : null, horizon===i?styles.periodActive:null]}><Text style={[styles.periodText,horizon===i?styles.periodTextActive:null]}>{period.title}</Text>{!compact && <Text style={styles.periodSubtitle}>{period.subtitle}</Text>}</Pressable>)}</View>
  return <View className="operly-header" style={{ ...styles.header, ...(compact ? { minHeight: 70, paddingHorizontal: 12, paddingVertical: showHorizon ? 9 : 0, flexWrap: 'wrap' } : {}) }}>
    <View style={styles.left}><Pressable accessibilityLabel="Open navigation" onPress={onMenu} className="operly-menu" style={{ ...styles.menu, display: compact ? 'flex' : 'none' }}><Menu size={19} color={colors.text}/></Pressable><View><Text suppressHydrationWarning style={styles.eyebrow}>{dateLong}</Text><Text numberOfLines={1} style={[styles.title, compact ? { maxWidth: 142, fontSize: 16 } : null]}>{title}</Text></View></View>
    <View className="operly-header-actions" style={{ ...styles.actions, gap: compact ? 7 : 13 }}>
      {showHorizon && !compact ? horizonControls : null}
      <View style={styles.locale}><Pressable accessibilityLabel="English" accessibilityState={{selected:locale==='EN'}} onPress={() => onLocaleChange('EN')}><Text style={[styles.localeText,locale==='EN'?styles.localeActive:null]}>EN</Text></Pressable><Text style={styles.divider}>|</Text><Pressable accessibilityLabel="Tiếng Việt" accessibilityState={{selected:locale==='VI'}} onPress={() => onLocaleChange('VI')}><Text style={[styles.localeText,locale==='VI'?styles.localeActive:null]}>VI</Text></Pressable></View>
      <Pressable accessibilityLabel="Notifications" style={[styles.notification,compact?{display:'none'}:null]}><Bell size={17} color="#4B5563"/><View style={styles.notificationDot}/></Pressable>
      <View className="operly-date" style={{ ...styles.date, display: compact ? 'none' : 'flex' }}><Text suppressHydrationWarning style={styles.dateText}>{dateShort}</Text><ChevronDown size={13} color="#6B7280"/></View>
    </View>
    {showHorizon && compact ? <View style={{width:'100%'}}>{horizonControls}</View> : null}
  </View>
}
const styles: Record<string,any>={header:{minHeight:78,display:'flex',flexDirection:'row',alignItems:'center',justifyContent:'space-between',gap:16,paddingHorizontal:36,borderBottomWidth:1,borderBottomColor:'#ECEEF1',backgroundColor:'#fff'},left:{display:'flex',flexDirection:'row',alignItems:'center',gap:12},menu:{display:'none',padding:5},eyebrow:{fontSize:9,fontWeight:'700',letterSpacing:1,color:'#969BA6',marginBottom:4},title:{fontSize:19,fontWeight:'700',letterSpacing:-.55,color:colors.text},actions:{display:'flex',flexDirection:'row',alignItems:'center',gap:13},horizon:{display:'flex',flexDirection:'row',borderRadius:9,backgroundColor:'#F5F6F8',padding:3},mobileHorizon:{width:'100%',justifyContent:'space-between'},period:{paddingHorizontal:11,height:37,borderRadius:7,alignItems:'center',justifyContent:'center'},mobilePeriod:{flex:1,height:31,paddingHorizontal:4}, periodSubtitle:{fontSize:8,color:'#9CA3AF',marginTop:1},periodActive:{backgroundColor:'#fff',shadowColor:'#111827',shadowOpacity:.07,shadowRadius:4,elevation:1},periodText:{fontSize:10,color:'#747A86',fontWeight:'500'},periodTextActive:{color:colors.text,fontWeight:'700'},locale:{display:'flex',flexDirection:'row',alignItems:'center',gap:6,paddingHorizontal:10,height:32,borderRadius:8,borderWidth:1,borderColor:'#ECEEF1'},localeText:{fontSize:10,color:'#9CA3AF',fontWeight:'600'},localeActive:{color:'#111827'},divider:{fontSize:10,color:'#D1D5DB'},notification:{width:34,height:34,borderRadius:9,borderWidth:1,borderColor:'#ECEEF1',alignItems:'center',justifyContent:'center',position:'relative'},notificationDot:{position:'absolute',right:7,top:6,width:6,height:6,borderRadius:4,backgroundColor:colors.orange,borderWidth:1,borderColor:'#fff'},date:{display:'flex',flexDirection:'row',alignItems:'center',gap:7,paddingLeft:2},dateText:{fontSize:10,color:'#596170',fontWeight:'500'}}
