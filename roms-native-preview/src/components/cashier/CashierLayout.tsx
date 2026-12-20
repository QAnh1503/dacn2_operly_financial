
import React, { ReactNode, useState } from 'react'
import {
  Modal,
  Pressable,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native'

import { Menu, X } from 'lucide-react-native'

import CashierSidebar from '@/components/cashier/CashierSidebar'
import { useCashierLocale } from '@/contexts/CashierLocaleContext'

interface Props {
  activeKey: string
  onNavigate: (key: string) => void
  children: ReactNode
}

export default function CashierLayout({
  activeKey,
  onNavigate,
  children,
}: Props) {
  const { width } = useWindowDimensions()
  const { t } = useCashierLocale()

  const [drawerVisible, setDrawerVisible] = useState(false)

  const isDesktop = width >= 900

  const handleNavigate = (key: string) => {
    onNavigate(key)
    setDrawerVisible(false)
  }

  return (
    <View style={styles.container}>
      {/* DESKTOP SIDEBAR */}

      {isDesktop && (
        <View style={styles.desktopSidebar}>
          <CashierSidebar
            activeKey={activeKey}
            onNavigate={handleNavigate}
          />
        </View>
      )}

      {/* MAIN CONTENT */}

      <View style={styles.main}>
        {!isDesktop && (
          <View style={styles.mobileHeader}>
            <Pressable
              onPress={() => setDrawerVisible(true)}
              style={styles.menuButton}
              accessibilityRole="button"
              accessibilityLabel={t('Mở menu', 'Open menu')}
            >
              <Menu size={21} color="#FFFFFF" />
            </Pressable>

            <View style={styles.mobileBrand}>
              <Text style={styles.mobileBrandName}>ROMS</Text>
              <Text style={styles.mobileBrandSubtitle}>
                {t('HỆ THỐNG THU NGÂN', 'CASHIER WORKSPACE')}
              </Text>
            </View>
          </View>
        )}

        <View style={styles.content}>
          {children}
        </View>
      </View>

      {/* MOBILE / TABLET DRAWER */}

      {!isDesktop && (
        <Modal
          visible={drawerVisible}
          transparent
          animationType="fade"
          statusBarTranslucent
          onRequestClose={() => setDrawerVisible(false)}
        >
          <View style={styles.drawerOverlay}>
            <Pressable
              style={styles.drawerBackdrop}
              onPress={() => setDrawerVisible(false)}
            />

            <View style={styles.drawer}>
              <CashierSidebar
                activeKey={activeKey}
                onNavigate={handleNavigate}
                onClose={() => setDrawerVisible(false)}
                showCloseButton
              />
            </View>
          </View>
        </Modal>
      )}
    </View>
  )
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    flexDirection: 'row',
    backgroundColor: '#F8FAFC',
    minHeight: 0,
  },

  desktopSidebar: {
    width: 260,
    height: '100%',
    backgroundColor: '#111827',
  },

  main: {
    flex: 1,
    minWidth: 0,
    minHeight: 0,
    backgroundColor: '#F8FAFC',
  },

  content: {
    flex: 1,
    minHeight: 0,
    backgroundColor: '#F8FAFC',
  },

  mobileHeader: {
    height: 64,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 18,
    gap: 13,
    backgroundColor: '#111827',
    borderBottomWidth: 1,
    borderBottomColor: '#273449',
  },

  menuButton: {
    width: 38,
    height: 38,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFFFFF14',
  },

  mobileBrand: {
    gap: 3,
  },

  mobileBrandName: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '900',
    letterSpacing: 0.5,
  },

  mobileBrandSubtitle: {
    color: '#94A3B8',
    fontSize: 9,
    fontWeight: '700',
    letterSpacing: 0.7,
  },

  drawerOverlay: {
    flex: 1,
    flexDirection: 'row',
    backgroundColor: '#00000080',
  },

  drawerBackdrop: {
    ...StyleSheet.absoluteFill,
  },

  drawer: {
    width: 280,
    maxWidth: '85%',
    height: '100%',
    backgroundColor: '#111827',
  },
})
