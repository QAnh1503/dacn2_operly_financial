'use client'

import { useState } from 'react'
import { Pressable, Text, TextInput, View } from '../lib/native'
import { ApiError, loginWithCredentials } from '../api/client'
import type { Locale } from '../i18n/translations'
import { copy, Panel, styles } from '../screens/manager/ai/shared'

type Props = {
  locale: Locale
  message?: string | null
  onAuthenticated: () => void
}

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
      <View style={{ maxWidth: 420, gap: 11 }}>
        <View>
          <Text style={styles.muted}>
            {copy(locale, 'Email or Phone', 'Email hoặc Số điện thoại')}
          </Text>
          <TextInput
            accessibilityLabel={copy(locale, 'Email or Phone', 'Email hoặc Số điện thoại')}
            value={identifier}
            onChangeText={setIdentifier}
            placeholder="manager@operly.com"
            autoCapitalize="none"
            style={inputStyle}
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
            style={inputStyle}
          />
        </View>
        {error ? (
          <Text accessibilityRole="alert" style={{ fontSize: 10, color: '#C94343' }}>
            {error}
          </Text>
        ) : null}
        <Pressable
          accessibilityRole="button"
          disabled={submitting}
          onPress={() => void handleSubmit()}
          style={[styles.action, { alignSelf: 'flex-start', opacity: submitting ? 0.65 : 1 }]}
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

const inputStyle = {
  height: 38,
  borderWidth: 1,
  borderColor: '#E5E7EB',
  borderRadius: 8,
  paddingHorizontal: 10,
  marginTop: 5,
  fontSize: 12,
  color: '#111827',
  backgroundColor: '#FFFFFF',
}
