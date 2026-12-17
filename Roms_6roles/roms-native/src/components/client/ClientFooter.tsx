
import React from 'react'
import {
  Linking,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native'

import {
  ChefHat,
  MapPin,
  Phone,
  Mail,
  ChevronRight,
} from 'lucide-react-native'

import { useClientLocale } from '@/contexts/ClientLocaleContext'
import { ROUTES } from '@/constants/routes'

interface ClientFooterProps {
  navigation: any
}

const COLORS = {
  orange: '#F97316',
  black: '#111111',
  dark: '#1F1F1F',
  white: '#FFFFFF',
  text: '#D1D5DB',
  muted: '#9CA3AF',
  border: '#292929',
}

export default function ClientFooter({
  navigation,
}: ClientFooterProps) {
  const { width } = useWindowDimensions()
  const { t } = useClientLocale()

  const isMobile = width < 768

  const navigateToMenu = () => {
    navigation.navigate(ROUTES.CLIENT.MENU)
  }

  const openSocialLink = async (url: string) => {
    try {
      const supported = await Linking.canOpenURL(url)

      if (supported) {
        await Linking.openURL(url)
      }
    } catch (error) {
      console.error('Cannot open social link:', error)
    }
  }

  const menuItems = [
    {
      label: t('Món khai vị', 'Appetizers'),
      category: 'appetizers',
    },
    {
      label: t('Món chính', 'Main course'),
      category: 'main-course',
    },
    {
      label: t('Tráng miệng', 'Dessert'),
      category: 'dessert',
    },
    {
      label: t('Đồ uống', 'Drinks'),
      category: 'drink',
    },
  ]


  return (
    <View style={styles.container}>
      <View
        style={[
          styles.content,
          isMobile && styles.mobileContent,
        ]}
      >
        {/* COLUMN 1: BRAND */}
        <View style={styles.column}>
          <View style={styles.brand}>
            <View style={styles.logoIcon}>
              <ChefHat
                size={38}
                color={COLORS.orange}
                strokeWidth={2}
              />
            </View>

            <View>
              <Text style={styles.logoText}>ROMS</Text>

              <Text style={styles.logoSubText}>
                RESTAURANT
              </Text>
            </View>
          </View>

          <Text style={styles.description}>
            {t(
              'Nhà hàng ấm cúng phục vụ những món ăn ngon như ở nhà. Tận hưởng dịch vụ thân thiện và không gian chào đón gần gũi.',
              'A cozy restaurant serving delicious homemade dishes. Enjoy friendly service and a warm, welcoming atmosphere.',
            )}
          </Text>


        </View>

        {/* COLUMN 2: OUR MENUS */}
        <View style={styles.column}>
          <Text style={styles.sectionTitle}>
            {t('Thực đơn', 'Our Menus')}
          </Text>

          <View style={styles.titleUnderline} />

          <View style={styles.menuList}>
            {menuItems.map((item) => (
              <Pressable
                key={item.category}
                style={({ pressed }) => [
                  styles.menuItem,
                  pressed && styles.pressedButton,
                ]}
                onPress={navigateToMenu}
              >
                <ChevronRight
                  size={15}
                  color={COLORS.orange}
                />

                <Text style={styles.menuText}>
                  {item.label}
                </Text>
              </Pressable>
            ))}
          </View>
        </View>

        {/* COLUMN 3: OPENING HOURS */}
        <View style={styles.column}>
          <Text style={styles.sectionTitle}>
            {t('Giờ mở cửa', 'Opening Hours')}
          </Text>

          <View style={styles.titleUnderline} />

          <View style={styles.hoursList}>
            <View>
              <Text style={styles.dayText}>
                {t('Thứ Hai - Thứ Sáu', 'Monday - Friday')}
              </Text>

              <Text style={styles.timeText}>
                08:00 AM - 10:00 PM
              </Text>
            </View>

            <View>
              <Text style={styles.dayText}>
                {t('Thứ Bảy - Chủ Nhật', 'Saturday - Sunday')}
              </Text>

              <Text style={styles.timeText}>
                07:00 AM - 11:00 PM
              </Text>
            </View>

            <Text style={styles.openEveryday}>
              {t(
                'Chúng tôi mở cửa mỗi ngày!',
                'We are Open Everyday!',
              )}
            </Text>
          </View>
        </View>

        {/* COLUMN 4: CONTACT */}
        <View style={styles.column}>
          <Text style={styles.sectionTitle}>
            {t('Liên hệ', 'Contact Us')}
          </Text>

          <View style={styles.titleUnderline} />

          <View style={styles.contactList}>
            <Pressable
              style={styles.contactItem}
              onPress={() => Linking.openURL('tel:0123456789')}
            >
              <View style={styles.contactIcon}>
                <Phone
                  size={15}
                  color={COLORS.black}
                />
              </View>

              <Text style={styles.contactText}>
                0123456789
              </Text>
            </Pressable>

            <Pressable
              style={styles.contactItem}
              onPress={() =>
                Linking.openURL('mailto:roms470@gmail.com')
              }
            >
              <View style={styles.contactIcon}>
                <Mail
                  size={15}
                  color={COLORS.black}
                />
              </View>

              <Text style={styles.contactText}>
                roms470@gmail.com
              </Text>
            </Pressable>

            <View style={styles.contactItem}>
              <View style={styles.contactIcon}>
                <MapPin
                  size={16}
                  color={COLORS.black}
                />
              </View>

              <Text style={styles.contactText}>
                470 VKU, Da Nang
              </Text>
            </View>
          </View>
        </View>
      </View>

      {/* COPYRIGHT */}
      <View style={styles.bottomSection}>
        <Text style={styles.copyright}>
          © {new Date().getFullYear()} ROMS Restaurant.
          {' '}
          {t('Bảo lưu mọi quyền.', 'All rights reserved.')}
        </Text>
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: COLORS.black,
    paddingTop: 42,
    paddingHorizontal: 24,
    paddingBottom: 18,
    overflow: 'hidden',
  },

  content: {
    width: '100%',
    maxWidth: 1280,
    alignSelf: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 30,
  },

  mobileContent: {
    flexDirection: 'column',
    gap: 34,
  },

  column: {
    flex: 1,
    minWidth: 0,
  },

  // BRAND
  brand: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 18,
  },

  logoIcon: {
    width: 48,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },

  logoText: {
    color: COLORS.orange,
    fontSize: 26,
    fontWeight: '900',
    letterSpacing: 1,
  },

  logoSubText: {
    color: COLORS.white,
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 2.5,
    marginTop: 2,
  },

  description: {
    color: COLORS.muted,
    fontSize: 13,
    lineHeight: 22,
    maxWidth: 300,
  },

  // SOCIAL
  socialContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginTop: 22,
  },

  socialButton: {
    width: 38,
    height: 38,
    borderRadius: 22,
    backgroundColor: '#292929',
    alignItems: 'center',
    justifyContent: 'center',
  },

  pressedButton: {
    opacity: 0.65,
  },

  // SECTION TITLES
  sectionTitle: {
    color: COLORS.orange,
    fontSize: 17,
    fontWeight: '800',
    marginBottom: 8,
  },

  titleUnderline: {
    width: 48,
    height: 2,
    backgroundColor: COLORS.orange,
    marginBottom: 20,
  },

  // MENU
  menuList: {
    gap: 15,
  },

  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    minHeight: 22,
  },

  menuText: {
    color: COLORS.text,
    fontSize: 13,
    fontWeight: '500',
  },

  // OPENING HOURS
  hoursList: {
    gap: 17,
  },

  dayText: {
    color: COLORS.white,
    fontSize: 13,
    fontWeight: '700',
    marginBottom: 5,
  },

  timeText: {
    color: COLORS.muted,
    fontSize: 13,
  },

  openEveryday: {
    color: COLORS.orange,
    fontSize: 14,
    fontWeight: '700',
    fontStyle: 'italic',
  },

  // CONTACT
  contactList: {
    gap: 17,
  },

  contactItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    minHeight: 34,
  },

  contactIcon: {
    width: 34,
    height: 34,
    borderRadius: 20,
    backgroundColor: COLORS.orange,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },

  contactText: {
    flex: 1,
    color: COLORS.text,
    fontSize: 13,
    lineHeight: 19,
  },

  // COPYRIGHT
  bottomSection: {
    maxWidth: 1280,
    width: '100%',
    alignSelf: 'center',
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    marginTop: 38,
    paddingTop: 18,
    alignItems: 'center',
  },

  copyright: {
    color: COLORS.muted,
    fontSize: 11,
    textAlign: 'center',
    lineHeight: 18,
  },
})
