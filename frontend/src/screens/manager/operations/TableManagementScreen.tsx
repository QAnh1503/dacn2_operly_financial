'use client'

import { useState } from 'react'
import { Modal, Platform, Pressable, StyleSheet, Text, View, type ViewStyle } from 'react-native'
import { X } from 'lucide-react-native'
import type { Locale } from '../../../i18n/translations'
import { diningTables, type TableStatus } from '../../../data/operations'
import { copy, Panel, ScreenFrame, styles, Tag } from '../ai/shared'

const floorOptions = ['All Floors', 'Floor 1', 'Floor 2']
const viStatus: Record<string, string> = {
  AVAILABLE: 'Còn trống',
  RESERVED: 'Đã đặt',
  OCCUPIED: 'Đang sử dụng',
  CLEANING: 'Đang dọn',
}
const tone = (status: string) =>
  status === 'AVAILABLE' ? 'green' : status === 'OCCUPIED' ? 'orange' : status === 'RESERVED' ? 'blue' : 'gray'

const modalShadow: ViewStyle =
  Platform.select<ViewStyle>({
    web: { boxShadow: '0 20px 60px rgba(15, 15, 18, 0.18)' } as ViewStyle,
    default: {
      shadowColor: '#0F0F12',
      shadowOffset: { width: 0, height: 20 },
      shadowOpacity: 0.18,
      shadowRadius: 30,
      elevation: 12,
    },
  }) ?? {}

export function TableManagementScreen({ locale }: { locale: Locale }) {
  const [floor, setFloor] = useState('All Floors')
  const [statuses, setStatuses] = useState<Record<string, TableStatus>>({})
  const [selected, setSelected] = useState<string | null>(null)
  const shown = diningTables.filter((table) => floor === 'All Floors' || table.floor === floor)
  const table = diningTables.find((item) => item.table_number === selected)
  const count = (status: TableStatus) =>
    diningTables.filter((item) => (statuses[item.table_number] ?? item.status) === status).length
  const label = (status: string) => (locale === 'VI' ? (viStatus[status] ?? status) : status.replaceAll('_', ' '))
  const floorName = (value: string) => (locale === 'VI' ? (value === 'Floor 1' ? 'Tầng 1' : 'Tầng 2') : value)
  const cycleStatus = (tableNumber: string, status: TableStatus) =>
    setStatuses((previous) => ({
      ...previous,
      [tableNumber]: status === 'AVAILABLE' ? 'OCCUPIED' : status === 'OCCUPIED' ? 'CLEANING' : 'AVAILABLE',
    }))

  const activeOccupiedTable =
    table && (statuses[table.table_number] ?? table.status) === 'OCCUPIED' ? table : null

  return (
    <ScreenFrame
      locale={locale}
      title={copy(locale, 'Table Management', 'Quản lý bàn')}
      subtitle={copy(
        locale,
        'Live table status, QR tokens, and active dining sessions.',
        'Trạng thái bàn, mã QR và phiên ăn đang hoạt động.',
      )}
    >
      <View style={styles.statGrid}>
        {(['AVAILABLE', 'OCCUPIED', 'RESERVED', 'CLEANING'] as TableStatus[]).map((status) => (
          <View key={status} style={styles.stat}>
            <Text style={styles.statLabel}>{label(status)}</Text>
            <Text style={styles.statValue}>{count(status)}</Text>
          </View>
        ))}
      </View>

      <Panel
        title={copy(locale, 'Dining room tables', 'Bàn trong nhà hàng')}
        description={copy(
          locale,
          'Tap an occupied table to review its active dining session.',
          'Chọn bàn đang sử dụng để xem phiên ăn hiện tại.',
        )}
      >
        <View style={[styles.row, { flexWrap: 'wrap', gap: 7, marginBottom: 14 }]}>
          {floorOptions.map((option) => (
            <Pressable
              key={option}
              accessibilityRole="button"
              accessibilityState={{ selected: floor === option }}
              onPress={() => setFloor(option)}
              style={({ pressed, hovered }: { pressed: boolean; hovered?: boolean }) => [
                tableStyles.filter,
                {
                  backgroundColor: floor === option ? '#FFF3E8' : hovered ? '#F9FAFB' : '#F4F5F6',
                  borderColor: floor === option || hovered ? '#FF6B00' : 'transparent',
                  transform: [{ scale: pressed ? 0.98 : 1 }],
                },
              ]}
            >
              <Text style={tableStyles.filterText}>
                {locale === 'VI' ? (option === 'All Floors' ? 'Tất cả tầng' : option === 'Floor 1' ? 'Tầng 1' : 'Tầng 2') : option}
              </Text>
            </Pressable>
          ))}
        </View>

        <View style={tableStyles.grid}>
          {shown.map((item) => {
            const status = statuses[item.table_number] ?? item.status
            const occupied = status === 'OCCUPIED'
            return (
              <Pressable
                key={item.table_number}
                accessibilityRole="button"
                accessibilityLabel={`${item.table_number}, ${label(status)}, ${item.capacity} ${copy(locale, 'seats', 'chỗ')}`}
                onPress={() => (occupied ? setSelected(item.table_number) : cycleStatus(item.table_number, status))}
                style={({ pressed, hovered }: { pressed: boolean; hovered?: boolean }) => [
                  tableStyles.card,
                  {
                    borderColor: hovered || selected === item.table_number ? '#FF6B00' : '#ECEEF1',
                    backgroundColor: hovered ? '#FFF9F4' : '#FFFFFF',
                    transform: [{ scale: pressed ? 0.98 : hovered ? 1.01 : 1 }],
                  },
                ]}
              >
                <View style={tableStyles.cardHead}>
                  <Text style={tableStyles.tableNumber}>{item.table_number}</Text>
                  <Tag tone={tone(status) as any}>{label(status)}</Tag>
                </View>
                <Text style={tableStyles.meta}>
                  {floorName(item.floor)} · {item.capacity} {copy(locale, 'seats', 'chỗ')}
                </Text>
                <Text style={tableStyles.token}>
                  {copy(locale, 'QR token', 'Mã QR')}: {item.qr_code_token}
                </Text>
                {item.reservation_at ? (
                  <Text style={tableStyles.warning}>
                    {copy(locale, 'Reserved', 'Đặt lúc')} {item.reservation_at}
                  </Text>
                ) : null}
              </Pressable>
            )
          })}
        </View>
      </Panel>

      <Modal visible={Boolean(activeOccupiedTable)} transparent animationType="fade" onRequestClose={() => setSelected(null)}>
        <View style={tableStyles.overlay}>
          <Pressable
            accessibilityLabel={copy(locale, 'Close table details', 'Đóng chi tiết bàn')}
            onPress={() => setSelected(null)}
            style={tableStyles.backdrop}
          />
          {activeOccupiedTable ? (
            <View style={[tableStyles.modal, modalShadow]}>
              <View style={tableStyles.modalHead}>
                <View style={{ flex: 1 }}>
                  <Text style={tableStyles.title}>
                    {activeOccupiedTable.table_number} · {copy(locale, 'Active dining session', 'Phiên ăn hiện tại')}
                  </Text>
                  <Text style={tableStyles.meta}>
                    {floorName(activeOccupiedTable.floor)} · {activeOccupiedTable.capacity}{' '}
                    {copy(locale, 'seats', 'chỗ')} · {activeOccupiedTable.qr_code_token}
                  </Text>
                </View>
                <Pressable accessibilityLabel={copy(locale, 'Close', 'Đóng')} onPress={() => setSelected(null)}>
                  <X size={18} color="#68707D" />
                </Pressable>
              </View>

              <View style={tableStyles.session}>
                <Text style={tableStyles.sessionCode}>{activeOccupiedTable.session_code}</Text>
                <Text style={tableStyles.meta}>
                  {activeOccupiedTable.customer_count} {copy(locale, 'guests', 'khách')} ·{' '}
                  {copy(locale, 'Opened', 'Bắt đầu')}: {activeOccupiedTable.opened_at}
                </Text>
              </View>

              {activeOccupiedTable.reservation_at ? (
                <View style={tableStyles.alert}>
                  <Text style={tableStyles.alertText}>
                    {copy(
                      locale,
                      `Upcoming reservation at ${activeOccupiedTable.reservation_at}. The 30-minute table buffer is approaching; prepare to close this session or relocate the booking.`,
                      `Sắp đến lượt đặt bàn ${activeOccupiedTable.reservation_at}. Thời gian giữ bàn 30 phút đang đến gần; hãy kết thúc phiên hoặc chuyển bàn.`,
                    )}
                  </Text>
                </View>
              ) : null}

              <Pressable
                accessibilityRole="button"
                onPress={() => {
                  cycleStatus(activeOccupiedTable.table_number, 'OCCUPIED')
                  setSelected(null)
                }}
                style={tableStyles.complete}
              >
                <Text style={tableStyles.completeText}>
                  {copy(locale, 'Mark table for cleaning', 'Chuyển bàn sang trạng thái dọn')}
                </Text>
              </Pressable>
            </View>
          ) : null}
        </View>
      </Modal>
    </ScreenFrame>
  )
}

const tableStyles = StyleSheet.create({
  filter: { paddingHorizontal: 10, paddingVertical: 7, borderRadius: 8, borderWidth: 1 },
  filterText: { fontSize: 9, fontWeight: '700', color: '#606875' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  card: { flexBasis: 180, flexGrow: 1, minHeight: 108, padding: 12, borderRadius: 12, borderWidth: 1 },
  cardHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 7, flexWrap: 'wrap' },
  tableNumber: { fontSize: 12, fontWeight: '800', color: '#0F0F12' },
  meta: { fontSize: 9, color: '#727985', marginTop: 7 },
  token: { fontSize: 8, color: '#969CA6', marginTop: 7 },
  warning: { fontSize: 9, fontWeight: '700', color: '#D97706', marginTop: 6 },
  overlay: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 15, backgroundColor: 'rgba(15,15,18,.4)' },
  backdrop: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0 },
  modal: { width: '100%', maxWidth: 450, padding: 18, borderRadius: 16, backgroundColor: '#FFFFFF' },
  modalHead: { flexDirection: 'row', gap: 12, alignItems: 'flex-start' },
  title: { fontSize: 14, fontWeight: '800', color: '#0F0F12' },
  session: { marginTop: 14, padding: 13, borderRadius: 10, backgroundColor: '#F8F9FA' },
  sessionCode: { fontSize: 11, fontWeight: '800', color: '#0F0F12' },
  alert: { marginTop: 10, padding: 11, backgroundColor: '#FFFAEB', borderRadius: 9, borderWidth: 1, borderColor: '#FDE7B0' },
  alertText: { fontSize: 10, lineHeight: 16, color: '#7C5B16' },
  complete: { marginTop: 14, minHeight: 40, alignItems: 'center', justifyContent: 'center', borderRadius: 9, backgroundColor: '#FF6B00' },
  completeText: { fontSize: 10, fontWeight: '800', color: '#FFFFFF' },
})