// @ts-nocheck
'use client'

import { useState } from 'react'
import { Modal, Platform, Pressable, StyleSheet, Text, TextInput, View, type ViewStyle } from 'react-native'
import { useQuery } from '@tanstack/react-query'
import { LogOut, X } from 'lucide-react-native'
import type { Locale } from '../../../i18n/translations'
import { useAuthStore } from '@/stores/authStore'
import { authService } from '@/services/modules/authService'
import { copy, Panel, ScreenFrame, styles, Tag } from '../ai/shared'

const webInputReset: ViewStyle =
  Platform.select<ViewStyle>({
    web: { outlineStyle: 'none' } as ViewStyle,
    default: {},
  }) ?? {}

const modalShadow: ViewStyle =
  Platform.select<ViewStyle>({
    web: { boxShadow: '0 20px 60px rgba(17, 24, 39, 0.2)' } as ViewStyle,
    default: {
      shadowColor: '#111827',
      shadowOffset: { width: 0, height: 20 },
      shadowOpacity: 0.2,
      shadowRadius: 30,
      elevation: 12,
    },
  }) ?? {}

export function MyProfileScreen({ locale }: { locale: Locale }) {
  const storeUser = useAuthStore((s) => s.user)
  const meQuery = useQuery({
    queryKey: ['auth', 'me'],
    queryFn: () => authService.getMe(),
    staleTime: 60000,
  })
  const user: any = meQuery.data ?? storeUser ?? {}
  const fullName = user.fullName || user.name || 'Manager'
  const email = user.email || '--'
  const phone = user.phone || '--'
  const roleName = typeof user.role === 'object' ? user.role?.name : user.role || 'MANAGER'
  const initials = String(fullName)
    .split(' ')
    .filter(Boolean)
    .map((p: string) => p[0])
    .slice(0, 2)
    .join('')
    .toUpperCase() || 'MG'

  const [current, setCurrent] = useState('')
  const [next, setNext] = useState('')
  const [confirm, setConfirm] = useState('')
  const [message, setMessage] = useState('')

  const submit = () => {
    if (!current || next.length < 8 || next !== confirm) {
      setMessage(
        copy(
          locale,
          'Enter your current password and a matching new password of at least 8 characters.',
          'Nhập mật khẩu hiện tại và mật khẩu mới trùng khớp, tối thiểu 8 ký tự.',
        ),
      )
      return
    }
    setMessage(
      copy(
        locale,
        'Password update request is ready for secure account verification.',
        'Yêu cầu đổi mật khẩu đã sẵn sàng để xác minh tài khoản an toàn.',
      ),
    )
    setCurrent('')
    setNext('')
    setConfirm('')
  }

  const fields = [
    { label: copy(locale, 'Current password', 'Mật khẩu hiện tại'), value: current, setter: setCurrent },
    { label: copy(locale, 'New password', 'Mật khẩu mới'), value: next, setter: setNext },
    { label: copy(locale, 'Confirm new password', 'Xác nhận mật khẩu mới'), value: confirm, setter: setConfirm },
  ]

  const isSuccess = message.includes('ready') || message.includes('sẵn sàng')

  return (
    <ScreenFrame
      locale={locale}
      title={copy(locale, 'My Profile', 'Hồ sơ của tôi')}
      subtitle={copy(
        locale,
        'Manager account details and security settings.',
        'Thông tin tài khoản quản lý và cài đặt bảo mật.',
      )}
    >
      <Panel
        title={copy(locale, 'Manager profile', 'Hồ sơ quản lý')}
        description={copy(locale, 'Restaurant account information', 'Thông tin tài khoản nhà hàng')}
      >
        <View style={[styles.row, profileStyles.profileRow]}>
          <View style={profileStyles.avatar}>
            <Text style={profileStyles.initials}>{initials}</Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={profileStyles.name}>{fullName}</Text>
            <Text style={[styles.muted, { marginTop: 4 }]}>{email}</Text>
            <View style={[styles.row, { gap: 7, marginTop: 8 }]}>
              <Tag tone="orange">{roleName}</Tag>
              <Tag tone="gray">{copy(locale, 'Active Account', 'Đang hoạt động')}</Tag>
            </View>
          </View>
        </View>

        <View style={styles.divider} />

        <View style={[styles.row, { gap: 10, flexWrap: 'wrap' }]}>
          <View style={{ flex: 1, minWidth: 160 }}>
            <Text style={styles.muted}>{copy(locale, 'PHONE', 'ĐIỆN THOẠI')}</Text>
            <Text style={[styles.td, styles.bold, { marginTop: 5 }]}>{phone}</Text>
          </View>
          <View style={{ flex: 1, minWidth: 160 }}>
            <Text style={styles.muted}>{copy(locale, 'USER ID', 'MÃ TÀI KHOẢN')}</Text>
            <Text style={[styles.td, styles.bold, { marginTop: 5 }]}>{user.id ? String(user.id).slice(0, 12) : '--'}</Text>
          </View>
        </View>
      </Panel>

      <Panel
        title={copy(locale, 'Change password', 'Đổi mật khẩu')}
        description={copy(
          locale,
          'Use a unique password with at least 8 characters.',
          'Sử dụng mật khẩu riêng biệt có ít nhất 8 ký tự.',
        )}
      >
        <View style={profileStyles.form}>
          {fields.map((field) => (
            <View key={field.label}>
              <Text style={styles.muted}>{field.label}</Text>
              <TextInput
                accessibilityLabel={field.label}
                secureTextEntry
                value={field.value}
                onChangeText={field.setter}
                style={[profileStyles.input, webInputReset]}
              />
            </View>
          ))}

          {message ? (
            <Text
              accessibilityLiveRegion="polite"
              style={[profileStyles.message, { color: isSuccess ? '#21834A' : '#C94343' }]}
            >
              {message}
            </Text>
          ) : null}

          <Pressable accessibilityRole="button" onPress={submit} style={[styles.action, { alignSelf: 'flex-start' }]}>
            <Text style={styles.actionText}>{copy(locale, 'Update password', 'Cập nhật mật khẩu')}</Text>
          </Pressable>
        </View>
      </Panel>
    </ScreenFrame>
  )
}

export function LogoutModal({
  visible,
  locale,
  onClose,
  onConfirm,
}: {
  visible: boolean
  locale: Locale
  onClose: () => void
  onConfirm: () => void
}) {
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={profileStyles.overlay}>
        <Pressable
          accessibilityLabel={copy(locale, 'Close dialog', 'Đóng hộp thoại')}
          onPress={onClose}
          style={profileStyles.backdrop}
        />
        <View style={[profileStyles.modal, modalShadow]}>
          <View style={[styles.row, { marginBottom: 12 }]}>
            <View style={profileStyles.logoutIcon}>
              <LogOut size={16} color="#C94343" />
            </View>
            <Text style={[styles.panelTitle, { flex: 1, marginLeft: 10 }]}>
              {copy(locale, 'Log out of Operly?', 'Đăng xuất khỏi Operly?')}
            </Text>
            <Pressable accessibilityLabel={copy(locale, 'Close dialog', 'Đóng hộp thoại')} onPress={onClose}>
              <X size={18} color="#69707C" />
            </Pressable>
          </View>

          <Text style={styles.panelDescription}>
            {copy(
              locale,
              'You’ll need to sign in again to access your restaurant dashboard.',
              'Bạn sẽ cần đăng nhập lại để truy cập trang quản lý nhà hàng.',
            )}
          </Text>

          <View style={[styles.row, { justifyContent: 'flex-end', gap: 8, marginTop: 20 }]}>
            <Pressable accessibilityRole="button" onPress={onClose} style={styles.secondaryAction}>
              <Text style={styles.secondaryText}>{copy(locale, 'Stay signed in', 'Tiếp tục sử dụng')}</Text>
            </Pressable>
            <Pressable accessibilityRole="button" onPress={onConfirm} style={[styles.action, { backgroundColor: '#C94343' }]}>
              <Text style={styles.actionText}>{copy(locale, 'Log out', 'Đăng xuất')}</Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  )
}

const profileStyles = StyleSheet.create({
  profileRow: { gap: 14, alignItems: 'center', paddingVertical: 8 },
  avatar: {
    width: 58,
    height: 58,
    borderRadius: 29,
    backgroundColor: '#FFF2E8',
    alignItems: 'center',
    justifyContent: 'center',
  },
  initials: { fontSize: 18, fontWeight: '800', color: '#E96500' },
  name: { fontSize: 17, fontWeight: '700', color: '#111827' },
  form: { maxWidth: 480, gap: 11 },
  input: {
    height: 39,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: 8,
    paddingHorizontal: 10,
    marginTop: 5,
    fontSize: 12,
    color: '#111827',
    backgroundColor: '#FFFFFF',
  },
  message: { fontSize: 10 },
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(17,24,39,.48)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  backdrop: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0 },
  modal: { backgroundColor: '#FFFFFF', borderRadius: 16, padding: 21, width: '100%', maxWidth: 390 },
  logoutIcon: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: '#FFF0F0',
    alignItems: 'center',
    justifyContent: 'center',
  },
})