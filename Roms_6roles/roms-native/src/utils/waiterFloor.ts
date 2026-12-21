import type { WaiterBoardOrder } from '@/types/order.types'
import type { Table } from '@/types/table.types'

export interface WaiterFloorGroup {
  floor: number
  labelVi: string
  labelEn: string
  tableCount: number
}

export interface WaiterTableSummary {
  session: NonNullable<Table['diningSessions']>[number] | null
  tableOrders: WaiterBoardOrder[]
  lineCount: number
  readyCount: number
  isAwaitingPayment: boolean
  totalAmount: number | null
}

export function extractWaiterFloors(tables: Table[]): WaiterFloorGroup[] {
  const counts = new Map<number, number>()
  for (const table of tables) {
    const floorNum = Number(table.floor)
    if (!Number.isFinite(floorNum)) continue
    counts.set(floorNum, (counts.get(floorNum) ?? 0) + 1)
  }
  return [...counts.entries()]
    .sort(([a], [b]) => a - b)
    .map(([floor, tableCount]) => ({
      floor,
      labelVi: `Tầng ${floor}`,
      labelEn: `Floor ${floor}`,
      tableCount,
    }))
}

export function resolveActiveFloor(
  floors: WaiterFloorGroup[],
  selectedFloor: number | null,
): number | null {
  if (floors.length === 0) return null
  if (selectedFloor !== null && floors.some((item) => item.floor === selectedFloor)) {
    return selectedFloor
  }
  return floors[0]!.floor
}

export function filterTablesByFloor(
  tables: Table[],
  activeFloor: number | null,
): Table[] {
  if (activeFloor === null) return []
  return tables
    .filter((table) => Number(table.floor) === activeFloor)
    .slice()
    .sort((a, b) =>
      String(a.tableNumber ?? a.name ?? '').localeCompare(
        String(b.tableNumber ?? b.name ?? ''),
        undefined,
        { numeric: true, sensitivity: 'base' },
      ),
    )
}

export function summarizeWaiterTable(
  table: Table,
  orders: WaiterBoardOrder[],
): WaiterTableSummary {
  const session = table.diningSessions?.[0] ?? null
  const tableOrders = session
    ? orders.filter((order) => order.sessionId === session.id)
    : []
  const lineCount = tableOrders.reduce(
    (sum, order) => sum + order.orderItems.length,
    0,
  )
  const readyCount = tableOrders.reduce(
    (sum, order) =>
      sum + order.orderItems.filter((line) => line.itemStatus === 'READY').length,
    0,
  )
  const isAwaitingPayment = session?.status === 'PAYING'

  let totalAmount: number | null = null
  if (tableOrders.length > 0) {
    const values = tableOrders.map((order) => Number(order.totalAmount))
    if (values.every((value) => Number.isFinite(value) && value >= 0)) {
      totalAmount = values.reduce((sum, value) => sum + value, 0)
    }
  }

  return {
    session,
    tableOrders,
    lineCount,
    readyCount,
    isAwaitingPayment,
    totalAmount,
  }
}
