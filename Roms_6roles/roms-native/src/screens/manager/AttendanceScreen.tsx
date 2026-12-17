
// import React, { useMemo, useState } from 'react';
// import {
//   Alert,
//   Linking,
//   Modal,
//   Pressable,
//   ScrollView,
//   Share,
//   StyleSheet,
//   Text,
//   TextInput,
//   View,
// } from 'react-native';
// import {
//   AlertCircle,
//   CalendarDays,
//   Check,
//   ChevronDown,
//   ChevronLeft,
//   ChevronRight,
//   ClipboardCheck,
//   Clock3,
//   Download,
//   ExternalLink,
//   MapPin,
//   Search,
//   X,
// } from 'lucide-react-native';

// import { useManagerLocale } from '@/contexts/ManagerLocaleContext';

// type Shift = 'tat-ca' | 'sang' | 'chieu' | 'gay';
// type StaffTone = 'ok' | 'late' | 'absent';

// type Staff = {
//   initials: string;
//   name: string;
//   role: string;
//   shift: Exclude<Shift, 'tat-ca'>;
//   in: string;
//   out: string;
//   hours: string;
//   status: string;
//   tone: StaffTone;
// };

// const staff: Staff[] = [
//   {
//     initials: 'NA',
//     name: 'Nguyễn Văn An',
//     role: 'Phục vụ bàn',
//     shift: 'sang',
//     in: '07:55 AM',
//     out: '04:05 PM',
//     hours: '8h 10m',
//     status: 'Đúng giờ',
//     tone: 'ok',
//   },
//   {
//     initials: 'TB',
//     name: 'Trần Thị Bích',
//     role: 'Bếp chính',
//     shift: 'sang',
//     in: '08:15 AM',
//     out: '--:-- --',
//     hours: '--',
//     status: 'Đi muộn',
//     tone: 'late',
//   },
//   {
//     initials: 'CD',
//     name: 'Lê Công Duy',
//     role: 'Pha chế',
//     shift: 'sang',
//     in: '06:50 AM',
//     out: '03:00 PM',
//     hours: '8h 10m',
//     status: 'Đúng giờ',
//     tone: 'ok',
//   },
//   {
//     initials: 'PN',
//     name: 'Phạm Hoàng Nam',
//     role: 'Lễ tân',
//     shift: 'chieu',
//     in: '--:-- --',
//     out: '--:-- --',
//     hours: '0h 0m',
//     status: 'Vắng mặt',
//     tone: 'absent',
//   },
//   {
//     initials: 'HM',
//     name: 'Hoàng Minh Tâm',
//     role: 'Giám sát',
//     shift: 'sang',
//     in: '07:45 AM',
//     out: '--:-- --',
//     hours: '--',
//     status: 'Đang làm',
//     tone: 'ok',
//   },
//   {
//     initials: 'TL',
//     name: 'Trịnh Thị Lài',
//     role: 'Phục vụ bàn',
//     shift: 'chieu',
//     in: '01:55 PM',
//     out: '10:05 PM',
//     hours: '8h 10m',
//     status: 'Đúng giờ',
//     tone: 'ok',
//   },
//   {
//     initials: 'VQ',
//     name: 'Võ Minh Quân',
//     role: 'Bếp phụ',
//     shift: 'chieu',
//     in: '02:20 PM',
//     out: '--:-- --',
//     hours: '--',
//     status: 'Đi muộn',
//     tone: 'late',
//   },
//   {
//     initials: 'DH',
//     name: 'Đặng Thu Hà',
//     role: 'Pha chế',
//     shift: 'gay',
//     in: '10:05 AM',
//     out: '02:00 PM',
//     hours: '3h 55m',
//     status: 'Đúng giờ',
//     tone: 'ok',
//   },
//   {
//     initials: 'NB',
//     name: 'Ngô Thanh Bình',
//     role: 'Thu ngân',
//     shift: 'sang',
//     in: '07:58 AM',
//     out: '04:02 PM',
//     hours: '8h 04m',
//     status: 'Đúng giờ',
//     tone: 'ok',
//   },
//   {
//     initials: 'LT',
//     name: 'Lý Anh Tuấn',
//     role: 'Bảo vệ',
//     shift: 'gay',
//     in: '--:-- --',
//     out: '--:-- --',
//     hours: '0h 0m',
//     status: 'Vắng mặt',
//     tone: 'absent',
//   },
//   {
//     initials: 'PH',
//     name: 'Phan Thị Huệ',
//     role: 'Phục vụ bàn',
//     shift: 'chieu',
//     in: '02:00 PM',
//     out: '10:10 PM',
//     hours: '8h 10m',
//     status: 'Đúng giờ',
//     tone: 'ok',
//   },
//   {
//     initials: 'DK',
//     name: 'Đỗ Văn Khoa',
//     role: 'Bếp chính',
//     shift: 'sang',
//     in: '06:45 AM',
//     out: '--:-- --',
//     hours: '--',
//     status: 'Đang làm',
//     tone: 'ok',
//   },
//   {
//     initials: 'MT',
//     name: 'Mai Thị Trang',
//     role: 'Lễ tân',
//     shift: 'sang',
//     in: '08:20 AM',
//     out: '04:15 PM',
//     hours: '7h 55m',
//     status: 'Đi muộn',
//     tone: 'late',
//   },
//   {
//     initials: 'QK',
//     name: 'Quách Bảo Khánh',
//     role: 'Giám sát',
//     shift: 'gay',
//     in: '10:00 AM',
//     out: '--:-- --',
//     hours: '--',
//     status: 'Đang làm',
//     tone: 'ok',
//   },
// ];

// const PAGE_SIZE = 5;
// const TOTAL_COMPANY_STAFF = 48;

// const SHIFT_OPTIONS: {
//   key: Shift;
//   vi: string;
//   en: string;
// }[] = [
//   {
//     key: 'tat-ca',
//     vi: 'Tất cả ca làm việc',
//     en: 'All Shifts',
//   },
//   {
//     key: 'sang',
//     vi: 'Ca sáng (06:00 - 14:00)',
//     en: 'Morning Shift (06:00 - 14:00)',
//   },
//   {
//     key: 'chieu',
//     vi: 'Ca chiều (14:00 - 22:00)',
//     en: 'Afternoon Shift (14:00 - 22:00)',
//   },
//   {
//     key: 'gay',
//     vi: 'Ca gãy (linh hoạt)',
//     en: 'Split / Flex Shift',
//   },
// ];

// const WEEKDAYS_VI = [
//   'T2',
//   'T3',
//   'T4',
//   'T5',
//   'T6',
//   'T7',
//   'CN',
// ];

// const WEEKDAYS_EN = [
//   'Mon',
//   'Tue',
//   'Wed',
//   'Thu',
//   'Fri',
//   'Sat',
//   'Sun',
// ];

// const MONTHS_EN = [
//   'Jan',
//   'Feb',
//   'Mar',
//   'Apr',
//   'May',
//   'Jun',
//   'Jul',
//   'Aug',
//   'Sep',
//   'Oct',
//   'Nov',
//   'Dec',
// ];

// const MONTHS_VI = [
//   'Tháng 1',
//   'Tháng 2',
//   'Tháng 3',
//   'Tháng 4',
//   'Tháng 5',
//   'Tháng 6',
//   'Tháng 7',
//   'Tháng 8',
//   'Tháng 9',
//   'Tháng 10',
//   'Tháng 11',
//   'Tháng 12',
// ];

// const LOCATION = {
//   lat: 15.9739,
//   lon: 108.2531,
// };

// const OSM_URL =
//   `https://www.openstreetmap.org/?mlat=${LOCATION.lat}` +
//   `&mlon=${LOCATION.lon}#map=17/${LOCATION.lat}/${LOCATION.lon}`;

// function sameDate(a: Date, b: Date) {
//   return (
//     a.getFullYear() === b.getFullYear() &&
//     a.getMonth() === b.getMonth() &&
//     a.getDate() === b.getDate()
//   );
// }

// function getCalendarDays(month: Date): Date[] {
//   const year = month.getFullYear();
//   const monthIndex = month.getMonth();

//   const firstDay = new Date(year, monthIndex, 1);
//   const offset = (firstDay.getDay() + 6) % 7;
//   const startDate = new Date(year, monthIndex, 1 - offset);

//   return Array.from({ length: 42 }, (_, index) => {
//     const date = new Date(startDate);
//     date.setDate(startDate.getDate() + index);
//     return date;
//   });
// }

// function formatDate(date: Date, isEn: boolean) {
//   if (isEn) {
//     const weekday = [
//       'Sunday',
//       'Monday',
//       'Tuesday',
//       'Wednesday',
//       'Thursday',
//       'Friday',
//       'Saturday',
//     ];

//     return `${weekday[date.getDay()]}, ${MONTHS_EN[date.getMonth()]} ${date.getDate()}, ${date.getFullYear()}`;
//   }

//   const weekday = [
//     'Chủ Nhật',
//     'Thứ Hai',
//     'Thứ Ba',
//     'Thứ Tư',
//     'Thứ Năm',
//     'Thứ Sáu',
//     'Thứ Bảy',
//   ];

//   return `${weekday[date.getDay()]}, ${date.getDate()} Tháng ${date.getMonth() + 1}, ${date.getFullYear()}`;
// }

// function formatMonth(date: Date, isEn: boolean) {
//   if (isEn) {
//     return `${MONTHS_EN[date.getMonth()]} ${date.getFullYear()}`;
//   }

//   return `${MONTHS_VI[date.getMonth()]} / ${date.getFullYear()}`;
// }

// function KPIBox({
//   icon,
//   label,
//   value,
//   detail,
//   color,
// }: {
//   icon: React.ReactNode;
//   label: string;
//   value: string;
//   detail: string;
//   color: string;
// }) {
//   return (
//     <View style={styles.kpiCard}>
//       <View style={[styles.kpiIcon, { backgroundColor: color + '18' }]}>
//         {icon}
//       </View>
//       <Text style={styles.kpiLabel}>{label}</Text>
//       <Text style={styles.kpiValue}>{value}</Text>
//       <Text style={styles.kpiDetail}>{detail}</Text>
//     </View>
//   );
// }

// function StatusBadge({
//   tone,
//   status,
// }: {
//   tone: StaffTone;
//   status: string;
// }) {
//   const color =
//     tone === 'late'
//       ? '#b7791f'
//       : tone === 'absent'
//         ? '#c2413b'
//         : '#39845a';

//   const background =
//     tone === 'late'
//       ? '#fff5df'
//       : tone === 'absent'
//         ? '#fff0ef'
//         : '#eaf6ee';

//   return (
//     <View style={[styles.statusBadge, { backgroundColor: background }]}>
//       <View style={[styles.statusDot, { backgroundColor: color }]} />
//       <Text style={[styles.statusText, { color }]}>{status}</Text>
//     </View>
//   );
// }

// function AttendanceRow({ person }: { person: Staff }) {
//   return (
//     <View style={styles.staffRow}>
//       <View style={styles.staffIdentity}>
//         <View style={styles.avatar}>
//           <Text style={styles.avatarText}>{person.initials}</Text>
//         </View>
//         <View style={styles.staffInfo}>
//           <Text style={styles.staffName}>{person.name}</Text>
//           <Text style={styles.staffRole}>{person.role}</Text>
//         </View>
//       </View>

//       <View style={styles.staffDataRow}>
//         <View style={styles.staffDataCell}>
//           <Text style={styles.mobileColumnLabel}>CLOCK IN</Text>
//           <Text
//             style={[
//               styles.staffDataText,
//               person.tone === 'late' && styles.lateText,
//             ]}
//           >
//             {person.in}
//           </Text>
//         </View>

//         <View style={styles.staffDataCell}>
//           <Text style={styles.mobileColumnLabel}>CLOCK OUT</Text>
//           <Text style={styles.staffDataText}>{person.out}</Text>
//         </View>

//         <View style={styles.staffDataCell}>
//           <Text style={styles.mobileColumnLabel}>HOURS</Text>
//           <Text style={styles.staffDataText}>{person.hours}</Text>
//         </View>
//       </View>

//       <View style={styles.staffStatus}>
//         <StatusBadge tone={person.tone} status={person.status} />
//       </View>
//     </View>
//   );
// }

// export default function AttendanceScreen() {
//   const { isEn, t } = useManagerLocale();

//   const [selectedDate, setSelectedDate] = useState(
//     () => new Date(2023, 9, 24),
//   );

//   const [calendarMonth, setCalendarMonth] = useState(
//     () => new Date(2023, 9, 1),
//   );

//   const [calendarVisible, setCalendarVisible] = useState(false);
//   const [shiftModalVisible, setShiftModalVisible] = useState(false);

//   const [selectedShift, setSelectedShift] =
//     useState<Shift>('tat-ca');

//   const [keyword, setKeyword] = useState('');
//   const [currentPage, setCurrentPage] = useState(1);
//   const [exporting, setExporting] = useState(false);

//   const filteredStaff = useMemo(() => {
//     const normalizedKeyword = keyword.trim().toLowerCase();

//     return staff.filter((person) => {
//       const matchesShift =
//         selectedShift === 'tat-ca' ||
//         person.shift === selectedShift;

//       const matchesKeyword =
//         !normalizedKeyword ||
//         person.name.toLowerCase().includes(normalizedKeyword) ||
//         person.role.toLowerCase().includes(normalizedKeyword);

//       return matchesShift && matchesKeyword;
//     });
//   }, [selectedShift, keyword]);

//   const totalPages = Math.max(
//     1,
//     Math.ceil(filteredStaff.length / PAGE_SIZE),
//   );

//   const safePage = Math.min(currentPage, totalPages);

//   const pageStaff = filteredStaff.slice(
//     (safePage - 1) * PAGE_SIZE,
//     safePage * PAGE_SIZE,
//   );

//   const startRow =
//     filteredStaff.length === 0
//       ? 0
//       : (safePage - 1) * PAGE_SIZE + 1;

//   const endRow = Math.min(
//     safePage * PAGE_SIZE,
//     filteredStaff.length,
//   );

//   const calendarDays = useMemo(
//     () => getCalendarDays(calendarMonth),
//     [calendarMonth],
//   );

//   const presentCount = staff.filter(
//     (person) => person.tone !== 'absent',
//   ).length;

//   const lateCount = staff.filter(
//     (person) => person.tone === 'late',
//   ).length;

//   const absentCount = staff.filter(
//     (person) => person.tone === 'absent',
//   ).length;

//   const selectedShiftLabel =
//     SHIFT_OPTIONS.find((item) => item.key === selectedShift)?.[
//       isEn ? 'en' : 'vi'
//     ] ?? (isEn ? 'All Shifts' : 'Tất cả ca làm việc');

//   const changeMonth = (delta: number) => {
//     setCalendarMonth(
//       (previous) =>
//         new Date(
//           previous.getFullYear(),
//           previous.getMonth() + delta,
//           1,
//         ),
//     );
//   };

//   const chooseDate = (date: Date) => {
//     setSelectedDate(date);
//     setCalendarVisible(false);
//   };

//   const openCalendar = () => {
//     setCalendarMonth(
//       new Date(
//         selectedDate.getFullYear(),
//         selectedDate.getMonth(),
//         1,
//       ),
//     );
//     setCalendarVisible(true);
//   };

//   const chooseShift = (shift: Shift) => {
//     setSelectedShift(shift);
//     setCurrentPage(1);
//     setShiftModalVisible(false);
//   };

//   const changePage = (page: number) => {
//     setCurrentPage(
//       Math.max(1, Math.min(page, totalPages)),
//     );
//   };

//   const exportReport = async () => {
//     if (exporting) return;

//     setExporting(true);

//     try {
//       const headers = [
//         'Họ tên',
//         'Vai trò',
//         'Giờ vào',
//         'Giờ ra',
//         'Tổng giờ',
//         'Trạng thái',
//       ];

//       const rows = filteredStaff.map((person) => [
//         person.name,
//         person.role,
//         person.in,
//         person.out,
//         person.hours,
//         person.status,
//       ]);

//       const csv = [headers, ...rows]
//         .map((row) =>
//           row
//             .map(
//               (value) =>
//                 `"${String(value).replace(/"/g, '""')}"`,
//             )
//             .join(','),
//         )
//         .join('\n');

//       const csvContent = '\uFEFF' + csv;

//       await Share.share({
//         title: isEn ? 'Attendance Report' : 'Báo cáo chấm công',
//         message: csvContent,
//       });
//     } catch (error) {
//       Alert.alert(
//         t('Không thể xuất báo cáo', 'Export failed'),
//         t(
//           'Đã xảy ra lỗi khi chuẩn bị dữ liệu báo cáo.',
//           'An error occurred while preparing the report.',
//         ),
//       );
//     } finally {
//       setExporting(false);
//     }
//   };

//   const openMap = async () => {
//     try {
//       await Linking.openURL(OSM_URL);
//     } catch {
//       Alert.alert(
//         t('Không thể mở bản đồ', 'Unable to open map'),
//         t(
//           'Vui lòng kiểm tra ứng dụng trình duyệt trên thiết bị.',
//           'Please check the browser application on your device.',
//         ),
//       );
//     }
//   };

//   return (
//     <View style={styles.screen}>
//       <ScrollView
//         contentContainerStyle={styles.content}
//         showsVerticalScrollIndicator={false}
//       >
//         {/* PAGE HEADING */}
//         <View style={styles.pageHeading}>
//           <Text style={styles.pageTitle}>
//             {t(
//               'Chấm công & Check-in GPS',
//               'Attendance & GPS Check-in',
//             )}
//           </Text>

//           <Text style={styles.pageDescription}>
//             {t('Ngày xem:', 'Date:')} {formatDate(selectedDate, isEn)}
//           </Text>

//           <View style={styles.headingActions}>
//             <Pressable
//               style={styles.secondaryButton}
//               onPress={openCalendar}
//             >
//               <CalendarDays size={17} color="#51483f" />
//               <Text style={styles.secondaryButtonText}>
//                 {t('Chọn ngày', 'Select Date')}
//               </Text>
//             </Pressable>

//             <Pressable
//               style={[
//                 styles.primaryButton,
//                 exporting && styles.disabledButton,
//               ]}
//               onPress={exportReport}
//               disabled={exporting}
//             >
//               <Download size={17} color="#ffffff" />
//               <Text style={styles.primaryButtonText}>
//                 {exporting
//                   ? t('Đang chuẩn bị...', 'Preparing...')
//                   : t('Xuất báo cáo', 'Export Report')}
//               </Text>
//             </Pressable>
//           </View>
//         </View>

//         {/* KPI */}
//         <View style={styles.kpiGrid}>
//           <KPIBox
//             icon={<ClipboardCheck size={21} color="#39845a" />}
//             label={t('Tổng nhân sự có mặt', 'Present Staff')}
//             value={String(presentCount)}
//             detail={`/ ${TOTAL_COMPANY_STAFF} ${t('nhân viên', 'employees')}`}
//             color="#39845a"
//           />

//           <KPIBox
//             icon={<Clock3 size={21} color="#b7791f" />}
//             label={t('Đi muộn', 'Late Arrivals')}
//             value={String(lateCount)}
//             detail={t('nhân viên', 'employees')}
//             color="#b7791f"
//           />

//           <KPIBox
//             icon={<AlertCircle size={21} color="#c2413b" />}
//             label={t('Vắng mặt', 'Absent')}
//             value={String(absentCount)}
//             detail={t('nhân viên', 'employees')}
//             color="#c2413b"
//           />
//         </View>

//         {/* ATTENDANCE LIST */}
//         <View style={styles.panel}>
//           <View style={styles.panelHeader}>
//             <Text style={styles.panelTitle}>
//               {t(
//                 'Bảng lương & Chấm công',
//                 'Time & Attendance Roster',
//               )}
//             </Text>
//             <Text style={styles.panelSubtitle}>
//               {t(
//                 'Danh sách nhân sự trong ngày',
//                 'Daily staff attendance records',
//               )}
//             </Text>
//           </View>

//           {/* SEARCH */}
//           <View style={styles.searchBox}>
//             <Search size={17} color="#9a938a" />

//             <TextInput
//               style={styles.searchInput}
//               placeholder={t(
//                 'Tìm theo tên hoặc vai trò...',
//                 'Search by name or role...',
//               )}
//               placeholderTextColor="#a49c92"
//               value={keyword}
//               onChangeText={(value) => {
//                 setKeyword(value);
//                 setCurrentPage(1);
//               }}
//               returnKeyType="search"
//             />

//             {keyword.length > 0 && (
//               <Pressable
//                 onPress={() => {
//                   setKeyword('');
//                   setCurrentPage(1);
//                 }}
//                 hitSlop={10}
//               >
//                 <X size={17} color="#81796f" />
//               </Pressable>
//             )}
//           </View>

//           {/* SHIFT FILTER */}
//           <Pressable
//             style={styles.shiftButton}
//             onPress={() => setShiftModalVisible(true)}
//           >
//             <Text
//               style={styles.shiftButtonText}
//               numberOfLines={1}
//             >
//               {selectedShiftLabel}
//             </Text>
//             <ChevronDown size={17} color="#51483f" />
//           </Pressable>

//           {/* TABLE HEADER */}
//           <View style={styles.tableHeader}>
//             <Text style={[styles.tableHeaderText, { flex: 1.5 }]}>
//               {t('Nhân viên', 'Employee')}
//             </Text>
//             <Text style={styles.tableHeaderText}>
//               {t('Giờ vào', 'Clock In')}
//             </Text>
//             <Text style={styles.tableHeaderText}>
//               {t('Trạng thái', 'Status')}
//             </Text>
//           </View>

//           {/* STAFF ROWS */}
//           {pageStaff.length > 0 ? (
//             pageStaff.map((person) => (
//               <AttendanceRow
//                 key={person.name}
//                 person={person}
//               />
//             ))
//           ) : (
//             <View style={styles.emptyState}>
//               <Search size={25} color="#b2aaa0" />
//               <Text style={styles.emptyStateText}>
//                 {t(
//                   'Không tìm thấy nhân sự phù hợp.',
//                   'No matching staff records found.',
//                 )}
//               </Text>
//             </View>
//           )}

//           {/* PAGINATION */}
//           <View style={styles.paginationContainer}>
//             <Text style={styles.paginationInfo}>
//               {filteredStaff.length === 0
//                 ? t('Không có kết quả', 'No results')
//                 : `${t('Hiển thị', 'Showing')} ${startRow}-${endRow} ${t('của', 'of')} ${filteredStaff.length}`}
//             </Text>

//             <View style={styles.pagination}>
//               <Pressable
//                 style={[
//                   styles.pageButton,
//                   safePage <= 1 && styles.pageButtonDisabled,
//                 ]}
//                 disabled={safePage <= 1}
//                 onPress={() => changePage(safePage - 1)}
//               >
//                 <ChevronLeft size={17} color="#51483f" />
//               </Pressable>

//               {Array.from(
//                 { length: totalPages },
//                 (_, index) => index + 1,
//               ).map((page) => (
//                 <Pressable
//                   key={page}
//                   style={[
//                     styles.pageButton,
//                     page === safePage && styles.activePageButton,
//                   ]}
//                   onPress={() => changePage(page)}
//                 >
//                   <Text
//                     style={[
//                       styles.pageButtonText,
//                       page === safePage &&
//                         styles.activePageButtonText,
//                     ]}
//                   >
//                     {page}
//                   </Text>
//                 </Pressable>
//               ))}

//               <Pressable
//                 style={[
//                   styles.pageButton,
//                   safePage >= totalPages &&
//                     styles.pageButtonDisabled,
//                 ]}
//                 disabled={safePage >= totalPages}
//                 onPress={() => changePage(safePage + 1)}
//               >
//                 <ChevronRight size={17} color="#51483f" />
//               </Pressable>
//             </View>
//           </View>
//         </View>

//         {/* GPS MAP */}
//         <View style={styles.panel}>
//           <View style={styles.panelHeader}>
//             <View style={styles.mapTitleRow}>
//               <MapPin size={19} color="#a56e16" />
//               <Text style={styles.panelTitle}>
//                 {t('Bản đồ Check-in GPS', 'GPS Check-in Map')}
//               </Text>
//             </View>

//             <Text style={styles.panelSubtitle}>
//               {t(
//                 'Vị trí check-in thời gian thực',
//                 'Real-time geofence check-in locations',
//               )}
//             </Text>
//           </View>

//           <View style={styles.mapPlaceholder}>
//             <View style={styles.mapDecorCircle}>
//               <MapPin size={32} color="#a56e16" />
//             </View>

//             <Text style={styles.mapName}>
//               ROMS Restaurant
//             </Text>

//             <Text style={styles.mapAddress}>
//               470 Trần Đại Nghĩa, Ngũ Hành Sơn, Đà Nẵng
//             </Text>

//             <Text style={styles.mapCoordinates}>
//               {LOCATION.lat}, {LOCATION.lon}
//             </Text>

//             <Pressable
//               style={styles.mapOpenButton}
//               onPress={openMap}
//             >
//               <ExternalLink size={15} color="#ffffff" />
//               <Text style={styles.mapOpenButtonText}>
//                 {t('Mở OpenStreetMap', 'Open OpenStreetMap')}
//               </Text>
//             </Pressable>
//           </View>

//           <View style={styles.mapLegend}>
//             <View style={styles.legendItem}>
//               <View
//                 style={[
//                   styles.legendDot,
//                   { backgroundColor: '#39845a' },
//                 ]}
//               />
//               <Text style={styles.legendText}>
//                 {t('Hợp lệ', 'Valid Geofence')}
//               </Text>
//             </View>

//             <View style={styles.legendItem}>
//               <View
//                 style={[
//                   styles.legendDot,
//                   { backgroundColor: '#d49a32' },
//                 ]}
//               />
//               <Text style={styles.legendText}>
//                 {t('Sai vị trí/muộn', 'Off-site / Late')}
//               </Text>
//             </View>
//           </View>

//           <Text style={styles.mapUpdated}>
//             {t(
//               'Cập nhật 2 phút trước',
//               'Updated 2 mins ago',
//             )}
//           </Text>
//         </View>
//       </ScrollView>

//       {/* CALENDAR MODAL */}
//       <Modal
//         visible={calendarVisible}
//         transparent
//         animationType="fade"
//         onRequestClose={() => setCalendarVisible(false)}
//       >
//         <View style={styles.modalOverlay}>
//           <View style={styles.calendarModal}>
//             <View style={styles.modalHeader}>
//               <Text style={styles.modalTitle}>
//                 {t('Chọn ngày chấm công', 'Select Attendance Date')}
//               </Text>

//               <Pressable
//                 onPress={() => setCalendarVisible(false)}
//                 hitSlop={10}
//               >
//                 <X size={21} color="#51483f" />
//               </Pressable>
//             </View>

//             <View style={styles.calendarNavigation}>
//               <Pressable
//                 style={styles.calendarArrow}
//                 onPress={() => changeMonth(-1)}
//               >
//                 <ChevronLeft size={19} color="#51483f" />
//               </Pressable>

//               <Text style={styles.calendarMonth}>
//                 {formatMonth(calendarMonth, isEn)}
//               </Text>

//               <Pressable
//                 style={styles.calendarArrow}
//                 onPress={() => changeMonth(1)}
//               >
//                 <ChevronRight size={19} color="#51483f" />
//               </Pressable>
//             </View>

//             <View style={styles.calendarGrid}>
//               {(isEn ? WEEKDAYS_EN : WEEKDAYS_VI).map(
//                 (day) => (
//                   <View key={day} style={styles.calendarCell}>
//                     <Text style={styles.calendarWeekday}>
//                       {day}
//                     </Text>
//                   </View>
//                 ),
//               )}

//               {calendarDays.map((date, index) => {
//                 const isSelected = sameDate(date, selectedDate);
//                 const isCurrentMonth =
//                   date.getMonth() === calendarMonth.getMonth();
//                 const isToday = sameDate(date, new Date());

//                 return (
//                   <Pressable
//                     key={`${date.getFullYear()}-${date.getMonth()}-${date.getDate()}-${index}`}
//                     style={[
//                       styles.calendarCell,
//                       styles.calendarDay,
//                       isSelected && styles.selectedCalendarDay,
//                     ]}
//                     onPress={() => chooseDate(date)}
//                   >
//                     <Text
//                       style={[
//                         styles.calendarDayText,
//                         !isCurrentMonth &&
//                           styles.otherMonthText,
//                         isToday &&
//                           !isSelected &&
//                           styles.todayText,
//                         isSelected &&
//                           styles.selectedCalendarDayText,
//                       ]}
//                     >
//                       {date.getDate()}
//                     </Text>
//                   </Pressable>
//                 );
//               })}
//             </View>

//             <Text style={styles.calendarFooter}>
//               {t(
//                 'Chọn 1 ngày để xem dữ liệu chấm công',
//                 'Select a date to view attendance logs',
//               )}
//             </Text>
//           </View>
//         </View>
//       </Modal>

//       {/* SHIFT FILTER MODAL */}
//       <Modal
//         visible={shiftModalVisible}
//         transparent
//         animationType="fade"
//         onRequestClose={() => setShiftModalVisible(false)}
//       >
//         <Pressable
//           style={styles.modalOverlay}
//           onPress={() => setShiftModalVisible(false)}
//         >
//           <Pressable
//             style={styles.shiftModal}
//             onPress={() => {}}
//           >
//             <View style={styles.modalHeader}>
//               <Text style={styles.modalTitle}>
//                 {t('Lọc theo ca làm việc', 'Filter by Shift')}
//               </Text>

//               <Pressable
//                 onPress={() => setShiftModalVisible(false)}
//               >
//                 <X size={21} color="#51483f" />
//               </Pressable>
//             </View>

//             {SHIFT_OPTIONS.map((option) => {
//               const active = selectedShift === option.key;

//               return (
//                 <Pressable
//                   key={option.key}
//                   style={[
//                     styles.shiftOption,
//                     active && styles.activeShiftOption,
//                   ]}
//                   onPress={() => chooseShift(option.key)}
//                 >
//                   <Text
//                     style={[
//                       styles.shiftOptionText,
//                       active && styles.activeShiftOptionText,
//                     ]}
//                   >
//                     {isEn ? option.en : option.vi}
//                   </Text>

//                   {active && (
//                     <Check size={17} color="#d2620f" />
//                   )}
//                 </Pressable>
//               );
//             })}
//           </Pressable>
//         </Pressable>
//       </Modal>
//     </View>
//   );
// }

// const styles = StyleSheet.create({
//   screen: {
//     flex: 1,
//     backgroundColor: '#f7f5f2',
//   },
//   content: {
//     padding: 18,
//     paddingBottom: 40,
//     gap: 18,
//   },

//   pageHeading: {
//     gap: 9,
//   },
//   pageTitle: {
//     color: '#1a1714',
//     fontSize: 23,
//     fontWeight: '800',
//   },
//   pageDescription: {
//     color: '#8e867d',
//     fontSize: 12,
//     lineHeight: 19,
//   },
//   headingActions: {
//     flexDirection: 'row',
//     flexWrap: 'wrap',
//     gap: 9,
//     marginTop: 5,
//   },
//   secondaryButton: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     justifyContent: 'center',
//     gap: 7,
//     backgroundColor: '#ffffff',
//     borderWidth: 1,
//     borderColor: '#e5e1da',
//     borderRadius: 9,
//     paddingHorizontal: 12,
//     minHeight: 42,
//   },
//   secondaryButtonText: {
//     color: '#51483f',
//     fontSize: 12,
//     fontWeight: '700',
//   },
//   primaryButton: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     justifyContent: 'center',
//     gap: 7,
//     backgroundColor: '#d2620f',
//     borderRadius: 9,
//     paddingHorizontal: 13,
//     minHeight: 42,
//   },
//   primaryButtonText: {
//     color: '#ffffff',
//     fontSize: 12,
//     fontWeight: '700',
//   },
//   disabledButton: {
//     opacity: 0.6,
//   },

//   kpiGrid: {
//     gap: 10,
//   },
//   kpiCard: {
//     backgroundColor: '#ffffff',
//     borderRadius: 12,
//     borderWidth: 1,
//     borderColor: '#e9e3da',
//     padding: 15,
//     gap: 7,
//   },
//   kpiIcon: {
//     width: 38,
//     height: 38,
//     borderRadius: 10,
//     alignItems: 'center',
//     justifyContent: 'center',
//     marginBottom: 3,
//   },
//   kpiLabel: {
//     color: '#827a71',
//     fontSize: 12,
//     fontWeight: '600',
//   },
//   kpiValue: {
//     color: '#1a1714',
//     fontSize: 27,
//     fontWeight: '800',
//   },
//   kpiDetail: {
//     color: '#a0988e',
//     fontSize: 11,
//   },

//   panel: {
//     backgroundColor: '#ffffff',
//     borderWidth: 1,
//     borderColor: '#e9e3da',
//     borderRadius: 13,
//     padding: 15,
//     gap: 13,
//     overflow: 'hidden',
//   },
//   panelHeader: {
//     gap: 5,
//   },
//   panelTitle: {
//     color: '#1a1714',
//     fontSize: 16,
//     fontWeight: '800',
//   },
//   panelSubtitle: {
//     color: '#968e84',
//     fontSize: 11,
//     lineHeight: 17,
//   },

//   searchBox: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     gap: 9,
//     backgroundColor: '#f7f5f2',
//     borderWidth: 1,
//     borderColor: '#e5e1da',
//     borderRadius: 9,
//     paddingHorizontal: 11,
//     minHeight: 43,
//   },
//   searchInput: {
//     flex: 1,
//     color: '#1a1714',
//     fontSize: 12,
//     paddingVertical: 8,
//   },
//   shiftButton: {
//     minHeight: 42,
//     borderWidth: 1,
//     borderColor: '#e5e1da',
//     borderRadius: 9,
//     backgroundColor: '#ffffff',
//     paddingHorizontal: 12,
//     flexDirection: 'row',
//     alignItems: 'center',
//     justifyContent: 'space-between',
//     gap: 8,
//   },
//   shiftButtonText: {
//     color: '#51483f',
//     fontSize: 12,
//     fontWeight: '600',
//     flex: 1,
//   },

//   tableHeader: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     justifyContent: 'space-between',
//     backgroundColor: '#f7f5f2',
//     borderRadius: 7,
//     padding: 9,
//     gap: 8,
//   },
//   tableHeaderText: {
//     color: '#968e84',
//     fontSize: 9,
//     fontWeight: '800',
//     flex: 1,
//     textAlign: 'center',
//   },

//   staffRow: {
//     paddingVertical: 13,
//     borderBottomWidth: 1,
//     borderBottomColor: '#f0ece6',
//     gap: 10,
//   },
//   staffIdentity: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     gap: 10,
//   },
//   avatar: {
//     width: 37,
//     height: 37,
//     borderRadius: 19,
//     backgroundColor: '#f3e9dc',
//     alignItems: 'center',
//     justifyContent: 'center',
//   },
//   avatarText: {
//     color: '#a56e16',
//     fontSize: 11,
//     fontWeight: '800',
//   },
//   staffInfo: {
//     flex: 1,
//     gap: 3,
//   },
//   staffName: {
//     color: '#29241f',
//     fontSize: 12,
//     fontWeight: '700',
//   },
//   staffRole: {
//     color: '#968e84',
//     fontSize: 10,
//   },
//   staffDataRow: {
//     flexDirection: 'row',
//     justifyContent: 'space-between',
//     gap: 6,
//   },
//   staffDataCell: {
//     flex: 1,
//     alignItems: 'center',
//     gap: 4,
//   },
//   mobileColumnLabel: {
//     color: '#a49c92',
//     fontSize: 8,
//     fontWeight: '700',
//   },
//   staffDataText: {
//     color: '#51483f',
//     fontSize: 10,
//     fontWeight: '600',
//   },
//   lateText: {
//     color: '#b7791f',
//   },
//   staffStatus: {
//     alignItems: 'flex-start',
//   },
//   statusBadge: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     gap: 6,
//     paddingHorizontal: 9,
//     paddingVertical: 6,
//     borderRadius: 20,
//   },
//   statusDot: {
//     width: 6,
//     height: 6,
//     borderRadius: 3,
//   },
//   statusText: {
//     fontSize: 10,
//     fontWeight: '700',
//   },
//   emptyState: {
//     alignItems: 'center',
//     justifyContent: 'center',
//     paddingVertical: 30,
//     gap: 10,
//   },
//   emptyStateText: {
//     color: '#968e84',
//     fontSize: 12,
//     textAlign: 'center',
//   },

//   paginationContainer: {
//     gap: 12,
//     paddingTop: 5,
//   },
//   paginationInfo: {
//     color: '#968e84',
//     fontSize: 10,
//   },
//   pagination: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     gap: 6,
//   },
//   pageButton: {
//     width: 32,
//     height: 32,
//     borderRadius: 7,
//     borderWidth: 1,
//     borderColor: '#e9e3da',
//     backgroundColor: '#ffffff',
//     alignItems: 'center',
//     justifyContent: 'center',
//   },
//   pageButtonDisabled: {
//     opacity: 0.35,
//   },
//   pageButtonText: {
//     color: '#51483f',
//     fontSize: 11,
//     fontWeight: '700',
//   },
//   activePageButton: {
//     backgroundColor: '#d2620f',
//     borderColor: '#d2620f',
//   },
//   activePageButtonText: {
//     color: '#ffffff',
//   },

//   mapTitleRow: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     gap: 8,
//   },
//   mapPlaceholder: {
//     minHeight: 240,
//     backgroundColor: '#eeeae2',
//     borderRadius: 10,
//     alignItems: 'center',
//     justifyContent: 'center',
//     padding: 18,
//     gap: 10,
//   },
//   mapDecorCircle: {
//     width: 64,
//     height: 64,
//     borderRadius: 32,
//     backgroundColor: '#ffffff',
//     alignItems: 'center',
//     justifyContent: 'center',
//     borderWidth: 1,
//     borderColor: '#e5d7c4',
//   },
//   mapName: {
//     color: '#29241f',
//     fontSize: 16,
//     fontWeight: '800',
//   },
//   mapAddress: {
//     color: '#71695f',
//     fontSize: 11,
//     textAlign: 'center',
//     lineHeight: 17,
//   },
//   mapCoordinates: {
//     color: '#968e84',
//     fontSize: 10,
//   },
//   mapOpenButton: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     justifyContent: 'center',
//     gap: 7,
//     backgroundColor: '#a56e16',
//     borderRadius: 8,
//     paddingHorizontal: 13,
//     paddingVertical: 10,
//     marginTop: 4,
//   },
//   mapOpenButtonText: {
//     color: '#ffffff',
//     fontSize: 11,
//     fontWeight: '700',
//   },
//   mapLegend: {
//     flexDirection: 'row',
//     flexWrap: 'wrap',
//     gap: 13,
//   },
//   legendItem: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     gap: 6,
//   },
//   legendDot: {
//     width: 7,
//     height: 7,
//     borderRadius: 4,
//   },
//   legendText: {
//     color: '#81796f',
//     fontSize: 10,
//   },
//   mapUpdated: {
//     color: '#a49c92',
//     fontSize: 10,
//   },

//   modalOverlay: {
//     flex: 1,
//     backgroundColor: 'rgba(20,17,14,0.45)',
//     justifyContent: 'center',
//     alignItems: 'center',
//     padding: 18,
//   },
//   calendarModal: {
//     width: '100%',
//     maxWidth: 380,
//     backgroundColor: '#ffffff',
//     borderRadius: 15,
//     padding: 16,
//     gap: 15,
//   },
//   modalHeader: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     justifyContent: 'space-between',
//   },
//   modalTitle: {
//     color: '#29241f',
//     fontSize: 15,
//     fontWeight: '800',
//     flex: 1,
//   },
//   calendarNavigation: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     justifyContent: 'space-between',
//   },
//   calendarArrow: {
//     width: 34,
//     height: 34,
//     borderRadius: 8,
//     backgroundColor: '#f4efe8',
//     alignItems: 'center',
//     justifyContent: 'center',
//   },
//   calendarMonth: {
//     color: '#29241f',
//     fontSize: 14,
//     fontWeight: '800',
//   },
//   calendarGrid: {
//     flexDirection: 'row',
//     flexWrap: 'wrap',
//   },
//   calendarCell: {
//     width: `${100 / 7}%`,
//     height: 39,
//     alignItems: 'center',
//     justifyContent: 'center',
//   },
//   calendarWeekday: {
//     color: '#968e84',
//     fontSize: 10,
//     fontWeight: '800',
//   },
//   calendarDay: {
//     borderRadius: 8,
//   },
//   calendarDayText: {
//     color: '#29241f',
//     fontSize: 12,
//   },
//   otherMonthText: {
//     color: '#ccc5bb',
//   },
//   todayText: {
//     color: '#d2620f',
//     fontWeight: '800',
//   },
//   selectedCalendarDay: {
//     backgroundColor: '#d2620f',
//   },
//   selectedCalendarDayText: {
//     color: '#ffffff',
//     fontWeight: '800',
//   },
//   calendarFooter: {
//     color: '#968e84',
//     fontSize: 10,
//     textAlign: 'center',
//     borderTopWidth: 1,
//     borderTopColor: '#f0ece6',
//     paddingTop: 12,
//   },

//   shiftModal: {
//     width: '100%',
//     maxWidth: 380,
//     backgroundColor: '#ffffff',
//     borderRadius: 15,
//     padding: 16,
//     gap: 8,
//   },
//   shiftOption: {
//     minHeight: 45,
//     paddingHorizontal: 11,
//     borderRadius: 8,
//     flexDirection: 'row',
//     alignItems: 'center',
//     justifyContent: 'space-between',
//     gap: 8,
//   },
//   activeShiftOption: {
//     backgroundColor: '#fff4e9',
//   },
//   shiftOptionText: {
//     color: '#51483f',
//     fontSize: 12,
//     flex: 1,
//   },
//   activeShiftOptionText: {
//     color: '#d2620f',
//     fontWeight: '800',
//   },
// });

import React, { useMemo, useState } from 'react'
import {
  Alert,
  Linking,
  Modal,
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  TextInput,
  View,
  useWindowDimensions,
} from 'react-native'

import {
  AlertCircle,
  CalendarDays,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ClipboardCheck,
  Clock3,
  Download,
  ExternalLink,
  MapPin,
  Search,
  Users,
  X,
} from 'lucide-react-native'

import { useManagerLocale } from '@/contexts/ManagerLocaleContext'
import ManagerLayout from '@/components/manager/ManagerLayout'

type Shift = 'tat-ca' | 'sang' | 'chieu' | 'gay'
type StaffTone = 'ok' | 'late' | 'absent'

type Staff = {
  initials: string
  name: string
  role: string
  shift: Exclude<Shift, 'tat-ca'>
  in: string
  out: string
  hours: string
  statusVi: string
  statusEn: string
  tone: StaffTone
}

const STAFF: Staff[] = [
  {
    initials: 'NA',
    name: 'Nguyễn Văn An',
    role: 'Phục vụ bàn',
    shift: 'sang',
    in: '07:55 AM',
    out: '04:05 PM',
    hours: '8h 10m',
    statusVi: 'Đúng giờ',
    statusEn: 'On time',
    tone: 'ok',
  },
  {
    initials: 'TB',
    name: 'Trần Thị Bích',
    role: 'Bếp chính',
    shift: 'sang',
    in: '08:15 AM',
    out: '--:--',
    hours: '--',
    statusVi: 'Đi muộn',
    statusEn: 'Late',
    tone: 'late',
  },
  {
    initials: 'CD',
    name: 'Lê Công Duy',
    role: 'Pha chế',
    shift: 'sang',
    in: '06:50 AM',
    out: '03:00 PM',
    hours: '8h 10m',
    statusVi: 'Đúng giờ',
    statusEn: 'On time',
    tone: 'ok',
  },
  {
    initials: 'PN',
    name: 'Phạm Hoàng Nam',
    role: 'Lễ tân',
    shift: 'chieu',
    in: '--:--',
    out: '--:--',
    hours: '0h 0m',
    statusVi: 'Vắng mặt',
    statusEn: 'Absent',
    tone: 'absent',
  },
  {
    initials: 'HM',
    name: 'Hoàng Minh Tâm',
    role: 'Giám sát',
    shift: 'sang',
    in: '07:45 AM',
    out: '--:--',
    hours: '--',
    statusVi: 'Đang làm',
    statusEn: 'Working',
    tone: 'ok',
  },
  {
    initials: 'TL',
    name: 'Trịnh Thị Lài',
    role: 'Phục vụ bàn',
    shift: 'chieu',
    in: '01:55 PM',
    out: '10:05 PM',
    hours: '8h 10m',
    statusVi: 'Đúng giờ',
    statusEn: 'On time',
    tone: 'ok',
  },
  {
    initials: 'VQ',
    name: 'Võ Minh Quân',
    role: 'Bếp phụ',
    shift: 'chieu',
    in: '02:20 PM',
    out: '--:--',
    hours: '--',
    statusVi: 'Đi muộn',
    statusEn: 'Late',
    tone: 'late',
  },
  {
    initials: 'DH',
    name: 'Đặng Thu Hà',
    role: 'Pha chế',
    shift: 'gay',
    in: '10:05 AM',
    out: '02:00 PM',
    hours: '3h 55m',
    statusVi: 'Đúng giờ',
    statusEn: 'On time',
    tone: 'ok',
  },
  {
    initials: 'NB',
    name: 'Ngô Thanh Bình',
    role: 'Thu ngân',
    shift: 'sang',
    in: '07:58 AM',
    out: '04:02 PM',
    hours: '8h 04m',
    statusVi: 'Đúng giờ',
    statusEn: 'On time',
    tone: 'ok',
  },
  {
    initials: 'LT',
    name: 'Lý Anh Tuấn',
    role: 'Bảo vệ',
    shift: 'gay',
    in: '--:--',
    out: '--:--',
    hours: '0h 0m',
    statusVi: 'Vắng mặt',
    statusEn: 'Absent',
    tone: 'absent',
  },
  {
    initials: 'PH',
    name: 'Phan Thị Huệ',
    role: 'Phục vụ bàn',
    shift: 'chieu',
    in: '02:00 PM',
    out: '10:10 PM',
    hours: '8h 10m',
    statusVi: 'Đúng giờ',
    statusEn: 'On time',
    tone: 'ok',
  },
  {
    initials: 'DK',
    name: 'Đỗ Văn Khoa',
    role: 'Bếp chính',
    shift: 'sang',
    in: '06:45 AM',
    out: '--:--',
    hours: '--',
    statusVi: 'Đang làm',
    statusEn: 'Working',
    tone: 'ok',
  },
  {
    initials: 'MT',
    name: 'Mai Thị Trang',
    role: 'Lễ tân',
    shift: 'sang',
    in: '08:20 AM',
    out: '04:15 PM',
    hours: '7h 55m',
    statusVi: 'Đi muộn',
    statusEn: 'Late',
    tone: 'late',
  },
  {
    initials: 'QK',
    name: 'Quách Bảo Khánh',
    role: 'Giám sát',
    shift: 'gay',
    in: '10:00 AM',
    out: '--:--',
    hours: '--',
    statusVi: 'Đang làm',
    statusEn: 'Working',
    tone: 'ok',
  },
]

const PAGE_SIZE = 6
const TOTAL_COMPANY_STAFF = 48

const SHIFT_OPTIONS: {
  key: Shift
  vi: string
  en: string
}[] = [
  {
    key: 'tat-ca',
    vi: 'Tất cả ca làm việc',
    en: 'All Shifts',
  },
  {
    key: 'sang',
    vi: 'Ca sáng (06:00 - 14:00)',
    en: 'Morning Shift (06:00 - 14:00)',
  },
  {
    key: 'chieu',
    vi: 'Ca chiều (14:00 - 22:00)',
    en: 'Afternoon Shift (14:00 - 22:00)',
  },
  {
    key: 'gay',
    vi: 'Ca gãy',
    en: 'Split / Flexible Shift',
  },
]

const WEEKDAYS_VI = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN']
const WEEKDAYS_EN = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']

const MONTHS_VI = [
  'Tháng 1', 'Tháng 2', 'Tháng 3', 'Tháng 4',
  'Tháng 5', 'Tháng 6', 'Tháng 7', 'Tháng 8',
  'Tháng 9', 'Tháng 10', 'Tháng 11', 'Tháng 12',
]

const MONTHS_EN = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
]

const LOCATION = {
  lat: 15.9739,
  lon: 108.2531,
}

const OSM_URL =
  `https://www.openstreetmap.org/?mlat=${LOCATION.lat}` +
  `&mlon=${LOCATION.lon}#map=17/${LOCATION.lat}/${LOCATION.lon}`

function sameDate(a: Date, b: Date) {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  )
}

function getCalendarDays(month: Date): Date[] {
  const year = month.getFullYear()
  const monthIndex = month.getMonth()

  const firstDay = new Date(year, monthIndex, 1)
  const offset = (firstDay.getDay() + 6) % 7
  const startDate = new Date(year, monthIndex, 1 - offset)

  return Array.from({ length: 42 }, (_, index) => {
    const date = new Date(startDate)
    date.setDate(startDate.getDate() + index)
    return date
  })
}

function formatDate(date: Date, isEn: boolean) {
  return new Intl.DateTimeFormat(
    isEn ? 'en-US' : 'vi-VN',
    {
      weekday: 'long',
      day: '2-digit',
      month: 'long',
      year: 'numeric',
    },
  ).format(date)
}

function formatMonth(date: Date, isEn: boolean) {
  return isEn
    ? `${MONTHS_EN[date.getMonth()]} ${date.getFullYear()}`
    : `${MONTHS_VI[date.getMonth()]} / ${date.getFullYear()}`
}

function StatusBadge({
  tone,
  status,
}: {
  tone: StaffTone
  status: string
}) {
  const color =
    tone === 'late'
      ? '#B7791F'
      : tone === 'absent'
        ? '#C2413B'
        : '#39845A'

  const background =
    tone === 'late'
      ? '#FFF5DF'
      : tone === 'absent'
        ? '#FFF0EF'
        : '#EAF6EE'

  return (
    <View style={[styles.statusBadge, { backgroundColor: background }]}>
      <View style={[styles.statusDot, { backgroundColor: color }]} />
      <Text style={[styles.statusText, { color }]}>
        {status}
      </Text>
    </View>
  )
}

function KPIBox({
  icon,
  label,
  value,
  detail,
  color,
}: {
  icon: React.ReactNode
  label: string
  value: string
  detail: string
  color: string
}) {
  return (
    <View style={styles.kpiCard}>
      <View style={[styles.kpiIcon, { backgroundColor: color + '18' }]}>
        {icon}
      </View>

      <View style={styles.kpiTextContainer}>
        <Text style={styles.kpiLabel}>{label}</Text>
        <View style={styles.kpiValueRow}>
          <Text style={styles.kpiValue}>{value}</Text>
          <Text style={styles.kpiDetail}>{detail}</Text>
        </View>
      </View>
    </View>
  )
}

function AttendanceRow({
  person,
  isEn,
}: {
  person: Staff
  isEn: boolean
}) {
  return (
    <View style={styles.tableRow}>
      <View style={[styles.tableEmployee, { flex: 2.2 }]}>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>
            {person.initials}
          </Text>
        </View>

        <View style={styles.employeeInfo}>
          <Text style={styles.staffName} numberOfLines={1}>
            {person.name}
          </Text>
          <Text style={styles.staffRole} numberOfLines={1}>
            {person.role}
          </Text>
        </View>
      </View>

      <Text style={[styles.tableCell, { flex: 1.2 }]}>
        {person.in}
      </Text>

      <Text style={[styles.tableCell, { flex: 1.2 }]}>
        {person.out}
      </Text>

      <Text style={[styles.tableCell, { flex: 0.9 }]}>
        {person.hours}
      </Text>

      <View style={[styles.tableStatus, { flex: 1.25 }]}>
        <StatusBadge
          tone={person.tone}
          status={isEn ? person.statusEn : person.statusVi}
        />
      </View>
    </View>
  )
}

function AttendanceCard({
  person,
  isEn,
}: {
  person: Staff
  isEn: boolean
}) {
  return (
    <View style={styles.mobileStaffCard}>
      <View style={styles.mobileStaffHeader}>
        <View style={styles.tableEmployee}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>
              {person.initials}
            </Text>
          </View>

          <View style={styles.employeeInfo}>
            <Text style={styles.staffName} numberOfLines={1}>
              {person.name}
            </Text>
            <Text style={styles.staffRole}>
              {person.role}
            </Text>
          </View>
        </View>

        <StatusBadge
          tone={person.tone}
          status={isEn ? person.statusEn : person.statusVi}
        />
      </View>

      <View style={styles.mobileStaffDivider} />

      <View style={styles.mobileDataGrid}>
        <View style={styles.mobileDataItem}>
          <Text style={styles.mobileDataLabel}>
            {isEn ? 'CLOCK IN' : 'GIỜ VÀO'}
          </Text>
          <Text style={styles.mobileDataValue}>
            {person.in}
          </Text>
        </View>

        <View style={styles.mobileDataItem}>
          <Text style={styles.mobileDataLabel}>
            {isEn ? 'CLOCK OUT' : 'GIỜ RA'}
          </Text>
          <Text style={styles.mobileDataValue}>
            {person.out}
          </Text>
        </View>

        <View style={styles.mobileDataItem}>
          <Text style={styles.mobileDataLabel}>
            {isEn ? 'WORKING HOURS' : 'TỔNG GIỜ'}
          </Text>
          <Text style={styles.mobileDataValue}>
            {person.hours}
          </Text>
        </View>
      </View>
    </View>
  )
}

export default function AttendanceScreen() {
  const { isEn, t } = useManagerLocale()
  const { width } = useWindowDimensions()

  const isDesktop = width >= 900
  const isMobile = width < 600

  const [selectedDate, setSelectedDate] = useState(
    () => new Date(),
  )

  const [calendarMonth, setCalendarMonth] = useState(
    () => new Date(new Date().getFullYear(), new Date().getMonth(), 1),
  )

  const [calendarVisible, setCalendarVisible] = useState(false)
  const [shiftModalVisible, setShiftModalVisible] = useState(false)

  const [selectedShift, setSelectedShift] =
    useState<Shift>('tat-ca')

  const [keyword, setKeyword] = useState('')
  const [currentPage, setCurrentPage] = useState(1)
  const [exporting, setExporting] = useState(false)

  const filteredStaff = useMemo(() => {
    const normalizedKeyword = keyword.trim().toLowerCase()

    return STAFF.filter((person) => {
      const matchesShift =
        selectedShift === 'tat-ca' ||
        person.shift === selectedShift

      const matchesKeyword =
        !normalizedKeyword ||
        person.name.toLowerCase().includes(normalizedKeyword) ||
        person.role.toLowerCase().includes(normalizedKeyword)

      return matchesShift && matchesKeyword
    })
  }, [selectedShift, keyword])

  const totalPages = Math.max(
    1,
    Math.ceil(filteredStaff.length / PAGE_SIZE),
  )

  const safePage = Math.min(currentPage, totalPages)

  const pageStaff = filteredStaff.slice(
    (safePage - 1) * PAGE_SIZE,
    safePage * PAGE_SIZE,
  )

  const startRow =
    filteredStaff.length === 0
      ? 0
      : (safePage - 1) * PAGE_SIZE + 1

  const endRow = Math.min(
    safePage * PAGE_SIZE,
    filteredStaff.length,
  )

  const calendarDays = useMemo(
    () => getCalendarDays(calendarMonth),
    [calendarMonth],
  )

  const presentCount = STAFF.filter(
    (person) => person.tone !== 'absent',
  ).length

  const lateCount = STAFF.filter(
    (person) => person.tone === 'late',
  ).length

  const absentCount = STAFF.filter(
    (person) => person.tone === 'absent',
  ).length

  const selectedShiftLabel =
    SHIFT_OPTIONS.find((item) => item.key === selectedShift)?.[
      isEn ? 'en' : 'vi'
    ] ?? (isEn ? 'All Shifts' : 'Tất cả ca làm việc')

  const changeMonth = (delta: number) => {
    setCalendarMonth((previous) =>
      new Date(
        previous.getFullYear(),
        previous.getMonth() + delta,
        1,
      ),
    )
  }

  const chooseDate = (date: Date) => {
    setSelectedDate(date)
    setCalendarVisible(false)
  }

  const openCalendar = () => {
    setCalendarMonth(
      new Date(
        selectedDate.getFullYear(),
        selectedDate.getMonth(),
        1,
      ),
    )
    setCalendarVisible(true)
  }

  const chooseShift = (shift: Shift) => {
    setSelectedShift(shift)
    setCurrentPage(1)
    setShiftModalVisible(false)
  }

  const changePage = (page: number) => {
    setCurrentPage(Math.max(1, Math.min(page, totalPages)))
  }

  const exportReport = async () => {
    if (exporting) return

    setExporting(true)

    try {
      const headers = [
        isEn ? 'Employee' : 'Họ tên',
        isEn ? 'Position' : 'Vai trò',
        isEn ? 'Clock In' : 'Giờ vào',
        isEn ? 'Clock Out' : 'Giờ ra',
        isEn ? 'Working Hours' : 'Tổng giờ',
        isEn ? 'Status' : 'Trạng thái',
      ]

      const rows = filteredStaff.map((person) => [
        person.name,
        person.role,
        person.in,
        person.out,
        person.hours,
        isEn ? person.statusEn : person.statusVi,
      ])

      const csv = [headers, ...rows]
        .map((row) =>
          row
            .map((value) =>
              `"${String(value).replace(/"/g, '""')}"`,
            )
            .join(','),
        )
        .join('\n')

      await Share.share({
        title: isEn ? 'Attendance Report' : 'Báo cáo chấm công',
        message: '\uFEFF' + csv,
      })
    } catch {
      Alert.alert(
        t('Không thể xuất báo cáo', 'Export failed'),
        t(
          'Đã xảy ra lỗi khi chuẩn bị dữ liệu báo cáo.',
          'An error occurred while preparing the report.',
        ),
      )
    } finally {
      setExporting(false)
    }
  }

  const openMap = async () => {
    try {
      await Linking.openURL(OSM_URL)
    } catch {
      Alert.alert(
        t('Không thể mở bản đồ', 'Unable to open map'),
        t(
          'Vui lòng kiểm tra trình duyệt trên thiết bị.',
          'Please check the browser on your device.',
        ),
      )
    }
  }

  return (
    <ManagerLayout
      activeKey="attendance"
      title={t('Chấm công & GPS', 'Attendance & GPS')}
      subtitle={t(
        'Theo dõi thời gian làm việc và vị trí nhân viên.',
        'Monitor employee working hours and locations.',
      )}
    >
      <View style={styles.screen}>
        <ScrollView
          style={styles.scrollView}
          contentContainerStyle={[
            styles.content,
            isDesktop && styles.desktopContent,
            isMobile && styles.mobileContent,
          ]}
          showsVerticalScrollIndicator={false}
        >
          {/* PAGE HEADING */}
          <View style={styles.pageHeading}>
            <View style={styles.headingTextContainer}>
              <View style={styles.eyebrow}>
                <View style={styles.eyebrowDot} />
                <Text style={styles.eyebrowText}>
                  {t('QUẢN LÝ NHÂN SỰ', 'HUMAN RESOURCES')}
                </Text>
              </View>

              <Text
                style={[
                  styles.pageTitle,
                  isMobile && styles.mobilePageTitle,
                ]}
              >
                {t('Chấm công & Check-in GPS', 'Attendance & GPS Check-in')}
              </Text>

              <Text style={styles.pageDescription}>
                {t(
                  'Theo dõi giờ vào, giờ ra và tình trạng làm việc của toàn bộ nhân viên.',
                  'Monitor clock-in, clock-out and daily attendance across your team.',
                )}
              </Text>
            </View>

            <View
              style={[
                styles.headingActions,
                isMobile && styles.mobileHeadingActions,
              ]}
            >
              <Pressable
                style={styles.secondaryButton}
                onPress={openCalendar}
              >
                <CalendarDays size={17} color="#51483F" />
                <Text style={styles.secondaryButtonText}>
                  {t('Chọn ngày', 'Select Date')}
                </Text>
              </Pressable>

              <Pressable
                style={[
                  styles.primaryButton,
                  exporting && styles.disabledButton,
                ]}
                onPress={exportReport}
                disabled={exporting}
              >
                <Download size={17} color="#FFFFFF" />
                <Text style={styles.primaryButtonText}>
                  {exporting
                    ? t('Đang chuẩn bị...', 'Preparing...')
                    : t('Xuất báo cáo', 'Export Report')}
                </Text>
              </Pressable>
            </View>
          </View>

          {/* SELECTED DATE */}
          <View style={styles.dateInfo}>
            <CalendarDays size={15} color="#D2620F" />
            <Text style={styles.dateInfoLabel}>
              {t('Dữ liệu ngày:', 'Attendance date:')}
            </Text>
            <Text style={styles.dateInfoValue}>
              {formatDate(selectedDate, isEn)}
            </Text>
          </View>

          {/* KPI */}
          <View
            style={[
              styles.kpiGrid,
              isDesktop && styles.desktopKpiGrid,
              isMobile && styles.mobileKpiGrid,
            ]}
          >
            <View style={styles.kpiWrapper}>
              <KPIBox
                icon={<ClipboardCheck size={21} color="#39845A" />}
                label={t('Nhân viên có mặt', 'Present Staff')}
                value={String(presentCount)}
                detail={`/ ${TOTAL_COMPANY_STAFF}`}
                color="#39845A"
              />
            </View>

            <View style={styles.kpiWrapper}>
              <KPIBox
                icon={<Clock3 size={21} color="#B7791F" />}
                label={t('Đi muộn', 'Late Arrivals')}
                value={String(lateCount)}
                detail={t('nhân viên', 'employees')}
                color="#B7791F"
              />
            </View>

            <View style={styles.kpiWrapper}>
              <KPIBox
                icon={<AlertCircle size={21} color="#C2413B" />}
                label={t('Vắng mặt', 'Absent Staff')}
                value={String(absentCount)}
                detail={t('nhân viên', 'employees')}
                color="#C2413B"
              />
            </View>
          </View>

          {/* ATTENDANCE PANEL */}
          <View style={styles.panel}>
            <View style={styles.panelHeader}>
              <View style={styles.panelHeadingText}>
                <Text style={styles.panelTitle}>
                  {t('Bảng chấm công nhân viên', 'Staff Attendance')}
                </Text>

                <Text style={styles.panelSubtitle}>
                  {t(
                    'Danh sách và trạng thái chấm công trong ngày.',
                    'Daily employee attendance records and status.',
                  )}
                </Text>
              </View>

              <View style={styles.staffCountBadge}>
                <Users size={14} color="#D2620F" />
                <Text style={styles.staffCountText}>
                  {filteredStaff.length} {t('nhân viên', 'employees')}
                </Text>
              </View>
            </View>

            {/* FILTERS */}
            <View
              style={[
                styles.filterRow,
                isMobile && styles.mobileFilterRow,
              ]}
            >
              <View style={styles.searchBox}>
                <Search size={17} color="#9A938A" />

                <TextInput
                  style={styles.searchInput}
                  placeholder={t(
                    'Tìm theo tên hoặc vai trò...',
                    'Search by name or position...',
                  )}
                  placeholderTextColor="#A49C92"
                  value={keyword}
                  onChangeText={(value) => {
                    setKeyword(value)
                    setCurrentPage(1)
                  }}
                  returnKeyType="search"
                />

                {keyword.length > 0 && (
                  <Pressable
                    onPress={() => {
                      setKeyword('')
                      setCurrentPage(1)
                    }}
                    hitSlop={10}
                  >
                    <X size={17} color="#81796F" />
                  </Pressable>
                )}
              </View>

              <Pressable
                style={styles.shiftButton}
                onPress={() => setShiftModalVisible(true)}
              >
                <Text
                  style={styles.shiftButtonText}
                  numberOfLines={1}
                >
                  {selectedShiftLabel}
                </Text>
                <ChevronDown size={17} color="#51483F" />
              </Pressable>
            </View>

            {/* DESKTOP TABLE */}
            {isDesktop ? (
              <View style={styles.desktopTable}>
                <View style={styles.tableHeader}>
                  <Text style={[styles.tableHeaderText, { flex: 2.2 }]}>
                    {t('NHÂN VIÊN', 'EMPLOYEE')}
                  </Text>
                  <Text style={[styles.tableHeaderText, { flex: 1.2 }]}>
                    {t('GIỜ VÀO', 'CLOCK IN')}
                  </Text>
                  <Text style={[styles.tableHeaderText, { flex: 1.2 }]}>
                    {t('GIỜ RA', 'CLOCK OUT')}
                  </Text>
                  <Text style={[styles.tableHeaderText, { flex: 0.9 }]}>
                    {t('TỔNG GIỜ', 'HOURS')}
                  </Text>
                  <Text style={[styles.tableHeaderText, { flex: 1.25 }]}>
                    {t('TRẠNG THÁI', 'STATUS')}
                  </Text>
                </View>

                {pageStaff.length > 0 ? (
                  pageStaff.map((person) => (
                    <AttendanceRow
                      key={person.name}
                      person={person}
                      isEn={isEn}
                    />
                  ))
                ) : (
                  <View style={styles.emptyState}>
                    <Search size={28} color="#B2AAA0" />
                    <Text style={styles.emptyStateText}>
                      {t(
                        'Không tìm thấy nhân sự phù hợp.',
                        'No matching staff records found.',
                      )}
                    </Text>
                  </View>
                )}
              </View>
            ) : (
              /* MOBILE / TABLET CARDS */
              <View style={styles.mobileStaffList}>
                {pageStaff.length > 0 ? (
                  pageStaff.map((person) => (
                    <AttendanceCard
                      key={person.name}
                      person={person}
                      isEn={isEn}
                    />
                  ))
                ) : (
                  <View style={styles.emptyState}>
                    <Search size={28} color="#B2AAA0" />
                    <Text style={styles.emptyStateText}>
                      {t(
                        'Không tìm thấy nhân sự phù hợp.',
                        'No matching staff records found.',
                      )}
                    </Text>
                  </View>
                )}
              </View>
            )}

            {/* PAGINATION */}
            <View
              style={[
                styles.paginationContainer,
                isMobile && styles.mobilePaginationContainer,
              ]}
            >
              <Text style={styles.paginationInfo}>
                {filteredStaff.length === 0
                  ? t('Không có kết quả', 'No results')
                  : `${t('Hiển thị', 'Showing')} ${startRow}-${endRow} ${t('trên', 'of')} ${filteredStaff.length}`}
              </Text>

              <View style={styles.pagination}>
                <Pressable
                  style={[
                    styles.pageButton,
                    safePage <= 1 && styles.pageButtonDisabled,
                  ]}
                  disabled={safePage <= 1}
                  onPress={() => changePage(safePage - 1)}
                >
                  <ChevronLeft size={17} color="#51483F" />
                </Pressable>

                {Array.from(
                  { length: totalPages },
                  (_, index) => index + 1,
                ).map((page) => (
                  <Pressable
                    key={page}
                    style={[
                      styles.pageButton,
                      page === safePage && styles.activePageButton,
                    ]}
                    onPress={() => changePage(page)}
                  >
                    <Text
                      style={[
                        styles.pageButtonText,
                        page === safePage && styles.activePageButtonText,
                      ]}
                    >
                      {page}
                    </Text>
                  </Pressable>
                ))}

                <Pressable
                  style={[
                    styles.pageButton,
                    safePage >= totalPages && styles.pageButtonDisabled,
                  ]}
                  disabled={safePage >= totalPages}
                  onPress={() => changePage(safePage + 1)}
                >
                  <ChevronRight size={17} color="#51483F" />
                </Pressable>
              </View>
            </View>
          </View>

          {/* GPS PANEL */}
          <View style={styles.panel}>
            <View style={styles.panelHeader}>
              <View style={styles.mapTitleRow}>
                <View style={styles.mapIcon}>
                  <MapPin size={19} color="#D2620F" />
                </View>

                <View style={styles.panelHeadingText}>
                  <Text style={styles.panelTitle}>
                    {t('Bản đồ Check-in GPS', 'GPS Check-in Map')}
                  </Text>

                  <Text style={styles.panelSubtitle}>
                    {t(
                      'Vị trí check-in tại nhà hàng.',
                      'Restaurant check-in location.',
                    )}
                  </Text>
                </View>
              </View>
            </View>

            <View style={styles.mapPlaceholder}>
              <View style={styles.mapDecorCircle}>
                <MapPin size={31} color="#D2620F" />
              </View>

              <Text style={styles.mapName}>
                ROMS Restaurant
              </Text>

              <Text style={styles.mapAddress}>
                470 Trần Đại Nghĩa, Ngũ Hành Sơn, Đà Nẵng
              </Text>

              <Text style={styles.mapCoordinates}>
                {LOCATION.lat}, {LOCATION.lon}
              </Text>

              <Pressable
                style={styles.mapOpenButton}
                onPress={openMap}
              >
                <ExternalLink size={15} color="#FFFFFF" />
                <Text style={styles.mapOpenButtonText}>
                  {t('Mở OpenStreetMap', 'Open OpenStreetMap')}
                </Text>
              </Pressable>
            </View>

            <View style={styles.mapLegend}>
              <View style={styles.legendItem}>
                <View style={[styles.legendDot, { backgroundColor: '#39845A' }]} />
                <Text style={styles.legendText}>
                  {t('Vị trí hợp lệ', 'Valid location')}
                </Text>
              </View>

              <View style={styles.legendItem}>
                <View style={[styles.legendDot, { backgroundColor: '#D49A32' }]} />
                <Text style={styles.legendText}>
                  {t('Sai vị trí / Đi muộn', 'Off-site / Late')}
                </Text>
              </View>
            </View>

            <View style={styles.mapNotice}>
              <AlertCircle size={14} color="#968E84" />
              <Text style={styles.mapUpdated}>
                {t(
                  'Dữ liệu bản đồ hiện đang sử dụng vị trí nhà hàng mẫu.',
                  'Map currently displays the sample restaurant location.',
                )}
              </Text>
            </View>
          </View>

          <Text style={styles.footerText}>
            ROMS · {t('Quản lý chấm công', 'Attendance Management')}
          </Text>
        </ScrollView>
      </View>

      {/* CALENDAR MODAL */}
      <Modal
        visible={calendarVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setCalendarVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.calendarModal}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>
                {t('Chọn ngày chấm công', 'Select Attendance Date')}
              </Text>

              <Pressable
                onPress={() => setCalendarVisible(false)}
                hitSlop={10}
              >
                <X size={21} color="#51483F" />
              </Pressable>
            </View>

            <View style={styles.calendarNavigation}>
              <Pressable
                style={styles.calendarArrow}
                onPress={() => changeMonth(-1)}
              >
                <ChevronLeft size={19} color="#51483F" />
              </Pressable>

              <Text style={styles.calendarMonth}>
                {formatMonth(calendarMonth, isEn)}
              </Text>

              <Pressable
                style={styles.calendarArrow}
                onPress={() => changeMonth(1)}
              >
                <ChevronRight size={19} color="#51483F" />
              </Pressable>
            </View>

            <View style={styles.calendarGrid}>
              {(isEn ? WEEKDAYS_EN : WEEKDAYS_VI).map((day) => (
                <View key={day} style={styles.calendarCell}>
                  <Text style={styles.calendarWeekday}>
                    {day}
                  </Text>
                </View>
              ))}

              {calendarDays.map((date, index) => {
                const isSelected = sameDate(date, selectedDate)
                const isCurrentMonth =
                  date.getMonth() === calendarMonth.getMonth()
                const isToday = sameDate(date, new Date())

                return (
                  <Pressable
                    key={`${date.getFullYear()}-${date.getMonth()}-${date.getDate()}-${index}`}
                    style={[
                      styles.calendarCell,
                      styles.calendarDay,
                      isSelected && styles.selectedCalendarDay,
                    ]}
                    onPress={() => chooseDate(date)}
                  >
                    <Text
                      style={[
                        styles.calendarDayText,
                        !isCurrentMonth && styles.otherMonthText,
                        isToday && !isSelected && styles.todayText,
                        isSelected && styles.selectedCalendarDayText,
                      ]}
                    >
                      {date.getDate()}
                    </Text>
                  </Pressable>
                )
              })}
            </View>

            <Text style={styles.calendarFooter}>
              {t(
                'Chọn một ngày để xem dữ liệu chấm công.',
                'Select a date to view attendance records.',
              )}
            </Text>
          </View>
        </View>
      </Modal>

      {/* SHIFT MODAL */}
      <Modal
        visible={shiftModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setShiftModalVisible(false)}
      >
        <Pressable
          style={styles.modalOverlay}
          onPress={() => setShiftModalVisible(false)}
        >
          <Pressable
            style={styles.shiftModal}
            onPress={() => {}}
          >
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>
                {t('Lọc theo ca làm việc', 'Filter by Shift')}
              </Text>

              <Pressable
                onPress={() => setShiftModalVisible(false)}
              >
                <X size={21} color="#51483F" />
              </Pressable>
            </View>

            {SHIFT_OPTIONS.map((option) => {
              const active = selectedShift === option.key

              return (
                <Pressable
                  key={option.key}
                  style={[
                    styles.shiftOption,
                    active && styles.activeShiftOption,
                  ]}
                  onPress={() => chooseShift(option.key)}
                >
                  <Text
                    style={[
                      styles.shiftOptionText,
                      active && styles.activeShiftOptionText,
                    ]}
                  >
                    {isEn ? option.en : option.vi}
                  </Text>

                  {active && (
                    <Check size={17} color="#D2620F" />
                  )}
                </Pressable>
              )
            })}
          </Pressable>
        </Pressable>
      </Modal>
    </ManagerLayout>
  )
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    minWidth: 0,
    minHeight: 0,
    backgroundColor: '#F7F5F2',
  },

  scrollView: {
    flex: 1,
    minWidth: 0,
  },

  content: {
    padding: 22,
    paddingBottom: 42,
    gap: 20,
  },

  desktopContent: {
    paddingHorizontal: 28,
    paddingVertical: 25,
    gap: 22,
  },

  mobileContent: {
    padding: 14,
    paddingBottom: 30,
    gap: 15,
  },

  // HEADING

  pageHeading: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 16,
  },

  headingTextContainer: {
    flex: 1,
    minWidth: 220,
    gap: 7,
  },

  eyebrow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },

  eyebrowDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: '#D2620F',
  },

  eyebrowText: {
    color: '#D2620F',
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1.1,
  },

  pageTitle: {
    color: '#1A1714',
    fontSize: 25,
    fontWeight: '800',
    lineHeight: 33,
  },

  mobilePageTitle: {
    fontSize: 21,
    lineHeight: 29,
  },

  pageDescription: {
    color: '#8E867D',
    fontSize: 12,
    lineHeight: 19,
    maxWidth: 600,
  },

  headingActions: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 9,
  },

  mobileHeadingActions: {
    width: '100%',
  },

  secondaryButton: {
    minHeight: 42,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E5E1DA',
    borderRadius: 9,
    paddingHorizontal: 13,
  },

  secondaryButtonText: {
    color: '#51483F',
    fontSize: 12,
    fontWeight: '700',
  },

  primaryButton: {
    minHeight: 42,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    backgroundColor: '#D2620F',
    borderRadius: 9,
    paddingHorizontal: 14,
  },

  primaryButtonText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },

  disabledButton: {
    opacity: 0.55,
  },

  dateInfo: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 7,
    paddingVertical: 10,
    paddingHorizontal: 12,
    backgroundColor: '#FFF9F3',
    borderWidth: 1,
    borderColor: '#F4E6D7',
    borderRadius: 9,
  },

  dateInfoLabel: {
    color: '#968E84',
    fontSize: 11,
  },

  dateInfoValue: {
    color: '#51483F',
    fontSize: 11,
    fontWeight: '700',
    flexShrink: 1,
  },

  // KPI

  kpiGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },

  desktopKpiGrid: {
    flexWrap: 'nowrap',
  },

  mobileKpiGrid: {
    gap: 10,
  },

  kpiWrapper: {
    flex: 1,
    minWidth: 190,
  },

  kpiCard: {
    minHeight: 104,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 13,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E9E3DA',
    borderRadius: 12,
    padding: 15,
  },

  kpiIcon: {
    width: 43,
    height: 43,
    flexShrink: 0,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },

  kpiTextContainer: {
    flex: 1,
    minWidth: 0,
    gap: 7,
  },

  kpiLabel: {
    color: '#827A71',
    fontSize: 11,
    fontWeight: '600',
  },

  kpiValueRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    flexWrap: 'wrap',
    gap: 7,
  },

  kpiValue: {
    color: '#1A1714',
    fontSize: 26,
    fontWeight: '800',
  },

  kpiDetail: {
    color: '#A0988E',
    fontSize: 10,
  },

  // PANELS

  panel: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E9E3DA',
    borderRadius: 13,
    padding: 19,
    gap: 17,
    minWidth: 0,
    overflow: 'hidden',
  },

  panelHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 10,
  },

  panelHeadingText: {
    flex: 1,
    minWidth: 0,
    gap: 5,
  },

  panelTitle: {
    color: '#1A1714',
    fontSize: 16,
    fontWeight: '800',
  },

  panelSubtitle: {
    color: '#968E84',
    fontSize: 11,
    lineHeight: 17,
  },

  staffCountBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 7,
    backgroundColor: '#FFF4E9',
    borderRadius: 20,
  },

  staffCountText: {
    color: '#B45A15',
    fontSize: 10,
    fontWeight: '700',
  },

  // FILTER

  filterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },

  mobileFilterRow: {
    flexDirection: 'column',
    alignItems: 'stretch',
  },

  searchBox: {
    flex: 1,
    minWidth: 0,
    minHeight: 43,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    backgroundColor: '#F7F5F2',
    borderWidth: 1,
    borderColor: '#E5E1DA',
    borderRadius: 9,
    paddingHorizontal: 11,
  },

  searchInput: {
    flex: 1,
    minWidth: 0,
    color: '#1A1714',
    fontSize: 12,
    paddingVertical: 9,
    outlineStyle: 'none',
  } as any,

  shiftButton: {
    minHeight: 43,
    width: 220,
    maxWidth: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E5E1DA',
    borderRadius: 9,
    paddingHorizontal: 12,
  },

  shiftButtonText: {
    flex: 1,
    color: '#51483F',
    fontSize: 11,
    fontWeight: '600',
  },

  // DESKTOP TABLE

  desktopTable: {
    width: '100%',
    minWidth: 0,
  },

  tableHeader: {
    minHeight: 43,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F7F5F2',
    borderRadius: 8,
    paddingHorizontal: 12,
    gap: 10,
  },

  tableHeaderText: {
    color: '#968E84',
    fontSize: 9,
    fontWeight: '800',
    textAlign: 'center',
  },

  tableRow: {
    minHeight: 67,
    flexDirection: 'row',
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: '#F0ECE6',
    paddingHorizontal: 12,
    gap: 10,
  },

  tableEmployee: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    minWidth: 0,
  },

  avatar: {
    width: 38,
    height: 38,
    flexShrink: 0,
    borderRadius: 20,
    backgroundColor: '#F3E9DC',
    alignItems: 'center',
    justifyContent: 'center',
  },

  avatarText: {
    color: '#A56E16',
    fontSize: 11,
    fontWeight: '800',
  },

  employeeInfo: {
    flex: 1,
    minWidth: 0,
    gap: 4,
  },

  staffName: {
    color: '#29241F',
    fontSize: 11,
    fontWeight: '700',
  },

  staffRole: {
    color: '#968E84',
    fontSize: 10,
  },

  tableCell: {
    color: '#51483F',
    fontSize: 10,
    fontWeight: '600',
    textAlign: 'center',
  },

  tableStatus: {
    alignItems: 'center',
    minWidth: 0,
  },

  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingHorizontal: 9,
    paddingVertical: 6,
    borderRadius: 20,
  },

  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },

  statusText: {
    fontSize: 9,
    fontWeight: '700',
  },

  // MOBILE CARDS

  mobileStaffList: {
    gap: 10,
  },

  mobileStaffCard: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#EEE9E2',
    borderRadius: 10,
    padding: 13,
    gap: 12,
  },

  mobileStaffHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },

  mobileStaffDivider: {
    height: 1,
    backgroundColor: '#F0ECE6',
  },

  mobileDataGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 6,
  },

  mobileDataItem: {
    flex: 1,
    minWidth: 0,
    gap: 6,
  },

  mobileDataLabel: {
    color: '#A49C92',
    fontSize: 8,
    fontWeight: '800',
  },

  mobileDataValue: {
    color: '#51483F',
    fontSize: 10,
    fontWeight: '700',
  },

  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 35,
    gap: 10,
  },

  emptyStateText: {
    color: '#968E84',
    fontSize: 12,
    textAlign: 'center',
  },

  // PAGINATION

  paginationContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 12,
    paddingTop: 5,
  },

  mobilePaginationContainer: {
    flexDirection: 'column',
    alignItems: 'flex-start',
  },

  paginationInfo: {
    color: '#968E84',
    fontSize: 10,
  },

  pagination: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },

  pageButton: {
    width: 33,
    height: 33,
    borderRadius: 7,
    borderWidth: 1,
    borderColor: '#E9E3DA',
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },

  pageButtonDisabled: {
    opacity: 0.35,
  },

  pageButtonText: {
    color: '#51483F',
    fontSize: 11,
    fontWeight: '700',
  },

  activePageButton: {
    backgroundColor: '#D2620F',
    borderColor: '#D2620F',
  },

  activePageButtonText: {
    color: '#FFFFFF',
  },

  // GPS

  mapTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },

  mapIcon: {
    width: 39,
    height: 39,
    borderRadius: 10,
    backgroundColor: '#FFF4E9',
    alignItems: 'center',
    justifyContent: 'center',
  },

  mapPlaceholder: {
    minHeight: 240,
    backgroundColor: '#F2EFE9',
    borderWidth: 1,
    borderColor: '#EAE3D8',
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
    gap: 10,
  },

  mapDecorCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#E5D7C4',
  },

  mapName: {
    color: '#29241F',
    fontSize: 16,
    fontWeight: '800',
    textAlign: 'center',
  },

  mapAddress: {
    color: '#71695F',
    fontSize: 11,
    textAlign: 'center',
    lineHeight: 18,
  },

  mapCoordinates: {
    color: '#968E84',
    fontSize: 10,
  },

  mapOpenButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    backgroundColor: '#A56E16',
    borderRadius: 8,
    paddingHorizontal: 14,
    paddingVertical: 10,
    marginTop: 4,
  },

  mapOpenButtonText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '700',
  },

  mapLegend: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 15,
  },

  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },

  legendDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },

  legendText: {
    color: '#81796F',
    fontSize: 10,
  },

  mapNotice: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 7,
  },

  mapUpdated: {
    flex: 1,
    color: '#A49C92',
    fontSize: 10,
    lineHeight: 16,
  },

  footerText: {
    color: '#B0A89E',
    fontSize: 10,
    textAlign: 'center',
    paddingVertical: 5,
  },

  // MODALS

  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(20,17,14,0.48)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 18,
  },

  calendarModal: {
    width: '100%',
    maxWidth: 390,
    backgroundColor: '#FFFFFF',
    borderRadius: 15,
    padding: 17,
    gap: 15,
  },

  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },

  modalTitle: {
    flex: 1,
    color: '#29241F',
    fontSize: 15,
    fontWeight: '800',
  },

  calendarNavigation: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },

  calendarArrow: {
    width: 35,
    height: 35,
    borderRadius: 8,
    backgroundColor: '#F4EFE8',
    alignItems: 'center',
    justifyContent: 'center',
  },

  calendarMonth: {
    color: '#29241F',
    fontSize: 14,
    fontWeight: '800',
  },

  calendarGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },

  calendarCell: {
    width: `${100 / 7}%`,
    height: 39,
    alignItems: 'center',
    justifyContent: 'center',
  },

  calendarWeekday: {
    color: '#968E84',
    fontSize: 10,
    fontWeight: '800',
  },

  calendarDay: {
    borderRadius: 8,
  },

  calendarDayText: {
    color: '#29241F',
    fontSize: 12,
  },

  otherMonthText: {
    color: '#CCC5BB',
  },

  todayText: {
    color: '#D2620F',
    fontWeight: '800',
  },

  selectedCalendarDay: {
    backgroundColor: '#D2620F',
  },

  selectedCalendarDayText: {
    color: '#FFFFFF',
    fontWeight: '800',
  },

  calendarFooter: {
    color: '#968E84',
    fontSize: 10,
    textAlign: 'center',
    borderTopWidth: 1,
    borderTopColor: '#F0ECE6',
    paddingTop: 12,
  },

  shiftModal: {
    width: '100%',
    maxWidth: 390,
    backgroundColor: '#FFFFFF',
    borderRadius: 15,
    padding: 17,
    gap: 9,
  },

  shiftOption: {
    minHeight: 46,
    paddingHorizontal: 12,
    borderRadius: 8,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },

  activeShiftOption: {
    backgroundColor: '#FFF4E9',
  },

  shiftOptionText: {
    flex: 1,
    color: '#51483F',
    fontSize: 12,
  },

  activeShiftOptionText: {
    color: '#D2620F',
    fontWeight: '800',
  },
})
