
import React, { useState } from 'react'
import {
  Alert,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native'

import {
  ChefHat,
  Menu,
  X,
} from 'lucide-react-native'

import { useNavigation } from '@react-navigation/native'

import ChefSidebar from '@/components/kitchen/ChefSidebar'
import { useAuth } from '@/hooks/useAuth'

interface Props {
  children: React.ReactNode
  activeKey?: string
  chefName?: string
  chefRole?: string
}

const KITCHEN_ROUTES: Record<string, string> = {
  dashboard: 'KitchenDashboard',
  queue: 'KitchenQueue',
  menu: 'ChefMenuManagement',
  inventory: 'KitchenInventory',
  analytics: 'ChefAIAnalytics',
}

export default function KitchenLayout({
  children,
  activeKey = 'dashboard',
  chefName = 'Chef One',
  chefRole = 'Executive Chef',
}: Props) {
  const { width } = useWindowDimensions()
  const navigation = useNavigation<any>()
  const { logout } = useAuth()

  const [drawerVisible, setDrawerVisible] = useState(false)
  const [loggingOut, setLoggingOut] = useState(false)

  const isDesktop = width >= 900

  const handleNavigate = (key: string) => {
    const routeName = KITCHEN_ROUTES[key]

    setDrawerVisible(false)

    if (!routeName || key === activeKey) {
      return
    }

    navigation.navigate(routeName)
  }

  const handleLogout = () => {
    if (loggingOut) {
      return
    }

    Alert.alert(
      'Confirm sign out',
      'Are you sure you want to sign out of your Chef account?',
      [
        {
          text: 'Cancel',
          style: 'cancel',
        },
        {
          text: 'Sign out',
          style: 'destructive',
          onPress: async () => {
            try {
              setLoggingOut(true)
              setDrawerVisible(false)

              await logout()
            } catch (error) {
              console.error('Chef logout error:', error)

              Alert.alert(
                'Sign out failed',
                'Please try again.',
              )
            } finally {
              setLoggingOut(false)
            }
          },
        },
      ],
    )
  }

  const sidebarProps = {
    activeKey,
    chefName,
    chefRole,
    onNavigate: handleNavigate,
    onLogoutPress: handleLogout,
  }

  return (
    <View style={styles.root}>
      {/* DESKTOP SIDEBAR */}
      {isDesktop && (
        <View style={styles.desktopSidebar}>
          <ChefSidebar {...sidebarProps} />
        </View>
      )}

      {/* MOBILE / TABLET DRAWER */}
      {!isDesktop && (
        <Modal
          visible={drawerVisible}
          transparent
          animationType="fade"
          statusBarTranslucent
          onRequestClose={() => setDrawerVisible(false)}
        >
          <View style={styles.drawerLayer}>
            <Pressable
              style={styles.drawerBackdrop}
              onPress={() => setDrawerVisible(false)}
            />

            <View
              style={[
                styles.mobileDrawer,
                { width: Math.min(300, width * 0.86) },
              ]}
            >
              <ChefSidebar
                {...sidebarProps}
                onClose={() => setDrawerVisible(false)}
              />
            </View>
          </View>
        </Modal>
      )}

      {/* MAIN CONTENT */}
      <View style={styles.main}>
        {/* MOBILE TOOLBAR */}
        {!isDesktop && (
          <View style={styles.mobileToolbar}>
            <Pressable
              onPress={() => setDrawerVisible(true)}
              style={styles.menuButton}
              accessibilityRole="button"
              accessibilityLabel="Open navigation menu"
            >
              <Menu size={22} color="#111827" />
            </Pressable>

            <View style={styles.mobileBrand}>
              <View style={styles.mobileBrandIcon}>
                <ChefHat size={17} color="#FFFFFF" />
              </View>

              <View>
                <Text style={styles.mobileBrandName}>
                  ROMS Kitchen
                </Text>

                <Text style={styles.mobileBrandCaption}>
                  CHEF WORKSPACE
                </Text>
              </View>
            </View>

            <View style={styles.toolbarSpacer} />
          </View>
        )}

        {/* SCREEN CONTENT */}
        <View style={styles.content}>
          {children}
        </View>
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    width: '100%',
    flexDirection: 'row',
    backgroundColor: '#F8FAFC',
  },

  desktopSidebar: {
    width: 256,
    height: '100%',
    backgroundColor: '#111827',
    borderRightWidth: 1,
    borderRightColor: '#293548',
  },

  main: {
    flex: 1,
    minWidth: 0,
    minHeight: 0,
    backgroundColor: '#F8FAFC',
  },

  content: {
    flex: 1,
    minWidth: 0,
    minHeight: 0,
    backgroundColor: '#F8FAFC',
  },

  /* MOBILE TOOLBAR */

  mobileToolbar: {
    minHeight: 60,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 15,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
  },

  menuButton: {
    width: 39,
    height: 39,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F1F5F9',
  },

  mobileBrand: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
  },

  mobileBrandIcon: {
    width: 32,
    height: 32,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#EA580C',
  },

  mobileBrandName: {
    color: '#111827',
    fontSize: 13,
    fontWeight: '900',
  },

  mobileBrandCaption: {
    color: '#94A3B8',
    fontSize: 8,
    fontWeight: '800',
    letterSpacing: 0.8,
    marginTop: 2,
  },

  toolbarSpacer: {
    flex: 1,
  },

  /* MOBILE DRAWER */

  drawerLayer: {
    flex: 1,
    flexDirection: 'row',
    backgroundColor: 'transparent',
  },

  drawerBackdrop: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(15, 23, 42, 0.55)',
  },

  mobileDrawer: {
    height: '100%',
    backgroundColor: '#111827',
    elevation: 18,
    shadowColor: '#000000',
    shadowOffset: {
      width: 5,
      height: 0,
    },
    shadowOpacity: 0.22,
    shadowRadius: 14,
  },
})
