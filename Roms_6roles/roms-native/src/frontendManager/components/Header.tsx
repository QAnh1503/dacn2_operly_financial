// @ts-nocheck
'use client'

import { Pressable, StyleSheet, Text, View, type ViewStyle } from 'react-native'
import { Bell, ChevronDown, Menu } from 'lucide-react-native'
import type { Locale } from '../i18n/translations'
import { translations } from '../i18n/translations'
import { colors } from '../theme/colors'

type Props = {
  title: string
  locale: Locale
  onLocaleChange: (locale: Locale) => void
  horizon: 0 | 1 | 2
  compact: boolean
  showHorizon: boolean
  onHorizonChange: (horizon: 0 | 1 | 2) => void
  onMenu: () => void
}

export function Header({
  title,
  locale,
  onLocaleChange,
  horizon,
  compact,
  showHorizon,
  onHorizonChange,
  onMenu,
}: Props) {
  const t = translations[locale]
  const periods = [
    { title: t.tomorrow, subtitle: t.daily },
    { title: t.week, subtitle: t.weekly },
    { title: t.month, subtitle: t.monthly },
  ]

  const currentDate = new Date()
  const dateLong = currentDate
    .toLocaleDateString(locale === 'VI' ? 'vi-VN' : 'en-US', {
      weekday: 'long',
      month: 'long',
      day: 'numeric',
      year: 'numeric',
    })
    .toUpperCase()
  const dateShort = currentDate.toLocaleDateString(locale === 'VI' ? 'vi-VN' : 'en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })

  const horizonControls = (
    <View style={[headerStyles.horizon, compact ? headerStyles.mobileHorizon : null]}>
      {periods.map((period, i) => (
        <Pressable
          key={period.title}
          accessibilityRole="button"
          accessibilityState={{ selected: horizon === i }}
          onPress={() => onHorizonChange(i as 0 | 1 | 2)}
          style={[
            headerStyles.period,
            compact ? headerStyles.mobilePeriod : null,
            horizon === i ? headerStyles.periodActive : null,
          ]}
        >
          <Text style={[headerStyles.periodText, horizon === i ? headerStyles.periodTextActive : null]}>
            {period.title}
          </Text>
          {!compact ? <Text style={headerStyles.periodSubtitle}>{period.subtitle}</Text> : null}
        </Pressable>
      ))}
    </View>
  )

  const compactHeaderStyle: ViewStyle | undefined = compact
    ? { minHeight: 70, paddingHorizontal: 12, paddingVertical: showHorizon ? 9 : 0, flexWrap: 'wrap' }
    : undefined

  return (
    <View style={[headerStyles.header, compactHeaderStyle]}>
      <View style={headerStyles.left}>
        {compact ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Open navigation"
            hitSlop={8}
            onPress={onMenu}
            style={headerStyles.menu}
          >
            <Menu size={19} color={colors.text} />
          </Pressable>
        ) : null}
        <View>
          <Text style={headerStyles.eyebrow}>{dateLong}</Text>
          <Text numberOfLines={1} style={[headerStyles.title, compact ? { maxWidth: 142, fontSize: 16 } : null]}>
            {title}
          </Text>
        </View>
      </View>

      <View style={[headerStyles.actions, { gap: compact ? 7 : 13 }]}>
        {showHorizon && !compact ? horizonControls : null}

        <View style={headerStyles.locale}>
          <Pressable
            accessibilityLabel="English"
            accessibilityState={{ selected: locale === 'EN' }}
            onPress={() => onLocaleChange('EN')}
          >
            <Text style={[headerStyles.localeText, locale === 'EN' ? headerStyles.localeActive : null]}>EN</Text>
          </Pressable>
          <Text style={headerStyles.divider}>|</Text>
          <Pressable
            accessibilityLabel="Tiếng Việt"
            accessibilityState={{ selected: locale === 'VI' }}
            onPress={() => onLocaleChange('VI')}
          >
            <Text style={[headerStyles.localeText, locale === 'VI' ? headerStyles.localeActive : null]}>VI</Text>
          </Pressable>
        </View>

        {!compact ? (
          <Pressable accessibilityLabel="Notifications" style={headerStyles.notification}>
            <Bell size={17} color="#4B5563" />
            <View style={headerStyles.notificationDot} />
          </Pressable>
        ) : null}

        {!compact ? (
          <View style={headerStyles.date}>
            <Text style={headerStyles.dateText}>{dateShort}</Text>
            <ChevronDown size={13} color="#6B7280" />
          </View>
        ) : null}
      </View>

      {showHorizon && compact ? <View style={{ width: '100%' }}>{horizonControls}</View> : null}
    </View>
  )
}

const headerStyles = StyleSheet.create({
  header: {
    minHeight: 78,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 16,
    paddingHorizontal: 36,
    borderBottomWidth: 1,
    borderBottomColor: '#ECEEF1',
    backgroundColor: '#fff',
  },
  left: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  menu: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 10,
    position: 'relative',
    zIndex: 3,
    elevation: 3,
  },
  eyebrow: { fontSize: 9, fontWeight: '700', letterSpacing: 1, color: '#969BA6', marginBottom: 4 },
  title: { fontSize: 19, fontWeight: '700', letterSpacing: -0.55, color: colors.text },
  actions: { flexDirection: 'row', alignItems: 'center', gap: 13 },
  horizon: { flexDirection: 'row', borderRadius: 9, backgroundColor: '#F5F6F8', padding: 3 },
  mobileHorizon: { width: '100%', justifyContent: 'space-between' },
  period: { paddingHorizontal: 11, height: 37, borderRadius: 7, alignItems: 'center', justifyContent: 'center' },
  mobilePeriod: { flex: 1, height: 31, paddingHorizontal: 4 },
  periodSubtitle: { fontSize: 8, color: '#9CA3AF', marginTop: 1 },
  periodActive: {
    backgroundColor: '#fff',
    shadowColor: '#111827',
    shadowOpacity: 0.07,
    shadowRadius: 4,
    elevation: 1,
  },
  periodText: { fontSize: 10, color: '#747A86', fontWeight: '500' },
  periodTextActive: { color: colors.text, fontWeight: '700' },
  locale: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    height: 32,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#ECEEF1',
  },
  localeText: { fontSize: 10, color: '#9CA3AF', fontWeight: '600' },
  localeActive: { color: '#111827' },
  divider: { fontSize: 10, color: '#D1D5DB' },
  notification: {
    width: 34,
    height: 34,
    borderRadius: 9,
    borderWidth: 1,
    borderColor: '#ECEEF1',
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  notificationDot: {
    position: 'absolute',
    right: 7,
    top: 6,
    width: 6,
    height: 6,
    borderRadius: 4,
    backgroundColor: colors.orange,
    borderWidth: 1,
    borderColor: '#fff',
  },
  date: { flexDirection: 'row', alignItems: 'center', gap: 7, paddingLeft: 2 },
  dateText: { fontSize: 10, color: '#596170', fontWeight: '500' },
})
