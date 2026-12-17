
import React, { useEffect, useState } from 'react'
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  View,
  useWindowDimensions,
} from 'react-native'
import AsyncStorage from '@react-native-async-storage/async-storage'
import {
  BriefcaseBusiness,
  Check,
  ChevronRight,
  Globe,
  LockKeyhole,
  LogOut,
  Mail,
  Phone,
  ShieldCheck,
  UserRound,
  Volume2,
} from 'lucide-react-native'
import { useNavigation } from '@react-navigation/native'

import CashierLayout from '@/components/cashier/CashierLayout'
import AppHeader from '@/components/layout/AppHeader'
import AppButton from '@/components/common/AppButton'
import AppInput from '@/components/common/AppInput'
import AppModal from '@/components/common/AppModal'

import { useAuthStore } from '@/stores/authStore'
import { authService } from '@/services/modules/authService'
import { usersService } from '@/services/modules/usersService'
import { useCashierLocale } from '@/contexts/CashierLocaleContext'
import { ROUTES } from '@/constants/routes'

/* =========================================================
 * CONSTANTS
 * ========================================================= */

const SOUND_STORAGE_KEY = 'roms-cashier-notification-sound'

const COLORS = {
  navy: '#111827',
  primary: '#F97316',
  primaryDark: '#EA580C',
  primarySoft: '#FFF7ED',

  background: '#F8FAFC',
  surface: '#FFFFFF',
  surfaceMuted: '#F1F5F9',

  text: '#1E293B',
  secondary: '#64748B',
  muted: '#94A3B8',

  border: '#E2E8F0',

  success: '#15803D',
  successSoft: '#DCFCE7',

  danger: '#DC2626',
  dangerSoft: '#FEE2E2',

  warning: '#D97706',
  warningSoft: '#FEF3C7',
}

interface ProfileForm {
  fullName: string
  email: string
  phone: string
}

type ProfileField = keyof ProfileForm

/* =========================================================
 * HELPERS
 * ========================================================= */

function getErrorMessage(
  error: unknown,
  fallback: string,
): string {
  const value = error as {
    response?: {
      data?: {
        message?: string
      }
    }
    message?: string
  }

  return (
    value?.response?.data?.message ||
    value?.message ||
    fallback
  )
}

function getRoleName(role: unknown): string {
  return String(role ?? 'CASHIER')
    .replaceAll('_', ' ')
    .toLowerCase()
    .replace(/\b\w/g, character => character.toUpperCase())
}

/* =========================================================
 * NAVIGATION
 * ========================================================= */

function useCashierSidebarNavigation() {
  const navigation = useNavigation<any>()

  return (key: string) => {
    switch (key) {
      case 'dashboard':
        navigation.navigate('Home')
        break

      case 'tables':
        navigation.navigate(ROUTES.CASHIER.TABLE_STATUS)
        break

      case 'checkout':
        navigation.navigate(ROUTES.CASHIER.BILL)
        break

      case 'revenue':
        navigation.navigate(ROUTES.CASHIER.REVENUE_AUDIT)
        break

      case 'end-of-day':
        navigation.navigate(ROUTES.CASHIER.END_OF_DAY)
        break

      default:
        break
    }
  }
}

/* =========================================================
 * SMALL COMPONENTS
 * ========================================================= */

function SectionTitle({
  title,
  description,
}: {
  title: string
  description?: string
}) {
  return (
    <View style={styles.sectionHeading}>
      <Text style={styles.sectionTitle}>{title}</Text>

      {description ? (
        <Text style={styles.sectionDescription}>
          {description}
        </Text>
      ) : null}
    </View>
  )
}

function SettingRow({
  icon,
  title,
  description,
  right,
  onPress,
  danger = false,
}: {
  icon: React.ReactNode
  title: string
  description?: string
  right?: React.ReactNode
  onPress?: () => void
  danger?: boolean
}) {
  return (
    <Pressable
      accessibilityRole={onPress ? 'button' : undefined}
      disabled={!onPress}
      onPress={onPress}
      style={({ pressed }) => [
        styles.settingRow,
        pressed && onPress && styles.pressed,
      ]}
    >
      <View
        style={[
          styles.settingIcon,
          danger && styles.settingIconDanger,
        ]}
      >
        {icon}
      </View>

      <View style={styles.settingContent}>
        <Text
          style={[
            styles.settingTitle,
            danger && styles.dangerText,
          ]}
        >
          {title}
        </Text>

        {description ? (
          <Text style={styles.settingDescription}>
            {description}
          </Text>
        ) : null}
      </View>

      {right}
    </Pressable>
  )
}

/* =========================================================
 * SCREEN
 * ========================================================= */

export default function ProfileSettingsScreen() {
  const { width } = useWindowDimensions()
  const isDesktop = width >= 900
  const isTablet = width >= 600

  const handleNavigate = useCashierSidebarNavigation()

  const user = useAuthStore(state => state.user)
  const tokens = useAuthStore(state => state.tokens)
  const logout = useAuthStore(state => state.logout)
  const hasHydrated = useAuthStore(state => state.hasHydrated)

  const { locale, setLocale, t } = useCashierLocale()

  /* ---------------------------------------------------------
   * STATE
   * --------------------------------------------------------- */

  const [editVisible, setEditVisible] = useState(false)
  const [passwordVisible, setPasswordVisible] = useState(false)

  const [saving, setSaving] = useState(false)
  const [loggingOut, setLoggingOut] = useState(false)

  const [soundEnabled, setSoundEnabled] = useState(true)
  const [soundLoaded, setSoundLoaded] = useState(false)

  const [form, setForm] = useState<ProfileForm>({
    fullName: '',
    email: '',
    phone: '',
  })

  const [formErrors, setFormErrors] = useState<
    Partial<Record<ProfileField, string>>
  >({})

  /* ---------------------------------------------------------
   * LOAD SOUND PREFERENCE
   * --------------------------------------------------------- */

  useEffect(() => {
    let mounted = true

    const loadSoundPreference = async () => {
      try {
        const saved = await AsyncStorage.getItem(
          SOUND_STORAGE_KEY,
        )

        if (mounted && saved !== null) {
          setSoundEnabled(saved === 'true')
        }
      } catch (error) {
        console.warn(
          'Failed to load notification sound preference:',
          error,
        )
      } finally {
        if (mounted) {
          setSoundLoaded(true)
        }
      }
    }

    void loadSoundPreference()

    return () => {
      mounted = false
    }
  }, [])

  /* ---------------------------------------------------------
   * PROFILE FORM
   * --------------------------------------------------------- */

  const openEditProfile = () => {
    if (!user) return

    setForm({
      fullName: user.fullName || user.name || '',
      email: user.email || '',
      phone: user.phone || '',
    })

    setFormErrors({})
    setEditVisible(true)
  }

  const updateForm = (
    field: ProfileField,
    value: string,
  ) => {
    setForm(current => ({
      ...current,
      [field]: value,
    }))

    setFormErrors(current => ({
      ...current,
      [field]: undefined,
    }))
  }

  const validateProfile = () => {
    const errors: Partial<
      Record<ProfileField, string>
    > = {}

    if (!form.fullName.trim()) {
      errors.fullName = t(
        'Vui lòng nhập họ và tên.',
        'Full name is required.',
      )
    }

    if (!form.email.trim()) {
      errors.email = t(
        'Vui lòng nhập email.',
        'Email is required.',
      )
    } else if (
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(
        form.email.trim(),
      )
    ) {
      errors.email = t(
        'Email không hợp lệ.',
        'Please enter a valid email.',
      )
    }

    setFormErrors(errors)

    return Object.keys(errors).length === 0
  }

  const handleSaveProfile = async () => {
    if (!user || !validateProfile()) return

    try {
      setSaving(true)

      const updatedUser = await usersService.update(
        user.id,
        {
          fullName: form.fullName.trim(),
          email: form.email.trim(),
          phone: form.phone.trim(),
        },
      )

      useAuthStore.setState({
        user: updatedUser,
      })

      setEditVisible(false)

      Alert.alert(
        t('Thành công', 'Success'),
        t(
          'Thông tin tài khoản đã được cập nhật.',
          'Your account information has been updated.',
        ),
      )
    } catch (error) {
      Alert.alert(
        t('Không thể cập nhật', 'Update failed'),
        getErrorMessage(
          error,
          t(
            'Vui lòng thử lại sau.',
            'Please try again later.',
          ),
        ),
      )
    } finally {
      setSaving(false)
    }
  }

  /* ---------------------------------------------------------
   * SOUND PREFERENCE
   * --------------------------------------------------------- */

  const handleSoundToggle = async (value: boolean) => {
    const previousValue = soundEnabled

    setSoundEnabled(value)

    try {
      await AsyncStorage.setItem(
        SOUND_STORAGE_KEY,
        String(value),
      )
    } catch (error) {
      setSoundEnabled(previousValue)

      Alert.alert(
        t('Lỗi', 'Error'),
        t(
          'Không thể lưu tùy chọn âm thanh.',
          'Unable to save sound preference.',
        ),
      )

      console.warn(
        'Failed to save sound preference:',
        error,
      )
    }
  }

  /* ---------------------------------------------------------
   * LOGOUT
   * --------------------------------------------------------- */

  const performLogout = async () => {
    if (loggingOut) return

    setLoggingOut(true)

    let remoteLogoutFailed = false

    try {
      if (tokens?.refreshToken) {
        await authService.logout(tokens.refreshToken)
      }
    } catch (error) {
      remoteLogoutFailed = true

      console.warn(
        'Remote logout failed:',
        error,
      )
    } finally {
      // Always clear the local session.
      logout()
      setLoggingOut(false)
    }

    if (remoteLogoutFailed) {
      Alert.alert(
        t('Đã đăng xuất', 'Signed out'),
        t(
          'Phiên đăng nhập trên thiết bị đã được xóa. Máy chủ chưa xác nhận thu hồi phiên.',
          'Your local session was cleared, but the server could not confirm session revocation.',
        ),
      )
    }
  }

  const handleLogout = () => {
    if (loggingOut) return

    Alert.alert(
      t('Đăng xuất', 'Sign out'),
      t(
        'Bạn có chắc chắn muốn đăng xuất khỏi tài khoản?',
        'Are you sure you want to sign out?',
      ),
      [
        {
          text: t('Hủy', 'Cancel'),
          style: 'cancel',
        },
        {
          text: t('Đăng xuất', 'Sign out'),
          style: 'destructive',
          onPress: () => {
            void performLogout()
          },
        },
      ],
    )
  }

  /* ---------------------------------------------------------
   * LOADING
   * --------------------------------------------------------- */

  if (!hasHydrated) {
    return (
      <CashierLayout
        activeKey="settings"
        onNavigate={handleNavigate}
      >
        <View style={styles.loadingContainer}>
          <ActivityIndicator
            size="large"
            color={COLORS.primary}
          />

          <Text style={styles.loadingText}>
            {t(
              'Đang tải tài khoản...',
              'Loading account...',
            )}
          </Text>
        </View>
      </CashierLayout>
    )
  }

  /* ---------------------------------------------------------
   * NO USER
   * --------------------------------------------------------- */

  if (!user) {
    return (
      <CashierLayout
        activeKey="settings"
        onNavigate={handleNavigate}
      >
        <View style={styles.page}>
          <View style={styles.content}>
            <AppHeader
              eyebrow="ROMS CASHIER"
              title={t(
                'Cài đặt tài khoản',
                'Account settings',
              )}
            />

            <View style={styles.emptyState}>
              <UserRound
                size={38}
                color={COLORS.secondary}
              />

              <Text style={styles.emptyTitle}>
                {t(
                  'Không tìm thấy thông tin tài khoản',
                  'Account information unavailable',
                )}
              </Text>

              <Text style={styles.emptyDescription}>
                {t(
                  'Vui lòng đăng nhập lại để tiếp tục.',
                  'Please sign in again to continue.',
                )}
              </Text>
            </View>
          </View>
        </View>
      </CashierLayout>
    )
  }

  /* ---------------------------------------------------------
   * USER INFORMATION
   * --------------------------------------------------------- */

  const displayName =
    user.fullName || user.name || 'Cashier'

  const roleName = getRoleName(user.role)

  /* ---------------------------------------------------------
   * MAIN RENDER
   * --------------------------------------------------------- */

  return (
    <CashierLayout
      activeKey="settings"
      onNavigate={handleNavigate}
    >
      <View style={styles.page}>
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={[
            styles.scrollContent,
            {
              paddingHorizontal: isDesktop
                ? 32
                : isTablet
                  ? 24
                  : 16,
            },
          ]}
        >
          <View
            style={[
              styles.content,
              isDesktop && styles.contentDesktop,
            ]}
          >
            {/* PAGE HEADER */}

            <AppHeader
              eyebrow="ROMS CASHIER"
              title={t(
                'Cài đặt tài khoản',
                'Account settings',
              )}
              subtitle={t(
                'Quản lý hồ sơ và tùy chọn cá nhân.',
                'Manage your profile and personal preferences.',
              )}
            />

            {/* PROFILE CARD */}

            <View style={styles.profileCard}>
              <View style={styles.profileTop}>
                <View style={styles.avatar}>
                  <UserRound
                    size={32}
                    color={COLORS.primary}
                  />
                </View>

                <View style={styles.profileIdentity}>
                  <Text style={styles.profileName}>
                    {displayName}
                  </Text>

                  <Text style={styles.profileRole}>
                    {roleName}
                  </Text>

                  <View style={styles.activeBadge}>
                    <View
                      style={[
                        styles.activeDot,
                        !user.isActive &&
                          styles.inactiveDot,
                      ]}
                    />

                    <Text
                      style={[
                        styles.activeText,
                        !user.isActive &&
                          styles.inactiveText,
                      ]}
                    >
                      {user.isActive
                        ? t(
                            'Tài khoản đang hoạt động',
                            'Active account',
                          )
                        : t(
                            'Tài khoản không hoạt động',
                            'Inactive account',
                          )}
                    </Text>
                  </View>
                </View>

                {isDesktop ? (
                  <View style={styles.profileLabel}>
                    <ShieldCheck
                      size={17}
                      color={COLORS.success}
                    />

                    <Text style={styles.profileLabelText}>
                      {t(
                        'Thông tin tài khoản',
                        'Account profile',
                      )}
                    </Text>
                  </View>
                ) : null}
              </View>

              <View style={styles.profileDivider} />

              <View
                style={[
                  styles.profileInfoGrid,
                  isDesktop && styles.profileInfoGridDesktop,
                ]}
              >
                <View style={styles.infoRow}>
                  <View style={styles.infoIcon}>
                    <Mail
                      size={17}
                      color={COLORS.secondary}
                    />
                  </View>

                  <View style={styles.infoContent}>
                    <Text style={styles.infoLabel}>
                      Email
                    </Text>

                    <Text style={styles.infoText}>
                      {user.email ||
                        t(
                          'Chưa cập nhật email',
                          'No email provided',
                        )}
                    </Text>
                  </View>
                </View>

                <View style={styles.infoRow}>
                  <View style={styles.infoIcon}>
                    <Phone
                      size={17}
                      color={COLORS.secondary}
                    />
                  </View>

                  <View style={styles.infoContent}>
                    <Text style={styles.infoLabel}>
                      {t('Số điện thoại', 'Phone number')}
                    </Text>

                    <Text style={styles.infoText}>
                      {user.phone ||
                        t(
                          'Chưa cập nhật số điện thoại',
                          'No phone provided',
                        )}
                    </Text>
                  </View>
                </View>

                <View style={styles.infoRow}>
                  <View style={styles.infoIcon}>
                    <BriefcaseBusiness
                      size={17}
                      color={COLORS.secondary}
                    />
                  </View>

                  <View style={styles.infoContent}>
                    <Text style={styles.infoLabel}>
                      {t('Bộ phận', 'Department')}
                    </Text>

                    <Text style={styles.infoText}>
                      {t(
                        'Nhân viên thu ngân',
                        'Cashier staff',
                      )}
                    </Text>
                  </View>
                </View>
              </View>

              <AppButton
                label={t(
                  'Chỉnh sửa hồ sơ',
                  'Edit profile',
                )}
                variant="outline"
                fullWidth
                onPress={openEditProfile}
                leftIcon={
                  <UserRound
                    size={17}
                    color={COLORS.primary}
                  />
                }
                style={styles.editButton}
              />
            </View>

            {/* PERSONAL SETTINGS */}

            <View style={styles.section}>
              <SectionTitle
                title={t(
                  'Tùy chọn cá nhân',
                  'Personal preferences',
                )}
                description={t(
                  'Tùy chỉnh trải nghiệm sử dụng ứng dụng.',
                  'Customize your app experience.',
                )}
              />

              <View style={styles.settingsCard}>
                <SettingRow
                  icon={
                    <Globe
                      size={19}
                      color={COLORS.primary}
                    />
                  }
                  title={t('Ngôn ngữ', 'Language')}
                  description={t(
                    'Chọn ngôn ngữ hiển thị.',
                    'Choose the display language.',
                  )}
                  right={
                    <View style={styles.languageControl}>
                      <Pressable
                        accessibilityRole="button"
                        accessibilityState={{
                          selected: locale === 'vi',
                        }}
                        onPress={() => setLocale('vi')}
                        style={[
                          styles.languageOption,
                          locale === 'vi' &&
                            styles.languageOptionActive,
                        ]}
                      >
                        <Text
                          style={[
                            styles.languageText,
                            locale === 'vi' &&
                              styles.languageTextActive,
                          ]}
                        >
                          VI
                        </Text>
                      </Pressable>

                      <Pressable
                        accessibilityRole="button"
                        accessibilityState={{
                          selected: locale === 'en',
                        }}
                        onPress={() => setLocale('en')}
                        style={[
                          styles.languageOption,
                          locale === 'en' &&
                            styles.languageOptionActive,
                        ]}
                      >
                        <Text
                          style={[
                            styles.languageText,
                            locale === 'en' &&
                              styles.languageTextActive,
                          ]}
                        >
                          EN
                        </Text>
                      </Pressable>
                    </View>
                  }
                />

                <View style={styles.rowDivider} />

                <SettingRow
                  icon={
                    <Volume2
                      size={19}
                      color={COLORS.primary}
                    />
                  }
                  title={t(
                    'Âm thanh thông báo',
                    'Notification sound',
                  )}
                  description={t(
                    'Lưu tùy chọn bật hoặc tắt âm thanh.',
                    'Save your notification sound preference.',
                  )}
                  right={
                    <Switch
                      value={soundEnabled}
                      onValueChange={handleSoundToggle}
                      disabled={!soundLoaded}
                      trackColor={{
                        false: '#CBD5E1',
                        true: '#FDBA74',
                      }}
                      thumbColor={
                        soundEnabled
                          ? COLORS.primary
                          : '#FFFFFF'
                      }
                    />
                  }
                />
              </View>
            </View>

            {/* SECURITY */}

            <View style={styles.section}>
              <SectionTitle
                title={t('Bảo mật', 'Security')}
                description={t(
                  'Quản lý quyền truy cập tài khoản.',
                  'Manage account access.',
                )}
              />

              <View style={styles.settingsCard}>
                <SettingRow
                  icon={
                    <LockKeyhole
                      size={19}
                      color={COLORS.primary}
                    />
                  }
                  title={t(
                    'Đổi mật khẩu',
                    'Change password',
                  )}
                  description={t(
                    'Tính năng cần API đổi mật khẩu từ Backend.',
                    'Requires a password-change API from the backend.',
                  )}
                  right={
                    <ChevronRight
                      size={20}
                      color={COLORS.secondary}
                    />
                  }
                  onPress={() => setPasswordVisible(true)}
                />

                <View style={styles.rowDivider} />

                <SettingRow
                  icon={
                    <ShieldCheck
                      size={19}
                      color={COLORS.success}
                    />
                  }
                  title={t(
                    'Trạng thái tài khoản',
                    'Account status',
                  )}
                  description={
                    user.isActive
                      ? t(
                          'Tài khoản đang hoạt động.',
                          'Your account is active.',
                        )
                      : t(
                          'Tài khoản hiện không hoạt động.',
                          'Your account is inactive.',
                        )
                  }
                  right={
                    <View
                      style={[
                        styles.statusBadge,
                        user.isActive
                          ? styles.statusActive
                          : styles.statusInactive,
                      ]}
                    >
                      <Text
                        style={[
                          styles.statusText,
                          {
                            color: user.isActive
                              ? COLORS.success
                              : COLORS.danger,
                          },
                        ]}
                      >
                        {user.isActive
                          ? t('Hoạt động', 'Active')
                          : t(
                              'Không hoạt động',
                              'Inactive',
                            )}
                      </Text>
                    </View>
                  }
                />
              </View>
            </View>

            {/* LOGOUT */}

            <View style={styles.section}>
              <SectionTitle
                title={t(
                  'Phiên đăng nhập',
                  'Session',
                )}
                description={t(
                  'Quản lý phiên làm việc hiện tại.',
                  'Manage your current session.',
                )}
              />

              <View style={styles.logoutCard}>
                <SettingRow
                  icon={
                    <LogOut
                      size={19}
                      color={COLORS.danger}
                    />
                  }
                  title={t('Đăng xuất', 'Sign out')}
                  description={t(
                    'Đăng xuất khỏi tài khoản trên thiết bị này.',
                    'Sign out of this account on this device.',
                  )}
                  danger
                  right={
                    loggingOut ? (
                      <ActivityIndicator
                        color={COLORS.danger}
                      />
                    ) : (
                      <ChevronRight
                        size={20}
                        color={COLORS.danger}
                      />
                    )
                  }
                  onPress={handleLogout}
                />
              </View>
            </View>

            {/* FOOTER */}

            <View style={styles.footer}>
              <Text style={styles.footerBrand}>
                ROMS
              </Text>

              <Text style={styles.footerText}>
                {t(
                  'Hệ thống quản lý nhà hàng',
                  'Restaurant Management System',
                )}
              </Text>

              <Text style={styles.footerVersion}>
                CASHIER • ACCOUNT SETTINGS
              </Text>
            </View>
          </View>
        </ScrollView>

        {/* EDIT PROFILE MODAL */}

        <AppModal
          visible={editVisible}
          onClose={() => {
            if (!saving) {
              setEditVisible(false)
            }
          }}
          title={t(
            'Chỉnh sửa hồ sơ',
            'Edit profile',
          )}
          subtitle={t(
            'Cập nhật thông tin tài khoản của bạn.',
            'Update your account information.',
          )}
          closeOnBackdrop={!saving}
          footer={
            <>
              <AppButton
                label={t('Hủy', 'Cancel')}
                variant="secondary"
                disabled={saving}
                onPress={() => setEditVisible(false)}
              />

              <AppButton
                label={t(
                  'Lưu thay đổi',
                  'Save changes',
                )}
                loading={saving}
                disabled={saving}
                onPress={handleSaveProfile}
                leftIcon={
                  !saving ? (
                    <Check
                      size={17}
                      color="#FFFFFF"
                    />
                  ) : undefined
                }
              />
            </>
          }
        >
          <AppInput
            label={t('Họ và tên', 'Full name')}
            value={form.fullName}
            onChangeText={value =>
              updateForm('fullName', value)
            }
            placeholder={t(
              'Nhập họ và tên',
              'Enter full name',
            )}
            error={formErrors.fullName}
            required
            autoCapitalize="words"
          />

          <AppInput
            label="Email"
            value={form.email}
            onChangeText={value =>
              updateForm('email', value)
            }
            placeholder="example@email.com"
            keyboardType="email-address"
            autoCapitalize="none"
            error={formErrors.email}
            required
          />

          <AppInput
            label={t(
              'Số điện thoại',
              'Phone number',
            )}
            value={form.phone}
            onChangeText={value =>
              updateForm('phone', value)
            }
            placeholder={t(
              'Nhập số điện thoại',
              'Enter phone number',
            )}
            keyboardType="phone-pad"
          />

          <Text style={styles.modalHint}>
            {t(
              'Mã nhân viên và vai trò được quản lý bởi hệ thống.',
              'Employee ID and role are managed by the system.',
            )}
          </Text>
        </AppModal>

        {/* CHANGE PASSWORD INFORMATION MODAL */}

        <AppModal
          visible={passwordVisible}
          onClose={() => setPasswordVisible(false)}
          title={t(
            'Đổi mật khẩu',
            'Change password',
          )}
          subtitle={t(
            'Yêu cầu tích hợp Backend.',
            'Backend integration required.',
          )}
          footer={
            <AppButton
              label={t('Đóng', 'Close')}
              fullWidth
              onPress={() => setPasswordVisible(false)}
            />
          }
        >
          <View style={styles.passwordNotice}>
            <View style={styles.passwordIcon}>
              <LockKeyhole
                size={28}
                color={COLORS.primary}
              />
            </View>

            <Text style={styles.passwordNoticeTitle}>
              {t(
                'Chưa có API đổi mật khẩu',
                'Password API not available',
              )}
            </Text>

            <Text style={styles.passwordNoticeDescription}>
              {t(
                'Backend hiện chưa cung cấp endpoint đổi mật khẩu cho tài khoản đang đăng nhập. Màn hình chưa gửi yêu cầu cập nhật mật khẩu để tránh báo thành công giả.',
                'The backend does not currently provide a password-change endpoint for the signed-in account. No password update request has been sent.',
              )}
            </Text>
          </View>
        </AppModal>
      </View>
    </CashierLayout>
  )
}

/* =========================================================
 * STYLES
 * ========================================================= */

const styles = StyleSheet.create({
  page: {
    flex: 1,
    backgroundColor: COLORS.background,
  },

  scrollContent: {
    flexGrow: 1,
    paddingTop: 24,
    paddingBottom: 36,
  },

  content: {
    width: '100%',
    maxWidth: 1100,
    alignSelf: 'center',
    gap: 22,
  },

  contentDesktop: {
    gap: 24,
  },

  /* LOADING */

  loadingContainer: {
    flex: 1,
    minHeight: 400,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.background,
    gap: 12,
  },

  loadingText: {
    fontSize: 13,
    color: COLORS.secondary,
    fontWeight: '500',
  },

  /* EMPTY STATE */

  emptyState: {
    minHeight: 360,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 28,
    gap: 12,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 18,
  },

  emptyTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: COLORS.text,
    textAlign: 'center',
  },

  emptyDescription: {
    fontSize: 13,
    color: COLORS.secondary,
    textAlign: 'center',
    lineHeight: 19,
  },

  /* PROFILE CARD */

  profileCard: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 18,
    padding: 20,
    gap: 18,
    shadowColor: '#0F172A',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.035,
    shadowRadius: 8,
    elevation: 1,
  },

  profileTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
  },

  avatar: {
    width: 68,
    height: 68,
    borderRadius: 18,
    backgroundColor: COLORS.primarySoft,
    borderWidth: 1,
    borderColor: '#FFEDD5',
    alignItems: 'center',
    justifyContent: 'center',
  },

  profileIdentity: {
    flex: 1,
    gap: 5,
  },

  profileName: {
    fontSize: 19,
    fontWeight: '900',
    color: COLORS.text,
  },

  profileRole: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.secondary,
  },

  activeBadge: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: COLORS.successSoft,
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 20,
    marginTop: 3,
  },

  activeDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: COLORS.success,
  },

  inactiveDot: {
    backgroundColor: COLORS.danger,
  },

  activeText: {
    fontSize: 10,
    fontWeight: '800',
    color: COLORS.success,
  },

  inactiveText: {
    color: COLORS.danger,
  },

  profileLabel: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    backgroundColor: COLORS.successSoft,
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: 10,
  },

  profileLabelText: {
    color: COLORS.success,
    fontSize: 11,
    fontWeight: '700',
  },

  profileDivider: {
    height: 1,
    backgroundColor: COLORS.border,
  },

  profileInfoGrid: {
    gap: 16,
  },

  profileInfoGridDesktop: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },

  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
    minWidth: 200,
  },

  infoIcon: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: COLORS.surfaceMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },

  infoContent: {
    flex: 1,
    gap: 3,
  },

  infoLabel: {
    fontSize: 10,
    fontWeight: '600',
    color: COLORS.muted,
  },

  infoText: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.text,
  },

  editButton: {
    marginTop: 2,
  },

  /* SECTION */

  section: {
    gap: 12,
  },

  sectionHeading: {
    gap: 5,
  },

  sectionTitle: {
    fontSize: 16,
    fontWeight: '900',
    color: COLORS.text,
  },

  sectionDescription: {
    fontSize: 12,
    color: COLORS.secondary,
    lineHeight: 18,
  },

  /* SETTINGS CARD */

  settingsCard: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 16,
    paddingHorizontal: 16,
    shadowColor: '#0F172A',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.025,
    shadowRadius: 6,
    elevation: 1,
  },

  settingRow: {
    minHeight: 78,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 13,
    paddingVertical: 13,
  },

  settingIcon: {
    width: 42,
    height: 42,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.primarySoft,
  },

  settingIconDanger: {
    backgroundColor: COLORS.dangerSoft,
  },

  settingContent: {
    flex: 1,
    gap: 4,
  },

  settingTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: COLORS.text,
  },

  settingDescription: {
    fontSize: 11,
    lineHeight: 17,
    color: COLORS.secondary,
  },

  dangerText: {
    color: COLORS.danger,
  },

  rowDivider: {
    height: 1,
    backgroundColor: COLORS.border,
  },

  pressed: {
    opacity: 0.65,
  },

  /* LANGUAGE */

  languageControl: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surfaceMuted,
    borderRadius: 9,
    padding: 3,
    gap: 3,
  },

  languageOption: {
    minWidth: 38,
    height: 31,
    borderRadius: 7,
    alignItems: 'center',
    justifyContent: 'center',
  },

  languageOptionActive: {
    backgroundColor: COLORS.primary,
  },

  languageText: {
    fontSize: 11,
    fontWeight: '800',
    color: COLORS.secondary,
  },

  languageTextActive: {
    color: '#FFFFFF',
  },

  /* ACCOUNT STATUS */

  statusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 20,
  },

  statusActive: {
    backgroundColor: COLORS.successSoft,
  },

  statusInactive: {
    backgroundColor: COLORS.dangerSoft,
  },

  statusText: {
    fontSize: 10,
    fontWeight: '800',
  },

  /* LOGOUT */

  logoutCard: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: '#FECACA',
    borderRadius: 16,
    paddingHorizontal: 16,
  },

  /* FOOTER */

  footer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: 10,
    paddingBottom: 8,
    gap: 4,
  },

  footerBrand: {
    fontSize: 16,
    fontWeight: '900',
    letterSpacing: 2,
    color: COLORS.navy,
  },

  footerText: {
    fontSize: 11,
    color: COLORS.secondary,
  },

  footerVersion: {
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 1,
    color: COLORS.muted,
    marginTop: 3,
  },

  /* MODALS */

  modalHint: {
    fontSize: 11,
    lineHeight: 17,
    color: COLORS.secondary,
  },

  passwordNotice: {
    alignItems: 'center',
    paddingVertical: 12,
    gap: 13,
  },

  passwordIcon: {
    width: 58,
    height: 58,
    borderRadius: 18,
    backgroundColor: COLORS.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },

  passwordNoticeTitle: {
    fontSize: 15,
    fontWeight: '900',
    color: COLORS.text,
    textAlign: 'center',
  },

  passwordNoticeDescription: {
    fontSize: 12,
    lineHeight: 19,
    color: COLORS.secondary,
    textAlign: 'center',
  },
})
