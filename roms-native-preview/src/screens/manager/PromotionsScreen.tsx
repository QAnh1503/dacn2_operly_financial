// 
import React from 'react'
import {
  Gift,
  HeartHandshake,
  Sparkles,
  TicketPercent,
} from 'lucide-react-native'
import {
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native'

import ManagerLayout from '@/components/manager/ManagerLayout'
import ManagerPageHeading from '@/components/manager/ManagerPageHeading'
import { useManagerLocale } from '@/contexts/ManagerLocaleContext'

export default function PromotionsScreen() {
  const { t } = useManagerLocale()
  const { width } = useWindowDimensions()
  const isCompact = width < 600

  return (
    <ManagerLayout
      activeKey="promotions"
      title={t('Khuyến mãi & Loyalty', 'Promotions & Loyalty')}
      subtitle={t(
        'Quản lý chương trình ưu đãi và khách hàng thân thiết',
        'Manage promotional campaigns and customer loyalty',
      )}
    >
      <View style={styles.screen}>
        <View style={[styles.content, isCompact && styles.contentCompact]}>
          <ManagerPageHeading
            eyebrow={t('MARKETING & CUSTOMER RETENTION', 'MARKETING & CUSTOMER RETENTION')}
            title={t('Khuyến mãi & Loyalty', 'Promotions & Loyalty')}
            description={t(
              'Theo dõi và quản lý các chương trình ưu đãi, voucher và hoạt động chăm sóc khách hàng thân thiết.',
              'Manage promotions, vouchers, and customer loyalty initiatives in one place.',
            )}
          />

          <View style={styles.heroCard}>
            <View style={styles.heroIcon}>
              <Gift size={25} color="#EA580C" />
            </View>
            <View style={styles.heroContent}>
              <Text style={styles.heroEyebrow}>
                {t('KHÔNG GIAN QUẢN LÝ CHƯƠNG TRÌNH', 'CAMPAIGN MANAGEMENT')}
              </Text>
              <Text style={styles.heroTitle}>
                {t('Tạo trải nghiệm ưu đãi đáng nhớ', 'Create meaningful customer rewards')}
              </Text>
              <Text style={styles.heroDescription}>
                {t(
                  'Trang quản lý khuyến mãi và Loyalty đang được hoàn thiện. Các công cụ quản lý chiến dịch, mã giảm giá và điểm thưởng sẽ được bổ sung tại đây.',
                  'The promotions and loyalty workspace is being prepared. Campaigns, discount codes, and rewards management will be available here.',
                )}
              </Text>
              <View style={styles.statusPill}>
                <Sparkles size={13} color="#C2410C" />
                <Text style={styles.statusText}>
                  {t('Đang phát triển', 'Coming soon')}
                </Text>
              </View>
            </View>
            <View style={styles.decorativeIcon}>
              <TicketPercent size={72} color="#FDBA74" />
            </View>
          </View>

          <View style={styles.featureGrid}>
            <View style={styles.featureCard}>
              <View style={[styles.featureIcon, styles.featureIconOrange]}>
                <TicketPercent size={19} color="#EA580C" />
              </View>
              <Text style={styles.featureTitle}>
                {t('Quản lý voucher', 'Voucher management')}
              </Text>
              <Text style={styles.featureDescription}>
                {t(
                  'Tạo và theo dõi mã ưu đãi dành cho khách hàng.',
                  'Create and track customer discount codes.',
                )}
              </Text>
              <Text style={styles.featureStatus}>{t('Sắp ra mắt', 'Coming soon')}</Text>
            </View>

            <View style={styles.featureCard}>
              <View style={[styles.featureIcon, styles.featureIconGreen]}>
                <HeartHandshake size={19} color="#059669" />
              </View>
              <Text style={styles.featureTitle}>
                {t('Khách hàng thân thiết', 'Customer loyalty')}
              </Text>
              <Text style={styles.featureDescription}>
                {t(
                  'Theo dõi điểm thưởng và cấp độ thành viên.',
                  'Track reward points and membership tiers.',
                )}
              </Text>
              <Text style={styles.featureStatus}>{t('Sắp ra mắt', 'Coming soon')}</Text>
            </View>

            <View style={styles.featureCard}>
              <View style={[styles.featureIcon, styles.featureIconAmber]}>
                <Gift size={19} color="#B45309" />
              </View>
              <Text style={styles.featureTitle}>
                {t('Chiến dịch ưu đãi', 'Promotional campaigns')}
              </Text>
              <Text style={styles.featureDescription}>
                {t(
                  'Thiết lập chương trình theo thời gian và mục tiêu.',
                  'Set up campaigns by schedule and business goals.',
                )}
              </Text>
              <Text style={styles.featureStatus}>{t('Sắp ra mắt', 'Coming soon')}</Text>
            </View>
          </View>
        </View>
      </View>
    </ManagerLayout>
  )
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    minWidth: 0,
    backgroundColor: '#FFFFFF',
  },
  content: {
    width: '100%',
    maxWidth: 1440,
    alignSelf: 'center',
    paddingHorizontal: 24,
    paddingTop: 22,
    paddingBottom: 42,
    gap: 20,
  },
  contentCompact: {
    paddingHorizontal: 14,
    paddingTop: 16,
    gap: 16,
  },
  heroCard: {
    position: 'relative',
    overflow: 'hidden',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 17,
    padding: 22,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#FED7AA',
    backgroundColor: '#FFF7ED',
  },
  heroIcon: {
    width: 54,
    height: 54,
    flexShrink: 0,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 14,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#FFEDD5',
  },
  heroContent: {
    flex: 1,
    minWidth: 0,
    gap: 8,
  },
  heroEyebrow: {
    color: '#C2410C',
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 0.8,
  },
  heroTitle: {
    color: '#1C1917',
    fontSize: 20,
    lineHeight: 27,
    fontWeight: '800',
  },
  heroDescription: {
    maxWidth: 760,
    color: '#78716C',
    fontSize: 12,
    lineHeight: 19,
  },
  statusPill: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 3,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 20,
    backgroundColor: '#FFEDD5',
  },
  statusText: {
    color: '#C2410C',
    fontSize: 10,
    fontWeight: '800',
  },
  decorativeIcon: {
    width: 100,
    height: 100,
    alignItems: 'center',
    justifyContent: 'center',
    opacity: 0.8,
  },
  featureGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 13,
  },
  featureCard: {
    flex: 1,
    flexBasis: 220,
    minWidth: 190,
    padding: 17,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E7E2DC',
    backgroundColor: '#FFFFFF',
    gap: 9,
  },
  featureIcon: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 10,
  },
  featureIconOrange: {
    backgroundColor: '#FFF7ED',
  },
  featureIconGreen: {
    backgroundColor: '#ECFDF5',
  },
  featureIconAmber: {
    backgroundColor: '#FEF3C7',
  },
  featureTitle: {
    color: '#1C1917',
    fontSize: 13,
    fontWeight: '800',
  },
  featureDescription: {
    minHeight: 38,
    color: '#78716C',
    fontSize: 11,
    lineHeight: 17,
  },
  featureStatus: {
    alignSelf: 'flex-start',
    marginTop: 3,
    color: '#A8A29E',
    fontSize: 10,
    fontWeight: '700',
  },
})
