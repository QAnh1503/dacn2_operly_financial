import { useState } from 'react'
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { SafeAreaView } from 'react-native-safe-area-context'
import { ArrowLeft, Save } from 'lucide-react-native'
import { useNavigation } from '@react-navigation/native'

import { useAuth } from '@/hooks/useAuth'
import { useAuthStore } from '@/stores/authStore'
import { authService } from '@/services/modules/authService'
import { useClientLocale } from '@/contexts/ClientLocaleContext'
import { colors } from '@/theme'

const PROFILE_KEY = ['auth', 'me'] as const

export default function CustomerProfileScreen() {
  const navigation = useNavigation<any>()
  const { t } = useClientLocale()
  const { user, tokens } = useAuth()
  const setAuth = useAuthStore((state) => state.setAuth)
  const queryClient = useQueryClient()
  const [draft, setDraft] = useState<{ fullName?: string; phone?: string; email?: string }>({})
  const [validationError, setValidationError] = useState('')

  const profileQuery = useQuery({
    queryKey: PROFILE_KEY,
    queryFn: authService.getMe,
    enabled: Boolean(user),
    retry: false,
  })

  const profile = profileQuery.data ?? user

  const saveMutation = useMutation({
    mutationFn: authService.updateMe,
    onSuccess: async (updated) => {
      queryClient.setQueryData(PROFILE_KEY, updated)
      await queryClient.invalidateQueries({ queryKey: PROFILE_KEY })
      if (tokens) setAuth(updated, tokens)
      setDraft({})
    },
  })

  const handleSave = () => {
    const fullName = (draft.fullName ?? profile?.fullName ?? '').trim()
    const phone = (draft.phone ?? profile?.phone ?? '').replace(/[\s()-]/g, '')
    const email = (draft.email ?? profile?.email ?? '').trim().toLowerCase()
    if (!fullName) {
      setValidationError(t('Nhập họ và tên.', 'Enter your full name.'))
      return
    }
    if (!/^\+?\d{8,15}$/.test(phone)) {
      setValidationError(t('Nhập số điện thoại hợp lệ.', 'Enter a valid phone number.'))
      return
    }
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setValidationError(t('Nhập email hợp lệ.', 'Enter a valid email address.'))
      return
    }
    setValidationError('')
    saveMutation.mutate({ fullName, phone, email: email || null })
  }

  const field = (label: string, value: string, onChangeText: (value: string) => void, options?: {
    keyboardType?: 'default' | 'phone-pad' | 'email-address'
    autoCapitalize?: 'none' | 'words'
  }) => (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        value={value}
        onChangeText={value => {
          setValidationError('')
          saveMutation.reset()
          onChangeText(value)
        }}
        keyboardType={options?.keyboardType ?? 'default'}
        autoCapitalize={options?.autoCapitalize ?? 'words'}
        autoComplete={options?.keyboardType === 'email-address' ? 'email' : undefined}
        style={styles.input}
        editable={!saveMutation.isPending}
      />
    </View>
  )

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <View style={styles.heading}>
          <Pressable accessibilityRole="button" onPress={() => navigation.goBack()} style={styles.backButton}>
            <ArrowLeft size={18} color={colors.text} />
          </Pressable>
          <View style={styles.headingCopy}>
            <Text style={styles.title}>{t('Hồ sơ cá nhân', 'Personal profile')}</Text>
            <Text style={styles.subtitle}>{t('Chỉnh sửa thông tin liên hệ của bạn.', 'Update your contact information.')}</Text>
          </View>
        </View>

        {profileQuery.isLoading ? <ActivityIndicator color={colors.brand} style={styles.loader} /> : null}
        {profileQuery.isError ? (
          <View style={styles.messageBox}>
            <Text style={styles.errorText}>{t('Không tải được hồ sơ từ hệ thống.', 'Could not load your profile from the server.')}</Text>
            <Pressable onPress={() => void profileQuery.refetch()}><Text style={styles.retry}>{t('Thử lại', 'Retry')}</Text></Pressable>
          </View>
        ) : null}
        {saveMutation.isError ? (
          <View style={styles.messageBox}>
            <Text style={styles.errorText}>{t('Không lưu được hồ sơ. Hãy kiểm tra số điện thoại hoặc email đã được sử dụng chưa.', 'Profile could not be saved. Check whether the phone number or email is already in use.')}</Text>
          </View>
        ) : null}
        {validationError ? <View style={styles.messageBox}><Text style={styles.errorText}>{validationError}</Text></View> : null}
        {saveMutation.isSuccess ? (
          <View style={styles.successBox}><Text style={styles.successText}>{t('Hồ sơ đã được lưu.', 'Profile saved.')}</Text></View>
        ) : null}

        {profile ? (
          <View style={styles.card}>
            {field(t('Họ và tên', 'Full name'), draft.fullName ?? profile.fullName ?? '', value => setDraft(current => ({ ...current, fullName: value })))}
            {field(t('Số điện thoại', 'Phone number'), draft.phone ?? profile.phone ?? '', value => setDraft(current => ({ ...current, phone: value })), { keyboardType: 'phone-pad', autoCapitalize: 'none' })}
            {field(t('Email', 'Email'), draft.email ?? profile.email ?? '', value => setDraft(current => ({ ...current, email: value })), { keyboardType: 'email-address', autoCapitalize: 'none' })}
            <Pressable
              accessibilityRole="button"
              onPress={handleSave}
              disabled={saveMutation.isPending || profileQuery.isLoading}
              style={[styles.saveButton, (saveMutation.isPending || profileQuery.isLoading) && styles.disabledButton]}
            >
              {saveMutation.isPending ? <ActivityIndicator color={colors.white} /> : <Save size={17} color={colors.white} />}
              <Text style={styles.saveText}>{saveMutation.isPending ? t('Đang lưu…', 'Saving…') : t('Lưu hồ sơ', 'Save profile')}</Text>
            </Pressable>
          </View>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: colors.background },
  content: { width: '100%', maxWidth: 760, alignSelf: 'center', padding: 20, gap: 16 },
  heading: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  backButton: { width: 42, height: 42, borderRadius: 12, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.borderWarm, alignItems: 'center', justifyContent: 'center' },
  headingCopy: { flex: 1, gap: 4 },
  title: { color: colors.text, fontSize: 23, fontWeight: '800' },
  subtitle: { color: colors.textSecondary, fontSize: 14 },
  loader: { marginTop: 36 },
  card: { padding: 20, gap: 17, borderRadius: 18, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.borderWarm },
  field: { gap: 7 },
  label: { color: colors.text, fontSize: 14, fontWeight: '700' },
  input: { minHeight: 48, paddingHorizontal: 13, borderRadius: 10, borderWidth: 1, borderColor: colors.borderStrong, color: colors.text, backgroundColor: colors.white, fontSize: 16 },
  saveButton: { minHeight: 49, marginTop: 5, paddingHorizontal: 18, borderRadius: 11, backgroundColor: colors.brand, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 9 },
  saveText: { color: colors.white, fontSize: 15, fontWeight: '800' },
  disabledButton: { opacity: 0.65 },
  messageBox: { padding: 14, borderRadius: 12, backgroundColor: colors.dangerSoft, gap: 8 },
  errorText: { color: colors.dangerDark, fontSize: 13, lineHeight: 19 },
  retry: { color: colors.brand, fontWeight: '800' },
  successBox: { padding: 13, borderRadius: 12, backgroundColor: colors.brandSoft },
  successText: { color: colors.brandDark, fontWeight: '700' },
})
