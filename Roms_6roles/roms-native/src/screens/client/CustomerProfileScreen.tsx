import { useState } from 'react'
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { SafeAreaView } from 'react-native-safe-area-context'
import { ArrowLeft, BadgeCheck, Calendar, Mail, Pencil, Phone, Save, Shield, UserRound, X } from 'lucide-react-native'
import { useNavigation } from '@react-navigation/native'

import { useAuth } from '@/hooks/useAuth'
import { useAuthStore } from '@/stores/authStore'
import { authService } from '@/services/modules/authService'
import { useClientLocale } from '@/contexts/ClientLocaleContext'
import { queryKeys } from '@/constants/queryKeys'
import { colors } from '@/theme'

function formatMemberSince(value: string | undefined, locale: 'vi' | 'en'): string {
  if (!value) return '--'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return '--'
  return new Intl.DateTimeFormat(locale === 'vi' ? 'vi-VN' : 'en-US', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(date)
}

function getApiErrorMessage(error: unknown): string | null {
  if (!error || typeof error !== 'object') return null
  const response = (error as { response?: { data?: { message?: string | string[] } } }).response
  const msg = response?.data?.message
  if (Array.isArray(msg) && msg.length > 0) return msg.join(', ')
  if (typeof msg === 'string' && msg.trim()) return msg.trim()
  return null
}

export default function CustomerProfileScreen() {
  const navigation = useNavigation<any>()
  const { t, locale } = useClientLocale()
  const { user, tokens } = useAuth()
  const setAuth = useAuthStore((state) => state.setAuth)
  const queryClient = useQueryClient()

  const [isEditing, setIsEditing] = useState(false)
  const [draft, setDraft] = useState<{ fullName?: string; phone?: string; email?: string }>({})
  const [validationError, setValidationError] = useState('')
  const [savedNotice, setSavedNotice] = useState('')

  const profileQuery = useQuery({
    queryKey: queryKeys.auth.me(),
    queryFn: authService.getMe,
    enabled: Boolean(user),
    retry: false,
  })

  const profile = profileQuery.data ?? user

  const saveMutation = useMutation({
    mutationFn: authService.updateMe,
    onSuccess: async (updated) => {
      queryClient.setQueryData(queryKeys.auth.me(), updated)
      await queryClient.invalidateQueries({ queryKey: queryKeys.auth.me() })
      if (tokens) setAuth(updated, tokens)
      setDraft({})
      setIsEditing(false)
      setSavedNotice(t('Hồ sơ cá nhân đã được cập nhật.', 'Personal profile updated.'))
    },
  })

  const startEditing = () => {
    if (!profile) return
    setValidationError('')
    setSavedNotice('')
    saveMutation.reset()
    setDraft({
      fullName: profile.fullName ?? profile.name ?? '',
      phone: profile.phone ?? '',
      email: profile.email ?? '',
    })
    setIsEditing(true)
  }

  const cancelEditing = () => {
    setValidationError('')
    saveMutation.reset()
    setDraft({})
    setIsEditing(false)
  }

  const handleSave = () => {
    const fullName = (draft.fullName ?? profile?.fullName ?? '').trim()
    const phone = (draft.phone ?? profile?.phone ?? '').replace(/[\s()-]/g, '')
    const email = (draft.email ?? profile?.email ?? '').trim().toLowerCase()

    if (!fullName) {
      setValidationError(t('Vui lòng nhập họ và tên.', 'Please enter your full name.'))
      return
    }
    if (!/^\+?\d{8,15}$/.test(phone)) {
      setValidationError(t('Số điện thoại phải gồm 8–15 chữ số.', 'Phone number must be 8–15 digits.'))
      return
    }
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setValidationError(t('Vui lòng nhập địa chỉ email hợp lệ.', 'Please enter a valid email address.'))
      return
    }

    setValidationError('')
    setSavedNotice('')
    saveMutation.mutate({ fullName, phone, email: email || null })
  }

  const roleLabel = profile?.role === 'CUSTOMER' ? 'Customer' : (profile?.role ?? '--')
  const vipLabel =
    typeof profile?.isVip === 'boolean'
      ? (profile.isVip ? 'VIP' : t('Không phải VIP', 'Standard (Non-VIP)'))
      : t('Chưa có quy tắc xác nhận VIP trên hệ thống', 'VIP status not configured in backend')

  const loyaltyTierLabel = profile?.loyaltyTier ?? t('Chưa có dữ liệu', 'Unavailable')
  const loyaltyPointsLabel =
    typeof profile?.loyaltyPoints === 'number'
      ? `${profile.loyaltyPoints}`
      : t('Chưa có dữ liệu', 'Unavailable')

  const activeStatusLabel =
    profile?.isActive === undefined
      ? t('Chưa có dữ liệu', 'Unavailable')
      : profile.isActive
        ? t('Đang hoạt động', 'Active')
        : t('Ngừng hoạt động', 'Inactive')

  const apiError = saveMutation.isError
    ? (getApiErrorMessage(saveMutation.error) ??
        t(
          'Không lưu được hồ sơ. Hãy kiểm tra số điện thoại hoặc email đã được sử dụng chưa.',
          'Profile could not be saved. Check whether the phone number or email is already in use.',
        ))
    : ''

  const renderInputField = (
    label: string,
    value: string,
    onChangeText: (value: string) => void,
    options?: {
      keyboardType?: 'default' | 'phone-pad' | 'email-address'
      autoCapitalize?: 'none' | 'words'
      placeholder?: string
    },
  ) => (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        value={value}
        onChangeText={(nextValue) => {
          setValidationError('')
          saveMutation.reset()
          onChangeText(nextValue)
        }}
        placeholder={options?.placeholder}
        placeholderTextColor={colors.textMuted}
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
            <Text style={styles.title}>{t('Hồ sơ cá nhân', 'Customer Profile')}</Text>
            <Text style={styles.subtitle}>
              {t('Thông tin tài khoản khách hàng được đồng bộ trực tiếp từ hệ thống.', 'Account details synchronized directly from the backend.')}
            </Text>
          </View>
          {profile && !isEditing ? (
            <Pressable
              accessibilityRole="button"
              onPress={startEditing}
              style={styles.editTrigger}
            >
              <Pencil size={15} color={colors.brandDark} />
              <Text style={styles.editTriggerText}>{t('Chỉnh sửa', 'Edit')}</Text>
            </Pressable>
          ) : null}
        </View>

        {profileQuery.isLoading ? <ActivityIndicator color={colors.brand} style={styles.loader} /> : null}

        {profileQuery.isError ? (
          <View style={styles.messageBox}>
            <Text style={styles.errorText}>
              {t('Không tải được hồ sơ mới nhất từ hệ thống.', 'Could not load the latest profile from the server.')}
            </Text>
            <Pressable onPress={() => void profileQuery.refetch()}>
              <Text style={styles.retry}>{t('Thử lại', 'Retry')}</Text>
            </Pressable>
          </View>
        ) : null}

        {apiError ? (
          <View style={styles.messageBox}>
            <Text style={styles.errorText}>{apiError}</Text>
          </View>
        ) : null}

        {validationError ? (
          <View style={styles.messageBox}>
            <Text style={styles.errorText}>{validationError}</Text>
          </View>
        ) : null}

        {savedNotice ? (
          <View style={styles.successBox}>
            <Text style={styles.successText}>{savedNotice}</Text>
          </View>
        ) : null}

        {profile ? (
          <>
            <View style={styles.heroCard}>
              <View style={styles.avatarCircle}>
                <UserRound size={28} color={colors.brandDark} />
              </View>
              <View style={styles.heroInfo}>
                <Text style={styles.heroName}>{profile.fullName || profile.name || '--'}</Text>
                <View style={styles.badgeRow}>
                  <View style={styles.roleBadge}>
                    <Shield size={12} color={colors.brandDark} />
                    <Text style={styles.roleBadgeText}>{roleLabel}</Text>
                  </View>
                  {profile.loyaltyTier ? (
                    <View style={styles.tierBadge}>
                      <BadgeCheck size={12} color="#1D4ED8" />
                      <Text style={styles.tierBadgeText}>
                        {t('Hạng', 'Tier')}: {profile.loyaltyTier}
                      </Text>
                    </View>
                  ) : null}
                </View>
              </View>
            </View>

            {isEditing ? (
              <View style={styles.card}>
                <Text style={styles.sectionTitle}>
                  {t('Chỉnh sửa thông tin cá nhân', 'Edit Account Information')}
                </Text>
                {renderInputField(
                  t('Họ và tên', 'Full name'),
                  draft.fullName ?? profile.fullName ?? '',
                  (value) => setDraft((current) => ({ ...current, fullName: value })),
                  { placeholder: t('Nhập họ và tên', 'Enter full name') },
                )}
                {renderInputField(
                  t('Số điện thoại', 'Phone number'),
                  draft.phone ?? profile.phone ?? '',
                  (value) => setDraft((current) => ({ ...current, phone: value })),
                  { keyboardType: 'phone-pad', autoCapitalize: 'none', placeholder: '0987654321' },
                )}
                {renderInputField(
                  t('Email', 'Email'),
                  draft.email ?? profile.email ?? '',
                  (value) => setDraft((current) => ({ ...current, email: value })),
                  { keyboardType: 'email-address', autoCapitalize: 'none', placeholder: 'email@example.com' },
                )}
                <View style={styles.readOnlyNote}>
                  <Text style={styles.readOnlyNoteText}>
                    {t(
                      'Vai trò tài khoản và hạng thành viên được quản lý bởi hệ thống, không chỉnh sửa tại đây.',
                      'Account role and membership data are managed by the backend and cannot be edited here.',
                    )}
                  </Text>
                </View>
                <View style={styles.actionRow}>
                  <Pressable
                    accessibilityRole="button"
                    onPress={cancelEditing}
                    disabled={saveMutation.isPending}
                    style={styles.cancelButton}
                  >
                    <X size={16} color={colors.textSecondary} />
                    <Text style={styles.cancelText}>{t('Hủy', 'Cancel')}</Text>
                  </Pressable>
                  <Pressable
                    accessibilityRole="button"
                    onPress={handleSave}
                    disabled={saveMutation.isPending || profileQuery.isLoading}
                    style={[styles.saveButton, (saveMutation.isPending || profileQuery.isLoading) && styles.disabledButton]}
                  >
                    {saveMutation.isPending ? <ActivityIndicator color={colors.white} /> : <Save size={17} color={colors.white} />}
                    <Text style={styles.saveText}>{saveMutation.isPending ? t('Đang lưu…', 'Saving…') : t('Lưu thay đổi', 'Save changes')}</Text>
                  </Pressable>
                </View>
              </View>
            ) : (
              <View style={styles.card}>
                <Text style={styles.sectionTitle}>
                  {t('Chi tiết tài khoản', 'Account Details')}
                </Text>

                <InfoRow
                  icon={<UserRound size={16} color={colors.textSecondary} />}
                  label={t('Họ và tên', 'Full name')}
                  value={profile.fullName || profile.name || '--'}
                />
                <InfoRow
                  icon={<Phone size={16} color={colors.textSecondary} />}
                  label={t('Số điện thoại', 'Phone number')}
                  value={profile.phone || t('Chưa cập nhật', 'Not provided')}
                />
                <InfoRow
                  icon={<Mail size={16} color={colors.textSecondary} />}
                  label={t('Email', 'Email')}
                  value={profile.email || t('Chưa cập nhật', 'Not provided')}
                />
                <InfoRow
                  icon={<Shield size={16} color={colors.textSecondary} />}
                  label={t('Vai trò tài khoản', 'Account role')}
                  value={roleLabel}
                />
                <InfoRow
                  icon={<BadgeCheck size={16} color={colors.textSecondary} />}
                  label={t('Trạng thái VIP', 'VIP status')}
                  value={vipLabel}
                />
                <InfoRow
                  icon={<BadgeCheck size={16} color={colors.textSecondary} />}
                  label={t('Hạng thành viên (DB)', 'Loyalty tier (DB)')}
                  value={loyaltyTierLabel}
                />
                <InfoRow
                  icon={<BadgeCheck size={16} color={colors.textSecondary} />}
                  label={t('Điểm tích lũy (DB)', 'Loyalty points (DB)')}
                  value={loyaltyPointsLabel}
                />
                <InfoRow
                  icon={<Shield size={16} color={colors.textSecondary} />}
                  label={t('Trạng thái tài khoản', 'Account status')}
                  value={activeStatusLabel}
                />
                <InfoRow
                  icon={<Calendar size={16} color={colors.textSecondary} />}
                  label={t('Ngày tạo tài khoản', 'Member since')}
                  value={formatMemberSince(profile.createdAt, locale)}
                  isLast
                />
              </View>
            )}
          </>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  )
}

function InfoRow({
  icon,
  label,
  value,
  isLast = false,
}: {
  icon: React.ReactNode
  label: string
  value: string
  isLast?: boolean
}) {
  return (
    <View style={[styles.infoRow, !isLast && styles.infoRowBorder]}>
      <View style={styles.infoLabelGroup}>
        {icon}
        <Text style={styles.infoLabel}>{label}</Text>
      </View>
      <Text style={styles.infoValue}>{value}</Text>
    </View>
  )
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: colors.background },
  content: { width: '100%', maxWidth: 760, alignSelf: 'center', padding: 20, gap: 16 },
  heading: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  backButton: { width: 42, height: 42, borderRadius: 12, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.borderWarm, alignItems: 'center', justifyContent: 'center' },
  headingCopy: { flex: 1, gap: 4 },
  title: { color: colors.text, fontSize: 22, fontWeight: '800' },
  subtitle: { color: colors.textSecondary, fontSize: 13 },
  editTrigger: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 13, paddingVertical: 9, borderRadius: 10, backgroundColor: colors.brandSoft, borderWidth: 1, borderColor: '#FED7AA' },
  editTriggerText: { color: colors.brandDark, fontSize: 13, fontWeight: '700' },
  loader: { marginTop: 24 },
  heroCard: { flexDirection: 'row', alignItems: 'center', gap: 14, padding: 18, borderRadius: 18, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.borderWarm },
  avatarCircle: { width: 56, height: 56, borderRadius: 28, backgroundColor: colors.brandSoft, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: '#FED7AA' },
  heroInfo: { flex: 1, gap: 6 },
  heroName: { color: colors.text, fontSize: 19, fontWeight: '800' },
  badgeRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  roleBadge: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999, backgroundColor: colors.brandSoft, borderWidth: 1, borderColor: '#FED7AA' },
  roleBadgeText: { color: colors.brandDark, fontSize: 12, fontWeight: '700' },
  tierBadge: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999, backgroundColor: '#EFF6FF', borderWidth: 1, borderColor: '#BFDBFE' },
  tierBadgeText: { color: '#1D4ED8', fontSize: 12, fontWeight: '700' },
  card: { padding: 20, gap: 14, borderRadius: 18, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.borderWarm },
  sectionTitle: { color: colors.text, fontSize: 16, fontWeight: '800' },
  infoRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12, paddingVertical: 10 },
  infoRowBorder: { borderBottomWidth: 1, borderBottomColor: colors.borderWarm },
  infoLabelGroup: { flexDirection: 'row', alignItems: 'center', gap: 8, minWidth: 140 },
  infoLabel: { color: colors.textSecondary, fontSize: 13, fontWeight: '600' },
  infoValue: { flex: 1, textAlign: 'right', color: colors.text, fontSize: 14, fontWeight: '700' },
  field: { gap: 7 },
  label: { color: colors.text, fontSize: 14, fontWeight: '700' },
  input: { minHeight: 48, paddingHorizontal: 13, borderRadius: 10, borderWidth: 1, borderColor: colors.borderStrong, color: colors.text, backgroundColor: colors.white, fontSize: 16 },
  readOnlyNote: { padding: 11, borderRadius: 10, backgroundColor: colors.white, borderWidth: 1, borderColor: colors.borderWarm },
  readOnlyNoteText: { color: colors.textSecondary, fontSize: 12, lineHeight: 18 },
  actionRow: { flexDirection: 'row', gap: 10, marginTop: 4 },
  cancelButton: { minHeight: 48, paddingHorizontal: 16, borderRadius: 11, borderWidth: 1, borderColor: colors.borderStrong, backgroundColor: colors.white, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 },
  cancelText: { color: colors.textSecondary, fontSize: 14, fontWeight: '700' },
  saveButton: { flex: 1, minHeight: 48, paddingHorizontal: 18, borderRadius: 11, backgroundColor: colors.brand, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 9 },
  saveText: { color: colors.white, fontSize: 15, fontWeight: '800' },
  disabledButton: { opacity: 0.65 },
  messageBox: { padding: 14, borderRadius: 12, backgroundColor: colors.dangerSoft, gap: 8 },
  errorText: { color: colors.dangerDark, fontSize: 13, lineHeight: 19 },
  retry: { color: colors.brand, fontWeight: '800' },
  successBox: { padding: 13, borderRadius: 12, backgroundColor: colors.brandSoft },
  successText: { color: colors.brandDark, fontWeight: '700' },
})
