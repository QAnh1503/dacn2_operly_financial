import React, { type ReactNode } from 'react'
import { StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native'
import AppButton from './AppButton'

interface EmptyStateProps {
  title?: string
  description?: string
  icon?: ReactNode
  actionLabel?: string
  onAction?: () => void
  containerStyle?: StyleProp<ViewStyle>
}

export default function EmptyState({
  title = 'Không có dữ liệu',
  description = 'Hiện chưa có dữ liệu để hiển thị.',
  icon,
  actionLabel,
  onAction,
  containerStyle,
}: EmptyStateProps) {
  return (
    <View style={[styles.container, containerStyle]}>
      <View style={styles.iconContainer}>
        {icon ?? <Text style={styles.defaultIcon}>⌕</Text>}
      </View>
      <Text style={styles.title}>{title}</Text>
      <Text style={styles.description}>{description}</Text>
      {actionLabel && onAction ? (
        <AppButton label={actionLabel} onPress={onAction} size="sm" variant="outline" />
      ) : null}
    </View>
  )
}

const styles = StyleSheet.create({
  container: {
    minHeight: 190,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    gap: 10,
  },
  iconContainer: {
    width: 58,
    height: 58,
    borderRadius: 18,
    backgroundColor: '#fff7ed',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  defaultIcon: { color: '#ea580c', fontSize: 34, lineHeight: 38 },
  title: { color: '#292524', fontSize: 16, fontWeight: '800', textAlign: 'center' },
  description: { maxWidth: 280, color: '#78716c', fontSize: 13, lineHeight: 19, textAlign: 'center' },
})
