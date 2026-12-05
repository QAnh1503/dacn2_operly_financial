'use client'

import { useState } from 'react'
import { Pressable, ScrollView, Text, View } from '../lib/native'
import { Activity, BarChart3, Bell, BookOpen, Boxes, CalendarDays, ChevronLeft, ChevronRight, CircleHelp, CreditCard, LayoutDashboard, LogOut, Menu as MenuIcon, Settings2, ShoppingBag, Sparkles, Table2, Users, UserRound, X } from 'lucide-react'
import type { ComponentType } from 'react'
import type { Locale } from '../i18n/translations'
import { translations } from '../i18n/translations'
import { colors } from '../theme/colors'

type Props = { active: string; onSelect: (item: string) => void; locale: Locale; open: boolean; isMobile: boolean; onClose: () => void }
const groups = [
  { key: 'operations', items: [['orders','ShoppingBag'],['reservations','CalendarDays'],['tables','Table2'],['menu','BookOpen'],['inventory','Boxes'],['staff','Users'],['finance','CreditCard']] },
  { key: 'insights', items: [['overview','LayoutDashboard'],['revenueAnalytics','BarChart3'],['revenueForecast','BarChart3'],['demandForecast','Activity'],['profitability','Sparkles'],['inventoryOptimize','Boxes'],['anomalies','Bell'],['recommendations','Sparkles']] },
  { key: 'account', items: [['profile','UserRound'],['logout','LogOut']] },
] as const
const icons: Record<string, ComponentType<{ size?: number; strokeWidth?: number; color?: string }>> = { ShoppingBag, CalendarDays, Table2, BookOpen, Boxes, Users, CreditCard, LayoutDashboard, BarChart3, Activity, Sparkles, Bell, UserRound, LogOut }

export function Sidebar({ active, onSelect, locale, open, isMobile, onClose }: Props) {
  const t = translations[locale]
  const [branchOpen, setBranchOpen] = useState(false)
  const [branch, setBranch] = useState<'01' | '02'>('01')
  const branchOptions = [{ id: '01' as const, label: 'Branch 01 — Ho Chi Minh City' }, { id: '02' as const, label: 'Branch 02 — Da Nang' }]
  const location = branch === '01' ? 'Ho Chi Minh City • Branch 01' : 'Da Nang • Branch 02'
  return <>
    {open && <Pressable accessibilityLabel="Close navigation" onPress={onClose} style={{ position:'fixed', top:0, right:0, bottom:0, left:0, backgroundColor:'rgba(15,15,18,.5)', zIndex:20 } as never} />}
    <View className={`operly-sidebar${open ? ' is-open' : ''}`} style={{ ...styles.sidebar, ...(isMobile ? { transform: [{ translateX: open ? 0 : -252 }] } : {}) }}>
      <View style={styles.brandRow}>
        <View style={styles.brandMark}><Activity size={18} color="#fff" strokeWidth={2.8}/></View>
        <Text style={styles.brand}>operly</Text>
        <Pressable onPress={onClose} accessibilityLabel="Close navigation" className="operly-close" style={{ ...styles.mobileClose, display: isMobile ? 'flex' : 'none' }}><X size={19} color="#fff"/></Pressable>
      </View>
      <Pressable accessibilityRole="button" accessibilityLabel={locale === 'VI' ? 'Chuyển chi nhánh' : 'Switch restaurant branch'} accessibilityState={{ expanded: branchOpen }} onPress={() => setBranchOpen((value) => !value)} style={({ hovered, pressed }: any) => [styles.restaurant, { backgroundColor: hovered || branchOpen ? '#1F1F24' : 'transparent', borderColor: hovered || branchOpen ? '#FF6B00' : 'rgba(255,255,255,.09)', transform: [{ scale: pressed ? 0.99 : 1 }], transition: 'background-color 160ms ease, border-color 160ms ease, transform 160ms ease' }]}>
        <View style={styles.restaurantLogo}><Text style={styles.logoText}>O</Text></View>
        <View style={{ flex:1 }}><Text style={styles.restaurantName}>Operly Flagship</Text><Text style={styles.restaurantLocation}>{location}</Text></View>
        <ChevronRight size={15} color={branchOpen ? '#FF6B00' : '#777982'} style={{ transform: [{ rotate: branchOpen ? '90deg' : '0deg' }], transition: 'transform 160ms ease' } as any}/>
      </Pressable>
      {branchOpen && <View style={styles.branchMenu} accessibilityRole="menu">{branchOptions.map((option) => <Pressable key={option.id} accessibilityRole="menuitem" accessibilityState={{ selected: branch === option.id }} onPress={() => { setBranch(option.id); setBranchOpen(false) }} style={({ hovered }: any) => [styles.branchOption, { backgroundColor: hovered ? '#2A2B31' : 'transparent' }]}><View style={[styles.branchDot, { backgroundColor: branch === option.id ? '#FF6B00' : '#5D606A' }]} /><Text style={[styles.branchText, branch === option.id ? styles.branchTextSelected : null]}>{option.label}</Text></Pressable>)}</View>}
      <ScrollView showsVerticalScrollIndicator={false} style={{ flex:1 }}>
        {groups.map((group) => <View key={group.key} style={styles.group}>
          <Text style={styles.groupTitle}>{t[group.key as keyof typeof t]}</Text>
          {group.items.map(([key, icon]) => {
            const Icon = icons[icon]
            const label = t[key as keyof typeof t] as string
            const selected = active === label
            return <Pressable key={key} accessibilityRole="button" accessibilityState={{ selected }} onPress={() => { onSelect(label); onClose() }} style={[styles.navItem, selected ? styles.navSelected : null]}>
              <Icon size={17} strokeWidth={1.8} color={selected ? '#FF6B00' : '#A3A5AE'}/><Text numberOfLines={1} style={[styles.navLabel, selected ? styles.navLabelSelected : null]}>{label}</Text>{key === 'anomalies' && <View style={styles.badge}><Text style={styles.badgeText}>3</Text></View>}
            </Pressable>
          })}
        </View>)}
      </ScrollView>
      <View style={styles.sidebarFoot}><Pressable accessibilityLabel="Help" style={styles.help}><CircleHelp size={16} color="#A3A5AE"/><Text style={styles.helpText}>{t.help}</Text></Pressable><View style={styles.profile}><View style={styles.avatar}><Text style={styles.avatarText}>AL</Text></View><View style={{flex:1}}><Text style={styles.profileName}>Annie Le</Text><Text style={styles.profileRole}>{t.role}</Text></View><Settings2 size={16} color="#A3A5AE"/></View></View>
    </View>
  </>
}
const styles: Record<string, any> = {
  sidebar:{ position:'fixed', zIndex:30, left:0,top:0,bottom:0,width:252,backgroundColor:colors.sidebar,paddingHorizontal:16,paddingTop:22,display:'flex',flexDirection:'column' },
  mobileOpen:{ transform:[{translateX:0}] }, brandRow:{ height:42,display:'flex',flexDirection:'row',alignItems:'center',gap:10,paddingHorizontal:7,marginBottom:22 }, brandMark:{ width:28,height:28,borderRadius:9,backgroundColor:colors.orange,alignItems:'center',justifyContent:'center' },brand:{ color:'#fff',fontSize:20,fontWeight:'800',letterSpacing:-.8 },mobileClose:{ marginLeft:'auto',display:'none' },
  restaurant:{ height:61,borderWidth:1,borderColor:'rgba(255,255,255,.09)',borderRadius:12,display:'flex',flexDirection:'row',alignItems:'center',gap:10,paddingHorizontal:10,marginBottom:8,transition:'background-color 160ms ease, border-color 160ms ease, transform 160ms ease' },branchMenu:{ padding:5,marginBottom:18,borderWidth:1,borderColor:'rgba(255,255,255,.1)',borderRadius:11,backgroundColor:'#17181C' },branchOption:{ minHeight:36,borderRadius:7,display:'flex',flexDirection:'row',alignItems:'center',gap:9,paddingHorizontal:9 },branchDot:{ width:7,height:7,borderRadius:4 },branchText:{ color:'#B7B8C0',fontSize:10,flex:1 },branchTextSelected:{ color:'#FF9A50',fontWeight:'700' },restaurantLogo:{width:34,height:34,borderRadius:9,backgroundColor:'#F4E6D8',alignItems:'center',justifyContent:'center'},logoText:{fontSize:15,fontWeight:'800',color:'#8D4B20'},restaurantName:{color:'#F9FAFB',fontSize:12,fontWeight:'600'},restaurantLocation:{color:'#898B94',fontSize:10,marginTop:3},group:{marginBottom:21},groupTitle:{fontSize:9,fontWeight:'700',letterSpacing:1.15,color:'#777982',paddingHorizontal:9,marginBottom:9},navItem:{height:36,borderRadius:8,display:'flex',flexDirection:'row',alignItems:'center',gap:11,paddingHorizontal:10,marginBottom:2},navSelected:{backgroundColor:'rgba(255,107,0,.12)'},navLabel:{color:'#B7B8C0',fontSize:11,fontWeight:'500',flex:1},navLabelSelected:{color:'#FF7A1A',fontWeight:'700'},badge:{height:17,minWidth:17,borderRadius:9,backgroundColor:'rgba(220,38,38,.2)',alignItems:'center',justifyContent:'center'},badgeText:{fontSize:9,color:'#F87171',fontWeight:'700'},sidebarFoot:{paddingBottom:13},help:{display:'flex',flexDirection:'row',alignItems:'center',gap:9,height:39,paddingHorizontal:10},helpText:{color:'#A3A5AE',fontSize:11},profile:{borderTopWidth:1,borderTopColor:'rgba(255,255,255,.1)',paddingTop:14,display:'flex',flexDirection:'row',alignItems:'center',gap:9},avatar:{width:31,height:31,borderRadius:16,backgroundColor:'#F2C9A8',alignItems:'center',justifyContent:'center'},avatarText:{fontSize:10,fontWeight:'700',color:'#55321C'},profileName:{color:'#F9FAFB',fontSize:11,fontWeight:'600'},profileRole:{color:'#898B94',fontSize:9,marginTop:3},
}
