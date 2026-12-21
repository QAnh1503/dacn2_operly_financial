// @ts-nocheck
'use client'

import { useMemo, useState } from 'react'
import { ActivityIndicator, Pressable, StyleSheet, Text, TextInput, View } from 'react-native'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { ChevronLeft, ChevronRight, Clock3, Search, X } from 'lucide-react-native'
import type { Locale } from '../../../i18n/translations'
import { reservationService } from '@/services/modules/reservationService'
import { copy, Panel, ScreenFrame, Stat, styles, Tag } from '../ai/shared'

type ReservationStatus = 'PENDING' | 'CONFIRMED' | 'COMPLETED' | 'CANCELLED'

const PAGE_SIZE = 8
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
const currency = (amount: number | string) =>
  `$${Number(amount || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`

export function ReservationManagementScreen({ locale }: { locale: Locale }) {
  const queryClient = useQueryClient()
  const [filter, setFilter] = useState<(typeof statuses)[number]>('ALL')
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)

  const resQuery = useQuery({
    queryKey: ['manager', 'reservations'],
    queryFn: () => reservationService.getAll(),
  })

  const confirmMutation = useMutation({
    mutationFn: (id: string) => reservationService.confirm(id),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['manager', 'reservations'] })
    },
  })

  const reservations = useMemo(() => (Array.isArray(resQuery.data) ? resQuery.data : []), [resQuery.data])

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return reservations.filter((r: any) => {
      const matchStatus = filter === 'ALL' || r.status === filter
      const matchSearch =
        !q ||
        String(r.guestName ?? '').toLowerCase().includes(q) ||
        String(r.guestPhone ?? '').toLowerCase().includes(q)
      return matchStatus && matchSearch
    })
  }, [reservations, filter, search])

  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const safePage = Math.min(page, pageCount)
  const shown = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE)

  const label = (status: string) => (locale === 'VI' ? (viStatus[status] ?? status) : status.replaceAll('_', ' '))

  return (
    <ScreenFrame
      locale={locale}
      title={copy(locale, 'Reservation Management', 'Quản lý đặt bàn')}
      subtitle={copy(
        locale,
        'Search by guest name, paginate, and approve pending reservations.',
        'Tìm kiếm theo tên khách hàng, phân trang và phê duyệt đơn đặt bàn.',
      )}
    >
      <View style={styles.statGrid}>
        <Stat
          label={copy(locale, 'Total', 'Tổng đặt bàn')}
          value={`${reservations.length}`}
          detail={copy(locale, 'Reservations scheduled', 'Lượt đặt bàn đã lên lịch')}
        />
        <Stat
          label={copy(locale, 'Guests expected', 'Khách dự kiến')}
          value={`${reservations.reduce((sum: number, item: any) => sum + Number(item.partySize || 0), 0)}`}
          detail={copy(locale, 'Across all reservations', 'Tổng số khách')}
        />
        <Stat
          label={copy(locale, 'Pending approval', 'Chờ phê duyệt')}
          value={`${reservations.filter((item: any) => item.status === 'PENDING').length}`}
          detail={copy(locale, 'Needs confirmation', 'Cần xác nhận')}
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
        <View style={reservationStyles.searchWrap}>
          <Search size={14} color="#9298A3" />
          <TextInput
            value={search}
            onChangeText={(txt) => {
              setSearch(txt)
              setPage(1)
            }}
            placeholder={copy(locale, 'Search by customer name or phone...', 'Tìm theo tên khách hàng hoặc SĐT...')}
            placeholderTextColor="#9298A3"
            style={reservationStyles.searchInput}
          />
          {search ? (
            <Pressable onPress={() => { setSearch(''); setPage(1) }}>
              <X size={14} color="#9298A3" />
            </Pressable>
          ) : null}
        </View>

        <View style={[styles.row, { flexWrap: 'wrap', gap: 6, marginBottom: 12 }]}>
          {statuses.map((status) => (
            <Pressable
              key={status}
              accessibilityRole="button"
              accessibilityState={{ selected: filter === status }}
              onPress={() => {
                setFilter(status)
                setPage(1)
              }}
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

        {resQuery.isLoading ? (
          <View style={{ padding: 24, alignItems: 'center' }}>
            <ActivityIndicator color="#FF6B00" />
          </View>
        ) : null}

        {shown.map((reservation: any) => {
          const current = reservation.status
          return (
            <View key={reservation.id} style={reservationStyles.card}>
              <View style={reservationStyles.top}>
                <View style={{ flex: 1 }}>
                  <Text style={reservationStyles.name}>{reservation.guestName}</Text>
                  <Text style={reservationStyles.meta}>
                    {reservation.guestPhone} · {reservation.id.slice(0, 8)}
                  </Text>
                </View>
                <Tag tone={tone(current) as any}>{label(current)}</Tag>
              </View>

              <View style={reservationStyles.details}>
                <Text style={reservationStyles.detail}>
                  {reservation.reservationTime ? new Date(reservation.reservationTime).toLocaleString() : '--'} · {reservation.partySize} {copy(locale, 'guests', 'khách')}
                </Text>
                <Text style={reservationStyles.detail}>
                  {currency(reservation.depositAmount)}
                </Text>
              </View>

              {reservation.specialRequest ? (
                <Text style={reservationStyles.request}>
                  {copy(locale, 'Request', 'Yêu cầu')}: {reservation.specialRequest}
                </Text>
              ) : null}

              <View style={reservationStyles.actions}>
                <Tag tone={tone(reservation.depositStatus) as any}>
                  {copy(locale, 'Deposit', 'Tiền cọc')}: {label(reservation.depositStatus)}
                </Tag>
                {current === 'PENDING' ? (
                  <Pressable
                    accessibilityRole="button"
                    disabled={confirmMutation.isPending}
                    onPress={() => confirmMutation.mutate(reservation.id)}
                    style={({ pressed }: { pressed: boolean }) => [
                      reservationStyles.action,
                      { transform: [{ scale: pressed ? 0.98 : 1 }] },
                    ]}
                  >
                    <Text style={reservationStyles.actionText}>{copy(locale, 'Approve', 'Phê duyệt')}</Text>
                  </Pressable>
                ) : null}
              </View>
            </View>
          )
        })}

        {!resQuery.isLoading && !shown.length ? (
          <Text style={reservationStyles.empty}>
            {copy(locale, 'No reservations found.', 'Không tìm thấy đơn đặt bàn.')}
          </Text>
        ) : null}

        {pageCount > 1 ? (
          <View style={reservationStyles.paginationRow}>
            <Pressable
              disabled={safePage <= 1}
              onPress={() => setPage((p) => Math.max(1, p - 1))}
              style={[reservationStyles.pageBtn, safePage <= 1 && { opacity: 0.5 }]}
            >
              <ChevronLeft size={14} color={safePage <= 1 ? '#CBD5E1' : '#374151'} />
              <Text style={reservationStyles.pageBtnText}>{copy(locale, 'Prev', 'Trước')}</Text>
            </Pressable>
            <Text style={reservationStyles.pageInfo}>
              {copy(locale, `Page ${safePage} / ${pageCount}`, `Trang ${safePage} / ${pageCount}`)} ({filtered.length})
            </Text>
            <Pressable
              disabled={safePage >= pageCount}
              onPress={() => setPage((p) => Math.min(pageCount, p + 1))}
              style={[reservationStyles.pageBtn, safePage >= pageCount && { opacity: 0.5 }]}
            >
              <Text style={reservationStyles.pageBtnText}>{copy(locale, 'Next', 'Sau')}</Text>
              <ChevronRight size={14} color={safePage >= pageCount ? '#CBD5E1' : '#374151'} />
            </Pressable>
          </View>
        ) : null}
      </Panel>
    </ScreenFrame>
  )
}

const reservationStyles = StyleSheet.create({
  lock: { flexDirection: 'row', alignItems: 'center', gap: 9, padding: 11, borderRadius: 10, backgroundColor: '#FFFAEB', borderWidth: 1, borderColor: '#FDE7B0', marginBottom: 14 },
  lockText: { flex: 1, fontSize: 10, color: '#7C5B16', lineHeight: 15 },
  searchWrap: { flexDirection: 'row', alignItems: 'center', gap: 8, height: 38, paddingHorizontal: 10, borderWidth: 1, borderColor: '#ECEEF1', borderRadius: 9, marginBottom: 10, backgroundColor: '#FFFFFF' },
  searchInput: { flex: 1, fontSize: 11, color: '#111827', borderWidth: 0, backgroundColor: 'transparent' },
  filter: { paddingHorizontal: 9, paddingVertical: 7, borderRadius: 8, borderWidth: 1 },
  card: { borderWidth: 1, borderColor: '#ECEEF1', borderRadius: 12, padding: 13, marginBottom: 9 },
  top: { flexDirection: 'row', alignItems: 'flex-start', gap: 8 },
  name: { fontSize: 12, fontWeight: '800', color: '#0F0F12' },
  meta: { fontSize: 9, color: '#9298A3', marginTop: 4 },
  details: { flexDirection: 'row', flexWrap: 'wrap', gap: 15, marginTop: 10 },
  detail: { fontSize: 10, fontWeight: '600', color: '#555D69' },
  request: { fontSize: 10, color: '#707784', marginTop: 8 },
  actions: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 8, justifyContent: 'space-between', marginTop: 10 },
  action: { paddingHorizontal: 10, paddingVertical: 7, backgroundColor: '#FF6B00', borderRadius: 8 },
  actionText: { fontSize: 9, fontWeight: '800', color: '#FFFFFF' },
  empty: { padding: 20, textAlign: 'center', color: '#858B96', fontSize: 11 },
  paginationRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 14, paddingTop: 12, borderTopWidth: 1, borderColor: '#F0F1F3' },
  pageBtn: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 10, paddingVertical: 7, borderRadius: 8, borderWidth: 1, borderColor: '#E5E7EB', backgroundColor: '#FFFFFF' },
  pageBtnText: { fontSize: 10, fontWeight: '700', color: '#374151' },
  pageInfo: { fontSize: 10, fontWeight: '700', color: '#6B7280' },
})
