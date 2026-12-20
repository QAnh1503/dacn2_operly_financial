import apiClient from '@/services/api.client'

export interface MyAttendanceRecord {
  id: string
  shiftAssignmentId: string | null
  checkInTime: string | null
  checkOutTime: string | null
  status: string
  shiftAssignment: {
    assignedDate: string | null
    shift: { name: string } | null
  } | null
}

export const attendanceService = {
  getMine: () =>
    apiClient.get<MyAttendanceRecord[]>('/attendance/me').then((response) =>
      Array.isArray(response.data) ? response.data : [],
    ),

  checkOut: (attendanceId: string) =>
    apiClient.post(`/attendance/${attendanceId}/check-out`, {}).then((response) => response.data),
}
