import React from 'react'
import { Bell } from 'lucide-react-native'
import { Pressable, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native'

interface NotificationBellProps {
  count?: number
  onPress: () => void
  size?: number
  disabled?: boolean
  containerStyle?: StyleProp<ViewStyle>
  accessibilityLabel?: string
}

export default function NotificationBell({
  count = 0,
  onPress,
  size = 21,
  disabled = false,
  containerStyle,
  accessibilityLabel,
}: NotificationBellProps) {
  const hasNotifications = count > 0
  const badgeText = count > 99 ? '99+' : String(count)

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? `Thông báo${hasNotifications ? `, ${count} thông báo chưa đọc` : ''}`}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      hitSlop={8}
      style={({ pressed }) => [
        styles.button,
        pressed && !disabled && styles.pressed,
        disabled && styles.disabled,
        containerStyle,
      ]}
    >
      <Bell size={size} color="#57534e" />
      {hasNotifications ? (
        <View style={styles.badge}>
          <Text style={styles.badgeText}>{badgeText}</Text>
        </View>
      ) : null}
    </Pressable>
  )
}

const styles = StyleSheet.create({
  button: {
    width: 42,
    height: 42,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#e7e2dc',
  },
  badge: {
    position: 'absolute',
    top: -4,
    right: -4,
    minWidth: 17,
    height: 17,
    paddingHorizontal: 4,
    borderRadius: 9,
    backgroundColor: '#dc2626',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: '#ffffff',
  },
  badgeText: { color: '#ffffff', fontSize: 9, fontWeight: '800' },
  pressed: { opacity: 0.75 },
  disabled: { opacity: 0.45 },
})
