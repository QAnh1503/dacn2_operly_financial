
// import React, { useMemo, useState } from 'react'
// import {
//   ActivityIndicator,
//   Alert,
//   Modal,
//   Pressable,
//   RefreshControl,
//   ScrollView,
//   Share,
//   StyleSheet,
//   Text,
//   TextInput,
//   View,
// } from 'react-native'
// import {
//   Activity,
//   AlertCircle,
//   CalendarDays,
//   Check,
//   CheckCircle2,
//   ChevronDown,
//   Compass,
//   Download,
//   Flame,
//   Gauge,
//   MapPin,
//   RefreshCw,
//   Search,
//   Shield,
//   ShieldCheck,
//   TrendingDown,
//   Users,
//   UtensilsCrossed,
//   X,
//   Zap,
// } from 'lucide-react-native'
// import { useQuery } from '@tanstack/react-query'

// import { usersService } from '@/services/modules/usersService'
// import { UserRole } from '@/constants/roles'
// import type { User } from '@/types/user.types'
// import { useManagerLocale } from '@/contexts/ManagerLocaleContext'

// type Department = 'ALL' | 'KITCHEN' | 'FOH' | 'MANAGEMENT'
// type ShiftFilter = 'ALL' | 'ON_SHIFT' | 'OFF_SHIFT'

// interface DepartmentMeta {
//   key: Department
//   labelVi: string
//   labelEn: string
//   color: string
//   background: string
// }

// interface StationMapping {
//   stationVi: string
//   stationEn: string
//   department: Exclude<Department, 'ALL'>
// }

// interface BrigadeStaff {
//   id: string
//   rawId: string
//   name: string
//   email: string
//   phone: string
//   roleKey: string
//   department: Exclude<Department, 'ALL'>
//   station: string
//   onShift: boolean
//   efficiencyScore: number
//   initials: string
//   avatarColor: string
//   joinedDate: string
// }

// const DEPARTMENTS: DepartmentMeta[] = [
//   {
//     key: 'ALL',
//     labelVi: 'Tất cả quân số',
//     labelEn: 'All Personnel',
//     color: '#ea580c',
//     background: '#fff7ed',
//   },
//   {
//     key: 'KITCHEN',
//     labelVi: 'Bếp & Chế biến',
//     labelEn: 'Kitchen Brigade',
//     color: '#b45309',
//     background: '#fef3c7',
//   },
//   {
//     key: 'FOH',
//     labelVi: 'Sảnh & Phục vụ',
//     labelEn: 'Front of House',
//     color: '#047857',
//     background: '#d1fae5',
//   },
//   {
//     key: 'MANAGEMENT',
//     labelVi: 'Quản lý điều hành',
//     labelEn: 'Management',
//     color: '#0369a1',
//     background: '#e0f2fe',
//   },
// ]

// const ROLE_STATION_MAP: Record<string, StationMapping> = {
//   [UserRole.CHEF]: {
//     stationVi: 'Bếp nóng & Điều phối ra món',
//     stationEn: 'Hot Kitchen & Pass Lead',
//     department: 'KITCHEN',
//   },
//   [UserRole.WAITER]: {
//     stationVi: 'Sảnh phục vụ chính',
//     stationEn: 'Main Dining Floor',
//     department: 'FOH',
//   },
//   [UserRole.CASHIER]: {
//     stationVi: 'Quầy thu ngân & POS',
//     stationEn: 'Cashier & POS Counter',
//     department: 'FOH',
//   },
//   [UserRole.MANAGER]: {
//     stationVi: 'Điều phối toàn sàn',
//     stationEn: 'Floor Operations Lead',
//     department: 'MANAGEMENT',
//   },
//   [UserRole.ADMIN]: {
//     stationVi: 'Quản trị hệ thống',
//     stationEn: 'System Administration',
//     department: 'MANAGEMENT',
//   },
// }

// const AVATAR_COLORS = [
//   '#ea580c',
//   '#0284c7',
//   '#7c3aed',
//   '#059669',
//   '#be123c',
//   '#b45309',
//   '#6366f1',
//   '#0891b2',
//   '#c026d3',
//   '#0d9488',
// ]

// const STATION_OPTIONS = [
//   {
//     vi: 'Bếp nóng & Điều phối ra món',
//     en: 'Hot Kitchen & Pass Lead',
//   },
//   {
//     vi: 'Bếp lạnh & Salad & Khai vị',
//     en: 'Cold Station & Appetizers',
//   },
//   {
//     vi: 'Sảnh phục vụ chính - Tầng 1',
//     en: 'Main Dining Floor - Ground',
//   },
//   {
//     vi: 'Khu vực bàn VIP & Tiệc',
//     en: 'VIP & Banquet Section',
//   },
//   {
//     vi: 'Quầy thu ngân & POS',
//     en: 'Cashier & POS Counter',
//   },
//   {
//     vi: 'Quầy pha chế & Bar',
//     en: 'Beverage & Bar Station',
//   },
//   {
//     vi: 'Điều phối toàn sàn',
//     en: 'Floor Operations Lead',
//   },
// ]

// const getInitials = (name: string) =>
//   name
//     .split(' ')
//     .filter(Boolean)
//     .map((word) => word[0])
//     .slice(-2)
//     .join('')
//     .toUpperCase()

// const getDepartmentLabel = (
//   department: BrigadeStaff['department'],
//   t: (vi: string, en: string) => string,
// ) => {
//   if (department === 'KITCHEN') return t('Bếp & Chế biến', 'Kitchen')
//   if (department === 'FOH') return t('Sảnh phục vụ', 'Front of House')
//   return t('Quản lý điều hành', 'Management')
// }

// export default function PeopleScreen() {
//   const { isEn, t } = useManagerLocale()

//   const [selectedDept, setSelectedDept] = useState<Department>('ALL')
//   const [shiftFilter, setShiftFilter] = useState<ShiftFilter>('ALL')
//   const [searchTerm, setSearchTerm] = useState('')

//   const [shiftOverrides, setShiftOverrides] = useState<
//     Record<string, boolean>
//   >({})
//   const [stationOverrides, setStationOverrides] = useState<
//     Record<string, string>
//   >({})

//   const [reassignTarget, setReassignTarget] =
//     useState<BrigadeStaff | null>(null)
//   const [newStation, setNewStation] = useState('')

//   const {
//     data: rawEmployees = [],
//     isLoading,
//     isError,
//     refetch,
//     isRefetching,
//   } = useQuery<User[]>({
//     queryKey: ['employees'],
//     queryFn: usersService.getEmployees,
//   })

//   const brigadeList = useMemo<BrigadeStaff[]>(() => {
//     return rawEmployees.map((user, index) => {
//       const roleKey =
//         typeof user.role === 'string'
//           ? user.role
//           : String(user.role)

//       const mapping = ROLE_STATION_MAP[roleKey] || {
//         stationVi: 'Hỗ trợ vận hành',
//         stationEn: 'General Floor Support',
//         department: 'FOH' as const,
//       }

//       const name =
//         user.fullName ||
//         user.name ||
//         t('Nhân sự chưa đặt tên', 'Unnamed Staff')

//       const hash = user.id
//         .split('')
//         .reduce((total, character) => total + character.charCodeAt(0), 0)

//       const createdAt = user.createdAt
//         ? new Date(user.createdAt)
//         : null

//       const joinedDate =
//         createdAt && !Number.isNaN(createdAt.getTime())
//           ? `${String(createdAt.getDate()).padStart(2, '0')}/${String(
//               createdAt.getMonth() + 1,
//             ).padStart(2, '0')}/${createdAt.getFullYear()}`
//           : '--'

//       return {
//         id: `STF-${String(index + 1).padStart(3, '0')}`,
//         rawId: user.id,
//         name,
//         email: user.email || `${user.phone || 'staff'}@roms.vn`,
//         phone: user.phone || '---',
//         roleKey,
//         department: mapping.department,
//         station:
//           stationOverrides[user.id] ||
//           (isEn ? mapping.stationEn : mapping.stationVi),
//         onShift:
//           shiftOverrides[user.id] !== undefined
//             ? shiftOverrides[user.id]
//             : user.isActive,
//         efficiencyScore: 90 + (hash % 10),
//         initials: getInitials(name) || 'NV',
//         avatarColor: AVATAR_COLORS[index % AVATAR_COLORS.length],
//         joinedDate,
//       }
//     })
//   }, [rawEmployees, shiftOverrides, stationOverrides, isEn, t])

//   const stats = useMemo(() => {
//     const total = brigadeList.length
//     const onShiftCount = brigadeList.filter(
//       (staff) => staff.onShift,
//     ).length

//     const kitchenCount = brigadeList.filter(
//       (staff) => staff.department === 'KITCHEN',
//     ).length

//     const fohCount = brigadeList.filter(
//       (staff) => staff.department === 'FOH',
//     ).length

//     const managementCount = brigadeList.filter(
//       (staff) => staff.department === 'MANAGEMENT',
//     ).length

//     const averageEfficiency =
//       total > 0
//         ? (
//             brigadeList.reduce(
//               (sum, staff) => sum + staff.efficiencyScore,
//               0,
//             ) / total
//           ).toFixed(0)
//         : '94'

//     return {
//       total,
//       onShiftCount,
//       offShiftCount: total - onShiftCount,
//       kitchenCount,
//       fohCount,
//       managementCount,
//       averageEfficiency,
//     }
//   }, [brigadeList])

//   const filteredList = useMemo(() => {
//     const query = searchTerm.trim().toLowerCase()

//     return brigadeList.filter((staff) => {
//       const matchesDepartment =
//         selectedDept === 'ALL' ||
//         staff.department === selectedDept

//       const matchesShift =
//         shiftFilter === 'ALL' ||
//         (shiftFilter === 'ON_SHIFT'
//           ? staff.onShift
//           : !staff.onShift)

//       const matchesSearch =
//         !query ||
//         staff.name.toLowerCase().includes(query) ||
//         staff.station.toLowerCase().includes(query) ||
//         staff.roleKey.toLowerCase().includes(query) ||
//         staff.id.toLowerCase().includes(query) ||
//         staff.phone.toLowerCase().includes(query)

//       return (
//         matchesDepartment &&
//         matchesShift &&
//         matchesSearch
//       )
//     })
//   }, [brigadeList, selectedDept, shiftFilter, searchTerm])

//   const showMessage = (message: string) => {
//     Alert.alert(t('Thông báo', 'Notice'), message)
//   }

//   const handleToggleShift = (staff: BrigadeStaff) => {
//     const nextStatus = !staff.onShift

//     setShiftOverrides((previous) => ({
//       ...previous,
//       [staff.rawId]: nextStatus,
//     }))

//     showMessage(
//       nextStatus
//         ? t(
//             `Đã chuyển ${staff.name} vào ca trực.`,
//             `${staff.name} is now on shift.`,
//           )
//         : t(
//             `Đã chuyển ${staff.name} ra khỏi ca trực.`,
//             `${staff.name} is now off shift.`,
//           ),
//     )
//   }

//   const handleOpenReassign = (staff: BrigadeStaff) => {
//     setReassignTarget(staff)
//     setNewStation(staff.station)
//   }

//   const handleSaveReassign = () => {
//     if (!reassignTarget || !newStation.trim()) {
//       showMessage(
//         t(
//           'Vui lòng chọn hoặc nhập vị trí làm việc.',
//           'Please select or enter a working station.',
//         ),
//       )
//       return
//     }

//     setStationOverrides((previous) => ({
//       ...previous,
//       [reassignTarget.rawId]: newStation.trim(),
//     }))

//     const message = t(
//       `Đã điều chuyển ${reassignTarget.name} sang vị trí ${newStation.trim()}.`,
//       `Reassigned ${reassignTarget.name} to ${newStation.trim()}.`,
//     )

//     setReassignTarget(null)
//     setNewStation('')
//     showMessage(message)
//   }

//   const handleExportRoster = async () => {
//     const header = [
//       'ID',
//       'Name',
//       'Phone',
//       'Department',
//       'Role',
//       'Station',
//       'Shift_Status',
//       'Efficiency',
//     ]

//     const rows = filteredList.map((staff) =>
//       [
//         staff.id,
//         staff.name,
//         staff.phone,
//         staff.department,
//         staff.roleKey,
//         staff.station,
//         staff.onShift ? 'ON_SHIFT' : 'OFF_SHIFT',
//         `${staff.efficiencyScore}%`,
//       ]
//         .map((value) => `"${String(value).replace(/"/g, '""')}"`)
//         .join(','),
//     )

//     const csv = [header.join(','), ...rows].join('\n')

//     try {
//       await Share.share({
//         title: 'ROMS Team Roster',
//         message: csv,
//       })
//     } catch {
//       showMessage(
//         t('Không thể chia sẻ bảng nhân sự.', 'Unable to share the roster.'),
//       )
//     }
//   }

//   const getDepartmentCount = (department: Department) => {
//     if (department === 'ALL') return stats.total
//     if (department === 'KITCHEN') return stats.kitchenCount
//     if (department === 'FOH') return stats.fohCount
//     return stats.managementCount
//   }

//   const renderSectionTitle = (title: string, action?: React.ReactNode) => (
//     <View style={styles.sectionTitleRow}>
//       <Text style={styles.sectionTitle}>{title}</Text>
//       {action}
//     </View>
//   )

//   return (
//     <View style={styles.screen}>
//       <ScrollView
//         contentContainerStyle={styles.scrollContent}
//         refreshControl={
//           <RefreshControl
//             refreshing={isRefetching}
//             onRefresh={() => {
//               void refetch()
//             }}
//             tintColor="#ea580c"
//           />
//         }
//         keyboardShouldPersistTaps="handled"
//       >
//         {/* Header */}
//         <View style={styles.header}>
//           <View style={styles.eyebrowRow}>
//             <Compass size={15} color="#ea580c" />
//             <Text style={styles.eyebrow}>
//               {t(
//                 'ĐIỀU PHỐI ĐỘI NGŨ & SẴN SÀNG VẬN HÀNH',
//                 'TEAM LOGISTICS & FLOOR READINESS',
//               )}
//             </Text>
//           </View>

//           <Text style={styles.pageTitle}>
//             {t(
//               'Điều phối Bếp & Sảnh phục vụ',
//               'Culinary & Service Collective',
//             )}
//           </Text>

//           <Text style={styles.description}>
//             {t(
//               'Giám sát quân số trực ca thực tế và điều phối nhân sự theo từng trạm làm việc của nhà hàng.',
//               'Monitor active staff and coordinate personnel across restaurant stations.',
//             )}
//           </Text>

//           <View style={styles.headerActions}>
//             <Pressable
//               onPress={handleExportRoster}
//               style={styles.secondaryButton}
//             >
//               <Download size={16} color="#57534e" />
//               <Text style={styles.secondaryButtonText}>
//                 {t('Xuất bảng trực ca', 'Export Roster')}
//               </Text>
//             </Pressable>

//             <Pressable
//               onPress={() => {
//                 void refetch()
//               }}
//               style={styles.secondaryButton}
//             >
//               <RefreshCw size={16} color="#57534e" />
//               <Text style={styles.secondaryButtonText}>
//                 {t('Làm mới', 'Refresh')}
//               </Text>
//             </Pressable>
//           </View>
//         </View>

//         {/* KPI cards */}
//         <View style={styles.kpiGrid}>
//           <View style={styles.kpiCard}>
//             <View style={[styles.kpiIcon, { backgroundColor: '#fff7ed' }]}>
//               <Users size={21} color="#ea580c" />
//             </View>
//             <Text style={styles.kpiLabel}>
//               {t('QUÂN SỐ TRỰC CA', 'ACTIVE BRIGADE')}
//             </Text>
//             <Text style={styles.kpiValue}>
//               {stats.onShiftCount}
//               <Text style={styles.kpiMuted}> / {stats.total}</Text>
//             </Text>
//             <Text style={styles.kpiDetail}>
//               {t('Nhân sự đang trong ca', 'Personnel on shift')}
//             </Text>
//           </View>

//           <View style={styles.kpiCard}>
//             <View style={[styles.kpiIcon, { backgroundColor: '#ecfdf5' }]}>
//               <Gauge size={21} color="#059669" />
//             </View>
//             <Text style={styles.kpiLabel}>
//               {t('HIỆU SUẤT SÀN', 'FLOOR EFFICIENCY')}
//             </Text>
//             <Text style={styles.kpiValue}>
//               {stats.averageEfficiency}%
//             </Text>
//             <Text style={styles.kpiDetail}>
//               <Zap size={12} color="#059669" />{' '}
//               {t('Chỉ số ước tính', 'Estimated indicator')}
//             </Text>
//           </View>

//           <View style={styles.kpiCard}>
//             <View style={[styles.kpiIcon, { backgroundColor: '#fef3c7' }]}>
//               <CalendarDays size={21} color="#b45309" />
//             </View>
//             <Text style={styles.kpiLabel}>
//               {t('NGOÀI CA', 'OFF SHIFT')}
//             </Text>
//             <Text style={styles.kpiValue}>
//               {stats.offShiftCount}
//             </Text>
//             <Text style={styles.kpiDetail}>
//               {t('Nhân sự chưa vào ca', 'Personnel off shift')}
//             </Text>
//           </View>

//           <View style={styles.kpiCard}>
//             <View style={[styles.kpiIcon, { backgroundColor: '#f5f5f4' }]}>
//               <Activity size={21} color="#78716c" />
//             </View>
//             <Text style={styles.kpiLabel}>
//               {t('TỔNG NHÂN SỰ', 'TOTAL PERSONNEL')}
//             </Text>
//             <Text style={styles.kpiValue}>{stats.total}</Text>
//             <Text style={styles.kpiDetail}>
//               {t('Tài khoản nhân viên', 'Staff accounts')}
//             </Text>
//           </View>
//         </View>

//         {/* Department filters */}
//         <View style={styles.panel}>
//           {renderSectionTitle(
//             t('BỘ PHẬN VẬN HÀNH', 'OPERATIONS BRIGADE'),
//             <Pressable
//               onPress={() => {
//                 void refetch()
//               }}
//               hitSlop={10}
//             >
//               <RefreshCw size={16} color="#78716c" />
//             </Pressable>,
//           )}

//           <View style={styles.departmentList}>
//             {DEPARTMENTS.map((department) => {
//               const selected = selectedDept === department.key

//               return (
//                 <Pressable
//                   key={department.key}
//                   onPress={() => setSelectedDept(department.key)}
//                   style={[
//                     styles.departmentButton,
//                     selected && styles.departmentButtonActive,
//                   ]}
//                 >
//                   <View style={styles.departmentLeft}>
//                     {department.key === 'ALL' ? (
//                       <Users
//                         size={17}
//                         color={selected ? '#ffffff' : department.color}
//                       />
//                     ) : department.key === 'KITCHEN' ? (
//                       <Flame
//                         size={17}
//                         color={selected ? '#ffffff' : department.color}
//                       />
//                     ) : department.key === 'FOH' ? (
//                       <UtensilsCrossed
//                         size={17}
//                         color={selected ? '#ffffff' : department.color}
//                       />
//                     ) : (
//                       <Shield
//                         size={17}
//                         color={selected ? '#ffffff' : department.color}
//                       />
//                     )}

//                     <Text
//                       style={[
//                         styles.departmentText,
//                         selected && styles.departmentTextActive,
//                       ]}
//                     >
//                       {isEn ? department.labelEn : department.labelVi}
//                     </Text>
//                   </View>

//                   <Text
//                     style={[
//                       styles.countBadge,
//                       selected && styles.countBadgeActive,
//                     ]}
//                   >
//                     {getDepartmentCount(department.key)}
//                   </Text>
//                 </Pressable>
//               )
//             })}
//           </View>

//           <Text style={styles.filterLabel}>
//             {t('TRẠNG THÁI CA LÀM VIỆC', 'SHIFT STATUS')}
//           </Text>

//           <View style={styles.filterRow}>
//             {(
//               [
//                 ['ALL', t('Tất cả', 'All')],
//                 ['ON_SHIFT', t('Đang trực', 'On Shift')],
//                 ['OFF_SHIFT', t('Ngoài ca', 'Off Shift')],
//               ] as [ShiftFilter, string][]
//             ).map(([key, label]) => (
//               <Pressable
//                 key={key}
//                 onPress={() => setShiftFilter(key)}
//                 style={[
//                   styles.filterPill,
//                   shiftFilter === key && styles.filterPillActive,
//                 ]}
//               >
//                 <Text
//                   style={[
//                     styles.filterPillText,
//                     shiftFilter === key && styles.filterPillTextActive,
//                   ]}
//                 >
//                   {label}
//                 </Text>
//               </Pressable>
//             ))}
//           </View>
//         </View>

//         {/* Station allocation */}
//         <View style={styles.panel}>
//           {renderSectionTitle(
//             t('PHÂN BỔ TRẠM TRỰC', 'STATION ALLOCATION'),
//           )}

//           <View style={styles.stationRow}>
//             <View style={styles.stationLabel}>
//               <Flame size={16} color="#ea580c" />
//               <Text style={styles.stationText}>
//                 {t('Bếp nóng & Chảo', 'Hot Kitchen')}
//               </Text>
//             </View>
//             <Text style={styles.stationCount}>
//               {stats.kitchenCount} {t('người', 'staff')}
//             </Text>
//           </View>

//           <View style={styles.stationRow}>
//             <View style={styles.stationLabel}>
//               <UtensilsCrossed size={16} color="#047857" />
//               <Text style={styles.stationText}>
//                 {t('Sảnh phục vụ chính', 'Main Floor')}
//               </Text>
//             </View>
//             <Text style={styles.stationCount}>
//               {stats.fohCount} {t('người', 'staff')}
//             </Text>
//           </View>

//           <View style={styles.stationRow}>
//             <View style={styles.stationLabel}>
//               <ShieldCheck size={16} color="#0369a1" />
//               <Text style={styles.stationText}>
//                 {t('Quản lý & Giám sát', 'Floor Leads')}
//               </Text>
//             </View>
//             <Text style={styles.stationCount}>
//               {stats.managementCount} {t('người', 'staff')}
//             </Text>
//           </View>
//         </View>

//         {/* Personnel list */}
//         <View style={styles.panel}>
//           {renderSectionTitle(
//             t('DANH SÁCH NHÂN SỰ', 'PERSONNEL ROSTER'),
//           )}

//           <View style={styles.searchBox}>
//             <Search size={17} color="#a8a29e" />
//             <TextInput
//               value={searchTerm}
//               onChangeText={setSearchTerm}
//               placeholder={t(
//                 'Tìm theo tên, vị trí, số điện thoại...',
//                 'Search name, station or phone...',
//               )}
//               placeholderTextColor="#a8a29e"
//               style={styles.searchInput}
//               autoCapitalize="none"
//               returnKeyType="search"
//             />
//             {searchTerm.length > 0 && (
//               <Pressable onPress={() => setSearchTerm('')}>
//                 <X size={17} color="#78716c" />
//               </Pressable>
//             )}
//           </View>

//           <Text style={styles.resultCount}>
//             {t('Đang hiển thị', 'Showing')}{' '}
//             <Text style={styles.resultCountStrong}>
//               {filteredList.length}
//             </Text>{' '}
//             / {stats.total} {t('nhân sự', 'personnel')}
//           </Text>

//           {isLoading ? (
//             <View style={styles.centerState}>
//               <ActivityIndicator size="large" color="#ea580c" />
//               <Text style={styles.stateText}>
//                 {t('Đang tải dữ liệu đội ngũ...', 'Loading team data...')}
//               </Text>
//             </View>
//           ) : isError ? (
//             <View style={styles.centerState}>
//               <AlertCircle size={30} color="#dc2626" />
//               <Text style={styles.errorText}>
//                 {t(
//                   'Không thể tải dữ liệu nhân sự.',
//                   'Failed to load personnel data.',
//                 )}
//               </Text>
//               <Pressable
//                 onPress={() => {
//                   void refetch()
//                 }}
//                 style={styles.primaryButton}
//               >
//                 <RefreshCw size={15} color="#ffffff" />
//                 <Text style={styles.primaryButtonText}>
//                   {t('Thử lại', 'Retry')}
//                 </Text>
//               </Pressable>
//             </View>
//           ) : filteredList.length === 0 ? (
//             <View style={styles.centerState}>
//               <Users size={32} color="#a8a29e" />
//               <Text style={styles.stateText}>
//                 {t(
//                   'Không có nhân sự phù hợp với bộ lọc.',
//                   'No personnel match the current filters.',
//                 )}
//               </Text>
//             </View>
//           ) : (
//             <View style={styles.staffList}>
//               {filteredList.map((staff) => (
//                 <View key={staff.rawId} style={styles.staffCard}>
//                   <View style={styles.staffTop}>
//                     <View
//                       style={[
//                         styles.avatar,
//                         { backgroundColor: staff.avatarColor },
//                       ]}
//                     >
//                       <Text style={styles.avatarText}>
//                         {staff.initials}
//                       </Text>
//                     </View>

//                     <View style={styles.staffIdentity}>
//                       <Text style={styles.staffName}>
//                         {staff.name}
//                       </Text>
//                       <Text style={styles.staffMeta}>
//                         {staff.phone} · {staff.id}
//                       </Text>
//                       <Text style={styles.staffDepartment}>
//                         {getDepartmentLabel(staff.department, t)}
//                       </Text>
//                     </View>
//                   </View>

//                   <View style={styles.staffInfoRow}>
//                     <MapPin size={14} color="#ea580c" />
//                     <Text style={styles.staffStation}>
//                       {staff.station}
//                     </Text>
//                   </View>

//                   <View style={styles.staffBottom}>
//                     <Pressable
//                       onPress={() => handleToggleShift(staff)}
//                       style={[
//                         styles.shiftButton,
//                         staff.onShift
//                           ? styles.shiftButtonOn
//                           : styles.shiftButtonOff,
//                       ]}
//                     >
//                       <View
//                         style={[
//                           styles.statusDot,
//                           {
//                             backgroundColor: staff.onShift
//                               ? '#10b981'
//                               : '#a8a29e',
//                           },
//                         ]}
//                       />
//                       <Text
//                         style={[
//                           styles.shiftButtonText,
//                           staff.onShift
//                             ? styles.shiftTextOn
//                             : styles.shiftTextOff,
//                         ]}
//                       >
//                         {staff.onShift
//                           ? t('Đang trong ca', 'On Shift')
//                           : t('Ngoài ca', 'Off Shift')}
//                       </Text>
//                     </Pressable>

//                     <View style={styles.efficiency}>
//                       <Zap size={14} color="#059669" />
//                       <Text style={styles.efficiencyText}>
//                         {staff.efficiencyScore}%
//                       </Text>
//                     </View>
//                   </View>

//                   <Pressable
//                     onPress={() => handleOpenReassign(staff)}
//                     style={styles.reassignButton}
//                   >
//                     <Compass size={15} color="#ea580c" />
//                     <Text style={styles.reassignButtonText}>
//                       {t('Điều chuyển vị trí', 'Reassign Station')}
//                     </Text>
//                   </Pressable>
//                 </View>
//               ))}
//             </View>
//           )}
//         </View>

//         {/* Footer banner */}
//         <View style={styles.banner}>
//           <Text style={styles.bannerEyebrow}>
//             {t(
//               'TỐI ƯU VẬN HÀNH NHÀ HÀNG',
//               'RESTAURANT OPERATIONS',
//             )}
//           </Text>
//           <Text style={styles.bannerTitle}>
//             {t(
//               'Điều phối đúng người, đúng vị trí.',
//               'The right people in the right stations.',
//             )}
//           </Text>
//           <Text style={styles.bannerDescription}>
//             {t(
//               'Theo dõi nhân sự và phân bổ đội ngũ theo nhu cầu vận hành.',
//               'Monitor personnel and allocate your team according to operational needs.',
//             )}
//           </Text>
//           <View style={styles.bannerMetric}>
//             <TrendingDown size={15} color="#fdba74" />
//             <Text style={styles.bannerMetricText}>
//               {stats.onShiftCount} / {stats.total}{' '}
//               {t('nhân sự đang trực', 'staff currently on shift')}
//             </Text>
//           </View>
//         </View>
//       </ScrollView>

//       {/* Reassign station modal */}
//       <Modal
//         visible={!!reassignTarget}
//         transparent
//         animationType="fade"
//         onRequestClose={() => setReassignTarget(null)}
//       >
//         <View style={styles.modalOverlay}>
//           <Pressable
//             style={StyleSheet.absoluteFill}
//             onPress={() => setReassignTarget(null)}
//           />

//           <View style={styles.modalCard}>
//             <View style={styles.modalAccent} />

//             <View style={styles.modalHeader}>
//               <Text style={styles.modalTitle}>
//                 {t(
//                   'Điều chuyển vị trí làm việc',
//                   'Reassign Working Station',
//                 )}
//               </Text>

//               <Pressable
//                 onPress={() => setReassignTarget(null)}
//                 hitSlop={10}
//               >
//                 <X size={20} color="#78716c" />
//               </Pressable>
//             </View>

//             {reassignTarget && (
//               <View style={styles.modalBody}>
//                 <View style={styles.modalStaff}>
//                   <View
//                     style={[
//                       styles.avatar,
//                       styles.modalAvatar,
//                       { backgroundColor: reassignTarget.avatarColor },
//                     ]}
//                   >
//                     <Text style={styles.avatarText}>
//                       {reassignTarget.initials}
//                     </Text>
//                   </View>

//                   <View style={styles.modalStaffInfo}>
//                     <Text style={styles.modalStaffName}>
//                       {reassignTarget.name}
//                     </Text>
//                     <Text style={styles.modalStaffMeta}>
//                       {reassignTarget.roleKey}
//                     </Text>
//                     <Text style={styles.modalStaffMeta}>
//                       {reassignTarget.station}
//                     </Text>
//                   </View>
//                 </View>

//                 <Text style={styles.inputLabel}>
//                   {t(
//                     'TRẠM TRỰC / VỊ TRÍ MỚI',
//                     'NEW STATION ALLOCATION',
//                   )}
//                 </Text>

//                 <View style={styles.stationOptions}>
//                   {STATION_OPTIONS.map((station) => {
//                     const value = isEn ? station.en : station.vi
//                     const selected = newStation === value

//                     return (
//                       <Pressable
//                         key={station.en}
//                         onPress={() => setNewStation(value)}
//                         style={[
//                           styles.stationOption,
//                           selected && styles.stationOptionSelected,
//                         ]}
//                       >
//                         <Text
//                           style={[
//                             styles.stationOptionText,
//                             selected && styles.stationOptionTextSelected,
//                           ]}
//                         >
//                           {value}
//                         </Text>
//                         {selected && (
//                           <Check size={16} color="#ea580c" />
//                         )}
//                       </Pressable>
//                     )
//                   })}
//                 </View>

//                 <Text style={styles.inputLabel}>
//                   {t('HOẶC NHẬP VỊ TRÍ TÙY CHỈNH', 'OR ENTER A CUSTOM STATION')}
//                 </Text>

//                 <TextInput
//                   value={newStation}
//                   onChangeText={setNewStation}
//                   placeholder={t(
//                     'Nhập tên vị trí làm việc...',
//                     'Enter a custom station...',
//                   )}
//                   placeholderTextColor="#a8a29e"
//                   style={styles.stationInput}
//                 />

//                 <View style={styles.modalActions}>
//                   <Pressable
//                     onPress={() => setReassignTarget(null)}
//                     style={styles.cancelButton}
//                   >
//                     <Text style={styles.cancelButtonText}>
//                       {t('Hủy', 'Cancel')}
//                     </Text>
//                   </Pressable>

//                   <Pressable
//                     onPress={handleSaveReassign}
//                     style={styles.primaryButton}
//                   >
//                     <CheckCircle2 size={16} color="#ffffff" />
//                     <Text style={styles.primaryButtonText}>
//                       {t('Lưu điều chuyển', 'Save Assignment')}
//                     </Text>
//                   </Pressable>
//                 </View>
//               </View>
//             )}
//           </View>
//         </View>
//       </Modal>
//     </View>
//   )
// }

// const styles = StyleSheet.create({
//   screen: {
//     flex: 1,
//     backgroundColor: '#f7f5f2',
//   },
//   scrollContent: {
//     padding: 18,
//     paddingBottom: 42,
//     gap: 16,
//   },
//   header: {
//     gap: 9,
//   },
//   eyebrowRow: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     gap: 7,
//   },
//   eyebrow: {
//     color: '#ea580c',
//     fontSize: 10,
//     fontWeight: '800',
//     letterSpacing: 0.8,
//     flexShrink: 1,
//   },
//   pageTitle: {
//     color: '#1a1714',
//     fontSize: 25,
//     lineHeight: 32,
//     fontWeight: '800',
//   },
//   description: {
//     color: '#78716c',
//     fontSize: 13,
//     lineHeight: 20,
//   },
//   headerActions: {
//     flexDirection: 'row',
//     flexWrap: 'wrap',
//     gap: 9,
//     marginTop: 5,
//   },
//   secondaryButton: {
//     minHeight: 40,
//     paddingHorizontal: 12,
//     borderRadius: 9,
//     borderWidth: 1,
//     borderColor: '#e7e2dc',
//     backgroundColor: '#ffffff',
//     flexDirection: 'row',
//     alignItems: 'center',
//     justifyContent: 'center',
//     gap: 7,
//   },
//   secondaryButtonText: {
//     color: '#57534e',
//     fontSize: 12,
//     fontWeight: '700',
//   },
//   kpiGrid: {
//     flexDirection: 'row',
//     flexWrap: 'wrap',
//     gap: 10,
//   },
//   kpiCard: {
//     width: '48%',
//     flexGrow: 1,
//     minWidth: 140,
//     padding: 14,
//     backgroundColor: '#ffffff',
//     borderRadius: 12,
//     borderWidth: 1,
//     borderColor: '#e7e2dc',
//     gap: 7,
//   },
//   kpiIcon: {
//     width: 38,
//     height: 38,
//     borderRadius: 10,
//     alignItems: 'center',
//     justifyContent: 'center',
//   },
//   kpiLabel: {
//     color: '#78716c',
//     fontSize: 9,
//     fontWeight: '800',
//     letterSpacing: 0.4,
//   },
//   kpiValue: {
//     color: '#1a1714',
//     fontSize: 25,
//     fontWeight: '800',
//   },
//   kpiMuted: {
//     color: '#a8a29e',
//     fontSize: 15,
//     fontWeight: '500',
//   },
//   kpiDetail: {
//     color: '#78716c',
//     fontSize: 10,
//     lineHeight: 15,
//   },
//   panel: {
//     backgroundColor: '#ffffff',
//     borderRadius: 12,
//     borderWidth: 1,
//     borderColor: '#e7e2dc',
//     padding: 15,
//     gap: 13,
//   },
//   sectionTitleRow: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     justifyContent: 'space-between',
//   },
//   sectionTitle: {
//     color: '#78716c',
//     fontSize: 11,
//     fontWeight: '800',
//     letterSpacing: 0.6,
//   },
//   departmentList: {
//     gap: 7,
//   },
//   departmentButton: {
//     minHeight: 46,
//     borderRadius: 9,
//     paddingHorizontal: 11,
//     backgroundColor: '#fafaf9',
//     borderWidth: 1,
//     borderColor: '#f0ece6',
//     flexDirection: 'row',
//     alignItems: 'center',
//     justifyContent: 'space-between',
//   },
//   departmentButtonActive: {
//     backgroundColor: '#ea580c',
//     borderColor: '#ea580c',
//   },
//   departmentLeft: {
//     flex: 1,
//     flexDirection: 'row',
//     alignItems: 'center',
//     gap: 9,
//   },
//   departmentText: {
//     color: '#44403c',
//     fontSize: 12,
//     fontWeight: '600',
//     flexShrink: 1,
//   },
//   departmentTextActive: {
//     color: '#ffffff',
//   },
//   countBadge: {
//     overflow: 'hidden',
//     color: '#57534e',
//     backgroundColor: '#e7e2dc',
//     borderRadius: 20,
//     paddingHorizontal: 9,
//     paddingVertical: 4,
//     fontSize: 11,
//     fontWeight: '800',
//   },
//   countBadgeActive: {
//     color: '#ffffff',
//     backgroundColor: '#c2410c',
//   },
//   filterLabel: {
//     color: '#a8a29e',
//     fontSize: 9,
//     fontWeight: '800',
//     letterSpacing: 0.6,
//     marginTop: 2,
//   },
//   filterRow: {
//     flexDirection: 'row',
//     flexWrap: 'wrap',
//     gap: 7,
//   },
//   filterPill: {
//     borderWidth: 1,
//     borderColor: '#e7e2dc',
//     borderRadius: 20,
//     paddingHorizontal: 12,
//     paddingVertical: 8,
//     backgroundColor: '#ffffff',
//   },
//   filterPillActive: {
//     borderColor: '#ea580c',
//     backgroundColor: '#fff7ed',
//   },
//   filterPillText: {
//     color: '#78716c',
//     fontSize: 11,
//     fontWeight: '700',
//   },
//   filterPillTextActive: {
//     color: '#ea580c',
//   },
//   stationRow: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     justifyContent: 'space-between',
//     gap: 8,
//     paddingVertical: 5,
//   },
//   stationLabel: {
//     flex: 1,
//     flexDirection: 'row',
//     alignItems: 'center',
//     gap: 8,
//   },
//   stationText: {
//     color: '#57534e',
//     fontSize: 12,
//     flexShrink: 1,
//   },
//   stationCount: {
//     color: '#1a1714',
//     fontSize: 12,
//     fontWeight: '800',
//   },
//   searchBox: {
//     minHeight: 43,
//     borderWidth: 1,
//     borderColor: '#e7e2dc',
//     borderRadius: 9,
//     paddingHorizontal: 11,
//     flexDirection: 'row',
//     alignItems: 'center',
//     gap: 8,
//     backgroundColor: '#fafaf9',
//   },
//   searchInput: {
//     flex: 1,
//     color: '#1a1714',
//     fontSize: 13,
//     paddingVertical: 9,
//   },
//   resultCount: {
//     color: '#78716c',
//     fontSize: 11,
//   },
//   resultCountStrong: {
//     color: '#ea580c',
//     fontWeight: '800',
//   },
//   centerState: {
//     alignItems: 'center',
//     justifyContent: 'center',
//     paddingVertical: 34,
//     gap: 12,
//   },
//   stateText: {
//     color: '#78716c',
//     fontSize: 12,
//     textAlign: 'center',
//   },
//   errorText: {
//     color: '#dc2626',
//     fontSize: 12,
//     textAlign: 'center',
//   },
//   primaryButton: {
//     minHeight: 40,
//     paddingHorizontal: 13,
//     borderRadius: 8,
//     backgroundColor: '#ea580c',
//     flexDirection: 'row',
//     alignItems: 'center',
//     justifyContent: 'center',
//     gap: 7,
//   },
//   primaryButtonText: {
//     color: '#ffffff',
//     fontSize: 11,
//     fontWeight: '800',
//   },
//   staffList: {
//     gap: 11,
//   },
//   staffCard: {
//     padding: 13,
//     borderWidth: 1,
//     borderColor: '#eee9e3',
//     borderRadius: 11,
//     backgroundColor: '#fffefd',
//     gap: 11,
//   },
//   staffTop: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     gap: 11,
//   },
//   avatar: {
//     width: 43,
//     height: 43,
//     borderRadius: 11,
//     alignItems: 'center',
//     justifyContent: 'center',
//   },
//   avatarText: {
//     color: '#ffffff',
//     fontSize: 13,
//     fontWeight: '800',
//   },
//   staffIdentity: {
//     flex: 1,
//     gap: 3,
//   },
//   staffName: {
//     color: '#1a1714',
//     fontSize: 14,
//     fontWeight: '800',
//   },
//   staffMeta: {
//     color: '#a8a29e',
//     fontSize: 10,
//   },
//   staffDepartment: {
//     color: '#57534e',
//     fontSize: 11,
//     fontWeight: '700',
//   },
//   staffInfoRow: {
//     flexDirection: 'row',
//     alignItems: 'flex-start',
//     gap: 7,
//   },
//   staffStation: {
//     flex: 1,
//     color: '#57534e',
//     fontSize: 11,
//     lineHeight: 17,
//   },
//   staffBottom: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     justifyContent: 'space-between',
//     flexWrap: 'wrap',
//     gap: 8,
//   },
//   shiftButton: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     gap: 6,
//     borderRadius: 20,
//     borderWidth: 1,
//     paddingHorizontal: 10,
//     paddingVertical: 7,
//   },
//   shiftButtonOn: {
//     backgroundColor: '#ecfdf5',
//     borderColor: '#a7f3d0',
//   },
//   shiftButtonOff: {
//     backgroundColor: '#f5f5f4',
//     borderColor: '#e7e2dc',
//   },
//   statusDot: {
//     width: 7,
//     height: 7,
//     borderRadius: 5,
//   },
//   shiftButtonText: {
//     fontSize: 10,
//     fontWeight: '800',
//   },
//   shiftTextOn: {
//     color: '#047857',
//   },
//   shiftTextOff: {
//     color: '#78716c',
//   },
//   efficiency: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     gap: 4,
//   },
//   efficiencyText: {
//     color: '#059669',
//     fontSize: 12,
//     fontWeight: '800',
//   },
//   reassignButton: {
//     minHeight: 37,
//     borderWidth: 1,
//     borderColor: '#fed7aa',
//     borderRadius: 8,
//     backgroundColor: '#fff7ed',
//     flexDirection: 'row',
//     alignItems: 'center',
//     justifyContent: 'center',
//     gap: 7,
//   },
//   reassignButtonText: {
//     color: '#c2410c',
//     fontSize: 11,
//     fontWeight: '800',
//   },
//   banner: {
//     padding: 19,
//     borderRadius: 13,
//     backgroundColor: '#292524',
//     gap: 9,
//   },
//   bannerEyebrow: {
//     color: '#fb923c',
//     fontSize: 9,
//     fontWeight: '800',
//     letterSpacing: 0.8,
//   },
//   bannerTitle: {
//     color: '#ffffff',
//     fontSize: 17,
//     lineHeight: 23,
//     fontWeight: '800',
//   },
//   bannerDescription: {
//     color: '#d6d3d1',
//     fontSize: 12,
//     lineHeight: 19,
//   },
//   bannerMetric: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     gap: 7,
//     marginTop: 4,
//   },
//   bannerMetricText: {
//     color: '#fdba74',
//     fontSize: 11,
//     fontWeight: '700',
//   },
//   modalOverlay: {
//     flex: 1,
//     backgroundColor: 'rgba(0,0,0,0.48)',
//     justifyContent: 'center',
//     alignItems: 'center',
//     padding: 18,
//   },
//   modalCard: {
//     width: '100%',
//     maxWidth: 480,
//     maxHeight: '88%',
//     overflow: 'hidden',
//     backgroundColor: '#ffffff',
//     borderRadius: 15,
//   },
//   modalAccent: {
//     height: 4,
//     backgroundColor: '#ea580c',
//   },
//   modalHeader: {
//     paddingHorizontal: 18,
//     paddingTop: 17,
//     paddingBottom: 13,
//     flexDirection: 'row',
//     alignItems: 'center',
//     justifyContent: 'space-between',
//     gap: 10,
//   },
//   modalTitle: {
//     flex: 1,
//     color: '#1a1714',
//     fontSize: 16,
//     fontWeight: '800',
//   },
//   modalBody: {
//     paddingHorizontal: 18,
//     paddingBottom: 18,
//     gap: 13,
//   },
//   modalStaff: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     gap: 11,
//     marginBottom: 4,
//   },
//   modalAvatar: {
//     width: 45,
//     height: 45,
//   },
//   modalStaffInfo: {
//     flex: 1,
//     gap: 3,
//   },
//   modalStaffName: {
//     color: '#1a1714',
//     fontSize: 14,
//     fontWeight: '800',
//   },
//   modalStaffMeta: {
//     color: '#78716c',
//     fontSize: 11,
//   },
//   inputLabel: {
//     color: '#78716c',
//     fontSize: 10,
//     fontWeight: '800',
//     letterSpacing: 0.5,
//   },
//   stationOptions: {
//     gap: 6,
//   },
//   stationOption: {
//     minHeight: 39,
//     paddingHorizontal: 10,
//     borderRadius: 8,
//     borderWidth: 1,
//     borderColor: '#e7e2dc',
//     flexDirection: 'row',
//     alignItems: 'center',
//     justifyContent: 'space-between',
//     gap: 8,
//   },
//   stationOptionSelected: {
//     borderColor: '#ea580c',
//     backgroundColor: '#fff7ed',
//   },
//   stationOptionText: {
//     flex: 1,
//     color: '#57534e',
//     fontSize: 11,
//   },
//   stationOptionTextSelected: {
//     color: '#c2410c',
//     fontWeight: '800',
//   },
//   stationInput: {
//     minHeight: 43,
//     paddingHorizontal: 11,
//     borderRadius: 8,
//     borderWidth: 1,
//     borderColor: '#e7e2dc',
//     color: '#1a1714',
//     fontSize: 13,
//   },
//   modalActions: {
//     flexDirection: 'row',
//     justifyContent: 'flex-end',
//     flexWrap: 'wrap',
//     gap: 8,
//     marginTop: 5,
//   },
//   cancelButton: {
//     minHeight: 40,
//     paddingHorizontal: 15,
//     borderWidth: 1,
//     borderColor: '#e7e2dc',
//     borderRadius: 8,
//     alignItems: 'center',
//     justifyContent: 'center',
//   },
//   cancelButtonText: {
//     color: '#57534e',
//     fontSize: 11,
//     fontWeight: '700',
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
  Share,
  StyleSheet,
  Text,
  TextInput,
  View,
  useWindowDimensions,
} from 'react-native'
import {
  Activity,
  AlertCircle,
  CalendarDays,
  Check,
  CheckCircle2,
  Compass,
  Download,
  Flame,
  Gauge,
  MapPin,
  RefreshCw,
  Search,
  Shield,
  ShieldCheck,
  TrendingDown,
  Users,
  UtensilsCrossed,
  X,
  Zap,
} from 'lucide-react-native'
import { useQuery } from '@tanstack/react-query'

import ManagerLayout from '@/components/manager/ManagerLayout'
import ManagerPageHeading from '@/components/manager/ManagerPageHeading'
import { usersService } from '@/services/modules/usersService'
import { UserRole } from '@/constants/roles'
import type { User } from '@/types/user.types'
import { useManagerLocale } from '@/contexts/ManagerLocaleContext'

type Department = 'ALL' | 'KITCHEN' | 'FOH' | 'MANAGEMENT'
type ShiftFilter = 'ALL' | 'ON_SHIFT' | 'OFF_SHIFT'

interface DepartmentMeta {
  key: Department
  labelVi: string
  labelEn: string
  color: string
}

interface StationMapping {
  stationVi: string
  stationEn: string
  department: Exclude<Department, 'ALL'>
}

interface BrigadeStaff {
  id: string
  rawId: string
  name: string
  email: string
  phone: string
  roleKey: string
  department: Exclude<Department, 'ALL'>
  station: string
  onShift: boolean
  efficiencyScore: number
  initials: string
  avatarColor: string
  joinedDate: string
}

const ORANGE = '#EA580C'

const DEPARTMENTS: DepartmentMeta[] = [
  { key: 'ALL', labelVi: 'Tất cả quân số', labelEn: 'All Personnel', color: ORANGE },
  { key: 'KITCHEN', labelVi: 'Bếp & Chế biến', labelEn: 'Kitchen Brigade', color: '#B45309' },
  { key: 'FOH', labelVi: 'Sảnh & Phục vụ', labelEn: 'Front of House', color: '#047857' },
  { key: 'MANAGEMENT', labelVi: 'Quản lý điều hành', labelEn: 'Management', color: '#0369A1' },
]

const ROLE_STATION_MAP: Record<string, StationMapping> = {
  [UserRole.CHEF]: {
    stationVi: 'Bếp nóng & Điều phối ra món',
    stationEn: 'Hot Kitchen & Pass Lead',
    department: 'KITCHEN',
  },
  [UserRole.WAITER]: {
    stationVi: 'Sảnh phục vụ chính',
    stationEn: 'Main Dining Floor',
    department: 'FOH',
  },
  [UserRole.CASHIER]: {
    stationVi: 'Quầy thu ngân & POS',
    stationEn: 'Cashier & POS Counter',
    department: 'FOH',
  },
  [UserRole.MANAGER]: {
    stationVi: 'Điều phối toàn sàn',
    stationEn: 'Floor Operations Lead',
    department: 'MANAGEMENT',
  },
  [UserRole.ADMIN]: {
    stationVi: 'Quản trị hệ thống',
    stationEn: 'System Administration',
    department: 'MANAGEMENT',
  },
}

const AVATAR_COLORS = [
  '#EA580C', '#0284C7', '#7C3AED', '#059669', '#BE123C',
  '#B45309', '#6366F1', '#0891B2', '#C026D3', '#0D9488',
]

const STATION_OPTIONS = [
  { vi: 'Bếp nóng & Điều phối ra món', en: 'Hot Kitchen & Pass Lead' },
  { vi: 'Bếp lạnh & Salad & Khai vị', en: 'Cold Station & Appetizers' },
  { vi: 'Sảnh phục vụ chính - Tầng 1', en: 'Main Dining Floor - Ground' },
  { vi: 'Khu vực bàn VIP & Tiệc', en: 'VIP & Banquet Section' },
  { vi: 'Quầy thu ngân & POS', en: 'Cashier & POS Counter' },
  { vi: 'Quầy pha chế & Bar', en: 'Beverage & Bar Station' },
  { vi: 'Điều phối toàn sàn', en: 'Floor Operations Lead' },
]

const getInitials = (name: string) =>
  name.split(' ').filter(Boolean).map((word) => word[0]).slice(-2).join('').toUpperCase()

const getDepartmentLabel = (
  department: BrigadeStaff['department'],
  t: (vi: string, en: string) => string,
) => {
  if (department === 'KITCHEN') return t('Bếp & Chế biến', 'Kitchen')
  if (department === 'FOH') return t('Sảnh phục vụ', 'Front of House')
  return t('Quản lý điều hành', 'Management')
}

function SectionTitle({ title, action }: { title: string; action?: React.ReactNode }) {
  return (
    <View style={styles.sectionTitleRow}>
      <Text style={styles.sectionTitle}>{title}</Text>
      {action}
    </View>
  )
}

function KpiCard({
  icon,
  label,
  value,
  detail,
  tone = 'orange',
}: {
  icon: React.ReactNode
  label: string
  value: React.ReactNode
  detail: string
  tone?: 'orange' | 'green' | 'amber' | 'slate'
}) {
  return (
    <View style={styles.kpiCard}>
      <View style={[styles.kpiIcon, styles[`kpiIcon_${tone}`]]}>{icon}</View>
      <Text style={styles.kpiLabel}>{label}</Text>
      <Text style={styles.kpiValue}>{value}</Text>
      <Text style={styles.kpiDetail}>{detail}</Text>
    </View>
  )
}

export default function PeopleScreen() {
  const { isEn, t } = useManagerLocale()
  const { width } = useWindowDimensions()
  const isWide = width >= 1100
  const isCompact = width < 600

  const [selectedDept, setSelectedDept] = useState<Department>('ALL')
  const [shiftFilter, setShiftFilter] = useState<ShiftFilter>('ALL')
  const [searchTerm, setSearchTerm] = useState('')
  const [shiftOverrides, setShiftOverrides] = useState<Record<string, boolean>>({})
  const [stationOverrides, setStationOverrides] = useState<Record<string, string>>({})
  const [reassignTarget, setReassignTarget] = useState<BrigadeStaff | null>(null)
  const [newStation, setNewStation] = useState('')

  const {
    data: rawEmployees = [],
    isLoading,
    isError,
    refetch,
    isRefetching,
  } = useQuery<User[]>({
    queryKey: ['employees'],
    queryFn: usersService.getEmployees,
  })

  const brigadeList = useMemo<BrigadeStaff[]>(() => {
    return rawEmployees.map((user, index) => {
      const roleKey = typeof user.role === 'string' ? user.role : String(user.role)
      const mapping = ROLE_STATION_MAP[roleKey] || {
        stationVi: 'Hỗ trợ vận hành',
        stationEn: 'General Floor Support',
        department: 'FOH' as const,
      }
      const name = user.fullName || user.name || t('Nhân sự chưa đặt tên', 'Unnamed Staff')
      const hash = user.id.split('').reduce((total, character) => total + character.charCodeAt(0), 0)
      const createdAt = user.createdAt ? new Date(user.createdAt) : null
      const joinedDate = createdAt && !Number.isNaN(createdAt.getTime())
        ? `${String(createdAt.getDate()).padStart(2, '0')}/${String(createdAt.getMonth() + 1).padStart(2, '0')}/${createdAt.getFullYear()}`
        : '--'

      return {
        id: `STF-${String(index + 1).padStart(3, '0')}`,
        rawId: user.id,
        name,
        email: user.email || `${user.phone || 'staff'}@roms.vn`,
        phone: user.phone || '---',
        roleKey,
        department: mapping.department,
        station: stationOverrides[user.id] || (isEn ? mapping.stationEn : mapping.stationVi),
        onShift: shiftOverrides[user.id] !== undefined ? shiftOverrides[user.id] : user.isActive,
        efficiencyScore: 90 + (hash % 10),
        initials: getInitials(name) || 'NV',
        avatarColor: AVATAR_COLORS[index % AVATAR_COLORS.length],
        joinedDate,
      }
    })
  }, [rawEmployees, shiftOverrides, stationOverrides, isEn, t])

  const stats = useMemo(() => {
    const total = brigadeList.length
    const onShiftCount = brigadeList.filter((staff) => staff.onShift).length
    const kitchenCount = brigadeList.filter((staff) => staff.department === 'KITCHEN').length
    const fohCount = brigadeList.filter((staff) => staff.department === 'FOH').length
    const managementCount = brigadeList.filter((staff) => staff.department === 'MANAGEMENT').length
    const averageEfficiency = total > 0
      ? (brigadeList.reduce((sum, staff) => sum + staff.efficiencyScore, 0) / total).toFixed(0)
      : '94'

    return {
      total,
      onShiftCount,
      offShiftCount: total - onShiftCount,
      kitchenCount,
      fohCount,
      managementCount,
      averageEfficiency,
    }
  }, [brigadeList])

  const filteredList = useMemo(() => {
    const query = searchTerm.trim().toLowerCase()
    return brigadeList.filter((staff) => {
      const matchesDepartment = selectedDept === 'ALL' || staff.department === selectedDept
      const matchesShift = shiftFilter === 'ALL'
        || (shiftFilter === 'ON_SHIFT' ? staff.onShift : !staff.onShift)
      const matchesSearch = !query
        || staff.name.toLowerCase().includes(query)
        || staff.station.toLowerCase().includes(query)
        || staff.roleKey.toLowerCase().includes(query)
        || staff.id.toLowerCase().includes(query)
        || staff.phone.toLowerCase().includes(query)

      return matchesDepartment && matchesShift && matchesSearch
    })
  }, [brigadeList, selectedDept, shiftFilter, searchTerm])

  const showMessage = (message: string) => Alert.alert(t('Thông báo', 'Notice'), message)

  const handleToggleShift = (staff: BrigadeStaff) => {
    const nextStatus = !staff.onShift
    setShiftOverrides((previous) => ({ ...previous, [staff.rawId]: nextStatus }))
    showMessage(nextStatus
      ? t(`Đã chuyển ${staff.name} vào ca trực.`, `${staff.name} is now on shift.`)
      : t(`Đã chuyển ${staff.name} ra khỏi ca trực.`, `${staff.name} is now off shift.`))
  }

  const handleOpenReassign = (staff: BrigadeStaff) => {
    setReassignTarget(staff)
    setNewStation(staff.station)
  }

  const handleSaveReassign = () => {
    if (!reassignTarget || !newStation.trim()) {
      showMessage(t('Vui lòng chọn hoặc nhập vị trí làm việc.', 'Please select or enter a working station.'))
      return
    }

    setStationOverrides((previous) => ({
      ...previous,
      [reassignTarget.rawId]: newStation.trim(),
    }))
    const message = t(
      `Đã điều chuyển ${reassignTarget.name} sang vị trí ${newStation.trim()}.`,
      `Reassigned ${reassignTarget.name} to ${newStation.trim()}.`,
    )
    setReassignTarget(null)
    setNewStation('')
    showMessage(message)
  }

  const handleExportRoster = async () => {
    const header = ['ID', 'Name', 'Phone', 'Department', 'Role', 'Station', 'Shift_Status', 'Efficiency']
    const rows = filteredList.map((staff) => [
      staff.id,
      staff.name,
      staff.phone,
      staff.department,
      staff.roleKey,
      staff.station,
      staff.onShift ? 'ON_SHIFT' : 'OFF_SHIFT',
      `${staff.efficiencyScore}%`,
    ].map((value) => `"${String(value).replace(/"/g, '""')}"`).join(','))
    const csv = [header.join(','), ...rows].join('\n')

    try {
      await Share.share({ title: 'ROMS Team Roster', message: csv })
    } catch {
      showMessage(t('Không thể chia sẻ bảng nhân sự.', 'Unable to share the roster.'))
    }
  }

  const getDepartmentCount = (department: Department) => {
    if (department === 'ALL') return stats.total
    if (department === 'KITCHEN') return stats.kitchenCount
    if (department === 'FOH') return stats.fohCount
    return stats.managementCount
  }

  const renderDepartmentIcon = (department: Department, color: string) => {
    const iconProps = { size: 17, color }
    if (department === 'ALL') return <Users {...iconProps} />
    if (department === 'KITCHEN') return <Flame {...iconProps} />
    if (department === 'FOH') return <UtensilsCrossed {...iconProps} />
    return <Shield {...iconProps} />
  }

  return (
    <ManagerLayout
      activeKey="employees"
      title={t('Nhân sự', 'People')}
      subtitle={t('Quản lý đội ngũ và phân bổ ca trực', 'Team management and shift allocation')}
    >
      <View style={styles.screen}>
        <ScrollView
          contentContainerStyle={[styles.scrollContent, isCompact && styles.scrollContentCompact]}
          refreshControl={
            <RefreshControl refreshing={isRefetching} onRefresh={() => { void refetch() }} tintColor={ORANGE} />
          }
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.content}>
            <ManagerPageHeading
              eyebrow={t('ĐIỀU PHỐI ĐỘI NGŨ & SẴN SÀNG VẬN HÀNH', 'TEAM LOGISTICS & FLOOR READINESS')}
              title={t('Điều phối Bếp & Sảnh phục vụ', 'Culinary & Service Collective')}
              description={t(
                'Giám sát quân số trực ca thực tế và điều phối nhân sự theo từng trạm làm việc của nhà hàng.',
                'Monitor active staff and coordinate personnel across restaurant stations.',
              )}
              actions={
                <View style={[styles.headerActions, isCompact && styles.headerActionsCompact]}>
                  <Pressable onPress={handleExportRoster} style={styles.secondaryButton}>
                    <Download size={16} color="#57534E" />
                    <Text style={styles.secondaryButtonText}>{t('Xuất bảng trực ca', 'Export Roster')}</Text>
                  </Pressable>
                  <Pressable onPress={() => { void refetch() }} style={styles.secondaryButton}>
                    <RefreshCw size={16} color="#57534E" />
                    <Text style={styles.secondaryButtonText}>{t('Làm mới', 'Refresh')}</Text>
                  </Pressable>
                </View>
              }
            />

            <View style={[styles.kpiGrid, isWide && styles.kpiGridWide]}>
              <KpiCard
                icon={<Users size={20} color={ORANGE} />}
                label={t('QUÂN SỐ TRỰC CA', 'ACTIVE BRIGADE')}
                value={<>{stats.onShiftCount}<Text style={styles.kpiMuted}> / {stats.total}</Text></>}
                detail={t('Nhân sự đang trong ca', 'Personnel on shift')}
                tone="orange"
              />
              <KpiCard
                icon={<Gauge size={20} color="#059669" />}
                label={t('HIỆU SUẤT SÀN', 'FLOOR EFFICIENCY')}
                value={`${stats.averageEfficiency}%`}
                detail={t('Chỉ số ước tính', 'Estimated indicator')}
                tone="green"
              />
              <KpiCard
                icon={<CalendarDays size={20} color="#B45309" />}
                label={t('NGOÀI CA', 'OFF SHIFT')}
                value={stats.offShiftCount}
                detail={t('Nhân sự chưa vào ca', 'Personnel off shift')}
                tone="amber"
              />
              <KpiCard
                icon={<Activity size={20} color="#78716C" />}
                label={t('TỔNG NHÂN SỰ', 'TOTAL PERSONNEL')}
                value={stats.total}
                detail={t('Tài khoản nhân viên', 'Staff accounts')}
                tone="slate"
              />
            </View>

            <View style={styles.panel}>
              <SectionTitle
                title={t('BỘ PHẬN VẬN HÀNH', 'OPERATIONS BRIGADE')}
                action={
                  <Pressable onPress={() => { void refetch() }} hitSlop={10} style={styles.iconButton}>
                    <RefreshCw size={16} color="#78716C" />
                  </Pressable>
                }
              />
              <View style={[styles.departmentGrid, isWide && styles.departmentGridWide]}>
                {DEPARTMENTS.map((department) => {
                  const selected = selectedDept === department.key
                  return (
                    <Pressable
                      key={department.key}
                      onPress={() => setSelectedDept(department.key)}
                      style={[
                        styles.departmentButton,
                        selected && styles.departmentButtonActive,
                      ]}
                    >
                      <View style={styles.departmentLeft}>
                        {renderDepartmentIcon(department.key, selected ? '#FFFFFF' : department.color)}
                        <Text style={[styles.departmentText, selected && styles.departmentTextActive]}>
                          {isEn ? department.labelEn : department.labelVi}
                        </Text>
                      </View>
                      <Text style={[styles.countBadge, selected && styles.countBadgeActive]}>
                        {getDepartmentCount(department.key)}
                      </Text>
                    </Pressable>
                  )
                })}
              </View>

              <Text style={styles.filterLabel}>{t('TRẠNG THÁI CA LÀM VIỆC', 'SHIFT STATUS')}</Text>
              <View style={styles.filterRow}>
                {([
                  ['ALL', t('Tất cả', 'All')],
                  ['ON_SHIFT', t('Đang trực', 'On Shift')],
                  ['OFF_SHIFT', t('Ngoài ca', 'Off Shift')],
                ] as [ShiftFilter, string][]).map(([key, label]) => (
                  <Pressable
                    key={key}
                    onPress={() => setShiftFilter(key)}
                    style={[styles.filterPill, shiftFilter === key && styles.filterPillActive]}
                  >
                    <Text style={[styles.filterPillText, shiftFilter === key && styles.filterPillTextActive]}>
                      {label}
                    </Text>
                  </Pressable>
                ))}
              </View>
            </View>

            <View style={styles.panel}>
              <SectionTitle title={t('PHÂN BỔ TRẠM TRỰC', 'STATION ALLOCATION')} />
              <View style={[styles.stationSummaryGrid, isWide && styles.stationSummaryGridWide]}>
                <View style={styles.stationSummaryItem}>
                  <View style={[styles.stationSummaryIcon, { backgroundColor: '#FFF7ED' }]}>
                    <Flame size={17} color={ORANGE} />
                  </View>
                  <View style={styles.stationSummaryText}>
                    <Text style={styles.stationText}>{t('Bếp nóng & Chảo', 'Hot Kitchen')}</Text>
                    <Text style={styles.stationCount}>{stats.kitchenCount} {t('người', 'staff')}</Text>
                  </View>
                </View>
                <View style={styles.stationSummaryItem}>
                  <View style={[styles.stationSummaryIcon, { backgroundColor: '#ECFDF5' }]}>
                    <UtensilsCrossed size={17} color="#047857" />
                  </View>
                  <View style={styles.stationSummaryText}>
                    <Text style={styles.stationText}>{t('Sảnh phục vụ chính', 'Main Floor')}</Text>
                    <Text style={styles.stationCount}>{stats.fohCount} {t('người', 'staff')}</Text>
                  </View>
                </View>
                <View style={styles.stationSummaryItem}>
                  <View style={[styles.stationSummaryIcon, { backgroundColor: '#E0F2FE' }]}>
                    <ShieldCheck size={17} color="#0369A1" />
                  </View>
                  <View style={styles.stationSummaryText}>
                    <Text style={styles.stationText}>{t('Quản lý & Giám sát', 'Floor Leads')}</Text>
                    <Text style={styles.stationCount}>{stats.managementCount} {t('người', 'staff')}</Text>
                  </View>
                </View>
              </View>
            </View>

            <View style={styles.panel}>
              <SectionTitle title={t('DANH SÁCH NHÂN SỰ', 'PERSONNEL ROSTER')} />
              <View style={styles.searchBox}>
                <Search size={17} color="#A8A29E" />
                <TextInput
                  value={searchTerm}
                  onChangeText={setSearchTerm}
                  placeholder={t('Tìm theo tên, vị trí, số điện thoại...', 'Search name, station or phone...')}
                  placeholderTextColor="#A8A29E"
                  style={styles.searchInput}
                  autoCapitalize="none"
                  returnKeyType="search"
                />
                {searchTerm.length > 0 && (
                  <Pressable onPress={() => setSearchTerm('')} hitSlop={8}>
                    <X size={17} color="#78716C" />
                  </Pressable>
                )}
              </View>
              <View style={styles.rosterMeta}>
                <Text style={styles.resultCount}>
                  {t('Đang hiển thị', 'Showing')} <Text style={styles.resultCountStrong}>{filteredList.length}</Text>
                  {' / '}{stats.total} {t('nhân sự', 'personnel')}
                </Text>
                {(selectedDept !== 'ALL' || shiftFilter !== 'ALL' || searchTerm.length > 0) && (
                  <Pressable
                    onPress={() => {
                      setSelectedDept('ALL')
                      setShiftFilter('ALL')
                      setSearchTerm('')
                    }}
                  >
                    <Text style={styles.clearFilters}>{t('Xóa bộ lọc', 'Clear filters')}</Text>
                  </Pressable>
                )}
              </View>

              {isLoading ? (
                <View style={styles.centerState}>
                  <ActivityIndicator size="large" color={ORANGE} />
                  <Text style={styles.stateText}>{t('Đang tải dữ liệu đội ngũ...', 'Loading team data...')}</Text>
                </View>
              ) : isError ? (
                <View style={styles.centerState}>
                  <AlertCircle size={30} color="#DC2626" />
                  <Text style={styles.errorText}>{t('Không thể tải dữ liệu nhân sự.', 'Failed to load personnel data.')}</Text>
                  <Pressable onPress={() => { void refetch() }} style={styles.primaryButton}>
                    <RefreshCw size={15} color="#FFFFFF" />
                    <Text style={styles.primaryButtonText}>{t('Thử lại', 'Retry')}</Text>
                  </Pressable>
                </View>
              ) : filteredList.length === 0 ? (
                <View style={styles.centerState}>
                  <Users size={32} color="#A8A29E" />
                  <Text style={styles.stateText}>{t('Không có nhân sự phù hợp với bộ lọc.', 'No personnel match the current filters.')}</Text>
                </View>
              ) : (
                <View style={[styles.staffGrid, isWide && styles.staffGridWide]}>
                  {filteredList.map((staff) => (
                    <View key={staff.rawId} style={styles.staffCard}>
                      <View style={styles.staffTop}>
                        <View style={[styles.avatar, { backgroundColor: staff.avatarColor }]}>
                          <Text style={styles.avatarText}>{staff.initials}</Text>
                        </View>
                        <View style={styles.staffIdentity}>
                          <Text style={styles.staffName} numberOfLines={1}>{staff.name}</Text>
                          <Text style={styles.staffMeta} numberOfLines={1}>{staff.phone} · {staff.id}</Text>
                          <Text style={styles.staffDepartment}>{getDepartmentLabel(staff.department, t)}</Text>
                        </View>
                      </View>

                      <View style={styles.staffInfoRow}>
                        <MapPin size={14} color={ORANGE} />
                        <Text style={styles.staffStation}>{staff.station}</Text>
                      </View>

                      <View style={styles.staffBottom}>
                        <Pressable
                          onPress={() => handleToggleShift(staff)}
                          style={[styles.shiftButton, staff.onShift ? styles.shiftButtonOn : styles.shiftButtonOff]}
                        >
                          <View style={[styles.statusDot, { backgroundColor: staff.onShift ? '#10B981' : '#A8A29E' }]} />
                          <Text style={[styles.shiftButtonText, staff.onShift ? styles.shiftTextOn : styles.shiftTextOff]}>
                            {staff.onShift ? t('Đang trong ca', 'On Shift') : t('Ngoài ca', 'Off Shift')}
                          </Text>
                        </Pressable>
                        <View style={styles.efficiency}>
                          <Zap size={14} color="#059669" />
                          <Text style={styles.efficiencyText}>{staff.efficiencyScore}%</Text>
                        </View>
                      </View>

                      <Pressable onPress={() => handleOpenReassign(staff)} style={styles.reassignButton}>
                        <Compass size={15} color={ORANGE} />
                        <Text style={styles.reassignButtonText}>{t('Điều chuyển vị trí', 'Reassign Station')}</Text>
                      </Pressable>
                    </View>
                  ))}
                </View>
              )}
            </View>

            <View style={styles.banner}>
              <View style={styles.bannerIcon}>
                <Users size={19} color="#FDBA74" />
              </View>
              <Text style={styles.bannerEyebrow}>{t('TỐI ƯU VẬN HÀNH NHÀ HÀNG', 'RESTAURANT OPERATIONS')}</Text>
              <Text style={styles.bannerTitle}>{t('Điều phối đúng người, đúng vị trí.', 'The right people in the right stations.')}</Text>
              <Text style={styles.bannerDescription}>
                {t('Theo dõi nhân sự và phân bổ đội ngũ theo nhu cầu vận hành.', 'Monitor personnel and allocate your team according to operational needs.')}
              </Text>
              <View style={styles.bannerMetric}>
                <TrendingDown size={15} color="#FDBA74" />
                <Text style={styles.bannerMetricText}>
                  {stats.onShiftCount} / {stats.total} {t('nhân sự đang trực', 'staff currently on shift')}
                </Text>
              </View>
            </View>
          </View>
        </ScrollView>

        <Modal
          visible={!!reassignTarget}
          transparent
          animationType="fade"
          onRequestClose={() => setReassignTarget(null)}
        >
          <View style={styles.modalOverlay}>
            <Pressable style={StyleSheet.absoluteFill} onPress={() => setReassignTarget(null)} />
            <View style={[styles.modalCard, isCompact && styles.modalCardCompact]}>
              <View style={styles.modalAccent} />
              <View style={styles.modalHeader}>
                <Text style={styles.modalTitle}>{t('Điều chuyển vị trí làm việc', 'Reassign Working Station')}</Text>
                <Pressable onPress={() => setReassignTarget(null)} hitSlop={10}>
                  <X size={20} color="#78716C" />
                </Pressable>
              </View>

              {reassignTarget && (
                <ScrollView
                  style={styles.modalScroll}
                  contentContainerStyle={styles.modalBody}
                  keyboardShouldPersistTaps="handled"
                >
                  <View style={styles.modalStaff}>
                    <View style={[styles.avatar, styles.modalAvatar, { backgroundColor: reassignTarget.avatarColor }]}>
                      <Text style={styles.avatarText}>{reassignTarget.initials}</Text>
                    </View>
                    <View style={styles.modalStaffInfo}>
                      <Text style={styles.modalStaffName}>{reassignTarget.name}</Text>
                      <Text style={styles.modalStaffMeta}>{reassignTarget.roleKey}</Text>
                      <Text style={styles.modalStaffMeta}>{reassignTarget.station}</Text>
                    </View>
                  </View>

                  <Text style={styles.inputLabel}>{t('TRẠM TRỰC / VỊ TRÍ MỚI', 'NEW STATION ALLOCATION')}</Text>
                  <View style={styles.stationOptions}>
                    {STATION_OPTIONS.map((station) => {
                      const value = isEn ? station.en : station.vi
                      const selected = newStation === value
                      return (
                        <Pressable
                          key={station.en}
                          onPress={() => setNewStation(value)}
                          style={[styles.stationOption, selected && styles.stationOptionSelected]}
                        >
                          <Text style={[styles.stationOptionText, selected && styles.stationOptionTextSelected]}>{value}</Text>
                          {selected && <Check size={16} color={ORANGE} />}
                        </Pressable>
                      )
                    })}
                  </View>

                  <Text style={styles.inputLabel}>{t('HOẶC NHẬP VỊ TRÍ TÙY CHỈNH', 'OR ENTER A CUSTOM STATION')}</Text>
                  <TextInput
                    value={newStation}
                    onChangeText={setNewStation}
                    placeholder={t('Nhập tên vị trí làm việc...', 'Enter a custom station...')}
                    placeholderTextColor="#A8A29E"
                    style={styles.stationInput}
                  />

                  <View style={styles.modalActions}>
                    <Pressable onPress={() => setReassignTarget(null)} style={styles.cancelButton}>
                      <Text style={styles.cancelButtonText}>{t('Hủy', 'Cancel')}</Text>
                    </Pressable>
                    <Pressable onPress={handleSaveReassign} style={styles.primaryButton}>
                      <CheckCircle2 size={16} color="#FFFFFF" />
                      <Text style={styles.primaryButtonText}>{t('Lưu điều chuyển', 'Save Assignment')}</Text>
                    </Pressable>
                  </View>
                </ScrollView>
              )}
            </View>
          </View>
        </Modal>
      </View>
    </ManagerLayout>
  )
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    minWidth: 0,
    backgroundColor: '#FFFFFF',
  },
  scrollContent: {
    paddingHorizontal: 24,
    paddingTop: 22,
    paddingBottom: 42,
  },
  scrollContentCompact: {
    paddingHorizontal: 14,
    paddingTop: 16,
  },
  content: {
    width: '100%',
    maxWidth: 1440,
    alignSelf: 'center',
    gap: 18,
  },
  headerActions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 9,
  },
  headerActionsCompact: {
    width: '100%',
  },
  secondaryButton: {
    minHeight: 40,
    paddingHorizontal: 13,
    borderRadius: 9,
    borderWidth: 1,
    borderColor: '#E7E2DC',
    backgroundColor: '#FFFFFF',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
  },
  secondaryButtonText: {
    color: '#57534E',
    fontSize: 12,
    fontWeight: '700',
  },
  kpiGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  kpiGridWide: {
    flexWrap: 'nowrap',
  },
  kpiCard: {
    flexGrow: 1,
    flexBasis: 210,
    minWidth: 145,
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E7E2DC',
    backgroundColor: '#FFFFFF',
    gap: 8,
  },
  kpiIcon: {
    width: 38,
    height: 38,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  kpiIcon_orange: { backgroundColor: '#FFF7ED' },
  kpiIcon_green: { backgroundColor: '#ECFDF5' },
  kpiIcon_amber: { backgroundColor: '#FEF3C7' },
  kpiIcon_slate: { backgroundColor: '#F5F5F4' },
  kpiLabel: {
    color: '#78716C',
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 0.55,
  },
  kpiValue: {
    color: '#1C1917',
    fontSize: 26,
    fontWeight: '800',
  },
  kpiMuted: {
    color: '#A8A29E',
    fontSize: 15,
    fontWeight: '500',
  },
  kpiDetail: {
    color: '#78716C',
    fontSize: 11,
    lineHeight: 16,
  },
  panel: {
    padding: 17,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E7E2DC',
    backgroundColor: '#FFFFFF',
    gap: 14,
  },
  sectionTitleRow: {
    minHeight: 24,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  sectionTitle: {
    color: '#57534E',
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.65,
  },
  iconButton: {
    width: 32,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 8,
    backgroundColor: '#FAFAF9',
  },
  departmentGrid: {
    gap: 8,
  },
  departmentGridWide: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  departmentButton: {
    minHeight: 47,
    flexGrow: 1,
    flexBasis: 210,
    paddingHorizontal: 12,
    borderRadius: 9,
    borderWidth: 1,
    borderColor: '#EEEAE5',
    backgroundColor: '#FAFAF9',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  departmentButtonActive: {
    backgroundColor: ORANGE,
    borderColor: ORANGE,
  },
  departmentLeft: {
    flex: 1,
    minWidth: 0,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
  },
  departmentText: {
    flexShrink: 1,
    color: '#44403C',
    fontSize: 12,
    fontWeight: '600',
  },
  departmentTextActive: {
    color: '#FFFFFF',
  },
  countBadge: {
    overflow: 'hidden',
    color: '#57534E',
    backgroundColor: '#E7E2DC',
    borderRadius: 20,
    paddingHorizontal: 9,
    paddingVertical: 4,
    fontSize: 11,
    fontWeight: '800',
  },
  countBadgeActive: {
    color: '#FFFFFF',
    backgroundColor: '#C2410C',
  },
  filterLabel: {
    color: '#A8A29E',
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 0.65,
  },
  filterRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  filterPill: {
    borderWidth: 1,
    borderColor: '#E7E2DC',
    borderRadius: 20,
    paddingHorizontal: 13,
    paddingVertical: 8,
    backgroundColor: '#FFFFFF',
  },
  filterPillActive: {
    borderColor: '#FDBA74',
    backgroundColor: '#FFF7ED',
  },
  filterPillText: {
    color: '#78716C',
    fontSize: 11,
    fontWeight: '700',
  },
  filterPillTextActive: {
    color: '#C2410C',
  },
  stationSummaryGrid: {
    gap: 10,
  },
  stationSummaryGridWide: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  stationSummaryItem: {
    flex: 1,
    minWidth: 180,
    padding: 12,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#F0ECE7',
    backgroundColor: '#FAFAF9',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  stationSummaryIcon: {
    width: 36,
    height: 36,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stationSummaryText: {
    flex: 1,
    minWidth: 0,
    gap: 4,
  },
  stationText: {
    color: '#57534E',
    fontSize: 12,
    fontWeight: '600',
  },
  stationCount: {
    color: '#1C1917',
    fontSize: 12,
    fontWeight: '800',
  },
  searchBox: {
    minHeight: 44,
    borderWidth: 1,
    borderColor: '#E7E2DC',
    borderRadius: 9,
    paddingHorizontal: 11,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#FAFAF9',
  },
  searchInput: {
    flex: 1,
    minWidth: 0,
    color: '#1C1917',
    fontSize: 13,
    paddingVertical: 9,
    outlineStyle: 'none',
  } as any,
  rosterMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 8,
  },
  resultCount: {
    color: '#78716C',
    fontSize: 11,
  },
  resultCountStrong: {
    color: ORANGE,
    fontWeight: '800',
  },
  clearFilters: {
    color: ORANGE,
    fontSize: 11,
    fontWeight: '700',
  },
  centerState: {
    minHeight: 170,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 30,
    gap: 12,
  },
  stateText: {
    color: '#78716C',
    fontSize: 12,
    textAlign: 'center',
  },
  errorText: {
    color: '#DC2626',
    fontSize: 12,
    textAlign: 'center',
  },
  primaryButton: {
    minHeight: 40,
    paddingHorizontal: 14,
    borderRadius: 8,
    backgroundColor: ORANGE,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
  },
  primaryButtonText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '800',
  },
  staffGrid: {
    gap: 11,
  },
  staffGridWide: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  staffCard: {
    flex: 1,
    minWidth: 240,
    padding: 14,
    borderWidth: 1,
    borderColor: '#EEEAE5',
    borderRadius: 11,
    backgroundColor: '#FFFFFF',
    gap: 12,
  },
  staffTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
  },
  avatar: {
    width: 44,
    height: 44,
    flexShrink: 0,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '800',
  },
  staffIdentity: {
    flex: 1,
    minWidth: 0,
    gap: 3,
  },
  staffName: {
    color: '#1C1917',
    fontSize: 14,
    fontWeight: '800',
  },
  staffMeta: {
    color: '#A8A29E',
    fontSize: 10,
  },
  staffDepartment: {
    color: '#57534E',
    fontSize: 11,
    fontWeight: '700',
  },
  staffInfoRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 7,
  },
  staffStation: {
    flex: 1,
    minWidth: 0,
    color: '#57534E',
    fontSize: 11,
    lineHeight: 17,
  },
  staffBottom: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 8,
  },
  shiftButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderRadius: 20,
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 7,
  },
  shiftButtonOn: {
    backgroundColor: '#ECFDF5',
    borderColor: '#A7F3D0',
  },
  shiftButtonOff: {
    backgroundColor: '#F5F5F4',
    borderColor: '#E7E2DC',
  },
  statusDot: {
    width: 7,
    height: 7,
    borderRadius: 5,
  },
  shiftButtonText: {
    fontSize: 10,
    fontWeight: '800',
  },
  shiftTextOn: {
    color: '#047857',
  },
  shiftTextOff: {
    color: '#78716C',
  },
  efficiency: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  efficiencyText: {
    color: '#059669',
    fontSize: 12,
    fontWeight: '800',
  },
  reassignButton: {
    minHeight: 38,
    borderWidth: 1,
    borderColor: '#FED7AA',
    borderRadius: 8,
    backgroundColor: '#FFF7ED',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
  },
  reassignButtonText: {
    color: '#C2410C',
    fontSize: 11,
    fontWeight: '800',
  },
  banner: {
    padding: 20,
    borderRadius: 13,
    backgroundColor: '#1F2937',
    gap: 9,
  },
  bannerIcon: {
    width: 38,
    height: 38,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(249,115,22,0.16)',
  },
  bannerEyebrow: {
    color: '#FB923C',
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 0.8,
  },
  bannerTitle: {
    color: '#FFFFFF',
    fontSize: 18,
    lineHeight: 25,
    fontWeight: '800',
  },
  bannerDescription: {
    color: '#D1D5DB',
    fontSize: 12,
    lineHeight: 19,
  },
  bannerMetric: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    marginTop: 3,
  },
  bannerMetricText: {
    color: '#FDBA74',
    fontSize: 11,
    fontWeight: '700',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(17,24,39,0.52)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 16,
  },
  modalCard: {
    width: '100%',
    maxWidth: 520,
    maxHeight: '90%',
    overflow: 'hidden',
    backgroundColor: '#FFFFFF',
    borderRadius: 15,
  },
  modalCardCompact: {
    maxHeight: '94%',
  },
  modalAccent: {
    height: 4,
    backgroundColor: ORANGE,
  },
  modalHeader: {
    paddingHorizontal: 18,
    paddingTop: 17,
    paddingBottom: 13,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#F0ECE7',
  },
  modalTitle: {
    flex: 1,
    color: '#1C1917',
    fontSize: 16,
    fontWeight: '800',
  },
  modalScroll: {
    flexShrink: 1,
  },
  modalBody: {
    paddingHorizontal: 18,
    paddingTop: 15,
    paddingBottom: 18,
    gap: 13,
  },
  modalStaff: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    marginBottom: 4,
  },
  modalAvatar: {
    width: 45,
    height: 45,
  },
  modalStaffInfo: {
    flex: 1,
    minWidth: 0,
    gap: 3,
  },
  modalStaffName: {
    color: '#1C1917',
    fontSize: 14,
    fontWeight: '800',
  },
  modalStaffMeta: {
    color: '#78716C',
    fontSize: 11,
  },
  inputLabel: {
    color: '#78716C',
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  stationOptions: {
    gap: 6,
  },
  stationOption: {
    minHeight: 40,
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#E7E2DC',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  stationOptionSelected: {
    borderColor: ORANGE,
    backgroundColor: '#FFF7ED',
  },
  stationOptionText: {
    flex: 1,
    color: '#57534E',
    fontSize: 11,
  },
  stationOptionTextSelected: {
    color: '#C2410C',
    fontWeight: '800',
  },
  stationInput: {
    minHeight: 44,
    paddingHorizontal: 11,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#E7E2DC',
    color: '#1C1917',
    fontSize: 13,
    backgroundColor: '#FFFFFF',
  },
  modalActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 5,
  },
  cancelButton: {
    minHeight: 40,
    paddingHorizontal: 15,
    borderWidth: 1,
    borderColor: '#E7E2DC',
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelButtonText: {
    color: '#57534E',
    fontSize: 11,
    fontWeight: '700',
  },
})
