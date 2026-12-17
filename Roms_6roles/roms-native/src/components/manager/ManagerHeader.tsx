
import React, { useEffect, useState } from 'react'
import {
  View,
  Text,
  Pressable,
  StyleSheet,
  useWindowDimensions,
} from 'react-native'

import {
  Bell,
  Menu,
  Search,
  Globe,
  Clock,
  LogOut,
} from 'lucide-react-native'

import { useManagerLocale } from '@/contexts/ManagerLocaleContext'

interface Props {
  title?: string
  subtitle?: string
  userName?: string
  userRole?: string
  notificationCount?: number
  showMenuButton?: boolean
  onMenuPress?: () => void
  onSearchPress?: () => void
  onNotificationPress?: () => void
  onLogoutPress?: () => void
}

export default function ManagerHeader({
  userName = 'Manager',
  userRole = 'Manager',
  notificationCount = 0,
  showMenuButton = true,
  onMenuPress,
  onSearchPress,
  onNotificationPress,
  onLogoutPress,
}: Props) {
  const { width } = useWindowDimensions()

  const isMobile = width < 600
  const isVerySmall = width < 380

  const { isEn, toggleLocale } = useManagerLocale()

  const [currentTime, setCurrentTime] = useState(new Date())

  useEffect(() => {
    const updateTime = () => {
      setCurrentTime(new Date())
    }

    updateTime()

    const timer = setInterval(updateTime, 60 * 1000)

    return () => clearInterval(timer)
  }, [])

  const dateText = new Intl.DateTimeFormat(
    isEn ? 'en-US' : 'vi-VN',
    {
      weekday: 'long',
      day: '2-digit',
      month: 'long',
      year: 'numeric',
    },
  ).format(currentTime)

  const timeText = new Intl.DateTimeFormat(
    isEn ? 'en-US' : 'vi-VN',
    {
      hour: '2-digit',
      minute: '2-digit',
      hour12: isEn,
    },
  ).format(currentTime)

  const initial =
    userName.trim().charAt(0).toUpperCase() || 'M'

  return (
    <View style={styles.container}>
      {/* LEFT: MENU + DATE/TIME */}
      <View style={styles.left}>
        {showMenuButton ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={isEn ? 'Open menu' : 'Mở menu'}
            onPress={onMenuPress}
            style={({ pressed }) => [
              styles.iconButton,
              pressed && styles.iconButtonPressed,
            ]}
          >
            <Menu size={20} color="#F9FAFB" />
          </Pressable>
        ) : null}

        <View style={styles.heading}>
          <View style={styles.dateRow}>
            {!isMobile ? (
              <Clock
                size={14}
                color="#FB923C"
                style={styles.clockIcon}
              />
            ) : null}

            <Text
              numberOfLines={1}
              ellipsizeMode="tail"
              style={styles.dateText}
            >
              {dateText}
            </Text>
          </View>

          <Text numberOfLines={1} style={styles.timeText}>
            {timeText}
          </Text>
        </View>
      </View>

      {/* RIGHT: LANGUAGE + ACTIONS + LOGOUT + USER */}
      <View style={styles.right}>
        {/* LANGUAGE */}
        <Pressable
          onPress={toggleLocale}
          style={({ pressed }) => [
            styles.languageButton,
            pressed && styles.languageButtonPressed,
          ]}
          accessibilityRole="button"
          accessibilityLabel={
            isEn ? 'Switch to Vietnamese' : 'Chuyển sang tiếng Anh'
          }
        >
          <Globe size={14} color="#FB923C" />

          <Text style={styles.languageText}>
            {isEn
              ? isMobile
                ? 'EN'
                : 'EN (English)'
              : isMobile
                ? 'VI'
                : 'VI (Tiếng Việt)'}
          </Text>
        </Pressable>

        {/* SEARCH */}
        {onSearchPress ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={isEn ? 'Search' : 'Tìm kiếm'}
            onPress={onSearchPress}
            style={({ pressed }) => [
              styles.iconButton,
              pressed && styles.iconButtonPressed,
            ]}
          >
            <Search size={17} color="#D1D5DB" />
          </Pressable>
        ) : null}

        {/* NOTIFICATIONS */}
        {onNotificationPress ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={isEn ? 'Notifications' : 'Thông báo'}
            onPress={onNotificationPress}
            style={({ pressed }) => [
              styles.iconButton,
              pressed && styles.iconButtonPressed,
            ]}
          >
            <Bell size={17} color="#D1D5DB" />

            {notificationCount > 0 ? (
              <View style={styles.notificationBadge}>
                <Text style={styles.notificationBadgeText}>
                  {notificationCount > 9
                    ? '9+'
                    : notificationCount}
                </Text>
              </View>
            ) : null}
          </Pressable>
        ) : null}

        {/* LOGOUT */}
        {onLogoutPress ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={isEn ? 'Log out' : 'Đăng xuất'}
            onPress={onLogoutPress}
            style={({ pressed }) => [
              styles.logoutButton,
              pressed && styles.logoutButtonPressed,
            ]}
          >
            <LogOut size={17} color="#FCA5A5" />

            {!isMobile ? (
              <Text style={styles.logoutText}>
                {isEn ? 'Log out' : 'Đăng xuất'}
              </Text>
            ) : null}
          </Pressable>
        ) : null}

        {/* USER */}
        {!isVerySmall ? (
          <View style={styles.userInfo}>
            <View style={styles.avatar}>
              <Text style={styles.avatarText}>
                {initial}
              </Text>
            </View>

            {!isMobile ? (
              <View style={styles.userText}>
                <Text
                  numberOfLines={1}
                  style={styles.userName}
                >
                  {userName}
                </Text>

                <Text
                  numberOfLines={1}
                  style={styles.userRole}
                >
                  {userRole}
                </Text>
              </View>
            ) : null}
          </View>
        ) : null}
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  container: {
    minHeight: 68,
    backgroundColor: '#111827',
    borderBottomWidth: 1,
    borderBottomColor: '#1F2937',
    paddingHorizontal: 20,
    paddingVertical: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    zIndex: 2,
  },

  left: {
    flex: 1,
    minWidth: 0,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },

  heading: {
    flex: 1,
    minWidth: 0,
    justifyContent: 'center',
  },

  dateRow: {
    flexDirection: 'row',
    alignItems: 'center',
    minWidth: 0,
    gap: 7,
  },

  clockIcon: {
    flexShrink: 0,
  },

  dateText: {
    flex: 1,
    minWidth: 0,
    color: '#D1D5DB',
    fontSize: 11,
    fontWeight: '600',
    textTransform: 'capitalize',
  },

  timeText: {
    color: '#F9FAFB',
    fontSize: 15,
    fontWeight: '800',
    marginTop: 3,
    letterSpacing: 0.3,
  },

  right: {
    flexShrink: 0,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },

  iconButton: {
    width: 36,
    height: 36,
    flexShrink: 0,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#1F2937',
    borderWidth: 1,
    borderColor: '#374151',
  },

  iconButtonPressed: {
    backgroundColor: '#374151',
  },

  languageButton: {
    minHeight: 36,
    flexShrink: 0,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingHorizontal: 10,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#374151',
    backgroundColor: '#1F2937',
  },

  languageButtonPressed: {
    backgroundColor: '#374151',
  },

  languageText: {
    color: '#E5E7EB',
    fontSize: 10,
    fontWeight: '800',
  },

  notificationBadge: {
    position: 'absolute',
    top: 2,
    right: 2,
    minWidth: 16,
    height: 16,
    borderRadius: 9,
    backgroundColor: '#F97316',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 3,
  },

  notificationBadgeText: {
    color: '#FFFFFF',
    fontSize: 9,
    fontWeight: '800',
  },

  logoutButton: {
    minHeight: 36,
    flexShrink: 0,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    paddingHorizontal: 10,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: 'rgba(248, 113, 113, 0.28)',
    backgroundColor: 'rgba(127, 29, 29, 0.18)',
  },

  logoutButtonPressed: {
    backgroundColor: 'rgba(127, 29, 29, 0.38)',
  },

  logoutText: {
    color: '#FCA5A5',
    fontSize: 10,
    fontWeight: '800',
  },

  userInfo: {
    flexShrink: 0,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginLeft: 2,
    paddingLeft: 9,
    borderLeftWidth: 1,
    borderLeftColor: '#374151',
  },

  avatar: {
    width: 34,
    height: 34,
    flexShrink: 0,
    borderRadius: 17,
    backgroundColor: '#EA580C',
    alignItems: 'center',
    justifyContent: 'center',
  },

  avatarText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '800',
  },

  userText: {
    maxWidth: 120,
    minWidth: 0,
  },

  userName: {
    color: '#F9FAFB',
    fontSize: 11,
    fontWeight: '800',
  },

  userRole: {
    color: '#9CA3AF',
    fontSize: 9,
    marginTop: 2,
  },
})
