// @ts-nocheck
'use client'

import { useMemo, useState } from 'react'
import { ActivityIndicator, Modal, Platform, Pressable, StyleSheet, Text, TextInput, View, type ViewStyle } from 'react-native'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Plus, Trash2, X } from 'lucide-react-native'
import type { Locale } from '../../../i18n/translations'
import { tableService } from '@/services/modules/tableService'
import { extractBackendErrorMessage } from '@/utils/waiterAssignment'
import type { TableStatus } from '@/types/table.types'
import { copy, Panel, ScreenFrame, styles, Tag } from '../ai/shared'

const STATUS_LIST: TableStatus[] = ['AVAILABLE', 'OCCUPIED', 'RESERVED', 'CLEANING']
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
  const queryClient = useQueryClient()
  const [floor, setFloor] = useState<string>('ALL')
  const [selectedTable, setSelectedTable] = useState<any | null>(null)
  const [createOpen, setCreateOpen] = useState(false)
  const [formNumber, setFormNumber] = useState('')
  const [formFloor, setFormFloor] = useState('1')
  const [formCapacity, setFormCapacity] = useState('4')
  const [formStatus, setFormStatus] = useState<TableStatus>('AVAILABLE')
  const [errorText, setErrorText] = useState('')

  const tablesQuery = useQuery({
    queryKey: ['manager', 'tables'],
    queryFn: () => tableService.getAll(),
  })

  const invalidateAll = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ['manager', 'tables'] }),
      queryClient.invalidateQueries({ queryKey: ['waiter', 'tables'] }),
    ])
  }

  const createMutation = useMutation({
    mutationFn: (payload: { tableNumber: string; floor: number; capacity: number }) =>
      tableService.create(payload),
    onSuccess: () => {
      void invalidateAll()
      setCreateOpen(false)
      setErrorText('')
    },
    onError: (err: any) => {
      setErrorText(extractBackendErrorMessage(err, 'Failed to create table'))
    },
  })

  const updateMutation = useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: any }) => tableService.update(id, payload),
    onSuccess: () => {
      void invalidateAll()
      setSelectedTable(null)
      setErrorText('')
    },
    onError: (err: any) => {
      setErrorText(extractBackendErrorMessage(err, 'Failed to update table'))
    },
  })

  const deleteMutation = useMutation({
    mutationFn: (id: string) => tableService.delete(id),
    onSuccess: () => {
      void invalidateAll()
      setSelectedTable(null)
      setErrorText('')
    },
    onError: (err: any) => {
      setErrorText(extractBackendErrorMessage(err, 'Cannot delete table'))
    },
  })

  const diningTables = useMemo(
    () => (Array.isArray(tablesQuery.data) ? tablesQuery.data : []),
    [tablesQuery.data],
  )

  const floorNumbers = useMemo(
    () =>
      [...new Set(diningTables.map((t: any) => Number(t.floor)).filter((f) => Number.isFinite(f)))].sort(
        (a, b) => a - b,
      ),
    [diningTables],
  )

  const shown = useMemo(
    () =>
      diningTables
        .filter((table: any) => floor === 'ALL' || String(table.floor) === floor)
        .slice()
        .sort((a: any, b: any) =>
          String(a.tableNumber ?? '').localeCompare(String(b.tableNumber ?? ''), undefined, {
            numeric: true,
            sensitivity: 'base',
          }),
        ),
    [diningTables, floor],
  )

  const count = (status: TableStatus) => diningTables.filter((item: any) => item.status === status).length
  const label = (status: string) => (locale === 'VI' ? (viStatus[status] ?? status) : status.replaceAll('_', ' '))
  const floorName = (value: number) => (locale === 'VI' ? `Tầng ${value}` : `Floor ${value}`)

  const openCreate = () => {
    setFormNumber('')
    setFormFloor(floor !== 'ALL' ? floor : '1')
    setFormCapacity('4')
    setErrorText('')
    setCreateOpen(true)
  }

  const openEdit = (item: any) => {
    setFormNumber(String(item.tableNumber ?? ''))
    setFormFloor(String(item.floor ?? 1))
    setFormCapacity(String(item.capacity ?? 4))
    setFormStatus(item.status ?? 'AVAILABLE')
    setErrorText('')
    setSelectedTable(item)
  }

  const handleCreate = () => {
    if (!formNumber.trim()) {
      setErrorText(copy(locale, 'Table number is required', 'Vui lòng nhập số bàn'))
      return
    }
    createMutation.mutate({
      tableNumber: formNumber.trim(),
      floor: Math.max(1, Number(formFloor) || 1),
      capacity: Math.max(1, Number(formCapacity) || 4),
    })
  }

  const handleUpdate = () => {
    if (!selectedTable) return
    updateMutation.mutate({
      id: selectedTable.id,
      payload: {
        tableNumber: formNumber.trim() || selectedTable.tableNumber,
        floor: Math.max(1, Number(formFloor) || 1),
        capacity: Math.max(1, Number(formCapacity) || 4),
        status: formStatus,
      },
    })
  }

  return (
    <ScreenFrame
      locale={locale}
      title={copy(locale, 'Table Management', 'Quản lý bàn')}
      subtitle={copy(
        locale,
        'Manage floors, tables, capacity, and table statuses.',
        'Quản lý tầng, danh sách bàn, sức chứa và trạng thái bàn.',
      )}
    >
      <View style={styles.statGrid}>
        {STATUS_LIST.map((status) => (
          <View key={status} style={styles.stat}>
            <Text style={styles.statLabel}>{label(status)}</Text>
            <Text style={styles.statValue}>{count(status)}</Text>
          </View>
        ))}
      </View>

      {tablesQuery.isError ? (
        <View style={[tableStyles.feedbackBanner, tableStyles.feedbackError]}>
          <Text style={[tableStyles.feedbackText, tableStyles.feedbackErrorText]}>
            {copy(
              locale,
              'Could not load restaurant tables from backend.',
              'Không tải được danh sách bàn từ backend.',
            )}
          </Text>
          <Pressable onPress={() => void tablesQuery.refetch()} style={tableStyles.retrySmallBtn}>
            <Text style={tableStyles.retrySmallText}>{copy(locale, 'Retry', 'Thử lại')}</Text>
          </Pressable>
        </View>
      ) : null}

      <Panel
        title={copy(locale, 'Dining room tables', 'Bàn trong nhà hàng')}
        description={copy(
          locale,
          'Click any table to view details, update status, edit properties, or remove it.',
          'Nhấn vào bàn bất kỳ để xem thông tin, cập nhật trạng thái hoặc chỉnh sửa.',
        )}
      >
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 8, marginBottom: 14 }}>
          <View style={[styles.row, { flexWrap: 'wrap', gap: 7 }]}>
            <Pressable
              key="ALL"
              accessibilityRole="button"
              onPress={() => setFloor('ALL')}
              style={[
                tableStyles.filter,
                {
                  backgroundColor: floor === 'ALL' ? '#FFF7ED' : '#F3F4F6',
                  borderColor: floor === 'ALL' ? '#D95D16' : '#E5E7E8',
                },
              ]}
            >
              <Text style={[tableStyles.filterText, floor === 'ALL' && { color: '#B9470C' }]}>
                {copy(locale, 'All Floors', 'Tất cả tầng')} ({diningTables.length})
              </Text>
            </Pressable>

            {floorNumbers.map((num) => {
              const active = floor === String(num)
              const floorCount = diningTables.filter((t: any) => Number(t.floor) === num).length
              return (
                <Pressable
                  key={String(num)}
                  accessibilityRole="button"
                  onPress={() => setFloor(String(num))}
                  style={[
                    tableStyles.filter,
                    {
                      backgroundColor: active ? '#FFF7ED' : '#F3F4F6',
                      borderColor: active ? '#D95D16' : '#E5E7E8',
                    },
                  ]}
                >
                  <Text style={[tableStyles.filterText, active && { color: '#B9470C' }]}>
                    {floorName(num)} ({floorCount})
                  </Text>
                </Pressable>
              )
            })}
          </View>

          <Pressable accessibilityRole="button" onPress={openCreate} style={tableStyles.addButton}>
            <Plus size={14} color="#FFFFFF" />
            <Text style={tableStyles.addButtonText}>{copy(locale, 'Add Table', 'Thêm bàn')}</Text>
          </Pressable>
        </View>

        {tablesQuery.isLoading ? (
          <View style={{ padding: 24, alignItems: 'center' }}>
            <ActivityIndicator color="#D95D16" />
          </View>
        ) : null}

        <View style={tableStyles.grid}>
          {shown.map((item: any) => (
            <Pressable
              key={item.id}
              accessibilityRole="button"
              onPress={() => openEdit(item)}
              style={({ pressed, hovered }: { pressed: boolean; hovered?: boolean }) => [
                tableStyles.card,
                {
                  borderColor: hovered || selectedTable?.id === item.id ? '#D95D16' : '#E5E7E8',
                  backgroundColor: hovered ? '#FAF8F5' : '#FFFFFF',
                  transform: [{ scale: pressed ? 0.98 : 1 }],
                },
              ]}
            >
              <View style={tableStyles.cardHead}>
                <Text style={tableStyles.tableNumber}>
                  {copy(locale, 'Table', 'Bàn')} {item.tableNumber}
                </Text>
                <Tag tone={tone(item.status) as any}>{label(item.status)}</Tag>
              </View>

              <Text style={tableStyles.meta}>
                {floorName(item.floor)} · {item.capacity} {copy(locale, 'seats', 'chỗ')}
              </Text>

              <Text style={tableStyles.token}>
                {copy(locale, 'Active sessions', 'Phiên đang mở')}: {item.diningSessions?.length ?? 0}
              </Text>
            </Pressable>
          ))}
        </View>
      </Panel>

      {/* Create Table Modal */}
      <Modal visible={createOpen} transparent animationType="fade" onRequestClose={() => setCreateOpen(false)}>
        <View style={tableStyles.overlay}>
          <Pressable onPress={() => setCreateOpen(false)} style={tableStyles.backdrop} />
          <View style={[tableStyles.modal, modalShadow]}>
            <View style={tableStyles.modalHead}>
              <Text style={tableStyles.title}>{copy(locale, 'Add New Table', 'Thêm bàn mới')}</Text>
              <Pressable onPress={() => setCreateOpen(false)}><X size={18} color="#68707D" /></Pressable>
            </View>

            <Text style={tableStyles.fieldLabel}>{copy(locale, 'Table Number / Name', 'Số bàn / Tên bàn')}</Text>
            <TextInput value={formNumber} onChangeText={setFormNumber} placeholder="31" style={tableStyles.input} />

            <View style={{ flexDirection: 'row', gap: 10 }}>
              <View style={{ flex: 1 }}>
                <Text style={tableStyles.fieldLabel}>{copy(locale, 'Floor', 'Tầng')}</Text>
                <TextInput value={formFloor} onChangeText={setFormFloor} keyboardType="numeric" style={tableStyles.input} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={tableStyles.fieldLabel}>{copy(locale, 'Capacity (seats)', 'Số chỗ ngồi')}</Text>
                <TextInput value={formCapacity} onChangeText={setFormCapacity} keyboardType="numeric" style={tableStyles.input} />
              </View>
            </View>

            {errorText ? <Text style={tableStyles.errorText}>{errorText}</Text> : null}

            <Pressable onPress={handleCreate} disabled={createMutation.isPending} style={tableStyles.complete}>
              <Text style={tableStyles.completeText}>{copy(locale, 'Create Table', 'Tạo bàn')}</Text>
            </Pressable>
          </View>
        </View>
      </Modal>

      {/* Table Detail / Edit / Delete Modal */}
      <Modal visible={Boolean(selectedTable)} transparent animationType="fade" onRequestClose={() => setSelectedTable(null)}>
        <View style={tableStyles.overlay}>
          <Pressable onPress={() => setSelectedTable(null)} style={tableStyles.backdrop} />
          {selectedTable ? (
            <View style={[tableStyles.modal, modalShadow]}>
              <View style={tableStyles.modalHead}>
                <View style={{ flex: 1 }}>
                  <Text style={tableStyles.title}>
                    {copy(locale, 'Table', 'Bàn')} {selectedTable.tableNumber} · {copy(locale, 'Details & Edit', 'Chi tiết & Chỉnh sửa')}
                  </Text>
                  <Text style={tableStyles.meta}>
                    {floorName(selectedTable.floor)} · {copy(locale, 'Active sessions', 'Phiên đang mở')}: {selectedTable.diningSessions?.length ?? 0}
                  </Text>
                </View>
                <Pressable onPress={() => setSelectedTable(null)}><X size={18} color="#68707D" /></Pressable>
              </View>

              <Text style={tableStyles.fieldLabel}>{copy(locale, 'Table Number / Name', 'Số bàn / Tên bàn')}</Text>
              <TextInput value={formNumber} onChangeText={setFormNumber} style={tableStyles.input} />

              <View style={{ flexDirection: 'row', gap: 10 }}>
                <View style={{ flex: 1 }}>
                  <Text style={tableStyles.fieldLabel}>{copy(locale, 'Floor', 'Tầng')}</Text>
                  <TextInput value={formFloor} onChangeText={setFormFloor} keyboardType="numeric" style={tableStyles.input} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={tableStyles.fieldLabel}>{copy(locale, 'Capacity (seats)', 'Số chỗ ngồi')}</Text>
                  <TextInput value={formCapacity} onChangeText={setFormCapacity} keyboardType="numeric" style={tableStyles.input} />
                </View>
              </View>

              <Text style={tableStyles.fieldLabel}>{copy(locale, 'Status', 'Trạng thái')}</Text>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: 12 }}>
                {STATUS_LIST.map((st) => (
                  <Pressable
                    key={st}
                    onPress={() => setFormStatus(st)}
                    style={[
                      tableStyles.filter,
                      {
                        backgroundColor: formStatus === st ? '#FFF7ED' : '#F3F4F6',
                        borderColor: formStatus === st ? '#D95D16' : '#E5E7E8',
                      },
                    ]}
                  >
                    <Text style={{ fontSize: 10, fontWeight: '700', color: formStatus === st ? '#B9470C' : '#4B5563' }}>
                      {label(st)}
                    </Text>
                  </Pressable>
                ))}
              </View>

              {errorText ? <Text style={tableStyles.errorText}>{errorText}</Text> : null}

              <View style={{ flexDirection: 'row', gap: 10, marginTop: 6 }}>
                <Pressable
                  onPress={() => deleteMutation.mutate(selectedTable.id)}
                  disabled={deleteMutation.isPending}
                  style={tableStyles.deleteBtn}
                >
                  <Trash2 size={14} color="#DC2626" />
                  <Text style={tableStyles.deleteBtnText}>{copy(locale, 'Delete', 'Xóa')}</Text>
                </Pressable>
                <Pressable
                  onPress={handleUpdate}
                  disabled={updateMutation.isPending}
                  style={[tableStyles.complete, { flex: 1, marginTop: 0 }]}
                >
                  <Text style={tableStyles.completeText}>{copy(locale, 'Save Changes', 'Lưu thay đổi')}</Text>
                </Pressable>
              </View>
            </View>
          ) : null}
        </View>
      </Modal>
    </ScreenFrame>
  )
}

const tableStyles = StyleSheet.create({
  feedbackBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: 1,
    marginBottom: 12,
  },
  feedbackError: { backgroundColor: '#FEF2F2', borderColor: '#FECACA' },
  feedbackText: { flex: 1, fontSize: 12, fontWeight: '700' },
  feedbackErrorText: { color: '#B91C1C' },
  retrySmallBtn: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 7,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#FECACA',
  },
  retrySmallText: { fontSize: 11, fontWeight: '800', color: '#B91C1C' },

  filter: { paddingHorizontal: 10, paddingVertical: 7, borderRadius: 8, borderWidth: 1 },
  filterText: { fontSize: 10, fontWeight: '700', color: '#57534E' },
  addButton: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 12, paddingVertical: 8, borderRadius: 9, backgroundColor: '#D95D16' },
  addButtonText: { fontSize: 11, fontWeight: '700', color: '#FFFFFF' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  card: { flexBasis: 195, flexGrow: 1, minHeight: 100, padding: 12, borderRadius: 12, borderWidth: 1 },
  cardHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 7, flexWrap: 'wrap' },
  tableNumber: { fontSize: 13, fontWeight: '800', color: '#1C1917' },
  meta: { fontSize: 11, color: '#6B7280', marginTop: 6 },
  token: { fontSize: 10, color: '#9CA3AF', marginTop: 9 },

  overlay: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 15, backgroundColor: 'rgba(28,25,23,0.45)' },
  backdrop: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0 },
  modal: { width: '100%', maxWidth: 480, maxHeight: '92%', padding: 20, borderRadius: 16, backgroundColor: '#FFFFFF' },
  modalHead: { flexDirection: 'row', gap: 12, alignItems: 'flex-start', marginBottom: 14 },
  title: { fontSize: 15, fontWeight: '800', color: '#1C1917' },
  fieldLabel: { fontSize: 10, fontWeight: '700', color: '#4B5563', marginBottom: 5 },
  input: { height: 38, borderWidth: 1, borderColor: '#E5E7EB', borderRadius: 8, paddingHorizontal: 10, marginBottom: 12, color: '#111827', backgroundColor: '#FFFFFF' },
  errorText: { fontSize: 11, color: '#DC2626', marginBottom: 8 },
  complete: { marginTop: 8, minHeight: 40, alignItems: 'center', justifyContent: 'center', borderRadius: 9, backgroundColor: '#D95D16' },
  completeText: { fontSize: 11, fontWeight: '800', color: '#FFFFFF' },
  deleteBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingHorizontal: 14, minHeight: 40, borderRadius: 9, borderWidth: 1, borderColor: '#FECACA', backgroundColor: '#FEF2F2' },
  deleteBtnText: { fontSize: 11, fontWeight: '700', color: '#DC2626' },
})
