import React from 'react'
import {
  StyleSheet,
  Text,
  TextInput,
  View,
  type KeyboardTypeOptions,
  type StyleProp,
  type TextInputProps,
  type ViewStyle,
} from 'react-native'

interface AppInputProps {
  label?: string
  value: string
  onChangeText: (value: string) => void
  placeholder?: string
  error?: string
  helperText?: string
  leftElement?: React.ReactNode
  rightElement?: React.ReactNode
  containerStyle?: StyleProp<ViewStyle>
  inputStyle?: TextInputProps['style']
  secureTextEntry?: boolean
  editable?: boolean
  multiline?: boolean
  numberOfLines?: number
  keyboardType?: KeyboardTypeOptions
  autoCapitalize?: TextInputProps['autoCapitalize']
  autoCorrect?: boolean
  returnKeyType?: TextInputProps['returnKeyType']
  onSubmitEditing?: TextInputProps['onSubmitEditing']
  onBlur?: TextInputProps['onBlur']
  onFocus?: TextInputProps['onFocus']
  maxLength?: number
  required?: boolean
  accessibilityLabel?: string
}

export default function AppInput({
  label,
  value,
  onChangeText,
  placeholder,
  error,
  helperText,
  leftElement,
  rightElement,
  containerStyle,
  inputStyle,
  secureTextEntry = false,
  editable = true,
  multiline = false,
  numberOfLines = 4,
  keyboardType = 'default',
  autoCapitalize = 'none',
  autoCorrect = false,
  returnKeyType,
  onSubmitEditing,
  onBlur,
  onFocus,
  maxLength,
  required = false,
  accessibilityLabel,
}: AppInputProps) {
  const hasError = Boolean(error)

  return (
    <View style={[styles.container, containerStyle]}>
      {label ? (
        <Text style={styles.label}>
          {label}
          {required ? <Text style={styles.required}> *</Text> : null}
        </Text>
      ) : null}

      <View style={[styles.inputWrapper, hasError && styles.inputWrapperError, !editable && styles.inputWrapperDisabled, multiline && styles.multilineWrapper]}>
        {leftElement}
        <TextInput
          accessibilityLabel={accessibilityLabel ?? label}
          value={value}
          onChangeText={onChangeText}
          placeholder={placeholder}
          placeholderTextColor="#a8a29e"
          secureTextEntry={secureTextEntry}
          editable={editable}
          multiline={multiline}
          numberOfLines={multiline ? numberOfLines : 1}
          textAlignVertical={multiline ? 'top' : 'center'}
          keyboardType={keyboardType}
          autoCapitalize={autoCapitalize}
          autoCorrect={autoCorrect}
          returnKeyType={returnKeyType}
          onSubmitEditing={onSubmitEditing}
          onBlur={onBlur}
          onFocus={onFocus}
          maxLength={maxLength}
          style={[styles.input, multiline && styles.multilineInput, inputStyle]}
        />
        {rightElement}
      </View>

      {error ? <Text accessibilityRole="alert" style={styles.error}>{error}</Text> : null}
      {!error && helperText ? <Text style={styles.helper}>{helperText}</Text> : null}
    </View>
  )
}

const styles = StyleSheet.create({
  container: { width: '100%', gap: 7 },
  label: { color: '#44403c', fontSize: 13, fontWeight: '700' },
  required: { color: '#b91c1c' },
  inputWrapper: {
    minHeight: 46,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 12,
    borderWidth: 1,
    borderColor: '#e7e2dc',
    borderRadius: 10,
    backgroundColor: '#ffffff',
  },
  inputWrapperError: { borderColor: '#dc2626' },
  inputWrapperDisabled: { backgroundColor: '#f5f5f4', opacity: 0.75 },
  input: { flex: 1, minWidth: 0, paddingVertical: 10, color: '#1c1917', fontSize: 14 },
  multilineWrapper: { alignItems: 'flex-start', minHeight: 110, paddingVertical: 8 },
  multilineInput: { minHeight: 90 },
  error: { color: '#b91c1c', fontSize: 12 },
  helper: { color: '#78716c', fontSize: 12 },
})
