'use client'

import { useState } from 'react'
import { Pressable, ScrollView, StyleSheet, Text, View, type ViewStyle } from 'react-native'
import {
  Activity,
  BarChart3,
  Bell,
  BookOpen,
  Boxes,
  CalendarDays,
  ChevronRight,
  CircleHelp,
  CreditCard,
  LayoutDashboard,
  LogOut,
  Settings2,
  ShoppingBag,
  Sparkles,
  Table2,
  Users,
  UserRound,
  X,
} from 'lucide-react-native'
import type { ComponentType } from 'react'
import type { Locale } from '../i18n/translations'
import { translations } from '../i18n/translations'
import { colors } from '../theme/colors'

type Props = {
  active: string
  onSelect: (item: string) => void
  locale: Locale
  open: boolean
  isMobile: boolean
  onClose: () => void
}

const groups = [
  {
    key: 'operations',
    items: [
      ['orders', 'ShoppingBag'],
      ['reservations', 'CalendarDays'],
      ['tables', 'Table2'],
      ['menu', 'BookOpen'],
      ['inventory', 'Boxes'],
      ['staff', 'Users'],
      ['finance', 'CreditCard'],
    ],
  },
  {
    key: 'insights',
    items: [
      ['overview', 'LayoutDashboard'],
      ['revenueAnalytics', 'BarChart3'],
      ['revenueForecast', 'BarChart3'],
      ['demandForecast', 'Activity'],
      ['profitability', 'Sparkles'],
      ['inventoryOptimize', 'Boxes'],
      ['anomalies', 'Bell'],
      ['recommendations', 'Sparkles'],
    ],
  },
  {
    key: 'account',
    items: [
      ['profile', 'UserRound'],
      ['logout', 'LogOut'],
    ],
  },
] as const

const icons: Record<string, ComponentType<{ size?: number; strokeWidth?: number; color?: string }>> = {
  ShoppingBag,
  CalendarDays,
  Table2,
  BookOpen,
  Boxes,
  Users,
  CreditCard,
  LayoutDashboard,
  BarChart3,
  Activity,
  Sparkles,
  Bell,
  UserRound,
  LogOut,
}

export function Sidebar({ active, onSelect, locale, open, isMobile, onClose }: Props) {
  const t = translations[locale]
  const [branchOpen, setBranchOpen] = useState(false)
  const [branch, setBranch] = useState<'01' | '02'>('01')

  const branchOptions = [
    { id: '01' as const, label: 'Branch 01 — Ho Chi Minh City' },
    { id: '02' as const, label: 'Branch 02 — Da Nang' },
  ]
  const location = branch === '01' ? 'Ho Chi Minh City • Branch 01' : 'Da Nang • Branch 02'

  const mobileTransformStyle: ViewStyle | undefined = isMobile
    ? { transform: [{ translateX: open ? 0 : -252 }] }
    : undefined

  return (
    <>
      {open ? (
        <Pressable
          accessibilityLabel="Close navigation"
          onPress={onClose}
          style={sidebarStyles.backdrop as ViewStyle}
        />
      ) : null}

      <View style={[sidebarStyles.sidebar, mobileTransformStyle]}>
        <View style={sidebarStyles.brandRow}>
          <View style={sidebarStyles.brandMark}>
            <Activity size={18} color="#fff" strokeWidth={2.8} />
          </View>
          <Text style={sidebarStyles.brand}>operly</Text>
          {isMobile ? (
            <Pressable
              onPress={onClose}
              accessibilityLabel="Close navigation"
              style={sidebarStyles.mobileClose}
            >
              <X size={19} color="#fff" />
            </Pressable>
          ) : null}
        </View>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel={locale === 'VI' ? 'Chuyển chi nhánh' : 'Switch restaurant branch'}
          accessibilityState={{ expanded: branchOpen }}
          onPress={() => setBranchOpen((value) => !value)}
          style={({ hovered, pressed }: { hovered?: boolean; pressed: boolean }) => [
            sidebarStyles.restaurant,
            {
              backgroundColor: hovered || branchOpen ? '#1F1F24' : 'transparent',
              borderColor: hovered || branchOpen ? '#FF6B00' : 'rgba(255,255,255,.09)',
              transform: [{ scale: pressed ? 0.99 : 1 }],
            },
          ]}
        >
          <View style={sidebarStyles.restaurantLogo}>
            <Text style={sidebarStyles.logoText}>O</Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={sidebarStyles.restaurantName}>Operly Flagship</Text>
            <Text style={sidebarStyles.restaurantLocation}>{location}</Text>
          </View>
          <ChevronRight
            size={15}
            color={branchOpen ? '#FF6B00' : '#777982'}
            style={{ transform: [{ rotate: branchOpen ? '90deg' : '0deg' }] }}
          />
        </Pressable>

        {branchOpen ? (
          <View style={sidebarStyles.branchMenu} accessibilityRole="menu">
            {branchOptions.map((option) => (
              <Pressable
                key={option.id}
                accessibilityRole="menuitem"
                accessibilityState={{ selected: branch === option.id }}
                onPress={() => {
                  setBranch(option.id)
                  setBranchOpen(false)
                }}
                style={({ hovered }: { hovered?: boolean }) => [
                  sidebarStyles.branchOption,
                  { backgroundColor: hovered ? '#2A2B31' : 'transparent' },
                ]}
              >
                <View
                  style={[
                    sidebarStyles.branchDot,
                    { backgroundColor: branch === option.id ? '#FF6B00' : '#5D606A' },
                  ]}
                />
                <Text
                  style={[
                    sidebarStyles.branchText,
                    branch === option.id ? sidebarStyles.branchTextSelected : null,
                  ]}
                >
                  {option.label}
                </Text>
              </Pressable>
            ))}
          </View>
        ) : null}

        <ScrollView showsVerticalScrollIndicator={false} style={{ flex: 1 }}>
          {groups.map((group) => (
            <View key={group.key} style={sidebarStyles.group}>
              <Text style={sidebarStyles.groupTitle}>{t[group.key as keyof typeof t]}</Text>
              {group.items.map(([key, icon]) => {
                const Icon = icons[icon]
                const label = t[key as keyof typeof t] as string
                const selected = active === label
                return (
                  <Pressable
                    key={key}
                    accessibilityRole="button"
                    accessibilityState={{ selected }}
                    onPress={() => {
                      onSelect(label)
                      onClose()
                    }}
                    style={[sidebarStyles.navItem, selected ? sidebarStyles.navSelected : null]}
                  >
                    <Icon size={17} strokeWidth={1.8} color={selected ? '#FF6B00' : '#A3A5AE'} />
                    <Text
                      numberOfLines={1}
                      style={[sidebarStyles.navLabel, selected ? sidebarStyles.navLabelSelected : null]}
                    >
                      {label}
                    </Text>
                    {key === 'anomalies' ? (
                      <View style={sidebarStyles.badge}>
                        <Text style={sidebarStyles.badgeText}>3</Text>
                      </View>
                    ) : null}
                  </Pressable>
                )
              })}
            </View>
          ))}
        </ScrollView>

        <View style={sidebarStyles.sidebarFoot}>
          <Pressable accessibilityLabel="Help" style={sidebarStyles.help}>
            <CircleHelp size={16} color="#A3A5AE" />
            <Text style={sidebarStyles.helpText}>{t.help}</Text>
          </Pressable>
          <View style={sidebarStyles.profile}>
            <View style={sidebarStyles.avatar}>
              <Text style={sidebarStyles.avatarText}>AL</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={sidebarStyles.profileName}>Annie Le</Text>
              <Text style={sidebarStyles.profileRole}>{t.role}</Text>
            </View>
            <Settings2 size={16} color="#A3A5AE" />
          </View>
        </View>
      </View>
    </>
  )
}

const sidebarStyles = StyleSheet.create({
  backdrop: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: 'rgba(15,15,18,.5)',
    zIndex: 20,
  },
  sidebar: {
    position: 'absolute',
    zIndex: 30,
    left: 0,
    top: 0,
    bottom: 0,
    width: 252,
    backgroundColor: colors.sidebar,
    paddingHorizontal: 16,
    paddingTop: 22,
    flexDirection: 'column',
  },
  brandRow: {
    height: 42,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 7,
    marginBottom: 22,
  },
  brandMark: {
    width: 28,
    height: 28,
    borderRadius: 9,
    backgroundColor: colors.orange,
    alignItems: 'center',
    justifyContent: 'center',
  },
  brand: { color: '#fff', fontSize: 20, fontWeight: '800', letterSpacing: -0.8 },
  mobileClose: { marginLeft: 'auto' },
  restaurant: {
    height: 61,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,.09)',
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 10,
    marginBottom: 8,
  },
  branchMenu: {
    padding: 5,
    marginBottom: 18,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,.1)',
    borderRadius: 11,
    backgroundColor: '#17181C',
  },
  branchOption: {
    minHeight: 36,
    borderRadius: 7,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    paddingHorizontal: 9,
  },
  branchDot: { width: 7, height: 7, borderRadius: 4 },
  branchText: { color: '#B7B8C0', fontSize: 10, flex: 1 },
  branchTextSelected: { color: '#FF9A50', fontWeight: '700' },
  restaurantLogo: {
    width: 34,
    height: 34,
    borderRadius: 9,
    backgroundColor: '#F4E6D8',
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoText: { fontSize: 15, fontWeight: '800', color: '#8D4B20' },
  restaurantName: { color: '#F9FAFB', fontSize: 12, fontWeight: '600' },
  restaurantLocation: { color: '#898B94', fontSize: 10, marginTop: 3 },
  group: { marginBottom: 21 },
  groupTitle: {
    fontSize: 9,
    fontWeight: '700',
    letterSpacing: 1.15,
    color: '#777982',
    paddingHorizontal: 9,
    marginBottom: 9,
  },
  navItem: {
    height: 36,
    borderRadius: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    paddingHorizontal: 10,
    marginBottom: 2,
  },
  navSelected: { backgroundColor: 'rgba(255,107,0,.12)' },
  navLabel: { color: '#B7B8C0', fontSize: 11, fontWeight: '500', flex: 1 },
  navLabelSelected: { color: '#FF7A1A', fontWeight: '700' },
  badge: {
    height: 17,
    minWidth: 17,
    borderRadius: 9,
    backgroundColor: 'rgba(220,38,38,.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeText: { fontSize: 9, color: '#F87171', fontWeight: '700' },
  sidebarFoot: { paddingBottom: 13 },
  help: { flexDirection: 'row', alignItems: 'center', gap: 9, height: 39, paddingHorizontal: 10 },
  helpText: { color: '#A3A5AE', fontSize: 11 },
  profile: {
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,.1)',
    paddingTop: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
  },
  avatar: {
    width: 31,
    height: 31,
    borderRadius: 16,
    backgroundColor: '#F2C9A8',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { fontSize: 10, fontWeight: '700', color: '#55321C' },
  profileName: { color: '#F9FAFB', fontSize: 11, fontWeight: '600' },
  profileRole: { color: '#898B94', fontSize: 9, marginTop: 3 },
})