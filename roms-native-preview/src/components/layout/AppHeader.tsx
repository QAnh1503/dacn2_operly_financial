import React, { type ReactNode } from 'react'
import {
  Pressable,
  StyleSheet,
  Text,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native'
import { ChevronLeft } from 'lucide-react-native'

interface AppHeaderProps {
  title: string
  subtitle?: string
  eyebrow?: string

  onBack?: () => void
  backLabel?: string

  leftAction?: ReactNode
  rightActions?: ReactNode

  containerStyle?: StyleProp<ViewStyle>
  contentStyle?: StyleProp<ViewStyle>

  showBorder?: boolean
}

export default function AppHeader({
  title,
  subtitle,
  eyebrow,
  onBack,
  backLabel = 'Quay lại',
  leftAction,
  rightActions,
  containerStyle,
  contentStyle,
  showBorder = true,
}: AppHeaderProps) {
  return (
    <View
      style={[
        styles.container,
        showBorder && styles.border,
        containerStyle,
      ]}
    >
      <View style={[styles.content, contentStyle]}>
        <View style={styles.leftSection}>
          {onBack ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={backLabel}
              onPress={onBack}
              hitSlop={8}
              style={({ pressed }) => [
                styles.backButton,
                pressed && styles.pressed,
              ]}
            >
              <ChevronLeft size={22} color="#57534e" />
            </Pressable>
          ) : null}

          {leftAction}

          <View style={styles.heading}>
            {eyebrow ? (
              <Text style={styles.eyebrow}>
                {eyebrow.toUpperCase()}
              </Text>
            ) : null}

            <Text
              numberOfLines={2}
              style={styles.title}
            >
              {title}
            </Text>

            {subtitle ? (
              <Text
                numberOfLines={2}
                style={styles.subtitle}
              >
                {subtitle}
              </Text>
            ) : null}
          </View>
        </View>

        {rightActions ? (
          <View style={styles.actions}>
            {rightActions}
          </View>
        ) : null}
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
    backgroundColor: '#ffffff',
    paddingHorizontal: 20,
    paddingVertical: 14,
  },

  border: {
    borderBottomWidth: 1,
    borderBottomColor: '#e7e2dc',
  },

  content: {
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },

  leftSection: {
    flex: 1,
    minWidth: 0,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },

  heading: {
    flex: 1,
    minWidth: 0,
    gap: 3,
  },

  eyebrow: {
    color: '#ea580c',
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1,
  },

  title: {
    color: '#1a1714',
    fontSize: 19,
    fontWeight: '800',
  },

  subtitle: {
    color: '#78716c',
    fontSize: 12,
    lineHeight: 17,
  },

  backButton: {
    width: 38,
    height: 38,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#f5f5f4',
  },

  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 8,
  },

  pressed: {
    opacity: 0.65,
  },
})
