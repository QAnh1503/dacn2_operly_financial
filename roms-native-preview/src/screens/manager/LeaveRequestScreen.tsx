
// import React, { useMemo, useState } from 'react'
// import {
//   Alert,
//   Modal,
//   Pressable,
//   ScrollView,
//   StyleSheet,
//   Text,
//   View,
// } from 'react-native'
// import {
//   CalendarDays,
//   ClipboardCheck,
//   FileClock,
//   CheckCircle2,
//   XCircle,
//   Clock3,
// } from 'lucide-react-native'

// import { useManagerLocale } from '@/contexts/ManagerLocaleContext'

// type LeaveStatus = 'PENDING' | 'APPROVED' | 'REJECTED'
// type LeaveFilter = 'ALL' | LeaveStatus

// interface LeaveRequest {
//   id: string
//   name: string
//   roleVi: string
//   roleEn: string
//   date: string
//   reasonVi: string
//   reasonEn: string
//   status: LeaveStatus
//   coverVi: string
//   coverEn: string
// }

// const INITIAL_REQUESTS: LeaveRequest[] = [
//   {
//     id: '1',
//     name: 'Trần Vân A',
//     roleVi: 'Bếp trưởng • Ca sáng',
//     roleEn: 'Head Chef • Morning Shift',
//     date: '15/10/2023 - 16/10/2023 (2 days)',
//     reasonVi: 'Về quê giải quyết việc gia đình đột xuất.',
//     reasonEn: 'Personal family emergency out of town.',
//     status: 'PENDING',
//     coverVi: 'Nhân sự thay thế: Lê Thị B (Bếp phó)',
//     coverEn: 'Covering Staff: Le Thi B (Sous Chef)',
//   },
//   {
//     id: '2',
//     name: 'Nguyễn Mai Linh',
//     roleVi: 'Phục vụ bàn • Ca tối',
//     roleEn: 'Waiter • Evening Shift',
//     date: '18/10/2023 (1 day)',
//     reasonVi: 'Sốt virus, cần nghỉ ngơi 1 ngày theo chỉ định của bác sĩ.',
//     reasonEn: 'Medical sick leave under doctor prescription.',
//     status: 'PENDING',
//     coverVi: 'Nhân sự thay thế: Lê Thị B (Bếp phó)',
//     coverEn: 'Covering Staff: Le Thi B (Sous Chef)',
//   },
//   {
//     id: '3',
//     name: 'Phạm Hữu Hoàng',
//     roleVi: 'Pha chế • Ca sáng',
//     roleEn: 'Barista • Morning Shift',
//     date: '10/10/2023 (1 day)',
//     reasonVi: 'Nghỉ bù ngày lễ Quốc Khánh.',
//     reasonEn: 'Compensatory day off for national holiday.',
//     status: 'APPROVED',
//     coverVi: 'Nhân sự thay thế: Lê Thị B (Bếp phó)',
//     coverEn: 'Covering Staff: Le Thi B (Sous Chef)',
//   },
// ]

// export default function LeaveRequestScreen() {
//   const { t, isEn } = useManagerLocale()
//   const [requests, setRequests] = useState(INITIAL_REQUESTS)
//   const [filter, setFilter] = useState<LeaveFilter>('ALL')

//   const pendingCount = requests.filter(
//     (item) => item.status === 'PENDING',
//   ).length

//   const filteredRequests = useMemo(() => {
//     if (filter === 'ALL') return requests
//     return requests.filter((item) => item.status === filter)
//   }, [filter, requests])

//   const getInitials = (name: string) =>
//     name
//       .split(' ')
//       .map((part) => part[0])
//       .join('')
//       .slice(-2)

//   const getStatusLabel = (status: LeaveStatus) => {
//     switch (status) {
//       case 'APPROVED':
//         return t('Đã duyệt', 'Approved')
//       case 'REJECTED':
//         return t('Đã từ chối', 'Rejected')
//       default:
//         return t('Chờ duyệt', 'Pending')
//     }
//   }

//   const updateStatus = (id: string, status: LeaveStatus) => {
//     const request = requests.find((item) => item.id === id)
//     if (!request) return

//     const action = status === 'APPROVED'
//       ? t('duyệt', 'approve')
//       : t('từ chối', 'reject')

//     Alert.alert(
//       t('Xác nhận', 'Confirm'),
//       t(
//         `Bạn có chắc muốn ${action} đơn nghỉ phép của ${request.name}?`,
//         `Are you sure you want to ${action} the leave request from ${request.name}?`,
//       ),
//       [
//         {
//           text: t('Hủy', 'Cancel'),
//           style: 'cancel',
//         },
//         {
//           text: t('Xác nhận', 'Confirm'),
//           onPress: () => {
//             setRequests((current) =>
//               current.map((item) =>
//                 item.id === id ? { ...item, status } : item,
//               ),
//             )
//           },
//         },
//       ],
//     )
//   }

//   const filters: { key: LeaveFilter; label: string }[] = [
//     {
//       key: 'ALL',
//       label: t('Tất cả', 'All'),
//     },
//     {
//       key: 'PENDING',
//       label: t(`Chờ duyệt (${pendingCount})`, `Pending (${pendingCount})`),
//     },
//     {
//       key: 'APPROVED',
//       label: t('Đã duyệt', 'Approved'),
//     },
//     {
//       key: 'REJECTED',
//       label: t('Từ chối', 'Rejected'),
//     },
//   ]

//   return (
//     <ScrollView
//       style={styles.screen}
//       contentContainerStyle={styles.content}
//       showsVerticalScrollIndicator={false}
//     >
//       <View style={styles.heading}>
//         <Text style={styles.title}>
//           {t('Yêu cầu nghỉ phép', 'Leave Requests & Approvals')}
//         </Text>
//         <Text style={styles.description}>
//           {t(
//             'Quản lý và phê duyệt đơn xin nghỉ của nhân viên',
//             'Review and approve employee time-off requests',
//           )}
//         </Text>
//       </View>

//       <ScrollView
//         horizontal
//         showsHorizontalScrollIndicator={false}
//         contentContainerStyle={styles.filterList}
//       >
//         {filters.map((item) => {
//           const selected = filter === item.key

//           return (
//             <Pressable
//               key={item.key}
//               onPress={() => setFilter(item.key)}
//               style={[
//                 styles.filterButton,
//                 selected && styles.filterButtonSelected,
//               ]}
//             >
//               <Text
//                 style={[
//                   styles.filterText,
//                   selected && styles.filterTextSelected,
//                 ]}
//               >
//                 {item.label}
//               </Text>
//             </Pressable>
//           )
//         })}
//       </ScrollView>

//       <View style={styles.summary}>
//         <View style={styles.summaryIcon}>
//           <Clock3 size={20} color="#D97706" />
//         </View>
//         <View style={styles.summaryContent}>
//           <Text style={styles.summaryNumber}>{pendingCount}</Text>
//           <Text style={styles.summaryLabel}>
//             {t('Đơn đang chờ duyệt', 'Requests awaiting approval')}
//           </Text>
//         </View>
//       </View>

//       {filteredRequests.length === 0 ? (
//         <View style={styles.emptyState}>
//           <ClipboardCheck size={34} color="#9CA3AF" />
//           <Text style={styles.emptyTitle}>
//             {t('Không có đơn nghỉ phép', 'No leave requests')}
//           </Text>
//           <Text style={styles.emptyDescription}>
//             {t(
//               'Không tìm thấy đơn nào trong trạng thái này.',
//               'There are no requests with this status.',
//             )}
//           </Text>
//         </View>
//       ) : (
//         <View style={styles.cardList}>
//           {filteredRequests.map((request) => {
//             const isApproved = request.status === 'APPROVED'
//             const isRejected = request.status === 'REJECTED'

//             return (
//               <View
//                 key={request.id}
//                 style={[
//                   styles.card,
//                   isApproved && styles.approvedCard,
//                   isRejected && styles.rejectedCard,
//                 ]}
//               >
//                 <View style={styles.cardHeader}>
//                   <View style={styles.personInfo}>
//                     <View style={styles.avatar}>
//                       <Text style={styles.avatarText}>
//                         {getInitials(request.name)}
//                       </Text>
//                     </View>

//                     <View style={styles.personText}>
//                       <Text style={styles.personName}>{request.name}</Text>
//                       <Text style={styles.personRole}>
//                         {isEn ? request.roleEn : request.roleVi}
//                       </Text>
//                     </View>
//                   </View>

//                   <View
//                     style={[
//                       styles.statusBadge,
//                       isApproved && styles.approvedBadge,
//                       isRejected && styles.rejectedBadge,
//                     ]}
//                   >
//                     {isApproved ? (
//                       <CheckCircle2 size={13} color="#15803D" />
//                     ) : isRejected ? (
//                       <XCircle size={13} color="#DC2626" />
//                     ) : (
//                       <Clock3 size={13} color="#B45309" />
//                     )}
//                     <Text
//                       style={[
//                         styles.statusText,
//                         isApproved && styles.approvedText,
//                         isRejected && styles.rejectedText,
//                       ]}
//                     >
//                       {getStatusLabel(request.status)}
//                     </Text>
//                   </View>
//                 </View>

//                 <View style={styles.dateSection}>
//                   <CalendarDays size={18} color="#EA580C" />
//                   <View style={styles.dateContent}>
//                     <Text style={styles.dateText}>{request.date}</Text>
//                     <Text style={styles.leaveType}>
//                       {t('Nghỉ phép năm', 'Annual Leave')}
//                     </Text>
//                   </View>
//                 </View>

//                 <View style={styles.reasonSection}>
//                   <FileClock size={17} color="#78716C" />
//                   <Text style={styles.reasonText}>
//                     {isEn ? request.reasonEn : request.reasonVi}
//                   </Text>
//                 </View>

//                 <View style={styles.coverSection}>
//                   <Text style={styles.coverText}>
//                     {`▧ ${isEn ? request.coverEn : request.coverVi}`}
//                   </Text>
//                 </View>

//                 {request.status === 'PENDING' && (
//                   <View style={styles.actions}>
//                     <Pressable
//                       style={styles.rejectButton}
//                       onPress={() => updateStatus(request.id, 'REJECTED')}
//                     >
//                       <XCircle size={16} color="#DC2626" />
//                       <Text style={styles.rejectButtonText}>
//                         {t('Từ chối', 'Reject')}
//                       </Text>
//                     </Pressable>

//                     <Pressable
//                       style={styles.approveButton}
//                       onPress={() => updateStatus(request.id, 'APPROVED')}
//                     >
//                       <ClipboardCheck size={17} color="#FFFFFF" />
//                       <Text style={styles.approveButtonText}>
//                         {t('Duyệt nhanh', 'Approve')}
//                       </Text>
//                     </Pressable>
//                   </View>
//                 )}
//               </View>
//             )
//           })}
//         </View>
//       )}

//       <Text style={styles.footerNote}>
//         {t(
//           'Lưu ý: Dữ liệu hiện tại là dữ liệu mẫu. Thao tác duyệt/từ chối chỉ cập nhật trạng thái trong giao diện.',
//           'Note: These are sample records. Approve/reject actions only update the local screen state.',
//         )}
//       </Text>
//     </ScrollView>
//   )
// }

// const styles = StyleSheet.create({
//   screen: {
//     flex: 1,
//     backgroundColor: '#F7F5F2',
//   },
//   content: {
//     padding: 20,
//     paddingBottom: 40,
//   },
//   heading: {
//     marginBottom: 22,
//   },
//   title: {
//     fontSize: 24,
//     fontWeight: '800',
//     color: '#292524',
//     marginBottom: 7,
//   },
//   description: {
//     fontSize: 13,
//     lineHeight: 20,
//     color: '#78716C',
//   },
//   filterList: {
//     gap: 9,
//     paddingBottom: 18,
//   },
//   filterButton: {
//     paddingHorizontal: 15,
//     paddingVertical: 10,
//     borderRadius: 10,
//     backgroundColor: '#FFFFFF',
//     borderWidth: 1,
//     borderColor: '#E7E5E4',
//   },
//   filterButtonSelected: {
//     backgroundColor: '#EA580C',
//     borderColor: '#EA580C',
//   },
//   filterText: {
//     fontSize: 12,
//     fontWeight: '600',
//     color: '#57534E',
//   },
//   filterTextSelected: {
//     color: '#FFFFFF',
//   },
//   summary: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     backgroundColor: '#FFFBEB',
//     borderWidth: 1,
//     borderColor: '#FDE68A',
//     borderRadius: 13,
//     padding: 15,
//     marginBottom: 18,
//     gap: 12,
//   },
//   summaryIcon: {
//     width: 40,
//     height: 40,
//     borderRadius: 12,
//     backgroundColor: '#FEF3C7',
//     alignItems: 'center',
//     justifyContent: 'center',
//   },
//   summaryContent: {
//     gap: 2,
//   },
//   summaryNumber: {
//     fontSize: 21,
//     fontWeight: '800',
//     color: '#92400E',
//   },
//   summaryLabel: {
//     fontSize: 12,
//     color: '#92400E',
//   },
//   cardList: {
//     gap: 14,
//   },
//   card: {
//     backgroundColor: '#FFFFFF',
//     borderWidth: 1,
//     borderColor: '#E7E5E4',
//     borderRadius: 15,
//     padding: 16,
//   },
//   approvedCard: {
//     borderColor: '#BBF7D0',
//   },
//   rejectedCard: {
//     borderColor: '#FECACA',
//   },
//   cardHeader: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     justifyContent: 'space-between',
//     gap: 10,
//     marginBottom: 17,
//   },
//   personInfo: {
//     flex: 1,
//     flexDirection: 'row',
//     alignItems: 'center',
//     gap: 10,
//   },
//   avatar: {
//     width: 43,
//     height: 43,
//     borderRadius: 14,
//     backgroundColor: '#FFEDD5',
//     alignItems: 'center',
//     justifyContent: 'center',
//   },
//   avatarText: {
//     color: '#C2410C',
//     fontSize: 13,
//     fontWeight: '800',
//   },
//   personText: {
//     flex: 1,
//     gap: 4,
//   },
//   personName: {
//     fontSize: 14,
//     fontWeight: '700',
//     color: '#292524',
//   },
//   personRole: {
//     fontSize: 11,
//     color: '#78716C',
//   },
//   statusBadge: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     gap: 4,
//     paddingHorizontal: 8,
//     paddingVertical: 6,
//     borderRadius: 20,
//     backgroundColor: '#FEF3C7',
//   },
//   approvedBadge: {
//     backgroundColor: '#DCFCE7',
//   },
//   rejectedBadge: {
//     backgroundColor: '#FEE2E2',
//   },
//   statusText: {
//     fontSize: 10,
//     fontWeight: '700',
//     color: '#B45309',
//   },
//   approvedText: {
//     color: '#15803D',
//   },
//   rejectedText: {
//     color: '#DC2626',
//   },
//   dateSection: {
//     flexDirection: 'row',
//     alignItems: 'flex-start',
//     gap: 10,
//     paddingVertical: 13,
//     borderTopWidth: 1,
//     borderTopColor: '#F5F5F4',
//   },
//   dateContent: {
//     flex: 1,
//     gap: 5,
//   },
//   dateText: {
//     fontSize: 12,
//     fontWeight: '700',
//     color: '#44403C',
//   },
//   leaveType: {
//     fontSize: 11,
//     color: '#A8A29E',
//   },
//   reasonSection: {
//     flexDirection: 'row',
//     alignItems: 'flex-start',
//     gap: 9,
//     paddingVertical: 12,
//     borderTopWidth: 1,
//     borderTopColor: '#F5F5F4',
//   },
//   reasonText: {
//     flex: 1,
//     fontSize: 12,
//     lineHeight: 19,
//     color: '#57534E',
//   },
//   coverSection: {
//     backgroundColor: '#FAFAF9',
//     padding: 11,
//     borderRadius: 9,
//     marginTop: 2,
//   },
//   coverText: {
//     fontSize: 11,
//     lineHeight: 17,
//     color: '#78716C',
//   },
//   actions: {
//     flexDirection: 'row',
//     gap: 10,
//     marginTop: 15,
//     paddingTop: 13,
//     borderTopWidth: 1,
//     borderTopColor: '#F5F5F4',
//   },
//   rejectButton: {
//     flex: 1,
//     minHeight: 43,
//     flexDirection: 'row',
//     alignItems: 'center',
//     justifyContent: 'center',
//     gap: 7,
//     borderRadius: 9,
//     borderWidth: 1,
//     borderColor: '#FECACA',
//     backgroundColor: '#FFFFFF',
//   },
//   rejectButtonText: {
//     fontSize: 12,
//     fontWeight: '700',
//     color: '#DC2626',
//   },
//   approveButton: {
//     flex: 1.2,
//     minHeight: 43,
//     flexDirection: 'row',
//     alignItems: 'center',
//     justifyContent: 'center',
//     gap: 7,
//     borderRadius: 9,
//     backgroundColor: '#EA580C',
//   },
//   approveButtonText: {
//     fontSize: 12,
//     fontWeight: '700',
//     color: '#FFFFFF',
//   },
//   emptyState: {
//     alignItems: 'center',
//     justifyContent: 'center',
//     backgroundColor: '#FFFFFF',
//     borderRadius: 14,
//     padding: 30,
//     gap: 10,
//   },
//   emptyTitle: {
//     fontSize: 15,
//     fontWeight: '700',
//     color: '#44403C',
//   },
//   emptyDescription: {
//     fontSize: 12,
//     color: '#A8A29E',
//     textAlign: 'center',
//   },
//   footerNote: {
//     marginTop: 20,
//     fontSize: 11,
//     lineHeight: 17,
//     color: '#A8A29E',
//   },
// })
import React, { useMemo, useState } from 'react'
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native'
import {
  CalendarDays,
  ClipboardCheck,
  FileClock,
  CheckCircle2,
  XCircle,
  Clock3,
  Users,
  CalendarCheck,
  Hourglass,
  UserRound,
  ArrowRight,
} from 'lucide-react-native'

import { useManagerLocale } from '@/contexts/ManagerLocaleContext'
import ManagerLayout from '@/components/manager/ManagerLayout'

type LeaveStatus = 'PENDING' | 'APPROVED' | 'REJECTED'
type LeaveFilter = 'ALL' | LeaveStatus

interface LeaveRequest {
  id: string
  name: string
  roleVi: string
  roleEn: string
  date: string
  reasonVi: string
  reasonEn: string
  status: LeaveStatus
  coverVi: string
  coverEn: string
}

const INITIAL_REQUESTS: LeaveRequest[] = [
  {
    id: '1',
    name: 'Trần Vân A',
    roleVi: 'Bếp trưởng • Ca sáng',
    roleEn: 'Head Chef • Morning Shift',
    date: '15/10/2023 - 16/10/2023 (2 days)',
    reasonVi: 'Về quê giải quyết việc gia đình đột xuất.',
    reasonEn: 'Personal family emergency out of town.',
    status: 'PENDING',
    coverVi: 'Nhân sự thay thế: Lê Thị B (Bếp phó)',
    coverEn: 'Covering Staff: Le Thi B (Sous Chef)',
  },
  {
    id: '2',
    name: 'Nguyễn Mai Linh',
    roleVi: 'Phục vụ bàn • Ca tối',
    roleEn: 'Waiter • Evening Shift',
    date: '18/10/2023 (1 day)',
    reasonVi: 'Sốt virus, cần nghỉ ngơi 1 ngày theo chỉ định của bác sĩ.',
    reasonEn: 'Medical sick leave under doctor prescription.',
    status: 'PENDING',
    coverVi: 'Nhân sự thay thế: Lê Thị B (Bếp phó)',
    coverEn: 'Covering Staff: Le Thi B (Sous Chef)',
  },
  {
    id: '3',
    name: 'Phạm Hữu Hoàng',
    roleVi: 'Pha chế • Ca sáng',
    roleEn: 'Barista • Morning Shift',
    date: '10/10/2023 (1 day)',
    reasonVi: 'Nghỉ bù ngày lễ Quốc Khánh.',
    reasonEn: 'Compensatory day off for national holiday.',
    status: 'APPROVED',
    coverVi: 'Nhân sự thay thế: Lê Thị B (Bếp phó)',
    coverEn: 'Covering Staff: Le Thi B (Sous Chef)',
  },
]

export default function LeaveRequestScreen() {
  const { t, isEn } = useManagerLocale()
  const { width } = useWindowDimensions()
  const isMobile = width < 640
  const isTablet = width >= 640 && width < 1024

  const [requests, setRequests] = useState<LeaveRequest[]>(INITIAL_REQUESTS)
  const [filter, setFilter] = useState<LeaveFilter>('ALL')

  const pendingCount = requests.filter((item) => item.status === 'PENDING').length
  const approvedCount = requests.filter((item) => item.status === 'APPROVED').length
  const rejectedCount = requests.filter((item) => item.status === 'REJECTED').length

  const filteredRequests = useMemo(() => {
    if (filter === 'ALL') return requests
    return requests.filter((item) => item.status === filter)
  }, [filter, requests])

  const getInitials = (name: string) =>
    name
      .split(' ')
      .map((part) => part[0])
      .join('')
      .slice(-2)

  const getStatusLabel = (status: LeaveStatus) => {
    switch (status) {
      case 'APPROVED':
        return t('Đã duyệt', 'Approved')
      case 'REJECTED':
        return t('Đã từ chối', 'Rejected')
      default:
        return t('Chờ duyệt', 'Pending')
    }
  }

  const updateStatus = (id: string, status: LeaveStatus) => {
    const request = requests.find((item) => item.id === id)
    if (!request) return

    const action = status === 'APPROVED'
      ? t('duyệt', 'approve')
      : t('từ chối', 'reject')

    Alert.alert(
      t('Xác nhận', 'Confirm'),
      t(
        `Bạn có chắc muốn ${action} đơn nghỉ phép của ${request.name}?`,
        `Are you sure you want to ${action} the leave request from ${request.name}?`,
      ),
      [
        { text: t('Hủy', 'Cancel'), style: 'cancel' },
        {
          text: t('Xác nhận', 'Confirm'),
          onPress: () => {
            setRequests((current) =>
              current.map((item) =>
                item.id === id ? { ...item, status } : item,
              ),
            )
          },
        },
      ],
    )
  }

  const filters: { key: LeaveFilter; label: string; count?: number }[] = [
    { key: 'ALL', label: t('Tất cả', 'All'), count: requests.length },
    { key: 'PENDING', label: t('Chờ duyệt', 'Pending'), count: pendingCount },
    { key: 'APPROVED', label: t('Đã duyệt', 'Approved'), count: approvedCount },
    { key: 'REJECTED', label: t('Từ chối', 'Rejected'), count: rejectedCount },
  ]

  const renderRequestCard = (request: LeaveRequest) => {
    const isApproved = request.status === 'APPROVED'
    const isRejected = request.status === 'REJECTED'

    return (
      <View
        key={request.id}
        style={[
          styles.requestCard,
          isApproved && styles.approvedCard,
          isRejected && styles.rejectedCard,
        ]}
      >
        <View style={styles.cardTop}>
          <View style={styles.employeeBlock}>
            <View style={styles.avatar}>
              <Text style={styles.avatarText}>{getInitials(request.name)}</Text>
            </View>
            <View style={styles.employeeText}>
              <Text style={styles.employeeName}>{request.name}</Text>
              <Text style={styles.employeeRole}>
                {isEn ? request.roleEn : request.roleVi}
              </Text>
            </View>
          </View>

          <View
            style={[
              styles.statusBadge,
              isApproved && styles.approvedBadge,
              isRejected && styles.rejectedBadge,
            ]}
          >
            {isApproved ? (
              <CheckCircle2 size={14} color="#15803D" />
            ) : isRejected ? (
              <XCircle size={14} color="#DC2626" />
            ) : (
              <Clock3 size={14} color="#B45309" />
            )}
            <Text
              style={[
                styles.statusText,
                isApproved && styles.approvedStatusText,
                isRejected && styles.rejectedStatusText,
              ]}
            >
              {getStatusLabel(request.status)}
            </Text>
          </View>
        </View>

        <View style={styles.infoDivider} />

        <View style={styles.infoRow}>
          <View style={styles.infoIcon}>
            <CalendarDays size={17} color="#EA580C" />
          </View>
          <View style={styles.infoContent}>
            <Text style={styles.infoLabel}>{t('Thời gian nghỉ', 'Leave period')}</Text>
            <Text style={styles.dateText}>{request.date}</Text>
            <Text style={styles.leaveType}>{t('Nghỉ phép năm', 'Annual Leave')}</Text>
          </View>
        </View>

        <View style={styles.infoRow}>
          <View style={styles.infoIconMuted}>
            <FileClock size={17} color="#78716C" />
          </View>
          <View style={styles.infoContent}>
            <Text style={styles.infoLabel}>{t('Lý do nghỉ', 'Reason')}</Text>
            <Text style={styles.reasonText}>
              {isEn ? request.reasonEn : request.reasonVi}
            </Text>
          </View>
        </View>

        <View style={styles.coverBox}>
          <Users size={15} color="#A16207" />
          <Text style={styles.coverText}>
            {isEn ? request.coverEn : request.coverVi}
          </Text>
        </View>

        {request.status === 'PENDING' && (
          <View style={[styles.actions, isMobile && styles.actionsMobile]}>
            <Pressable
              accessibilityRole="button"
              onPress={() => updateStatus(request.id, 'REJECTED')}
              style={({ pressed }) => [
                styles.rejectButton,
                pressed && styles.buttonPressed,
              ]}
            >
              <XCircle size={16} color="#DC2626" />
              <Text style={styles.rejectButtonText}>{t('Từ chối', 'Reject')}</Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              onPress={() => updateStatus(request.id, 'APPROVED')}
              style={({ pressed }) => [
                styles.approveButton,
                pressed && styles.buttonPressed,
              ]}
            >
              <CheckCircle2 size={16} color="#FFFFFF" />
              <Text style={styles.approveButtonText}>
                {t('Duyệt yêu cầu', 'Approve request')}
              </Text>
              <ArrowRight size={15} color="#FFFFFF" />
            </Pressable>
          </View>
        )}

        {request.status !== 'PENDING' && (
          <View style={styles.processedNote}>
            {isApproved ? (
              <CheckCircle2 size={15} color="#15803D" />
            ) : (
              <XCircle size={15} color="#DC2626" />
            )}
            <Text style={[
              styles.processedText,
              isRejected && styles.rejectedStatusText,
            ]}>
              {isApproved
                ? t('Yêu cầu đã được phê duyệt', 'This request has been approved')
                : t('Yêu cầu đã bị từ chối', 'This request has been rejected')}
            </Text>
          </View>
        )}
      </View>
    )
  }

  return (
    <ManagerLayout activeKey="leave-requests">
      <ScrollView
        style={styles.screen}
        contentContainerStyle={[
          styles.content,
          isMobile && styles.contentMobile,
        ]}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.pageHeader}>
          <View style={styles.headingCopy}>
            <View style={styles.eyebrow}>
              <CalendarCheck size={14} color="#EA580C" />
              <Text style={styles.eyebrowText}>
                {t('QUẢN LÝ NHÂN SỰ', 'HUMAN RESOURCES')}
              </Text>
            </View>
            <Text style={styles.pageTitle}>
              {t('Yêu cầu nghỉ phép', 'Leave Requests')}
            </Text>
            <Text style={styles.pageDescription}>
              {t(
                'Theo dõi, quản lý và phê duyệt đơn xin nghỉ của nhân viên.',
                'Review, manage and approve employee time-off requests.',
              )}
            </Text>
          </View>
          <View style={styles.headerCounter}>
            <View style={styles.headerCounterIcon}>
              <Hourglass size={18} color="#EA580C" />
            </View>
            <View>
              <Text style={styles.headerCounterValue}>{pendingCount}</Text>
              <Text style={styles.headerCounterLabel}>
                {t('Đang chờ xử lý', 'Awaiting review')}
              </Text>
            </View>
          </View>
        </View>

        <View style={[styles.statsGrid, isMobile && styles.statsGridMobile]}>
          <View style={styles.statCard}>
            <View style={[styles.statIcon, styles.statIconOrange]}>
              <ClipboardCheck size={19} color="#EA580C" />
            </View>
            <Text style={styles.statValue}>{requests.length}</Text>
            <Text style={styles.statLabel}>{t('Tổng yêu cầu', 'Total requests')}</Text>
          </View>
          <View style={styles.statCard}>
            <View style={[styles.statIcon, styles.statIconAmber]}>
              <Clock3 size={19} color="#B45309" />
            </View>
            <Text style={styles.statValue}>{pendingCount}</Text>
            <Text style={styles.statLabel}>{t('Chờ phê duyệt', 'Pending')}</Text>
          </View>
          <View style={styles.statCard}>
            <View style={[styles.statIcon, styles.statIconGreen]}>
              <CheckCircle2 size={19} color="#15803D" />
            </View>
            <Text style={styles.statValue}>{approvedCount}</Text>
            <Text style={styles.statLabel}>{t('Đã phê duyệt', 'Approved')}</Text>
          </View>
          <View style={styles.statCard}>
            <View style={[styles.statIcon, styles.statIconRed]}>
              <XCircle size={19} color="#DC2626" />
            </View>
            <Text style={styles.statValue}>{rejectedCount}</Text>
            <Text style={styles.statLabel}>{t('Đã từ chối', 'Rejected')}</Text>
          </View>
        </View>

        <View style={styles.listSection}>
          <View style={[styles.listHeader, isMobile && styles.listHeaderMobile]}>
            <View style={styles.listHeading}>
              <Text style={styles.sectionTitle}>
                {t('Danh sách đơn nghỉ phép', 'Leave request list')}
              </Text>
              <Text style={styles.sectionSubtitle}>
                {t('Xem chi tiết và xử lý từng yêu cầu', 'Review details and process each request')}
              </Text>
            </View>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.filterList}
            >
              {filters.map((item) => {
                const selected = filter === item.key
                return (
                  <Pressable
                    key={item.key}
                    onPress={() => setFilter(item.key)}
                    style={[
                      styles.filterButton,
                      selected && styles.filterButtonSelected,
                    ]}
                  >
                    <Text style={[
                      styles.filterText,
                      selected && styles.filterTextSelected,
                    ]}>
                      {item.label}
                    </Text>
                    <View style={[
                      styles.filterCount,
                      selected && styles.filterCountSelected,
                    ]}>
                      <Text style={[
                        styles.filterCountText,
                        selected && styles.filterCountTextSelected,
                      ]}>
                        {item.count}
                      </Text>
                    </View>
                  </Pressable>
                )
              })}
            </ScrollView>
          </View>

          {filteredRequests.length === 0 ? (
            <View style={styles.emptyState}>
              <View style={styles.emptyIcon}>
                <ClipboardCheck size={28} color="#A8A29E" />
              </View>
              <Text style={styles.emptyTitle}>
                {t('Không có đơn nghỉ phép', 'No leave requests')}
              </Text>
              <Text style={styles.emptyDescription}>
                {t(
                  'Không tìm thấy đơn nào trong trạng thái này.',
                  'There are no requests with this status.',
                )}
              </Text>
            </View>
          ) : (
            <View style={[
              styles.cardGrid,
              !isMobile && styles.cardGridDesktop,
              isTablet && styles.cardGridTablet,
            ]}>
              {filteredRequests.map(renderRequestCard)}
            </View>
          )}
        </View>

        <View style={styles.footerNote}>
          <View style={styles.footerNoteIcon}>
            <FileClock size={15} color="#A16207" />
          </View>
          <Text style={styles.footerNoteText}>
            {t(
              'Lưu ý: Dữ liệu hiện tại là dữ liệu mẫu. Thao tác duyệt/từ chối chỉ cập nhật trạng thái trong giao diện.',
              'Note: These are sample records. Approve/reject actions only update the local screen state.',
            )}
          </Text>
        </View>
      </ScrollView>
    </ManagerLayout>
  )
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  content: {
    width: '100%',
    maxWidth: 1440,
    alignSelf: 'center',
    paddingHorizontal: 30,
    paddingTop: 28,
    paddingBottom: 48,
  },
  contentMobile: {
    paddingHorizontal: 16,
    paddingTop: 20,
    paddingBottom: 32,
  },
  pageHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 20,
    marginBottom: 25,
  },
  headingCopy: {
    flex: 1,
    minWidth: 0,
  },
  eyebrow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    marginBottom: 9,
  },
  eyebrowText: {
    color: '#EA580C',
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1,
  },
  pageTitle: {
    color: '#292524',
    fontSize: 26,
    lineHeight: 33,
    fontWeight: '800',
    marginBottom: 6,
  },
  pageDescription: {
    color: '#78716C',
    fontSize: 13,
    lineHeight: 20,
  },
  headerCounter: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#FFFBEB',
    borderWidth: 1,
    borderColor: '#FDE68A',
    borderRadius: 13,
  },
  headerCounterIcon: {
    width: 38,
    height: 38,
    borderRadius: 11,
    backgroundColor: '#FEF3C7',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerCounterValue: {
    color: '#92400E',
    fontSize: 20,
    fontWeight: '800',
  },
  headerCounterLabel: {
    color: '#A16207',
    fontSize: 10,
    marginTop: 2,
  },
  statsGrid: {
    flexDirection: 'row',
    gap: 14,
    marginBottom: 28,
  },
  statsGridMobile: {
    flexWrap: 'wrap',
    gap: 10,
  },
  statCard: {
    flex: 1,
    minWidth: 130,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E7E5E4',
    borderRadius: 14,
    padding: 16,
    minHeight: 126,
  },
  statIcon: {
    width: 37,
    height: 37,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
  },
  statIconOrange: {
    backgroundColor: '#FFF7ED',
  },
  statIconAmber: {
    backgroundColor: '#FFFBEB',
  },
  statIconGreen: {
    backgroundColor: '#F0FDF4',
  },
  statIconRed: {
    backgroundColor: '#FEF2F2',
  },
  statValue: {
    color: '#292524',
    fontSize: 23,
    fontWeight: '800',
  },
  statLabel: {
    color: '#78716C',
    fontSize: 11,
    marginTop: 3,
  },
  listSection: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E7E5E4',
    borderRadius: 16,
    padding: 20,
  },
  listHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 16,
    marginBottom: 19,
  },
  listHeaderMobile: {
    alignItems: 'flex-start',
  },
  listHeading: {
    flex: 1,
    minWidth: 180,
  },
  sectionTitle: {
    color: '#292524',
    fontSize: 16,
    fontWeight: '800',
  },
  sectionSubtitle: {
    color: '#A8A29E',
    fontSize: 11,
    marginTop: 5,
  },
  filterList: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    paddingVertical: 2,
  },
  filterButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    paddingHorizontal: 11,
    paddingVertical: 9,
    borderRadius: 9,
    borderWidth: 1,
    borderColor: '#E7E5E4',
    backgroundColor: '#FFFFFF',
  },
  filterButtonSelected: {
    backgroundColor: '#FFF7ED',
    borderColor: '#FDBA74',
  },
  filterText: {
    color: '#57534E',
    fontSize: 11,
    fontWeight: '600',
  },
  filterTextSelected: {
    color: '#C2410C',
  },
  filterCount: {
    minWidth: 19,
    height: 19,
    paddingHorizontal: 5,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F5F5F4',
  },
  filterCountSelected: {
    backgroundColor: '#FFEDD5',
  },
  filterCountText: {
    color: '#78716C',
    fontSize: 9,
    fontWeight: '700',
  },
  filterCountTextSelected: {
    color: '#C2410C',
  },
  cardGrid: {
    gap: 13,
  },
  cardGridDesktop: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'stretch',
  },
  cardGridTablet: {
    justifyContent: 'space-between',
  },
  requestCard: {
    flex: 1,
    minWidth: 280,
    maxWidth: 680,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E7E5E4',
    borderRadius: 14,
    padding: 17,
  },
  approvedCard: {
    borderColor: '#BBF7D0',
  },
  rejectedCard: {
    borderColor: '#FECACA',
  },
  cardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  employeeBlock: {
    flex: 1,
    minWidth: 0,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
  },
  avatar: {
    width: 43,
    height: 43,
    borderRadius: 13,
    backgroundColor: '#FFF1E6',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    color: '#C2410C',
    fontSize: 13,
    fontWeight: '800',
  },
  employeeText: {
    flex: 1,
    minWidth: 0,
    gap: 4,
  },
  employeeName: {
    color: '#292524',
    fontSize: 13,
    fontWeight: '800',
  },
  employeeRole: {
    color: '#78716C',
    fontSize: 10,
    lineHeight: 15,
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 9,
    paddingVertical: 6,
    borderRadius: 20,
    backgroundColor: '#FEF3C7',
  },
  approvedBadge: {
    backgroundColor: '#DCFCE7',
  },
  rejectedBadge: {
    backgroundColor: '#FEE2E2',
  },
  statusText: {
    color: '#B45309',
    fontSize: 10,
    fontWeight: '700',
  },
  approvedStatusText: {
    color: '#15803D',
  },
  rejectedStatusText: {
    color: '#DC2626',
  },
  infoDivider: {
    height: 1,
    backgroundColor: '#F5F5F4',
    marginVertical: 15,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    marginBottom: 13,
  },
  infoIcon: {
    width: 31,
    height: 31,
    borderRadius: 9,
    backgroundColor: '#FFF7ED',
    alignItems: 'center',
    justifyContent: 'center',
  },
  infoIconMuted: {
    width: 31,
    height: 31,
    borderRadius: 9,
    backgroundColor: '#F5F5F4',
    alignItems: 'center',
    justifyContent: 'center',
  },
  infoContent: {
    flex: 1,
    minWidth: 0,
    gap: 3,
  },
  infoLabel: {
    color: '#A8A29E',
    fontSize: 10,
    fontWeight: '600',
  },
  dateText: {
    color: '#44403C',
    fontSize: 12,
    lineHeight: 18,
    fontWeight: '700',
  },
  leaveType: {
    color: '#A8A29E',
    fontSize: 10,
  },
  reasonText: {
    color: '#57534E',
    fontSize: 11,
    lineHeight: 18,
  },
  coverBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    padding: 11,
    backgroundColor: '#FFFBEB',
    borderRadius: 9,
    marginTop: 1,
  },
  coverText: {
    flex: 1,
    color: '#92400E',
    fontSize: 10,
    lineHeight: 16,
  },
  actions: {
    flexDirection: 'row',
    gap: 9,
    marginTop: 15,
    paddingTop: 13,
    borderTopWidth: 1,
    borderTopColor: '#F5F5F4',
  },
  actionsMobile: {
    flexDirection: 'column-reverse',
  },
  rejectButton: {
    flex: 1,
    minHeight: 42,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    borderRadius: 9,
    borderWidth: 1,
    borderColor: '#FECACA',
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 10,
  },
  rejectButtonText: {
    color: '#DC2626',
    fontSize: 11,
    fontWeight: '700',
  },
  approveButton: {
    flex: 1.25,
    minHeight: 42,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    borderRadius: 9,
    backgroundColor: '#EA580C',
    paddingHorizontal: 10,
  },
  approveButtonText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '700',
  },
  buttonPressed: {
    opacity: 0.78,
  },
  processedNote: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    marginTop: 14,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#F5F5F4',
  },
  processedText: {
    color: '#15803D',
    fontSize: 10,
    fontWeight: '600',
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 20,
    paddingVertical: 42,
    backgroundColor: '#FAFAF9',
    borderRadius: 13,
    borderWidth: 1,
    borderColor: '#F5F5F4',
  },
  emptyIcon: {
    width: 54,
    height: 54,
    borderRadius: 17,
    backgroundColor: '#F5F5F4',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  emptyTitle: {
    color: '#44403C',
    fontSize: 14,
    fontWeight: '800',
  },
  emptyDescription: {
    color: '#A8A29E',
    fontSize: 11,
    textAlign: 'center',
    marginTop: 6,
    lineHeight: 17,
  },
  footerNote: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 9,
    marginTop: 17,
    padding: 12,
    borderRadius: 10,
    backgroundColor: '#FFFBEB',
  },
  footerNoteIcon: {
    marginTop: 1,
  },
  footerNoteText: {
    flex: 1,
    color: '#A16207',
    fontSize: 10,
    lineHeight: 17,
  },
})
