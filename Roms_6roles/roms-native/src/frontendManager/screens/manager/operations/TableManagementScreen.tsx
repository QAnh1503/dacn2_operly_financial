// @ts-nocheck
'use client'

import { useMemo, useState } from 'react'
import { ActivityIndicator, Modal, Platform, Pressable, StyleSheet, Text, TextInput, View, type ViewStyle } from 'react-native'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Check, CheckSquare, Plus, RefreshCw, Square, Trash2, UserCheck, UserMinus, Users, X } from 'lucide-react-native'
import type { Locale } from '../../../i18n/translations'
import { tableService } from '@/services/modules/tableService'
import { usersService } from '@/services/modules/usersService'
import {
  buildTableAssignmentLookup,
  extractBackendErrorMessage,
  filterActiveWaiters,
  generateUuidV4,
  planBatchTableAssignments,
} from '@/utils/waiterAssignment'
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

type ConfirmAction =
  | {
      kind: 'BATCH_ASSIGN'
      waiterId: string
      waiterName: string
      tableIds: string[]
      tableNumbers: string[]
      createCount: number
      reassignCount: number
      skipCount: number
    }
  | {
      kind: 'SINGLE_ASSIGN'
      tableId: string
      tableNumber: string
      waiterId: string
      waiterName: string
      existingAssignmentId?: string
      expectedRosterVersion: number
    }
  | {
      kind: 'END_ASSIGNMENT'
      tableNumber: string
      assignmentId: string
      waiterName: string
    }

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

  // Waiter assignment state
  const [assignMode, setAssignMode] = useState(false)
  const [selectedTableIds, setSelectedTableIds] = useState<string[]>([])
  const [selectedWaiterId, setSelectedWaiterId] = useState<string>('')
  const [modalWaiterId, setModalWaiterId] = useState<string>('')
  const [confirmAction, setConfirmAction] = useState<ConfirmAction | null>(null)
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null)

  const tablesQuery = useQuery({
    queryKey: ['manager', 'tables'],
    queryFn: () => tableService.getAll(),
  })

  const assignmentsQuery = useQuery({
    queryKey: ['manager', 'waiter-assignments'],
    queryFn: () => tableService.listWaiterAssignments(),
  })

  const staffQuery = useQuery({
    queryKey: ['manager', 'staff'],
    queryFn: () => usersService.getStaff(),
  })

  const invalidateAll = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ['manager', 'tables'] }),
      queryClient.invalidateQueries({ queryKey: ['manager', 'waiter-assignments'] }),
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

  const assignmentMutation = useMutation({
    mutationFn: async (action: ConfirmAction) => {
      if (action.kind === 'BATCH_ASSIGN') {
        const latestAssignments = await tableService.listWaiterAssignments()
        const latestLookup = buildTableAssignmentLookup(latestAssignments)
        const plan = planBatchTableAssignments(action.tableIds, action.waiterId, latestLookup)
        let created = 0
        let reassigned = 0
        let skipped = 0

        for (const step of plan) {
          if (step.type === 'SKIP') {
            skipped += 1
            continue
          }
          if (step.type === 'CREATE') {
            await tableService.createWaiterAssignment({
              tableId: step.tableId,
              waiterId: step.waiterId,
              expectedRosterVersion: step.expectedRosterVersion,
              operationId: step.operationId,
            })
            created += 1
          } else {
            await tableService.reassignWaiterAssignment(step.assignmentId, {
              waiterId: step.waiterId,
              operationId: step.operationId,
            })
            reassigned += 1
          }
        }
        return { kind: 'BATCH_ASSIGN' as const, created, reassigned, skipped, waiterName: action.waiterName }
      }

      if (action.kind === 'SINGLE_ASSIGN') {
        if (action.existingAssignmentId) {
          await tableService.reassignWaiterAssignment(action.existingAssignmentId, {
            waiterId: action.waiterId,
            operationId: generateUuidV4(),
          })
        } else {
          await tableService.createWaiterAssignment({
            tableId: action.tableId,
            waiterId: action.waiterId,
            expectedRosterVersion: action.expectedRosterVersion,
            operationId: generateUuidV4(),
          })
        }
        return {
          kind: 'SINGLE_ASSIGN' as const,
          tableNumber: action.tableNumber,
          waiterName: action.waiterName,
          reassigned: Boolean(action.existingAssignmentId),
        }
      }

      await tableService.endWaiterAssignment(action.assignmentId)
      return {
        kind: 'END_ASSIGNMENT' as const,
        tableNumber: action.tableNumber,
        waiterName: action.waiterName,
      }
    },
    onSuccess: async (result) => {
      await invalidateAll()
      setConfirmAction(null)

      if (result.kind === 'BATCH_ASSIGN') {
        setSelectedTableIds([])
        setAssignMode(false)
        setFeedback({
          type: 'success',
          message: copy(
            locale,
            `Assigned ${result.waiterName}: ${result.created} new, ${result.reassigned} reassigned${result.skipped ? `, ${result.skipped} unchanged` : ''}.`,
            `Đã phân công ${result.waiterName}: ${result.created} bàn mới, ${result.reassigned} bàn đổi phục vụ${result.skipped ? `, ${result.skipped} bàn giữ nguyên` : ''}.`,
          ),
        })
      } else if (result.kind === 'SINGLE_ASSIGN') {
        setSelectedTable(null)
        setFeedback({
          type: 'success',
          message: copy(
            locale,
            `${result.reassigned ? 'Reassigned' : 'Assigned'} Table ${result.tableNumber} to ${result.waiterName}.`,
            `${result.reassigned ? 'Đã chuyển' : 'Đã phân công'} Bàn ${result.tableNumber} cho ${result.waiterName}.`,
          ),
        })
      } else {
        setSelectedTable(null)
        setFeedback({
          type: 'success',
          message: copy(
            locale,
            `Ended waiter assignment (${result.waiterName}) for Table ${result.tableNumber}.`,
            `Đã kết thúc phân công (${result.waiterName}) tại Bàn ${result.tableNumber}.`,
          ),
        })
      }
    },
    onError: (err: unknown) => {
      setConfirmAction(null)
      const msg = extractBackendErrorMessage(
        err,
        copy(locale, 'Could not update waiter assignment.', 'Không thể cập nhật phân công phục vụ.'),
      )
      setFeedback({ type: 'error', message: msg })
      setErrorText(msg)
    },
  })

  const diningTables = useMemo(
    () => (Array.isArray(tablesQuery.data) ? tablesQuery.data : []),
    [tablesQuery.data],
  )
  const assignments = useMemo(
    () => (Array.isArray(assignmentsQuery.data) ? assignmentsQuery.data : []),
    [assignmentsQuery.data],
  )
  const activeWaiters = useMemo(
    () => filterActiveWaiters(Array.isArray(staffQuery.data) ? staffQuery.data : []),
    [staffQuery.data],
  )
  const assignmentLookup = useMemo(
    () => buildTableAssignmentLookup(assignments),
    [assignments],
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

  const effectiveSelectedWaiterId = useMemo(() => {
    if (selectedWaiterId && activeWaiters.some((w) => w.id === selectedWaiterId)) {
      return selectedWaiterId
    }
    return activeWaiters[0]?.id ?? ''
  }, [selectedWaiterId, activeWaiters])

  const count = (status: TableStatus) => diningTables.filter((item: any) => item.status === status).length
  const assignedTableCount = diningTables.filter(
    (item: any) => Boolean(assignmentLookup.get(item.id)?.activeAssignment),
  ).length
  const label = (status: string) => (locale === 'VI' ? (viStatus[status] ?? status) : status.replaceAll('_', ' '))
  const floorName = (value: number) => (locale === 'VI' ? `Tầng ${value}` : `Floor ${value}`)

  const toggleTableSelection = (tableId: string) => {
    setSelectedTableIds((prev) =>
      prev.includes(tableId) ? prev.filter((id) => id !== tableId) : [...prev, tableId],
    )
  }

  const selectAllShownTables = () => {
    const shownIds = shown.map((item: any) => item.id)
    setSelectedTableIds((prev) => [...new Set([...prev, ...shownIds])])
  }

  const openCreate = () => {
    setFormNumber('')
    setFormFloor(floor !== 'ALL' ? floor : '1')
    setFormCapacity('4')
    setErrorText('')
    setCreateOpen(true)
  }

  const openEdit = (item: any) => {
    if (assignMode) {
      toggleTableSelection(item.id)
      return
    }
    const state = assignmentLookup.get(item.id)
    setFormNumber(String(item.tableNumber ?? ''))
    setFormFloor(String(item.floor ?? 1))
    setFormCapacity(String(item.capacity ?? 4))
    setFormStatus(item.status ?? 'AVAILABLE')
    setModalWaiterId(state?.activeAssignment?.waiterId ?? activeWaiters[0]?.id ?? '')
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

  const openBatchConfirm = () => {
    const waiter = activeWaiters.find((w) => w.id === effectiveSelectedWaiterId)
    if (!waiter) {
      setFeedback({
        type: 'error',
        message: copy(locale, 'Select an active Waiter first.', 'Vui lòng chọn Waiter đang hoạt động.'),
      })
      return
    }
    if (selectedTableIds.length === 0) {
      setFeedback({
        type: 'error',
        message: copy(locale, 'Select at least one table to assign.', 'Vui lòng chọn ít nhất một bàn.'),
      })
      return
    }
    const plan = planBatchTableAssignments(selectedTableIds, waiter.id, assignmentLookup)
    const tableNumbers = selectedTableIds.map((id) => {
      const found = diningTables.find((t: any) => t.id === id)
      return String(found?.tableNumber ?? id.slice(0, 6))
    })
    setConfirmAction({
      kind: 'BATCH_ASSIGN',
      waiterId: waiter.id,
      waiterName: waiter.fullName,
      tableIds: selectedTableIds,
      tableNumbers,
      createCount: plan.filter((p) => p.type === 'CREATE').length,
      reassignCount: plan.filter((p) => p.type === 'REASSIGN').length,
      skipCount: plan.filter((p) => p.type === 'SKIP').length,
    })
  }

  const selectedTableAssignment = selectedTable ? assignmentLookup.get(selectedTable.id) : undefined
  const activeModalAssignment = selectedTableAssignment?.activeAssignment ?? null

  return (
    <ScreenFrame
      locale={locale}
      title={copy(locale, 'Table Management', 'Quản lý bàn')}
      subtitle={copy(
        locale,
        'Manage floors, tables, and active Waiter assignments.',
        'Quản lý tầng, bàn và phân công nhân viên phục vụ.',
      )}
    >
      <View style={styles.statGrid}>
        {STATUS_LIST.map((status) => (
          <View key={status} style={styles.stat}>
            <Text style={styles.statLabel}>{label(status)}</Text>
            <Text style={styles.statValue}>{count(status)}</Text>
          </View>
        ))}
        <View style={styles.stat}>
          <Text style={styles.statLabel}>{copy(locale, 'Assigned to Waiter', 'Đã phân công phục vụ')}</Text>
          <Text style={styles.statValue}>{assignedTableCount}/{diningTables.length}</Text>
        </View>
      </View>

      {feedback ? (
        <View
          style={[
            tableStyles.feedbackBanner,
            feedback.type === 'error' ? tableStyles.feedbackError : tableStyles.feedbackSuccess,
          ]}
        >
          <Text
            style={[
              tableStyles.feedbackText,
              feedback.type === 'error' ? tableStyles.feedbackErrorText : tableStyles.feedbackSuccessText,
            ]}
          >
            {feedback.message}
          </Text>
          <Pressable onPress={() => setFeedback(null)} hitSlop={8}>
            <X size={15} color={feedback.type === 'error' ? '#B91C1C' : '#166534'} />
          </Pressable>
        </View>
      ) : null}

      {(tablesQuery.isError || assignmentsQuery.isError || staffQuery.isError) ? (
        <View style={[tableStyles.feedbackBanner, tableStyles.feedbackError]}>
          <Text style={[tableStyles.feedbackText, tableStyles.feedbackErrorText]}>
            {copy(
              locale,
              'Could not load tables, waiter roster, or assignments from backend.',
              'Không tải được danh sách bàn, nhân viên phục vụ hoặc phân công từ backend.',
            )}
          </Text>
          <Pressable
            onPress={() => {
              void tablesQuery.refetch()
              void assignmentsQuery.refetch()
              void staffQuery.refetch()
            }}
            style={tableStyles.retrySmallBtn}
          >
            <Text style={tableStyles.retrySmallText}>{copy(locale, 'Retry', 'Thử lại')}</Text>
          </Pressable>
        </View>
      ) : null}

      <Panel
        title={copy(locale, 'Waiter Table Assignment', 'Phân công bàn cho Waiter')}
        description={copy(
          locale,
          'Select an active Waiter and assign one or more tables by floor. Waiters only see tables assigned here.',
          'Chọn nhân viên phục vụ đang hoạt động và phân công một hoặc nhiều bàn theo tầng. Waiter chỉ thấy các bàn được phân công tại đây.',
        )}
      >
        <View style={tableStyles.assignToolbar}>
          <Pressable
            accessibilityRole="button"
            onPress={() => {
              setFeedback(null)
              setAssignMode((prev) => {
                if (prev) setSelectedTableIds([])
                return !prev
              })
            }}
            style={[tableStyles.modeButton, assignMode && tableStyles.modeButtonActive]}
          >
            <Users size={14} color={assignMode ? '#FFFFFF' : '#1C1917'} />
            <Text style={[tableStyles.modeButtonText, assignMode && tableStyles.modeButtonTextActive]}>
              {assignMode
                ? copy(locale, 'Exit Multi-Select', 'Thoát chọn nhiều bàn')
                : copy(locale, 'Assign Multiple Tables', 'Chọn nhiều bàn phân công')}
            </Text>
          </Pressable>

          <Pressable
            accessibilityRole="button"
            onPress={() => {
              void tablesQuery.refetch()
              void assignmentsQuery.refetch()
              void staffQuery.refetch()
            }}
            style={tableStyles.secondaryBtn}
          >
            <RefreshCw size={13} color="#1C1917" />
            <Text style={tableStyles.secondaryBtnText}>{copy(locale, 'Refresh', 'Tải lại')}</Text>
          </Pressable>
        </View>

        <View style={tableStyles.waiterSection}>
          <Text style={tableStyles.fieldLabel}>
            {copy(locale, 'Active Waiters:', 'Nhân viên phục vụ đang hoạt động:')}
          </Text>
          {staffQuery.isLoading ? (
            <ActivityIndicator color="#D95D16" style={{ alignSelf: 'flex-start', marginVertical: 6 }} />
          ) : activeWaiters.length === 0 ? (
            <Text style={tableStyles.mutedNote}>
              {copy(locale, 'No active WAITER account found.', 'Không có tài khoản WAITER đang hoạt động.')}
            </Text>
          ) : (
            <View style={tableStyles.waiterList}>
              {activeWaiters.map((waiter) => {
                const active = effectiveSelectedWaiterId === waiter.id
                const assignedForWaiter = assignments.filter(
                  (row) => row.endedAt === null && row.waiterId === waiter.id,
                ).length
                return (
                  <Pressable
                    key={waiter.id}
                    accessibilityRole="button"
                    onPress={() => setSelectedWaiterId(waiter.id)}
                    style={[tableStyles.waiterChip, active && tableStyles.waiterChipActive]}
                  >
                    <UserCheck size={14} color={active ? '#FFFFFF' : '#57534E'} />
                    <Text style={[tableStyles.waiterChipText, active && tableStyles.waiterChipTextActive]}>
                      {waiter.fullName} ({assignedForWaiter} {copy(locale, 'tables', 'bàn')})
                    </Text>
                  </Pressable>
                )
              })}
            </View>
          )}
        </View>

        {assignMode ? (
          <View style={tableStyles.batchActionBar}>
            <Text style={tableStyles.batchCountText}>
              {copy(locale, 'Selected:', 'Đã chọn:')}{' '}
              <Text style={{ fontWeight: '800', color: '#1C1917' }}>
                {selectedTableIds.length} {copy(locale, 'tables', 'bàn')}
              </Text>
            </Text>
            <View style={tableStyles.batchButtons}>
              <Pressable onPress={selectAllShownTables} style={tableStyles.secondaryBtn}>
                <Text style={tableStyles.secondaryBtnText}>
                  {floor === 'ALL'
                    ? copy(locale, 'Select All Shown', 'Chọn tất cả đang hiện')
                    : copy(locale, `Select Floor ${floor}`, `Chọn cả Tầng ${floor}`)}
                </Text>
              </Pressable>
              {selectedTableIds.length > 0 ? (
                <Pressable onPress={() => setSelectedTableIds([])} style={tableStyles.secondaryBtn}>
                  <Text style={tableStyles.secondaryBtnText}>{copy(locale, 'Clear', 'Bỏ chọn')}</Text>
                </Pressable>
              ) : null}
              <Pressable
                accessibilityRole="button"
                disabled={selectedTableIds.length === 0 || !effectiveSelectedWaiterId || assignmentMutation.isPending}
                onPress={openBatchConfirm}
                style={[
                  tableStyles.assignPrimaryBtn,
                  (selectedTableIds.length === 0 || !effectiveSelectedWaiterId || assignmentMutation.isPending) &&
                    tableStyles.disabledBtn,
                ]}
              >
                <Check size={14} color="#FFFFFF" />
                <Text style={tableStyles.assignPrimaryText}>
                  {copy(locale, 'Assign Selected', 'Phân công đã chọn')}
                </Text>
              </Pressable>
            </View>
          </View>
        ) : null}
      </Panel>

      <Panel
        title={copy(locale, 'Dining room tables', 'Bàn trong nhà hàng')}
        description={
          assignMode
            ? copy(locale, 'Tap tables below to toggle selection for batch assignment.', 'Chạm vào các bàn bên dưới để chọn phân công hàng loạt.')
            : copy(locale, 'Click any table to view details, edit, or manage its Waiter assignment.', 'Nhấn vào bàn bất kỳ để xem thông tin, chỉnh sửa hoặc đổi/kết thúc phân công.')
        }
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

        {tablesQuery.isLoading || assignmentsQuery.isLoading ? (
          <View style={{ padding: 24, alignItems: 'center' }}>
            <ActivityIndicator color="#D95D16" />
          </View>
        ) : null}

        <View style={tableStyles.grid}>
          {shown.map((item: any) => {
            const assignState = assignmentLookup.get(item.id)
            const activeAssign = assignState?.activeAssignment ?? null
            const isChecked = assignMode && selectedTableIds.includes(item.id)

            return (
              <Pressable
                key={item.id}
                accessibilityRole="button"
                onPress={() => openEdit(item)}
                style={({ pressed, hovered }: { pressed: boolean; hovered?: boolean }) => [
                  tableStyles.card,
                  {
                    borderColor: isChecked || hovered || selectedTable?.id === item.id ? '#D95D16' : '#E5E7E8',
                    backgroundColor: isChecked ? '#FFF7ED' : hovered ? '#FAF8F5' : '#FFFFFF',
                    transform: [{ scale: pressed ? 0.98 : 1 }],
                  },
                ]}
              >
                <View style={tableStyles.cardHead}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                    {assignMode ? (
                      isChecked ? (
                        <CheckSquare size={15} color="#D95D16" />
                      ) : (
                        <Square size={15} color="#9CA3AF" />
                      )
                    ) : null}
                    <Text style={tableStyles.tableNumber}>
                      {copy(locale, 'Table', 'Bàn')} {item.tableNumber}
                    </Text>
                  </View>
                  <Tag tone={tone(item.status) as any}>{label(item.status)}</Tag>
                </View>

                <Text style={tableStyles.meta}>
                  {floorName(item.floor)} · {item.capacity} {copy(locale, 'seats', 'chỗ')}
                </Text>

                <View style={[tableStyles.assignBadge, activeAssign ? tableStyles.assignBadgeActive : tableStyles.assignBadgeEmpty]}>
                  <Text
                    numberOfLines={1}
                    style={[tableStyles.assignBadgeText, activeAssign ? tableStyles.assignBadgeTextActive : tableStyles.assignBadgeTextEmpty]}
                  >
                    {activeAssign
                      ? `${copy(locale, 'Waiter:', 'Phục vụ:')} ${activeAssign.waiter?.fullName ?? activeAssign.waiterId.slice(0, 8)}`
                      : copy(locale, 'Unassigned', 'Chưa phân công')}
                  </Text>
                </View>

                <Text style={tableStyles.token}>
                  {copy(locale, 'Active sessions', 'Phiên đang mở')}: {item.diningSessions?.length ?? 0}
                </Text>
              </Pressable>
            )
          })}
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

      {/* Table Detail / Waiter Assignment / Edit / Delete Modal */}
      <Modal visible={Boolean(selectedTable)} transparent animationType="fade" onRequestClose={() => setSelectedTable(null)}>
        <View style={tableStyles.overlay}>
          <Pressable onPress={() => setSelectedTable(null)} style={tableStyles.backdrop} />
          {selectedTable ? (
            <View style={[tableStyles.modal, modalShadow]}>
              <View style={tableStyles.modalHead}>
                <View style={{ flex: 1 }}>
                  <Text style={tableStyles.title}>
                    {copy(locale, 'Table', 'Bàn')} {selectedTable.tableNumber} · {copy(locale, 'Assignment & Edit', 'Phân công & Chỉnh sửa')}
                  </Text>
                  <Text style={tableStyles.meta}>
                    {floorName(selectedTable.floor)} · {copy(locale, 'Active sessions', 'Phiên đang mở')}: {selectedTable.diningSessions?.length ?? 0}
                  </Text>
                </View>
                <Pressable onPress={() => setSelectedTable(null)}><X size={18} color="#68707D" /></Pressable>
              </View>

              {/* Single Table Waiter Assignment Box */}
              <View style={tableStyles.singleAssignBox}>
                <Text style={tableStyles.singleAssignTitle}>
                  {copy(locale, 'Waiter Assignment', 'Phân công nhân viên phục vụ')}
                </Text>
                <Text style={tableStyles.singleAssignCurrent}>
                  {activeModalAssignment
                    ? `${copy(locale, 'Currently assigned to:', 'Đang phân công cho:')} ${activeModalAssignment.waiter?.fullName ?? activeModalAssignment.waiterId}`
                    : copy(locale, 'No Waiter currently assigned to this table.', 'Bàn này hiện chưa được phân công cho Waiter nào.')}
                </Text>

                {activeWaiters.length > 0 ? (
                  <View style={tableStyles.waiterList}>
                    {activeWaiters.map((w) => {
                      const picked = modalWaiterId === w.id
                      return (
                        <Pressable
                          key={w.id}
                          onPress={() => setModalWaiterId(w.id)}
                          style={[tableStyles.waiterChip, picked && tableStyles.waiterChipActive]}
                        >
                          <Text style={[tableStyles.waiterChipText, picked && tableStyles.waiterChipTextActive]}>
                            {w.fullName}
                          </Text>
                        </Pressable>
                      )
                    })}
                  </View>
                ) : (
                  <Text style={tableStyles.mutedNote}>
                    {copy(locale, 'No active Waiters available.', 'Không có Waiter đang hoạt động.')}
                  </Text>
                )}

                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 8 }}>
                  <Pressable
                    disabled={!modalWaiterId || assignmentMutation.isPending || activeModalAssignment?.waiterId === modalWaiterId}
                    onPress={() => {
                      const waiter = activeWaiters.find((w) => w.id === modalWaiterId)
                      if (!waiter) return
                      setConfirmAction({
                        kind: 'SINGLE_ASSIGN',
                        tableId: selectedTable.id,
                        tableNumber: String(selectedTable.tableNumber),
                        waiterId: waiter.id,
                        waiterName: waiter.fullName,
                        existingAssignmentId: activeModalAssignment?.id,
                        expectedRosterVersion: selectedTableAssignment?.expectedRosterVersion ?? 0,
                      })
                    }}
                    style={[
                      tableStyles.assignPrimaryBtn,
                      { flex: 1 },
                      (!modalWaiterId || assignmentMutation.isPending || activeModalAssignment?.waiterId === modalWaiterId) &&
                        tableStyles.disabledBtn,
                    ]}
                  >
                    <UserCheck size={14} color="#FFFFFF" />
                    <Text style={tableStyles.assignPrimaryText}>
                      {activeModalAssignment
                        ? copy(locale, 'Reassign Waiter', 'Đổi sang Waiter này')
                        : copy(locale, 'Assign Waiter', 'Phân công Waiter')}
                    </Text>
                  </Pressable>

                  {activeModalAssignment ? (
                    <Pressable
                      disabled={assignmentMutation.isPending}
                      onPress={() =>
                        setConfirmAction({
                          kind: 'END_ASSIGNMENT',
                          tableNumber: String(selectedTable.tableNumber),
                          assignmentId: activeModalAssignment.id,
                          waiterName: activeModalAssignment.waiter?.fullName ?? 'Waiter',
                        })
                      }
                      style={[tableStyles.endAssignBtn, assignmentMutation.isPending && tableStyles.disabledBtn]}
                    >
                      <UserMinus size={14} color="#B91C1C" />
                      <Text style={tableStyles.endAssignText}>
                        {copy(locale, 'End Assignment', 'Kết thúc phân công')}
                      </Text>
                    </Pressable>
                  ) : null}
                </View>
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

      {/* Confirmation Modal for Assignment / Reassign / End */}
      <Modal visible={Boolean(confirmAction)} transparent animationType="fade" onRequestClose={() => setConfirmAction(null)}>
        <View style={tableStyles.overlay}>
          <Pressable onPress={() => !assignmentMutation.isPending && setConfirmAction(null)} style={tableStyles.backdrop} />
          {confirmAction ? (
            <View style={[tableStyles.modal, modalShadow, { maxWidth: 420 }]}>
              <View style={tableStyles.modalHead}>
                <Text style={tableStyles.title}>
                  {confirmAction.kind === 'END_ASSIGNMENT'
                    ? copy(locale, 'Confirm End Assignment', 'Xác nhận kết thúc phân công')
                    : copy(locale, 'Confirm Table Assignment', 'Xác nhận phân công bàn')}
                </Text>
                <Pressable disabled={assignmentMutation.isPending} onPress={() => setConfirmAction(null)}>
                  <X size={18} color="#68707D" />
                </Pressable>
              </View>

              {confirmAction.kind === 'BATCH_ASSIGN' ? (
                <View style={{ gap: 6, marginBottom: 14 }}>
                  <Text style={tableStyles.confirmBody}>
                    {copy(locale, 'Waiter:', 'Nhân viên phục vụ:')} <Text style={{ fontWeight: '800' }}>{confirmAction.waiterName}</Text>
                  </Text>
                  <Text style={tableStyles.confirmBody}>
                    {copy(locale, 'Tables:', 'Các bàn:')} {confirmAction.tableNumbers.join(', ')}
                  </Text>
                  <Text style={tableStyles.mutedNote}>
                    {copy(
                      locale,
                      `${confirmAction.createCount} new assignment(s), ${confirmAction.reassignCount} reassignment(s), ${confirmAction.skipCount} unchanged.`,
                      `${confirmAction.createCount} phân công mới, ${confirmAction.reassignCount} đổi phục vụ, ${confirmAction.skipCount} giữ nguyên.`,
                    )}
                  </Text>
                </View>
              ) : confirmAction.kind === 'SINGLE_ASSIGN' ? (
                <Text style={[tableStyles.confirmBody, { marginBottom: 14 }]}>
                  {confirmAction.existingAssignmentId
                    ? copy(
                        locale,
                        `Reassign Table ${confirmAction.tableNumber} to ${confirmAction.waiterName}?`,
                        `Chuyển Bàn ${confirmAction.tableNumber} sang ${confirmAction.waiterName}?`,
                      )
                    : copy(
                        locale,
                        `Assign Table ${confirmAction.tableNumber} to ${confirmAction.waiterName}?`,
                        `Phân công Bàn ${confirmAction.tableNumber} cho ${confirmAction.waiterName}?`,
                      )}
                </Text>
              ) : (
                <Text style={[tableStyles.confirmBody, { marginBottom: 14 }]}>
                  {copy(
                    locale,
                    `End assignment of ${confirmAction.waiterName} on Table ${confirmAction.tableNumber}? Waiter will no longer see this table.`,
                    `Kết thúc phân công của ${confirmAction.waiterName} tại Bàn ${confirmAction.tableNumber}? Waiter sẽ không còn thấy bàn này.`,
                  )}
                </Text>
              )}

              <View style={{ flexDirection: 'row', gap: 10 }}>
                <Pressable
                  disabled={assignmentMutation.isPending}
                  onPress={() => setConfirmAction(null)}
                  style={[tableStyles.secondaryBtn, { flex: 1, justifyContent: 'center' }]}
                >
                  <Text style={tableStyles.secondaryBtnText}>{copy(locale, 'Cancel', 'Hủy')}</Text>
                </Pressable>
                <Pressable
                  disabled={assignmentMutation.isPending}
                  onPress={() => assignmentMutation.mutate(confirmAction)}
                  style={[
                    confirmAction.kind === 'END_ASSIGNMENT' ? tableStyles.deleteBtn : tableStyles.assignPrimaryBtn,
                    { flex: 1, justifyContent: 'center' },
                    assignmentMutation.isPending && tableStyles.disabledBtn,
                  ]}
                >
                  {assignmentMutation.isPending ? (
                    <ActivityIndicator size="small" color={confirmAction.kind === 'END_ASSIGNMENT' ? '#DC2626' : '#FFFFFF'} />
                  ) : (
                    <Text style={confirmAction.kind === 'END_ASSIGNMENT' ? tableStyles.deleteBtnText : tableStyles.assignPrimaryText}>
                      {copy(locale, 'Confirm', 'Xác nhận')}
                    </Text>
                  )}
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
  feedbackSuccess: { backgroundColor: '#F0FDF4', borderColor: '#BBF7D0' },
  feedbackError: { backgroundColor: '#FEF2F2', borderColor: '#FECACA' },
  feedbackText: { flex: 1, fontSize: 12, fontWeight: '700' },
  feedbackSuccessText: { color: '#166534' },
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

  assignToolbar: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8, marginBottom: 12 },
  modeButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 9,
    borderWidth: 1,
    borderColor: '#E5E7E8',
    backgroundColor: '#F3F4F6',
  },
  modeButtonActive: { backgroundColor: '#D95D16', borderColor: '#D95D16' },
  modeButtonText: { fontSize: 11, fontWeight: '800', color: '#1C1917' },
  modeButtonTextActive: { color: '#FFFFFF' },

  waiterSection: { gap: 6 },
  waiterList: { flexDirection: 'row', flexWrap: 'wrap', gap: 7 },
  waiterChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: 9,
    borderWidth: 1,
    borderColor: '#E5E7E8',
    backgroundColor: '#FFFFFF',
  },
  waiterChipActive: { backgroundColor: '#D95D16', borderColor: '#D95D16' },
  waiterChipText: { fontSize: 11, fontWeight: '700', color: '#1C1917' },
  waiterChipTextActive: { color: '#FFFFFF' },
  mutedNote: { fontSize: 11, color: '#6B7280', lineHeight: 16 },

  batchActionBar: {
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#ECEEF1',
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  batchCountText: { fontSize: 12, color: '#57534E' },
  batchButtons: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  secondaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    minHeight: 36,
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#D1D5DB',
    backgroundColor: '#FFFFFF',
  },
  secondaryBtnText: { fontSize: 11, fontWeight: '700', color: '#1C1917' },
  assignPrimaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    minHeight: 36,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 8,
    backgroundColor: '#D95D16',
  },
  assignPrimaryText: { fontSize: 11, fontWeight: '800', color: '#FFFFFF' },
  endAssignBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    minHeight: 36,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#FECACA',
    backgroundColor: '#FEF2F2',
  },
  endAssignText: { fontSize: 11, fontWeight: '800', color: '#B91C1C' },
  disabledBtn: { opacity: 0.5 },

  filter: { paddingHorizontal: 10, paddingVertical: 7, borderRadius: 8, borderWidth: 1 },
  filterText: { fontSize: 10, fontWeight: '700', color: '#57534E' },
  addButton: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 12, paddingVertical: 8, borderRadius: 9, backgroundColor: '#D95D16' },
  addButtonText: { fontSize: 11, fontWeight: '700', color: '#FFFFFF' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  card: { flexBasis: 195, flexGrow: 1, minHeight: 122, padding: 12, borderRadius: 12, borderWidth: 1 },
  cardHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 7, flexWrap: 'wrap' },
  tableNumber: { fontSize: 13, fontWeight: '800', color: '#1C1917' },
  meta: { fontSize: 11, color: '#6B7280', marginTop: 6 },
  assignBadge: { marginTop: 8, paddingHorizontal: 8, paddingVertical: 4, borderRadius: 7, borderWidth: 1 },
  assignBadgeActive: { backgroundColor: '#FFF7ED', borderColor: '#FED7AA' },
  assignBadgeEmpty: { backgroundColor: '#F3F4F6', borderColor: '#E5E7E8' },
  assignBadgeText: { fontSize: 10, fontWeight: '700' },
  assignBadgeTextActive: { color: '#9A3412' },
  assignBadgeTextEmpty: { color: '#6B7280' },
  token: { fontSize: 10, color: '#9CA3AF', marginTop: 7 },

  singleAssignBox: {
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E5E7E8',
    backgroundColor: '#FAF8F5',
    marginBottom: 14,
    gap: 8,
  },
  singleAssignTitle: { fontSize: 12, fontWeight: '800', color: '#1C1917' },
  singleAssignCurrent: { fontSize: 11, color: '#57534E', fontWeight: '600' },
  confirmBody: { fontSize: 12, color: '#1C1917', lineHeight: 18 },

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
