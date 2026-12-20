import React from 'react'
import { ActivityIndicator, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native'

interface LoadingProps {
  label?: string
  fullScreen?: boolean
  size?: 'small' | 'large'
  containerStyle?: StyleProp<ViewStyle>
}

export default function Loading({
  label = 'Đang tải dữ liệu...',
  fullScreen = false,
  size = 'large',
  containerStyle,
}: LoadingProps) {
  return (
    <View style={[styles.container, fullScreen && styles.fullScreen, containerStyle]}>
      <ActivityIndicator size={size} color="#ea580c" />
      {label ? <Text style={styles.label}>{label}</Text> : null}
    </View>
  )
}

const styles = StyleSheet.create({
  container: { minHeight: 120, alignItems: 'center', justifyContent: 'center', padding: 20, gap: 12 },
  fullScreen: { flex: 1, backgroundColor: '#f7f5f2' },
  label: { color: '#78716c', fontSize: 13, fontWeight: '600' },
})
