
import React, { useState } from 'react'
import {
  ActivityIndicator,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native'

import {
  LayoutDashboard,
  TableProperties,
  WalletCards,
  BarChart3,
  Receipt,
  Languages,
  LogOut,
  X,
  AlertTriangle,
  type LucideIcon,
} from 'lucide-react-native'

import { useCashierLocale } from '@/contexts/CashierLocaleContext'
import { useAuth } from '@/hooks/useAuth'

interface Props {
  activeKey: string
  onNavigate: (key: string) => void
  onClose?: () => void
  showCloseButton?: boolean
}

interface MenuItem {
  key: string
  vi: string
  en: string
  icon: LucideIcon
}

const menuItems: MenuItem[] = [
  {
    key: 'dashboard',
    vi: 'Tổng quan',
    en: 'Dashboard',
    icon: LayoutDashboard,
  },
  {
    key: 'tables',
    vi: 'Bàn & Khu vực',
    en: 'Tables & Areas',
    icon: TableProperties,
  },
  {
    key: 'checkout',
    vi: 'Thanh toán',
    en: 'Checkout',
    icon: WalletCards,
  },
  {
    key: 'revenue',
    vi: 'Doanh thu & Audit',
    en: 'Revenue & Audit',
    icon: BarChart3,
  },
  {
    key: 'end-of-day',
    vi: 'Báo cáo cuối ngày',
    en: 'End of Day Report',
    icon: Receipt,
  },
]

export default function CashierSidebar({
  activeKey,
  onNavigate,
  onClose,
  showCloseButton = false,
}: Props) {
  const {
    locale,
    isEnglish,
    toggleLocale,
    t,
  } = useCashierLocale()

  const { logout } = useAuth()

  const [logoutModalVisible, setLogoutModalVisible] = useState(false)
  const [isLoggingOut, setIsLoggingOut] = useState(false)

  // Mở hộp thoại xác nhận
  const handleLogout = () => {
    setLogoutModalVisible(true)
  }

  // Hủy đăng xuất
  const handleCancelLogout = () => {
    if (isLoggingOut) return
    setLogoutModalVisible(false)
  }

  // Xác nhận đăng xuất
  const handleConfirmLogout = async () => {
    if (isLoggingOut) return

    setIsLoggingOut(true)
    setLogoutModalVisible(false)

    try {
      // useAuth sẽ xóa trạng thái đăng nhập local.
      // RootNavigator tự động chuyển về LoginScreen.
      await logout()
    } catch (error) {
      console.error('Logout error:', error)
    } finally {
      setIsLoggingOut(false)
    }
  }

  return (
    <View style={styles.container}>
      {/* BRAND */}

      <View style={styles.brandSection}>
        <View style={styles.brand}>
          <View style={styles.logo}>
            <Text style={styles.logoText}>R</Text>
          </View>

          <View style={styles.brandInfo}>
            <Text style={styles.brandName}>ROMS</Text>
            <Text style={styles.brandSubtitle}>
              {t('HỆ THỐNG THU NGÂN', 'CASHIER WORKSPACE')}
            </Text>
          </View>
        </View>

        {showCloseButton && (
          <Pressable
            onPress={onClose}
            style={styles.closeButton}
            accessibilityRole="button"
            accessibilityLabel={t('Đóng menu', 'Close menu')}
          >
            <X size={20} color="#CBD5E1" />
          </Pressable>
        )}
      </View>

      {/* MENU */}

      <View style={styles.menuSection}>
        <Text style={styles.sectionLabel}>
          {t('MENU CHÍNH', 'MAIN MENU')}
        </Text>

        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.menuList}
        >
          {menuItems.map((item) => {
            const Icon = item.icon
            const active = activeKey === item.key

            return (
              <Pressable
                key={item.key}
                onPress={() => onNavigate(item.key)}
                accessibilityRole="button"
                accessibilityState={{ selected: active }}
                style={({ pressed }) => [
                  styles.menuItem,
                  active && styles.menuItemActive,
                  pressed && styles.menuItemPressed,
                ]}
              >
                <View
                  style={[
                    styles.menuIcon,
                    active && styles.menuIconActive,
                  ]}
                >
                  <Icon
                    size={19}
                    color={active ? '#F97316' : '#94A3B8'}
                    strokeWidth={active ? 2.4 : 2}
                  />
                </View>

                <Text
                  numberOfLines={1}
                  style={[
                    styles.menuLabel,
                    active && styles.menuLabelActive,
                  ]}
                >
                  {isEnglish ? item.en : item.vi}
                </Text>

                {active && (
                  <View style={styles.activeIndicator} />
                )}
              </Pressable>
            )
          })}
        </ScrollView>
      </View>

      {/* FOOTER */}

      <View style={styles.footer}>
        <View style={styles.footerDivider} />

        {/* LANGUAGE */}

        <Pressable
          onPress={toggleLocale}
          style={({ pressed }) => [
            styles.languageButton,
            pressed && styles.menuItemPressed,
          ]}
          accessibilityRole="button"
          accessibilityLabel={t(
            'Chuyển sang tiếng Anh',
            'Switch to Vietnamese',
          )}
        >
          <View style={styles.languageIcon}>
            <Languages size={18} color="#94A3B8" />
          </View>

          <View style={styles.languageInfo}>
            <Text style={styles.languageTitle}>
              {t('Ngôn ngữ', 'Language')}
            </Text>

            <Text style={styles.languageValue}>
              {locale === 'vi' ? 'Tiếng Việt' : 'English'}
            </Text>
          </View>

          <View style={styles.languageBadge}>
            <Text style={styles.languageBadgeText}>
              {locale.toUpperCase()}
            </Text>
          </View>
        </Pressable>

        {/* ACCOUNT */}

        <View style={styles.accountCard}>
          <View style={styles.accountAvatar}>
            <Text style={styles.accountAvatarText}>C</Text>
          </View>

          <View style={styles.accountInfo}>
            <Text style={styles.accountName}>
              {t('Nhân viên thu ngân', 'Cashier')}
            </Text>

            <Text style={styles.accountRole}>
              {t('Nhân viên', 'Staff')}
            </Text>
          </View>

          <View style={styles.onlineDot} />
        </View>

        {/* LOGOUT */}

        <Pressable
          onPress={handleLogout}
          disabled={isLoggingOut}
          accessibilityRole="button"
          accessibilityLabel={t('Đăng xuất', 'Log out')}
          style={({ pressed }) => [
            styles.logoutButton,
            pressed && styles.logoutButtonPressed,
            isLoggingOut && styles.disabledButton,
          ]}
        >
          <View style={styles.logoutIcon}>
            <LogOut size={18} color="#F87171" />
          </View>

          <Text style={styles.logoutText}>
            {t('Đăng xuất', 'Log out')}
          </Text>
        </Pressable>
      </View>

      {/* LOGOUT CONFIRMATION MODAL */}

      <Modal
        visible={logoutModalVisible}
        transparent
        animationType="fade"
        statusBarTranslucent
        onRequestClose={handleCancelLogout}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContainer}>
            {/* ICON */}

            <View style={styles.modalIcon}>
              <AlertTriangle
                size={27}
                color="#EA580C"
                strokeWidth={2}
              />
            </View>

            {/* TITLE */}

            <Text style={styles.modalTitle}>
              {t('Xác nhận đăng xuất', 'Confirm logout')}
            </Text>

            {/* DESCRIPTION */}

            <Text style={styles.modalDescription}>
              {t(
                'Bạn có chắc chắn muốn đăng xuất khỏi tài khoản hiện tại?',
                'Are you sure you want to log out of your current account?',
              )}
            </Text>

            {/* ACTIONS */}

            <View style={styles.modalActions}>
              <Pressable
                onPress={handleCancelLogout}
                disabled={isLoggingOut}
                style={({ pressed }) => [
                  styles.cancelButton,
                  pressed && styles.modalButtonPressed,
                ]}
              >
                <Text style={styles.cancelButtonText}>
                  {t('Hủy', 'Cancel')}
                </Text>
              </Pressable>

              <Pressable
                onPress={handleConfirmLogout}
                disabled={isLoggingOut}
                style={({ pressed }) => [
                  styles.confirmButton,
                  pressed && styles.confirmButtonPressed,
                  isLoggingOut && styles.disabledButton,
                ]}
              >
                {isLoggingOut ? (
                  <ActivityIndicator
                    size="small"
                    color="#FFFFFF"
                  />
                ) : (
                  <>
                    <LogOut size={16} color="#FFFFFF" />

                    <Text style={styles.confirmButtonText}>
                      {t('Đăng xuất', 'Log out')}
                    </Text>
                  </>
                )}
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  )
}

/* =========================================================
 * STYLES
 * ========================================================= */

const styles = StyleSheet.create({
  container: {
    width: 260,
    flex: 1,
    backgroundColor: '#111827',
    paddingHorizontal: 16,
    paddingTop: 18,
    paddingBottom: 14,
  },

  /* BRAND */

  brandSection: {
    minHeight: 70,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderBottomWidth: 1,
    borderBottomColor: '#FFFFFF12',
    paddingHorizontal: 4,
    paddingBottom: 17,
    marginBottom: 25,
  },

  brand: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },

  logo: {
    width: 43,
    height: 43,
    borderRadius: 13,
    backgroundColor: '#F97316',
    alignItems: 'center',
    justifyContent: 'center',
  },

  logoText: {
    color: '#FFFFFF',
    fontSize: 23,
    fontWeight: '900',
  },

  brandInfo: {
    gap: 4,
  },

  brandName: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '900',
    letterSpacing: 0.5,
  },

  brandSubtitle: {
    color: '#94A3B8',
    fontSize: 9,
    fontWeight: '700',
    letterSpacing: 0.8,
  },

  closeButton: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFFFFF10',
  },

  /* MENU */

  menuSection: {
    flex: 1,
    minHeight: 0,
  },

  sectionLabel: {
    color: '#64748B',
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1.1,
    marginBottom: 13,
    paddingHorizontal: 10,
  },

  menuList: {
    gap: 7,
    paddingBottom: 12,
  },

  menuItem: {
    minHeight: 49,
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 11,
    paddingHorizontal: 10,
    gap: 11,
    position: 'relative',
  },

  menuItemActive: {
    backgroundColor: '#FFFFFF12',
  },

  menuItemPressed: {
    opacity: 0.75,
  },

  menuIcon: {
    width: 31,
    height: 31,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },

  menuIconActive: {
    backgroundColor: '#F973161A',
  },

  menuLabel: {
    flex: 1,
    color: '#94A3B8',
    fontSize: 12,
    fontWeight: '600',
  },

  menuLabelActive: {
    color: '#FFFFFF',
    fontWeight: '800',
  },

  activeIndicator: {
    width: 3,
    height: 22,
    borderRadius: 3,
    backgroundColor: '#F97316',
    position: 'absolute',
    right: 0,
  },

  /* FOOTER */

  footer: {
    marginTop: 12,
  },

  footerDivider: {
    height: 1,
    backgroundColor: '#FFFFFF12',
    marginBottom: 13,
  },

  /* LANGUAGE */

  languageButton: {
    minHeight: 54,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 8,
    borderRadius: 10,
  },

  languageIcon: {
    width: 32,
    height: 32,
    borderRadius: 9,
    backgroundColor: '#FFFFFF0D',
    alignItems: 'center',
    justifyContent: 'center',
  },

  languageInfo: {
    flex: 1,
    gap: 3,
  },

  languageTitle: {
    color: '#CBD5E1',
    fontSize: 11,
    fontWeight: '700',
  },

  languageValue: {
    color: '#64748B',
    fontSize: 10,
  },

  languageBadge: {
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: 6,
    backgroundColor: '#FFFFFF12',
  },

  languageBadgeText: {
    color: '#F97316',
    fontSize: 9,
    fontWeight: '900',
  },

  /* ACCOUNT */

  accountCard: {
    minHeight: 59,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginTop: 10,
    paddingHorizontal: 8,
    borderRadius: 11,
    backgroundColor: '#FFFFFF0A',
  },

  accountAvatar: {
    width: 34,
    height: 34,
    borderRadius: 11,
    backgroundColor: '#334155',
    alignItems: 'center',
    justifyContent: 'center',
  },

  accountAvatarText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '900',
  },

  accountInfo: {
    flex: 1,
    gap: 3,
  },

  accountName: {
    color: '#E2E8F0',
    fontSize: 10,
    fontWeight: '700',
  },

  accountRole: {
    color: '#64748B',
    fontSize: 9,
  },

  onlineDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: '#22C55E',
  },

  /* LOGOUT */

  logoutButton: {
    minHeight: 46,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    marginTop: 9,
    paddingHorizontal: 10,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#F8717125',
    backgroundColor: '#F871710D',
  },

  logoutButtonPressed: {
    opacity: 0.7,
    backgroundColor: '#F871711A',
  },

  disabledButton: {
    opacity: 0.5,
  },

  logoutIcon: {
    width: 31,
    height: 31,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F8717115',
  },

  logoutText: {
    color: '#F87171',
    fontSize: 12,
    fontWeight: '800',
  },

  /* LOGOUT MODAL */

  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.6)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },

  modalContainer: {
    width: '100%',
    maxWidth: 400,
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 25,
    alignItems: 'center',
    shadowColor: '#000000',
    shadowOffset: {
      width: 0,
      height: 10,
    },
    shadowOpacity: 0.15,
    shadowRadius: 25,
    elevation: 10,
  },

  modalIcon: {
    width: 58,
    height: 58,
    borderRadius: 18,
    backgroundColor: '#FFF7ED',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 18,
  },

  modalTitle: {
    color: '#111827',
    fontSize: 19,
    fontWeight: '800',
    textAlign: 'center',
  },

  modalDescription: {
    color: '#64748B',
    fontSize: 13,
    lineHeight: 21,
    textAlign: 'center',
    marginTop: 10,
    marginBottom: 24,
  },

  modalActions: {
    width: '100%',
    flexDirection: 'row',
    gap: 10,
  },

  cancelButton: {
    flex: 1,
    minHeight: 46,
    borderRadius: 11,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
  },

  cancelButtonText: {
    color: '#475569',
    fontSize: 13,
    fontWeight: '700',
  },

  confirmButton: {
    flex: 1,
    minHeight: 46,
    borderRadius: 11,
    backgroundColor: '#EA580C',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },

  confirmButtonPressed: {
    backgroundColor: '#C2410C',
  },

  confirmButtonText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '800',
  },

  modalButtonPressed: {
    opacity: 0.75,
  },
})
