
import React from 'react'
import {
  View,
  Text,
  Pressable,
  ScrollView,
  StyleSheet,
} from 'react-native'

import {
  LayoutDashboard,
  UtensilsCrossed,
  Package,
  Users,
  CalendarDays,
  Tag,
  FileText,
  LogOut,
  ChevronRight,
  Map,
  Truck,
  ClipboardList,
  type LucideIcon,
} from 'lucide-react-native'

import { useManagerLocale } from '@/contexts/ManagerLocaleContext'

export interface ManagerNavItem {
  key: string
  labelEn: string
  labelVi: string
  icon: LucideIcon
  section?: string
}

interface Props {
  activeKey?: string
  onNavigate?: (key: string) => void
  onSupportPress?: () => void
  onClose?: () => void
  width?: number
  userName?: string
  userRole?: string
  onLogoutPress?: () => void
  items?: ManagerNavItem[]
}

const DEFAULT_ITEMS: ManagerNavItem[] = [
  {
    key: 'overview',
    labelEn: 'Overview',
    labelVi: 'Tổng quan',
    icon: LayoutDashboard,
    section: 'operations',
  },
  {
    key: 'floor-map',
    labelEn: 'Floor Map',
    labelVi: 'Sơ đồ bàn',
    icon: Map,
    section: 'operations',
  },
  {
    key: 'menu',
    labelEn: 'Menu Management',
    labelVi: 'Quản lý thực đơn',
    icon: UtensilsCrossed,
    section: 'operations',
  },
  {
    key: 'orders',
    labelEn: 'Orders & Billing',
    labelVi: 'Đơn hàng & Thanh toán',
    icon: FileText,
    section: 'operations',
  },
  {
    key: 'hr',
    labelEn: 'Team Logistics',
    labelVi: 'Điều phối đội ngũ',
    icon: Users,
    section: 'hr',
  },
  {
    key: 'employees',
    labelEn: 'Employee Records',
    labelVi: 'Hồ sơ nhân viên',
    icon: Users,
    section: 'hr',
  },
  {
    key: 'attendance',
    labelEn: 'Attendance & GPS',
    labelVi: 'Chấm công & GPS',
    icon: CalendarDays,
    section: 'hr',
  },
  {
    key: 'leave-requests',
    labelEn: 'Leave Requests',
    labelVi: 'Duyệt nghỉ phép',
    icon: FileText,
    section: 'hr',
  },
  {
    key: 'schedule',
    labelEn: 'Shift Schedule',
    labelVi: 'Lịch phân ca',
    icon: CalendarDays,
    section: 'hr',
  },
  {
    key: 'inventory',
    labelEn: 'Inventory & Stock',
    labelVi: 'Kho nguyên liệu',
    icon: Package,
    section: 'inventory',
  },
  {
    key: 'suppliers',
    labelEn: 'Suppliers',
    labelVi: 'Nhà cung cấp',
    icon: Truck,
    section: 'inventory',
  },
  {
    key: 'promotions',
    labelEn: 'Promotions',
    labelVi: 'Khuyến mãi',
    icon: Tag,
    section: 'business',
  },
  {
    key: 'analytics',
    labelEn: 'AI Analytics',
    labelVi: 'Phân tích AI',
    icon: ClipboardList,
    section: 'analytics',
  },
  {
    key: 'audit-logs',
    labelEn: 'Audit Logs',
    labelVi: 'Nhật ký hoạt động',
    icon: FileText,
    section: 'administration',
  },
]

const SECTION_LABELS: Record<
  string,
  { en: string; vi: string }
> = {
  operations: {
    en: 'OPERATIONS',
    vi: 'VẬN HÀNH',
  },
  hr: {
    en: 'HR & STAFF',
    vi: 'NHÂN SỰ',
  },
  inventory: {
    en: 'INVENTORY',
    vi: 'KHO NGUYÊN LIỆU',
  },
  business: {
    en: 'BUSINESS',
    vi: 'KINH DOANH',
  },
  analytics: {
    en: 'ANALYTICS',
    vi: 'PHÂN TÍCH',
  },
  administration: {
    en: 'ADMINISTRATION',
    vi: 'QUẢN TRỊ',
  },
}

export default function ManagerSidebar({
  activeKey = 'overview',
  onNavigate,
  onSupportPress,
  onClose,
  width = 256,
  userName = 'Manager',
  userRole = 'Manager',
  onLogoutPress,
  items = DEFAULT_ITEMS,
}: Props) {
  const { isEn } = useManagerLocale()

  const initial =
    userName.trim().charAt(0).toUpperCase() || 'U'

  return (
    <View
      style={[
        styles.sidebar,
        {
          width,
          minWidth: width,
          maxWidth: width,
        },
      ]}
    >
      {/* BRAND */}
      <View style={styles.brandContainer}>
        <View style={styles.brand}>
          <View style={styles.logo}>
            <Text style={styles.logoText}>R</Text>
          </View>

          <View style={styles.brandInfo}>
            <Text style={styles.brandName} numberOfLines={1}>
              ROMS
            </Text>

            <Text style={styles.brandCaption} numberOfLines={1}>
              Restaurant Operations
            </Text>
          </View>
        </View>

        {onClose ? (
          <Pressable
            onPress={onClose}
            style={({ pressed }) => [
              styles.closeButton,
              pressed && styles.closeButtonPressed,
            ]}
            accessibilityRole="button"
            accessibilityLabel={
              isEn ? 'Close sidebar' : 'Đóng thanh bên'
            }
          >
            <Text style={styles.closeButtonText}>×</Text>
          </Pressable>
        ) : null}
      </View>

      {/* NAVIGATION */}
      <ScrollView
        style={styles.navScroll}
        contentContainerStyle={styles.navContent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {items.map((item, index) => {
          const Icon = item.icon
          const active = activeKey === item.key
          const label = isEn ? item.labelEn : item.labelVi

          const previousSection = items[index - 1]?.section
          const showSection =
            Boolean(item.section) &&
            item.section !== previousSection

          const sectionTitle = item.section
            ? SECTION_LABELS[item.section]
            : undefined

          return (
            <React.Fragment key={item.key}>
              {showSection && sectionTitle ? (
                <View style={styles.sectionHeader}>
                  <Text
                    style={styles.sectionTitle}
                    numberOfLines={1}
                  >
                    {isEn ? sectionTitle.en : sectionTitle.vi}
                  </Text>
                </View>
              ) : null}

              <Pressable
                onPress={() => onNavigate?.(item.key)}
                accessibilityRole="button"
                accessibilityState={{ selected: active }}
                style={({ pressed }) => [
                  styles.navItem,
                  active && styles.navItemActive,
                  pressed && styles.navItemPressed,
                ]}
              >
                <View style={styles.navIcon}>
                  <Icon
                    size={18}
                    color={active ? '#FB923C' : '#9CA3AF'}
                    strokeWidth={2}
                  />
                </View>

                <Text
                  numberOfLines={1}
                  ellipsizeMode="tail"
                  style={[
                    styles.navLabel,
                    active && styles.navLabelActive,
                  ]}
                >
                  {label}
                </Text>

                {active ? (
                  <ChevronRight
                    size={15}
                    color="#FB923C"
                    style={styles.activeArrow}
                  />
                ) : null}
              </Pressable>
            </React.Fragment>
          )
        })}
      </ScrollView>

      {/* USER PROFILE + LOGOUT */}
      <View style={styles.profileContainer}>
        <View style={styles.profileRow}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>{initial}</Text>
          </View>

          <View style={styles.profileInfo}>
            <Text
              numberOfLines={1}
              ellipsizeMode="tail"
              style={styles.profileName}
            >
              {userName}
            </Text>

            <Text
              numberOfLines={1}
              ellipsizeMode="tail"
              style={styles.profileRole}
            >
              {userRole}
            </Text>
          </View>

          {onLogoutPress ? (
            <Pressable
              onPress={onLogoutPress}
              style={({ pressed }) => [
                styles.logoutButton,
                pressed && styles.logoutButtonPressed,
              ]}
              accessibilityRole="button"
              accessibilityLabel={isEn ? 'Log out' : 'Đăng xuất'}
              accessibilityHint={
                isEn
                  ? 'Sign out of your manager account'
                  : 'Đăng xuất khỏi tài khoản quản lý'
              }
            >
              <LogOut
                size={18}
                color="#FCA5A5"
                strokeWidth={2}
              />
            </Pressable>
          ) : null}
        </View>

        {onSupportPress ? (
          <Pressable
            onPress={onSupportPress}
            style={({ pressed }) => [
              styles.supportButton,
              pressed && styles.supportButtonPressed,
            ]}
            accessibilityRole="button"
          >
            <Text style={styles.supportText}>
              {isEn ? 'Support & Help' : 'Hỗ trợ & trợ giúp'}
            </Text>
          </Pressable>
        ) : null}
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  sidebar: {
    flex: 0,
    flexShrink: 0,
    height: '100%',
    minHeight: 0,
    backgroundColor: '#111827',
    borderRightWidth: 1,
    borderRightColor: '#1F2937',
    paddingHorizontal: 12,
    paddingTop: 12,
    paddingBottom: 12,
    overflow: 'hidden',
  },

  brandContainer: {
    width: '100%',
    minWidth: 0,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 8,
    paddingVertical: 14,
    marginBottom: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#1F2937',
  },

  brand: {
    flex: 1,
    minWidth: 0,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },

  logo: {
    width: 36,
    height: 36,
    flexShrink: 0,
    borderRadius: 9,
    backgroundColor: '#F97316',
    alignItems: 'center',
    justifyContent: 'center',
  },

  logoText: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '900',
  },

  brandInfo: {
    flex: 1,
    minWidth: 0,
  },

  brandName: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '800',
  },

  brandCaption: {
    color: '#9CA3AF',
    fontSize: 9,
    marginTop: 3,
  },

  closeButton: {
    width: 30,
    height: 30,
    flexShrink: 0,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 8,
    backgroundColor: '#1F2937',
    marginLeft: 6,
  },

  closeButtonPressed: {
    backgroundColor: '#374151',
  },

  closeButtonText: {
    color: '#D1D5DB',
    fontSize: 23,
    lineHeight: 25,
  },

  navScroll: {
    flex: 1,
    minWidth: 0,
    minHeight: 0,
    width: '100%',
  },

  navContent: {
    width: '100%',
    paddingBottom: 12,
  },

  sectionHeader: {
    width: '100%',
    paddingHorizontal: 10,
    paddingTop: 16,
    paddingBottom: 8,
  },

  sectionTitle: {
    color: '#6B7280',
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1,
  },

  navItem: {
    width: '100%',
    height: 42,
    minWidth: 0,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    borderRadius: 9,
    gap: 9,
    borderWidth: 1,
    borderColor: 'transparent',
    overflow: 'hidden',
  },

  navItemActive: {
    backgroundColor: 'rgba(249, 115, 22, 0.10)',
    borderColor: 'rgba(249, 115, 22, 0.20)',
  },

  navItemPressed: {
    backgroundColor: '#1F2937',
  },

  navIcon: {
    width: 22,
    height: 24,
    flexShrink: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },

  navLabel: {
    flex: 1,
    minWidth: 0,
    flexShrink: 1,
    color: '#9CA3AF',
    fontSize: 12,
    fontWeight: '600',
    lineHeight: 18,
    includeFontPadding: false,
  },

  navLabelActive: {
    color: '#FB923C',
    fontWeight: '700',
  },

  activeArrow: {
    flexShrink: 0,
  },

  profileContainer: {
    width: '100%',
    flexShrink: 0,
    borderTopWidth: 1,
    borderTopColor: '#1F2937',
    paddingTop: 12,
    marginTop: 8,
  },

  profileRow: {
    width: '100%',
    minWidth: 0,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    paddingHorizontal: 4,
    paddingVertical: 7,
  },

  avatar: {
    width: 36,
    height: 36,
    flexShrink: 0,
    borderRadius: 18,
    backgroundColor: '#EA580C',
    alignItems: 'center',
    justifyContent: 'center',
  },

  avatarText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '800',
  },

  profileInfo: {
    flex: 1,
    minWidth: 0,
  },

  profileName: {
    color: '#F9FAFB',
    fontSize: 12,
    fontWeight: '700',
  },

  profileRole: {
    color: '#9CA3AF',
    fontSize: 10,
    marginTop: 3,
    textTransform: 'capitalize',
  },

  logoutButton: {
    width: 36,
    height: 36,
    flexShrink: 0,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 9,
    borderWidth: 1,
    borderColor: 'rgba(248, 113, 113, 0.25)',
    backgroundColor: 'rgba(127, 29, 29, 0.16)',
  },

  logoutButtonPressed: {
    backgroundColor: 'rgba(127, 29, 29, 0.4)',
    transform: [{ scale: 0.95 }],
  },

  supportButton: {
    paddingHorizontal: 8,
    paddingTop: 10,
  },

  supportButtonPressed: {
    opacity: 0.7,
  },

  supportText: {
    color: '#9CA3AF',
    fontSize: 11,
    fontWeight: '600',
  },
})
