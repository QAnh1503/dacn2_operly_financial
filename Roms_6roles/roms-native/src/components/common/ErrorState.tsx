import React, { type ReactNode } from 'react'
import { AlertCircle } from 'lucide-react-native'
import { StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native'
import AppButton from './AppButton'

interface ErrorStateProps {
  title?: string
  message?: string
  icon?: ReactNode
  retryLabel?: string
  onRetry?: () => void
  containerStyle?: StyleProp<ViewStyle>
}

export default function ErrorState({
  title = 'Đã xảy ra lỗi',
  message = 'Không thể tải dữ liệu. Vui lòng thử lại.',
  icon,
  retryLabel = 'Thử lại',
  onRetry,
  containerStyle,
}: ErrorStateProps) {
  return (
    <View style={[styles.container, containerStyle]}>
      <View style={styles.iconContainer}>
        {icon ?? <AlertCircle size={28} color="#b91c1c" />}
      </View>
      <Text style={styles.title}>{title}</Text>
      <Text style={styles.message}>{message}</Text>
      {onRetry ? <AppButton label={retryLabel} onPress={onRetry} variant="outline" size="sm" /> : null}
    </View>
  )
}

const styles = StyleSheet.create({
  container: { minHeight: 180, alignItems: 'center', justifyContent: 'center', padding: 24, gap: 10 },
  iconContainer: {
    width: 56,
    height: 56,
    borderRadius: 18,
    backgroundColor: '#fef2f2',
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: { color: '#292524', fontSize: 16, fontWeight: '800', textAlign: 'center' },
  message: { maxWidth: 300, color: '#78716c', fontSize: 13, lineHeight: 19, textAlign: 'center' },
})
