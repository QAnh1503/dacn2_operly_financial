
import { useState } from 'react'
import {
  Image,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  useWindowDimensions,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useAuth } from '@/hooks/useAuth'

type AuthMode = 'login' | 'register'

const DEMO_ACCOUNTS = [
  {
    role: 'MANAGER',
    label: 'Manager',
    name: 'Trần Thị Lan',
    phone: '0905222333',
    password: 'Admin@123',
  },
  {
    role: 'CHEF',
    label: 'Chef',
    name: 'Chef Marco Pierre',
    phone: '0905111222',
    password: 'Admin@123',
  },
  {
    role: 'CASHIER',
    label: 'Cashier',
    name: 'Elena Rostova',
    phone: '0905555666',
    password: 'Admin@123',
  },
] as const

export default function LoginScreen() {
  const { width } = useWindowDimensions()
  const isWideScreen = width >= 900

  const { login, register } = useAuth()

  const [activeTab, setActiveTab] = useState<AuthMode>('login')
  const [fullName, setFullName] = useState('')
  const [phone, setPhone] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [errorMessage, setErrorMessage] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [selectedDemoRole, setSelectedDemoRole] = useState<string | null>(null)

  const normalizedPhone = phone.replace(/[\s()-]/g, '')

  // Chọn tài khoản demo và tự động điền thông tin
  const handleSelectDemo = (account: (typeof DEMO_ACCOUNTS)[number]) => {
    setActiveTab('login')
    setPhone(account.phone)
    setPassword(account.password)
    setSelectedDemoRole(account.role)
    setErrorMessage('')
  }

  // Xử lý đăng nhập / đăng ký
  const handleSubmit = async () => {
    setErrorMessage('')

    if (!/^\+?[0-9]{9,15}$/.test(normalizedPhone)) {
      setErrorMessage('Please enter a valid phone number (9–15 digits).')
      return
    }

    if (!password.trim()) {
      setErrorMessage('Please enter your password.')
      return
    }

    if (activeTab === 'register') {
      if (!fullName.trim()) {
        setErrorMessage('Please enter your full name.')
        return
      }

      if (password !== confirmPassword) {
        setErrorMessage('The passwords do not match.')
        return
      }
    }

    setIsSubmitting(true)

    try {
      if (activeTab === 'login') {
        await login({
          phone: normalizedPhone,
          password,
        })
      } else {
        await register({
          fullName: fullName.trim(),
          phone: normalizedPhone,
          password,
        })
      }

      // RootNavigator tự chuyển màn hình dựa trên trạng thái Auth Store.
    } catch (error) {
      const responseMessage = (
        error as {
          response?: {
            data?: {
              message?: string | string[]
            }
          }
        }
      ).response?.data?.message

      setErrorMessage(
        Array.isArray(responseMessage)
          ? responseMessage.join(' ')
          : responseMessage ||
              'Unable to authenticate. Please check your details and try again.',
      )
    } finally {
      setIsSubmitting(false)
    }
  }

  const switchMode = (mode: AuthMode) => {
    setActiveTab(mode)
    setErrorMessage('')
    setSelectedDemoRole(null)
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <View style={styles.page}>
          {/* LEFT IMAGE PANEL - WIDE SCREEN */}
          {isWideScreen && (
            <View style={styles.imagePanel}>
              <Image
                source={{
                  uri: 'https://images.unsplash.com/photo-1544025162-d76694265947?auto=format&fit=crop&w=1200&q=80',
                }}
                resizeMode="cover"
                style={styles.backgroundImage}
              />

              <View style={styles.imageOverlay} />

              <View style={styles.imageCaption}>
                <Text style={styles.brandTitle}>ROMS</Text>
                <Text style={styles.brandSubtitle}>
                  Restaurant Operation & Management System
                </Text>
              </View>
            </View>
          )}

          {/* RIGHT LOGIN PANEL */}
          <ScrollView
            style={styles.formPanel}
            contentContainerStyle={styles.formContent}
            keyboardShouldPersistTaps="handled"
          >
            <View style={styles.formContainer}>
              {/* BRAND */}
              <View style={styles.topRow}>
                <Text style={styles.smallBrand}>ROMS</Text>
                <Text style={styles.topCaption}>
                  Restaurant Management
                </Text>
              </View>

              {/* LOGIN / REGISTER TABS */}
              <View style={styles.tabs}>
                <Pressable
                  onPress={() => switchMode('login')}
                  style={[
                    styles.tab,
                    activeTab === 'login' && styles.activeTab,
                  ]}
                >
                  <Text
                    style={[
                      styles.tabText,
                      activeTab === 'login' && styles.activeTabText,
                    ]}
                  >
                    Login
                  </Text>
                </Pressable>

                <Pressable
                  onPress={() => switchMode('register')}
                  style={[
                    styles.tab,
                    activeTab === 'register' && styles.activeTab,
                  ]}
                >
                  <Text
                    style={[
                      styles.tabText,
                      activeTab === 'register' && styles.activeTabText,
                    ]}
                  >
                    Registration
                  </Text>
                </Pressable>
              </View>

              {/* HEADING */}
              <View style={styles.heading}>
                <Text style={styles.headingTitle}>
                  Welcome to ROMS
                </Text>
                <Text style={styles.headingDescription}>
                  Please enter your details.
                </Text>
              </View>

              {/* FULL NAME - REGISTER ONLY */}
              {activeTab === 'register' && (
                <View style={styles.field}>
                  <Text style={styles.fieldLabel}>Full name</Text>

                  <TextInput
                    value={fullName}
                    onChangeText={setFullName}
                    placeholder="Enter your full name"
                    placeholderTextColor="#b8b2aa"
                    autoCapitalize="words"
                    style={styles.input}
                    editable={!isSubmitting}
                    returnKeyType="next"
                  />
                </View>
              )}

              {/* PHONE */}
              <View style={styles.field}>
                <Text style={styles.fieldLabel}>Phone number</Text>

                <TextInput
                  value={phone}
                  onChangeText={(value) => {
                    setPhone(value)
                    setSelectedDemoRole(null)
                  }}
                  placeholder="Enter your phone number"
                  placeholderTextColor="#b8b2aa"
                  keyboardType="phone-pad"
                  autoComplete="tel"
                  style={styles.input}
                  editable={!isSubmitting}
                  returnKeyType="next"
                />
              </View>

              {/* PASSWORD */}
              <View style={styles.field}>
                <Text style={styles.fieldLabel}>Password</Text>

                <TextInput
                  value={password}
                  onChangeText={(value) => {
                    setPassword(value)
                    setSelectedDemoRole(null)
                  }}
                  placeholder="Enter your password"
                  placeholderTextColor="#b8b2aa"
                  secureTextEntry
                  autoComplete={
                    activeTab === 'login'
                      ? 'current-password'
                      : 'new-password'
                  }
                  style={styles.input}
                  editable={!isSubmitting}
                  returnKeyType={
                    activeTab === 'register' ? 'next' : 'done'
                  }
                  onSubmitEditing={
                    activeTab === 'login' ? handleSubmit : undefined
                  }
                />
              </View>

              {/* CONFIRM PASSWORD - REGISTER ONLY */}
              {activeTab === 'register' && (
                <View style={styles.field}>
                  <Text style={styles.fieldLabel}>
                    Confirm password
                  </Text>

                  <TextInput
                    value={confirmPassword}
                    onChangeText={setConfirmPassword}
                    placeholder="Confirm your password"
                    placeholderTextColor="#b8b2aa"
                    secureTextEntry
                    autoComplete="new-password"
                    style={styles.input}
                    editable={!isSubmitting}
                    returnKeyType="done"
                    onSubmitEditing={handleSubmit}
                  />
                </View>
              )}

              {/* ERROR MESSAGE */}
              {!!errorMessage && (
                <View style={styles.errorBox}>
                  <Text style={styles.errorText}>
                    {errorMessage}
                  </Text>
                </View>
              )}

              {/* SUBMIT BUTTON */}
              <Pressable
                onPress={handleSubmit}
                disabled={isSubmitting}
                style={({ pressed }) => [
                  styles.submitButton,
                  pressed &&
                    !isSubmitting &&
                    styles.submitButtonPressed,
                  isSubmitting && styles.submitButtonDisabled,
                ]}
              >
                <Text style={styles.submitButtonText}>
                  {isSubmitting
                    ? 'Please wait…'
                    : activeTab === 'login'
                      ? 'Log in'
                      : 'Register'}
                </Text>
              </Pressable>

              {/* QUICK DEMO ACCOUNTS - LOGIN ONLY */}
              {activeTab === 'login' && (
                <View style={styles.demoSection}>
                  <View style={styles.demoHeading}>
                    <View style={styles.demoDivider} />

                    <Text style={styles.demoTitle}>
                      QUICK DEMO ACCOUNTS
                    </Text>

                    <View style={styles.demoDivider} />
                  </View>

                  <Text style={styles.demoDescription}>
                    Select an account to autofill login details
                  </Text>

                  <View style={styles.demoAccounts}>
                    {DEMO_ACCOUNTS.map((account) => {
                      const isSelected =
                        selectedDemoRole === account.role

                      return (
                        <Pressable
                          key={account.role}
                          onPress={() => handleSelectDemo(account)}
                          disabled={isSubmitting}
                          style={[
                            styles.demoCard,
                            isSelected && styles.demoCardSelected,
                          ]}
                        >
                          <View style={styles.demoCardHeader}>
                            <Text
                              style={[
                                styles.demoRole,
                                isSelected &&
                                  styles.demoRoleSelected,
                              ]}
                            >
                              {account.label}
                            </Text>

                            <View
                              style={[
                                styles.demoBadge,
                                isSelected &&
                                  styles.demoBadgeSelected,
                              ]}
                            >
                              <Text
                                style={[
                                  styles.demoBadgeText,
                                  isSelected &&
                                    styles.demoBadgeTextSelected,
                                ]}
                              >
                                {isSelected ? 'SELECTED' : 'DEMO'}
                              </Text>
                            </View>
                          </View>

                          <Text style={styles.demoName}>
                            {account.name}
                          </Text>

                          <Text style={styles.demoPhone}>
                            {account.phone}
                          </Text>
                        </Pressable>
                      )
                    })}
                  </View>
                </View>
              )}

              {/* FOOTER */}
              <Text style={styles.footerText}>
                {activeTab === 'login'
                  ? "Don't have an account? "
                  : 'Already have an account? '}

                <Text
                  onPress={() =>
                    switchMode(
                      activeTab === 'login'
                        ? 'register'
                        : 'login',
                    )
                  }
                  style={styles.footerLink}
                >
                  {activeTab === 'login' ? 'Register' : 'Login'}
                </Text>
              </Text>
            </View>
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#ffffff',
  },

  flex: {
    flex: 1,
  },

  page: {
    flex: 1,
    flexDirection: 'row',
    backgroundColor: '#ffffff',
  },

  // LEFT IMAGE PANEL
  imagePanel: {
    flex: 1,
    minHeight: '100%',
    backgroundColor: '#292524',
    justifyContent: 'flex-end',
    overflow: 'hidden',
  },

  backgroundImage: {
    ...StyleSheet.absoluteFill,
    width: '100%',
    height: '100%',
  },

  imageOverlay: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(0,0,0,0.28)',
  },

  imageCaption: {
    padding: 48,
    marginBottom: 24,
  },

  brandTitle: {
    color: '#ffffff',
    fontSize: 42,
    fontWeight: '800',
    letterSpacing: 3,
  },

  brandSubtitle: {
    color: '#ffffff',
    fontSize: 14,
    marginTop: 8,
  },

  // FORM PANEL
  formPanel: {
    flex: 1,
    backgroundColor: '#ffffff',
  },

  formContent: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingHorizontal: 28,
    paddingVertical: 32,
  },

  formContainer: {
    width: '100%',
    maxWidth: 440,
    alignSelf: 'center',
  },

  topRow: {
    marginBottom: 48,
  },

  smallBrand: {
    color: '#292524',
    fontSize: 19,
    fontWeight: '800',
    letterSpacing: 2,
  },

  topCaption: {
    color: '#a8a29e',
    fontSize: 12,
    marginTop: 4,
  },

  // TABS
  tabs: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 8,
    marginBottom: 32,
  },

  tab: {
    paddingVertical: 10,
    paddingHorizontal: 18,
    borderRadius: 24,
  },

  activeTab: {
    backgroundColor: '#f97316',
  },

  tabText: {
    color: '#a8a29e',
    fontSize: 13,
    fontWeight: '600',
  },

  activeTabText: {
    color: '#ffffff',
  },

  // HEADING
  heading: {
    marginBottom: 30,
  },

  headingTitle: {
    color: '#292524',
    fontSize: 30,
    fontWeight: '800',
    letterSpacing: -0.7,
  },

  headingDescription: {
    color: '#a8a29e',
    fontSize: 14,
    marginTop: 8,
  },

  // INPUT FIELDS
  field: {
    marginBottom: 20,
  },

  fieldLabel: {
    color: '#78716c',
    fontSize: 12,
    fontWeight: '600',
    marginBottom: 8,
  },

  input: {
    minHeight: 48,
    borderBottomWidth: 1,
    borderBottomColor: '#e7e5e4',
    color: '#292524',
    fontSize: 14,
    paddingVertical: 10,
  },

  // ERROR
  errorBox: {
    backgroundColor: '#fef2f2',
    borderColor: '#fecaca',
    borderWidth: 1,
    borderRadius: 12,
    padding: 13,
    marginTop: 4,
    marginBottom: 12,
  },

  errorText: {
    color: '#b91c1c',
    fontSize: 13,
    lineHeight: 19,
  },

  // SUBMIT BUTTON
  submitButton: {
    minHeight: 48,
    backgroundColor: '#f97316',
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 14,
    paddingHorizontal: 24,
  },

  submitButtonPressed: {
    backgroundColor: '#ea580c',
  },

  submitButtonDisabled: {
    opacity: 0.6,
  },

  submitButtonText: {
    color: '#ffffff',
    fontWeight: '700',
    fontSize: 14,
  },

  // QUICK DEMO ACCOUNTS
  demoSection: {
    marginTop: 30,
  },

  demoHeading: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },

  demoDivider: {
    flex: 1,
    height: 1,
    backgroundColor: '#e7e5e4',
  },

  demoTitle: {
    color: '#a8a29e',
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1.2,
  },

  demoDescription: {
    color: '#a8a29e',
    fontSize: 11,
    textAlign: 'center',
    marginTop: 10,
    marginBottom: 14,
  },

  demoAccounts: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },

  demoCard: {
    flexGrow: 1,
    flexBasis: '30%',
    minWidth: 95,
    borderWidth: 1,
    borderColor: '#e7e5e4',
    borderRadius: 12,
    padding: 11,
    backgroundColor: '#ffffff',
  },

  demoCardSelected: {
    borderColor: '#f97316',
    backgroundColor: '#fff7ed',
  },

  demoCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 4,
  },

  demoRole: {
    color: '#292524',
    fontSize: 12,
    fontWeight: '800',
  },

  demoRoleSelected: {
    color: '#ea580c',
  },

  demoBadge: {
    backgroundColor: '#f5f5f4',
    borderRadius: 5,
    paddingHorizontal: 5,
    paddingVertical: 3,
  },

  demoBadgeSelected: {
    backgroundColor: '#ffedd5',
  },

  demoBadgeText: {
    color: '#78716c',
    fontSize: 8,
    fontWeight: '800',
  },

  demoBadgeTextSelected: {
    color: '#c2410c',
  },

  demoName: {
    color: '#57534e',
    fontSize: 10,
    marginTop: 10,
    fontWeight: '600',
  },

  demoPhone: {
    color: '#a8a29e',
    fontSize: 10,
    marginTop: 4,
  },

  // FOOTER
  footerText: {
    color: '#a8a29e',
    fontSize: 13,
    textAlign: 'center',
    marginTop: 28,
  },

  footerLink: {
    color: '#f97316',
    fontWeight: '700',
  },
})
