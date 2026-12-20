import apiClient from '@/services/api.client'

export type AdminRole = {
  id: string
  name: string
  description: string | null
  _count: { users: number }
  rolePermissions: { permission: { code: string; name: string; description: string | null } }[]
}

export type AdminUser = {
  id: string
  phone: string
  email: string | null
  fullName: string
  isActive: boolean
  createdAt: string
  role: { id: string; name: string; description: string | null }
}

export type AdminAuditItem = {
  id: string
  userId: string | null
  action: string
  entityName: string
  entityId: string | null
  createdAt: string
}

export const adminService = {
  getUsers: (page = 1, pageSize = 25) =>
    apiClient.get<{ items: AdminUser[]; page: number; pageSize: number; total: number }>('/admin/users', { params: { page, pageSize } }).then((r) => r.data),
  getRoles: () => apiClient.get<AdminRole[]>('/admin/roles').then((r) => r.data),
  getPermissions: () => apiClient.get<{ id: string; code: string; name: string; description: string | null }[]>('/admin/permissions').then((r) => r.data),
  getAuditLogs: (page = 1, pageSize = 25) =>
    apiClient.get<{ items: AdminAuditItem[]; page: number; pageSize: number }>('/admin/audit-logs', { params: { page, pageSize } }).then((r) => r.data),
  setUserActive: (id: string, isActive: boolean) =>
    apiClient.patch<AdminUser>(`/admin/users/${id}/active`, { isActive }).then((r) => r.data),
  setUserRole: (id: string, roleId: string) =>
    apiClient.patch<AdminUser>(`/admin/users/${id}/role`, { roleId }).then((r) => r.data),
}
