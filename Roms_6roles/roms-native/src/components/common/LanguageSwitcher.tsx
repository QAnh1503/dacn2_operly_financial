import React from 'react'
import { Pressable, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native'

export type AppLanguage = 'vi' | 'en'

interface LanguageSwitcherProps {
  value: AppLanguage
  onChange: (language: AppLanguage) => void
  disabled?: boolean
  containerStyle?: StyleProp<ViewStyle>
}

export default function LanguageSwitcher({
  value,
  onChange,
  disabled = false,
  containerStyle,
}: LanguageSwitcherProps) {
  return (
    <View
      accessibilityRole="radiogroup"
      style={[styles.container, disabled && styles.disabled, containerStyle]}
    >
      {(['vi', 'en'] as const).map((language) => {
        const selected = value === language
        return (
          <Pressable
            key={language}
            accessibilityRole="radio"
            accessibilityState={{ selected, disabled }}
            disabled={disabled}
            onPress={() => onChange(language)}
            style={[styles.option, selected && styles.optionActive]}
          >
            <Text style={[styles.optionText, selected && styles.optionTextActive]}>
              {language === 'vi' ? 'VI' : 'EN'}
            </Text>
          </Pressable>
        )
      })}
    </View>
  )
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 3,
    borderRadius: 10,
    backgroundColor: '#f5f5f4',
    borderWidth: 1,
    borderColor: '#e7e2dc',
    gap: 3,
  },
  option: { minWidth: 38, minHeight: 32, alignItems: 'center', justifyContent: 'center', borderRadius: 7, paddingHorizontal: 8 },
  optionActive: { backgroundColor: '#ea580c' },
  optionText: { color: '#78716c', fontSize: 11, fontWeight: '800' },
  optionTextActive: { color: '#ffffff' },
  disabled: { opacity: 0.5 },
})
