
import React from 'react'
import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  useWindowDimensions,
} from 'react-native'

import ManagerLayout from '@/components/manager/ManagerLayout'
import { Users, Clock, CalendarDays, ClipboardList } from 'lucide-react-native'

export default function HRScreen() {
  const { width } = useWindowDimensions()

  const isMobile = width < 600

  return (
    <ManagerLayout
      activeKey="hr"
      userName="Manager"
      userRole="Administrator"
      notificationCount={0}
    >
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={[
          styles.content,
          isMobile && styles.mobileContent,
        ]}
        showsVerticalScrollIndicator={false}
      >
        {/* PAGE HEADING */}
        <View style={styles.pageHeading}>
          <View style={styles.headingText}>
            <Text style={styles.title}>
              Quản lý Nhân sự
            </Text>

            <Text style={styles.description}>
              Quản lý đội ngũ nhân viên và điều phối hoạt động nhà hàng.
            </Text>
          </View>
        </View>

        {/* SUMMARY CARDS */}
        <View style={styles.statsGrid}>
          <View style={styles.statCard}>
            <View style={styles.statIcon}>
              <Users size={20} color="#F97316" />
            </View>

            <Text style={styles.statLabel}>
              Tổng nhân viên
            </Text>

            <Text style={styles.statValue}>--</Text>

            <Text style={styles.statHint}>
              Thông tin nhân sự
            </Text>
          </View>

          <View style={styles.statCard}>
            <View style={styles.statIcon}>
              <Clock size={20} color="#3B82F6" />
            </View>

            <Text style={styles.statLabel}>
              Đang làm việc
            </Text>

            <Text style={styles.statValue}>--</Text>

            <Text style={styles.statHint}>
              Trạng thái hiện tại
            </Text>
          </View>

          <View style={styles.statCard}>
            <View style={styles.statIcon}>
              <CalendarDays size={20} color="#A78BFA" />
            </View>

            <Text style={styles.statLabel}>
              Lịch làm việc
            </Text>

            <Text style={styles.statValue}>--</Text>

            <Text style={styles.statHint}>
              Lịch phân ca
            </Text>
          </View>

          <View style={styles.statCard}>
            <View style={styles.statIcon}>
              <ClipboardList size={20} color="#10B981" />
            </View>

            <Text style={styles.statLabel}>
              Yêu cầu chờ duyệt
            </Text>

            <Text style={styles.statValue}>--</Text>

            <Text style={styles.statHint}>
              Nghỉ phép và yêu cầu
            </Text>
          </View>
        </View>

        {/* MAIN CONTENT */}
        <View style={styles.mainCard}>
          <View style={styles.mainCardHeader}>
            <View style={styles.mainCardIcon}>
              <Users size={20} color="#F97316" />
            </View>

            <View style={styles.mainCardHeading}>
              <Text style={styles.mainCardTitle}>
                Quản lý đội ngũ
              </Text>

              <Text style={styles.mainCardSubtitle}>
                Human Resources Management
              </Text>
            </View>
          </View>

          <View style={styles.emptyState}>
            <View style={styles.emptyIcon}>
              <Users size={30} color="#6B7280" />
            </View>

            <Text style={styles.emptyTitle}>
              Chưa có dữ liệu nhân sự
            </Text>

            <Text style={styles.emptyDescription}>
              Các chức năng quản lý nhân viên, điều phối đội ngũ
              và theo dõi hoạt động nhân sự sẽ được hiển thị tại đây.
            </Text>
          </View>
        </View>
      </ScrollView>
    </ManagerLayout>
  )
}

const styles = StyleSheet.create({
  scrollView: {
    flex: 1,
    minWidth: 0,
    backgroundColor: '#030712',
  },

  content: {
    flexGrow: 1,
    padding: 24,
    paddingBottom: 40,
    gap: 24,
  },

  mobileContent: {
    padding: 16,
    gap: 18,
  },

  pageHeading: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minWidth: 0,
  },

  headingText: {
    flex: 1,
    minWidth: 0,
  },

  title: {
    color: '#F9FAFB',
    fontSize: 24,
    fontWeight: '800',
    letterSpacing: -0.5,
  },

  description: {
    color: '#9CA3AF',
    fontSize: 13,
    lineHeight: 20,
    marginTop: 7,
  },

  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 14,
  },

  statCard: {
    flexGrow: 1,
    flexBasis: 180,
    minWidth: 0,
    minHeight: 145,
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#1F2937',
    backgroundColor: '#111827',
  },

  statIcon: {
    width: 38,
    height: 38,
    borderRadius: 10,
    backgroundColor: '#1F2937',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 13,
  },

  statLabel: {
    color: '#9CA3AF',
    fontSize: 12,
    fontWeight: '600',
  },

  statValue: {
    color: '#F9FAFB',
    fontSize: 24,
    fontWeight: '800',
    marginTop: 7,
  },

  statHint: {
    color: '#6B7280',
    fontSize: 10,
    marginTop: 5,
  },

  mainCard: {
    backgroundColor: '#111827',
    borderWidth: 1,
    borderColor: '#1F2937',
    borderRadius: 14,
    padding: 20,
    minWidth: 0,
  },

  mainCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingBottom: 17,
    borderBottomWidth: 1,
    borderBottomColor: '#1F2937',
  },

  mainCardIcon: {
    width: 40,
    height: 40,
    borderRadius: 10,
    backgroundColor: 'rgba(249,115,22,0.12)',
    alignItems: 'center',
    justifyContent: 'center',
  },

  mainCardHeading: {
    flex: 1,
    minWidth: 0,
  },

  mainCardTitle: {
    color: '#F9FAFB',
    fontSize: 15,
    fontWeight: '700',
  },

  mainCardSubtitle: {
    color: '#6B7280',
    fontSize: 11,
    marginTop: 4,
  },

  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 20,
    paddingVertical: 48,
  },

  emptyIcon: {
    width: 64,
    height: 64,
    borderRadius: 18,
    backgroundColor: '#1F2937',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },

  emptyTitle: {
    color: '#E5E7EB',
    fontSize: 15,
    fontWeight: '700',
    textAlign: 'center',
  },

  emptyDescription: {
    color: '#9CA3AF',
    fontSize: 12,
    lineHeight: 20,
    textAlign: 'center',
    marginTop: 9,
    maxWidth: 420,
  },
})
