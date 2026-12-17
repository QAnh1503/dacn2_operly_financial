
// import React, { useMemo, useState } from 'react'
// import {
//   Modal,
//   Pressable,
//   ScrollView,
//   StyleSheet,
//   Text,
//   View,
// } from 'react-native'
// import {
//   CalendarDays,
//   ChevronDown,
//   ChevronLeft,
//   ChevronRight,
//   Plus,
//   X,
// } from 'lucide-react-native'

// import ManagerPageHeading from './ManagerPageHeading'
// import { useManagerLocale } from '@/contexts/ManagerLocaleContext'

// type ShiftType = 'MORNING' | 'AFTERNOON' | 'SPLIT' | 'OFF' | 'EMPTY'
// type ViewMode = 'WEEK' | 'MONTH'
// type Department = 'ALL' | 'KITCHEN' | 'FOH' | 'MANAGEMENT'

// interface ShiftCell {
//   type: ShiftType
// }

// interface StaffSchedule {
//   id: string
//   name: string
//   roleVi: string
//   roleEn: string
//   department: Exclude<Department, 'ALL'>
//   avatarColor: string
//   shifts: ShiftCell[]
// }

// const INITIAL_STAFF: StaffSchedule[] = [
//   {
//     id: 'staff-1',
//     name: 'Trần Thị A',
//     roleVi: 'Bếp',
//     roleEn: 'Kitchen',
//     department: 'KITCHEN',
//     avatarColor: '#ea580c',
//     shifts: [
//       { type: 'MORNING' },
//       { type: 'MORNING' },
//       { type: 'EMPTY' },
//       { type: 'SPLIT' },
//       { type: 'MORNING' },
//       { type: 'OFF' },
//       { type: 'OFF' },
//     ],
//   },
//   {
//     id: 'staff-2',
//     name: 'Nguyễn Văn V',
//     roleVi: 'Phục vụ',
//     roleEn: 'Server',
//     department: 'FOH',
//     avatarColor: '#0284c7',
//     shifts: [
//       { type: 'OFF' },
//       { type: 'AFTERNOON' },
//       { type: 'AFTERNOON' },
//       { type: 'AFTERNOON' },
//       { type: 'AFTERNOON' },
//       { type: 'MORNING' },
//       { type: 'MORNING' },
//     ],
//   },
// ]

// const DEPARTMENTS: {
//   key: Department
//   vi: string
//   en: string
// }[] = [
//   { key: 'ALL', vi: 'Tất cả bộ phận', en: 'All Departments' },
//   { key: 'KITCHEN', vi: 'Bếp', en: 'Kitchen' },
//   { key: 'FOH', vi: 'Phục vụ', en: 'Front of House' },
//   { key: 'MANAGEMENT', vi: 'Quản lý', en: 'Management' },
// ]

// const SHIFT_META: Record<
//   Exclude<ShiftType, 'EMPTY'>,
//   {
//     vi: string
//     en: string
//     time: string
//     background: string
//     color: string
//     border: string
//   }
// > = {
//   MORNING: {
//     vi: 'Ca Sáng',
//     en: 'Morning',
//     time: '06:00 - 14:00',
//     background: '#fff7ed',
//     color: '#c2410c',
//     border: '#fed7aa',
//   },
//   AFTERNOON: {
//     vi: 'Ca Chiều',
//     en: 'Afternoon',
//     time: '14:00 - 22:00',
//     background: '#eff6ff',
//     color: '#1d4ed8',
//     border: '#bfdbfe',
//   },
//   SPLIT: {
//     vi: 'Ca Gãy',
//     en: 'Split',
//     time: 'Linh hoạt',
//     background: '#f5f3ff',
//     color: '#7c3aed',
//     border: '#ddd6fe',
//   },
//   OFF: {
//     vi: 'Nghỉ',
//     en: 'Day Off',
//     time: '',
//     background: '#f5f5f4',
//     color: '#78716c',
//     border: '#e7e2dc',
//   },
// }

// const WEEK_DAYS = [
//   { vi: 'T2', en: 'Mon', date: 12 },
//   { vi: 'T3', en: 'Tue', date: 13 },
//   { vi: 'T4', en: 'Wed', date: 14 },
//   { vi: 'T5', en: 'Thu', date: 15 },
//   { vi: 'T6', en: 'Fri', date: 16 },
//   { vi: 'T7', en: 'Sat', date: 17 },
//   { vi: 'CN', en: 'Sun', date: 18 },
// ]

// const getShiftLabel = (
//   type: ShiftType,
//   isEn: boolean,
// ) => {
//   if (type === 'EMPTY') return ''
//   return isEn ? SHIFT_META[type].en : SHIFT_META[type].vi
// }

// export default function ScheduleScreen() {
//   const { isEn, t } = useManagerLocale()

//   const [selectedDepartment, setSelectedDepartment] =
//     useState<Department>('ALL')

//   const [viewMode, setViewMode] = useState<ViewMode>('WEEK')
//   const [weekOffset, setWeekOffset] = useState(0)
//   const [showDepartmentPicker, setShowDepartmentPicker] =
//     useState(false)

//   const [staffSchedules, setStaffSchedules] =
//     useState<StaffSchedule[]>(INITIAL_STAFF)

//   const [showAddShift, setShowAddShift] = useState(false)
//   const [selectedStaffId, setSelectedStaffId] = useState('staff-1')
//   const [selectedDay, setSelectedDay] = useState(0)
//   const [selectedShiftType, setSelectedShiftType] =
//     useState<Exclude<ShiftType, 'EMPTY'>>('MORNING')

//   const filteredStaff = useMemo(
//     () =>
//       staffSchedules.filter(
//         (staff) =>
//           selectedDepartment === 'ALL' ||
//           staff.department === selectedDepartment,
//       ),
//     [staffSchedules, selectedDepartment],
//   )

//   const weekLabel = useMemo(() => {
//     if (weekOffset === 0) {
//       return isEn
//         ? 'Week of Oct 12 - Oct 18, 2023'
//         : 'Tuần 12 - 18 Tháng 10, 2023'
//     }

//     const start = 12 + weekOffset * 7
//     const end = start + 6

//     return isEn
//       ? `Week of Oct ${start} - Oct ${end}, 2023`
//       : `Tuần ${start} - ${end} Tháng 10, 2023`
//   }, [weekOffset, isEn])

//   const changeShift = (
//     staffId: string,
//     dayIndex: number,
//     type: ShiftType,
//   ) => {
//     setStaffSchedules((previous) =>
//       previous.map((staff) => {
//         if (staff.id !== staffId) return staff

//         const shifts = [...staff.shifts]
//         shifts[dayIndex] = { type }

//         return { ...staff, shifts }
//       }),
//     )
//   }

//   const handleAddShift = () => {
//     changeShift(
//       selectedStaffId,
//       selectedDay,
//       selectedShiftType,
//     )
//     setShowAddShift(false)
//   }

//   const renderLegend = (
//     type: Exclude<ShiftType, 'EMPTY'>,
//   ) => {
//     const meta = SHIFT_META[type]

//     return (
//       <View key={type} style={styles.legendItem}>
//         <View
//           style={[
//             styles.legendDot,
//             { backgroundColor: meta.color },
//           ]}
//         />
//         <Text style={styles.legendText}>
//             {type === 'MORNING'
//                 ? t('CA SÁNG', 'MORNING SHIFT')
//                 : type === 'AFTERNOON'
//                 ? t('CA CHIỀU', 'AFTERNOON SHIFT')
//                 : type === 'SPLIT'
//                     ? t('CA GÃY', 'SPLIT / FLEX SHIFT')
//                     : t('NGHỈ', 'DAY OFF')}
//             {type === 'MORNING'
//                 ? ' (06:00 - 14:00)'
//                 : type === 'AFTERNOON'
//                 ? ' (14:00 - 22:00)'
//                 : ''}
//             </Text>
//       </View>
//     )
//   }

//   return (
//     <View style={styles.screen}>
//       <ScrollView
//         contentContainerStyle={styles.content}
//         showsVerticalScrollIndicator={false}
//       >
//         <ManagerPageHeading
//           title={t('Lịch Phân Ca', 'Shift Schedule & Roster')}
//           description={t(
//             'Quản lý và sắp xếp lịch làm việc cho nhân viên.',
//             'Coordinate and manage staff shifts, schedules, and days off.',
//           )}
//         />

//         {/* Header actions */}
//         <View style={styles.actions}>
//           <Pressable
//             onPress={() => setShowDepartmentPicker(true)}
//             style={styles.departmentSelect}
//           >
//             <Text style={styles.departmentSelectText}>
//               {DEPARTMENTS.find(
//                 (item) => item.key === selectedDepartment,
//               )?.[isEn ? 'en' : 'vi']}
//             </Text>
//             <ChevronDown size={16} color="#78716c" />
//           </Pressable>

//           <View style={styles.viewTabs}>
//             <Pressable
//               onPress={() => setViewMode('WEEK')}
//               style={[
//                 styles.viewTab,
//                 viewMode === 'WEEK' && styles.viewTabActive,
//               ]}
//             >
//               <Text
//                 style={[
//                   styles.viewTabText,
//                   viewMode === 'WEEK' && styles.viewTabTextActive,
//                 ]}
//               >
//                 {t('Tuần', 'Week')}
//               </Text>
//             </Pressable>

//             <Pressable
//               onPress={() => setViewMode('MONTH')}
//               style={[
//                 styles.viewTab,
//                 viewMode === 'MONTH' && styles.viewTabActive,
//               ]}
//             >
//               <Text
//                 style={[
//                   styles.viewTabText,
//                   viewMode === 'MONTH' && styles.viewTabTextActive,
//                 ]}
//               >
//                 {t('Tháng', 'Month')}
//               </Text>
//             </Pressable>
//           </View>

//           <Pressable
//             onPress={() => setShowAddShift(true)}
//             style={styles.addButton}
//           >
//             <Plus size={17} color="#ffffff" />
//             <Text style={styles.addButtonText}>
//               {t('Thêm Ca', 'Add Shift')}
//             </Text>
//           </Pressable>
//         </View>

//         {/* Schedule panel */}
//         <View style={styles.panel}>
//           {/* Calendar navigation */}
//           <View style={styles.scheduleNav}>
//             <Pressable
//               onPress={() => setWeekOffset((value) => value - 1)}
//               style={styles.navButton}
//             >
//               <ChevronLeft size={19} color="#57534e" />
//             </Pressable>

//             <View style={styles.weekLabel}>
//               <CalendarDays size={17} color="#ea580c" />
//               <Text style={styles.weekLabelText}>
//                 {viewMode === 'WEEK'
//                   ? weekLabel
//                   : t('Tháng 10, 2023', 'October 2023')}
//               </Text>
//             </View>

//             <Pressable
//               onPress={() => setWeekOffset((value) => value + 1)}
//               style={styles.navButton}
//             >
//               <ChevronRight size={19} color="#57534e" />
//             </Pressable>
//           </View>

//           {/* Legend */}
//           <View style={styles.legend}>
//             {renderLegend('MORNING')}
//             {renderLegend('AFTERNOON')}
//             {renderLegend('SPLIT')}
//           </View>

//           {/* Week schedule */}
//           {viewMode === 'WEEK' ? (
//             <ScrollView
//               horizontal
//               showsHorizontalScrollIndicator
//             >
//               <View>
//                 <View style={styles.tableHeader}>
//                   <View style={styles.staffHeaderCell}>
//                     <Text style={styles.tableHeaderText}>
//                       {t('Nhân viên', 'Staff Member')}
//                     </Text>
//                   </View>

//                   {WEEK_DAYS.map((day) => (
//                     <View
//                       key={day.date}
//                       style={styles.dayHeaderCell}
//                     >
//                       <Text style={styles.dayName}>
//                         {isEn ? day.en : day.vi}
//                       </Text>
//                       <Text style={styles.dayDate}>
//                         {day.date + weekOffset * 7}
//                       </Text>
//                     </View>
//                   ))}
//                 </View>

//                 {filteredStaff.map((staff) => (
//                   <View
//                     key={staff.id}
//                     style={styles.staffTableRow}
//                   >
//                     <View style={styles.staffCell}>
//                       <View
//                         style={[
//                           styles.avatar,
//                           { backgroundColor: staff.avatarColor },
//                         ]}
//                       >
//                         <Text style={styles.avatarText}>
//                           {staff.name.slice(0, 2)}
//                         </Text>
//                       </View>

//                       <View style={styles.staffInfo}>
//                         <Text
//                           style={styles.staffName}
//                           numberOfLines={1}
//                         >
//                           {staff.name}
//                         </Text>
//                         <Text style={styles.staffRole}>
//                           {isEn ? staff.roleEn : staff.roleVi}
//                         </Text>
//                       </View>
//                     </View>

//                     {staff.shifts.map((shift, index) => {
//                       const meta =
//                         shift.type === 'EMPTY'
//                           ? null
//                           : SHIFT_META[shift.type]

//                       return (
//                         <Pressable
//                           key={`${staff.id}-${index}`}
//                           onPress={() => {
//                             setSelectedStaffId(staff.id)
//                             setSelectedDay(index)
//                             setSelectedShiftType(
//                               shift.type === 'EMPTY'
//                                 ? 'MORNING'
//                                 : shift.type,
//                             )
//                             setShowAddShift(true)
//                           }}
//                           style={styles.shiftCell}
//                         >
//                           {meta ? (
//                             <View
//                               style={[
//                                 styles.shiftBadge,
//                                 {
//                                   backgroundColor: meta.background,
//                                   borderColor: meta.border,
//                                 },
//                               ]}
//                             >
//                               <Text
//                                 style={[
//                                   styles.shiftText,
//                                   { color: meta.color },
//                                 ]}
//                               >
//                                 {getShiftLabel(shift.type, isEn)}
//                               </Text>
//                               {!!meta.time && (
//                                 <Text
//                                   style={[
//                                     styles.shiftTime,
//                                     { color: meta.color },
//                                   ]}
//                                 >
//                                   {meta.time}
//                                 </Text>
//                               )}
//                             </View>
//                           ) : (
//                             <View style={styles.emptyShift}>
//                               <Plus size={14} color="#d6d3d1" />
//                             </View>
//                           )}
//                         </Pressable>
//                       )
//                     })}
//                   </View>
//                 ))}
//               </View>
//             </ScrollView>
//           ) : (
//             <View style={styles.monthView}>
//               <Text style={styles.monthTitle}>
//                 {t(
//                   'Tổng quan lịch làm việc tháng 10',
//                   'October Schedule Overview',
//                 )}
//               </Text>

//               {filteredStaff.map((staff) => {
//                 const workingDays = staff.shifts.filter(
//                   (shift) =>
//                     shift.type !== 'OFF' &&
//                     shift.type !== 'EMPTY',
//                 ).length

//                 const offDays = staff.shifts.filter(
//                   (shift) => shift.type === 'OFF',
//                 ).length

//                 return (
//                   <View
//                     key={staff.id}
//                     style={styles.monthStaffCard}
//                   >
//                     <View style={styles.monthStaffHeader}>
//                       <View
//                         style={[
//                           styles.avatar,
//                           { backgroundColor: staff.avatarColor },
//                         ]}
//                       >
//                         <Text style={styles.avatarText}>
//                           {staff.name.slice(0, 2)}
//                         </Text>
//                       </View>
//                       <View style={styles.staffInfo}>
//                         <Text style={styles.staffName}>
//                           {staff.name}
//                         </Text>
//                         <Text style={styles.staffRole}>
//                           {isEn ? staff.roleEn : staff.roleVi}
//                         </Text>
//                       </View>
//                     </View>

//                     <View style={styles.monthStats}>
//                       <View>
//                         <Text style={styles.monthStatValue}>
//                           {workingDays}
//                         </Text>
//                         <Text style={styles.monthStatLabel}>
//                           {t('Ngày làm', 'Working days')}
//                         </Text>
//                       </View>
//                       <View>
//                         <Text style={styles.monthStatValue}>
//                           {offDays}
//                         </Text>
//                         <Text style={styles.monthStatLabel}>
//                           {t('Ngày nghỉ', 'Days off')}
//                         </Text>
//                       </View>
//                     </View>
//                   </View>
//                 )
//               })}
//             </View>
//           )}

//           {filteredStaff.length === 0 && (
//             <View style={styles.emptyState}>
//               <CalendarDays size={28} color="#a8a29e" />
//               <Text style={styles.emptyText}>
//                 {t(
//                   'Không có nhân viên trong bộ phận này.',
//                   'No staff found in this department.',
//                 )}
//               </Text>
//             </View>
//           )}
//         </View>

//         {/* Footer note */}
//         <View style={styles.note}>
//           <Text style={styles.noteTitle}>
//             {t('Lưu ý', 'Note')}
//           </Text>
//           <Text style={styles.noteText}>
//             {t(
//               'Lịch phân ca hiện sử dụng dữ liệu mẫu. Các thay đổi trong màn hình này chỉ lưu trong trạng thái ứng dụng, chưa được đồng bộ lên máy chủ.',
//               'The schedule currently uses sample data. Changes on this screen are stored locally in application state and are not synchronized with the server.',
//             )}
//           </Text>
//         </View>
//       </ScrollView>

//       {/* Department picker */}
//       <Modal
//         visible={showDepartmentPicker}
//         transparent
//         animationType="fade"
//         onRequestClose={() => setShowDepartmentPicker(false)}
//       >
//         <Pressable
//           style={styles.modalOverlay}
//           onPress={() => setShowDepartmentPicker(false)}
//         >
//           <View style={styles.pickerCard}>
//             <View style={styles.modalHeader}>
//               <Text style={styles.modalTitle}>
//                 {t('Chọn bộ phận', 'Select Department')}
//               </Text>
//               <Pressable
//                 onPress={() => setShowDepartmentPicker(false)}
//               >
//                 <X size={20} color="#78716c" />
//               </Pressable>
//             </View>

//             {DEPARTMENTS.map((department) => (
//               <Pressable
//                 key={department.key}
//                 onPress={() => {
//                   setSelectedDepartment(department.key)
//                   setShowDepartmentPicker(false)
//                 }}
//                 style={[
//                   styles.pickerOption,
//                   selectedDepartment === department.key &&
//                     styles.pickerOptionActive,
//                 ]}
//               >
//                 <Text
//                   style={[
//                     styles.pickerOptionText,
//                     selectedDepartment === department.key &&
//                       styles.pickerOptionTextActive,
//                   ]}
//                 >
//                   {isEn ? department.en : department.vi}
//                 </Text>
//               </Pressable>
//             ))}
//           </View>
//         </Pressable>
//       </Modal>

//       {/* Add / edit shift modal */}
//       <Modal
//         visible={showAddShift}
//         transparent
//         animationType="fade"
//         onRequestClose={() => setShowAddShift(false)}
//       >
//         <View style={styles.modalOverlay}>
//           <Pressable
//             style={StyleSheet.absoluteFill}
//             onPress={() => setShowAddShift(false)}
//           />

//           <View style={styles.pickerCard}>
//             <View style={styles.modalHeader}>
//               <Text style={styles.modalTitle}>
//                 {t('Điều chỉnh ca làm', 'Edit Staff Shift')}
//               </Text>
//               <Pressable
//                 onPress={() => setShowAddShift(false)}
//               >
//                 <X size={20} color="#78716c" />
//               </Pressable>
//             </View>

//             <Text style={styles.modalLabel}>
//               {t('NHÂN VIÊN', 'STAFF MEMBER')}
//             </Text>

//             {staffSchedules.map((staff) => (
//               <Pressable
//                 key={staff.id}
//                 onPress={() => setSelectedStaffId(staff.id)}
//                 style={[
//                   styles.pickerOption,
//                   selectedStaffId === staff.id &&
//                     styles.pickerOptionActive,
//                 ]}
//               >
//                 <Text
//                   style={[
//                     styles.pickerOptionText,
//                     selectedStaffId === staff.id &&
//                       styles.pickerOptionTextActive,
//                   ]}
//                 >
//                   {staff.name}
//                 </Text>
//               </Pressable>
//             ))}

//             <Text style={styles.modalLabel}>
//               {t('NGÀY LÀM VIỆC', 'WORKING DAY')}
//             </Text>

//             <View style={styles.dayPickerRow}>
//               {WEEK_DAYS.map((day, index) => (
//                 <Pressable
//                   key={day.date}
//                   onPress={() => setSelectedDay(index)}
//                   style={[
//                     styles.dayPickerItem,
//                     selectedDay === index &&
//                       styles.dayPickerItemActive,
//                   ]}
//                 >
//                 <Text
//                     style={[
//                         styles.dayPickerText,
//                         selectedDay === index && styles.dayPickerTextActive,
//                     ]}
//                     >
//                     {isEn ? day.en : day.vi}
//                     </Text>

//                     <Text
//                     style={[
//                         styles.dayPickerDate,
//                         selectedDay === index && styles.dayPickerDateActive,
//                     ]}
//                     >
//                     {day.date}
//                     </Text>
//                 </Pressable>
//               ))}
//             </View>

//             <Text style={styles.modalLabel}>
//               {t('LOẠI CA', 'SHIFT TYPE')}
//             </Text>

//             <View style={styles.shiftTypeOptions}>
//               {(
//                 [
//                   'MORNING',
//                   'AFTERNOON',
//                   'SPLIT',
//                   'OFF',
//                   'EMPTY',
//                 ] as ShiftType[]
//               ).map((type) => {
//                 const selected = selectedShiftType === type

//                 return (
//                   <Pressable
//                     key={type}
//                     onPress={() => {
//                       if (type !== 'EMPTY') {
//                         setSelectedShiftType(type)
//                       }
//                     }}
//                     style={[
//                       styles.shiftTypeOption,
//                       selected && styles.shiftTypeOptionActive,
//                     ]}
//                   >
//                     <Text
//                       style={[
//                         styles.shiftTypeText,
//                         selected && styles.shiftTypeTextActive,
//                       ]}
//                     >
//                       {type === 'EMPTY'
//                         ? t('Xóa ca', 'Clear shift')
//                         : getShiftLabel(type, isEn)}
//                     </Text>
//                   </Pressable>
//                 )
//               })}
//             </View>

//             <Pressable
//               onPress={handleAddShift}
//               style={styles.saveButton}
//             >
//               <Plus size={17} color="#ffffff" />
//               <Text style={styles.saveButtonText}>
//                 {t('Lưu ca làm', 'Save Shift')}
//               </Text>
//             </Pressable>

//             <Pressable
//               onPress={() => {
//                 changeShift(selectedStaffId, selectedDay, 'EMPTY')
//                 setShowAddShift(false)
//               }}
//               style={styles.clearButton}
//             >
//               <Text style={styles.clearButtonText}>
//                 {t('Xóa ca trong ngày này', 'Clear this day')}
//               </Text>
//             </Pressable>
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
//   content: {
//     padding: 18,
//     paddingBottom: 40,
//     gap: 16,
//   },
//   actions: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     flexWrap: 'wrap',
//     gap: 8,
//   },
//   departmentSelect: {
//     minHeight: 40,
//     paddingHorizontal: 11,
//     borderWidth: 1,
//     borderColor: '#e7e2dc',
//     borderRadius: 8,
//     backgroundColor: '#ffffff',
//     flexDirection: 'row',
//     alignItems: 'center',
//     gap: 7,
//   },
//   departmentSelectText: {
//     color: '#57534e',
//     fontSize: 11,
//     fontWeight: '700',
//   },
//   viewTabs: {
//     flexDirection: 'row',
//     padding: 3,
//     backgroundColor: '#e7e2dc',
//     borderRadius: 9,
//   },
//   viewTab: {
//     paddingHorizontal: 12,
//     paddingVertical: 8,
//     borderRadius: 7,
//   },
//   viewTabActive: {
//     backgroundColor: '#ffffff',
//   },
//   viewTabText: {
//     color: '#78716c',
//     fontSize: 11,
//     fontWeight: '700',
//   },
//   viewTabTextActive: {
//     color: '#ea580c',
//   },
//   addButton: {
//     minHeight: 40,
//     paddingHorizontal: 12,
//     borderRadius: 8,
//     backgroundColor: '#ea580c',
//     flexDirection: 'row',
//     alignItems: 'center',
//     justifyContent: 'center',
//     gap: 6,
//   },
//   addButtonText: {
//     color: '#ffffff',
//     fontSize: 11,
//     fontWeight: '800',
//   },
//   panel: {
//     backgroundColor: '#ffffff',
//     borderRadius: 12,
//     borderWidth: 1,
//     borderColor: '#e7e2dc',
//     padding: 14,
//     gap: 15,
//   },
//   scheduleNav: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     justifyContent: 'space-between',
//     gap: 6,
//   },
//   navButton: {
//     width: 35,
//     height: 35,
//     borderWidth: 1,
//     borderColor: '#e7e2dc',
//     borderRadius: 8,
//     alignItems: 'center',
//     justifyContent: 'center',
//   },
//   weekLabel: {
//     flex: 1,
//     flexDirection: 'row',
//     alignItems: 'center',
//     justifyContent: 'center',
//     gap: 7,
//   },
//   weekLabelText: {
//     color: '#292524',
//     fontSize: 12,
//     fontWeight: '800',
//     textAlign: 'center',
//     flexShrink: 1,
//   },
//   legend: {
//     gap: 9,
//     paddingVertical: 4,
//   },
//   legendItem: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     gap: 8,
//   },
//   legendDot: {
//     width: 8,
//     height: 8,
//     borderRadius: 5,
//   },
//   legendText: {
//     color: '#78716c',
//     fontSize: 9,
//     fontWeight: '700',
//   },
//   tableHeader: {
//     flexDirection: 'row',
//     backgroundColor: '#fafaf9',
//     borderBottomWidth: 1,
//     borderBottomColor: '#e7e2dc',
//   },
//   staffHeaderCell: {
//     width: 145,
//     minHeight: 52,
//     justifyContent: 'center',
//     paddingHorizontal: 8,
//   },
//   tableHeaderText: {
//     color: '#78716c',
//     fontSize: 10,
//     fontWeight: '800',
//   },
//   dayHeaderCell: {
//     width: 91,
//     minHeight: 52,
//     alignItems: 'center',
//     justifyContent: 'center',
//     gap: 3,
//   },
//   dayName: {
//     color: '#78716c',
//     fontSize: 10,
//     fontWeight: '700',
//   },
//   dayDate: {
//     color: '#292524',
//     fontSize: 13,
//     fontWeight: '800',
//   },
//   staffTableRow: {
//     flexDirection: 'row',
//     minHeight: 84,
//     borderBottomWidth: 1,
//     borderBottomColor: '#f0ece6',
//   },
//   staffCell: {
//     width: 145,
//     flexDirection: 'row',
//     alignItems: 'center',
//     gap: 7,
//     paddingHorizontal: 7,
//   },
//   avatar: {
//     width: 31,
//     height: 31,
//     borderRadius: 9,
//     alignItems: 'center',
//     justifyContent: 'center',
//   },
//   avatarText: {
//     color: '#ffffff',
//     fontSize: 10,
//     fontWeight: '800',
//   },
//   staffInfo: {
//     flex: 1,
//     gap: 3,
//   },
//   staffName: {
//     color: '#292524',
//     fontSize: 10,
//     fontWeight: '800',
//   },
//   staffRole: {
//     color: '#a8a29e',
//     fontSize: 9,
//   },
//   shiftCell: {
//     width: 91,
//     alignItems: 'center',
//     justifyContent: 'center',
//     paddingHorizontal: 3,
//     paddingVertical: 8,
//   },
//   shiftBadge: {
//     width: '100%',
//     minHeight: 43,
//     borderRadius: 7,
//     borderWidth: 1,
//     alignItems: 'center',
//     justifyContent: 'center',
//     paddingHorizontal: 3,
//     paddingVertical: 5,
//     gap: 3,
//   },
//   shiftText: {
//     fontSize: 9,
//     fontWeight: '800',
//     textAlign: 'center',
//   },
//   shiftTime: {
//     fontSize: 7,
//     textAlign: 'center',
//   },
//   emptyShift: {
//     width: '100%',
//     height: 43,
//     borderRadius: 7,
//     borderWidth: 1,
//     borderStyle: 'dashed',
//     borderColor: '#e7e2dc',
//     alignItems: 'center',
//     justifyContent: 'center',
//   },
//   monthView: {
//     gap: 10,
//   },
//   monthTitle: {
//     color: '#57534e',
//     fontSize: 12,
//     fontWeight: '800',
//   },
//   monthStaffCard: {
//     padding: 12,
//     borderWidth: 1,
//     borderColor: '#eee9e3',
//     borderRadius: 10,
//     gap: 12,
//   },
//   monthStaffHeader: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     gap: 9,
//   },
//   monthStats: {
//     flexDirection: 'row',
//     gap: 30,
//     paddingLeft: 40,
//   },
//   monthStatValue: {
//     color: '#292524',
//     fontSize: 17,
//     fontWeight: '800',
//   },
//   monthStatLabel: {
//     color: '#78716c',
//     fontSize: 10,
//   },
//   emptyState: {
//     alignItems: 'center',
//     paddingVertical: 28,
//     gap: 10,
//   },
//   emptyText: {
//     color: '#78716c',
//     fontSize: 12,
//     textAlign: 'center',
//   },
//   note: {
//     padding: 13,
//     borderWidth: 1,
//     borderColor: '#fed7aa',
//     borderRadius: 10,
//     backgroundColor: '#fff7ed',
//     gap: 5,
//   },
//   noteTitle: {
//     color: '#c2410c',
//     fontSize: 11,
//     fontWeight: '800',
//   },
//   noteText: {
//     color: '#78716c',
//     fontSize: 11,
//     lineHeight: 17,
//   },
//   modalOverlay: {
//     flex: 1,
//     padding: 18,
//     backgroundColor: 'rgba(0,0,0,0.45)',
//     alignItems: 'center',
//     justifyContent: 'center',
//   },
//   pickerCard: {
//     width: '100%',
//     maxWidth: 440,
//     maxHeight: '88%',
//     padding: 17,
//     borderRadius: 14,
//     backgroundColor: '#ffffff',
//     gap: 10,
//   },
//   modalHeader: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     justifyContent: 'space-between',
//     marginBottom: 7,
//   },
//   modalTitle: {
//     color: '#292524',
//     fontSize: 16,
//     fontWeight: '800',
//   },
//   pickerOption: {
//     minHeight: 41,
//     paddingHorizontal: 11,
//     borderWidth: 1,
//     borderColor: '#e7e2dc',
//     borderRadius: 8,
//     justifyContent: 'center',
//   },
//   pickerOptionActive: {
//     backgroundColor: '#fff7ed',
//     borderColor: '#ea580c',
//   },
//   pickerOptionText: {
//     color: '#57534e',
//     fontSize: 12,
//   },
//   pickerOptionTextActive: {
//     color: '#c2410c',
//     fontWeight: '800',
//   },
//   modalLabel: {
//     color: '#78716c',
//     fontSize: 10,
//     fontWeight: '800',
//     letterSpacing: 0.5,
//     marginTop: 5,
//   },
//   dayPickerRow: {
//     flexDirection: 'row',
//     justifyContent: 'space-between',
//     gap: 4,
//   },
//   dayPickerItem: {
//     flex: 1,
//     minHeight: 45,
//     borderWidth: 1,
//     borderColor: '#e7e2dc',
//     borderRadius: 7,
//     alignItems: 'center',
//     justifyContent: 'center',
//     gap: 2,
//   },
//   dayPickerItemActive: {
//     backgroundColor: '#fff7ed',
//     borderColor: '#ea580c',
//   },
//   dayPickerText: {
//     color: '#78716c',
//     fontSize: 9,
//     fontWeight: '700',
//   },
//   dayPickerTextActive: {
//     color: '#c2410c',
//   },
//   dayPickerDateActive: {
//     color: '#c2410c',
//     fontWeight: '700',
//   },
//   dayPickerDate: {
//     color: '#292524',
//     fontSize: 11,
//     fontWeight: '800',
//   },
//   shiftTypeOptions: {
//     flexDirection: 'row',
//     flexWrap: 'wrap',
//     gap: 7,
//   },
//   shiftTypeOption: {
//     paddingHorizontal: 11,
//     paddingVertical: 9,
//     borderWidth: 1,
//     borderColor: '#e7e2dc',
//     borderRadius: 8,
//   },
//   shiftTypeOptionActive: {
//     backgroundColor: '#fff7ed',
//     borderColor: '#ea580c',
//   },
//   shiftTypeText: {
//     color: '#57534e',
//     fontSize: 10,
//     fontWeight: '700',
//   },
//   shiftTypeTextActive: {
//     color: '#c2410c',
//   },
//   saveButton: {
//     minHeight: 43,
//     marginTop: 8,
//     borderRadius: 8,
//     backgroundColor: '#ea580c',
//     flexDirection: 'row',
//     alignItems: 'center',
//     justifyContent: 'center',
//     gap: 7,
//   },
//   saveButtonText: {
//     color: '#ffffff',
//     fontSize: 12,
//     fontWeight: '800',
//   },
//   clearButton: {
//     alignItems: 'center',
//     paddingVertical: 8,
//   },
//   clearButtonText: {
//     color: '#dc2626',
//     fontSize: 11,
//     fontWeight: '700',
//   },
// })
import React, { useMemo, useState } from 'react'
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native'
import {
  CalendarDays,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Plus,
  X,
  Users,
  Clock3,
  CalendarCheck,
} from 'lucide-react-native'

import ManagerLayout from '@/components/manager/ManagerLayout'
import ManagerPageHeading from '@/components/manager/ManagerPageHeading'
import { useManagerLocale } from '@/contexts/ManagerLocaleContext'

type ShiftType = 'MORNING' | 'AFTERNOON' | 'SPLIT' | 'OFF' | 'EMPTY'
type ViewMode = 'WEEK' | 'MONTH'
type Department = 'ALL' | 'KITCHEN' | 'FOH' | 'MANAGEMENT'
type EditableShiftType = Exclude<ShiftType, 'EMPTY'>

interface ShiftCell {
  type: ShiftType
}

interface StaffSchedule {
  id: string
  name: string
  roleVi: string
  roleEn: string
  department: Exclude<Department, 'ALL'>
  avatarColor: string
  shifts: ShiftCell[]
}

const INITIAL_STAFF: StaffSchedule[] = [
  {
    id: 'staff-1',
    name: 'Trần Thị A',
    roleVi: 'Bếp',
    roleEn: 'Kitchen',
    department: 'KITCHEN',
    avatarColor: '#ea580c',
    shifts: [
      { type: 'MORNING' },
      { type: 'MORNING' },
      { type: 'EMPTY' },
      { type: 'SPLIT' },
      { type: 'MORNING' },
      { type: 'OFF' },
      { type: 'OFF' },
    ],
  },
  {
    id: 'staff-2',
    name: 'Nguyễn Văn V',
    roleVi: 'Phục vụ',
    roleEn: 'Server',
    department: 'FOH',
    avatarColor: '#0284c7',
    shifts: [
      { type: 'OFF' },
      { type: 'AFTERNOON' },
      { type: 'AFTERNOON' },
      { type: 'AFTERNOON' },
      { type: 'AFTERNOON' },
      { type: 'MORNING' },
      { type: 'MORNING' },
    ],
  },
]

const DEPARTMENTS: { key: Department; vi: string; en: string }[] = [
  { key: 'ALL', vi: 'Tất cả bộ phận', en: 'All Departments' },
  { key: 'KITCHEN', vi: 'Bếp', en: 'Kitchen' },
  { key: 'FOH', vi: 'Phục vụ', en: 'Front of House' },
  { key: 'MANAGEMENT', vi: 'Quản lý', en: 'Management' },
]

const SHIFT_META: Record<
  EditableShiftType,
  {
    vi: string
    en: string
    time: string
    background: string
    color: string
    border: string
  }
> = {
  MORNING: {
    vi: 'Ca Sáng',
    en: 'Morning',
    time: '06:00 - 14:00',
    background: '#fff7ed',
    color: '#c2410c',
    border: '#fed7aa',
  },
  AFTERNOON: {
    vi: 'Ca Chiều',
    en: 'Afternoon',
    time: '14:00 - 22:00',
    background: '#eff6ff',
    color: '#1d4ed8',
    border: '#bfdbfe',
  },
  SPLIT: {
    vi: 'Ca Gãy',
    en: 'Split',
    time: 'Linh hoạt',
    background: '#f5f3ff',
    color: '#7c3aed',
    border: '#ddd6fe',
  },
  OFF: {
    vi: 'Nghỉ',
    en: 'Day Off',
    time: '',
    background: '#f5f5f4',
    color: '#78716c',
    border: '#e7e2dc',
  },
}

const WEEK_DAYS = [
  { vi: 'T2', en: 'Mon', date: 12 },
  { vi: 'T3', en: 'Tue', date: 13 },
  { vi: 'T4', en: 'Wed', date: 14 },
  { vi: 'T5', en: 'Thu', date: 15 },
  { vi: 'T6', en: 'Fri', date: 16 },
  { vi: 'T7', en: 'Sat', date: 17 },
  { vi: 'CN', en: 'Sun', date: 18 },
]

const getShiftLabel = (type: ShiftType, isEn: boolean) => {
  if (type === 'EMPTY') return ''
  return isEn ? SHIFT_META[type].en : SHIFT_META[type].vi
}

export default function ScheduleScreen() {
  const { isEn, t } = useManagerLocale()
  const { width } = useWindowDimensions()
  const isCompact = width < 760

  const [selectedDepartment, setSelectedDepartment] = useState<Department>('ALL')
  const [viewMode, setViewMode] = useState<ViewMode>('WEEK')
  const [weekOffset, setWeekOffset] = useState(0)
  const [showDepartmentPicker, setShowDepartmentPicker] = useState(false)
  const [staffSchedules, setStaffSchedules] = useState<StaffSchedule[]>(INITIAL_STAFF)
  const [showAddShift, setShowAddShift] = useState(false)
  const [selectedStaffId, setSelectedStaffId] = useState('staff-1')
  const [selectedDay, setSelectedDay] = useState(0)
  const [selectedShiftType, setSelectedShiftType] = useState<EditableShiftType>('MORNING')

  const filteredStaff = useMemo(
    () =>
      staffSchedules.filter(
        (staff) =>
          selectedDepartment === 'ALL' || staff.department === selectedDepartment,
      ),
    [staffSchedules, selectedDepartment],
  )

  const weekLabel = useMemo(() => {
    if (weekOffset === 0) {
      return isEn
        ? 'Week of Oct 12 - Oct 18, 2023'
        : 'Tuần 12 - 18 Tháng 10, 2023'
    }

    const start = 12 + weekOffset * 7
    const end = start + 6
    return isEn
      ? `Week of Oct ${start} - Oct ${end}, 2023`
      : `Tuần ${start} - ${end} Tháng 10, 2023`
  }, [weekOffset, isEn])

  const changeShift = (staffId: string, dayIndex: number, type: ShiftType) => {
    setStaffSchedules((previous) =>
      previous.map((staff) => {
        if (staff.id !== staffId) return staff
        const shifts = [...staff.shifts]
        shifts[dayIndex] = { type }
        return { ...staff, shifts }
      }),
    )
  }

  const openShiftEditor = (staffId: string, dayIndex: number, type: ShiftType) => {
    setSelectedStaffId(staffId)
    setSelectedDay(dayIndex)
    setSelectedShiftType(type === 'EMPTY' ? 'MORNING' : type)
    setShowAddShift(true)
  }

  const handleAddShift = () => {
    changeShift(selectedStaffId, selectedDay, selectedShiftType)
    setShowAddShift(false)
  }

  const renderLegend = (type: EditableShiftType) => {
    const meta = SHIFT_META[type]
    const label =
      type === 'MORNING'
        ? t('CA SÁNG', 'MORNING SHIFT')
        : type === 'AFTERNOON'
          ? t('CA CHIỀU', 'AFTERNOON SHIFT')
          : type === 'SPLIT'
            ? t('CA GÃY', 'SPLIT / FLEX SHIFT')
            : t('NGHỈ', 'DAY OFF')

    return (
      <View key={type} style={styles.legendItem}>
        <View style={[styles.legendDot, { backgroundColor: meta.color }]} />
        <Text style={styles.legendText}>
          {label}
          {type === 'MORNING'
            ? ' (06:00 - 14:00)'
            : type === 'AFTERNOON'
              ? ' (14:00 - 22:00)'
              : ''}
        </Text>
      </View>
    )
  }

  const totalWorkingShifts = filteredStaff.reduce(
    (total, staff) =>
      total +
      staff.shifts.filter(
        (shift) => shift.type !== 'OFF' && shift.type !== 'EMPTY',
      ).length,
    0,
  )
  const totalOffDays = filteredStaff.reduce(
    (total, staff) => total + staff.shifts.filter((shift) => shift.type === 'OFF').length,
    0,
  )
  const assignedShifts = filteredStaff.reduce(
    (total, staff) => total + staff.shifts.filter((shift) => shift.type !== 'EMPTY').length,
    0,
  )

  return (
    <ManagerLayout
      activeKey="scheduling"
      title={t('Lịch phân ca', 'Shift Schedule')}
      subtitle={t(
        'Quản lý và sắp xếp lịch làm việc cho nhân viên.',
        'Coordinate staff shifts, schedules, and days off.',
      )}
    >
      <View style={styles.screen}>
        <ScrollView
          contentContainerStyle={[styles.content, isCompact && styles.contentCompact]}
          showsVerticalScrollIndicator={false}
        >
          <ManagerPageHeading
            title={t('Lịch Phân Ca', 'Shift Schedule & Roster')}
            description={t(
              'Quản lý và sắp xếp lịch làm việc cho nhân viên.',
              'Coordinate and manage staff shifts, schedules, and days off.',
            )}
          />

          <View style={[styles.summaryGrid, isCompact && styles.summaryGridCompact]}>
            <View style={styles.summaryCard}>
              <View style={styles.summaryIcon}>
                <Users size={18} color="#ea580c" />
              </View>
              <Text style={styles.summaryLabel}>{t('Nhân viên', 'Staff members')}</Text>
              <Text style={styles.summaryValue}>{filteredStaff.length}</Text>
              <Text style={styles.summaryHint}>{t('Theo bộ phận đã chọn', 'In selected department')}</Text>
            </View>
            <View style={styles.summaryCard}>
              <View style={styles.summaryIcon}>
                <CalendarCheck size={18} color="#16a34a" />
              </View>
              <Text style={styles.summaryLabel}>{t('Ca đã phân', 'Assigned shifts')}</Text>
              <Text style={styles.summaryValue}>{assignedShifts}</Text>
              <Text style={styles.summaryHint}>{t('Trên lịch 7 ngày', 'Across the 7-day schedule')}</Text>
            </View>
            <View style={styles.summaryCard}>
              <View style={styles.summaryIcon}>
                <Clock3 size={18} color="#2563eb" />
              </View>
              <Text style={styles.summaryLabel}>{t('Ngày làm', 'Working days')}</Text>
              <Text style={styles.summaryValue}>{totalWorkingShifts}</Text>
              <Text style={styles.summaryHint}>{t('Tổng số ca làm', 'Total working shifts')}</Text>
            </View>
            <View style={styles.summaryCard}>
              <View style={styles.summaryIcon}>
                <CalendarDays size={18} color="#78716c" />
              </View>
              <Text style={styles.summaryLabel}>{t('Ngày nghỉ', 'Days off')}</Text>
              <Text style={styles.summaryValue}>{totalOffDays}</Text>
              <Text style={styles.summaryHint}>{t('Trên lịch 7 ngày', 'Across the 7-day schedule')}</Text>
            </View>
          </View>

          <View style={[styles.actions, isCompact && styles.actionsCompact]}>
            <Pressable
              onPress={() => setShowDepartmentPicker(true)}
              style={[styles.departmentSelect, isCompact && styles.departmentSelectCompact]}
            >
              <Users size={15} color="#78716c" />
              <Text style={styles.departmentSelectText} numberOfLines={1}>
                {DEPARTMENTS.find((item) => item.key === selectedDepartment)?.[isEn ? 'en' : 'vi']}
              </Text>
              <ChevronDown size={16} color="#78716c" />
            </Pressable>

            <View style={styles.viewTabs}>
              <Pressable
                onPress={() => setViewMode('WEEK')}
                style={[styles.viewTab, viewMode === 'WEEK' && styles.viewTabActive]}
              >
                <Text style={[styles.viewTabText, viewMode === 'WEEK' && styles.viewTabTextActive]}>
                  {t('Tuần', 'Week')}
                </Text>
              </Pressable>
              <Pressable
                onPress={() => setViewMode('MONTH')}
                style={[styles.viewTab, viewMode === 'MONTH' && styles.viewTabActive]}
              >
                <Text style={[styles.viewTabText, viewMode === 'MONTH' && styles.viewTabTextActive]}>
                  {t('Tháng', 'Month')}
                </Text>
              </Pressable>
            </View>

            <Pressable
              onPress={() => {
                setSelectedStaffId(filteredStaff[0]?.id ?? 'staff-1')
                setSelectedDay(0)
                setSelectedShiftType('MORNING')
                setShowAddShift(true)
              }}
              style={[styles.addButton, isCompact && styles.addButtonCompact]}
            >
              <Plus size={17} color="#ffffff" />
              <Text style={styles.addButtonText}>{t('Thêm Ca', 'Add Shift')}</Text>
            </Pressable>
          </View>

          <View style={styles.panel}>
            <View style={[styles.scheduleNav, isCompact && styles.scheduleNavCompact]}>
              <Pressable
                onPress={() => setWeekOffset((value) => value - 1)}
                style={styles.navButton}
                accessibilityRole="button"
                accessibilityLabel={t('Tuần trước', 'Previous week')}
              >
                <ChevronLeft size={19} color="#57534e" />
              </Pressable>
              <View style={styles.weekLabel}>
                <CalendarDays size={17} color="#ea580c" />
                <Text style={styles.weekLabelText}>
                  {viewMode === 'WEEK'
                    ? weekLabel
                    : t('Tháng 10, 2023', 'October 2023')}
                </Text>
              </View>
              <Pressable
                onPress={() => setWeekOffset((value) => value + 1)}
                style={styles.navButton}
                accessibilityRole="button"
                accessibilityLabel={t('Tuần sau', 'Next week')}
              >
                <ChevronRight size={19} color="#57534e" />
              </Pressable>
            </View>

            <View style={[styles.legend, isCompact && styles.legendCompact]}>
              {renderLegend('MORNING')}
              {renderLegend('AFTERNOON')}
              {renderLegend('SPLIT')}
              {renderLegend('OFF')}
            </View>

            {viewMode === 'WEEK' ? (
              <ScrollView horizontal showsHorizontalScrollIndicator>
                <View style={styles.scheduleTable}>
                  <View style={styles.tableHeader}>
                    <View style={styles.staffHeaderCell}>
                      <Text style={styles.tableHeaderText}>{t('NHÂN VIÊN', 'STAFF MEMBER')}</Text>
                    </View>
                    {WEEK_DAYS.map((day) => (
                      <View key={day.date} style={styles.dayHeaderCell}>
                        <Text style={styles.dayName}>{isEn ? day.en : day.vi}</Text>
                        <Text style={styles.dayDate}>{day.date + weekOffset * 7}</Text>
                      </View>
                    ))}
                  </View>

                  {filteredStaff.map((staff) => (
                    <View key={staff.id} style={styles.staffTableRow}>
                      <View style={styles.staffCell}>
                        <View style={[styles.avatar, { backgroundColor: staff.avatarColor }]}>
                          <Text style={styles.avatarText}>{staff.name.slice(0, 2)}</Text>
                        </View>
                        <View style={styles.staffInfo}>
                          <Text style={styles.staffName} numberOfLines={1}>{staff.name}</Text>
                          <Text style={styles.staffRole}>{isEn ? staff.roleEn : staff.roleVi}</Text>
                        </View>
                      </View>

                      {staff.shifts.map((shift, index) => {
                        const meta = shift.type === 'EMPTY' ? null : SHIFT_META[shift.type]
                        return (
                          <Pressable
                            key={`${staff.id}-${index}`}
                            onPress={() => openShiftEditor(staff.id, index, shift.type)}
                            style={styles.shiftCell}
                          >
                            {meta ? (
                              <View style={[styles.shiftBadge, { backgroundColor: meta.background, borderColor: meta.border }]}>
                                <Text style={[styles.shiftText, { color: meta.color }]}>
                                  {getShiftLabel(shift.type, isEn)}
                                </Text>
                                {!!meta.time && (
                                  <Text style={[styles.shiftTime, { color: meta.color }]}>{meta.time}</Text>
                                )}
                              </View>
                            ) : (
                              <View style={styles.emptyShift}>
                                <Plus size={14} color="#c4bdb4" />
                              </View>
                            )}
                          </Pressable>
                        )
                      })}
                    </View>
                  ))}
                </View>
              </ScrollView>
            ) : (
              <View style={styles.monthView}>
                <Text style={styles.monthTitle}>
                  {t('Tổng quan lịch làm việc tháng 10', 'October Schedule Overview')}
                </Text>
                {filteredStaff.map((staff) => {
                  const workingDays = staff.shifts.filter(
                    (shift) => shift.type !== 'OFF' && shift.type !== 'EMPTY',
                  ).length
                  const offDays = staff.shifts.filter((shift) => shift.type === 'OFF').length
                  return (
                    <View key={staff.id} style={[styles.monthStaffCard, isCompact && styles.monthStaffCardCompact]}>
                      <View style={styles.monthStaffHeader}>
                        <View style={[styles.avatar, { backgroundColor: staff.avatarColor }]}>
                          <Text style={styles.avatarText}>{staff.name.slice(0, 2)}</Text>
                        </View>
                        <View style={styles.staffInfo}>
                          <Text style={styles.staffName}>{staff.name}</Text>
                          <Text style={styles.staffRole}>{isEn ? staff.roleEn : staff.roleVi}</Text>
                        </View>
                      </View>
                      <View style={styles.monthStats}>
                        <View style={styles.monthStat}>
                          <Text style={styles.monthStatValue}>{workingDays}</Text>
                          <Text style={styles.monthStatLabel}>{t('Ngày làm', 'Working days')}</Text>
                        </View>
                        <View style={styles.monthStat}>
                          <Text style={styles.monthStatValue}>{offDays}</Text>
                          <Text style={styles.monthStatLabel}>{t('Ngày nghỉ', 'Days off')}</Text>
                        </View>
                      </View>
                    </View>
                  )
                })}
              </View>
            )}

            {filteredStaff.length === 0 && (
              <View style={styles.emptyState}>
                <CalendarDays size={28} color="#a8a29e" />
                <Text style={styles.emptyText}>
                  {t('Không có nhân viên trong bộ phận này.', 'No staff found in this department.')}
                </Text>
              </View>
            )}
          </View>

          <View style={styles.note}>
            <View style={styles.noteIcon}>
              <CalendarDays size={16} color="#c2410c" />
            </View>
            <View style={styles.noteContent}>
              <Text style={styles.noteTitle}>{t('Lưu ý', 'Note')}</Text>
              <Text style={styles.noteText}>
                {t(
                  'Lịch phân ca hiện sử dụng dữ liệu mẫu. Các thay đổi trong màn hình này chỉ lưu trong trạng thái ứng dụng, chưa được đồng bộ lên máy chủ.',
                  'The schedule currently uses sample data. Changes on this screen are stored locally in application state and are not synchronized with the server.',
                )}
              </Text>
            </View>
          </View>
        </ScrollView>

        <Modal
          visible={showDepartmentPicker}
          transparent
          animationType="fade"
          onRequestClose={() => setShowDepartmentPicker(false)}
        >
          <Pressable style={styles.modalOverlay} onPress={() => setShowDepartmentPicker(false)}>
            <Pressable style={styles.pickerCard} onPress={() => undefined}>
              <View style={styles.modalHeader}>
                <Text style={styles.modalTitle}>{t('Chọn bộ phận', 'Select Department')}</Text>
                <Pressable onPress={() => setShowDepartmentPicker(false)} hitSlop={10}>
                  <X size={20} color="#78716c" />
                </Pressable>
              </View>
              {DEPARTMENTS.map((department) => (
                <Pressable
                  key={department.key}
                  onPress={() => {
                    setSelectedDepartment(department.key)
                    setShowDepartmentPicker(false)
                  }}
                  style={[
                    styles.pickerOption,
                    selectedDepartment === department.key && styles.pickerOptionActive,
                  ]}
                >
                  <Text style={[
                    styles.pickerOptionText,
                    selectedDepartment === department.key && styles.pickerOptionTextActive,
                  ]}>
                    {isEn ? department.en : department.vi}
                  </Text>
                  {selectedDepartment === department.key && <CalendarCheck size={16} color="#ea580c" />}
                </Pressable>
              ))}
            </Pressable>
          </Pressable>
        </Modal>

        <Modal
          visible={showAddShift}
          transparent
          animationType="fade"
          onRequestClose={() => setShowAddShift(false)}
        >
          <View style={styles.modalOverlay}>
            <Pressable style={StyleSheet.absoluteFill} onPress={() => setShowAddShift(false)} />
            <View style={[styles.pickerCard, styles.editorCard]}>
              <View style={styles.modalHeader}>
                <View>
                  <Text style={styles.modalEyebrow}>{t('QUẢN LÝ LỊCH', 'SCHEDULE MANAGEMENT')}</Text>
                  <Text style={styles.modalTitle}>{t('Điều chỉnh ca làm', 'Edit Staff Shift')}</Text>
                </View>
                <Pressable onPress={() => setShowAddShift(false)} hitSlop={10}>
                  <X size={20} color="#78716c" />
                </Pressable>
              </View>

              <Text style={styles.modalLabel}>{t('NHÂN VIÊN', 'STAFF MEMBER')}</Text>
              <View style={styles.staffPickerList}>
                {staffSchedules.map((staff) => (
                  <Pressable
                    key={staff.id}
                    onPress={() => setSelectedStaffId(staff.id)}
                    style={[
                      styles.staffPickerOption,
                      selectedStaffId === staff.id && styles.pickerOptionActive,
                    ]}
                  >
                    <View style={[styles.avatarSmall, { backgroundColor: staff.avatarColor }]}>
                      <Text style={styles.avatarText}>{staff.name.slice(0, 2)}</Text>
                    </View>
                    <Text style={[
                      styles.pickerOptionText,
                      selectedStaffId === staff.id && styles.pickerOptionTextActive,
                    ]}>
                      {staff.name}
                    </Text>
                  </Pressable>
                ))}
              </View>

              <Text style={styles.modalLabel}>{t('NGÀY LÀM VIỆC', 'WORKING DAY')}</Text>
              <View style={styles.dayPickerRow}>
                {WEEK_DAYS.map((day, index) => (
                  <Pressable
                    key={day.date}
                    onPress={() => setSelectedDay(index)}
                    style={[
                      styles.dayPickerItem,
                      selectedDay === index && styles.dayPickerItemActive,
                    ]}
                  >
                    <Text style={[
                      styles.dayPickerText,
                      selectedDay === index && styles.dayPickerTextActive,
                    ]}>
                      {isEn ? day.en : day.vi}
                    </Text>
                    <Text style={[
                      styles.dayPickerDate,
                      selectedDay === index && styles.dayPickerDateActive,
                    ]}>
                      {day.date + weekOffset * 7}
                    </Text>
                  </Pressable>
                ))}
              </View>

              <Text style={styles.modalLabel}>{t('LOẠI CA', 'SHIFT TYPE')}</Text>
              <View style={styles.shiftTypeOptions}>
                {(['MORNING', 'AFTERNOON', 'SPLIT', 'OFF'] as EditableShiftType[]).map((type) => {
                  const selected = selectedShiftType === type
                  const meta = SHIFT_META[type]
                  return (
                    <Pressable
                      key={type}
                      onPress={() => setSelectedShiftType(type)}
                      style={[
                        styles.shiftTypeOption,
                        { backgroundColor: meta.background, borderColor: selected ? '#ea580c' : meta.border },
                      ]}
                    >
                      <View style={[styles.legendDot, { backgroundColor: meta.color }]} />
                      <Text style={[styles.shiftTypeText, { color: meta.color }]}>
                        {getShiftLabel(type, isEn)}
                      </Text>
                    </Pressable>
                  )
                })}
              </View>

              <Pressable onPress={handleAddShift} style={styles.saveButton}>
                <Plus size={17} color="#ffffff" />
                <Text style={styles.saveButtonText}>{t('Lưu ca làm', 'Save Shift')}</Text>
              </Pressable>

              <Pressable
                onPress={() => {
                  changeShift(selectedStaffId, selectedDay, 'EMPTY')
                  setShowAddShift(false)
                }}
                style={styles.clearButton}
              >
                <Text style={styles.clearButtonText}>{t('Xóa ca trong ngày này', 'Clear this day')}</Text>
              </Pressable>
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
    backgroundColor: '#ffffff',
    minWidth: 0,
  },
  content: {
    width: '100%',
    maxWidth: 1480,
    alignSelf: 'center',
    paddingHorizontal: 28,
    paddingTop: 26,
    paddingBottom: 42,
    gap: 20,
  },
  contentCompact: {
    paddingHorizontal: 16,
    paddingTop: 18,
    gap: 16,
  },
  summaryGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  summaryGridCompact: {
    gap: 9,
  },
  summaryCard: {
    flex: 1,
    minWidth: 175,
    minHeight: 122,
    padding: 15,
    borderWidth: 1,
    borderColor: '#eee9e3',
    borderRadius: 12,
    backgroundColor: '#ffffff',
    gap: 5,
  },
  summaryIcon: {
    width: 34,
    height: 34,
    borderRadius: 9,
    backgroundColor: '#fff7ed',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 2,
  },
  summaryLabel: {
    color: '#78716c',
    fontSize: 11,
    fontWeight: '600',
  },
  summaryValue: {
    color: '#1c1917',
    fontSize: 23,
    fontWeight: '800',
  },
  summaryHint: {
    color: '#a8a29e',
    fontSize: 10,
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 10,
  },
  actionsCompact: {
    alignItems: 'stretch',
  },
  departmentSelect: {
    minHeight: 42,
    minWidth: 190,
    maxWidth: 260,
    paddingHorizontal: 12,
    borderWidth: 1,
    borderColor: '#e7e2dc',
    borderRadius: 9,
    backgroundColor: '#ffffff',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  departmentSelectCompact: {
    maxWidth: '100%',
    width: '100%',
  },
  departmentSelectText: {
    flex: 1,
    color: '#57534e',
    fontSize: 12,
    fontWeight: '700',
  },
  viewTabs: {
    flexDirection: 'row',
    padding: 3,
    backgroundColor: '#f5f5f4',
    borderWidth: 1,
    borderColor: '#eee9e3',
    borderRadius: 9,
  },
  viewTab: {
    minWidth: 66,
    paddingHorizontal: 13,
    paddingVertical: 9,
    borderRadius: 7,
    alignItems: 'center',
  },
  viewTabActive: {
    backgroundColor: '#fff7ed',
  },
  viewTabText: {
    color: '#78716c',
    fontSize: 11,
    fontWeight: '700',
  },
  viewTabTextActive: {
    color: '#c2410c',
  },
  addButton: {
    minHeight: 42,
    paddingHorizontal: 15,
    marginLeft: 'auto',
    borderRadius: 9,
    backgroundColor: '#ea580c',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
  },
  addButtonCompact: {
    marginLeft: 0,
    flex: 1,
  },
  addButtonText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '800',
  },
  panel: {
    minWidth: 0,
    padding: 18,
    borderRadius: 13,
    borderWidth: 1,
    borderColor: '#eee9e3',
    backgroundColor: '#ffffff',
    gap: 17,
  },
  scheduleNav: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  scheduleNavCompact: {
    gap: 6,
  },
  navButton: {
    width: 36,
    height: 36,
    borderWidth: 1,
    borderColor: '#e7e2dc',
    borderRadius: 9,
    backgroundColor: '#ffffff',
    alignItems: 'center',
    justifyContent: 'center',
  },
  weekLabel: {
    flex: 1,
    minWidth: 0,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  weekLabelText: {
    color: '#292524',
    fontSize: 13,
    fontWeight: '800',
    textAlign: 'center',
    flexShrink: 1,
  },
  legend: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 14,
    paddingVertical: 2,
  },
  legendCompact: {
    gap: 10,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  legendDot: {
    width: 8,
    height: 8,
    borderRadius: 5,
  },
  legendText: {
    color: '#78716c',
    fontSize: 10,
    fontWeight: '700',
  },
  scheduleTable: {
    minWidth: 782,
  },
  tableHeader: {
    flexDirection: 'row',
    backgroundColor: '#fafaf9',
    borderBottomWidth: 1,
    borderBottomColor: '#e7e2dc',
  },
  staffHeaderCell: {
    width: 178,
    minHeight: 58,
    justifyContent: 'center',
    paddingHorizontal: 12,
  },
  tableHeaderText: {
    color: '#78716c',
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.3,
  },
  dayHeaderCell: {
    width: 86,
    minHeight: 58,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  dayName: {
    color: '#78716c',
    fontSize: 10,
    fontWeight: '700',
  },
  dayDate: {
    color: '#292524',
    fontSize: 14,
    fontWeight: '800',
  },
  staffTableRow: {
    flexDirection: 'row',
    minHeight: 82,
    borderBottomWidth: 1,
    borderBottomColor: '#f0ece6',
  },
  staffCell: {
    width: 178,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    paddingHorizontal: 10,
  },
  avatar: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarSmall: {
    width: 28,
    height: 28,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    color: '#ffffff',
    fontSize: 10,
    fontWeight: '800',
  },
  staffInfo: {
    flex: 1,
    minWidth: 0,
    gap: 4,
  },
  staffName: {
    color: '#292524',
    fontSize: 11,
    fontWeight: '800',
  },
  staffRole: {
    color: '#a8a29e',
    fontSize: 10,
  },
  shiftCell: {
    width: 86,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
    paddingVertical: 8,
  },
  shiftBadge: {
    width: '100%',
    minHeight: 46,
    borderRadius: 8,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 3,
    paddingVertical: 5,
    gap: 4,
  },
  shiftText: {
    fontSize: 9,
    fontWeight: '800',
    textAlign: 'center',
  },
  shiftTime: {
    fontSize: 7,
    textAlign: 'center',
  },
  emptyShift: {
    width: '100%',
    height: 46,
    borderRadius: 8,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: '#e7e2dc',
    backgroundColor: '#fcfbfa',
    alignItems: 'center',
    justifyContent: 'center',
  },
  monthView: {
    gap: 11,
  },
  monthTitle: {
    color: '#57534e',
    fontSize: 13,
    fontWeight: '800',
    marginBottom: 2,
  },
  monthStaffCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: '#eee9e3',
    borderRadius: 11,
    backgroundColor: '#ffffff',
  },
  monthStaffCardCompact: {
    alignItems: 'flex-start',
  },
  monthStaffHeader: {
    flex: 1,
    minWidth: 170,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  monthStats: {
    flexDirection: 'row',
    gap: 30,
    paddingHorizontal: 8,
  },
  monthStat: {
    minWidth: 78,
    gap: 3,
  },
  monthStatValue: {
    color: '#292524',
    fontSize: 19,
    fontWeight: '800',
  },
  monthStatLabel: {
    color: '#78716c',
    fontSize: 10,
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: 34,
    gap: 10,
  },
  emptyText: {
    color: '#78716c',
    fontSize: 12,
    textAlign: 'center',
  },
  note: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 11,
    padding: 14,
    borderWidth: 1,
    borderColor: '#fed7aa',
    borderRadius: 11,
    backgroundColor: '#fffaf5',
  },
  noteIcon: {
    width: 30,
    height: 30,
    borderRadius: 8,
    backgroundColor: '#ffedd5',
    alignItems: 'center',
    justifyContent: 'center',
  },
  noteContent: {
    flex: 1,
    minWidth: 0,
    gap: 4,
  },
  noteTitle: {
    color: '#c2410c',
    fontSize: 11,
    fontWeight: '800',
  },
  noteText: {
    color: '#78716c',
    fontSize: 11,
    lineHeight: 17,
  },
  modalOverlay: {
    flex: 1,
    padding: 18,
    backgroundColor: 'rgba(28, 25, 23, 0.48)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  pickerCard: {
    width: '100%',
    maxWidth: 460,
    maxHeight: '88%',
    padding: 19,
    borderRadius: 15,
    backgroundColor: '#ffffff',
    gap: 11,
    borderWidth: 1,
    borderColor: '#eee9e3',
  },
  editorCard: {
    maxWidth: 520,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 5,
    gap: 12,
  },
  modalEyebrow: {
    color: '#ea580c',
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 0.8,
    marginBottom: 4,
  },
  modalTitle: {
    color: '#292524',
    fontSize: 17,
    fontWeight: '800',
  },
  pickerOption: {
    minHeight: 43,
    paddingHorizontal: 12,
    borderWidth: 1,
    borderColor: '#e7e2dc',
    borderRadius: 9,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  pickerOptionActive: {
    backgroundColor: '#fff7ed',
    borderColor: '#ea580c',
  },
  pickerOptionText: {
    color: '#57534e',
    fontSize: 12,
    fontWeight: '600',
  },
  pickerOptionTextActive: {
    color: '#c2410c',
    fontWeight: '800',
  },
  modalLabel: {
    color: '#78716c',
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.6,
    marginTop: 5,
  },
  staffPickerList: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  staffPickerOption: {
    flex: 1,
    minWidth: 145,
    minHeight: 43,
    paddingHorizontal: 9,
    borderWidth: 1,
    borderColor: '#e7e2dc',
    borderRadius: 9,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  dayPickerRow: {
    flexDirection: 'row',
    gap: 5,
  },
  dayPickerItem: {
    flex: 1,
    minWidth: 0,
    minHeight: 50,
    borderWidth: 1,
    borderColor: '#e7e2dc',
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
  },
  dayPickerItemActive: {
    backgroundColor: '#fff7ed',
    borderColor: '#ea580c',
  },
  dayPickerText: {
    color: '#78716c',
    fontSize: 9,
    fontWeight: '700',
  },
  dayPickerTextActive: {
    color: '#c2410c',
  },
  dayPickerDate: {
    color: '#292524',
    fontSize: 12,
    fontWeight: '800',
  },
  dayPickerDateActive: {
    color: '#c2410c',
  },
  shiftTypeOptions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  shiftTypeOption: {
    minHeight: 38,
    paddingHorizontal: 11,
    paddingVertical: 8,
    borderWidth: 1,
    borderRadius: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  shiftTypeText: {
    fontSize: 10,
    fontWeight: '800',
  },
  saveButton: {
    minHeight: 45,
    marginTop: 7,
    borderRadius: 9,
    backgroundColor: '#ea580c',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  saveButtonText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '800',
  },
  clearButton: {
    alignItems: 'center',
    paddingVertical: 8,
  },
  clearButtonText: {
    color: '#dc2626',
    fontSize: 11,
    fontWeight: '700',
  },
})
