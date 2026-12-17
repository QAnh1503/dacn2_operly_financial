'use client'

import { useState } from 'react'
import { Pressable, StyleSheet, Text, View } from 'react-native'
import { Clock3 } from 'lucide-react-native'
import type { Locale } from '../../../i18n/translations'
import { reservations, type ReservationStatus } from '../../../data/operations'
import { copy, Panel, ScreenFrame, Stat, styles, Tag } from '../ai/shared'

const statuses: (ReservationStatus | 'ALL')[] = ['ALL', 'PENDING', 'CONFIRMED', 'COMPLETED', 'CANCELLED']
const viStatus: Record<string, string> = {
  ALL: 'Tất cả',
  PENDING: 'Đang chờ',
  CONFIRMED: 'Đã xác nhận',
  COMPLETED: 'Hoàn tất',
  CANCELLED: 'Đã hủy',
  PAID: 'Đã thanh toán',
  REFUNDED: 'Đã hoàn tiền',
}
const tone = (status: string) =>
  status === 'CONFIRMED' || status === 'COMPLETED' || status === 'PAID'
    ? 'green'
    : status === 'CANCELLED' || status === 'REFUNDED'
      ? 'gray'
      : 'orange'
const currency = (amount: number) => `₫${amount.toLocaleString('en-US')}`

export function ReservationManagementScreen({ locale }: { locale: Locale }) {
  const [filter, setFilter] = useState<(typeof statuses)[number]>('ALL')
  const [states, setStates] = useState<Record<string, ReservationStatus>>({})
  const shown = reservations.filter(
    (reservation) => filter === 'ALL' || (states[reservation.reservation_code] ?? reservation.status) === filter,
  )
  const label = (status: string) => (locale === 'VI' ? (viStatus[status] ?? status) : status.replaceAll('_', ' '))

  return (
    <ScreenFrame
      locale={locale}
      title={copy(locale, 'Reservation Management', 'Quản lý đặt bàn')}
      subtitle={copy(
        locale,
        'Reservation records, deposit status, and arrival timing.',
        'Thông tin đặt bàn, tiền cọc và thời gian khách đến.',
      )}
    >
      <View style={styles.statGrid}>
        <Stat
          label={copy(locale, 'Tonight', 'Tối nay')}
          value={`${reservations.length}`}
          detail={copy(locale, 'Reservations scheduled', 'Lượt đặt bàn đã lên lịch')}
        />
        <Stat
          label={copy(locale, 'Guests expected', 'Khách dự kiến')}
          value={`${reservations.reduce((sum, item) => sum + item.party_size, 0)}`}
          detail={copy(locale, 'Across all reservations', 'Tổng số khách')}
        />
        <Stat
          label={copy(locale, 'Pending deposits', 'Tiền cọc đang chờ')}
          value={`${reservations.filter((item) => item.deposit_status === 'PENDING').length}`}
          detail={copy(locale, 'Verify before arrival', 'Xác nhận trước giờ đến')}
        />
      </View>

      <View style={reservationStyles.lock}>
        <Clock3 size={15} color="#D97706" />
        <Text style={reservationStyles.lockText}>
          {copy(
            locale,
            'Auto-lock buffer: tables are held 30 minutes before the reservation time.',
            'Thời gian giữ bàn tự động: bàn được khóa trước giờ đặt 30 phút.',
          )}
        </Text>
      </View>

      <Panel title={copy(locale, 'Upcoming reservations', 'Lượt đặt bàn sắp tới')}>
        <View style={[styles.row, { flexWrap: 'wrap', gap: 6, marginBottom: 12 }]}>
          {statuses.map((status) => (
            <Pressable
              key={status}
              accessibilityRole="button"
              accessibilityState={{ selected: filter === status }}
              onPress={() => setFilter(status)}
              style={({ pressed, hovered }: { pressed: boolean; hovered?: boolean }) => [
                reservationStyles.filter,
                {
                  backgroundColor: filter === status ? '#FFF3E8' : hovered ? '#F9FAFB' : '#F4F5F6',
                  borderColor: filter === status || hovered ? '#FF6B00' : 'transparent',
                  transform: [{ scale: pressed ? 0.98 : 1 }],
                },
              ]}
            >
              <Text style={{ color: filter === status ? '#E96500' : '#717782', fontSize: 9, fontWeight: '700' }}>
                {label(status)}
              </Text>
            </Pressable>
          ))}
        </View>

        {shown.map((reservation) => {
          const current = states[reservation.reservation_code] ?? reservation.status
          return (
            <View key={reservation.reservation_code} style={reservationStyles.card}>
              <View style={reservationStyles.top}>
                <View style={{ flex: 1 }}>
                  <Text style={reservationStyles.name}>{reservation.guest_name}</Text>
                  <Text style={reservationStyles.meta}>
                    {reservation.guest_phone} · {reservation.reservation_code}
                  </Text>
                </View>
                <Tag tone={tone(current) as any}>{label(current)}</Tag>
              </View>

              <View style={reservationStyles.details}>
                <Text style={reservationStyles.detail}>
                  {reservation.reservation_time} · {reservation.party_size} {copy(locale, 'guests', 'khách')}
                </Text>
                <Text style={reservationStyles.detail}>
                  {reservation.table_number} · {currency(reservation.deposit_amount)}
                </Text>
              </View>

              <Text style={reservationStyles.request}>
                {copy(locale, 'Request', 'Yêu cầu')}:{' '}
                {locale === 'VI'
                  ? ({
                      'Birthday setup': 'Chuẩn bị trang trí sinh nhật',
                      'Window seat': 'Bàn cạnh cửa sổ',
                      'High chair needed': 'Cần ghế trẻ em',
                      'No special request': 'Không có yêu cầu đặc biệt',
                    } as Record<string, string>)[reservation.special_request] ?? reservation.special_request
                  : reservation.special_request}
              </Text>

              <View style={reservationStyles.actions}>
                <Tag tone={tone(reservation.deposit_status) as any}>
                  {copy(locale, 'Deposit', 'Tiền cọc')}: {label(reservation.deposit_status)}
                </Tag>
                {current === 'PENDING' ? (
                  <Pressable
                    accessibilityRole="button"
                    onPress={() =>
                      setStates((previous) => ({ ...previous, [reservation.reservation_code]: 'CONFIRMED' }))
                    }
                    style={({ pressed }: { pressed: boolean }) => [
                      reservationStyles.action,
                      { transform: [{ scale: pressed ? 0.98 : 1 }] },
                    ]}
                  >
                    <Text style={reservationStyles.actionText}>{copy(locale, 'Confirm', 'Xác nhận')}</Text>
                  </Pressable>
                ) : null}
              </View>
            </View>
          )
        })}
      </Panel>
    </ScreenFrame>
  )
}

const reservationStyles = StyleSheet.create({
  lock: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    padding: 11,
    borderRadius: 10,
    backgroundColor: '#FFFAEB',
    borderWidth: 1,
    borderColor: '#FDE7B0',
    marginBottom: 14,
  },
  lockText: { flex: 1, fontSize: 10, color: '#7C5B16', lineHeight: 15 },
  filter: { paddingHorizontal: 9, paddingVertical: 7, borderRadius: 8, borderWidth: 1 },
  card: { borderWidth: 1, borderColor: '#ECEEF1', borderRadius: 12, padding: 13, marginBottom: 9 },
  top: { flexDirection: 'row', alignItems: 'flex-start', gap: 8 },
  name: { fontSize: 12, fontWeight: '800', color: '#0F0F12' },
  meta: { fontSize: 9, color: '#9298A3', marginTop: 4 },
  details: { flexDirection: 'row', flexWrap: 'wrap', gap: 15, marginTop: 10 },
  detail: { fontSize: 10, fontWeight: '600', color: '#555D69' },
  request: { fontSize: 10, color: '#707784', marginTop: 8 },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8,
    justifyContent: 'space-between',
    marginTop: 10,
  },
  action: { paddingHorizontal: 10, paddingVertical: 7, backgroundColor: '#FF6B00', borderRadius: 8 },
  actionText: { fontSize: 9, fontWeight: '800', color: '#FFFFFF' },
})