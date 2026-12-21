export interface WaiterAssignmentRecord {
  id: string
  tableId: string
  waiterId: string
  assignedById: string
  shiftAssignmentId: string | null
  assignedAt: string
  endedAt: string | null
  endedById: string | null
  rosterVersion: number
  table?: {
    tableNumber: string
    floor: number
  }
  waiter?: {
    id: string
    fullName: string
    isActive: boolean
  }
}

export interface StaffWaiterOption {
  id: string
  fullName: string
  isActive: boolean
}

export interface TableAssignmentState {
  activeAssignment: WaiterAssignmentRecord | null
  expectedRosterVersion: number
}

export type PlannedTableAssignmentAction =
  | {
      type: 'CREATE'
      tableId: string
      waiterId: string
      expectedRosterVersion: number
      operationId: string
    }
  | {
      type: 'REASSIGN'
      tableId: string
      assignmentId: string
      waiterId: string
      operationId: string
    }
  | {
      type: 'SKIP'
      tableId: string
      assignmentId: string
      waiterId: string
    }

export function generateUuidV4(): string {
  const cryptoObj = globalThis.crypto as
    | { randomUUID?: () => string; getRandomValues?: (arr: Uint8Array) => Uint8Array }
    | undefined
  if (typeof cryptoObj?.randomUUID === 'function') {
    return cryptoObj.randomUUID()
  }
  const bytes = new Uint8Array(16)
  if (typeof cryptoObj?.getRandomValues === 'function') {
    cryptoObj.getRandomValues(bytes)
  } else {
    for (let i = 0; i < 16; i += 1) {
      bytes[i] = Math.floor(Math.random() * 256)
    }
  }
  bytes[6] = (bytes[6]! & 0x0f) | 0x40
  bytes[8] = (bytes[8]! & 0x3f) | 0x80
  const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, '0'))
  return `${hex.slice(0, 4).join('')}-${hex.slice(4, 6).join('')}-${hex.slice(6, 8).join('')}-${hex.slice(8, 10).join('')}-${hex.slice(10, 16).join('')}`
}

export function filterActiveWaiters(staffList: unknown[]): StaffWaiterOption[] {
  if (!Array.isArray(staffList)) return []
  return staffList
    .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
    .filter((item) => {
      const roleVal = item.role
      const roleName =
        typeof roleVal === 'string'
          ? roleVal
          : roleVal && typeof roleVal === 'object' && 'name' in roleVal
            ? String((roleVal as { name?: unknown }).name ?? '')
            : ''
      return roleName === 'WAITER' && item.isActive === true && typeof item.id === 'string'
    })
    .map((item) => ({
      id: String(item.id),
      fullName: String(item.fullName ?? 'Waiter'),
      isActive: true,
    }))
}

export function buildTableAssignmentLookup(
  assignments: WaiterAssignmentRecord[],
): Map<string, TableAssignmentState> {
  const map = new Map<string, TableAssignmentState>()
  for (const row of assignments) {
    const existing = map.get(row.tableId)
    const rosterVersion = Number.isFinite(Number(row.rosterVersion))
      ? Number(row.rosterVersion)
      : existing?.expectedRosterVersion ?? 0

    if (!existing) {
      map.set(row.tableId, {
        activeAssignment: row.endedAt === null ? row : null,
        expectedRosterVersion: rosterVersion,
      })
      continue
    }

    if (row.endedAt === null && !existing.activeAssignment) {
      existing.activeAssignment = row
    }
    if (rosterVersion > existing.expectedRosterVersion) {
      existing.expectedRosterVersion = rosterVersion
    }
  }
  return map
}

export function planBatchTableAssignments(
  tableIds: string[],
  waiterId: string,
  lookup: Map<string, TableAssignmentState>,
  idGenerator: () => string = generateUuidV4,
): PlannedTableAssignmentAction[] {
  const uniqueIds = [...new Set(tableIds)]
  return uniqueIds.map((tableId) => {
    const state = lookup.get(tableId)
    const active = state?.activeAssignment ?? null
    if (!active) {
      return {
        type: 'CREATE',
        tableId,
        waiterId,
        expectedRosterVersion: state?.expectedRosterVersion ?? 0,
        operationId: idGenerator(),
      }
    }
    if (active.waiterId === waiterId) {
      return {
        type: 'SKIP',
        tableId,
        assignmentId: active.id,
        waiterId,
      }
    }
    return {
      type: 'REASSIGN',
      tableId,
      assignmentId: active.id,
      waiterId,
      operationId: idGenerator(),
    }
  })
}

export function extractBackendErrorMessage(error: unknown, fallback: string): string {
  if (!error || typeof error !== 'object') return fallback
  const errObj = error as {
    response?: { data?: { message?: string | string[] } }
    message?: string
  }
  const msg = errObj.response?.data?.message
  if (Array.isArray(msg) && msg.length > 0) return msg.join(', ')
  if (typeof msg === 'string' && msg.trim()) return msg.trim()
  if (typeof errObj.message === 'string' && errObj.message.trim()) return errObj.message.trim()
  return fallback
}
