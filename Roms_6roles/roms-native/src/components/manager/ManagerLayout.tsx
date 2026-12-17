
import React, { useCallback, useState } from 'react'
import {
  View,
  Pressable,
  StyleSheet,
  useWindowDimensions,
} from 'react-native'

import { useNavigation } from '@react-navigation/native'

import ManagerSidebar from '@/components/manager/ManagerSidebar'
import ManagerHeader from '@/components/manager/ManagerHeader'
import { useAuth } from '@/hooks/useAuth'
import { ROUTES } from '@/constants/routes'

interface Props {
  activeKey: string
  children: React.ReactNode
  title?: string
  subtitle?: string
  userName?: string
  userRole?: string
  notificationCount?: number
  onSearchPress?: () => void
  onNotificationPress?: () => void
  onSupportPress?: () => void
}

const ROUTE_MAP: Record<string, string> = {
  overview: ROUTES.MANAGER.OVERVIEW,
  'floor-map': ROUTES.MANAGER.FLOOR_MAP,
  menu: ROUTES.MANAGER.MENU,
  orders: ROUTES.MANAGER.ORDERS,
  hr: ROUTES.MANAGER.HR,
  employees: ROUTES.MANAGER.EMPLOYEE_RECORDS,
  attendance: ROUTES.MANAGER.ATTENDANCE,
  'leave-requests': ROUTES.MANAGER.LEAVE_REQUESTS,
  schedule: ROUTES.MANAGER.SCHEDULING,
  inventory: ROUTES.MANAGER.INVENTORY,
  suppliers: ROUTES.MANAGER.SUPPLIERS,
  promotions: ROUTES.MANAGER.PROMOTIONS,
  analytics: ROUTES.MANAGER.ANALYTICS,
  'audit-logs': ROUTES.MANAGER.AUDIT_LOGS,
}

export default function ManagerLayout({
  activeKey,
  children,
  userName = 'Manager',
  userRole = 'Manager',
  notificationCount = 0,
  onSearchPress,
  onNotificationPress,
  onSupportPress,
}: Props) {
  const navigation = useNavigation()
  const { width } = useWindowDimensions()

  // Authentication
  const { logout } = useAuth()

  const isDesktop = width >= 900

  const desktopSidebarWidth = 256
  const drawerWidth = Math.min(300, width * 0.86)

  const [drawerVisible, setDrawerVisible] = useState(false)

  // NAVIGATION
  const handleNavigate = useCallback(
    (key: string) => {
      const route = ROUTE_MAP[key]

      if (!route) {
        return
      }

      navigation.navigate(route as never)
      setDrawerVisible(false)
    },
    [navigation],
  )

  // CLOSE DRAWER
  const handleCloseDrawer = useCallback(() => {
    setDrawerVisible(false)
  }, [])

  // LOGOUT
  const handleLogout = useCallback(async () => {
    try {
      setDrawerVisible(false)

      // Call logout from useAuth
      await logout()
    } catch (error) {
      console.error('Manager logout error:', error)
    }
  }, [logout])

  // SHARED SIDEBAR PROPS
  const sidebarProps = {
    activeKey,
    onNavigate: handleNavigate,
    onSupportPress,
    userName,
    userRole,
    onLogoutPress: handleLogout,
  }

  return (
    <View style={styles.root}>
      {/* DESKTOP SIDEBAR */}
      {isDesktop ? (
        <ManagerSidebar
          {...sidebarProps}
          width={desktopSidebarWidth}
        />
      ) : null}

      {/* MAIN CONTENT */}
      <View style={styles.main}>
        <ManagerHeader
          userName={userName}
          userRole={userRole}
          notificationCount={notificationCount}
          showMenuButton={!isDesktop}
          onMenuPress={() => setDrawerVisible(true)}
          onSearchPress={onSearchPress}
          onNotificationPress={onNotificationPress}
          onLogoutPress={handleLogout}
        />

        <View style={styles.pageContent}>
          {children}
        </View>
      </View>

      {/* MOBILE / TABLET DRAWER */}
      {!isDesktop && drawerVisible ? (
        <View style={styles.drawerLayer}>
          <Pressable
            style={styles.drawerBackdrop}
            onPress={handleCloseDrawer}
            accessibilityRole="button"
            accessibilityLabel="Close navigation"
          />

          <View
            style={[
              styles.drawer,
              {
                width: drawerWidth,
              },
            ]}
          >
            <ManagerSidebar
              {...sidebarProps}
              width={drawerWidth}
              onClose={handleCloseDrawer}
            />
          </View>
        </View>
      ) : null}
    </View>
  )
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    flexDirection: 'row',
    backgroundColor: '#FFFFFF',
    minWidth: 0,
    minHeight: 0,
    position: 'relative',
    overflow: 'hidden',
  },

  main: {
    flex: 1,
    minWidth: 0,
    minHeight: 0,
    backgroundColor: '#FFFFFF',
  },

  pageContent: {
    flex: 1,
    minWidth: 0,
    minHeight: 0,
    backgroundColor: '#FFFFFF',
  },

  drawerLayer: {
    ...StyleSheet.absoluteFill,
    zIndex: 100,
    elevation: 20,
  },

  drawerBackdrop: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(15, 23, 42, 0.55)',
  },

  drawer: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    backgroundColor: '#111827',
    elevation: 12,
    overflow: 'hidden',
  },
})
