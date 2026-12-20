import { useState } from 'react'
import { ActivityIndicator, Modal, Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { ShieldCheck, Users, ScrollText, Menu } from 'lucide-react-native'
import { useAuth } from '@/hooks/useAuth'
import { adminService, type AdminRole, type AdminUser } from '@/services/modules/adminService'

type Section = 'overview' | 'users' | 'roles' | 'audit'
const colors = { forest: '#223B1D', gold: '#EAD395', ink: '#18312C', muted: '#64748B', line: '#E5DDC7', bg: '#F7F3E7', teal: '#0F766E' }

const labels: Record<Section, string> = {
  overview: 'System Dashboard · Tổng quan hệ thống',
  users: 'User Accounts · Tài khoản',
  roles: 'Roles & Permissions · Vai trò & quyền',
  audit: 'Audit Logs · Nhật ký hệ thống',
}

export default function AdminWorkspaceScreen() {
  const queryClient = useQueryClient()
  const { width } = useWindowDimensions()
  const { user, logout } = useAuth()
  const desktop = width >= 900
  const [section, setSection] = useState<Section>('overview')
  const [selectedRole, setSelectedRole] = useState<AdminRole | null>(null)
  const [roleTarget, setRoleTarget] = useState<AdminUser | null>(null)
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)

  const usersQuery = useQuery({ queryKey: ['admin', 'users'], queryFn: () => adminService.getUsers() })
  const rolesQuery = useQuery({ queryKey: ['admin', 'roles'], queryFn: adminService.getRoles })
  const permissionsQuery = useQuery({ queryKey: ['admin', 'permissions'], queryFn: adminService.getPermissions })
  const auditQuery = useQuery({ queryKey: ['admin', 'audit'], queryFn: () => adminService.getAuditLogs() })

  const refresh = () => Promise.all([
    queryClient.invalidateQueries({ queryKey: ['admin', 'users'] }),
    queryClient.invalidateQueries({ queryKey: ['admin', 'roles'] }),
    queryClient.invalidateQueries({ queryKey: ['admin', 'audit'] }),
  ])
  const activeMutation = useMutation({ mutationFn: ({ id, isActive }: { id: string; isActive: boolean }) => adminService.setUserActive(id, isActive), onSuccess: refresh })
  const roleMutation = useMutation({ mutationFn: ({ id, roleId }: { id: string; roleId: string }) => adminService.setUserRole(id, roleId), onSuccess: refresh })

  const items: Section[] = ['overview', 'users', 'roles', 'audit']
  const navigate = (next: Section) => { setSection(next); setMobileMenuOpen(false) }
  const sidebar = (
    <View style={styles.sidebar}>
      <Text style={styles.brand}>ROMS</Text>
      <Text style={styles.sideHeading}>SYSTEM ADMINISTRATION</Text>
      {items.map((item) => (
        <Pressable key={item} accessibilityRole="button" accessibilityState={{ selected: section === item }} onPress={() => navigate(item)} style={[styles.navItem, section === item && styles.navItemActive]}>
          <Text style={[styles.navText, section === item && styles.navTextActive]}>{labels[item]}</Text>
        </Pressable>
      ))}
      <View style={{ flex: 1 }} />
      <Text style={styles.userName}>{user?.fullName ?? 'Administrator'}</Text>
      <Text style={styles.userRole}>ADMIN</Text>
      <Pressable onPress={() => void logout()} style={styles.logout}><Text style={styles.logoutText}>Sign out · Đăng xuất</Text></Pressable>
    </View>
  )

  const error = usersQuery.isError || rolesQuery.isError || permissionsQuery.isError || auditQuery.isError

  return (
    <View style={styles.root}>
      {desktop ? sidebar : null}
      <View style={styles.main}>
        <View style={styles.header}>
          {!desktop ? <Pressable onPress={() => setMobileMenuOpen(true)} accessibilityLabel="Open administration menu"><Menu color={colors.forest} /></Pressable> : null}
          <View style={{ flex: 1 }}>
            <Text style={styles.heading}>{labels[section]}</Text>
            <Text style={styles.subtitle}>System administration · Quản trị hệ thống</Text>
          </View>
          <ShieldCheck color={colors.teal} size={24} />
        </View>
        <ScrollView contentContainerStyle={styles.content}>
          {error ? <Text style={styles.error}>This administration API is unavailable or access was denied. · API quản trị chưa sẵn sàng hoặc tài khoản không có quyền.</Text> : null}
          {(usersQuery.isLoading || rolesQuery.isLoading || permissionsQuery.isLoading || auditQuery.isLoading) && !usersQuery.data ? <ActivityIndicator color={colors.teal} style={{ margin: 30 }} /> : null}

          {section === 'overview' ? (
            <>
              <View style={styles.metricGrid}>
                <Metric icon={<Users color={colors.teal} />} label="Accounts · Tài khoản" value={usersQuery.data?.total ?? '—'} />
                <Metric icon={<ShieldCheck color={colors.teal} />} label="Roles · Vai trò" value={rolesQuery.data?.length ?? '—'} />
                <Metric icon={<ScrollText color={colors.teal} />} label="Audit events · Sự kiện" value={auditQuery.data?.items.length ?? '—'} />
              </View>
              <Panel title="Available administration · Chức năng được hỗ trợ">
                <Text style={styles.body}>User account status and role assignment, role permission review, and audit metadata. · Quản lý trạng thái và vai trò tài khoản, xem quyền của vai trò, và đọc nhật ký kiểm toán.</Text>
                <Text style={styles.caption}>System configuration is not available through the current backend API. · Backend hiện chưa có API cấu hình hệ thống.</Text>
              </Panel>
            </>
          ) : null}

          {section === 'users' ? (
            <Panel title={`Accounts · Tài khoản (${usersQuery.data?.total ?? 0})`}>
              {(usersQuery.data?.items ?? []).map((account) => (
                <View key={account.id} style={styles.userCard}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.cardTitle}>{account.fullName}</Text>
                    <Text style={styles.caption}>{account.email ?? account.phone} · {account.phone}</Text>
                    <Text style={styles.body}>{account.role.name}</Text>
                  </View>
                  <View style={styles.userActions}>
                    <Pressable onPress={() => setRoleTarget(account)} style={styles.smallButton}><Text style={styles.smallButtonText}>Change role</Text></Pressable>
                    <Pressable disabled={activeMutation.isPending} onPress={() => activeMutation.mutate({ id: account.id, isActive: !account.isActive })} style={[styles.smallButton, account.isActive ? styles.dangerButton : styles.goodButton]}><Text style={styles.smallButtonText}>{account.isActive ? 'Deactivate' : 'Activate'}</Text></Pressable>
                    <Text style={[styles.status, account.isActive ? styles.active : styles.inactive]}>{account.isActive ? 'Active · Hoạt động' : 'Disabled · Tạm khóa'}</Text>
                  </View>
                </View>
              ))}
              {usersQuery.isFetching ? <ActivityIndicator color={colors.teal} style={{ margin: 12 }} /> : null}
            </Panel>
          ) : null}

          {section === 'roles' ? (
            <View style={styles.roleLayout}>
              <Panel title="Role list · Danh sách vai trò">
                {(rolesQuery.data ?? []).map((role) => (
                  <Pressable key={role.id} onPress={() => setSelectedRole(role)} style={[styles.roleCard, selectedRole?.id === role.id && styles.roleSelected]}>
                    <Text style={styles.cardTitle}>{role.name}</Text>
                    <Text style={styles.caption}>{role._count.users} users · {role.rolePermissions.length} permissions</Text>
                  </Pressable>
                ))}
              </Panel>
              <Panel title={selectedRole ? `${selectedRole.name} permissions · Quyền` : 'Permission catalogue · Danh mục quyền'}>
                {(selectedRole ? selectedRole.rolePermissions.map((row) => row.permission) : permissionsQuery.data ?? []).map((permission) => (
                  <View key={permission.code} style={styles.permissionRow}>
                    <Text style={styles.permissionCode}>{permission.code}</Text>
                    <Text style={styles.caption}>{permission.name}{permission.description ? ` · ${permission.description}` : ''}</Text>
                  </View>
                ))}
                <Text style={styles.caption}>Permission changes are kept in the existing backend policy. · Thay đổi quyền tiếp tục tuân theo chính sách backend hiện tại.</Text>
              </Panel>
            </View>
          ) : null}

          {section === 'audit' ? (
            <Panel title="Recent audit events · Nhật ký gần đây">
              {(auditQuery.data?.items ?? []).map((event) => (
                <View key={event.id} style={styles.auditRow}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.cardTitle}>{event.action}</Text>
                    <Text style={styles.caption}>{event.entityName} · {event.entityId ?? '—'}</Text>
                  </View>
                  <Text style={styles.caption}>{new Date(event.createdAt).toLocaleString()}</Text>
                </View>
              ))}
            </Panel>
          ) : null}
        </ScrollView>
      </View>

      <Modal visible={mobileMenuOpen} transparent animationType="fade" onRequestClose={() => setMobileMenuOpen(false)}>
        <View style={styles.drawerOverlay}>
          <Pressable style={styles.drawerBackdrop} onPress={() => setMobileMenuOpen(false)} />
          {sidebar}
        </View>
      </Modal>

      <Modal visible={Boolean(roleTarget)} transparent animationType="fade" onRequestClose={() => setRoleTarget(null)}>
        <View style={styles.modalOverlay}>
          <View style={styles.roleModal}>
            <Text style={styles.cardTitle}>Assign role · Chọn vai trò</Text>
            {(rolesQuery.data ?? []).map((role) => (
              <Pressable key={role.id} disabled={roleMutation.isPending} onPress={() => {
                if (roleTarget && roleTarget.role.id !== role.id) roleMutation.mutate({ id: roleTarget.id, roleId: role.id })
                setRoleTarget(null)
              }} style={styles.roleOption}>
                <Text style={styles.body}>{role.name}</Text>
              </Pressable>
            ))}
            <Pressable onPress={() => setRoleTarget(null)} style={[styles.smallButton, { alignSelf: 'flex-end', marginTop: 12 }]}><Text style={styles.smallButtonText}>Cancel · Hủy</Text></Pressable>
          </View>
        </View>
      </Modal>
    </View>
  )
}

function Metric({ icon, label, value }: { icon: React.ReactNode; label: string; value: string | number }) {
  return <View style={styles.metric}>{icon}<Text style={styles.metricLabel}>{label}</Text><Text style={styles.metricValue}>{value}</Text></View>
}

function Panel({ title, children }: { title: string; children: React.ReactNode }) {
  return <View style={styles.panel}><Text style={styles.panelTitle}>{title}</Text>{children}</View>
}

const styles = StyleSheet.create({
  root: { flex: 1, flexDirection: 'row', minHeight: 0, backgroundColor: colors.bg },
  sidebar: { width: 270, padding: 18, backgroundColor: colors.forest },
  brand: { color: '#FFFFFF', fontSize: 24, fontWeight: '900', marginBottom: 30 },
  sideHeading: { color: colors.gold, fontSize: 11, fontWeight: '800', marginBottom: 10 },
  navItem: { minHeight: 46, justifyContent: 'center', paddingHorizontal: 12, borderRadius: 9, marginBottom: 5 },
  navItemActive: { backgroundColor: colors.gold },
  navText: { color: '#FFFFFF', fontSize: 12, fontWeight: '700' },
  navTextActive: { color: colors.forest },
  userName: { color: '#FFFFFF', fontWeight: '700' },
  userRole: { color: '#CBD5C5', fontSize: 10, marginTop: 3 },
  logout: { paddingVertical: 12, marginTop: 12, borderTopWidth: 1, borderTopColor: '#536A4D' },
  logoutText: { color: '#F8D4D4', fontWeight: '700', fontSize: 12 },
  main: { flex: 1, minWidth: 0, minHeight: 0 },
  header: { minHeight: 78, flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 22, backgroundColor: '#FFFFFF', borderBottomWidth: 1, borderBottomColor: colors.line },
  heading: { color: colors.forest, fontSize: 18, fontWeight: '800' },
  subtitle: { color: colors.muted, fontSize: 11, marginTop: 4 },
  content: { width: '100%', maxWidth: 1300, alignSelf: 'center', padding: 18, gap: 14 },
  metricGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  metric: { flexGrow: 1, flexBasis: 180, padding: 18, borderRadius: 12, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: colors.line },
  metricLabel: { color: colors.muted, fontSize: 11, marginTop: 12 },
  metricValue: { color: colors.ink, fontSize: 26, fontWeight: '900', marginTop: 4 },
  panel: { minWidth: 0, padding: 16, borderRadius: 12, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: colors.line },
  panelTitle: { color: colors.ink, fontSize: 15, fontWeight: '800', marginBottom: 12 },
  body: { color: colors.ink, fontSize: 12, lineHeight: 18 },
  caption: { color: colors.muted, fontSize: 10, lineHeight: 16, marginTop: 4 },
  userCard: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 14, paddingVertical: 13, borderTopWidth: 1, borderTopColor: '#F1EEE5' },
  cardTitle: { color: colors.ink, fontSize: 13, fontWeight: '800' },
  userActions: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 7 },
  smallButton: { minHeight: 33, justifyContent: 'center', paddingHorizontal: 10, borderRadius: 7, backgroundColor: '#E9EEF0' },
  smallButtonText: { color: colors.ink, fontSize: 10, fontWeight: '700' },
  dangerButton: { backgroundColor: '#FCE2E2' },
  goodButton: { backgroundColor: '#DDF8E8' },
  status: { paddingHorizontal: 8, paddingVertical: 5, borderRadius: 16, fontSize: 10, fontWeight: '700' },
  active: { color: '#087847', backgroundColor: '#DDF8E8' },
  inactive: { color: '#A32020', backgroundColor: '#FCE2E2' },
  roleLayout: { flexDirection: 'row', flexWrap: 'wrap', gap: 14 },
  roleCard: { padding: 12, borderRadius: 9, backgroundColor: colors.bg, marginBottom: 7 },
  roleSelected: { borderWidth: 1, borderColor: colors.teal },
  permissionRow: { paddingVertical: 8, borderTopWidth: 1, borderTopColor: '#F1EEE5' },
  permissionCode: { color: colors.ink, fontWeight: '800', fontSize: 11 },
  auditRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, paddingVertical: 11, borderTopWidth: 1, borderTopColor: '#F1EEE5' },
  error: { padding: 13, borderRadius: 8, color: '#9B2424', backgroundColor: '#FCE2E2' },
  drawerOverlay: { flex: 1, flexDirection: 'row', backgroundColor: 'rgba(12,20,12,.45)' },
  drawerBackdrop: { flex: 1 },
  modalOverlay: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 18, backgroundColor: 'rgba(12,20,12,.45)' },
  roleModal: { width: '100%', maxWidth: 420, maxHeight: '85%', padding: 18, borderRadius: 14, backgroundColor: '#FFFFFF' },
  roleOption: { paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: colors.line },
})
