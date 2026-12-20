
// import React, { useMemo, useState } from 'react'
// import {
//   ActivityIndicator,
//   Alert,
//   Modal,
//   Pressable,
//   RefreshControl,
//   ScrollView,
//   StyleSheet,
//   Text,
//   TextInput,
//   View,
// } from 'react-native'
// import {
//   CalendarDays,
//   Check,
//   CheckCircle2,
//   Clock3,
//   CreditCard,
//   MapPin,
//   Phone,
//   QrCode,
//   Receipt,
//   RefreshCw,
//   Search,
//   Users,
//   Utensils,
//   X,
// } from 'lucide-react-native'
// import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

// import { useManagerLocale } from '@/contexts/ManagerLocaleContext'
// import ManagerKPI from '@/screens/manager/ManagerKPI'
// import ManagerPageHeading from '@/screens/manager/ManagerPageHeading'
// import { queryKeys } from '@/constants/queryKeys'
// import { orderService } from '@/services/modules/orderService'
// import { reservationService } from '@/services/modules/reservationService'
// import { tableService } from '@/services/modules/tableService'
// import type { Order } from '@/types/order.types'
// import type { Reservation } from '@/types/reservation.types'
// import type { Table } from '@/types/table.types'

// type MainTab = 'ACTIVE_DINING' | 'RESERVATIONS'
// type FloorFilter = number | 'ALL'
// type ReservationFilter =
//   | 'ALL'
//   | 'PENDING'
//   | 'CONFIRMED'
//   | 'COMPLETED'
//   | 'CANCELLED'

// const COLORS = {
//   background: '#f7f5f2',
//   surface: '#ffffff',
//   text: '#1a1714',
//   muted: '#78716c',
//   border: '#e7e2dc',
//   orange: '#ea580c',
//   orangeLight: '#fff7ed',
//   green: '#16a34a',
//   greenLight: '#f0fdf4',
//   red: '#dc2626',
//   redLight: '#fef2f2',
//   yellow: '#d97706',
//   yellowLight: '#fffbeb',
// }

// const formatMoney = (value: number | string | undefined) => {
//   const amount = Number(value ?? 0)

//   return new Intl.NumberFormat('en-US', {
//     style: 'currency',
//     currency: 'USD',
//   }).format(Number.isFinite(amount) ? amount : 0)
// }

// const formatDate = (value?: string) => {
//   if (!value) return '--'

//   const date = new Date(value)

//   if (Number.isNaN(date.getTime())) return '--'

//   return date.toLocaleDateString()
// }

// const formatTime = (value?: string) => {
//   if (!value) return '--'

//   const date = new Date(value)

//   if (Number.isNaN(date.getTime())) return '--'

//   return date.toLocaleTimeString([], {
//     hour: '2-digit',
//     minute: '2-digit',
//   })
// }

// const getTableName = (table?: Table | null) =>
//   table?.tableNumber || table?.name || '--'

// function StatusBadge({ status }: { status: string }) {
//   const config: Record<
//     string,
//     { label: string; color: string; background: string }
//   > = {
//     AVAILABLE: {
//       label: 'Available',
//       color: COLORS.green,
//       background: COLORS.greenLight,
//     },
//     RESERVED: {
//       label: 'Reserved',
//       color: COLORS.yellow,
//       background: COLORS.yellowLight,
//     },
//     OCCUPIED: {
//       label: 'Occupied',
//       color: COLORS.red,
//       background: COLORS.redLight,
//     },
//     CLEANING: {
//       label: 'Cleaning',
//       color: COLORS.muted,
//       background: '#f5f5f4',
//     },
//     PENDING: {
//       label: 'Pending',
//       color: COLORS.yellow,
//       background: COLORS.yellowLight,
//     },
//     CONFIRMED: {
//       label: 'Confirmed',
//       color: COLORS.green,
//       background: COLORS.greenLight,
//     },
//     COMPLETED: {
//       label: 'Completed',
//       color: COLORS.muted,
//       background: '#f5f5f4',
//     },
//     CANCELLED: {
//       label: 'Cancelled',
//       color: COLORS.red,
//       background: COLORS.redLight,
//     },
//   }

//   const item = config[status] ?? {
//     label: status,
//     color: COLORS.muted,
//     background: '#f5f5f4',
//   }

//   return (
//     <View
//       style={[
//         styles.statusBadge,
//         { backgroundColor: item.background },
//       ]}
//     >
//       <Text style={[styles.statusText, { color: item.color }]}>
//         {item.label}
//       </Text>
//     </View>
//   )
// }

// function ActionButton({
//   label,
//   onPress,
//   secondary = false,
//   danger = false,
//   disabled = false,
//   icon,
// }: {
//   label: string
//   onPress: () => void
//   secondary?: boolean
//   danger?: boolean
//   disabled?: boolean
//   icon?: React.ReactNode
// }) {
//   return (
//     <Pressable
//       disabled={disabled}
//       onPress={onPress}
//       style={[
//         styles.actionButton,
//         secondary && styles.secondaryButton,
//         danger && styles.dangerButton,
//         disabled && styles.disabledButton,
//       ]}
//     >
//       {icon}
//       <Text
//         style={[
//           styles.actionButtonText,
//           secondary && styles.secondaryButtonText,
//           danger && styles.dangerButtonText,
//         ]}
//       >
//         {label}
//       </Text>
//     </Pressable>
//   )
// }

// function ModalShell({
//   visible,
//   title,
//   onClose,
//   children,
// }: {
//   visible: boolean
//   title: string
//   onClose: () => void
//   children: React.ReactNode
// }) {
//   return (
//     <Modal
//       visible={visible}
//       transparent
//       animationType="slide"
//       onRequestClose={onClose}
//     >
//       <View style={styles.modalOverlay}>
//         <View style={styles.modalContainer}>
//           <View style={styles.modalHeader}>
//             <Text style={styles.modalTitle}>{title}</Text>
//             <Pressable onPress={onClose} hitSlop={10}>
//               <X size={22} color={COLORS.text} />
//             </Pressable>
//           </View>

//           <ScrollView
//             style={styles.modalBody}
//             keyboardShouldPersistTaps="handled"
//           >
//             {children}
//           </ScrollView>
//         </View>
//       </View>
//     </Modal>
//   )
// }

// export default function OrdersScreen() {
//   const { t } = useManagerLocale()
//   const queryClient = useQueryClient()

//   const [activeTab, setActiveTab] = useState<MainTab>('ACTIVE_DINING')
//   const [searchTerm, setSearchTerm] = useState('')
//   const [floorFilter, setFloorFilter] = useState<FloorFilter>('ALL')
//   const [reservationFilter, setReservationFilter] =
//     useState<ReservationFilter>('ALL')

//   const [selectedOrder, setSelectedOrder] = useState<Order | null>(null)
//   const [selectedReservation, setSelectedReservation] =
//     useState<Reservation | null>(null)
//   const [selectedReservationItems, setSelectedReservationItems] =
//     useState<Reservation | null>(null)

//   const [assignedTableId, setAssignedTableId] = useState('')
//   const [showScanModal, setShowScanModal] = useState(false)
//   const [scanCode, setScanCode] = useState('')
//   const [scannedReservation, setScannedReservation] =
//     useState<Reservation | null>(null)
//   const [scanTableId, setScanTableId] = useState('')
//   const [scanLoading, setScanLoading] = useState(false)

//   const [toast, setToast] = useState<{
//     message: string
//     type: 'success' | 'error'
//   } | null>(null)

//   const showToast = (
//     message: string,
//     type: 'success' | 'error' = 'success',
//   ) => {
//     setToast({ message, type })
//   }

//   const ordersQuery = useQuery({
//     queryKey: queryKeys.orders.pendingPayment(),
//     queryFn: orderService.getPendingPayment,
//     refetchInterval: 12000,
//   })

//   const reservationsQuery = useQuery({
//     queryKey: queryKeys.reservations.all(),
//     queryFn: () => reservationService.getAll(),
//     refetchInterval: 15000,
//   })

//   const tablesQuery = useQuery({
//     queryKey: queryKeys.tables.all(),
//     queryFn: tableService.getAll,
//   })

//   const orders = ordersQuery.data ?? []
//   const reservations = reservationsQuery.data ?? []
//   const tables = tablesQuery.data ?? []

//   const refreshAll = async () => {
//     await Promise.all([
//       ordersQuery.refetch(),
//       reservationsQuery.refetch(),
//       tablesQuery.refetch(),
//     ])
//   }

//   const invalidateReservationData = async () => {
//     await Promise.all([
//       queryClient.invalidateQueries({
//         queryKey: queryKeys.reservations.all(),
//       }),
//       queryClient.invalidateQueries({
//         queryKey: queryKeys.tables.all(),
//       }),
//     ])
//   }

//   const confirmMutation = useMutation({
//     mutationFn: (id: string) => reservationService.confirm(id),
//     onSuccess: async () => {
//       await invalidateReservationData()
//       showToast(
//         t('Đã xác nhận đặt bàn thành công.', 'Reservation confirmed.'),
//       )
//     },
//     onError: () => {
//       showToast(
//         t('Không thể xác nhận đặt bàn.', 'Failed to confirm reservation.'),
//         'error',
//       )
//     },
//   })

//   const cancelMutation = useMutation({
//     mutationFn: (id: string) =>
//       reservationService.cancel(id, 'Cancelled by manager'),
//     onSuccess: async () => {
//       await invalidateReservationData()
//       showToast(t('Đã hủy đặt bàn.', 'Reservation cancelled.'))
//     },
//     onError: () => {
//       showToast(
//         t('Không thể hủy đặt bàn.', 'Failed to cancel reservation.'),
//         'error',
//       )
//     },
//   })

//   const assignMutation = useMutation({
//     mutationFn: ({
//       id,
//       tableId,
//     }: {
//       id: string
//       tableId: string
//     }) => reservationService.assignTable(id, tableId),
//     onSuccess: async () => {
//       await invalidateReservationData()
//       setSelectedReservation(null)
//       setAssignedTableId('')
//       showToast(t('Đã gán bàn thành công.', 'Table assigned successfully.'))
//     },
//     onError: () => {
//       showToast(
//         t('Không thể gán bàn.', 'Failed to assign table.'),
//         'error',
//       )
//     },
//   })

//   const checkInMutation = useMutation({
//     mutationFn: ({
//       id,
//       tableId,
//     }: {
//       id: string
//       tableId?: string
//     }) => reservationService.checkIn({ id, tableId }),
//     onSuccess: async () => {
//       await Promise.all([
//         invalidateReservationData(),
//         queryClient.invalidateQueries({
//           queryKey: queryKeys.orders.all(),
//         }),
//       ])

//       setShowScanModal(false)
//       setScannedReservation(null)
//       setScanCode('')
//       setScanTableId('')
//       showToast(
//         t('Check-in thành công.', 'Guest checked in successfully.'),
//       )
//     },
//     onError: () => {
//       showToast(
//         t('Check-in thất bại. Vui lòng kiểm tra lại.', 'Check-in failed. Please try again.'),
//         'error',
//       )
//     },
//   })

//   const metrics = useMemo(() => {
//     const pendingAmount = orders.reduce(
//       (sum, order) => sum + Number(order.totalAmount || 0),
//       0,
//     )

//     return {
//       pendingAmount,
//       activeTables: orders.length,
//       totalReservations: reservations.length,
//       pendingReservations: reservations.filter(
//         (item) => item.status === 'PENDING',
//       ).length,
//     }
//   }, [orders, reservations])

//   const filteredOrders = useMemo(() => {
//     const query = searchTerm.trim().toLowerCase()

//     return orders.filter((order) => {
//       const tableName = getTableName(order.table).toLowerCase()
//       const orderCode = (order.orderCode || order.id).toLowerCase()

//       const matchesSearch =
//         !query ||
//         tableName.includes(query) ||
//         orderCode.includes(query)

//       const matchesFloor =
//         floorFilter === 'ALL' || order.table?.floor === floorFilter

//       return matchesSearch && matchesFloor
//     })
//   }, [orders, searchTerm, floorFilter])

//   const filteredReservations = useMemo(() => {
//     const query = searchTerm.trim().toLowerCase()

//     return reservations.filter((reservation) => {
//       const matchesSearch =
//         !query ||
//         reservation.guestName.toLowerCase().includes(query) ||
//         reservation.guestPhone.toLowerCase().includes(query) ||
//         reservation.id.toLowerCase().includes(query)

//       const matchesStatus =
//         reservationFilter === 'ALL' ||
//         reservation.status === reservationFilter

//       return matchesSearch && matchesStatus
//     })
//   }, [reservations, searchTerm, reservationFilter])

//   const recommendedTables = useMemo(() => {
//     if (!selectedReservation) return tables

//     const partySize = selectedReservation.partySize || 2
//     const request = selectedReservation.specialRequest || ''

//     let preferredFloor: number | null = null

//     if (request.includes('Tầng 2') || request.includes('Floor 2')) {
//       preferredFloor = 2
//     } else if (request.includes('Tầng 3') || request.includes('Floor 3')) {
//       preferredFloor = 3
//     } else if (request.includes('Tầng 1') || request.includes('Floor 1')) {
//       preferredFloor = 1
//     }

//     return [...tables].sort((a, b) => {
//       if (a.status === 'AVAILABLE' && b.status !== 'AVAILABLE') return -1
//       if (a.status !== 'AVAILABLE' && b.status === 'AVAILABLE') return 1

//       if (preferredFloor) {
//         if (a.floor === preferredFloor && b.floor !== preferredFloor) return -1
//         if (a.floor !== preferredFloor && b.floor === preferredFloor) return 1
//       }

//       const aFits = a.capacity >= partySize
//       const bFits = b.capacity >= partySize

//       if (aFits && !bFits) return -1
//       if (!aFits && bFits) return 1

//       return a.capacity - b.capacity
//     })
//   }, [tables, selectedReservation])

//   const handleSearchReservation = async () => {
//     const cleanCode = scanCode.trim().replace(/^#/, '')

//     if (!cleanCode) {
//       showToast(
//         t('Vui lòng nhập mã đặt bàn.', 'Please enter a reservation code.'),
//         'error',
//       )
//       return
//     }

//     setScanLoading(true)
//     setScannedReservation(null)

//     try {
//       let found = reservations.find(
//         (item) =>
//           item.id.toLowerCase() === cleanCode.toLowerCase() ||
//           item.id.slice(0, 8).toLowerCase() === cleanCode.toLowerCase() ||
//           item.guestPhone === cleanCode,
//       )

//       if (!found) {
//         try {
//           found = await reservationService.getById(cleanCode)
//         } catch {
//           found = await reservationService.getByConfirmationCode(cleanCode)
//         }
//       }

//       setScannedReservation(found)
//       setScanTableId(found.tableId || '')
//       showToast(t('Đã tìm thấy đặt bàn.', 'Reservation found.'))
//     } catch {
//       showToast(
//         t('Không tìm thấy đặt bàn phù hợp.', 'No matching reservation found.'),
//         'error',
//       )
//     } finally {
//       setScanLoading(false)
//     }
//   }

//   const handleConfirmCheckIn = () => {
//     if (!scannedReservation) return

//     if (!scanTableId) {
//       showToast(
//         t('Vui lòng chọn bàn trước khi check-in.', 'Please select a table before check-in.'),
//         'error',
//       )
//       return
//     }

//     checkInMutation.mutate({
//       id: scannedReservation.id,
//       tableId: scanTableId,
//     })
//   }

//   const handleCancelReservation = (reservation: Reservation) => {
//     Alert.alert(
//       t('Hủy đặt bàn', 'Cancel reservation'),
//       t(
//         `Bạn có chắc muốn hủy đặt bàn của ${reservation.guestName}?`,
//         `Are you sure you want to cancel ${reservation.guestName}'s reservation?`,
//       ),
//       [
//         {
//           text: t('Đóng', 'Close'),
//           style: 'cancel',
//         },
//         {
//           text: t('Xác nhận hủy', 'Confirm cancellation'),
//           style: 'destructive',
//           onPress: () => cancelMutation.mutate(reservation.id),
//         },
//       ],
//     )
//   }

//   const isRefreshing =
//     ordersQuery.isRefetching ||
//     reservationsQuery.isRefetching ||
//     tablesQuery.isRefetching

//   const isInitialLoading =
//     ordersQuery.isLoading ||
//     reservationsQuery.isLoading ||
//     tablesQuery.isLoading

//   return (
//     <View style={styles.screen}>
//       <ScrollView
//         contentContainerStyle={styles.content}
//         refreshControl={
//           <RefreshControl
//             refreshing={isRefreshing}
//             onRefresh={() => {
//               void refreshAll()
//             }}
//             tintColor={COLORS.orange}
//           />
//         }
//       >
//         <ManagerPageHeading
//           eyebrow="MANAGER / OPERATIONS"
//           title={t('Đơn hàng & Đặt bàn', 'Orders & Reservations')}
//           description={t(
//             'Theo dõi bàn đang phục vụ, hóa đơn và đặt bàn trực tuyến.',
//             'Monitor active tables, billing and online reservations.',
//           )}
//           actions={
//             <Pressable
//               style={styles.refreshButton}
//               onPress={() => {
//                 void refreshAll()
//               }}
//             >
//               <RefreshCw size={16} color={COLORS.text} />
//               <Text style={styles.refreshButtonText}>
//                 {t('Làm mới', 'Refresh')}
//               </Text>
//             </Pressable>
//           }
//         />

//         <View style={styles.kpiGrid}>
//           <ManagerKPI
//             icon={CreditCard}
//             label={t('CHỜ THANH TOÁN', 'PENDING BILLING')}
//             value={formatMoney(metrics.pendingAmount)}
//             detail={t('Tổng giá trị đơn đang mở', 'Total open order value')}
//             variant="warning"
//           />
//           <ManagerKPI
//             icon={Utensils}
//             label={t('BÀN ĐANG PHỤC VỤ', 'ACTIVE TABLES')}
//             value={String(metrics.activeTables)}
//             detail={t('Đơn chờ thanh toán', 'Orders pending payment')}
//           />
//           <ManagerKPI
//             icon={CalendarDays}
//             label={t('TỔNG ĐẶT BÀN', 'TOTAL RESERVATIONS')}
//             value={String(metrics.totalReservations)}
//             detail={t('Tất cả đặt bàn', 'All reservations')}
//           />
//           <ManagerKPI
//             icon={Clock3}
//             label={t('CHỜ XÁC NHẬN', 'PENDING CONFIRMATION')}
//             value={String(metrics.pendingReservations)}
//             detail={t('Đặt bàn cần xử lý', 'Reservations to review')}
//             variant="warning"
//           />
//         </View>

//         <View style={styles.tabContainer}>
//           <Pressable
//             onPress={() => setActiveTab('ACTIVE_DINING')}
//             style={[
//               styles.tab,
//               activeTab === 'ACTIVE_DINING' && styles.activeTab,
//             ]}
//           >
//             <Receipt
//               size={17}
//               color={
//                 activeTab === 'ACTIVE_DINING'
//                   ? COLORS.orange
//                   : COLORS.muted
//               }
//             />
//             <Text
//               style={[
//                 styles.tabText,
//                 activeTab === 'ACTIVE_DINING' && styles.activeTabText,
//               ]}
//             >
//               {t('Bàn & Hóa đơn', 'Active Tables & Billing')}
//             </Text>
//           </Pressable>

//           <Pressable
//             onPress={() => setActiveTab('RESERVATIONS')}
//             style={[
//               styles.tab,
//               activeTab === 'RESERVATIONS' && styles.activeTab,
//             ]}
//           >
//             <CalendarDays
//               size={17}
//               color={
//                 activeTab === 'RESERVATIONS'
//                   ? COLORS.orange
//                   : COLORS.muted
//               }
//             />
//             <Text
//               style={[
//                 styles.tabText,
//                 activeTab === 'RESERVATIONS' && styles.activeTabText,
//               ]}
//             >
//               {t('Đặt bàn trực tuyến', 'Online Reservations')}
//             </Text>
//           </Pressable>
//         </View>

//         <View style={styles.toolbar}>
//           <View style={styles.searchBox}>
//             <Search size={18} color={COLORS.muted} />
//             <TextInput
//               value={searchTerm}
//               onChangeText={setSearchTerm}
//               placeholder={t('Tìm kiếm...', 'Search...')}
//               placeholderTextColor="#a8a29e"
//               style={styles.searchInput}
//             />
//             {searchTerm.length > 0 && (
//               <Pressable onPress={() => setSearchTerm('')}>
//                 <X size={17} color={COLORS.muted} />
//               </Pressable>
//             )}
//           </View>

//           {activeTab === 'RESERVATIONS' && (
//             <Pressable
//               style={styles.scanButton}
//               onPress={() => setShowScanModal(true)}
//             >
//               <QrCode size={17} color="#ffffff" />
//               <Text style={styles.scanButtonText}>
//                 {t('Check-in QR', 'QR Check-in')}
//               </Text>
//             </Pressable>
//           )}
//         </View>

//         {activeTab === 'ACTIVE_DINING' ? (
//           <>
//             <View style={styles.filterRow}>
//               <Text style={styles.filterLabel}>
//                 {t('Lọc tầng:', 'Floor:')}
//               </Text>

//               {(['ALL', 1, 2, 3] as FloorFilter[]).map((floor) => (
//                 <Pressable
//                   key={String(floor)}
//                   onPress={() => setFloorFilter(floor)}
//                   style={[
//                     styles.filterChip,
//                     floorFilter === floor && styles.filterChipActive,
//                   ]}
//                 >
//                   <Text
//                     style={[
//                       styles.filterChipText,
//                       floorFilter === floor && styles.filterChipTextActive,
//                     ]}
//                   >
//                     {floor === 'ALL'
//                       ? t('Tất cả', 'All')
//                       : `${t('Tầng', 'Floor')} ${floor}`}
//                   </Text>
//                 </Pressable>
//               ))}
//             </View>

//             {isInitialLoading ? (
//               <ActivityIndicator
//                 size="large"
//                 color={COLORS.orange}
//                 style={styles.loader}
//               />
//             ) : filteredOrders.length === 0 ? (
//               <EmptyState
//                 title={t('Không có đơn hàng', 'No active orders')}
//                 description={t(
//                   'Không tìm thấy đơn phù hợp với bộ lọc hiện tại.',
//                   'No orders match the current filters.',
//                 )}
//               />
//             ) : (
//               <View style={styles.cardList}>
//                 {filteredOrders.map((order) => (
//                   <View key={order.id} style={styles.orderCard}>
//                     <View style={styles.cardTopRow}>
//                       <View>
//                         <Text style={styles.cardEyebrow}>
//                           {t('BÀN', 'TABLE')}
//                         </Text>
//                         <Text style={styles.cardTitle}>
//                           {getTableName(order.table)}
//                         </Text>
//                       </View>

//                       <StatusBadge status={order.status} />
//                     </View>

//                     <View style={styles.cardDivider} />

//                     <View style={styles.infoRow}>
//                       <MapPin size={15} color={COLORS.muted} />
//                       <Text style={styles.infoText}>
//                         {t('Tầng', 'Floor')} {order.table?.floor ?? '--'}
//                       </Text>
//                     </View>

//                     <View style={styles.infoRow}>
//                       <Receipt size={15} color={COLORS.muted} />
//                       <Text style={styles.infoText}>
//                         {order.orderCode || order.id.slice(0, 8)}
//                       </Text>
//                     </View>

//                     <View style={styles.infoRow}>
//                       <CalendarDays size={15} color={COLORS.muted} />
//                       <Text style={styles.infoText}>
//                         {formatDate(order.createdAt)}
//                       </Text>
//                     </View>

//                     <View style={styles.amountRow}>
//                       <Text style={styles.amountLabel}>
//                         {t('Tổng hóa đơn', 'Total amount')}
//                       </Text>
//                       <Text style={styles.amountValue}>
//                         {formatMoney(order.totalAmount)}
//                       </Text>
//                     </View>

//                     <ActionButton
//                       label={t('Xem hóa đơn', 'View Bill')}
//                       onPress={() => setSelectedOrder(order)}
//                       icon={<Receipt size={16} color={COLORS.orange} />}
//                     />
//                   </View>
//                 ))}
//               </View>
//             )}
//           </>
//         ) : (
//           <>
//             <ScrollView
//               horizontal
//               showsHorizontalScrollIndicator={false}
//               contentContainerStyle={styles.reservationFilters}
//             >
//               {(
//                 [
//                   'ALL',
//                   'PENDING',
//                   'CONFIRMED',
//                   'COMPLETED',
//                   'CANCELLED',
//                 ] as ReservationFilter[]
//               ).map((status) => (
//                 <Pressable
//                   key={status}
//                   onPress={() => setReservationFilter(status)}
//                   style={[
//                     styles.filterChip,
//                     reservationFilter === status && styles.filterChipActive,
//                   ]}
//                 >
//                   <Text
//                     style={[
//                       styles.filterChipText,
//                       reservationFilter === status &&
//                         styles.filterChipTextActive,
//                     ]}
//                   >
//                     {status === 'ALL'
//                       ? t('Tất cả', 'All')
//                       : status}
//                   </Text>
//                 </Pressable>
//               ))}
//             </ScrollView>

//             {isInitialLoading ? (
//               <ActivityIndicator
//                 size="large"
//                 color={COLORS.orange}
//                 style={styles.loader}
//               />
//             ) : filteredReservations.length === 0 ? (
//               <EmptyState
//                 title={t('Không có đặt bàn', 'No reservations')}
//                 description={t(
//                   'Không tìm thấy đặt bàn phù hợp.',
//                   'No reservations match your search.',
//                 )}
//               />
//             ) : (
//               <View style={styles.cardList}>
//                 {filteredReservations.map((reservation) => (
//                   <View key={reservation.id} style={styles.reservationCard}>
//                     <View style={styles.cardTopRow}>
//                       <View style={styles.flexOne}>
//                         <Text style={styles.cardEyebrow}>
//                           {t('MÃ ĐẶT BÀN', 'RESERVATION CODE')}
//                         </Text>
//                         <Text style={styles.cardTitle}>
//                           #{reservation.id.slice(0, 8)}
//                         </Text>
//                       </View>
//                       <StatusBadge status={reservation.status} />
//                     </View>

//                     <View style={styles.cardDivider} />

//                     <Text style={styles.guestName}>
//                       {reservation.guestName}
//                     </Text>

//                     <View style={styles.infoRow}>
//                       <Phone size={15} color={COLORS.muted} />
//                       <Text style={styles.infoText}>
//                         {reservation.guestPhone}
//                       </Text>
//                     </View>

//                     <View style={styles.infoRow}>
//                       <CalendarDays size={15} color={COLORS.muted} />
//                       <Text style={styles.infoText}>
//                         {formatDate(reservation.reservationTime)} ·{' '}
//                         {formatTime(reservation.reservationTime)}
//                       </Text>
//                     </View>

//                     <View style={styles.infoRow}>
//                       <Users size={15} color={COLORS.muted} />
//                       <Text style={styles.infoText}>
//                         {reservation.partySize}{' '}
//                         {t('khách', 'guests')}
//                       </Text>
//                     </View>

//                     <View style={styles.infoRow}>
//                       <MapPin size={15} color={COLORS.muted} />
//                       <Text style={styles.infoText}>
//                         {reservation.table
//                           ? getTableName(reservation.table)
//                           : t('Chưa gán bàn', 'Not assigned')}
//                       </Text>
//                     </View>

//                     {!!reservation.specialRequest && (
//                       <View style={styles.requestBox}>
//                         <Text style={styles.requestLabel}>
//                           {t('Yêu cầu đặc biệt', 'Special request')}
//                         </Text>
//                         <Text style={styles.requestText}>
//                           {reservation.specialRequest}
//                         </Text>
//                       </View>
//                     )}

//                     <View style={styles.amountRow}>
//                       <Text style={styles.amountLabel}>
//                         {t('Tiền đặt cọc', 'Deposit')}
//                       </Text>
//                       <Text style={styles.amountValue}>
//                         {formatMoney(reservation.depositAmount)}
//                       </Text>
//                     </View>

//                     <View style={styles.reservationActions}>
//                       <ActionButton
//                         label={t('Món đặt trước', 'Preordered dishes')}
//                         secondary
//                         onPress={() =>
//                           setSelectedReservationItems(reservation)
//                         }
//                       />

//                       <ActionButton
//                         label={t('Gán bàn', 'Assign table')}
//                         secondary
//                         onPress={() => {
//                           setSelectedReservation(reservation)
//                           setAssignedTableId(reservation.tableId || '')
//                         }}
//                       />
//                     </View>

//                     {reservation.status === 'PENDING' && (
//                       <ActionButton
//                         label={t('Xác nhận đặt bàn', 'Confirm reservation')}
//                         onPress={() => confirmMutation.mutate(reservation.id)}
//                         disabled={confirmMutation.isPending}
//                         icon={<Check size={16} color="#ffffff" />}
//                       />
//                     )}

//                     {reservation.status === 'CONFIRMED' && (
//                       <ActionButton
//                         label={t('Check-in khách', 'Check in guest')}
//                         onPress={() => {
//                           setScannedReservation(reservation)
//                           setScanTableId(reservation.tableId || '')
//                           setScanCode(reservation.id)
//                           setShowScanModal(true)
//                         }}
//                         icon={<CheckCircle2 size={16} color="#ffffff" />}
//                       />
//                     )}

//                     {reservation.status !== 'CANCELLED' &&
//                       reservation.status !== 'COMPLETED' && (
//                         <ActionButton
//                           label={t('Hủy đặt bàn', 'Cancel reservation')}
//                           danger
//                           secondary
//                           onPress={() =>
//                             handleCancelReservation(reservation)
//                           }
//                           disabled={cancelMutation.isPending}
//                         />
//                       )}
//                   </View>
//                 ))}
//               </View>
//             )}
//           </>
//         )}
//       </ScrollView>

//       {toast && (
//         <Pressable
//           onPress={() => setToast(null)}
//           style={[
//             styles.toast,
//             toast.type === 'error' && styles.toastError,
//           ]}
//         >
//           <Text style={styles.toastText}>{toast.message}</Text>
//           <X size={16} color="#ffffff" />
//         </Pressable>
//       )}

//       <ModalShell
//         visible={!!selectedOrder}
//         title={t('Chi tiết hóa đơn', 'Bill Details')}
//         onClose={() => setSelectedOrder(null)}
//       >
//         {selectedOrder && (
//           <>
//             <View style={styles.detailHeader}>
//               <Text style={styles.cardEyebrow}>
//                 {t('MÃ ĐƠN HÀNG', 'ORDER CODE')}
//               </Text>
//               <Text style={styles.cardTitle}>
//                 {selectedOrder.orderCode || selectedOrder.id}
//               </Text>
//               <Text style={styles.infoText}>
//                 {t('Bàn', 'Table')} {getTableName(selectedOrder.table)}
//               </Text>
//             </View>

//             <Text style={styles.sectionTitle}>
//               {t('Các món đã gọi', 'Ordered items')}
//             </Text>

//             {(selectedOrder.items || []).map((item) => (
//               <View key={item.id} style={styles.billItem}>
//                 <View style={styles.flexOne}>
//                   <Text style={styles.billItemName}>
//                     {item.menuItem?.name || t('Món ăn', 'Menu item')}
//                   </Text>
//                   <Text style={styles.infoText}>
//                     {item.quantity} × {formatMoney(item.unitPrice)}
//                   </Text>
//                 </View>
//                 <Text style={styles.billItemPrice}>
//                   {formatMoney(item.quantity * Number(item.unitPrice))}
//                 </Text>
//               </View>
//             ))}

//             <View style={styles.cardDivider} />

//             <View style={styles.amountRow}>
//               <Text style={styles.amountLabel}>
//                 {t('Tạm tính', 'Subtotal')}
//               </Text>
//               <Text style={styles.amountValue}>
//                 {formatMoney(selectedOrder.subtotal)}
//               </Text>
//             </View>

//             <View style={styles.amountRow}>
//               <Text style={styles.amountLabel}>
//                 {t('Giảm giá', 'Discount')}
//               </Text>
//               <Text style={styles.amountValue}>
//                 -{formatMoney(selectedOrder.discountAmount)}
//               </Text>
//             </View>

//             <View style={styles.amountRow}>
//               <Text style={styles.amountLabel}>
//                 {t('Tổng cộng', 'Total')}
//               </Text>
//               <Text style={styles.totalAmount}>
//                 {formatMoney(selectedOrder.totalAmount)}
//               </Text>
//             </View>

//             <View style={styles.noticeBox}>
//               <Text style={styles.noticeText}>
//                 {t(
//                   'Chưa thể thực hiện thanh toán từ màn hình này vì API cần sessionId của phiên ăn. Vui lòng sử dụng luồng thanh toán đã được tích hợp ở màn hình Thu ngân.',
//                   'Payment is not available here because the payment API requires a dining sessionId. Please use the integrated cashier payment flow.',
//                 )}
//               </Text>
//             </View>
//           </>
//         )}
//       </ModalShell>

//       <ModalShell
//         visible={!!selectedReservation}
//         title={t('Gán bàn cho khách', 'Assign Table')}
//         onClose={() => {
//           setSelectedReservation(null)
//           setAssignedTableId('')
//         }}
//       >
//         {selectedReservation && (
//           <>
//             <Text style={styles.guestName}>
//               {selectedReservation.guestName}
//             </Text>
//             <Text style={styles.infoText}>
//               {selectedReservation.guestPhone}
//             </Text>
//             <Text style={styles.infoText}>
//               {selectedReservation.partySize} {t('khách', 'guests')}
//             </Text>

//             <Text style={styles.sectionTitle}>
//               {t('Chọn bàn', 'Select a table')}
//             </Text>

//             {recommendedTables.map((table) => {
//               const selected = assignedTableId === table.id

//               return (
//                 <Pressable
//                   key={table.id}
//                   onPress={() => setAssignedTableId(table.id)}
//                   style={[
//                     styles.tableOption,
//                     selected && styles.tableOptionSelected,
//                   ]}
//                 >
//                   <View style={styles.flexOne}>
//                     <Text style={styles.tableOptionName}>
//                       {getTableName(table)}
//                     </Text>
//                     <Text style={styles.infoText}>
//                       {t('Tầng', 'Floor')} {table.floor} ·{' '}
//                       {table.capacity} {t('chỗ', 'seats')}
//                     </Text>
//                   </View>

//                   <StatusBadge status={table.status} />
//                   {selected && (
//                     <Check size={18} color={COLORS.orange} />
//                   )}
//                 </Pressable>
//               )
//             })}

//             <ActionButton
//               label={t('Xác nhận gán bàn', 'Confirm table assignment')}
//               onPress={() => {
//                 if (!assignedTableId) {
//                   showToast(
//                     t('Vui lòng chọn bàn.', 'Please select a table.'),
//                     'error',
//                   )
//                   return
//                 }

//                 assignMutation.mutate({
//                   id: selectedReservation.id,
//                   tableId: assignedTableId,
//                 })
//               }}
//               disabled={assignMutation.isPending}
//             />

//             {assignMutation.isPending && (
//               <ActivityIndicator color={COLORS.orange} />
//             )}
//           </>
//         )}
//       </ModalShell>

//       <ModalShell
//         visible={showScanModal}
//         title={t('Tra cứu & Check-in', 'Lookup & Check-in')}
//         onClose={() => {
//           setShowScanModal(false)
//           setScannedReservation(null)
//           setScanCode('')
//           setScanTableId('')
//         }}
//       >
//         <View style={styles.noticeBox}>
//           <Text style={styles.noticeText}>
//             {t(
//               'Nhập mã đặt bàn, ID hoặc số điện thoại để tra cứu. Đây là nhập mã thủ công, chưa phải quét camera QR.',
//               'Enter a reservation code, ID or phone number. This is manual lookup, not camera-based QR scanning.',
//             )}
//           </Text>
//         </View>

//         <Text style={styles.fieldLabel}>
//           {t('Mã đặt bàn / ID / Số điện thoại', 'Reservation code / ID / Phone')}
//         </Text>

//         <View style={styles.searchBox}>
//           <QrCode size={18} color={COLORS.muted} />
//           <TextInput
//             value={scanCode}
//             onChangeText={setScanCode}
//             placeholder={t('Nhập mã tra cứu...', 'Enter lookup code...')}
//             placeholderTextColor="#a8a29e"
//             style={styles.searchInput}
//             autoCapitalize="none"
//           />
//         </View>

//         <ActionButton
//           label={t('Tìm đặt bàn', 'Find reservation')}
//           onPress={() => {
//             void handleSearchReservation()
//           }}
//           disabled={scanLoading}
//           icon={<Search size={16} color="#ffffff" />}
//         />

//         {scanLoading && (
//           <ActivityIndicator
//             color={COLORS.orange}
//             style={styles.loader}
//           />
//         )}

//         {scannedReservation && (
//           <>
//             <View style={styles.cardDivider} />
//             <Text style={styles.sectionTitle}>
//               {t('Thông tin đặt bàn', 'Reservation details')}
//             </Text>

//             <Text style={styles.guestName}>
//               {scannedReservation.guestName}
//             </Text>
//             <Text style={styles.infoText}>
//               {scannedReservation.guestPhone}
//             </Text>
//             <Text style={styles.infoText}>
//               #{scannedReservation.id.slice(0, 8)}
//             </Text>
//             <Text style={styles.infoText}>
//               {formatDate(scannedReservation.reservationTime)} ·{' '}
//               {formatTime(scannedReservation.reservationTime)}
//             </Text>
//             <Text style={styles.infoText}>
//               {scannedReservation.partySize} {t('khách', 'guests')}
//             </Text>

//             <StatusBadge status={scannedReservation.status} />

//             <Text style={styles.fieldLabel}>
//               {t('Chọn bàn check-in', 'Select check-in table')}
//             </Text>

//             {tables.map((table) => (
//               <Pressable
//                 key={table.id}
//                 onPress={() => setScanTableId(table.id)}
//                 style={[
//                   styles.tableOption,
//                   scanTableId === table.id && styles.tableOptionSelected,
//                 ]}
//               >
//                 <View style={styles.flexOne}>
//                   <Text style={styles.tableOptionName}>
//                     {getTableName(table)}
//                   </Text>
//                   <Text style={styles.infoText}>
//                     {t('Tầng', 'Floor')} {table.floor} · {table.capacity}{' '}
//                     {t('chỗ', 'seats')}
//                   </Text>
//                 </View>

//                 <StatusBadge status={table.status} />
//                 {scanTableId === table.id && (
//                   <Check size={18} color={COLORS.orange} />
//                 )}
//               </Pressable>
//             ))}

//             <ActionButton
//               label={t('Xác nhận Check-in', 'Confirm Check-in')}
//               onPress={handleConfirmCheckIn}
//               disabled={
//                 checkInMutation.isPending ||
//                 scannedReservation.status === 'CANCELLED' ||
//                 scannedReservation.status === 'COMPLETED'
//               }
//               icon={<CheckCircle2 size={16} color="#ffffff" />}
//             />

//             {checkInMutation.isPending && (
//               <ActivityIndicator color={COLORS.orange} />
//             )}
//           </>
//         )}
//       </ModalShell>

//       <ModalShell
//         visible={!!selectedReservationItems}
//         title={t('Món ăn đặt trước', 'Preordered Dishes')}
//         onClose={() => setSelectedReservationItems(null)}
//       >
//         {selectedReservationItems && (
//           <>
//             <Text style={styles.guestName}>
//               {selectedReservationItems.guestName}
//             </Text>
//             <Text style={styles.infoText}>
//               {selectedReservationItems.guestPhone}
//             </Text>

//             <Text style={styles.sectionTitle}>
//               {t('Danh sách món', 'Ordered items')}
//             </Text>

//             {(selectedReservationItems.reservationItems || []).length ===
//             0 ? (
//               <EmptyState
//                 title={t('Chưa có món đặt trước', 'No preordered dishes')}
//                 description={t(
//                   'Đặt bàn này chưa có món ăn được đặt trước.',
//                   'This reservation has no preordered dishes.',
//                 )}
//               />
//             ) : (
//               selectedReservationItems.reservationItems?.map((item) => (
//                 <View key={item.id} style={styles.billItem}>
//                   <View style={styles.flexOne}>
//                     <Text style={styles.billItemName}>
//                       {item.menuItem?.name ||
//                         t('Món ăn', 'Menu item')}
//                     </Text>
//                     <Text style={styles.infoText}>
//                       {item.quantity} × {formatMoney(item.unitPrice)}
//                     </Text>
//                     {!!item.notes && (
//                       <Text style={styles.infoText}>
//                         {t('Ghi chú:', 'Note:')} {item.notes}
//                       </Text>
//                     )}
//                   </View>
//                   <Text style={styles.billItemPrice}>
//                     {formatMoney(
//                       Number(item.unitPrice) * item.quantity,
//                     )}
//                   </Text>
//                 </View>
//               ))
//             )}

//             <View style={styles.cardDivider} />
//             <View style={styles.amountRow}>
//               <Text style={styles.amountLabel}>
//                 {t('Tổng món đặt trước', 'Preordered items total')}
//               </Text>
//               <Text style={styles.totalAmount}>
//                 {formatMoney(
//                   (selectedReservationItems.reservationItems || []).reduce(
//                     (sum, item) =>
//                       sum +
//                       Number(item.unitPrice) * Number(item.quantity),
//                     0,
//                   ),
//                 )}
//               </Text>
//             </View>
//           </>
//         )}
//       </ModalShell>
//     </View>
//   )
// }

// function EmptyState({
//   title,
//   description,
// }: {
//   title: string
//   description: string
// }) {
//   return (
//     <View style={styles.emptyState}>
//       <Receipt size={30} color="#a8a29e" />
//       <Text style={styles.emptyTitle}>{title}</Text>
//       <Text style={styles.emptyDescription}>{description}</Text>
//     </View>
//   )
// }

// const styles = StyleSheet.create({
//   screen: {
//     flex: 1,
//     backgroundColor: COLORS.background,
//   },
//   content: {
//     padding: 18,
//     paddingBottom: 48,
//   },
//   flexOne: {
//     flex: 1,
//   },
//   kpiGrid: {
//     flexDirection: 'row',
//     flexWrap: 'wrap',
//     gap: 12,
//     marginBottom: 22,
//   },
//   refreshButton: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     gap: 7,
//     paddingHorizontal: 13,
//     paddingVertical: 10,
//     backgroundColor: COLORS.surface,
//     borderWidth: 1,
//     borderColor: COLORS.border,
//     borderRadius: 9,
//   },
//   refreshButtonText: {
//     color: COLORS.text,
//     fontSize: 12,
//     fontWeight: '700',
//   },
//   tabContainer: {
//     flexDirection: 'row',
//     backgroundColor: COLORS.surface,
//     borderRadius: 12,
//     borderWidth: 1,
//     borderColor: COLORS.border,
//     padding: 5,
//     marginBottom: 16,
//   },
//   tab: {
//     flex: 1,
//     minHeight: 44,
//     paddingHorizontal: 8,
//     borderRadius: 9,
//     flexDirection: 'row',
//     alignItems: 'center',
//     justifyContent: 'center',
//     gap: 7,
//   },
//   activeTab: {
//     backgroundColor: COLORS.orangeLight,
//   },
//   tabText: {
//     color: COLORS.muted,
//     fontSize: 12,
//     fontWeight: '600',
//     textAlign: 'center',
//   },
//   activeTabText: {
//     color: COLORS.orange,
//     fontWeight: '800',
//   },
//   toolbar: {
//     flexDirection: 'row',
//     gap: 9,
//     marginBottom: 15,
//   },
//   searchBox: {
//     flex: 1,
//     minHeight: 46,
//     paddingHorizontal: 12,
//     flexDirection: 'row',
//     alignItems: 'center',
//     gap: 9,
//     borderWidth: 1,
//     borderColor: COLORS.border,
//     borderRadius: 10,
//     backgroundColor: COLORS.surface,
//   },
//   searchInput: {
//     flex: 1,
//     color: COLORS.text,
//     fontSize: 14,
//     paddingVertical: 9,
//   },
//   scanButton: {
//     backgroundColor: COLORS.orange,
//     borderRadius: 10,
//     paddingHorizontal: 12,
//     flexDirection: 'row',
//     alignItems: 'center',
//     gap: 6,
//   },
//   scanButtonText: {
//     color: '#ffffff',
//     fontSize: 12,
//     fontWeight: '700',
//   },
//   filterRow: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     flexWrap: 'wrap',
//     gap: 7,
//     marginBottom: 15,
//   },
//   filterLabel: {
//     color: COLORS.muted,
//     fontSize: 12,
//     fontWeight: '700',
//   },
//   reservationFilters: {
//     gap: 8,
//     paddingBottom: 15,
//   },
//   filterChip: {
//     borderWidth: 1,
//     borderColor: COLORS.border,
//     backgroundColor: COLORS.surface,
//     paddingHorizontal: 13,
//     paddingVertical: 8,
//     borderRadius: 20,
//   },
//   filterChipActive: {
//     borderColor: COLORS.orange,
//     backgroundColor: COLORS.orangeLight,
//   },
//   filterChipText: {
//     color: COLORS.muted,
//     fontSize: 12,
//     fontWeight: '600',
//   },
//   filterChipTextActive: {
//     color: COLORS.orange,
//     fontWeight: '800',
//   },
//   loader: {
//     marginVertical: 35,
//   },
//   cardList: {
//     gap: 13,
//   },
//   orderCard: {
//     backgroundColor: COLORS.surface,
//     borderWidth: 1,
//     borderColor: COLORS.border,
//     borderRadius: 13,
//     padding: 16,
//     gap: 11,
//   },
//   reservationCard: {
//     backgroundColor: COLORS.surface,
//     borderWidth: 1,
//     borderColor: COLORS.border,
//     borderRadius: 13,
//     padding: 16,
//     gap: 10,
//   },
//   cardTopRow: {
//     flexDirection: 'row',
//     justifyContent: 'space-between',
//     alignItems: 'center',
//     gap: 10,
//   },
//   cardEyebrow: {
//     color: COLORS.muted,
//     fontSize: 10,
//     fontWeight: '800',
//     letterSpacing: 0.8,
//     marginBottom: 5,
//   },
//   cardTitle: {
//     color: COLORS.text,
//     fontSize: 19,
//     fontWeight: '800',
//   },
//   cardDivider: {
//     height: 1,
//     backgroundColor: COLORS.border,
//     marginVertical: 3,
//   },
//   statusBadge: {
//     paddingHorizontal: 9,
//     paddingVertical: 5,
//     borderRadius: 20,
//     alignSelf: 'flex-start',
//   },
//   statusText: {
//     fontSize: 10,
//     fontWeight: '800',
//   },
//   infoRow: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     gap: 8,
//   },
//   infoText: {
//     color: COLORS.muted,
//     fontSize: 12,
//     lineHeight: 18,
//   },
//   amountRow: {
//     flexDirection: 'row',
//     justifyContent: 'space-between',
//     alignItems: 'center',
//     gap: 10,
//     paddingTop: 8,
//   },
//   amountLabel: {
//     color: COLORS.muted,
//     fontSize: 12,
//     fontWeight: '600',
//   },
//   amountValue: {
//     color: COLORS.text,
//     fontSize: 15,
//     fontWeight: '800',
//   },
//   totalAmount: {
//     color: COLORS.orange,
//     fontSize: 20,
//     fontWeight: '900',
//   },
//   actionButton: {
//     minHeight: 42,
//     paddingHorizontal: 13,
//     paddingVertical: 10,
//     borderRadius: 9,
//     backgroundColor: COLORS.orange,
//     flexDirection: 'row',
//     alignItems: 'center',
//     justifyContent: 'center',
//     gap: 7,
//     marginTop: 4,
//   },
//   actionButtonText: {
//     color: '#ffffff',
//     fontSize: 12,
//     fontWeight: '800',
//   },
//   secondaryButton: {
//     backgroundColor: COLORS.orangeLight,
//     borderWidth: 1,
//     borderColor: '#fed7aa',
//   },
//   secondaryButtonText: {
//     color: COLORS.orange,
//   },
//   dangerButton: {
//     backgroundColor: COLORS.redLight,
//     borderColor: '#fecaca',
//   },
//   dangerButtonText: {
//     color: COLORS.red,
//   },
//   disabledButton: {
//     opacity: 0.45,
//   },
//   guestName: {
//     color: COLORS.text,
//     fontSize: 17,
//     fontWeight: '800',
//   },
//   requestBox: {
//     backgroundColor: '#fafaf9',
//     borderRadius: 8,
//     padding: 11,
//     gap: 4,
//   },
//   requestLabel: {
//     color: COLORS.muted,
//     fontSize: 10,
//     fontWeight: '800',
//   },
//   requestText: {
//     color: COLORS.text,
//     fontSize: 12,
//     lineHeight: 18,
//   },
//   reservationActions: {
//     flexDirection: 'row',
//     flexWrap: 'wrap',
//     gap: 8,
//   },
//   modalOverlay: {
//     flex: 1,
//     backgroundColor: 'rgba(0,0,0,0.45)',
//     justifyContent: 'flex-end',
//   },
//   modalContainer: {
//     maxHeight: '90%',
//     backgroundColor: COLORS.background,
//     borderTopLeftRadius: 20,
//     borderTopRightRadius: 20,
//     paddingBottom: 25,
//   },
//   modalHeader: {
//     minHeight: 60,
//     paddingHorizontal: 19,
//     borderBottomWidth: 1,
//     borderBottomColor: COLORS.border,
//     flexDirection: 'row',
//     alignItems: 'center',
//     justifyContent: 'space-between',
//   },
//   modalTitle: {
//     color: COLORS.text,
//     fontSize: 18,
//     fontWeight: '800',
//   },
//   modalBody: {
//     padding: 18,
//   },
//   detailHeader: {
//     gap: 5,
//     marginBottom: 15,
//   },
//   sectionTitle: {
//     color: COLORS.text,
//     fontSize: 15,
//     fontWeight: '800',
//     marginTop: 17,
//     marginBottom: 10,
//   },
//   billItem: {
//     flexDirection: 'row',
//     justifyContent: 'space-between',
//     alignItems: 'flex-start',
//     gap: 12,
//     paddingVertical: 11,
//     borderBottomWidth: 1,
//     borderBottomColor: COLORS.border,
//   },
//   billItemName: {
//     color: COLORS.text,
//     fontSize: 13,
//     fontWeight: '700',
//     marginBottom: 4,
//   },
//   billItemPrice: {
//     color: COLORS.text,
//     fontSize: 13,
//     fontWeight: '800',
//   },
//   noticeBox: {
//     backgroundColor: COLORS.yellowLight,
//     borderColor: '#fde68a',
//     borderWidth: 1,
//     borderRadius: 9,
//     padding: 12,
//     marginVertical: 13,
//   },
//   noticeText: {
//     color: '#92400e',
//     fontSize: 12,
//     lineHeight: 19,
//   },
//   tableOption: {
//     backgroundColor: COLORS.surface,
//     borderWidth: 1,
//     borderColor: COLORS.border,
//     borderRadius: 10,
//     padding: 12,
//     flexDirection: 'row',
//     alignItems: 'center',
//     gap: 9,
//     marginBottom: 8,
//   },
//   tableOptionSelected: {
//     borderColor: COLORS.orange,
//     backgroundColor: COLORS.orangeLight,
//   },
//   tableOptionName: {
//     color: COLORS.text,
//     fontSize: 14,
//     fontWeight: '800',
//   },
//   fieldLabel: {
//     color: COLORS.text,
//     fontSize: 12,
//     fontWeight: '800',
//     marginTop: 15,
//     marginBottom: 8,
//   },
//   emptyState: {
//     backgroundColor: COLORS.surface,
//     borderWidth: 1,
//     borderColor: COLORS.border,
//     borderRadius: 12,
//     padding: 28,
//     alignItems: 'center',
//     gap: 9,
//   },
//   emptyTitle: {
//     color: COLORS.text,
//     fontSize: 15,
//     fontWeight: '800',
//   },
//   emptyDescription: {
//     color: COLORS.muted,
//     fontSize: 12,
//     lineHeight: 18,
//     textAlign: 'center',
//   },
//   toast: {
//     position: 'absolute',
//     left: 18,
//     right: 18,
//     bottom: 20,
//     backgroundColor: COLORS.green,
//     borderRadius: 10,
//     padding: 14,
//     flexDirection: 'row',
//     alignItems: 'center',
//     justifyContent: 'space-between',
//     elevation: 5,
//   },
//   toastError: {
//     backgroundColor: COLORS.red,
//   },
//   toastText: {
//     color: '#ffffff',
//     fontSize: 13,
//     fontWeight: '700',
//     flex: 1,
//     marginRight: 10,
//   },
// })

import React, { useMemo, useState } from 'react'
import {
  ActivityIndicator,
  Alert,
  Modal,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native'
import {
  CalendarDays,
  Check,
  CheckCircle2,
  Clock3,
  CreditCard,
  MapPin,
  Phone,
  QrCode,
  Receipt,
  RefreshCw,
  Search,
  Users,
  Utensils,
  X,
} from 'lucide-react-native'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

import { useManagerLocale } from '@/contexts/ManagerLocaleContext'
import ManagerLayout from '@/components/manager/ManagerLayout'
import ManagerKPI from '@/screens/manager/ManagerKPI'
import ManagerPageHeading from '@/screens/manager/ManagerPageHeading'
import { queryKeys } from '@/constants/queryKeys'
import { orderService } from '@/services/modules/orderService'
import { reservationService } from '@/services/modules/reservationService'
import { tableService } from '@/services/modules/tableService'
import type { Order } from '@/types/order.types'
import type { Reservation } from '@/types/reservation.types'
import type { Table } from '@/types/table.types'

type MainTab = 'ACTIVE_DINING' | 'RESERVATIONS'
type FloorFilter = number | 'ALL'
type ReservationFilter =
  | 'ALL'
  | 'PENDING'
  | 'CONFIRMED'
  | 'COMPLETED'
  | 'CANCELLED'

const COLORS = {
  background: '#FFFFFF',
  surface: '#FFFFFF',
  text: '#1a1714',
  muted: '#78716c',
  border: '#e7e2dc',
  orange: '#ea580c',
  orangeLight: '#fff7ed',
  green: '#16a34a',
  greenLight: '#f0fdf4',
  red: '#dc2626',
  redLight: '#fef2f2',
  yellow: '#d97706',
  yellowLight: '#fffbeb',
}

const formatMoney = (value: number | string | undefined) => {
  const amount = Number(value ?? 0)

  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
  }).format(Number.isFinite(amount) ? amount : 0)
}

const formatDate = (value?: string) => {
  if (!value) return '--'

  const date = new Date(value)

  if (Number.isNaN(date.getTime())) return '--'

  return date.toLocaleDateString()
}

const formatTime = (value?: string) => {
  if (!value) return '--'

  const date = new Date(value)

  if (Number.isNaN(date.getTime())) return '--'

  return date.toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
  })
}

const getTableName = (table?: Table | null) =>
  table?.tableNumber || table?.name || '--'

function StatusBadge({ status }: { status: string }) {
  const config: Record<
    string,
    { label: string; color: string; background: string }
  > = {
    AVAILABLE: {
      label: 'Available',
      color: COLORS.green,
      background: COLORS.greenLight,
    },
    RESERVED: {
      label: 'Reserved',
      color: COLORS.yellow,
      background: COLORS.yellowLight,
    },
    OCCUPIED: {
      label: 'Occupied',
      color: COLORS.red,
      background: COLORS.redLight,
    },
    CLEANING: {
      label: 'Cleaning',
      color: COLORS.muted,
      background: '#f5f5f4',
    },
    PENDING: {
      label: 'Pending',
      color: COLORS.yellow,
      background: COLORS.yellowLight,
    },
    CONFIRMED: {
      label: 'Confirmed',
      color: COLORS.green,
      background: COLORS.greenLight,
    },
    COMPLETED: {
      label: 'Completed',
      color: COLORS.muted,
      background: '#f5f5f4',
    },
    CANCELLED: {
      label: 'Cancelled',
      color: COLORS.red,
      background: COLORS.redLight,
    },
  }

  const item = config[status] ?? {
    label: status,
    color: COLORS.muted,
    background: '#f5f5f4',
  }

  return (
    <View
      style={[
        styles.statusBadge,
        { backgroundColor: item.background },
      ]}
    >
      <Text style={[styles.statusText, { color: item.color }]}>
        {item.label}
      </Text>
    </View>
  )
}

function ActionButton({
  label,
  onPress,
  secondary = false,
  danger = false,
  disabled = false,
  icon,
}: {
  label: string
  onPress: () => void
  secondary?: boolean
  danger?: boolean
  disabled?: boolean
  icon?: React.ReactNode
}) {
  return (
    <Pressable
      disabled={disabled}
      onPress={onPress}
      style={[
        styles.actionButton,
        secondary && styles.secondaryButton,
        danger && styles.dangerButton,
        disabled && styles.disabledButton,
      ]}
    >
      {icon}
      <Text
        style={[
          styles.actionButtonText,
          secondary && styles.secondaryButtonText,
          danger && styles.dangerButtonText,
        ]}
      >
        {label}
      </Text>
    </Pressable>
  )
}

function ModalShell({
  visible,
  title,
  onClose,
  children,
}: {
  visible: boolean
  title: string
  onClose: () => void
  children: React.ReactNode
}) {
  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <View style={styles.modalOverlay}>
        <View style={styles.modalContainer}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>{title}</Text>
            <Pressable onPress={onClose} hitSlop={10}>
              <X size={22} color={COLORS.text} />
            </Pressable>
          </View>

          <ScrollView
            style={styles.modalBody}
            keyboardShouldPersistTaps="handled"
          >
            {children}
          </ScrollView>
        </View>
      </View>
    </Modal>
  )
}

export default function OrdersScreen() {
  const { t } = useManagerLocale()
  const queryClient = useQueryClient()

  const [activeTab, setActiveTab] = useState<MainTab>('ACTIVE_DINING')
  const [searchTerm, setSearchTerm] = useState('')
  const [floorFilter, setFloorFilter] = useState<FloorFilter>('ALL')
  const [reservationFilter, setReservationFilter] =
    useState<ReservationFilter>('ALL')

  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null)
  const [selectedReservation, setSelectedReservation] =
    useState<Reservation | null>(null)
  const [selectedReservationItems, setSelectedReservationItems] =
    useState<Reservation | null>(null)

  const [assignedTableId, setAssignedTableId] = useState('')
  const [showScanModal, setShowScanModal] = useState(false)
  const [scanCode, setScanCode] = useState('')
  const [scannedReservation, setScannedReservation] =
    useState<Reservation | null>(null)
  const [scanTableId, setScanTableId] = useState('')
  const [scanLoading, setScanLoading] = useState(false)

  const [toast, setToast] = useState<{
    message: string
    type: 'success' | 'error'
  } | null>(null)

  const showToast = (
    message: string,
    type: 'success' | 'error' = 'success',
  ) => {
    setToast({ message, type })
  }

  const ordersQuery = useQuery({
    queryKey: queryKeys.orders.pendingPayment(),
    queryFn: orderService.getPendingPayment,
    refetchInterval: 12000,
  })

  const reservationsQuery = useQuery({
    queryKey: queryKeys.reservations.all(),
    queryFn: () => reservationService.getAll(),
    refetchInterval: 15000,
  })

  const tablesQuery = useQuery({
    queryKey: queryKeys.tables.all(),
    queryFn: tableService.getAll,
  })

  const orders = ordersQuery.data ?? []
  const reservations = reservationsQuery.data ?? []
  const tables = tablesQuery.data ?? []

  const refreshAll = async () => {
    await Promise.all([
      ordersQuery.refetch(),
      reservationsQuery.refetch(),
      tablesQuery.refetch(),
    ])
  }

  const invalidateReservationData = async () => {
    await Promise.all([
      queryClient.invalidateQueries({
        queryKey: queryKeys.reservations.all(),
      }),
      queryClient.invalidateQueries({
        queryKey: queryKeys.tables.all(),
      }),
    ])
  }

  const confirmMutation = useMutation({
    mutationFn: (id: string) => reservationService.confirm(id),
    onSuccess: async () => {
      await invalidateReservationData()
      showToast(
        t('Đã xác nhận đặt bàn thành công.', 'Reservation confirmed.'),
      )
    },
    onError: () => {
      showToast(
        t('Không thể xác nhận đặt bàn.', 'Failed to confirm reservation.'),
        'error',
      )
    },
  })

  const cancelMutation = useMutation({
    mutationFn: (id: string) =>
      reservationService.cancel(id, 'Cancelled by manager'),
    onSuccess: async () => {
      await invalidateReservationData()
      showToast(t('Đã hủy đặt bàn.', 'Reservation cancelled.'))
    },
    onError: () => {
      showToast(
        t('Không thể hủy đặt bàn.', 'Failed to cancel reservation.'),
        'error',
      )
    },
  })

  const assignMutation = useMutation({
    mutationFn: ({
      id,
      tableId,
    }: {
      id: string
      tableId: string
    }) => reservationService.assignTable(id, tableId),
    onSuccess: async () => {
      await invalidateReservationData()
      setSelectedReservation(null)
      setAssignedTableId('')
      showToast(t('Đã gán bàn thành công.', 'Table assigned successfully.'))
    },
    onError: () => {
      showToast(
        t('Không thể gán bàn.', 'Failed to assign table.'),
        'error',
      )
    },
  })

  const checkInMutation = useMutation({
    mutationFn: ({
      id,
      tableId,
    }: {
      id: string
      tableId?: string
    }) => reservationService.checkIn({ id, tableId }),
    onSuccess: async () => {
      await Promise.all([
        invalidateReservationData(),
        queryClient.invalidateQueries({
          queryKey: queryKeys.orders.all(),
        }),
      ])

      setShowScanModal(false)
      setScannedReservation(null)
      setScanCode('')
      setScanTableId('')
      showToast(
        t('Check-in thành công.', 'Guest checked in successfully.'),
      )
    },
    onError: () => {
      showToast(
        t(
          'Check-in thất bại. Vui lòng kiểm tra lại.',
          'Check-in failed. Please try again.',
        ),
        'error',
      )
    },
  })

  const metrics = useMemo(() => {
    const pendingAmount = orders.reduce(
      (sum, order) => sum + Number(order.totalAmount || 0),
      0,
    )

    return {
      pendingAmount,
      activeTables: orders.length,
      totalReservations: reservations.length,
      pendingReservations: reservations.filter(
        (item) => item.status === 'PENDING',
      ).length,
    }
  }, [orders, reservations])

  const filteredOrders = useMemo(() => {
    const query = searchTerm.trim().toLowerCase()

    return orders.filter((order) => {
      const tableName = getTableName(order.table).toLowerCase()
      const orderCode = (order.orderCode || order.id).toLowerCase()

      const matchesSearch =
        !query ||
        tableName.includes(query) ||
        orderCode.includes(query)

      const matchesFloor =
        floorFilter === 'ALL' || order.table?.floor === floorFilter

      return matchesSearch && matchesFloor
    })
  }, [orders, searchTerm, floorFilter])

  const filteredReservations = useMemo(() => {
    const query = searchTerm.trim().toLowerCase()

    return reservations.filter((reservation) => {
      const matchesSearch =
        !query ||
        reservation.guestName.toLowerCase().includes(query) ||
        reservation.guestPhone.toLowerCase().includes(query) ||
        reservation.id.toLowerCase().includes(query)

      const matchesStatus =
        reservationFilter === 'ALL' ||
        reservation.status === reservationFilter

      return matchesSearch && matchesStatus
    })
  }, [reservations, searchTerm, reservationFilter])

  const recommendedTables = useMemo(() => {
    if (!selectedReservation) return tables

    const partySize = selectedReservation.partySize || 2
    const request = selectedReservation.specialRequest || ''

    let preferredFloor: number | null = null

    if (request.includes('Tầng 2') || request.includes('Floor 2')) {
      preferredFloor = 2
    } else if (request.includes('Tầng 3') || request.includes('Floor 3')) {
      preferredFloor = 3
    } else if (request.includes('Tầng 1') || request.includes('Floor 1')) {
      preferredFloor = 1
    }

    return [...tables].sort((a, b) => {
      if (a.status === 'AVAILABLE' && b.status !== 'AVAILABLE') return -1
      if (a.status !== 'AVAILABLE' && b.status === 'AVAILABLE') return 1

      if (preferredFloor) {
        if (a.floor === preferredFloor && b.floor !== preferredFloor) return -1
        if (a.floor !== preferredFloor && b.floor === preferredFloor) return 1
      }

      const aFits = a.capacity >= partySize
      const bFits = b.capacity >= partySize

      if (aFits && !bFits) return -1
      if (!aFits && bFits) return 1

      return a.capacity - b.capacity
    })
  }, [tables, selectedReservation])

  const handleSearchReservation = async () => {
    const cleanCode = scanCode.trim().replace(/^#/, '')

    if (!cleanCode) {
      showToast(
        t('Vui lòng nhập mã đặt bàn.', 'Please enter a reservation code.'),
        'error',
      )
      return
    }

    setScanLoading(true)
    setScannedReservation(null)

    try {
      let found = reservations.find(
        (item) =>
          item.id.toLowerCase() === cleanCode.toLowerCase() ||
          item.id.slice(0, 8).toLowerCase() === cleanCode.toLowerCase() ||
          item.guestPhone === cleanCode,
      )

      if (!found) {
        try {
          found = await reservationService.getById(cleanCode)
        } catch {
          found = await reservationService.getByConfirmationCode(cleanCode)
        }
      }

      setScannedReservation(found)
      setScanTableId(found.tableId || '')
      showToast(t('Đã tìm thấy đặt bàn.', 'Reservation found.'))
    } catch {
      showToast(
        t('Không tìm thấy đặt bàn phù hợp.', 'No matching reservation found.'),
        'error',
      )
    } finally {
      setScanLoading(false)
    }
  }

  const handleConfirmCheckIn = () => {
    if (!scannedReservation) return

    if (!scanTableId) {
      showToast(
        t(
          'Vui lòng chọn bàn trước khi check-in.',
          'Please select a table before check-in.',
        ),
        'error',
      )
      return
    }

    checkInMutation.mutate({
      id: scannedReservation.id,
      tableId: scanTableId,
    })
  }

  const handleCancelReservation = (reservation: Reservation) => {
    Alert.alert(
      t('Hủy đặt bàn', 'Cancel reservation'),
      t(
        `Bạn có chắc muốn hủy đặt bàn của ${reservation.guestName}?`,
        `Are you sure you want to cancel ${reservation.guestName}'s reservation?`,
      ),
      [
        {
          text: t('Đóng', 'Close'),
          style: 'cancel',
        },
        {
          text: t('Xác nhận hủy', 'Confirm cancellation'),
          style: 'destructive',
          onPress: () => cancelMutation.mutate(reservation.id),
        },
      ],
    )
  }

  const isRefreshing =
    ordersQuery.isRefetching ||
    reservationsQuery.isRefetching ||
    tablesQuery.isRefetching

  const isInitialLoading =
    ordersQuery.isLoading ||
    reservationsQuery.isLoading ||
    tablesQuery.isLoading

  return (
    <ManagerLayout
      activeKey="orders"
      title={t('Đơn hàng & Đặt bàn', 'Orders & Reservations')}
      subtitle={t(
        'Theo dõi bàn đang phục vụ, hóa đơn và đặt bàn trực tuyến.',
        'Monitor active tables, billing and online reservations.',
      )}
    >
      <View style={styles.screen}>
        <ScrollView
          contentContainerStyle={styles.content}
          refreshControl={
            <RefreshControl
              refreshing={isRefreshing}
              onRefresh={() => {
                void refreshAll()
              }}
              tintColor={COLORS.orange}
            />
          }
        >
          <ManagerPageHeading
            eyebrow="MANAGER / OPERATIONS"
            title={t('Đơn hàng & Đặt bàn', 'Orders & Reservations')}
            description={t(
              'Theo dõi bàn đang phục vụ, hóa đơn và đặt bàn trực tuyến.',
              'Monitor active tables, billing and online reservations.',
            )}
            actions={
              <Pressable
                style={styles.refreshButton}
                onPress={() => {
                  void refreshAll()
                }}
              >
                <RefreshCw size={16} color={COLORS.text} />
                <Text style={styles.refreshButtonText}>
                  {t('Làm mới', 'Refresh')}
                </Text>
              </Pressable>
            }
          />

          <View style={styles.kpiGrid}>
            <ManagerKPI
              icon={CreditCard}
              label={t('CHỜ THANH TOÁN', 'PENDING BILLING')}
              value={formatMoney(metrics.pendingAmount)}
              detail={t('Tổng giá trị đơn đang mở', 'Total open order value')}
              variant="warning"
            />

            <ManagerKPI
              icon={Utensils}
              label={t('BÀN ĐANG PHỤC VỤ', 'ACTIVE TABLES')}
              value={String(metrics.activeTables)}
              detail={t('Đơn chờ thanh toán', 'Orders pending payment')}
            />

            <ManagerKPI
              icon={CalendarDays}
              label={t('TỔNG ĐẶT BÀN', 'TOTAL RESERVATIONS')}
              value={String(metrics.totalReservations)}
              detail={t('Tất cả đặt bàn', 'All reservations')}
            />

            <ManagerKPI
              icon={Clock3}
              label={t('CHỜ XÁC NHẬN', 'PENDING CONFIRMATION')}
              value={String(metrics.pendingReservations)}
              detail={t('Đặt bàn cần xử lý', 'Reservations to review')}
              variant="warning"
            />
          </View>

          <View style={styles.tabContainer}>
            <Pressable
              onPress={() => setActiveTab('ACTIVE_DINING')}
              style={[
                styles.tab,
                activeTab === 'ACTIVE_DINING' && styles.activeTab,
              ]}
            >
              <Receipt
                size={17}
                color={
                  activeTab === 'ACTIVE_DINING'
                    ? COLORS.orange
                    : COLORS.muted
                }
              />
              <Text
                style={[
                  styles.tabText,
                  activeTab === 'ACTIVE_DINING' && styles.activeTabText,
                ]}
              >
                {t('Bàn & Hóa đơn', 'Active Tables & Billing')}
              </Text>
            </Pressable>

            <Pressable
              onPress={() => setActiveTab('RESERVATIONS')}
              style={[
                styles.tab,
                activeTab === 'RESERVATIONS' && styles.activeTab,
              ]}
            >
              <CalendarDays
                size={17}
                color={
                  activeTab === 'RESERVATIONS'
                    ? COLORS.orange
                    : COLORS.muted
                }
              />
              <Text
                style={[
                  styles.tabText,
                  activeTab === 'RESERVATIONS' && styles.activeTabText,
                ]}
              >
                {t('Đặt bàn trực tuyến', 'Online Reservations')}
              </Text>
            </Pressable>
          </View>

          <View style={styles.toolbar}>
            <View style={styles.searchBox}>
              <Search size={18} color={COLORS.muted} />
              <TextInput
                value={searchTerm}
                onChangeText={setSearchTerm}
                placeholder={t('Tìm kiếm...', 'Search...')}
                placeholderTextColor="#a8a29e"
                style={styles.searchInput}
              />
              {searchTerm.length > 0 && (
                <Pressable onPress={() => setSearchTerm('')}>
                  <X size={17} color={COLORS.muted} />
                </Pressable>
              )}
            </View>

            {activeTab === 'RESERVATIONS' && (
              <Pressable
                style={styles.scanButton}
                onPress={() => setShowScanModal(true)}
              >
                <QrCode size={17} color="#ffffff" />
                <Text style={styles.scanButtonText}>
                  {t('Check-in QR', 'QR Check-in')}
                </Text>
              </Pressable>
            )}
          </View>

          {activeTab === 'ACTIVE_DINING' ? (
            <>
              <View style={styles.filterRow}>
                <Text style={styles.filterLabel}>
                  {t('Lọc tầng:', 'Floor:')}
                </Text>

                {(['ALL', 1, 2, 3] as FloorFilter[]).map((floor) => (
                  <Pressable
                    key={String(floor)}
                    onPress={() => setFloorFilter(floor)}
                    style={[
                      styles.filterChip,
                      floorFilter === floor && styles.filterChipActive,
                    ]}
                  >
                    <Text
                      style={[
                        styles.filterChipText,
                        floorFilter === floor && styles.filterChipTextActive,
                      ]}
                    >
                      {floor === 'ALL'
                        ? t('Tất cả', 'All')
                        : `${t('Tầng', 'Floor')} ${floor}`}
                    </Text>
                  </Pressable>
                ))}
              </View>

              {isInitialLoading ? (
                <ActivityIndicator
                  size="large"
                  color={COLORS.orange}
                  style={styles.loader}
                />
              ) : filteredOrders.length === 0 ? (
                <EmptyState
                  title={t('Không có đơn hàng', 'No active orders')}
                  description={t(
                    'Không tìm thấy đơn phù hợp với bộ lọc hiện tại.',
                    'No orders match the current filters.',
                  )}
                />
              ) : (
                <View style={styles.cardList}>
                  {filteredOrders.map((order) => (
                    <View key={order.id} style={styles.orderCard}>
                      <View style={styles.cardTopRow}>
                        <View style={styles.flexOne}>
                          <Text style={styles.cardEyebrow}>
                            {t('BÀN', 'TABLE')}
                          </Text>
                          <Text style={styles.cardTitle}>
                            {getTableName(order.table)}
                          </Text>
                        </View>

                        <StatusBadge status={order.status} />
                      </View>

                      <View style={styles.cardDivider} />

                      <View style={styles.infoRow}>
                        <MapPin size={15} color={COLORS.muted} />
                        <Text style={styles.infoText}>
                          {t('Tầng', 'Floor')} {order.table?.floor ?? '--'}
                        </Text>
                      </View>

                      <View style={styles.infoRow}>
                        <Receipt size={15} color={COLORS.muted} />
                        <Text style={styles.infoText}>
                          {order.orderCode || order.id.slice(0, 8)}
                        </Text>
                      </View>

                      <View style={styles.infoRow}>
                        <CalendarDays size={15} color={COLORS.muted} />
                        <Text style={styles.infoText}>
                          {formatDate(order.createdAt)}
                        </Text>
                      </View>

                      <View style={styles.amountRow}>
                        <Text style={styles.amountLabel}>
                          {t('Tổng hóa đơn', 'Total amount')}
                        </Text>
                        <Text style={styles.amountValue}>
                          {formatMoney(order.totalAmount)}
                        </Text>
                      </View>

                      <ActionButton
                        label={t('Xem hóa đơn', 'View Bill')}
                        onPress={() => setSelectedOrder(order)}
                        icon={<Receipt size={16} color={COLORS.orange} />}
                      />
                    </View>
                  ))}
                </View>
              )}
            </>
          ) : (
            <>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.reservationFilters}
              >
                {(
                  [
                    'ALL',
                    'PENDING',
                    'CONFIRMED',
                    'COMPLETED',
                    'CANCELLED',
                  ] as ReservationFilter[]
                ).map((status) => (
                  <Pressable
                    key={status}
                    onPress={() => setReservationFilter(status)}
                    style={[
                      styles.filterChip,
                      reservationFilter === status && styles.filterChipActive,
                    ]}
                  >
                    <Text
                      style={[
                        styles.filterChipText,
                        reservationFilter === status &&
                          styles.filterChipTextActive,
                      ]}
                    >
                      {status === 'ALL'
                        ? t('Tất cả', 'All')
                        : status}
                    </Text>
                  </Pressable>
                ))}
              </ScrollView>

              {isInitialLoading ? (
                <ActivityIndicator
                  size="large"
                  color={COLORS.orange}
                  style={styles.loader}
                />
              ) : filteredReservations.length === 0 ? (
                <EmptyState
                  title={t('Không có đặt bàn', 'No reservations')}
                  description={t(
                    'Không tìm thấy đặt bàn phù hợp.',
                    'No reservations match your search.',
                  )}
                />
              ) : (
                <View style={styles.cardList}>
                  {filteredReservations.map((reservation) => (
                    <View key={reservation.id} style={styles.reservationCard}>
                      <View style={styles.cardTopRow}>
                        <View style={styles.flexOne}>
                          <Text style={styles.cardEyebrow}>
                            {t('MÃ ĐẶT BÀN', 'RESERVATION CODE')}
                          </Text>
                          <Text style={styles.cardTitle}>
                            #{reservation.id.slice(0, 8)}
                          </Text>
                        </View>

                        <StatusBadge status={reservation.status} />
                      </View>

                      <View style={styles.cardDivider} />

                      <Text style={styles.guestName}>
                        {reservation.guestName}
                      </Text>

                      <View style={styles.infoRow}>
                        <Phone size={15} color={COLORS.muted} />
                        <Text style={styles.infoText}>
                          {reservation.guestPhone}
                        </Text>
                      </View>

                      <View style={styles.infoRow}>
                        <CalendarDays size={15} color={COLORS.muted} />
                        <Text style={styles.infoText}>
                          {formatDate(reservation.reservationTime)} ·{' '}
                          {formatTime(reservation.reservationTime)}
                        </Text>
                      </View>

                      <View style={styles.infoRow}>
                        <Users size={15} color={COLORS.muted} />
                        <Text style={styles.infoText}>
                          {reservation.partySize} {t('khách', 'guests')}
                        </Text>
                      </View>

                      <View style={styles.infoRow}>
                        <MapPin size={15} color={COLORS.muted} />
                        <Text style={styles.infoText}>
                          {reservation.table
                            ? getTableName(reservation.table)
                            : t('Chưa gán bàn', 'Not assigned')}
                        </Text>
                      </View>

                      {!!reservation.specialRequest && (
                        <View style={styles.requestBox}>
                          <Text style={styles.requestLabel}>
                            {t('Yêu cầu đặc biệt', 'Special request')}
                          </Text>
                          <Text style={styles.requestText}>
                            {reservation.specialRequest}
                          </Text>
                        </View>
                      )}

                      <View style={styles.amountRow}>
                        <Text style={styles.amountLabel}>
                          {t('Tiền đặt cọc', 'Deposit')}
                        </Text>
                        <Text style={styles.amountValue}>
                          {formatMoney(reservation.depositAmount)}
                        </Text>
                      </View>

                      <View style={styles.reservationActions}>
                        <ActionButton
                          label={t('Món đặt trước', 'Preordered dishes')}
                          secondary
                          onPress={() =>
                            setSelectedReservationItems(reservation)
                          }
                        />

                        <ActionButton
                          label={t('Gán bàn', 'Assign table')}
                          secondary
                          onPress={() => {
                            setSelectedReservation(reservation)
                            setAssignedTableId(reservation.tableId || '')
                          }}
                        />
                      </View>

                      {reservation.status === 'PENDING' && (
                        <ActionButton
                          label={t('Xác nhận đặt bàn', 'Confirm reservation')}
                          onPress={() => confirmMutation.mutate(reservation.id)}
                          disabled={confirmMutation.isPending}
                          icon={<Check size={16} color="#ffffff" />}
                        />
                      )}

                      {reservation.status === 'CONFIRMED' && (
                        <ActionButton
                          label={t('Check-in khách', 'Check in guest')}
                          onPress={() => {
                            setScannedReservation(reservation)
                            setScanTableId(reservation.tableId || '')
                            setScanCode(reservation.id)
                            setShowScanModal(true)
                          }}
                          icon={<CheckCircle2 size={16} color="#ffffff" />}
                        />
                      )}

                      {reservation.status !== 'CANCELLED' &&
                        reservation.status !== 'COMPLETED' && (
                          <ActionButton
                            label={t('Hủy đặt bàn', 'Cancel reservation')}
                            danger
                            secondary
                            onPress={() =>
                              handleCancelReservation(reservation)
                            }
                            disabled={cancelMutation.isPending}
                          />
                        )}
                    </View>
                  ))}
                </View>
              )}
            </>
          )}
        </ScrollView>

        {toast && (
          <Pressable
            onPress={() => setToast(null)}
            style={[
              styles.toast,
              toast.type === 'error' && styles.toastError,
            ]}
          >
            <Text style={styles.toastText}>{toast.message}</Text>
            <X size={16} color="#ffffff" />
          </Pressable>
        )}

        <ModalShell
          visible={!!selectedOrder}
          title={t('Chi tiết hóa đơn', 'Bill Details')}
          onClose={() => setSelectedOrder(null)}
        >
          {selectedOrder && (
            <>
              <View style={styles.detailHeader}>
                <Text style={styles.cardEyebrow}>
                  {t('MÃ ĐƠN HÀNG', 'ORDER CODE')}
                </Text>
                <Text style={styles.cardTitle}>
                  {selectedOrder.orderCode || selectedOrder.id}
                </Text>
                <Text style={styles.infoText}>
                  {t('Bàn', 'Table')} {getTableName(selectedOrder.table)}
                </Text>
              </View>

              <Text style={styles.sectionTitle}>
                {t('Các món đã gọi', 'Ordered items')}
              </Text>

              {(selectedOrder.items || []).map((item) => (
                <View key={item.id} style={styles.billItem}>
                  <View style={styles.flexOne}>
                    <Text style={styles.billItemName}>
                      {item.menuItem?.name || t('Món ăn', 'Menu item')}
                    </Text>
                    <Text style={styles.infoText}>
                      {item.quantity} × {formatMoney(item.unitPrice)}
                    </Text>
                  </View>
                  <Text style={styles.billItemPrice}>
                    {formatMoney(item.quantity * Number(item.unitPrice))}
                  </Text>
                </View>
              ))}

              <View style={styles.cardDivider} />

              <View style={styles.amountRow}>
                <Text style={styles.amountLabel}>
                  {t('Tạm tính', 'Subtotal')}
                </Text>
                <Text style={styles.amountValue}>
                  {formatMoney(selectedOrder.subtotal)}
                </Text>
              </View>

              <View style={styles.amountRow}>
                <Text style={styles.amountLabel}>
                  {t('Giảm giá', 'Discount')}
                </Text>
                <Text style={styles.amountValue}>
                  -{formatMoney(selectedOrder.discountAmount)}
                </Text>
              </View>

              <View style={styles.amountRow}>
                <Text style={styles.amountLabel}>
                  {t('Tổng cộng', 'Total')}
                </Text>
                <Text style={styles.totalAmount}>
                  {formatMoney(selectedOrder.totalAmount)}
                </Text>
              </View>

              <View style={styles.noticeBox}>
                <Text style={styles.noticeText}>
                  {t(
                    'Chưa thể thực hiện thanh toán từ màn hình này vì API cần sessionId của phiên ăn. Vui lòng sử dụng luồng thanh toán đã được tích hợp ở màn hình Thu ngân.',
                    'Payment is not available here because the payment API requires a dining sessionId. Please use the integrated cashier payment flow.',
                  )}
                </Text>
              </View>
            </>
          )}
        </ModalShell>

        <ModalShell
          visible={!!selectedReservation}
          title={t('Gán bàn cho khách', 'Assign Table')}
          onClose={() => {
            setSelectedReservation(null)
            setAssignedTableId('')
          }}
        >
          {selectedReservation && (
            <>
              <Text style={styles.guestName}>
                {selectedReservation.guestName}
              </Text>
              <Text style={styles.infoText}>
                {selectedReservation.guestPhone}
              </Text>
              <Text style={styles.infoText}>
                {selectedReservation.partySize} {t('khách', 'guests')}
              </Text>

              <Text style={styles.sectionTitle}>
                {t('Chọn bàn', 'Select a table')}
              </Text>

              {recommendedTables.map((table) => {
                const selected = assignedTableId === table.id

                return (
                  <Pressable
                    key={table.id}
                    onPress={() => setAssignedTableId(table.id)}
                    style={[
                      styles.tableOption,
                      selected && styles.tableOptionSelected,
                    ]}
                  >
                    <View style={styles.flexOne}>
                      <Text style={styles.tableOptionName}>
                        {getTableName(table)}
                      </Text>
                      <Text style={styles.infoText}>
                        {t('Tầng', 'Floor')} {table.floor} · {table.capacity}{' '}
                        {t('chỗ', 'seats')}
                      </Text>
                    </View>

                    <StatusBadge status={table.status} />
                    {selected && (
                      <Check size={18} color={COLORS.orange} />
                    )}
                  </Pressable>
                )
              })}

              <ActionButton
                label={t('Xác nhận gán bàn', 'Confirm table assignment')}
                onPress={() => {
                  if (!assignedTableId) {
                    showToast(
                      t('Vui lòng chọn bàn.', 'Please select a table.'),
                      'error',
                    )
                    return
                  }

                  assignMutation.mutate({
                    id: selectedReservation.id,
                    tableId: assignedTableId,
                  })
                }}
                disabled={assignMutation.isPending}
              />

              {assignMutation.isPending && (
                <ActivityIndicator color={COLORS.orange} />
              )}
            </>
          )}
        </ModalShell>

        <ModalShell
          visible={showScanModal}
          title={t('Tra cứu & Check-in', 'Lookup & Check-in')}
          onClose={() => {
            setShowScanModal(false)
            setScannedReservation(null)
            setScanCode('')
            setScanTableId('')
          }}
        >
          <View style={styles.noticeBox}>
            <Text style={styles.noticeText}>
              {t(
                'Nhập mã đặt bàn, ID hoặc số điện thoại để tra cứu. Đây là nhập mã thủ công, chưa phải quét camera QR.',
                'Enter a reservation code, ID or phone number. This is manual lookup, not camera-based QR scanning.',
              )}
            </Text>
          </View>

          <Text style={styles.fieldLabel}>
            {t(
              'Mã đặt bàn / ID / Số điện thoại',
              'Reservation code / ID / Phone',
            )}
          </Text>

          <View style={styles.searchBox}>
            <QrCode size={18} color={COLORS.muted} />
            <TextInput
              value={scanCode}
              onChangeText={setScanCode}
              placeholder={t('Nhập mã tra cứu...', 'Enter lookup code...')}
              placeholderTextColor="#a8a29e"
              style={styles.searchInput}
              autoCapitalize="none"
            />
          </View>

          <ActionButton
            label={t('Tìm đặt bàn', 'Find reservation')}
            onPress={() => {
              void handleSearchReservation()
            }}
            disabled={scanLoading}
            icon={<Search size={16} color="#ffffff" />}
          />

          {scanLoading && (
            <ActivityIndicator
              color={COLORS.orange}
              style={styles.loader}
            />
          )}

          {scannedReservation && (
            <>
              <View style={styles.cardDivider} />
              <Text style={styles.sectionTitle}>
                {t('Thông tin đặt bàn', 'Reservation details')}
              </Text>

              <Text style={styles.guestName}>
                {scannedReservation.guestName}
              </Text>
              <Text style={styles.infoText}>
                {scannedReservation.guestPhone}
              </Text>
              <Text style={styles.infoText}>
                #{scannedReservation.id.slice(0, 8)}
              </Text>
              <Text style={styles.infoText}>
                {formatDate(scannedReservation.reservationTime)} ·{' '}
                {formatTime(scannedReservation.reservationTime)}
              </Text>
              <Text style={styles.infoText}>
                {scannedReservation.partySize} {t('khách', 'guests')}
              </Text>

              <StatusBadge status={scannedReservation.status} />

              <Text style={styles.fieldLabel}>
                {t('Chọn bàn check-in', 'Select check-in table')}
              </Text>

              {tables.map((table) => (
                <Pressable
                  key={table.id}
                  onPress={() => setScanTableId(table.id)}
                  style={[
                    styles.tableOption,
                    scanTableId === table.id && styles.tableOptionSelected,
                  ]}
                >
                  <View style={styles.flexOne}>
                    <Text style={styles.tableOptionName}>
                      {getTableName(table)}
                    </Text>
                    <Text style={styles.infoText}>
                      {t('Tầng', 'Floor')} {table.floor} · {table.capacity}{' '}
                      {t('chỗ', 'seats')}
                    </Text>
                  </View>

                  <StatusBadge status={table.status} />
                  {scanTableId === table.id && (
                    <Check size={18} color={COLORS.orange} />
                  )}
                </Pressable>
              ))}

              <ActionButton
                label={t('Xác nhận Check-in', 'Confirm Check-in')}
                onPress={handleConfirmCheckIn}
                disabled={
                  checkInMutation.isPending ||
                  scannedReservation.status === 'CANCELLED' ||
                  scannedReservation.status === 'COMPLETED'
                }
                icon={<CheckCircle2 size={16} color="#ffffff" />}
              />

              {checkInMutation.isPending && (
                <ActivityIndicator color={COLORS.orange} />
              )}
            </>
          )}
        </ModalShell>

        <ModalShell
          visible={!!selectedReservationItems}
          title={t('Món ăn đặt trước', 'Preordered Dishes')}
          onClose={() => setSelectedReservationItems(null)}
        >
          {selectedReservationItems && (
            <>
              <Text style={styles.guestName}>
                {selectedReservationItems.guestName}
              </Text>
              <Text style={styles.infoText}>
                {selectedReservationItems.guestPhone}
              </Text>

              <Text style={styles.sectionTitle}>
                {t('Danh sách món', 'Ordered items')}
              </Text>

              {(selectedReservationItems.reservationItems || []).length ===
              0 ? (
                <EmptyState
                  title={t('Chưa có món đặt trước', 'No preordered dishes')}
                  description={t(
                    'Đặt bàn này chưa có món ăn được đặt trước.',
                    'This reservation has no preordered dishes.',
                  )}
                />
              ) : (
                selectedReservationItems.reservationItems?.map((item) => (
                  <View key={item.id} style={styles.billItem}>
                    <View style={styles.flexOne}>
                      <Text style={styles.billItemName}>
                        {item.menuItem?.name || t('Món ăn', 'Menu item')}
                      </Text>
                      <Text style={styles.infoText}>
                        {item.quantity} × {formatMoney(item.unitPrice)}
                      </Text>
                      {!!item.notes && (
                        <Text style={styles.infoText}>
                          {t('Ghi chú:', 'Note:')} {item.notes}
                        </Text>
                      )}
                    </View>
                    <Text style={styles.billItemPrice}>
                      {formatMoney(
                        Number(item.unitPrice) * item.quantity,
                      )}
                    </Text>
                  </View>
                ))
              )}

              <View style={styles.cardDivider} />
              <View style={styles.amountRow}>
                <Text style={styles.amountLabel}>
                  {t('Tổng món đặt trước', 'Preordered items total')}
                </Text>
                <Text style={styles.totalAmount}>
                  {formatMoney(
                    (selectedReservationItems.reservationItems || []).reduce(
                      (sum, item) =>
                        sum +
                        Number(item.unitPrice) * Number(item.quantity),
                      0,
                    ),
                  )}
                </Text>
              </View>
            </>
          )}
        </ModalShell>
      </View>
    </ManagerLayout>
  )
}

function EmptyState({
  title,
  description,
}: {
  title: string
  description: string
}) {
  return (
    <View style={styles.emptyState}>
      <Receipt size={30} color="#a8a29e" />
      <Text style={styles.emptyTitle}>{title}</Text>
      <Text style={styles.emptyDescription}>{description}</Text>
    </View>
  )
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    width: '100%',
    minWidth: 0,
    backgroundColor: COLORS.background,
  },

  content: {
    width: '100%',
    maxWidth: 1440,
    alignSelf: 'center',
    paddingHorizontal: 24,
    paddingTop: 22,
    paddingBottom: 48,
  },

  flexOne: {
    flex: 1,
    minWidth: 0,
  },

  kpiGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 14,
    marginBottom: 24,
  },

  refreshButton: {
    minHeight: 40,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    paddingHorizontal: 14,
    paddingVertical: 10,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 9,
  },

  refreshButtonText: {
    color: COLORS.text,
    fontSize: 12,
    fontWeight: '700',
  },

  tabContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    backgroundColor: COLORS.surface,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 5,
    marginBottom: 16,
  },

  tab: {
    flex: 1,
    minWidth: 150,
    minHeight: 46,
    paddingHorizontal: 10,
    borderRadius: 9,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
  },

  activeTab: {
    backgroundColor: COLORS.orangeLight,
  },

  tabText: {
    color: COLORS.muted,
    fontSize: 12,
    fontWeight: '600',
    textAlign: 'center',
  },

  activeTabText: {
    color: COLORS.orange,
    fontWeight: '800',
  },

  toolbar: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginBottom: 16,
  },

  searchBox: {
    flex: 1,
    minWidth: 200,
    minHeight: 46,
    paddingHorizontal: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 10,
    backgroundColor: COLORS.surface,
  },

  searchInput: {
    flex: 1,
    minWidth: 0,
    color: COLORS.text,
    fontSize: 14,
    paddingVertical: 9,
  },

  scanButton: {
    minHeight: 46,
    backgroundColor: COLORS.orange,
    borderRadius: 10,
    paddingHorizontal: 15,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
  },

  scanButtonText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '700',
  },

  filterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 16,
  },

  filterLabel: {
    color: COLORS.muted,
    fontSize: 12,
    fontWeight: '700',
  },

  reservationFilters: {
    gap: 8,
    paddingBottom: 15,
  },

  filterChip: {
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surface,
    paddingHorizontal: 13,
    paddingVertical: 8,
    borderRadius: 20,
  },

  filterChipActive: {
    borderColor: COLORS.orange,
    backgroundColor: COLORS.orangeLight,
  },

  filterChipText: {
    color: COLORS.muted,
    fontSize: 12,
    fontWeight: '600',
  },

  filterChipTextActive: {
    color: COLORS.orange,
    fontWeight: '800',
  },

  loader: {
    marginVertical: 35,
  },

  cardList: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 14,
  },

  orderCard: {
    flexGrow: 1,
    flexBasis: 300,
    minWidth: 0,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 13,
    padding: 17,
    gap: 11,
  },

  reservationCard: {
    flexGrow: 1,
    flexBasis: 320,
    minWidth: 0,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 13,
    padding: 17,
    gap: 10,
  },

  cardTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 10,
  },

  cardEyebrow: {
    color: COLORS.muted,
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.8,
    marginBottom: 5,
  },

  cardTitle: {
    color: COLORS.text,
    fontSize: 19,
    fontWeight: '800',
  },

  cardDivider: {
    height: 1,
    backgroundColor: COLORS.border,
    marginVertical: 3,
  },

  statusBadge: {
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 20,
    alignSelf: 'flex-start',
  },

  statusText: {
    fontSize: 10,
    fontWeight: '800',
  },

  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    minWidth: 0,
  },

  infoText: {
    color: COLORS.muted,
    fontSize: 12,
    lineHeight: 18,
    flexShrink: 1,
  },

  amountRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 10,
    paddingTop: 8,
  },

  amountLabel: {
    color: COLORS.muted,
    fontSize: 12,
    fontWeight: '600',
  },

  amountValue: {
    color: COLORS.text,
    fontSize: 15,
    fontWeight: '800',
  },

  totalAmount: {
    color: COLORS.orange,
    fontSize: 20,
    fontWeight: '900',
  },

  actionButton: {
    minHeight: 42,
    flexGrow: 1,
    paddingHorizontal: 13,
    paddingVertical: 10,
    borderRadius: 9,
    backgroundColor: COLORS.orange,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    marginTop: 4,
  },

  actionButtonText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '800',
    textAlign: 'center',
  },

  secondaryButton: {
    backgroundColor: COLORS.orangeLight,
    borderWidth: 1,
    borderColor: '#fed7aa',
  },

  secondaryButtonText: {
    color: COLORS.orange,
  },

  dangerButton: {
    backgroundColor: COLORS.redLight,
    borderColor: '#fecaca',
  },

  dangerButtonText: {
    color: COLORS.red,
  },

  disabledButton: {
    opacity: 0.45,
  },

  guestName: {
    color: COLORS.text,
    fontSize: 17,
    fontWeight: '800',
  },

  requestBox: {
    backgroundColor: '#fafaf9',
    borderRadius: 8,
    padding: 11,
    gap: 4,
  },

  requestLabel: {
    color: COLORS.muted,
    fontSize: 10,
    fontWeight: '800',
  },

  requestText: {
    color: COLORS.text,
    fontSize: 12,
    lineHeight: 18,
  },

  reservationActions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },

  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
    justifyContent: 'flex-end',
  },

  modalContainer: {
    width: '100%',
    maxWidth: 720,
    maxHeight: '90%',
    alignSelf: 'center',
    backgroundColor: COLORS.background,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingBottom: 25,
  },

  modalHeader: {
    minHeight: 60,
    paddingHorizontal: 19,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },

  modalTitle: {
    color: COLORS.text,
    fontSize: 18,
    fontWeight: '800',
    flex: 1,
    paddingRight: 12,
  },

  modalBody: {
    padding: 18,
  },

  detailHeader: {
    gap: 5,
    marginBottom: 15,
  },

  sectionTitle: {
    color: COLORS.text,
    fontSize: 15,
    fontWeight: '800',
    marginTop: 17,
    marginBottom: 10,
  },

  billItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 12,
    paddingVertical: 11,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },

  billItemName: {
    color: COLORS.text,
    fontSize: 13,
    fontWeight: '700',
    marginBottom: 4,
  },

  billItemPrice: {
    color: COLORS.text,
    fontSize: 13,
    fontWeight: '800',
  },

  noticeBox: {
    backgroundColor: COLORS.yellowLight,
    borderColor: '#fde68a',
    borderWidth: 1,
    borderRadius: 9,
    padding: 12,
    marginVertical: 13,
  },

  noticeText: {
    color: '#92400e',
    fontSize: 12,
    lineHeight: 19,
  },

  tableOption: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 10,
    padding: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    marginBottom: 8,
  },

  tableOptionSelected: {
    borderColor: COLORS.orange,
    backgroundColor: COLORS.orangeLight,
  },

  tableOptionName: {
    color: COLORS.text,
    fontSize: 14,
    fontWeight: '800',
  },

  fieldLabel: {
    color: COLORS.text,
    fontSize: 12,
    fontWeight: '800',
    marginTop: 15,
    marginBottom: 8,
  },

  emptyState: {
    width: '100%',
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    padding: 28,
    alignItems: 'center',
    gap: 9,
  },

  emptyTitle: {
    color: COLORS.text,
    fontSize: 15,
    fontWeight: '800',
    textAlign: 'center',
  },

  emptyDescription: {
    color: COLORS.muted,
    fontSize: 12,
    lineHeight: 18,
    textAlign: 'center',
  },

  toast: {
    position: 'absolute',
    left: 18,
    right: 18,
    bottom: 20,
    backgroundColor: COLORS.green,
    borderRadius: 10,
    padding: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    elevation: 5,
    zIndex: 100,
  },

  toastError: {
    backgroundColor: COLORS.red,
  },

  toastText: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: '700',
    flex: 1,
    marginRight: 10,
  },
})
