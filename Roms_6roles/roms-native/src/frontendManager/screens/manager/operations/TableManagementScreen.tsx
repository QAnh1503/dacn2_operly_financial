// @ts-nocheck
'use client'

import { useMemo, useState } from 'react'
import { ActivityIndicator, Modal, Platform, Pressable, StyleSheet, Text, TextInput, View, type ViewStyle } from 'react-native'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { ChevronLeft, ChevronRight, Plus, Trash2, X } from 'lucide-react-native'
import type { Locale } from '../../../i18n/translations'
import { tableService } from '@/services/modules/tableService'
import type { TableStatus } from '@/types/table.types'
import { copy, Panel, ScreenFrame, styles, Tag } from '../ai/shared'

const PAGE_SIZE = 12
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
  const [floor, setFloor] = useState('All Floors')
  const [page, setPage] = useState(1)
  const [selectedTable, setSelectedTable] = useState<any | null>(null)
  const [createOpen, setCreateOpen] = useState(false)
  const [formNumber, setFormNumber] = useState('')
  const [formFloor, setFormFloor] = useState(1)
  const [formCapacity, setFormCapacity] = useState('4')
  const [formStatus, setFormStatus] = useState<TableStatus>('AVAILABLE')
  const [errorText, setErrorText] = useState('')

  const tablesQuery = useQuery({
    queryKey: ['manager', 'tables'],
    queryFn: () => tableService.getAll(),
  })

  const createMutation = useMutation({
    mutationFn: (payload: { tableNumber: string; floor: number; capacity: number }) =>
      tableService.create(payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['manager', 'tables'] })
      setCreateOpen(false)
      setErrorText('')
    },
    onError: (err: any) => {
      setErrorText(err?.response?.data?.message || err?.message || 'Failed to create table')
    },
  })

  const updateMutation = useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: any }) => tableService.update(id, payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['manager', 'tables'] })
      setSelectedTable(null)
      setErrorText('')
    },
    onError: (err: any) => {
      setErrorText(err?.response?.data?.message || err?.message || 'Failed to update table')
    },
  })

  const deleteMutation = useMutation({
    mutationFn: (id: string) => tableService.delete(id),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['manager', 'tables'] })
      setSelectedTable(null)
      setErrorText('')
    },
    onError: (err: any) => {
      setErrorText(err?.response?.data?.message || err?.message || 'Cannot delete table')
    },
  })

  const diningTables = useMemo(() => (Array.isArray(tablesQuery.data) ? tablesQuery.data : []), [tablesQuery.data])
  const availableFloors = useMemo(() => {
    const set = new Set<number>(diningTables.map((t: any) => Number(t.floor || 1)))
    if (!set.size) set.add(1)
    return Array.from(set).sort((a, b) => a - b)
  }, [diningTables])

  const floorOptions = useMemo(
    () => ['All Floors', ...availableFloors.map((f) => `Floor ${f}`)],
    [availableFloors],
  )

  const filtered = useMemo(
    () => diningTables.filter((table: any) => floor === 'All Floors' || `Floor ${table.floor}` === floor),
    [diningTables, floor],
  )

  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const safePage = Math.min(page, pageCount)
  const shown = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE)

  const count = (status: TableStatus) => diningTables.filter((item: any) => item.status === status).length
  const label = (status: string) => (locale === 'VI' ? (viStatus[status] ?? status) : status.replaceAll('_', ' '))
  const floorName = (value: number) => (locale === 'VI' ? `Tầng ${value}` : `Floor ${value}`)

  const openCreate = () => {
    setFormNumber('')
    setFormFloor(availableFloors[0] ?? 1)
    setFormCapacity('4')
    setErrorText('')
    setCreateOpen(true)
  }

  const openEdit = (item: any) => {
    setFormNumber(String(item.tableNumber ?? ''))
    setFormFloor(Number(item.floor ?? 1))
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
        'Create, edit, delete tables and monitor live status.',
        'Thêm, sửa, xóa bàn và theo dõi trạng thái trực tiếp.',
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

      <Panel
        title={copy(locale, 'Dining room tables', 'Bàn trong nhà hàng')}
        description={copy(
          locale,
          'Click any table to view details, edit, or delete.',
          'Nhấn vào bàn bất kỳ để xem thông tin, chỉnh sửa hoặc xóa.',
        )}
      >
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 8, marginBottom: 14 }}>
          <View style={[styles.row, { flexWrap: 'wrap', gap: 7 }]}>
            {floorOptions.map((option) => (
              <Pressable
                key={option}
                accessibilityRole="button"
                onPress={() => {
                  setFloor(option)
                  setPage(1)
                }}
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
                  {locale === 'VI'
                    ? option === 'All Floors'
                      ? 'Tất cả tầng'
                      : option.replace('Floor', 'Tầng')
                    : option}
                </Text>
              </Pressable>
            ))}
          </View>

          <Pressable accessibilityRole="button" onPress={openCreate} style={tableStyles.addButton}>
            <Plus size={14} color="#FFFFFF" />
            <Text style={tableStyles.addButtonText}>{copy(locale, 'Add Table', 'Thêm bàn')}</Text>
          </Pressable>
        </View>

        {tablesQuery.isLoading ? (
          <View style={{ padding: 24, alignItems: 'center' }}>
            <ActivityIndicator color="#FF6B00" />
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
                  borderColor: hovered || selectedTable?.id === item.id ? '#FF6B00' : '#ECEEF1',
                  backgroundColor: hovered ? '#FFF9F4' : '#FFFFFF',
                  transform: [{ scale: pressed ? 0.98 : hovered ? 1.01 : 1 }],
                },
              ]}
            >
              <View style={tableStyles.cardHead}>
                <Text style={tableStyles.tableNumber}>Table {item.tableNumber}</Text>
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

        {pageCount > 1 ? (
          <View style={tableStyles.paginationRow}>
            <Pressable
              disabled={safePage <= 1}
              onPress={() => setPage((p) => Math.max(1, p - 1))}
              style={[tableStyles.pageBtn, safePage <= 1 && { opacity: 0.5 }]}
            >
              <ChevronLeft size={14} color={safePage <= 1 ? '#CBD5E1' : '#374151'} />
              <Text style={tableStyles.pageBtnText}>{copy(locale, 'Prev', 'Trước')}</Text>
            </Pressable>
            <Text style={tableStyles.pageInfo}>
              {copy(locale, `Page ${safePage} / ${pageCount}`, `Trang ${safePage} / ${pageCount}`)} ({filtered.length})
            </Text>
            <Pressable
              disabled={safePage >= pageCount}
              onPress={() => setPage((p) => Math.min(pageCount, p + 1))}
              style={[tableStyles.pageBtn, safePage >= pageCount && { opacity: 0.5 }]}
            >
              <Text style={tableStyles.pageBtnText}>{copy(locale, 'Next', 'Sau')}</Text>
              <ChevronRight size={14} color={safePage >= pageCount ? '#CBD5E1' : '#374151'} />
            </Pressable>
          </View>
        ) : null}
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

            <Text style={tableStyles.fieldLabel}>{copy(locale, 'Select Existing Floor', 'Chọn tầng hiện có')}</Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: 12 }}>
              {availableFloors.map((f) => (
                <Pressable
                  key={f}
                  onPress={() => setFormFloor(f)}
                  style={[
                    tableStyles.filter,
                    {
                      backgroundColor: formFloor === f ? '#FFF3E8' : '#F4F5F6',
                      borderColor: formFloor === f ? '#FF6B00' : 'transparent',
                    },
                  ]}
                >
                  <Text style={{ fontSize: 10, fontWeight: '700', color: formFloor === f ? '#EA580C' : '#4B5563' }}>
                    {floorName(f)}
                  </Text>
                </Pressable>
              ))}
            </View>

            <Text style={tableStyles.fieldLabel}>{copy(locale, 'Capacity (seats)', 'Số chỗ ngồi')}</Text>
            <TextInput value={formCapacity} onChangeText={setFormCapacity} keyboardType="numeric" style={tableStyles.input} />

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
                    Table {selectedTable.tableNumber} · {copy(locale, 'Details & Edit', 'Thông tin & Chỉnh sửa')}
                  </Text>
                  <Text style={tableStyles.meta}>
                    ID: {selectedTable.id.slice(0, 8)} · {copy(locale, 'Active sessions', 'Phiên đang mở')}: {selectedTable.diningSessions?.length ?? 0}
                  </Text>
                </View>
                <Pressable onPress={() => setSelectedTable(null)}><X size={18} color="#68707D" /></Pressable>
              </View>

              <Text style={tableStyles.fieldLabel}>{copy(locale, 'Table Number / Name', 'Số bàn / Tên bàn')}</Text>
              <TextInput value={formNumber} onChangeText={setFormNumber} style={tableStyles.input} />

              <Text style={tableStyles.fieldLabel}>{copy(locale, 'Floor', 'Tầng')}</Text>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: 12 }}>
                {availableFloors.map((f) => (
                  <Pressable
                    key={f}
                    onPress={() => setFormFloor(f)}
                    style={[
                      tableStyles.filter,
                      {
                        backgroundColor: formFloor === f ? '#FFF3E8' : '#F4F5F6',
                        borderColor: formFloor === f ? '#FF6B00' : 'transparent',
                      },
                    ]}
                  >
                    <Text style={{ fontSize: 10, fontWeight: '700', color: formFloor === f ? '#EA580C' : '#4B5563' }}>
                      {floorName(f)}
                    </Text>
                  </Pressable>
                ))}
              </View>

              <Text style={tableStyles.fieldLabel}>{copy(locale, 'Capacity (seats)', 'Số chỗ ngồi')}</Text>
              <TextInput value={formCapacity} onChangeText={setFormCapacity} keyboardType="numeric" style={tableStyles.input} />

              <Text style={tableStyles.fieldLabel}>{copy(locale, 'Status', 'Trạng thái')}</Text>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: 12 }}>
                {STATUS_LIST.map((st) => (
                  <Pressable
                    key={st}
                    onPress={() => setFormStatus(st)}
                    style={[
                      tableStyles.filter,
                      {
                        backgroundColor: formStatus === st ? '#FFF3E8' : '#F4F5F6',
                        borderColor: formStatus === st ? '#FF6B00' : 'transparent',
                      },
                    ]}
                  >
                    <Text style={{ fontSize: 10, fontWeight: '700', color: formStatus === st ? '#EA580C' : '#4B5563' }}>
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
  filter: { paddingHorizontal: 10, paddingVertical: 7, borderRadius: 8, borderWidth: 1 },
  filterText: { fontSize: 10, fontWeight: '700', color: '#606875' },
  addButton: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 12, paddingVertical: 8, borderRadius: 9, backgroundColor: '#FF6B00' },
  addButtonText: { fontSize: 11, fontWeight: '700', color: '#FFFFFF' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  card: { flexBasis: 180, flexGrow: 1, minHeight: 108, padding: 12, borderRadius: 12, borderWidth: 1 },
  cardHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 7, flexWrap: 'wrap' },
  tableNumber: { fontSize: 12, fontWeight: '800', color: '#0F0F12' },
  meta: { fontSize: 10, color: '#727985', marginTop: 7 },
  token: { fontSize: 9, color: '#969CA6', marginTop: 7 },
  paginationRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 14, paddingTop: 12, borderTopWidth: 1, borderColor: '#F0F1F3' },
  pageBtn: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 10, paddingVertical: 7, borderRadius: 8, borderWidth: 1, borderColor: '#E5E7EB', backgroundColor: '#FFFFFF' },
  pageBtnText: { fontSize: 10, fontWeight: '700', color: '#374151' },
  pageInfo: { fontSize: 10, fontWeight: '700', color: '#6B7280' },
  overlay: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 15, backgroundColor: 'rgba(15,15,18,.4)' },
  backdrop: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0 },
  modal: { width: '100%', maxWidth: 460, padding: 20, borderRadius: 16, backgroundColor: '#FFFFFF' },
  modalHead: { flexDirection: 'row', gap: 12, alignItems: 'flex-start', marginBottom: 14 },
  title: { fontSize: 15, fontWeight: '800', color: '#0F0F12' },
  fieldLabel: { fontSize: 10, fontWeight: '700', color: '#4B5563', marginBottom: 5 },
  input: { height: 38, borderWidth: 1, borderColor: '#E5E7EB', borderRadius: 8, paddingHorizontal: 10, marginBottom: 12, color: '#111827', backgroundColor: '#FFFFFF' },
  errorText: { fontSize: 11, color: '#DC2626', marginBottom: 8 },
  complete: { marginTop: 8, minHeight: 40, alignItems: 'center', justifyContent: 'center', borderRadius: 9, backgroundColor: '#FF6B00' },
  completeText: { fontSize: 11, fontWeight: '800', color: '#FFFFFF' },
  deleteBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingHorizontal: 14, minHeight: 40, borderRadius: 9, borderWidth: 1, borderColor: '#FECACA', backgroundColor: '#FEF2F2' },
  deleteBtnText: { fontSize: 11, fontWeight: '700', color: '#DC2626' },
})
