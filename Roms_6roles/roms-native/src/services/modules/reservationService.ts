import apiClient from '@/services/api.client'
import type { Reservation, CreateReservationPayload, CheckInPayload } from '@/types/reservation.types'

export interface OperatingHoursConfig {
  openTime: string
  closeTime: string
  openMinutes: number
  closeMinutes: number
  stepMinutes: number
  timezone: string
}

export const reservationService = {
  getOperatingHours: () =>
    apiClient.get<OperatingHoursConfig>('/reservations/operating-hours').then((r) => r.data),

  create: (payload: CreateReservationPayload) =>
    apiClient.post<Reservation>('/reservations', payload).then((r) => r.data),

  getAvailability: (params?: { date?: string; partySize?: number }) =>
    apiClient.get('/reservations/availability', { params }).then((r) => r.data),

  getById: (id: string) =>
    apiClient.get<Reservation>(`/reservations/${id}`).then((r) => r.data),

  getByConfirmationCode: (code: string) =>
    apiClient.get<Reservation>(`/reservations/code/${code}`).then((r) => r.data),

  getToday: () =>
    apiClient.get<Reservation[]>('/reservations/mine').then((r) => r.data),

  getMyReservations: () =>
    apiClient.get<Reservation[]>('/reservations/mine').then((r) => r.data),

  getAll: () =>
    apiClient.get<Reservation[]>('/reservations/mine').then((r) => (Array.isArray(r.data) ? r.data : [])),

  checkIn: (payload: CheckInPayload) =>
    apiClient.post<Reservation>('/reservations/check-in', payload).then((r) => r.data),

  confirm: (id: string) =>
    apiClient.patch<Reservation>(`/reservations/${id}/confirm`, { status: 'CONFIRMED' }).then((r) => r.data),

  reject: (id: string, reason: string) =>
    apiClient.patch<Reservation>(`/reservations/${id}/reject`, { reason }).then((r) => r.data),

  initiateDepositPayment: (id: string) =>
    apiClient
      .post<{
        reservationId: string
        paymentReference: string
        qrPayload: string
        amount: string
        currency: string
        depositStatus: string
        paymentStatus: string
        transferSubmittedAt: string | null
      }>(`/reservations/${id}/deposit-payment`, {})
      .then((r) => r.data),

  submitDepositTransfer: (id: string, payload?: { transferReference?: string; note?: string }) =>
    apiClient
      .post<{
        reservationId: string
        depositStatus: string
        paymentStatus: string
        submittedAt?: string
      }>(`/reservations/${id}/deposit-payment/submit-transfer`, payload ?? {})
      .then((r) => r.data),

  completeDepositPayment: (id: string, payload?: { transferReference?: string; note?: string }) =>
    apiClient
      .post<{
        reservationId: string
        paid: boolean
        depositStatus: string
        paymentStatus: 'PAID' | 'PENDING_VERIFICATION'
        emailSent: boolean
        emailAlreadySent: boolean
        message?: string
      }>(`/reservations/${id}/deposit-payment/complete`, payload ?? {})
      .then((r) => r.data),

  getMyNotifications: () =>
    apiClient
      .get<
        {
          id: string
          action: string
          entityName: string
          entityId: string | null
          newValues: Record<string, unknown> | null
          createdAt: string
        }[]
      >('/notifications/me')
      .then((r) => (Array.isArray(r.data) ? r.data : [])),

  confirmDepositPayment: (id: string, payload?: { receiptReference?: string; note?: string }) =>
    apiClient
      .patch<{
        reservationId: string
        status: string
        depositStatus: string
        depositAmount: string
        alreadyPaid: boolean
      }>(`/reservations/${id}/deposit-payment/confirm`, payload ?? {})
      .then((r) => r.data),

  cancel: (id: string, _reason?: string) =>
    apiClient.patch<Reservation>(`/reservations/${id}/cancel`).then((r) => r.data),

  assignTable: (id: string, tableId: string) =>
    apiClient
      .patch<Reservation>(`/reservations/${id}/table/${tableId}`)
      .then((r) => r.data),
}
