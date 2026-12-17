// @ts-nocheck
'use client'

import { useState } from 'react'
import { Platform, Pressable, StyleSheet, Text, TextInput, View, type TextStyle } from 'react-native'
import { ApiError, loginWithCredentials } from '../api/client'
import type { Locale } from '../i18n/translations'
import { copy, Panel, styles } from '../screens/manager/ai/shared'

type Props = {
  locale: Locale
  message?: string | null
  onAuthenticated: () => void
}

const webInputReset: TextStyle =
  Platform.select<TextStyle>({
    web: { outlineStyle: 'none' } as TextStyle,
    default: {},
  }) ?? {}

export function AuthPromptPanel({ locale, message, onAuthenticated }: Props) {
  const [identifier, setIdentifier] = useState('')
  const [password, setPassword] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(message ?? null)

  const handleSubmit = async () => {
    if (!identifier.trim() || !password) {
      setError(
        copy(
          locale,
          'Please enter your email or phone number and password.',
          'Vui lòng nhập email hoặc số điện thoại và mật khẩu.',
        ),
      )
      return
    }

    setSubmitting(true)
    setError(null)
    try {
      await loginWithCredentials(identifier, password)
      setPassword('')
      onAuthenticated()
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message)
      } else {
        setError(
          copy(
            locale,
            'Unable to reach the backend authentication service.',
            'Không thể kết nối đến dịch vụ xác thực backend.',
          ),
        )
      }
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Panel
      title={copy(locale, 'Manager Sign In Required', 'Yêu cầu đăng nhập Quản lý')}
      description={copy(
        locale,
        'Sign in with an ADMIN or MANAGER account to load live analytics from the backend.',
        'Đăng nhập bằng tài khoản ADMIN hoặc MANAGER để tải dữ liệu phân tích trực tiếp từ backend.',
      )}
    >
      <View style={authStyles.form}>
        <View>
          <Text style={styles.muted}>
            {copy(locale, 'Email or Phone', 'Email hoặc Số điện thoại')}
          </Text>
          <TextInput
            accessibilityLabel={copy(locale, 'Email or Phone', 'Email hoặc Số điện thoại')}
            value={identifier}
            onChangeText={setIdentifier}
            placeholder="manager@operly.com"
            placeholderTextColor="#9CA3AF"
            autoCapitalize="none"
            style={[authStyles.input, webInputReset]}
          />
        </View>
        <View>
          <Text style={styles.muted}>{copy(locale, 'Password', 'Mật khẩu')}</Text>
          <TextInput
            accessibilityLabel={copy(locale, 'Password', 'Mật khẩu')}
            value={password}
            onChangeText={setPassword}
            secureTextEntry
            placeholder="••••••••"
            placeholderTextColor="#9CA3AF"
            style={[authStyles.input, webInputReset]}
          />
        </View>
        {error ? (
          <Text accessibilityRole="alert" style={authStyles.error}>
            {error}
          </Text>
        ) : null}
        <Pressable
          accessibilityRole="button"
          disabled={submitting}
          onPress={() => void handleSubmit()}
          style={[styles.action, authStyles.submitButton, { opacity: submitting ? 0.65 : 1 }]}
        >
          <Text style={styles.actionText}>
            {submitting
              ? copy(locale, 'Signing in...', 'Đang đăng nhập...')
              : copy(locale, 'Sign In', 'Đăng nhập')}
          </Text>
        </Pressable>
      </View>
    </Panel>
  )
}

const authStyles = StyleSheet.create({
  form: { maxWidth: 420, gap: 11 },
  input: {
    height: 38,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: 8,
    paddingHorizontal: 10,
    marginTop: 5,
    fontSize: 12,
    color: '#111827',
    backgroundColor: '#FFFFFF',
  },
  error: { fontSize: 10, color: '#C94343' },
  submitButton: { alignSelf: 'flex-start' },
})