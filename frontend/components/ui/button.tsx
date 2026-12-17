import type { ReactNode } from 'react'
import {
  Pressable,
  StyleSheet,
  Text,
  View,
  type PressableProps,
  type StyleProp,
  type TextStyle,
  type ViewStyle,
} from 'react-native'

export type ButtonVariant = 'default' | 'outline' | 'secondary' | 'ghost' | 'destructive' | 'link'
export type ButtonSize = 'default' | 'xs' | 'sm' | 'lg' | 'icon' | 'icon-xs' | 'icon-sm' | 'icon-lg'

export type ButtonProps = Omit<PressableProps, 'children' | 'style'> & {
  variant?: ButtonVariant
  size?: ButtonSize
  style?: StyleProp<ViewStyle>
  textStyle?: StyleProp<TextStyle>
  children?: ReactNode | ((state: { pressed: boolean; hovered?: boolean }) => ReactNode)
}

const palette = {
  primary: '#FF6B00',
  primaryHover: '#E85F00',
  primaryText: '#FFFFFF',
  secondary: '#F4F5F6',
  secondaryHover: '#E9ECEF',
  secondaryText: '#111827',
  outlineBg: '#FFFFFF',
  outlineHover: '#F9FAFB',
  outlineBorder: '#E5E7EB',
  ghostHover: '#F4F5F6',
  destructiveBg: 'rgba(220, 38, 38, 0.1)',
  destructiveHover: 'rgba(220, 38, 38, 0.18)',
  destructiveText: '#DC2626',
  linkText: '#FF6B00',
}

export function Button({
  variant = 'default',
  size = 'default',
  disabled = false,
  style,
  textStyle,
  children,
  ...props
}: ButtonProps) {
  const renderContent = (state: { pressed: boolean; hovered?: boolean }) => {
    const resolvedChildren = typeof children === 'function' ? children(state) : children
    if (typeof resolvedChildren === 'string' || typeof resolvedChildren === 'number') {
      return (
        <Text
          numberOfLines={1}
          style={[buttonTextStyles.base, buttonTextStyles[size], buttonTextStyles[variant], textStyle]}
        >
          {resolvedChildren}
        </Text>
      )
    }
    return resolvedChildren
  }

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: Boolean(disabled) }}
      disabled={disabled}
      style={({ pressed, hovered }: { pressed: boolean; hovered?: boolean }) => [
        buttonStyles.base,
        buttonStyles[size],
        buttonStyles[variant],
        hovered && variant === 'default' ? buttonStyles.defaultHover : null,
        hovered && variant === 'outline' ? buttonStyles.outlineHover : null,
        hovered && variant === 'secondary' ? buttonStyles.secondaryHover : null,
        hovered && variant === 'ghost' ? buttonStyles.ghostHover : null,
        hovered && variant === 'destructive' ? buttonStyles.destructiveHover : null,
        pressed && !disabled && variant !== 'link' ? buttonStyles.pressed : null,
        disabled ? buttonStyles.disabled : null,
        style,
      ]}
      {...props}
    >
      {(state) => <View style={buttonStyles.inner}>{renderContent(state)}</View>}
    </Pressable>
  )
}

const buttonStyles = StyleSheet.create({
  base: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: 'transparent',
    alignSelf: 'flex-start',
  },
  inner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  pressed: {
    transform: [{ translateY: 1 }],
  },
  disabled: {
    opacity: 0.5,
  },
  // Variants
  default: {
    backgroundColor: palette.primary,
  },
  defaultHover: {
    backgroundColor: palette.primaryHover,
  },
  outline: {
    backgroundColor: palette.outlineBg,
    borderColor: palette.outlineBorder,
  },
  outlineHover: {
    backgroundColor: palette.outlineHover,
  },
  secondary: {
    backgroundColor: palette.secondary,
  },
  secondaryHover: {
    backgroundColor: palette.secondaryHover,
  },
  ghost: {
    backgroundColor: 'transparent',
  },
  ghostHover: {
    backgroundColor: palette.ghostHover,
  },
  destructive: {
    backgroundColor: palette.destructiveBg,
  },
  destructiveHover: {
    backgroundColor: palette.destructiveHover,
  },
  link: {
    backgroundColor: 'transparent',
    borderWidth: 0,
    paddingHorizontal: 0,
    paddingVertical: 0,
    height: 'auto',
  },
  // Sizes
  defaultSize: {
    height: 36,
    paddingHorizontal: 12,
  },
  xs: {
    height: 26,
    paddingHorizontal: 8,
    borderRadius: 6,
  },
  sm: {
    height: 30,
    paddingHorizontal: 10,
    borderRadius: 7,
  },
  lg: {
    height: 40,
    paddingHorizontal: 14,
  },
  icon: {
    width: 36,
    height: 36,
    paddingHorizontal: 0,
  },
  'icon-xs': {
    width: 26,
    height: 26,
    paddingHorizontal: 0,
    borderRadius: 6,
  },
  'icon-sm': {
    width: 30,
    height: 30,
    paddingHorizontal: 0,
    borderRadius: 7,
  },
  'icon-lg': {
    width: 40,
    height: 40,
    paddingHorizontal: 0,
  },
})

const buttonTextStyles = StyleSheet.create({
  base: {
    fontSize: 13,
    fontWeight: '600',
  },
  // Size text
  defaultSize: {
    fontSize: 13,
  },
  xs: {
    fontSize: 11,
  },
  sm: {
    fontSize: 12,
  },
  lg: {
    fontSize: 14,
  },
  icon: {
    fontSize: 13,
  },
  'icon-xs': {
    fontSize: 11,
  },
  'icon-sm': {
    fontSize: 12,
  },
  'icon-lg': {
    fontSize: 14,
  },
  // Variant text
  default: {
    color: palette.primaryText,
  },
  outline: {
    color: palette.secondaryText,
  },
  secondary: {
    color: palette.secondaryText,
  },
  ghost: {
    color: palette.secondaryText,
  },
  destructive: {
    color: palette.destructiveText,
  },
  link: {
    color: palette.linkText,
    textDecorationLine: 'underline',
  },
})