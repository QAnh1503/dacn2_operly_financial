'use client'

import { useState } from 'react'
import { Pressable, StyleSheet, Text, View } from 'react-native'
import { MapPinCheck, Phone } from 'lucide-react-native'
import type { Locale } from '../../../i18n/translations'
import { staffMembers, type AttendanceStatus, type RoleName } from '../../../data/operations'
import { copy, Panel, ScreenFrame, Stat, styles, Tag } from '../ai/shared'

const roleVi: Record<RoleName, string> = {
  MANAGER: 'Quản lý',
  CASHIER: 'Thu ngân',
  CHEF: 'Đầu bếp',
  WAITER: 'Phục vụ',
}

const attendanceVi: Record<AttendanceStatus, string> = {
  ON_TIME: 'Đúng giờ',
  LATE: 'Đi trễ',
  ABSENT: 'Vắng mặt',
}

const tone = (status: AttendanceStatus) => (status === 'ON_TIME' ? 'green' : status === 'LATE' ? 'orange' : 'red')

export function StaffManagementScreen({ locale }: { locale: Locale }) {
  const [attendance, setAttendance] = useState<Record<string, AttendanceStatus>>({})
  const labelRole = (role: RoleName) => (locale === 'VI' ? roleVi[role] : role)
  const labelAttendance = (status: AttendanceStatus) =>
    locale === 'VI' ? attendanceVi[status] : status.replaceAll('_', ' ')
  const confirmAttendance = (userId: string) => setAttendance((previous) => ({ ...previous, [userId]: 'ON_TIME' }))

  return (
    <ScreenFrame
      locale={locale}
      title={copy(locale, 'Staff Management', 'Quản lý nhân viên')}
      subtitle={copy(
        locale,
        'Users, role assignments, shifts, attendance, and GPS check-in status.',
        'Nhân viên, vai trò, ca làm, chấm công và trạng thái GPS.',
      )}
    >
      <View style={styles.statGrid}>
        <Stat
          label={copy(locale, 'Staff members', 'Nhân sự')}
          value={`${staffMembers.length}`}
          detail={copy(locale, 'Active user records', 'Hồ sơ nhân viên')}
        />
        <Stat
          label={copy(locale, 'On time', 'Đúng giờ')}
          value={`${staffMembers.filter((member) => member.attendance === 'ON_TIME').length}`}
          detail={copy(locale, 'GPS check-ins recorded', 'Đã ghi nhận GPS')}
          tone="green"
        />
        <Stat
          label={copy(locale, 'Attendance review', 'Cần rà soát')}
          value={`${staffMembers.filter((member) => member.attendance !== 'ON_TIME').length}`}
          detail={copy(locale, 'Late or absent', 'Đi trễ hoặc vắng')}
          tone="red"
        />
      </View>

      <Panel
        title={copy(locale, 'Team roster & shift assignments', 'Danh sách nhân viên và phân ca')}
        description={copy(
          locale,
          'RoleName, shifts, shift_assignments, and attendance records.',
          'RoleName, shifts, shift_assignments và dữ liệu chấm công.',
        )}
      >
        {staffMembers.map((member) => {
          const status = attendance[member.user_id] ?? member.attendance
          const initials = member.full_name
            .split(' ')
            .map((part) => part[0])
            .slice(-2)
            .join('')

          return (
            <View key={member.user_id} style={staffStyles.card}>
              <View style={staffStyles.top}>
                <View style={staffStyles.avatar}>
                  <Text style={staffStyles.initials}>{initials}</Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={staffStyles.name}>{member.full_name}</Text>
                  <View style={staffStyles.phone}>
                    <Phone size={10} color="#9298A3" />
                    <Text style={staffStyles.meta}>{member.phone}</Text>
                  </View>
                </View>
                <Tag tone={member.role === 'MANAGER' ? 'orange' : 'gray'}>{labelRole(member.role)}</Tag>
              </View>

              <View style={staffStyles.details}>
                <View style={{ flex: 1 }}>
                  <Text style={staffStyles.label}>{copy(locale, 'Assigned shift', 'Ca được phân công')}</Text>
                  <Text style={staffStyles.detail}>
                    {locale === 'VI'
                      ? member.shift.replace('Morning Shift', 'Ca sáng').replace('Evening Shift', 'Ca tối')
                      : member.shift}
                  </Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={staffStyles.label}>{copy(locale, 'GPS check-in', 'Chấm công GPS')}</Text>
                  <View style={staffStyles.attendance}>
                    <MapPinCheck
                      size={12}
                      color={status === 'ON_TIME' ? '#16A34A' : status === 'LATE' ? '#D97706' : '#DC2626'}
                    />
                    <Tag tone={tone(status) as any}>{labelAttendance(status)}</Tag>
                  </View>
                </View>
              </View>

              {status !== 'ON_TIME' ? (
                <Pressable
                  accessibilityRole="button"
                  onPress={() => confirmAttendance(member.user_id)}
                  style={({ pressed }: { pressed: boolean }) => [
                    staffStyles.confirm,
                    { transform: [{ scale: pressed ? 0.98 : 1 }] },
                  ]}
                >
                  <Text style={staffStyles.confirmText}>{copy(locale, 'Confirm check-in', 'Xác nhận chấm công')}</Text>
                </Pressable>
              ) : null}
            </View>
          )
        })}
      </Panel>
    </ScreenFrame>
  )
}

const staffStyles = StyleSheet.create({
  card: { padding: 13, borderWidth: 1, borderColor: '#ECEEF1', borderRadius: 12, marginBottom: 9 },
  top: { flexDirection: 'row', alignItems: 'center', gap: 9 },
  avatar: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFF2E8',
  },
  initials: { fontSize: 9, fontWeight: '800', color: '#D85D00' },
  name: { fontSize: 11, fontWeight: '800', color: '#0F0F12' },
  phone: { flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: 4 },
  meta: { fontSize: 9, color: '#9298A3' },
  details: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    paddingTop: 11,
    marginTop: 11,
    borderTopWidth: 1,
    borderColor: '#F0F1F3',
  },
  label: { fontSize: 8, color: '#9298A3', fontWeight: '700', textTransform: 'uppercase' },
  detail: { fontSize: 10, color: '#3E4550', fontWeight: '600', marginTop: 5 },
  attendance: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 4 },
  confirm: {
    alignSelf: 'flex-start',
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 8,
    backgroundColor: '#FFF3E8',
    marginTop: 10,
  },
  confirmText: { fontSize: 9, fontWeight: '700', color: '#D85D00' },
})