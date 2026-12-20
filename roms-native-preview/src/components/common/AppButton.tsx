import React, { type ReactNode } from 'react'
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  type StyleProp,
  type TextStyle,
  type ViewStyle,
} from 'react-native'

export type AppButtonVariant = 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger'
export type AppButtonSize = 'sm' | 'md' | 'lg'

interface AppButtonProps {
  label: string
  onPress: () => void
  variant?: AppButtonVariant
  size?: AppButtonSize
  leftIcon?: ReactNode
  rightIcon?: ReactNode
  loading?: boolean
  disabled?: boolean
  fullWidth?: boolean
  style?: StyleProp<ViewStyle>
  textStyle?: StyleProp<TextStyle>
  accessibilityLabel?: string
}

const VARIANTS = {
  primary: { backgroundColor: '#ea580c', borderColor: '#ea580c', textColor: '#ffffff' },
  secondary: { backgroundColor: '#ffffff', borderColor: '#e7e2dc', textColor: '#292524' },
  outline: { backgroundColor: 'transparent', borderColor: '#ea580c', textColor: '#c2410c' },
  ghost: { backgroundColor: 'transparent', borderColor: 'transparent', textColor: '#57534e' },
  danger: { backgroundColor: '#b91c1c', borderColor: '#b91c1c', textColor: '#ffffff' },
} as const

const SIZES = {
  sm: { minHeight: 36, paddingHorizontal: 12, fontSize: 12 },
  md: { minHeight: 44, paddingHorizontal: 16, fontSize: 14 },
  lg: { minHeight: 52, paddingHorizontal: 20, fontSize: 15 },
} as const

export default function AppButton({
  label,
  onPress,
  variant = 'primary',
  size = 'md',
  leftIcon,
  rightIcon,
  loading = false,
  disabled = false,
  fullWidth = false,
  style,
  textStyle,
  accessibilityLabel,
}: AppButtonProps) {
  const colors = VARIANTS[variant]
  const dimensions = SIZES[size]
  const unavailable = disabled || loading

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={{ disabled: unavailable, busy: loading }}
      disabled={unavailable}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        {
          backgroundColor: colors.backgroundColor,
          borderColor: colors.borderColor,
          minHeight: dimensions.minHeight,
          paddingHorizontal: dimensions.paddingHorizontal,
        },
        fullWidth && styles.fullWidth,
        pressed && !unavailable && styles.pressed,
        unavailable && styles.disabled,
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator size="small" color={colors.textColor} />
      ) : (
        <>
          {leftIcon}
          <Text style={[styles.label, { color: colors.textColor, fontSize: dimensions.fontSize }, textStyle]}>
            {label}
          </Text>
          {rightIcon}
        </>
      )}
    </Pressable>
  )
}

const styles = StyleSheet.create({
  button: {
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'flex-start',
    gap: 8,
    borderWidth: 1,
    borderRadius: 10,
    paddingVertical: 8,
  },
  fullWidth: { alignSelf: 'stretch', width: '100%' },
  label: { fontWeight: '700', textAlign: 'center' },
  pressed: { opacity: 0.82 },
  disabled: { opacity: 0.5 },
})
