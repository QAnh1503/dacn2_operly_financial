
import React, { useState } from 'react'
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native'

import {
  ChefHat,
  LayoutDashboard,
  Layers,
  UtensilsCrossed,
  Archive,
  LineChart,
  Users,
  Settings,
  Lock,
  LogOut,
  X,
  ChevronRight,
  type LucideIcon,
} from 'lucide-react-native'

import { useAuth } from '@/hooks/useAuth'

interface Props {
  activeKey?: string
  chefName?: string
  chefRole?: string
  onNavigate: (key: string) => void
  onClose?: () => void
}

interface NavItem {
  key: string
  label: string
  icon: LucideIcon
}

const navigationItems: NavItem[] = [
  {
    key: 'dashboard',
    label: 'Dashboard',
    icon: LayoutDashboard,
  },
  {
    key: 'queue',
    label: 'Kitchen Queue',
    icon: Layers,
  },
  {
    key: 'menu',
    label: 'Menu Management',
    icon: UtensilsCrossed,
  },
  {
    key: 'inventory',
    label: 'Inventory',
    icon: Archive,
  },
  {
    key: 'analytics',
    label: 'AI Analytics',
    icon: LineChart,
  },
]

const administrationItems = [
  {
    label: 'Staff Management',
    icon: Users,
  },
  {
    label: 'System Configuration',
    icon: Settings,
  },
]

export default function ChefSidebar({
  activeKey = 'dashboard',
  chefName = 'Chef One',
  chefRole = 'Executive Chef',
  onNavigate,
  onClose,
}: Props) {
  const { logout } = useAuth()

  const [loggingOut, setLoggingOut] = useState(false)

  // LOGOUT
  const handleLogout = async () => {
    if (loggingOut) return

    try {
      setLoggingOut(true)

      onClose?.()

      await logout()
    } catch (error) {
      console.error('Chef logout error:', error)

      Alert.alert(
        'Logout failed',
        'Unable to sign out. Please try again.',
      )
    } finally {
      setLoggingOut(false)
    }
  }

  return (
    <View style={styles.sidebar}>
      {/* BRAND */}
      <View style={styles.brand}>
        <View style={styles.logo}>
          <ChefHat
            size={22}
            color="#FFFFFF"
            strokeWidth={2.5}
          />
        </View>

        <View style={styles.brandInfo}>
          <Text style={styles.brandName}>ROMS</Text>

          <Text style={styles.brandCaption}>
            KITCHEN MANAGEMENT
          </Text>
        </View>

        {onClose && (
          <Pressable
            onPress={onClose}
            style={styles.closeButton}
            accessibilityRole="button"
            accessibilityLabel="Close navigation"
          >
            <X size={20} color="#CBD5E1" />
          </Pressable>
        )}
      </View>

      <View style={styles.divider} />

      {/* SCROLLABLE MENU */}
      <ScrollView
        style={styles.menuScroll}
        contentContainerStyle={styles.menuContent}
        showsVerticalScrollIndicator={false}
      >
        <Text style={styles.sectionTitle}>
          KITCHEN OPERATIONS
        </Text>

        <View style={styles.navigationList}>
          {navigationItems.map((item) => {
            const Icon = item.icon
            const isActive = activeKey === item.key

            return (
              <Pressable
                key={item.key}
                onPress={() => onNavigate(item.key)}
                accessibilityRole="button"
                style={({ pressed }) => [
                  styles.navItem,
                  isActive && styles.navItemActive,
                  pressed && styles.navItemPressed,
                ]}
              >
                <View
                  style={[
                    styles.navIcon,
                    isActive && styles.navIconActive,
                  ]}
                >
                  <Icon
                    size={19}
                    color={isActive ? '#FFFFFF' : '#94A3B8'}
                    strokeWidth={2}
                  />
                </View>

                <Text
                  style={[
                    styles.navLabel,
                    isActive && styles.navLabelActive,
                  ]}
                  numberOfLines={1}
                >
                  {item.label}
                </Text>

                {isActive && (
                  <ChevronRight
                    size={16}
                    color="#FDBA74"
                    strokeWidth={2.5}
                  />
                )}
              </Pressable>
            )
          })}
        </View>

        {/* ADMINISTRATION */}
        <Text style={[styles.sectionTitle, styles.adminTitle]}>
          ADMINISTRATION
        </Text>

        <View style={styles.navigationList}>
          {administrationItems.map((item) => {
            const Icon = item.icon

            return (
              <View
                key={item.label}
                style={styles.lockedItem}
              >
                <View style={styles.lockedIcon}>
                  <Icon size={18} color="#64748B" />
                </View>

                <Text style={styles.lockedLabel}>
                  {item.label}
                </Text>

                <Lock size={13} color="#64748B" />
              </View>
            )
          })}
        </View>

        {/* WORKSPACE CARD */}
        <View style={styles.workspaceCard}>
          <View style={styles.workspaceIcon}>
            <ChefHat size={18} color="#FDBA74" />
          </View>

          <View style={styles.workspaceInfo}>
            <Text style={styles.workspaceTitle}>
              Kitchen Workspace
            </Text>

            <Text style={styles.workspaceDescription}>
              Manage kitchen operations
            </Text>
          </View>
        </View>
      </ScrollView>

      {/* FIXED BOTTOM PROFILE */}
      <View style={styles.bottomSection}>
        <View style={styles.profile}>
          <View style={styles.avatar}>
            <ChefHat size={20} color="#FDBA74" />
          </View>

          <View style={styles.profileInfo}>
            <Text
              style={styles.chefName}
              numberOfLines={1}
            >
              {chefName}
            </Text>

            <Text
              style={styles.chefRole}
              numberOfLines={1}
            >
              {chefRole}
            </Text>
          </View>

          <View style={styles.onlineIndicator} />
        </View>

        {/* SIGN OUT */}
        <Pressable
          onPress={handleLogout}
          disabled={loggingOut}
          accessibilityRole="button"
          accessibilityLabel="Sign out"
          style={({ pressed }) => [
            styles.logoutButton,
            pressed && styles.logoutButtonPressed,
            loggingOut && styles.logoutButtonDisabled,
          ]}
        >
          <LogOut size={18} color="#F87171" />

          <Text style={styles.logoutText}>
            {loggingOut ? 'Signing out...' : 'Sign out'}
          </Text>
        </Pressable>

        <Text style={styles.versionText}>
          ROMS Kitchen • Version 1.0.0
        </Text>
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  sidebar: {
    flex: 1,
    minHeight: 0,
    backgroundColor: '#111827',
    paddingHorizontal: 16,
    paddingTop: 20,
    paddingBottom: 14,
  },

  brand: {
    minHeight: 54,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    paddingHorizontal: 4,
    marginBottom: 18,
  },

  logo: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: '#EA580C',
    alignItems: 'center',
    justifyContent: 'center',
  },

  brandInfo: {
    flex: 1,
    minWidth: 0,
  },

  brandName: {
    color: '#FFFFFF',
    fontSize: 21,
    fontWeight: '900',
    letterSpacing: 0.5,
  },

  brandCaption: {
    color: '#9CA3AF',
    fontSize: 8,
    fontWeight: '800',
    letterSpacing: 1.1,
    marginTop: 3,
  },

  closeButton: {
    width: 35,
    height: 35,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#1F2937',
  },

  divider: {
    height: 1,
    backgroundColor: '#293548',
    marginBottom: 22,
  },

  menuScroll: {
    flex: 1,
    minHeight: 0,
  },

  menuContent: {
    paddingBottom: 20,
  },

  sectionTitle: {
    color: '#64748B',
    fontSize: 9,
    fontWeight: '900',
    letterSpacing: 1.2,
    marginHorizontal: 9,
    marginBottom: 12,
  },

  navigationList: {
    gap: 5,
  },

  navItem: {
    minHeight: 46,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    paddingHorizontal: 10,
    borderRadius: 11,
    backgroundColor: 'transparent',
  },

  navItemActive: {
    backgroundColor: '#EA580C',
  },

  navItemPressed: {
    opacity: 0.75,
  },

  navIcon: {
    width: 31,
    height: 31,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },

  navIconActive: {
    backgroundColor: 'rgba(255,255,255,0.16)',
  },

  navLabel: {
    flex: 1,
    minWidth: 0,
    color: '#CBD5E1',
    fontSize: 12,
    fontWeight: '600',
  },

  navLabelActive: {
    color: '#FFFFFF',
    fontWeight: '800',
  },

  adminTitle: {
    marginTop: 28,
    marginBottom: 11,
  },

  lockedItem: {
    minHeight: 43,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 9,
  },

  lockedIcon: {
    width: 31,
    alignItems: 'center',
  },

  lockedLabel: {
    flex: 1,
    minWidth: 0,
    color: '#64748B',
    fontSize: 11,
    fontWeight: '600',
  },

  workspaceCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 11,
    marginTop: 26,
    borderRadius: 12,
    backgroundColor: '#1F2937',
    borderWidth: 1,
    borderColor: '#374151',
  },

  workspaceIcon: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: '#431407',
    alignItems: 'center',
    justifyContent: 'center',
  },

  workspaceInfo: {
    flex: 1,
    minWidth: 0,
  },

  workspaceTitle: {
    color: '#F8FAFC',
    fontSize: 10,
    fontWeight: '800',
  },

  workspaceDescription: {
    color: '#9CA3AF',
    fontSize: 9,
    marginTop: 4,
  },

  bottomSection: {
    flexShrink: 0,
    borderTopWidth: 1,
    borderTopColor: '#293548',
    paddingTop: 14,
    marginTop: 10,
  },

  profile: {
    minHeight: 45,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 13,
  },

  avatar: {
    width: 39,
    height: 39,
    borderRadius: 12,
    backgroundColor: '#431407',
    alignItems: 'center',
    justifyContent: 'center',
  },

  profileInfo: {
    flex: 1,
    minWidth: 0,
  },

  chefName: {
    color: '#F8FAFC',
    fontSize: 12,
    fontWeight: '800',
  },

  chefRole: {
    color: '#9CA3AF',
    fontSize: 10,
    marginTop: 4,
  },

  onlineIndicator: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#22C55E',
  },

  logoutButton: {
    minHeight: 43,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    paddingHorizontal: 11,
    borderRadius: 10,
    backgroundColor: '#3B1D25',
  },

  logoutButtonPressed: {
    backgroundColor: '#54232D',
  },

  logoutButtonDisabled: {
    opacity: 0.6,
  },

  logoutText: {
    color: '#FCA5A5',
    fontSize: 12,
    fontWeight: '800',
  },

  versionText: {
    color: '#64748B',
    fontSize: 9,
    textAlign: 'center',
    marginTop: 12,
  },
})
