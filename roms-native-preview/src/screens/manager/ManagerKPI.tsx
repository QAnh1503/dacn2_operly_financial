import React from 'react'
import {
  View,
  Text,
  StyleSheet,
  type ViewStyle,
} from 'react-native'
import type { LucideIcon } from 'lucide-react-native'

interface ManagerKPIProps {
  icon: LucideIcon
  label: string
  value: string
  detail: string
  variant?: 'default' | 'success' | 'warning' | 'danger'
  style?: ViewStyle
}

const variantColors = {
  default: {
    color: '#ea580c',
    background: '#fff7ed',
  },
  success: {
    color: '#16a34a',
    background: '#f0fdf4',
  },
  warning: {
    color: '#d97706',
    background: '#fffbeb',
  },
  danger: {
    color: '#dc2626',
    background: '#fef2f2',
  },
}

export default function ManagerKPI({
  icon: Icon,
  label,
  value,
  detail,
  variant = 'default',
  style,
}: ManagerKPIProps) {
  const colors = variantColors[variant]

  return (
    <View style={[styles.card, style]}>
      <View style={styles.topSection}>
        <View
          style={[
            styles.iconContainer,
            { backgroundColor: colors.background },
          ]}
        >
          <Icon size={20} color={colors.color} strokeWidth={2.2} />
        </View>
      </View>

      <View style={styles.content}>
        <Text style={styles.label} numberOfLines={2}>
          {label}
        </Text>

        <Text style={styles.value} numberOfLines={1} adjustsFontSizeToFit>
          {value}
        </Text>

        <Text
          style={[
            styles.detail,
            { color: colors.color },
          ]}
          numberOfLines={2}
        >
          {detail}
        </Text>
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  card: {
    flex: 1,
    minWidth: 0,
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#e7e2dc',
    borderRadius: 14,
    padding: 16,
    gap: 12,
    shadowColor: '#292524',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.035,
    shadowRadius: 6,
    elevation: 1,
  },

  topSection: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },

  iconContainer: {
    width: 42,
    height: 42,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },

  content: {
    flex: 1,
    minWidth: 0,
    gap: 7,
  },

  label: {
    color: '#78716c',
    fontSize: 12,
    fontWeight: '600',
    lineHeight: 18,
  },

  value: {
    color: '#1c1917',
    fontSize: 26,
    fontWeight: '800',
    lineHeight: 32,
    letterSpacing: -0.5,
  },

  detail: {
    fontSize: 11,
    fontWeight: '700',
    lineHeight: 16,
  },
})
