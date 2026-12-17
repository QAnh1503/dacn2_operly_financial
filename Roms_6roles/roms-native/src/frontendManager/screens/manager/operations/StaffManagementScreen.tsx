// @ts-nocheck
'use client'

import { ActivityIndicator, Pressable, Text, View } from 'react-native'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { MapPinCheck } from 'lucide-react-native'
import type { Locale } from '../../../i18n/translations'
import { usersService } from '@/services/modules/usersService'
import { copy, Panel, ScreenFrame, Stat, styles, Tag } from '../ai/shared'

const roleVi: Record<string, string> = { MANAGER: 'Quản lý', CASHIER: 'Thu ngân', CHEF: 'Đầu bếp', WAITER: 'Phục vụ' }
const attendanceVi: Record<string, string> = { ON_TIME: 'Đúng giờ', LATE: 'Đi trễ', ABSENT: 'Vắng mặt', PENDING: 'Chờ duyệt', APPROVED: 'Đã duyệt', REJECTED: 'Từ chối' }
const tone = (status: string) => (status === 'ON_TIME' || status === 'APPROVED' ? 'green' : status === 'LATE' || status === 'PENDING' ? 'orange' : 'red')

export function StaffManagementScreen({ locale }: { locale: Locale }) {
  const queryClient = useQueryClient()

  const staffQuery = useQuery({
    queryKey: ['manager', 'staff'],
    queryFn: () => usersService.getStaff(),
  })

  const attendanceQuery = useQuery({
    queryKey: ['manager', 'attendance'],
    queryFn: () => usersService.getAttendance(),
  })

  const leaveQuery = useQuery({
    queryKey: ['manager', 'leave-requests'],
    queryFn: () => usersService.getLeaveRequests(),
  })

  const decideLeaveMutation = useMutation({
    mutationFn: ({ id, decision }: { id: string; decision: 'APPROVED' | 'REJECTED' }) =>
      usersService.decideLeaveRequest(id, decision),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['manager', 'leave-requests'] })
    },
  })

  const staffMembers = Array.isArray(staffQuery.data) ? staffQuery.data : []
  const attendanceList = Array.isArray(attendanceQuery.data) ? attendanceQuery.data : []
  const leaveList = Array.isArray(leaveQuery.data) ? leaveQuery.data : []

  const labelRole = (role: string) => (locale === 'VI' ? (roleVi[role] ?? role) : role)
  const labelStatus = (status: string) => (locale === 'VI' ? (attendanceVi[status] ?? status) : status.replaceAll('_', ' '))

  return (
    <ScreenFrame
      locale={locale}
      title={copy(locale, 'Staff Management', 'Quản lý nhân viên')}
      subtitle={copy(
        locale,
        'Users, role assignments, shifts, attendance, and leave requests.',
        'Nhân viên, vai trò, ca làm, chấm công và đơn xin nghỉ.',
      )}
    >
      <View style={styles.statGrid}>
        <Stat label={copy(locale, 'Staff members', 'Nhân sự')} value={`${staffMembers.length}`} detail={copy(locale, 'Active user records', 'Hồ sơ nhân viên')} />
        <Stat
          label={copy(locale, 'On time', 'Đúng giờ')}
          value={`${attendanceList.filter((a: any) => a.status === 'ON_TIME').length}`}
          detail={copy(locale, 'GPS check-ins recorded', 'Đã ghi nhận GPS')}
          tone="green"
        />
        <Stat
          label={copy(locale, 'Leave requests', 'Đơn xin nghỉ')}
          value={`${leaveList.filter((l: any) => l.status === 'PENDING').length}`}
          detail={copy(locale, 'Pending review', 'Chờ duyệt')}
          tone="red"
        />
      </View>

      <Panel
        title={copy(locale, 'Team roster', 'Danh sách nhân viên')}
        description={copy(locale, 'Loaded from PostgreSQL via /api/v1/staff & /api/v1/attendance.', 'Tải từ PostgreSQL qua /api/v1/staff & /api/v1/attendance.')}
      >
        {staffQuery.isLoading ? <ActivityIndicator color="#FF6B00" style={{ marginVertical: 16 }} /> : null}
        {staffMembers.map((member: any) => {
          const att = attendanceList.find((a: any) => a.userId === member.id)
          const status = att?.status ?? 'ON_TIME'
          const initials = String(member.fullName || 'ST').split(' ').map((part: string) => part[0]).slice(-2).join('')
          const roleName = member.role?.name ?? 'WAITER'
          return (
            <View key={member.id} style={staffStyles.card}>
              <View style={staffStyles.top}>
                <View style={staffStyles.avatar}><Text style={staffStyles.initials}>{initials}</Text></View>
                <View style={{ flex: 1 }}>
                  <Text style={staffStyles.name}>{member.fullName}</Text>
                  <Text style={staffStyles.meta}>{member.isActive ? copy(locale, 'Active', 'Đang hoạt động') : copy(locale, 'Inactive', 'Ngưng hoạt động')}</Text>
                </View>
                <Tag tone={roleName === 'MANAGER' ? 'orange' : 'gray'}>{labelRole(roleName)}</Tag>
              </View>
              <View style={staffStyles.details}>
                <View style={{ flex: 1 }}>
                  <Text style={staffStyles.label}>{copy(locale, 'GPS check-in', 'Chấm công GPS')}</Text>
                  <View style={staffStyles.attendance}>
                    <MapPinCheck size={12} color={status === 'ON_TIME' ? '#16A34A' : status === 'LATE' ? '#D97706' : '#DC2626'} />
                    <Tag tone={tone(status) as any}>{labelStatus(status)}</Tag>
                  </View>
                </View>
              </View>
            </View>
          )
        })}
      </Panel>

      <Panel title={copy(locale, 'Leave requests', 'Đơn xin nghỉ phép')}>
        {leaveList.map((req: any) => (
          <View key={req.id} style={staffStyles.card}>
            <View style={staffStyles.top}>
              <View style={{ flex: 1 }}>
                <Text style={staffStyles.name}>{req.user?.fullName ?? req.userId.slice(0, 8)}</Text>
                <Text style={staffStyles.meta}>{req.reason}</Text>
              </View>
              <Tag tone={tone(req.status) as any}>{labelStatus(req.status)}</Tag>
            </View>
            {req.status === 'PENDING' ? (
              <View style={{ flexDirection: 'row', gap: 8, marginTop: 10 }}>
                <Pressable
                  accessibilityRole="button"
                  onPress={() => decideLeaveMutation.mutate({ id: req.id, decision: 'APPROVED' })}
                  style={staffStyles.confirm}
                >
                  <Text style={staffStyles.confirmText}>{copy(locale, 'Approve', 'Duyệt')}</Text>
                </Pressable>
                <Pressable
                  accessibilityRole="button"
                  onPress={() => decideLeaveMutation.mutate({ id: req.id, decision: 'REJECTED' })}
                  style={[staffStyles.confirm, { backgroundColor: '#FEF2F2' }]}
                >
                  <Text style={[staffStyles.confirmText, { color: '#DC2626' }]}>{copy(locale, 'Reject', 'Từ chối')}</Text>
                </Pressable>
              </View>
            ) : null}
          </View>
        ))}
      </Panel>
    </ScreenFrame>
  )
}

const staffStyles: Record<string, any> = {
  card: { padding: 13, borderWidth: 1, borderColor: '#ECEEF1', borderRadius: 12, marginBottom: 9 },
  top: { flexDirection: 'row', alignItems: 'center', gap: 9 },
  avatar: { width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center', backgroundColor: '#FFF2E8' },
  initials: { fontSize: 9, fontWeight: '800', color: '#D85D00' },
  name: { fontSize: 11, fontWeight: '800', color: '#0F0F12' },
  meta: { fontSize: 9, color: '#9298A3', marginTop: 4 },
  details: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, paddingTop: 11, marginTop: 11, borderTopWidth: 1, borderColor: '#F0F1F3' },
  label: { fontSize: 8, color: '#9298A3', fontWeight: '700', textTransform: 'uppercase' },
  attendance: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 4 },
  confirm: { alignSelf: 'flex-start', paddingHorizontal: 10, paddingVertical: 7, borderRadius: 8, backgroundColor: '#FFF3E8' },
  confirmText: { fontSize: 9, fontWeight: '700', color: '#D85D00' },
}
