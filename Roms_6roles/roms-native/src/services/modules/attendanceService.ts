import apiClient from '@/services/api.client'

export interface MyAttendanceRecord {
  id: string
  shiftAssignmentId: string | null
  checkInTime: string | null
  checkOutTime: string | null
  outOfSchedule?: boolean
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

  checkIn: () =>
    apiClient.post<MyAttendanceRecord>('/attendance/check-in', {}).then((response) => response.data),

  checkOut: (attendanceId: string) =>
    apiClient
      .post<MyAttendanceRecord>(`/attendance/${attendanceId}/check-out`, {})
      .then((response) => response.data),
}
