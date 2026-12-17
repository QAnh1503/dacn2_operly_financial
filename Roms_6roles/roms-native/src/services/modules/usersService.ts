import apiClient from '@/services/api.client'
import type { User } from '@/types/user.types'
import { UserRole } from '@/constants/roles'

export interface CreateUserPayload {
  phone: string
  fullName: string
  role: string
  password: string
  email?: string
}

export interface UpdateUserPayload {
  phone?: string
  fullName?: string
  role?: string
  password?: string
  email?: string
  isActive?: boolean
}

export const usersService = {
  getAll: () => apiClient.get<User[]>('/admin/users').then((r) => (Array.isArray(r.data) ? r.data : [])),

  getStaff: () => apiClient.get<any[]>('/staff').then((r) => (Array.isArray(r.data) ? r.data : [])),

  getAttendance: () => apiClient.get<any[]>('/attendance').then((r) => (Array.isArray(r.data) ? r.data : [])),

  getLeaveRequests: () => apiClient.get<any[]>('/leave-requests').then((r) => (Array.isArray(r.data) ? r.data : [])),

  decideLeaveRequest: (id: string, decision: 'APPROVED' | 'REJECTED', note?: string) =>
    apiClient.patch(`/leave-requests/${id}/decision`, { decision, note }).then((r) => r.data),

  getPromotions: () => apiClient.get<any[]>('/promotions').then((r) => (Array.isArray(r.data) ? r.data : [])),

  getEmployees: () => apiClient.get<User[]>('/staff').then((r) => {
    const raw = Array.isArray(r.data) ? r.data : (r.data as any).data || []
    return raw.filter((u: any) => {
      const roleStr = typeof u.role === 'object' && u.role?.name ? u.role.name : u.role
      return roleStr !== UserRole.CUSTOMER
    }).map((u: any) => ({
      ...u,
      role: typeof u.role === 'object' && u.role?.name ? u.role.name : u.role,
    }))
  }),

  create: (payload: CreateUserPayload) =>
    apiClient.post<User>('/auth/register', payload).then((r) => r.data),

  update: (id: string, payload: UpdateUserPayload) =>
    apiClient.patch<User>(`/admin/users/${id}/active`, payload).then((r) => r.data),

  delete: (id: string) => apiClient.patch(`/admin/users/${id}/active`, { isActive: false }).then((r) => r.data),
}
