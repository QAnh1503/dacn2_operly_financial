
// import React, { useMemo, useState, useEffect } from 'react'
// import {
//   ActivityIndicator,
//   Alert,
//   FlatList,
//   KeyboardAvoidingView,
//   Modal,
//   Platform,
//   Pressable,
//   RefreshControl,
//   ScrollView,
//   StyleSheet,
//   Text,
//   TextInput,
//   View,
// } from 'react-native'
// import {
//   AlertCircle,
//   CalendarDays,
//   CheckCircle2,
//   Edit2,
//   Mail,
//   MoreVertical,
//   Phone,
//   Plus,
//   RefreshCw,
//   Search,
//   ShieldCheck,
//   UserCheck,
//   UserX,
//   Users,
//   X,
// } from 'lucide-react-native'
// import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

// import { usersService } from '@/services/modules/usersService'
// import type {
//   CreateUserPayload,
//   UpdateUserPayload,
// } from '@/services/modules/usersService'
// import { UserRole } from '@/constants/roles'
// import type { User } from '@/types/user.types'
// import { useAuth } from '@/hooks/useAuth'
// import { useManagerLocale } from '@/contexts/ManagerLocaleContext'

// type EmployeeRole = keyof typeof ROLE_CONFIG

// type EmployeeItem = {
//   id: string
//   rawId: string
//   name: string
//   email: string
//   role: string
//   roleKey: string
//   status: string
//   isActive: boolean
//   phone: string
//   joined: string
//   initials: string
// }

// type EmployeeForm = {
//   fullName: string
//   phone: string
//   email: string
//   password: string
//   role: EmployeeRole
// }

// type ToastType = 'success' | 'error'

// type ToastState = {
//   message: string
//   type: ToastType
// } | null

// const ROLE_CONFIG = {
//   [UserRole.ADMIN]: {
//     vi: 'Quản trị viên',
//     en: 'Administrator',
//   },
//   [UserRole.MANAGER]: {
//     vi: 'Quản lý',
//     en: 'Manager',
//   },
//   [UserRole.CHEF]: {
//     vi: 'Đầu bếp',
//     en: 'Chef',
//   },
//   [UserRole.WAITER]: {
//     vi: 'Phục vụ',
//     en: 'Waiter',
//   },
//   [UserRole.CASHIER]: {
//     vi: 'Thu ngân',
//     en: 'Cashier',
//   },
// } satisfies Record<string, { vi: string; en: string }>

// const ROLE_OPTIONS: EmployeeRole[] = [
//   UserRole.WAITER,
//   UserRole.CHEF,
//   UserRole.CASHIER,
//   UserRole.MANAGER,
//   UserRole.ADMIN,
// ]

// const ROLE_TABS = [
//   { key: 'ALL', vi: 'Tất cả', en: 'All' },
//   { key: UserRole.MANAGER, vi: 'Quản lý', en: 'Managers' },
//   { key: UserRole.CHEF, vi: 'Đầu bếp', en: 'Chefs' },
//   { key: UserRole.WAITER, vi: 'Phục vụ', en: 'Waiters' },
//   { key: UserRole.CASHIER, vi: 'Thu ngân', en: 'Cashiers' },
//   { key: UserRole.ADMIN, vi: 'Quản trị', en: 'Admins' },
// ]

// const EMPTY_FORM: EmployeeForm = {
//   fullName: '',
//   phone: '',
//   email: '',
//   password: '',
//   role: UserRole.WAITER,
// }

// function getInitials(name: string) {
//   const words = name.trim().split(/\s+/).filter(Boolean)

//   if (words.length === 0) return 'NV'

//   return words
//     .slice(-2)
//     .map((word) => word.charAt(0).toUpperCase())
//     .join('')
// }

// function formatDate(dateString?: string, locale: 'vi' | 'en' = 'vi') {
//   if (!dateString) return '--'

//   const date = new Date(dateString)

//   if (Number.isNaN(date.getTime())) return '--'

//   return date.toLocaleDateString(locale === 'vi' ? 'vi-VN' : 'en-GB', {
//     day: '2-digit',
//     month: '2-digit',
//     year: 'numeric',
//   })
// }

// function getErrorMessage(error: unknown, fallback: string) {
//   const response = (
//     error as {
//       response?: {
//         data?: {
//           message?: string | string[]
//         }
//       }
//     }
//   )?.response?.data?.message

//   if (Array.isArray(response)) return response.join(', ')
//   if (typeof response === 'string') return response

//   return fallback
// }

// function normalizeRole(role: unknown): string {
//   if (role && typeof role === 'object' && 'name' in role) {
//     return String((role as { name?: string }).name ?? '')
//   }

//   return String(role ?? '')
// }

// function transformEmployees(users: User[]): EmployeeItem[] {
//   return users.map((user, index) => {
//     const rawUser = user as User & {
//       role: string | { name?: string }
//     }

//     const roleKey = normalizeRole(rawUser.role)
//     const name = user.fullName || user.name || 'Unnamed Staff'

//     return {
//       id: `NV${String(index + 1).padStart(3, '0')}`,
//       rawId: user.id,
//       name,
//       email: user.email || `${user.phone || 'nv'}@roms.vn`,
//       role: roleKey,
//       roleKey,
//       status: user.isActive ? 'Active' : 'Locked',
//       isActive: Boolean(user.isActive),
//       phone: user.phone || '---',
//       joined: formatDate(user.createdAt, 'vi'),
//       initials: getInitials(name),
//     }
//   })
// }

// export default function EmployeesScreen() {
//   const queryClient = useQueryClient()
//   const { user: currentUser } = useAuth()
//   const { t, locale } = useManagerLocale()

//   const [selectedRoleKey, setSelectedRoleKey] = useState('ALL')
//   const [searchTerm, setSearchTerm] = useState('')
//   const [activeMenuId, setActiveMenuId] = useState<string | null>(null)

//   const [modalVisible, setModalVisible] = useState(false)
//   const [editingEmployee, setEditingEmployee] =
//     useState<EmployeeItem | null>(null)

//   const [formData, setFormData] = useState<EmployeeForm>(EMPTY_FORM)
//   const [formError, setFormError] = useState('')
//   const [toast, setToast] = useState<ToastState>(null)

//   const [showPassword, setShowPassword] = useState(false)

//   const employeesQuery = useQuery({
//     queryKey: ['employees'],
//     queryFn: usersService.getEmployees,
//   })

//   const employees = useMemo(
//     () => transformEmployees(employeesQuery.data ?? []),
//     [employeesQuery.data],
//   )

//   const showToast = (message: string, type: ToastType = 'success') => {
//     setToast({ message, type })
//   }

//   useEffect(() => {
//     if (!toast) return

//     const timer = setTimeout(() => {
//       setToast(null)
//     }, 3500)

//     return () => clearTimeout(timer)
//   }, [toast])

//   const createMutation = useMutation({
//     mutationFn: (payload: CreateUserPayload) => usersService.create(payload),

//     onSuccess: async () => {
//       await queryClient.invalidateQueries({ queryKey: ['employees'] })

//       setModalVisible(false)
//       setFormData(EMPTY_FORM)
//       setFormError('')
//       setEditingEmployee(null)

//       showToast(t('Thêm nhân viên thành công', 'Employee created successfully'))
//     },

//     onError: (error) => {
//       showToast(
//         getErrorMessage(
//           error,
//           t('Không thể thêm nhân viên', 'Unable to create employee'),
//         ),
//         'error',
//       )
//     },
//   })

//   const updateMutation = useMutation({
//     mutationFn: ({
//       id,
//       payload,
//     }: {
//       id: string
//       payload: UpdateUserPayload
//     }) => usersService.update(id, payload),

//     onSuccess: async () => {
//       await queryClient.invalidateQueries({ queryKey: ['employees'] })

//       setModalVisible(false)
//       setFormData(EMPTY_FORM)
//       setFormError('')
//       setEditingEmployee(null)

//       showToast(t('Cập nhật nhân viên thành công', 'Employee updated successfully'))
//     },

//     onError: (error) => {
//       showToast(
//         getErrorMessage(
//           error,
//           t('Không thể cập nhật nhân viên', 'Unable to update employee'),
//         ),
//         'error',
//       )
//     },
//   })

//   const toggleStatusMutation = useMutation({
//     mutationFn: ({
//       id,
//       isActive,
//     }: {
//       id: string
//       isActive: boolean
//     }) => usersService.update(id, { isActive }),

//     onSuccess: async (_, variables) => {
//       await queryClient.invalidateQueries({ queryKey: ['employees'] })

//       setActiveMenuId(null)

//       showToast(
//         variables.isActive
//           ? t('Đã mở khóa tài khoản', 'Account activated')
//           : t('Đã khóa tài khoản', 'Account locked'),
//       )
//     },

//     onError: (error) => {
//       setActiveMenuId(null)

//       showToast(
//         getErrorMessage(
//           error,
//           t('Không thể thay đổi trạng thái tài khoản', 'Unable to change account status'),
//         ),
//         'error',
//       )
//     },
//   })

//   const filteredEmployees = useMemo(() => {
//     const keyword = searchTerm.trim().toLowerCase()

//     return employees.filter((employee) => {
//       let matchesRole = true

//       if (selectedRoleKey !== 'ALL') {
//         if (selectedRoleKey === UserRole.MANAGER) {
//           matchesRole =
//             employee.roleKey === UserRole.MANAGER ||
//             employee.roleKey === UserRole.ADMIN
//         } else {
//           matchesRole = employee.roleKey === selectedRoleKey
//         }
//       }

//       const matchesSearch =
//         !keyword ||
//         employee.name.toLowerCase().includes(keyword) ||
//         employee.email.toLowerCase().includes(keyword) ||
//         employee.phone.toLowerCase().includes(keyword) ||
//         employee.id.toLowerCase().includes(keyword)

//       return matchesRole && matchesSearch
//     })
//   }, [employees, selectedRoleKey, searchTerm])

//   const isSubmitting =
//     createMutation.isPending || updateMutation.isPending

//   const openCreateModal = () => {
//     setEditingEmployee(null)
//     setFormData(EMPTY_FORM)
//     setFormError('')
//     setShowPassword(false)
//     setModalVisible(true)
//   }

//   const openEditModal = (employee: EmployeeItem) => {
//     setEditingEmployee(employee)

//     setFormData({
//       fullName: employee.name,
//       phone: employee.phone === '---' ? '' : employee.phone,
//       email: employee.email.endsWith('@roms.vn')
//         ? ''
//         : employee.email,
//       password: '',
//       role: ROLE_OPTIONS.includes(employee.roleKey as EmployeeRole)
//         ? (employee.roleKey as EmployeeRole)
//         : UserRole.WAITER,
//     })

//     setFormError('')
//     setShowPassword(false)
//     setActiveMenuId(null)
//     setModalVisible(true)
//   }

//   const closeModal = () => {
//     if (isSubmitting) return

//     setModalVisible(false)
//     setEditingEmployee(null)
//     setFormData(EMPTY_FORM)
//     setFormError('')
//   }

//   const updateFormField = <K extends keyof EmployeeForm>(
//     field: K,
//     value: EmployeeForm[K],
//   ) => {
//     setFormData((current) => ({
//       ...current,
//       [field]: value,
//     }))
//   }

//   const handleSubmit = () => {
//     const fullName = formData.fullName.trim()
//     const phone = formData.phone.trim()
//     const email = formData.email.trim()
//     const password = formData.password

//     if (!fullName) {
//       setFormError(t('Vui lòng nhập họ và tên', 'Please enter full name'))
//       return
//     }

//     if (!phone) {
//       setFormError(t('Vui lòng nhập số điện thoại', 'Please enter phone number'))
//       return
//     }

//     if (!editingEmployee && password.length < 8) {
//       setFormError(
//         t(
//           'Mật khẩu phải có ít nhất 8 ký tự',
//           'Password must contain at least 8 characters',
//         ),
//       )
//       return
//     }

//     if (editingEmployee && password.length > 0 && password.length < 8) {
//       setFormError(
//         t(
//           'Mật khẩu mới phải có ít nhất 8 ký tự',
//           'New password must contain at least 8 characters',
//         ),
//       )
//       return
//     }

//     setFormError('')

//     if (editingEmployee) {
//       const payload: UpdateUserPayload = {
//         fullName,
//         phone,
//         role: formData.role,
//         ...(email ? { email } : {}),
//         ...(password.length >= 8 ? { password } : {}),
//       }

//       updateMutation.mutate({
//         id: editingEmployee.rawId,
//         payload,
//       })

//       return
//     }

//     const payload: CreateUserPayload = {
//       fullName,
//       phone,
//       password,
//       role: formData.role,
//       ...(email ? { email } : {}),
//     }

//     createMutation.mutate(payload)
//   }

//   const isCurrentUser = (employee: EmployeeItem) => {
//     return (
//       employee.rawId === currentUser?.id ||
//       (Boolean(currentUser?.phone) &&
//         employee.phone === currentUser?.phone)
//     )
//   }

//   const handleToggleStatus = (employee: EmployeeItem) => {
//     if (isCurrentUser(employee)) {
//       setActiveMenuId(null)

//       Alert.alert(
//         t('Không thể thực hiện', 'Action not allowed'),
//         t(
//           'Bạn không thể khóa tài khoản đang đăng nhập.',
//           'You cannot lock the account currently in use.',
//         ),
//       )

//       return
//     }

//     const nextStatus = !employee.isActive

//     Alert.alert(
//       nextStatus
//         ? t('Mở khóa tài khoản', 'Activate account')
//         : t('Khóa tài khoản', 'Lock account'),

//       nextStatus
//         ? t(
//             `Bạn có chắc muốn mở khóa tài khoản ${employee.name}?`,
//             `Are you sure you want to activate ${employee.name}?`,
//           )
//         : t(
//             `Bạn có chắc muốn khóa tài khoản ${employee.name}?`,
//             `Are you sure you want to lock ${employee.name}?`,
//           ),

//       [
//         {
//           text: t('Hủy', 'Cancel'),
//           style: 'cancel',
//           onPress: () => setActiveMenuId(null),
//         },
//         {
//           text: nextStatus
//             ? t('Mở khóa', 'Activate')
//             : t('Khóa tài khoản', 'Lock'),
//           style: nextStatus ? 'default' : 'destructive',
//           onPress: () => {
//             toggleStatusMutation.mutate({
//               id: employee.rawId,
//               isActive: nextStatus,
//             })
//           },
//         },
//       ],
//     )
//   }

//   const roleLabel = (role: string) => {
//     const config = ROLE_CONFIG[role as EmployeeRole]

//     if (!config) return role || t('Nhân viên', 'Staff')

//     return locale === 'vi' ? config.vi : config.en
//   }

//   const renderEmployee = ({ item }: { item: EmployeeItem }) => {
//     const isSelf = isCurrentUser(item)
//     const isMenuOpen = activeMenuId === item.rawId

//     return (
//       <View style={styles.employeeCard}>
//         <View style={styles.employeeTop}>
//           <View style={styles.employeeIdentity}>
//             <View style={styles.avatar}>
//               <Text style={styles.avatarText}>{item.initials}</Text>
//             </View>

//             <View style={styles.employeeInfo}>
//               <View style={styles.nameLine}>
//                 <Text style={styles.employeeName} numberOfLines={1}>
//                   {item.name}
//                 </Text>

//                 {isSelf && (
//                   <View style={styles.youBadge}>
//                     <Text style={styles.youBadgeText}>
//                       {t('Bạn', 'You')}
//                     </Text>
//                   </View>
//                 )}
//               </View>

//               <Text style={styles.employeeId}>{item.id}</Text>
//             </View>
//           </View>

//           <Pressable
//             style={styles.moreButton}
//             onPress={() =>
//               setActiveMenuId(isMenuOpen ? null : item.rawId)
//             }
//             accessibilityRole="button"
//             accessibilityLabel={t('Thao tác nhân viên', 'Employee actions')}
//           >
//             <MoreVertical size={20} color="#64748B" />
//           </Pressable>
//         </View>

//         <View style={styles.employeeDetails}>
//           <View style={styles.detailRow}>
//             <ShieldCheck size={15} color="#64748B" />
//             <Text style={styles.detailText}>{roleLabel(item.roleKey)}</Text>
//           </View>

//           <View style={styles.detailRow}>
//             <Phone size={15} color="#64748B" />
//             <Text style={styles.detailText}>{item.phone}</Text>
//           </View>

//           <View style={styles.detailRow}>
//             <Mail size={15} color="#64748B" />
//             <Text style={styles.detailText} numberOfLines={1}>
//               {item.email}
//             </Text>
//           </View>

//           <View style={styles.detailRow}>
//             <CalendarDays size={15} color="#64748B" />
//             <Text style={styles.detailText}>
//               {formatDate(
//                 item.joined.split('/').reverse().join('-'),
//                 locale,
//               ) === '--'
//                 ? item.joined
//                 : item.joined}
//             </Text>
//           </View>
//         </View>

//         <View style={styles.employeeFooter}>
//           <View
//             style={[
//               styles.statusBadge,
//               item.isActive ? styles.activeBadge : styles.lockedBadge,
//             ]}
//           >
//             <View
//               style={[
//                 styles.statusDot,
//                 item.isActive ? styles.activeDot : styles.lockedDot,
//               ]}
//             />
//             <Text
//               style={[
//                 styles.statusText,
//                 item.isActive ? styles.activeText : styles.lockedText,
//               ]}
//             >
//               {item.isActive
//                 ? t('Đang hoạt động', 'Active')
//                 : t('Đã khóa', 'Locked')}
//             </Text>
//           </View>

//           <Text style={styles.joinedLabel}>
//             {t('Ngày tham gia', 'Joined')}
//           </Text>
//         </View>

//         {isMenuOpen && (
//           <View style={styles.actionMenu}>
//             <Pressable
//               style={styles.actionMenuItem}
//               onPress={() => openEditModal(item)}
//             >
//               <Edit2 size={16} color="#334155" />
//               <Text style={styles.actionMenuText}>
//                 {t('Chỉnh sửa', 'Edit')}
//               </Text>
//             </Pressable>

//             <Pressable
//               style={styles.actionMenuItem}
//               onPress={() => handleToggleStatus(item)}
//             >
//               {item.isActive ? (
//                 <UserX size={16} color="#DC2626" />
//               ) : (
//                 <UserCheck size={16} color="#16A34A" />
//               )}

//               <Text
//                 style={[
//                   styles.actionMenuText,
//                   item.isActive
//                     ? styles.dangerText
//                     : styles.successText,
//                 ]}
//               >
//                 {item.isActive
//                   ? t('Khóa tài khoản', 'Lock account')
//                   : t('Mở khóa tài khoản', 'Activate account')}
//               </Text>
//             </Pressable>

//             {isSelf && (
//               <Text style={styles.selfNote}>
//                 {t(
//                   'Đây là tài khoản đang đăng nhập',
//                   'Currently logged-in account',
//                 )}
//               </Text>
//             )}
//           </View>
//         )}
//       </View>
//     )
//   }

//   const renderModal = () => (
//     <Modal
//       visible={modalVisible}
//       transparent
//       animationType="slide"
//       onRequestClose={closeModal}
//     >
//       <KeyboardAvoidingView
//         style={styles.modalOverlay}
//         behavior={Platform.OS === 'ios' ? 'padding' : undefined}
//       >
//         <Pressable
//           style={styles.modalBackdrop}
//           onPress={closeModal}
//         />

//         <View style={styles.modalContainer}>
//           <View style={styles.modalHeader}>
//             <View style={styles.modalTitleContainer}>
//               <Text style={styles.modalTitle}>
//                 {editingEmployee
//                   ? t('Chỉnh sửa nhân viên', 'Edit employee')
//                   : t('Thêm nhân viên mới', 'Add new employee')}
//               </Text>

//               <Text style={styles.modalSubtitle}>
//                 {editingEmployee
//                   ? t(
//                       'Cập nhật thông tin tài khoản nhân viên',
//                       'Update employee account information',
//                     )
//                   : t(
//                       'Nhập thông tin để tạo tài khoản nhân viên',
//                       'Enter details to create an employee account',
//                     )}
//               </Text>
//             </View>

//             <Pressable
//               style={styles.closeButton}
//               onPress={closeModal}
//               disabled={isSubmitting}
//             >
//               <X size={21} color="#64748B" />
//             </Pressable>
//           </View>

//           <ScrollView
//             style={styles.modalScroll}
//             contentContainerStyle={styles.modalContent}
//             keyboardShouldPersistTaps="handled"
//             showsVerticalScrollIndicator={false}
//           >
//             <Text style={styles.inputLabel}>
//               {t('Họ và tên', 'Full name')} *
//             </Text>
//             <TextInput
//               style={styles.input}
//               value={formData.fullName}
//               onChangeText={(value) => updateFormField('fullName', value)}
//               placeholder={t('Nhập họ và tên', 'Enter full name')}
//               placeholderTextColor="#94A3B8"
//               autoCapitalize="words"
//             />

//             <Text style={styles.inputLabel}>
//               {t('Số điện thoại', 'Phone number')} *
//             </Text>
//             <TextInput
//               style={styles.input}
//               value={formData.phone}
//               onChangeText={(value) => updateFormField('phone', value)}
//               placeholder={t('Nhập số điện thoại', 'Enter phone number')}
//               placeholderTextColor="#94A3B8"
//               keyboardType="phone-pad"
//             />

//             <Text style={styles.inputLabel}>
//               {t('Email', 'Email')}
//             </Text>
//             <TextInput
//               style={styles.input}
//               value={formData.email}
//               onChangeText={(value) => updateFormField('email', value)}
//               placeholder={t('Nhập email (không bắt buộc)', 'Enter email (optional)')}
//               placeholderTextColor="#94A3B8"
//               keyboardType="email-address"
//               autoCapitalize="none"
//             />

//             <Text style={styles.inputLabel}>
//               {editingEmployee
//                 ? t('Mật khẩu mới (không bắt buộc)', 'New password (optional)')
//                 : t('Mật khẩu ban đầu', 'Initial password')} 
//               {!editingEmployee && ' *'}
//             </Text>

//             <View style={styles.passwordContainer}>
//               <TextInput
//                 style={styles.passwordInput}
//                 value={formData.password}
//                 onChangeText={(value) => updateFormField('password', value)}
//                 placeholder={
//                   editingEmployee
//                     ? t('Để trống nếu không đổi', 'Leave blank to keep unchanged')
//                     : t('Nhập mật khẩu', 'Enter password')
//                 }
//                 placeholderTextColor="#94A3B8"
//                 secureTextEntry={!showPassword}
//                 autoCapitalize="none"
//               />

//               <Pressable
//                 style={styles.passwordToggle}
//                 onPress={() => setShowPassword((value) => !value)}
//               >
//                 <Text style={styles.passwordToggleText}>
//                   {showPassword
//                     ? t('Ẩn', 'Hide')
//                     : t('Hiện', 'Show')}
//                 </Text>
//               </Pressable>
//             </View>

//             <Text style={styles.helperText}>
//               {t(
//                 'Mật khẩu cần có ít nhất 8 ký tự.',
//                 'Password must contain at least 8 characters.',
//               )}
//             </Text>

//             <Text style={styles.inputLabel}>
//               {t('Vai trò', 'Role')} *
//             </Text>

//             <View style={styles.roleOptions}>
//               {ROLE_OPTIONS.map((role) => {
//                 const selected = formData.role === role

//                 return (
//                   <Pressable
//                     key={role}
//                     style={[
//                       styles.roleOption,
//                       selected && styles.roleOptionSelected,
//                     ]}
//                     onPress={() => updateFormField('role', role)}
//                   >
//                     <View
//                       style={[
//                         styles.radioOuter,
//                         selected && styles.radioOuterSelected,
//                       ]}
//                     >
//                       {selected && <View style={styles.radioInner} />}
//                     </View>

//                     <Text
//                       style={[
//                         styles.roleOptionText,
//                         selected && styles.roleOptionTextSelected,
//                       ]}
//                     >
//                       {roleLabel(role)}
//                     </Text>
//                   </Pressable>
//                 )
//               })}
//             </View>

//             {formError ? (
//               <View style={styles.formError}>
//                 <AlertCircle size={16} color="#DC2626" />
//                 <Text style={styles.formErrorText}>{formError}</Text>
//               </View>
//             ) : null}

//             <View style={styles.modalActions}>
//               <Pressable
//                 style={styles.cancelButton}
//                 onPress={closeModal}
//                 disabled={isSubmitting}
//               >
//                 <Text style={styles.cancelButtonText}>
//                   {t('Hủy', 'Cancel')}
//                 </Text>
//               </Pressable>

//               <Pressable
//                 style={[
//                   styles.submitButton,
//                   isSubmitting && styles.disabledButton,
//                 ]}
//                 onPress={handleSubmit}
//                 disabled={isSubmitting}
//               >
//                 {isSubmitting ? (
//                   <ActivityIndicator size="small" color="#FFFFFF" />
//                 ) : (
//                   <>
//                     <CheckCircle2 size={17} color="#FFFFFF" />
//                     <Text style={styles.submitButtonText}>
//                       {editingEmployee
//                         ? t('Lưu thay đổi', 'Save changes')
//                         : t('Tạo nhân viên', 'Create employee')}
//                     </Text>
//                   </>
//                 )}
//               </Pressable>
//             </View>
//           </ScrollView>
//         </View>
//       </KeyboardAvoidingView>
//     </Modal>
//   )

//   if (employeesQuery.isLoading && !employeesQuery.data) {
//     return (
//       <View style={styles.centerState}>
//         <ActivityIndicator size="large" color="#2563EB" />
//         <Text style={styles.stateText}>
//           {t('Đang tải danh sách nhân viên...', 'Loading employees...')}
//         </Text>
//       </View>
//     )
//   }

//   if (employeesQuery.isError && !employeesQuery.data) {
//     return (
//       <View style={styles.centerState}>
//         <AlertCircle size={42} color="#DC2626" />

//         <Text style={styles.errorTitle}>
//           {t('Không thể tải dữ liệu', 'Unable to load data')}
//         </Text>

//         <Text style={styles.stateText}>
//           {getErrorMessage(
//             employeesQuery.error,
//             t(
//               'Đã xảy ra lỗi khi tải danh sách nhân viên.',
//               'An error occurred while loading employees.',
//             ),
//           )}
//         </Text>

//         <Pressable
//           style={styles.retryButton}
//           onPress={() => employeesQuery.refetch()}
//         >
//           <RefreshCw size={16} color="#FFFFFF" />
//           <Text style={styles.retryButtonText}>
//             {t('Thử lại', 'Try again')}
//           </Text>
//         </Pressable>
//       </View>
//     )
//   }

//   return (
//     <View style={styles.container}>
//       <FlatList
//         data={filteredEmployees}
//         keyExtractor={(item) => item.rawId}
//         renderItem={renderEmployee}
//         contentContainerStyle={styles.listContent}
//         showsVerticalScrollIndicator={false}
//         keyboardShouldPersistTaps="handled"
//         refreshControl={
//           <RefreshControl
//             refreshing={employeesQuery.isFetching}
//             onRefresh={async () => {
//                 await employeesQuery.refetch()
//               }}
//             tintColor="#2563EB"
//           />
//         }
//         ListHeaderComponent={
//           <View>
//             <View style={styles.pageHeader}>
//               <View style={styles.pageTitleRow}>
//                 <View style={styles.pageIcon}>
//                   <Users size={23} color="#2563EB" />
//                 </View>

//                 <View style={styles.pageTitleContainer}>
//                   <Text style={styles.pageTitle}>
//                     {t('Quản lý nhân viên', 'Employee management')}
//                   </Text>

//                   <Text style={styles.pageSubtitle}>
//                     {t(
//                       'Quản lý tài khoản và thông tin nhân sự nhà hàng',
//                       'Manage restaurant staff accounts and information',
//                     )}
//                   </Text>
//                 </View>
//               </View>

//               <View style={styles.headerActions}>
//                 <Pressable
//                   style={styles.refreshButton}
//                   onPress={() => employeesQuery.refetch()}
//                   disabled={employeesQuery.isFetching}
//                 >
//                   <RefreshCw
//                     size={17}
//                     color="#475569"
//                   />
//                 </Pressable>

//                 <Pressable
//                   style={styles.addButton}
//                   onPress={openCreateModal}
//                 >
//                   <Plus size={18} color="#FFFFFF" />
//                   <Text style={styles.addButtonText}>
//                     {t('Thêm nhân viên', 'Add employee')}
//                   </Text>
//                 </Pressable>
//               </View>
//             </View>

//             <View style={styles.summaryCard}>
//               <View style={styles.summaryIcon}>
//                 <Users size={21} color="#2563EB" />
//               </View>

//               <View style={styles.summaryInfo}>
//                 <Text style={styles.summaryLabel}>
//                   {t('Tổng nhân viên', 'Total employees')}
//                 </Text>
//                 <Text style={styles.summaryValue}>
//                   {employees.length}
//                 </Text>
//               </View>

//               <View style={styles.summaryDivider} />

//               <View style={styles.summaryInfo}>
//                 <Text style={styles.summaryLabel}>
//                   {t('Đang hoạt động', 'Active')}
//                 </Text>
//                 <Text style={[styles.summaryValue, styles.activeSummary]}>
//                   {employees.filter((employee) => employee.isActive).length}
//                 </Text>
//               </View>

//               <View style={styles.summaryDivider} />

//               <View style={styles.summaryInfo}>
//                 <Text style={styles.summaryLabel}>
//                   {t('Đã khóa', 'Locked')}
//                 </Text>
//                 <Text style={[styles.summaryValue, styles.lockedSummary]}>
//                   {employees.filter((employee) => !employee.isActive).length}
//                 </Text>
//               </View>
//             </View>

//             <View style={styles.searchContainer}>
//               <Search size={19} color="#94A3B8" />

//               <TextInput
//                 style={styles.searchInput}
//                 value={searchTerm}
//                 onChangeText={setSearchTerm}
//                 placeholder={t(
//                   'Tìm tên, email, số điện thoại hoặc mã nhân viên...',
//                   'Search name, email, phone or employee ID...',
//                 )}
//                 placeholderTextColor="#94A3B8"
//                 returnKeyType="search"
//                 autoCapitalize="none"
//               />

//               {searchTerm.length > 0 && (
//                 <Pressable onPress={() => setSearchTerm('')}>
//                   <X size={18} color="#64748B" />
//                 </Pressable>
//               )}
//             </View>

//             <Text style={styles.sectionLabel}>
//               {t('Lọc theo vai trò', 'Filter by role')}
//             </Text>

//             <ScrollView
//               horizontal
//               showsHorizontalScrollIndicator={false}
//               contentContainerStyle={styles.roleTabs}
//             >
//               {ROLE_TABS.map((tab) => {
//                 const selected = selectedRoleKey === tab.key

//                 return (
//                   <Pressable
//                     key={tab.key}
//                     style={[
//                       styles.roleTab,
//                       selected && styles.roleTabSelected,
//                     ]}
//                     onPress={() => setSelectedRoleKey(tab.key)}
//                   >
//                     <Text
//                       style={[
//                         styles.roleTabText,
//                         selected && styles.roleTabTextSelected,
//                       ]}
//                     >
//                       {locale === 'vi' ? tab.vi : tab.en}
//                     </Text>
//                   </Pressable>
//                 )
//               })}
//             </ScrollView>

//             <View style={styles.resultsHeader}>
//               <Text style={styles.resultsTitle}>
//                 {t('Danh sách nhân viên', 'Employee list')}
//               </Text>

//               <Text style={styles.resultsCount}>
//                 {filteredEmployees.length}{' '}
//                 {t('nhân viên', 'employees')}
//               </Text>
//             </View>
//           </View>
//         }
//         ListEmptyComponent={
//           <View style={styles.emptyState}>
//             <Users size={42} color="#CBD5E1" />

//             <Text style={styles.emptyTitle}>
//               {t('Không tìm thấy nhân viên', 'No employees found')}
//             </Text>

//             <Text style={styles.emptyDescription}>
//               {t(
//                 'Thử thay đổi từ khóa tìm kiếm hoặc bộ lọc vai trò.',
//                 'Try changing your search term or role filter.',
//               )}
//             </Text>
//           </View>
//         }
//         ListFooterComponent={
//           <View style={styles.listFooter}>
//             <Text style={styles.footerText}>
//               {t(
//                 'Dữ liệu được đồng bộ với hệ thống ROMS',
//                 'Data synchronized with ROMS',
//               )}
//             </Text>
//           </View>
//         }
//       />

//       {renderModal()}

//       {toast && (
//         <View
//           style={[
//             styles.toast,
//             toast.type === 'success'
//               ? styles.successToast
//               : styles.errorToast,
//           ]}
//         >
//           {toast.type === 'success' ? (
//             <CheckCircle2 size={19} color="#15803D" />
//           ) : (
//             <AlertCircle size={19} color="#DC2626" />
//           )}

//           <Text style={styles.toastText}>{toast.message}</Text>

//           <Pressable onPress={() => setToast(null)}>
//             <X size={17} color="#64748B" />
//           </Pressable>
//         </View>
//       )}
//     </View>
//   )
// }

// const styles = StyleSheet.create({
//   container: {
//     flex: 1,
//     backgroundColor: '#F8FAFC',
//   },
//   listContent: {
//     padding: 16,
//     paddingBottom: 36,
//   },
//   centerState: {
//     flex: 1,
//     alignItems: 'center',
//     justifyContent: 'center',
//     backgroundColor: '#F8FAFC',
//     padding: 28,
//   },
//   stateText: {
//     color: '#64748B',
//     fontSize: 14,
//     textAlign: 'center',
//     marginTop: 12,
//     lineHeight: 21,
//   },
//   errorTitle: {
//     fontSize: 18,
//     fontWeight: '700',
//     color: '#0F172A',
//     marginTop: 16,
//   },
//   retryButton: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     gap: 8,
//     backgroundColor: '#2563EB',
//     paddingHorizontal: 18,
//     paddingVertical: 12,
//     borderRadius: 10,
//     marginTop: 20,
//   },
//   retryButtonText: {
//     color: '#FFFFFF',
//     fontWeight: '600',
//   },
//   pageHeader: {
//     marginBottom: 18,
//   },
//   pageTitleRow: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     gap: 12,
//   },
//   pageIcon: {
//     width: 46,
//     height: 46,
//     borderRadius: 13,
//     backgroundColor: '#DBEAFE',
//     alignItems: 'center',
//     justifyContent: 'center',
//   },
//   pageTitleContainer: {
//     flex: 1,
//   },
//   pageTitle: {
//     fontSize: 21,
//     fontWeight: '700',
//     color: '#0F172A',
//   },
//   pageSubtitle: {
//     fontSize: 12,
//     color: '#64748B',
//     marginTop: 4,
//     lineHeight: 18,
//   },
//   headerActions: {
//     flexDirection: 'row',
//     gap: 10,
//     marginTop: 16,
//   },
//   refreshButton: {
//     width: 44,
//     height: 44,
//     borderRadius: 10,
//     backgroundColor: '#FFFFFF',
//     borderWidth: 1,
//     borderColor: '#E2E8F0',
//     alignItems: 'center',
//     justifyContent: 'center',
//   },
//   addButton: {
//     flex: 1,
//     height: 44,
//     borderRadius: 10,
//     backgroundColor: '#2563EB',
//     flexDirection: 'row',
//     alignItems: 'center',
//     justifyContent: 'center',
//     gap: 8,
//   },
//   addButtonText: {
//     color: '#FFFFFF',
//     fontSize: 14,
//     fontWeight: '600',
//   },
//   summaryCard: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     backgroundColor: '#FFFFFF',
//     borderRadius: 14,
//     borderWidth: 1,
//     borderColor: '#E2E8F0',
//     padding: 14,
//     marginBottom: 16,
//   },
//   summaryIcon: {
//     width: 40,
//     height: 40,
//     borderRadius: 11,
//     backgroundColor: '#EFF6FF',
//     alignItems: 'center',
//     justifyContent: 'center',
//     marginRight: 12,
//   },
//   summaryInfo: {
//     flex: 1,
//   },
//   summaryLabel: {
//     color: '#64748B',
//     fontSize: 10,
//     marginBottom: 5,
//   },
//   summaryValue: {
//     color: '#0F172A',
//     fontSize: 20,
//     fontWeight: '700',
//   },
//   activeSummary: {
//     color: '#15803D',
//   },
//   lockedSummary: {
//     color: '#DC2626',
//   },
//   summaryDivider: {
//     width: 1,
//     height: 34,
//     backgroundColor: '#E2E8F0',
//     marginHorizontal: 8,
//   },
//   searchContainer: {
//     height: 48,
//     flexDirection: 'row',
//     alignItems: 'center',
//     backgroundColor: '#FFFFFF',
//     borderRadius: 11,
//     borderWidth: 1,
//     borderColor: '#E2E8F0',
//     paddingHorizontal: 13,
//     gap: 10,
//   },
//   searchInput: {
//     flex: 1,
//     fontSize: 13,
//     color: '#0F172A',
//     paddingVertical: 0,
//   },
//   sectionLabel: {
//     fontSize: 13,
//     fontWeight: '600',
//     color: '#334155',
//     marginTop: 20,
//     marginBottom: 10,
//   },
//   roleTabs: {
//     gap: 8,
//     paddingBottom: 4,
//   },
//   roleTab: {
//     paddingHorizontal: 14,
//     paddingVertical: 9,
//     borderRadius: 20,
//     backgroundColor: '#FFFFFF',
//     borderWidth: 1,
//     borderColor: '#E2E8F0',
//   },
//   roleTabSelected: {
//     backgroundColor: '#2563EB',
//     borderColor: '#2563EB',
//   },
//   roleTabText: {
//     color: '#475569',
//     fontSize: 12,
//     fontWeight: '500',
//   },
//   roleTabTextSelected: {
//     color: '#FFFFFF',
//     fontWeight: '600',
//   },
//   resultsHeader: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     justifyContent: 'space-between',
//     marginTop: 22,
//     marginBottom: 12,
//   },
//   resultsTitle: {
//     color: '#0F172A',
//     fontSize: 16,
//     fontWeight: '700',
//   },
//   resultsCount: {
//     color: '#64748B',
//     fontSize: 12,
//   },
//   employeeCard: {
//     backgroundColor: '#FFFFFF',
//     borderRadius: 13,
//     borderWidth: 1,
//     borderColor: '#E2E8F0',
//     padding: 14,
//     marginBottom: 12,
//   },
//   employeeTop: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     justifyContent: 'space-between',
//   },
//   employeeIdentity: {
//     flex: 1,
//     flexDirection: 'row',
//     alignItems: 'center',
//     gap: 11,
//   },
//   avatar: {
//     width: 43,
//     height: 43,
//     borderRadius: 22,
//     backgroundColor: '#DBEAFE',
//     alignItems: 'center',
//     justifyContent: 'center',
//   },
//   avatarText: {
//     color: '#1D4ED8',
//     fontSize: 14,
//     fontWeight: '700',
//   },
//   employeeInfo: {
//     flex: 1,
//   },
//   nameLine: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     gap: 6,
//   },
//   employeeName: {
//     color: '#0F172A',
//     fontSize: 14,
//     fontWeight: '700',
//     flexShrink: 1,
//   },
//   employeeId: {
//     color: '#94A3B8',
//     fontSize: 11,
//     marginTop: 4,
//   },
//   youBadge: {
//     backgroundColor: '#EFF6FF',
//     paddingHorizontal: 6,
//     paddingVertical: 2,
//     borderRadius: 5,
//   },
//   youBadgeText: {
//     color: '#2563EB',
//     fontSize: 9,
//     fontWeight: '700',
//   },
//   moreButton: {
//     width: 36,
//     height: 36,
//     borderRadius: 9,
//     alignItems: 'center',
//     justifyContent: 'center',
//   },
//   employeeDetails: {
//     borderTopWidth: 1,
//     borderTopColor: '#F1F5F9',
//     marginTop: 13,
//     paddingTop: 12,
//     gap: 9,
//   },
//   detailRow: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     gap: 9,
//   },
//   detailText: {
//     color: '#475569',
//     fontSize: 12,
//     flex: 1,
//   },
//   employeeFooter: {
//     borderTopWidth: 1,
//     borderTopColor: '#F1F5F9',
//     marginTop: 13,
//     paddingTop: 12,
//     flexDirection: 'row',
//     justifyContent: 'space-between',
//     alignItems: 'center',
//   },
//   statusBadge: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     gap: 6,
//     paddingHorizontal: 9,
//     paddingVertical: 6,
//     borderRadius: 20,
//   },
//   activeBadge: {
//     backgroundColor: '#F0FDF4',
//   },
//   lockedBadge: {
//     backgroundColor: '#FEF2F2',
//   },
//   statusDot: {
//     width: 7,
//     height: 7,
//     borderRadius: 4,
//   },
//   activeDot: {
//     backgroundColor: '#16A34A',
//   },
//   lockedDot: {
//     backgroundColor: '#DC2626',
//   },
//   statusText: {
//     fontSize: 11,
//     fontWeight: '600',
//   },
//   activeText: {
//     color: '#15803D',
//   },
//   lockedText: {
//     color: '#DC2626',
//   },
//   joinedLabel: {
//     color: '#94A3B8',
//     fontSize: 10,
//   },
//   actionMenu: {
//     marginTop: 12,
//     padding: 8,
//     borderRadius: 10,
//     backgroundColor: '#F8FAFC',
//     borderWidth: 1,
//     borderColor: '#E2E8F0',
//     gap: 4,
//   },
//   actionMenuItem: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     gap: 10,
//     paddingVertical: 10,
//     paddingHorizontal: 8,
//   },
//   actionMenuText: {
//     color: '#334155',
//     fontSize: 13,
//     fontWeight: '500',
//   },
//   dangerText: {
//     color: '#DC2626',
//   },
//   successText: {
//     color: '#15803D',
//   },
//   selfNote: {
//     color: '#64748B',
//     fontSize: 11,
//     paddingHorizontal: 8,
//     paddingBottom: 6,
//   },
//   emptyState: {
//     alignItems: 'center',
//     justifyContent: 'center',
//     paddingVertical: 48,
//     paddingHorizontal: 24,
//   },
//   emptyTitle: {
//     color: '#334155',
//     fontSize: 15,
//     fontWeight: '700',
//     marginTop: 14,
//   },
//   emptyDescription: {
//     color: '#94A3B8',
//     fontSize: 12,
//     textAlign: 'center',
//     lineHeight: 19,
//     marginTop: 7,
//   },
//   listFooter: {
//     alignItems: 'center',
//     paddingVertical: 20,
//   },
//   footerText: {
//     color: '#94A3B8',
//     fontSize: 11,
//   },
//   modalOverlay: {
//     flex: 1,
//     justifyContent: 'flex-end',
//   },
//   modalBackdrop: {
//     ...StyleSheet.absoluteFill,
//     backgroundColor: 'rgba(15, 23, 42, 0.45)',
//   },
//   modalContainer: {
//     maxHeight: '92%',
//     backgroundColor: '#FFFFFF',
//     borderTopLeftRadius: 22,
//     borderTopRightRadius: 22,
//     overflow: 'hidden',
//   },
//   modalHeader: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     justifyContent: 'space-between',
//     padding: 18,
//     borderBottomWidth: 1,
//     borderBottomColor: '#E2E8F0',
//   },
//   modalTitleContainer: {
//     flex: 1,
//     paddingRight: 12,
//   },
//   modalTitle: {
//     color: '#0F172A',
//     fontSize: 18,
//     fontWeight: '700',
//   },
//   modalSubtitle: {
//     color: '#64748B',
//     fontSize: 11,
//     marginTop: 5,
//     lineHeight: 17,
//   },
//   closeButton: {
//     width: 34,
//     height: 34,
//     borderRadius: 9,
//     backgroundColor: '#F1F5F9',
//     alignItems: 'center',
//     justifyContent: 'center',
//   },
//   modalScroll: {
//     flexGrow: 0,
//   },
//   modalContent: {
//     padding: 18,
//     paddingBottom: 32,
//   },
//   inputLabel: {
//     color: '#334155',
//     fontSize: 12,
//     fontWeight: '600',
//     marginBottom: 7,
//     marginTop: 14,
//   },
//   input: {
//     height: 46,
//     borderRadius: 9,
//     borderWidth: 1,
//     borderColor: '#CBD5E1',
//     paddingHorizontal: 12,
//     color: '#0F172A',
//     fontSize: 13,
//     backgroundColor: '#FFFFFF',
//   },
//   passwordContainer: {
//     height: 46,
//     flexDirection: 'row',
//     alignItems: 'center',
//     borderRadius: 9,
//     borderWidth: 1,
//     borderColor: '#CBD5E1',
//     paddingLeft: 12,
//   },
//   passwordInput: {
//     flex: 1,
//     color: '#0F172A',
//     fontSize: 13,
//   },
//   passwordToggle: {
//     paddingHorizontal: 12,
//     paddingVertical: 10,
//   },
//   passwordToggleText: {
//     color: '#2563EB',
//     fontSize: 12,
//     fontWeight: '600',
//   },
//   helperText: {
//     color: '#94A3B8',
//     fontSize: 10,
//     marginTop: 6,
//   },
//   roleOptions: {
//     borderWidth: 1,
//     borderColor: '#E2E8F0',
//     borderRadius: 10,
//     overflow: 'hidden',
//   },
//   roleOption: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     gap: 10,
//     paddingHorizontal: 12,
//     paddingVertical: 13,
//     borderBottomWidth: 1,
//     borderBottomColor: '#F1F5F9',
//   },
//   roleOptionSelected: {
//     backgroundColor: '#EFF6FF',
//   },
//   radioOuter: {
//     width: 18,
//     height: 18,
//     borderRadius: 9,
//     borderWidth: 1.5,
//     borderColor: '#94A3B8',
//     alignItems: 'center',
//     justifyContent: 'center',
//   },
//   radioOuterSelected: {
//     borderColor: '#2563EB',
//   },
//   radioInner: {
//     width: 9,
//     height: 9,
//     borderRadius: 5,
//     backgroundColor: '#2563EB',
//   },
//   roleOptionText: {
//     color: '#475569',
//     fontSize: 13,
//   },
//   roleOptionTextSelected: {
//     color: '#1D4ED8',
//     fontWeight: '600',
//   },
//   formError: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     gap: 8,
//     backgroundColor: '#FEF2F2',
//     padding: 11,
//     borderRadius: 8,
//     marginTop: 16,
//   },
//   formErrorText: {
//     color: '#B91C1C',
//     fontSize: 11,
//     flex: 1,
//     lineHeight: 17,
//   },
//   modalActions: {
//     flexDirection: 'row',
//     gap: 10,
//     marginTop: 22,
//   },
//   cancelButton: {
//     flex: 1,
//     height: 46,
//     borderRadius: 9,
//     backgroundColor: '#F1F5F9',
//     alignItems: 'center',
//     justifyContent: 'center',
//   },
//   cancelButtonText: {
//     color: '#475569',
//     fontSize: 13,
//     fontWeight: '600',
//   },
//   submitButton: {
//     flex: 1.5,
//     height: 46,
//     borderRadius: 9,
//     backgroundColor: '#2563EB',
//     flexDirection: 'row',
//     alignItems: 'center',
//     justifyContent: 'center',
//     gap: 8,
//   },
//   submitButtonText: {
//     color: '#FFFFFF',
//     fontSize: 13,
//     fontWeight: '600',
//   },
//   disabledButton: {
//     opacity: 0.6,
//   },
//   toast: {
//     position: 'absolute',
//     left: 16,
//     right: 16,
//     bottom: 20,
//     flexDirection: 'row',
//     alignItems: 'center',
//     gap: 10,
//     paddingHorizontal: 14,
//     paddingVertical: 13,
//     borderRadius: 11,
//     borderWidth: 1,
//     elevation: 5,
//     shadowColor: '#000000',
//     shadowOffset: { width: 0, height: 2 },
//     shadowOpacity: 0.12,
//     shadowRadius: 5,
//   },
//   successToast: {
//     backgroundColor: '#F0FDF4',
//     borderColor: '#BBF7D0',
//   },
//   errorToast: {
//     backgroundColor: '#FEF2F2',
//     borderColor: '#FECACA',
//   },
//   toastText: {
//     flex: 1,
//     color: '#334155',
//     fontSize: 12,
//     lineHeight: 18,
//   },
// })
import React, { useMemo, useState, useEffect } from 'react'
import {
  ActivityIndicator,
  Alert,
  FlatList,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  useWindowDimensions,
} from 'react-native'
import {
  AlertCircle,
  CalendarDays,
  CheckCircle2,
  Edit2,
  Mail,
  MoreVertical,
  Phone,
  Plus,
  RefreshCw,
  Search,
  ShieldCheck,
  UserCheck,
  UserX,
  Users,
  X,
} from 'lucide-react-native'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

import { usersService } from '@/services/modules/usersService'
import type {
  CreateUserPayload,
  UpdateUserPayload,
} from '@/services/modules/usersService'
import { UserRole } from '@/constants/roles'
import type { User } from '@/types/user.types'
import { useAuth } from '@/hooks/useAuth'
import { useManagerLocale } from '@/contexts/ManagerLocaleContext'
import ManagerLayout from '@/components/manager/ManagerLayout'

type EmployeeRole = keyof typeof ROLE_CONFIG

type EmployeeItem = {
  id: string
  rawId: string
  name: string
  email: string
  role: string
  roleKey: string
  status: string
  isActive: boolean
  phone: string
  joined: string
  initials: string
}

type EmployeeForm = {
  fullName: string
  phone: string
  email: string
  password: string
  role: EmployeeRole
}

type ToastType = 'success' | 'error'

type ToastState = {
  message: string
  type: ToastType
} | null

const ROLE_CONFIG = {
  [UserRole.ADMIN]: {
    vi: 'Quản trị viên',
    en: 'Administrator',
  },
  [UserRole.MANAGER]: {
    vi: 'Quản lý',
    en: 'Manager',
  },
  [UserRole.CHEF]: {
    vi: 'Đầu bếp',
    en: 'Chef',
  },
  [UserRole.WAITER]: {
    vi: 'Phục vụ',
    en: 'Waiter',
  },
  [UserRole.CASHIER]: {
    vi: 'Thu ngân',
    en: 'Cashier',
  },
} satisfies Record<string, { vi: string; en: string }>

const ROLE_OPTIONS: EmployeeRole[] = [
  UserRole.WAITER,
  UserRole.CHEF,
  UserRole.CASHIER,
  UserRole.MANAGER,
  UserRole.ADMIN,
]

const ROLE_TABS = [
  { key: 'ALL', vi: 'Tất cả', en: 'All' },
  { key: UserRole.MANAGER, vi: 'Quản lý', en: 'Managers' },
  { key: UserRole.CHEF, vi: 'Đầu bếp', en: 'Chefs' },
  { key: UserRole.WAITER, vi: 'Phục vụ', en: 'Waiters' },
  { key: UserRole.CASHIER, vi: 'Thu ngân', en: 'Cashiers' },
  { key: UserRole.ADMIN, vi: 'Quản trị', en: 'Admins' },
]

const EMPTY_FORM: EmployeeForm = {
  fullName: '',
  phone: '',
  email: '',
  password: '',
  role: UserRole.WAITER,
}

function getInitials(name: string) {
  const words = name.trim().split(/\s+/).filter(Boolean)

  if (words.length === 0) return 'NV'

  return words
    .slice(-2)
    .map((word) => word.charAt(0).toUpperCase())
    .join('')
}

function formatDate(dateString?: string, locale: 'vi' | 'en' = 'vi') {
  if (!dateString) return '--'

  const date = new Date(dateString)

  if (Number.isNaN(date.getTime())) return '--'

  return date.toLocaleDateString(locale === 'vi' ? 'vi-VN' : 'en-GB', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  })
}

function getErrorMessage(error: unknown, fallback: string) {
  const response = (
    error as {
      response?: {
        data?: {
          message?: string | string[]
        }
      }
    }
  )?.response?.data?.message

  if (Array.isArray(response)) return response.join(', ')
  if (typeof response === 'string') return response

  return fallback
}

function normalizeRole(role: unknown): string {
  if (role && typeof role === 'object' && 'name' in role) {
    return String((role as { name?: string }).name ?? '')
  }

  return String(role ?? '')
}

function transformEmployees(users: User[]): EmployeeItem[] {
  return users.map((user, index) => {
    const rawUser = user as User & {
      role: string | { name?: string }
    }

    const roleKey = normalizeRole(rawUser.role)
    const name = user.fullName || user.name || 'Unnamed Staff'

    return {
      id: `NV${String(index + 1).padStart(3, '0')}`,
      rawId: user.id,
      name,
      email: user.email || `${user.phone || 'nv'}@roms.vn`,
      role: roleKey,
      roleKey,
      status: user.isActive ? 'Active' : 'Locked',
      isActive: Boolean(user.isActive),
      phone: user.phone || '---',
      joined: formatDate(user.createdAt, 'vi'),
      initials: getInitials(name),
    }
  })
}

export default function EmployeesScreen() {
  const { width } = useWindowDimensions()
  const isWideScreen = width >= 900
  const isDesktop = width >= 1100
  const queryClient = useQueryClient()
  const { user: currentUser } = useAuth()
  const { t, locale } = useManagerLocale()

  const [selectedRoleKey, setSelectedRoleKey] = useState('ALL')
  const [searchTerm, setSearchTerm] = useState('')
  const [activeMenuId, setActiveMenuId] = useState<string | null>(null)

  const [modalVisible, setModalVisible] = useState(false)
  const [editingEmployee, setEditingEmployee] =
    useState<EmployeeItem | null>(null)

  const [formData, setFormData] = useState<EmployeeForm>(EMPTY_FORM)
  const [formError, setFormError] = useState('')
  const [toast, setToast] = useState<ToastState>(null)

  const [showPassword, setShowPassword] = useState(false)

  const employeesQuery = useQuery({
    queryKey: ['employees'],
    queryFn: usersService.getEmployees,
  })

  const employees = useMemo(
    () => transformEmployees(employeesQuery.data ?? []),
    [employeesQuery.data],
  )

  const showToast = (message: string, type: ToastType = 'success') => {
    setToast({ message, type })
  }

  useEffect(() => {
    if (!toast) return

    const timer = setTimeout(() => {
      setToast(null)
    }, 3500)

    return () => clearTimeout(timer)
  }, [toast])

  const createMutation = useMutation({
    mutationFn: (payload: CreateUserPayload) => usersService.create(payload),

    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['employees'] })

      setModalVisible(false)
      setFormData(EMPTY_FORM)
      setFormError('')
      setEditingEmployee(null)

      showToast(t('Thêm nhân viên thành công', 'Employee created successfully'))
    },

    onError: (error) => {
      showToast(
        getErrorMessage(
          error,
          t('Không thể thêm nhân viên', 'Unable to create employee'),
        ),
        'error',
      )
    },
  })

  const updateMutation = useMutation({
    mutationFn: ({
      id,
      payload,
    }: {
      id: string
      payload: UpdateUserPayload
    }) => usersService.update(id, payload),

    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['employees'] })

      setModalVisible(false)
      setFormData(EMPTY_FORM)
      setFormError('')
      setEditingEmployee(null)

      showToast(t('Cập nhật nhân viên thành công', 'Employee updated successfully'))
    },

    onError: (error) => {
      showToast(
        getErrorMessage(
          error,
          t('Không thể cập nhật nhân viên', 'Unable to update employee'),
        ),
        'error',
      )
    },
  })

  const toggleStatusMutation = useMutation({
    mutationFn: ({
      id,
      isActive,
    }: {
      id: string
      isActive: boolean
    }) => usersService.update(id, { isActive }),

    onSuccess: async (_, variables) => {
      await queryClient.invalidateQueries({ queryKey: ['employees'] })

      setActiveMenuId(null)

      showToast(
        variables.isActive
          ? t('Đã mở khóa tài khoản', 'Account activated')
          : t('Đã khóa tài khoản', 'Account locked'),
      )
    },

    onError: (error) => {
      setActiveMenuId(null)

      showToast(
        getErrorMessage(
          error,
          t('Không thể thay đổi trạng thái tài khoản', 'Unable to change account status'),
        ),
        'error',
      )
    },
  })

  const filteredEmployees = useMemo(() => {
    const keyword = searchTerm.trim().toLowerCase()

    return employees.filter((employee) => {
      let matchesRole = true

      if (selectedRoleKey !== 'ALL') {
        if (selectedRoleKey === UserRole.MANAGER) {
          matchesRole =
            employee.roleKey === UserRole.MANAGER ||
            employee.roleKey === UserRole.ADMIN
        } else {
          matchesRole = employee.roleKey === selectedRoleKey
        }
      }

      const matchesSearch =
        !keyword ||
        employee.name.toLowerCase().includes(keyword) ||
        employee.email.toLowerCase().includes(keyword) ||
        employee.phone.toLowerCase().includes(keyword) ||
        employee.id.toLowerCase().includes(keyword)

      return matchesRole && matchesSearch
    })
  }, [employees, selectedRoleKey, searchTerm])

  const isSubmitting =
    createMutation.isPending || updateMutation.isPending

  const openCreateModal = () => {
    setEditingEmployee(null)
    setFormData(EMPTY_FORM)
    setFormError('')
    setShowPassword(false)
    setModalVisible(true)
  }

  const openEditModal = (employee: EmployeeItem) => {
    setEditingEmployee(employee)

    setFormData({
      fullName: employee.name,
      phone: employee.phone === '---' ? '' : employee.phone,
      email: employee.email.endsWith('@roms.vn')
        ? ''
        : employee.email,
      password: '',
      role: ROLE_OPTIONS.includes(employee.roleKey as EmployeeRole)
        ? (employee.roleKey as EmployeeRole)
        : UserRole.WAITER,
    })

    setFormError('')
    setShowPassword(false)
    setActiveMenuId(null)
    setModalVisible(true)
  }

  const closeModal = () => {
    if (isSubmitting) return

    setModalVisible(false)
    setEditingEmployee(null)
    setFormData(EMPTY_FORM)
    setFormError('')
  }

  const updateFormField = <K extends keyof EmployeeForm>(
    field: K,
    value: EmployeeForm[K],
  ) => {
    setFormData((current) => ({
      ...current,
      [field]: value,
    }))
  }

  const handleSubmit = () => {
    const fullName = formData.fullName.trim()
    const phone = formData.phone.trim()
    const email = formData.email.trim()
    const password = formData.password

    if (!fullName) {
      setFormError(t('Vui lòng nhập họ và tên', 'Please enter full name'))
      return
    }

    if (!phone) {
      setFormError(t('Vui lòng nhập số điện thoại', 'Please enter phone number'))
      return
    }

    if (!editingEmployee && password.length < 8) {
      setFormError(
        t(
          'Mật khẩu phải có ít nhất 8 ký tự',
          'Password must contain at least 8 characters',
        ),
      )
      return
    }

    if (editingEmployee && password.length > 0 && password.length < 8) {
      setFormError(
        t(
          'Mật khẩu mới phải có ít nhất 8 ký tự',
          'New password must contain at least 8 characters',
        ),
      )
      return
    }

    setFormError('')

    if (editingEmployee) {
      const payload: UpdateUserPayload = {
        fullName,
        phone,
        role: formData.role,
        ...(email ? { email } : {}),
        ...(password.length >= 8 ? { password } : {}),
      }

      updateMutation.mutate({
        id: editingEmployee.rawId,
        payload,
      })

      return
    }

    const payload: CreateUserPayload = {
      fullName,
      phone,
      password,
      role: formData.role,
      ...(email ? { email } : {}),
    }

    createMutation.mutate(payload)
  }

  const isCurrentUser = (employee: EmployeeItem) => {
    return (
      employee.rawId === currentUser?.id ||
      (Boolean(currentUser?.phone) &&
        employee.phone === currentUser?.phone)
    )
  }

  const handleToggleStatus = (employee: EmployeeItem) => {
    if (isCurrentUser(employee)) {
      setActiveMenuId(null)

      Alert.alert(
        t('Không thể thực hiện', 'Action not allowed'),
        t(
          'Bạn không thể khóa tài khoản đang đăng nhập.',
          'You cannot lock the account currently in use.',
        ),
      )

      return
    }

    const nextStatus = !employee.isActive

    Alert.alert(
      nextStatus
        ? t('Mở khóa tài khoản', 'Activate account')
        : t('Khóa tài khoản', 'Lock account'),

      nextStatus
        ? t(
            `Bạn có chắc muốn mở khóa tài khoản ${employee.name}?`,
            `Are you sure you want to activate ${employee.name}?`,
          )
        : t(
            `Bạn có chắc muốn khóa tài khoản ${employee.name}?`,
            `Are you sure you want to lock ${employee.name}?`,
          ),

      [
        {
          text: t('Hủy', 'Cancel'),
          style: 'cancel',
          onPress: () => setActiveMenuId(null),
        },
        {
          text: nextStatus
            ? t('Mở khóa', 'Activate')
            : t('Khóa tài khoản', 'Lock'),
          style: nextStatus ? 'default' : 'destructive',
          onPress: () => {
            toggleStatusMutation.mutate({
              id: employee.rawId,
              isActive: nextStatus,
            })
          },
        },
      ],
    )
  }

  const roleLabel = (role: string) => {
    const config = ROLE_CONFIG[role as EmployeeRole]

    if (!config) return role || t('Nhân viên', 'Staff')

    return locale === 'vi' ? config.vi : config.en
  }

  const renderEmployee = ({ item }: { item: EmployeeItem }) => {
    const isSelf = isCurrentUser(item)
    const isMenuOpen = activeMenuId === item.rawId

    return (
      <View style={styles.employeeCard}>
        <View style={styles.employeeTop}>
          <View style={styles.employeeIdentity}>
            <View style={styles.avatar}>
              <Text style={styles.avatarText}>{item.initials}</Text>
            </View>

            <View style={styles.employeeInfo}>
              <View style={styles.nameLine}>
                <Text style={styles.employeeName} numberOfLines={1}>
                  {item.name}
                </Text>

                {isSelf && (
                  <View style={styles.youBadge}>
                    <Text style={styles.youBadgeText}>
                      {t('Bạn', 'You')}
                    </Text>
                  </View>
                )}
              </View>

              <Text style={styles.employeeId}>{item.id}</Text>
            </View>
          </View>

          <Pressable
            style={styles.moreButton}
            onPress={() =>
              setActiveMenuId(isMenuOpen ? null : item.rawId)
            }
            accessibilityRole="button"
            accessibilityLabel={t('Thao tác nhân viên', 'Employee actions')}
          >
            <MoreVertical size={20} color="#6B7280" />
          </Pressable>
        </View>

        <View style={styles.employeeDetails}>
          <View style={styles.detailRow}>
            <ShieldCheck size={15} color="#6B7280" />
            <Text style={styles.detailText}>{roleLabel(item.roleKey)}</Text>
          </View>

          <View style={styles.detailRow}>
            <Phone size={15} color="#6B7280" />
            <Text style={styles.detailText}>{item.phone}</Text>
          </View>

          <View style={styles.detailRow}>
            <Mail size={15} color="#6B7280" />
            <Text style={styles.detailText} numberOfLines={1}>
              {item.email}
            </Text>
          </View>

          <View style={styles.detailRow}>
            <CalendarDays size={15} color="#6B7280" />
            <Text style={styles.detailText}>
              {formatDate(
                item.joined.split('/').reverse().join('-'),
                locale,
              ) === '--'
                ? item.joined
                : item.joined}
            </Text>
          </View>
        </View>

        <View style={styles.employeeFooter}>
          <View
            style={[
              styles.statusBadge,
              item.isActive ? styles.activeBadge : styles.lockedBadge,
            ]}
          >
            <View
              style={[
                styles.statusDot,
                item.isActive ? styles.activeDot : styles.lockedDot,
              ]}
            />
            <Text
              style={[
                styles.statusText,
                item.isActive ? styles.activeText : styles.lockedText,
              ]}
            >
              {item.isActive
                ? t('Đang hoạt động', 'Active')
                : t('Đã khóa', 'Locked')}
            </Text>
          </View>

          <Text style={styles.joinedLabel}>
            {t('Ngày tham gia', 'Joined')}
          </Text>
        </View>

        {isMenuOpen && (
          <View style={styles.actionMenu}>
            <Pressable
              style={styles.actionMenuItem}
              onPress={() => openEditModal(item)}
            >
              <Edit2 size={16} color="#374151" />
              <Text style={styles.actionMenuText}>
                {t('Chỉnh sửa', 'Edit')}
              </Text>
            </Pressable>

            <Pressable
              style={styles.actionMenuItem}
              onPress={() => handleToggleStatus(item)}
            >
              {item.isActive ? (
                <UserX size={16} color="#F87171" />
              ) : (
                <UserCheck size={16} color="#22C55E" />
              )}

              <Text
                style={[
                  styles.actionMenuText,
                  item.isActive
                    ? styles.dangerText
                    : styles.successText,
                ]}
              >
                {item.isActive
                  ? t('Khóa tài khoản', 'Lock account')
                  : t('Mở khóa tài khoản', 'Activate account')}
              </Text>
            </Pressable>

            {isSelf && (
              <Text style={styles.selfNote}>
                {t(
                  'Đây là tài khoản đang đăng nhập',
                  'Currently logged-in account',
                )}
              </Text>
            )}
          </View>
        )}
      </View>
    )
  }

  const renderModal = () => (
    <Modal
      visible={modalVisible}
      transparent
      animationType="slide"
      onRequestClose={closeModal}
    >
      <KeyboardAvoidingView
        style={[styles.modalOverlay, isWideScreen && styles.modalOverlayWide]}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <Pressable
          style={styles.modalBackdrop}
          onPress={closeModal}
        />

        <View style={[styles.modalContainer, isWideScreen && styles.modalContainerWide]}>
          <View style={styles.modalHeader}>
            <View style={styles.modalTitleContainer}>
              <Text style={styles.modalTitle}>
                {editingEmployee
                  ? t('Chỉnh sửa nhân viên', 'Edit employee')
                  : t('Thêm nhân viên mới', 'Add new employee')}
              </Text>

              <Text style={styles.modalSubtitle}>
                {editingEmployee
                  ? t(
                      'Cập nhật thông tin tài khoản nhân viên',
                      'Update employee account information',
                    )
                  : t(
                      'Nhập thông tin để tạo tài khoản nhân viên',
                      'Enter details to create an employee account',
                    )}
              </Text>
            </View>

            <Pressable
              style={styles.closeButton}
              onPress={closeModal}
              disabled={isSubmitting}
            >
              <X size={21} color="#6B7280" />
            </Pressable>
          </View>

          <ScrollView
            style={styles.modalScroll}
            contentContainerStyle={styles.modalContent}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            <Text style={styles.inputLabel}>
              {t('Họ và tên', 'Full name')} *
            </Text>
            <TextInput
              style={styles.input}
              value={formData.fullName}
              onChangeText={(value) => updateFormField('fullName', value)}
              placeholder={t('Nhập họ và tên', 'Enter full name')}
              placeholderTextColor="#6B7280"
              autoCapitalize="words"
            />

            <Text style={styles.inputLabel}>
              {t('Số điện thoại', 'Phone number')} *
            </Text>
            <TextInput
              style={styles.input}
              value={formData.phone}
              onChangeText={(value) => updateFormField('phone', value)}
              placeholder={t('Nhập số điện thoại', 'Enter phone number')}
              placeholderTextColor="#6B7280"
              keyboardType="phone-pad"
            />

            <Text style={styles.inputLabel}>
              {t('Email', 'Email')}
            </Text>
            <TextInput
              style={styles.input}
              value={formData.email}
              onChangeText={(value) => updateFormField('email', value)}
              placeholder={t('Nhập email (không bắt buộc)', 'Enter email (optional)')}
              placeholderTextColor="#6B7280"
              keyboardType="email-address"
              autoCapitalize="none"
            />

            <Text style={styles.inputLabel}>
              {editingEmployee
                ? t('Mật khẩu mới (không bắt buộc)', 'New password (optional)')
                : t('Mật khẩu ban đầu', 'Initial password')} 
              {!editingEmployee && ' *'}
            </Text>

            <View style={styles.passwordContainer}>
              <TextInput
                style={styles.passwordInput}
                value={formData.password}
                onChangeText={(value) => updateFormField('password', value)}
                placeholder={
                  editingEmployee
                    ? t('Để trống nếu không đổi', 'Leave blank to keep unchanged')
                    : t('Nhập mật khẩu', 'Enter password')
                }
                placeholderTextColor="#6B7280"
                secureTextEntry={!showPassword}
                autoCapitalize="none"
              />

              <Pressable
                style={styles.passwordToggle}
                onPress={() => setShowPassword((value) => !value)}
              >
                <Text style={styles.passwordToggleText}>
                  {showPassword
                    ? t('Ẩn', 'Hide')
                    : t('Hiện', 'Show')}
                </Text>
              </Pressable>
            </View>

            <Text style={styles.helperText}>
              {t(
                'Mật khẩu cần có ít nhất 8 ký tự.',
                'Password must contain at least 8 characters.',
              )}
            </Text>

            <Text style={styles.inputLabel}>
              {t('Vai trò', 'Role')} *
            </Text>

            <View style={styles.roleOptions}>
              {ROLE_OPTIONS.map((role) => {
                const selected = formData.role === role

                return (
                  <Pressable
                    key={role}
                    style={[
                      styles.roleOption,
                      selected && styles.roleOptionSelected,
                    ]}
                    onPress={() => updateFormField('role', role)}
                  >
                    <View
                      style={[
                        styles.radioOuter,
                        selected && styles.radioOuterSelected,
                      ]}
                    >
                      {selected && <View style={styles.radioInner} />}
                    </View>

                    <Text
                      style={[
                        styles.roleOptionText,
                        selected && styles.roleOptionTextSelected,
                      ]}
                    >
                      {roleLabel(role)}
                    </Text>
                  </Pressable>
                )
              })}
            </View>

            {formError ? (
              <View style={styles.formError}>
                <AlertCircle size={16} color="#F87171" />
                <Text style={styles.formErrorText}>{formError}</Text>
              </View>
            ) : null}

            <View style={styles.modalActions}>
              <Pressable
                style={styles.cancelButton}
                onPress={closeModal}
                disabled={isSubmitting}
              >
                <Text style={styles.cancelButtonText}>
                  {t('Hủy', 'Cancel')}
                </Text>
              </Pressable>

              <Pressable
                style={[
                  styles.submitButton,
                  isSubmitting && styles.disabledButton,
                ]}
                onPress={handleSubmit}
                disabled={isSubmitting}
              >
                {isSubmitting ? (
                  <ActivityIndicator size="small" color="#111827" />
                ) : (
                  <>
                    <CheckCircle2 size={17} color="#111827" />
                    <Text style={styles.submitButtonText}>
                      {editingEmployee
                        ? t('Lưu thay đổi', 'Save changes')
                        : t('Tạo nhân viên', 'Create employee')}
                    </Text>
                  </>
                )}
              </Pressable>
            </View>
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  )

  if (employeesQuery.isLoading && !employeesQuery.data) {
    return (
      <ManagerLayout activeKey="employees">
        <View style={styles.centerState}>
        <ActivityIndicator size="large" color="#F97316" />
        <Text style={styles.stateText}>
          {t('Đang tải danh sách nhân viên...', 'Loading employees...')}
        </Text>
        </View>
      </ManagerLayout>
    )
  }

  if (employeesQuery.isError && !employeesQuery.data) {
    return (
      <ManagerLayout activeKey="employees">
        <View style={styles.centerState}>
        <AlertCircle size={42} color="#F87171" />

        <Text style={styles.errorTitle}>
          {t('Không thể tải dữ liệu', 'Unable to load data')}
        </Text>

        <Text style={styles.stateText}>
          {getErrorMessage(
            employeesQuery.error,
            t(
              'Đã xảy ra lỗi khi tải danh sách nhân viên.',
              'An error occurred while loading employees.',
            ),
          )}
        </Text>

        <Pressable
          style={styles.retryButton}
          onPress={() => employeesQuery.refetch()}
        >
          <RefreshCw size={16} color="#111827" />
          <Text style={styles.retryButtonText}>
            {t('Thử lại', 'Try again')}
          </Text>
        </Pressable>
        </View>
      </ManagerLayout>
    )
  }

  return (
    <ManagerLayout activeKey="employees">
      <View style={styles.container}>
      <FlatList
        key={isWideScreen ? 'employees-grid' : 'employees-list'}
        data={filteredEmployees}
        keyExtractor={(item) => item.rawId}
        renderItem={renderEmployee}
        numColumns={isWideScreen ? 2 : 1}
        columnWrapperStyle={isWideScreen ? styles.employeeGridRow : undefined}
        contentContainerStyle={[
          styles.listContent,
          isDesktop && styles.listContentDesktop,
        ]}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        refreshControl={
          <RefreshControl
            refreshing={employeesQuery.isFetching}
            onRefresh={async () => {
                await employeesQuery.refetch()
              }}
            tintColor="#F97316"
          />
        }
        ListHeaderComponent={
          <View>
            <View style={[styles.pageHeader, isWideScreen && styles.pageHeaderWide]}>
              <View style={styles.pageTitleRow}>
                <View style={styles.pageIcon}>
                  <Users size={23} color="#F97316" />
                </View>

                <View style={styles.pageTitleContainer}>
                  <Text style={styles.pageTitle}>
                    {t('Quản lý nhân viên', 'Employee management')}
                  </Text>

                  <Text style={styles.pageSubtitle}>
                    {t(
                      'Quản lý tài khoản và thông tin nhân sự nhà hàng',
                      'Manage restaurant staff accounts and information',
                    )}
                  </Text>
                </View>
              </View>

              <View style={[styles.headerActions, isWideScreen && styles.headerActionsWide]}>
                <Pressable
                  style={styles.refreshButton}
                  onPress={() => employeesQuery.refetch()}
                  disabled={employeesQuery.isFetching}
                >
                  <RefreshCw
                    size={17}
                    color="#6B7280"
                  />
                </Pressable>

                <Pressable
                  style={styles.addButton}
                  onPress={openCreateModal}
                >
                  <Plus size={18} color="#111827" />
                  <Text style={styles.addButtonText}>
                    {t('Thêm nhân viên', 'Add employee')}
                  </Text>
                </Pressable>
              </View>
            </View>

            <View style={styles.summaryCard}>
              <View style={styles.summaryIcon}>
                <Users size={21} color="#F97316" />
              </View>

              <View style={styles.summaryInfo}>
                <Text style={styles.summaryLabel}>
                  {t('Tổng nhân viên', 'Total employees')}
                </Text>
                <Text style={styles.summaryValue}>
                  {employees.length}
                </Text>
              </View>

              <View style={styles.summaryDivider} />

              <View style={styles.summaryInfo}>
                <Text style={styles.summaryLabel}>
                  {t('Đang hoạt động', 'Active')}
                </Text>
                <Text style={[styles.summaryValue, styles.activeSummary]}>
                  {employees.filter((employee) => employee.isActive).length}
                </Text>
              </View>

              <View style={styles.summaryDivider} />

              <View style={styles.summaryInfo}>
                <Text style={styles.summaryLabel}>
                  {t('Đã khóa', 'Locked')}
                </Text>
                <Text style={[styles.summaryValue, styles.lockedSummary]}>
                  {employees.filter((employee) => !employee.isActive).length}
                </Text>
              </View>
            </View>

            <View style={styles.searchContainer}>
              <Search size={19} color="#6B7280" />

              <TextInput
                style={styles.searchInput}
                value={searchTerm}
                onChangeText={setSearchTerm}
                placeholder={t(
                  'Tìm tên, email, số điện thoại hoặc mã nhân viên...',
                  'Search name, email, phone or employee ID...',
                )}
                placeholderTextColor="#6B7280"
                returnKeyType="search"
                autoCapitalize="none"
              />

              {searchTerm.length > 0 && (
                <Pressable onPress={() => setSearchTerm('')}>
                  <X size={18} color="#6B7280" />
                </Pressable>
              )}
            </View>

            <Text style={styles.sectionLabel}>
              {t('Lọc theo vai trò', 'Filter by role')}
            </Text>

            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.roleTabs}
            >
              {ROLE_TABS.map((tab) => {
                const selected = selectedRoleKey === tab.key

                return (
                  <Pressable
                    key={tab.key}
                    style={[
                      styles.roleTab,
                      selected && styles.roleTabSelected,
                    ]}
                    onPress={() => setSelectedRoleKey(tab.key)}
                  >
                    <Text
                      style={[
                        styles.roleTabText,
                        selected && styles.roleTabTextSelected,
                      ]}
                    >
                      {locale === 'vi' ? tab.vi : tab.en}
                    </Text>
                  </Pressable>
                )
              })}
            </ScrollView>

            <View style={styles.resultsHeader}>
              <Text style={styles.resultsTitle}>
                {t('Danh sách nhân viên', 'Employee list')}
              </Text>

              <Text style={styles.resultsCount}>
                {filteredEmployees.length}{' '}
                {t('nhân viên', 'employees')}
              </Text>
            </View>
          </View>
        }
        ListEmptyComponent={
          <View style={styles.emptyState}>
            <Users size={42} color="#374151" />

            <Text style={styles.emptyTitle}>
              {t('Không tìm thấy nhân viên', 'No employees found')}
            </Text>

            <Text style={styles.emptyDescription}>
              {t(
                'Thử thay đổi từ khóa tìm kiếm hoặc bộ lọc vai trò.',
                'Try changing your search term or role filter.',
              )}
            </Text>
          </View>
        }
        ListFooterComponent={
          <View style={styles.listFooter}>
            <Text style={styles.footerText}>
              {t(
                'Dữ liệu được đồng bộ với hệ thống ROMS',
                'Data synchronized with ROMS',
              )}
            </Text>
          </View>
        }
      />

      {renderModal()}

      {toast && (
        <View
          style={[
            styles.toast,
            toast.type === 'success'
              ? styles.successToast
              : styles.errorToast,
          ]}
        >
          {toast.type === 'success' ? (
            <CheckCircle2 size={19} color="#4ADE80" />
          ) : (
            <AlertCircle size={19} color="#F87171" />
          )}

          <Text style={styles.toastText}>{toast.message}</Text>

          <Pressable onPress={() => setToast(null)}>
            <X size={17} color="#6B7280" />
          </Pressable>
        </View>
      )}
      </View>
    </ManagerLayout>
  )
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  listContent: {
    width: '100%',
    paddingHorizontal: 16,
    paddingTop: 18,
    paddingBottom: 36,
  },
  listContentDesktop: {
    maxWidth: 1240,
    paddingHorizontal: 28,
    paddingTop: 28,
  },
  employeeGridRow: {
    gap: 16,
    alignItems: 'stretch',
  },
  centerState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFFFFF',
    padding: 28,
  },
  stateText: {
    color: '#6B7280',
    fontSize: 14,
    textAlign: 'center',
    marginTop: 12,
    lineHeight: 21,
  },
  errorTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#111827',
    marginTop: 16,
  },
  retryButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#F97316',
    paddingHorizontal: 18,
    paddingVertical: 12,
    borderRadius: 10,
    marginTop: 20,
  },
  retryButtonText: {
    color: '#111827',
    fontWeight: '600',
  },
  pageHeader: {
    marginBottom: 20,
    gap: 16,
  },
  pageHeaderWide: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  pageTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  pageIcon: {
    width: 46,
    height: 46,
    borderRadius: 13,
    backgroundColor: '#FFF7ED',
    alignItems: 'center',
    justifyContent: 'center',
  },
  pageTitleContainer: {
    flex: 1,
  },
  pageTitle: {
    fontSize: 21,
    fontWeight: '700',
    color: '#111827',
  },
  pageSubtitle: {
    fontSize: 12,
    color: '#6B7280',
    marginTop: 4,
    lineHeight: 18,
  },
  headerActions: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 16,
  },
  headerActionsWide: {
    marginTop: 0,
    flexShrink: 0,
  },
  refreshButton: {
    width: 44,
    height: 44,
    borderRadius: 10,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E5E7EB',
    alignItems: 'center',
    justifyContent: 'center',
  },
  addButton: {
    flex: 1,
    height: 44,
    borderRadius: 10,
    backgroundColor: '#F97316',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  addButtonText: {
    color: '#111827',
    fontSize: 14,
    fontWeight: '600',
  },
  summaryCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    padding: 14,
    marginBottom: 16,
  },
  summaryIcon: {
    width: 40,
    height: 40,
    borderRadius: 11,
    backgroundColor: '#E5E7EB',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  summaryInfo: {
    flex: 1,
  },
  summaryLabel: {
    color: '#6B7280',
    fontSize: 10,
    marginBottom: 5,
  },
  summaryValue: {
    color: '#111827',
    fontSize: 20,
    fontWeight: '700',
  },
  activeSummary: {
    color: '#15803D',
  },
  lockedSummary: {
    color: '#DC2626',
  },
  summaryDivider: {
    width: 1,
    height: 34,
    backgroundColor: '#E5E7EB',
    marginHorizontal: 8,
  },
  searchContainer: {
    height: 48,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 11,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    paddingHorizontal: 13,
    gap: 10,
  },
  searchInput: {
    flex: 1,
    fontSize: 13,
    color: '#111827',
    paddingVertical: 0,
  },
  sectionLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: '#374151',
    marginTop: 20,
    marginBottom: 10,
  },
  roleTabs: {
    gap: 8,
    paddingBottom: 4,
  },
  roleTab: {
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 20,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  roleTabSelected: {
    backgroundColor: '#F97316',
    borderColor: '#F97316',
  },
  roleTabText: {
    color: '#6B7280',
    fontSize: 12,
    fontWeight: '500',
  },
  roleTabTextSelected: {
    color: '#111827',
    fontWeight: '600',
  },
  resultsHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 22,
    marginBottom: 12,
  },
  resultsTitle: {
    color: '#111827',
    fontSize: 16,
    fontWeight: '700',
  },
  resultsCount: {
    color: '#6B7280',
    fontSize: 12,
  },
  employeeCard: {
    flex: 1,
    minWidth: 0,
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    padding: 16,
    marginBottom: 14,
  },
  employeeTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  employeeIdentity: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
  },
  avatar: {
    width: 43,
    height: 43,
    borderRadius: 22,
    backgroundColor: '#FFF7ED',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    color: '#EA580C',
    fontSize: 14,
    fontWeight: '700',
  },
  employeeInfo: {
    flex: 1,
  },
  nameLine: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  employeeName: {
    color: '#111827',
    fontSize: 14,
    fontWeight: '700',
    flexShrink: 1,
  },
  employeeId: {
    color: '#6B7280',
    fontSize: 11,
    marginTop: 4,
  },
  youBadge: {
    backgroundColor: '#E5E7EB',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 5,
  },
  youBadgeText: {
    color: '#F97316',
    fontSize: 9,
    fontWeight: '700',
  },
  moreButton: {
    width: 36,
    height: 36,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },
  employeeDetails: {
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
    marginTop: 13,
    paddingTop: 12,
    gap: 9,
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
  },
  detailText: {
    color: '#6B7280',
    fontSize: 12,
    flex: 1,
  },
  employeeFooter: {
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
    marginTop: 13,
    paddingTop: 12,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 9,
    paddingVertical: 6,
    borderRadius: 20,
  },
  activeBadge: {
    backgroundColor: '#F0FDF4',
  },
  lockedBadge: {
    backgroundColor: '#FEF2F2',
  },
  statusDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },
  activeDot: {
    backgroundColor: '#22C55E',
  },
  lockedDot: {
    backgroundColor: '#F87171',
  },
  statusText: {
    fontSize: 11,
    fontWeight: '600',
  },
  activeText: {
    color: '#15803D',
  },
  lockedText: {
    color: '#DC2626',
  },
  joinedLabel: {
    color: '#6B7280',
    fontSize: 10,
  },
  actionMenu: {
    marginTop: 12,
    padding: 8,
    borderRadius: 10,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E5E7EB',
    gap: 4,
  },
  actionMenuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 10,
    paddingHorizontal: 8,
  },
  actionMenuText: {
    color: '#374151',
    fontSize: 13,
    fontWeight: '500',
  },
  dangerText: {
    color: '#F87171',
  },
  successText: {
    color: '#15803D',
  },
  selfNote: {
    color: '#6B7280',
    fontSize: 11,
    paddingHorizontal: 8,
    paddingBottom: 6,
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 48,
    paddingHorizontal: 24,
  },
  emptyTitle: {
    color: '#374151',
    fontSize: 15,
    fontWeight: '700',
    marginTop: 14,
  },
  emptyDescription: {
    color: '#6B7280',
    fontSize: 12,
    textAlign: 'center',
    lineHeight: 19,
    marginTop: 7,
  },
  listFooter: {
    alignItems: 'center',
    paddingVertical: 20,
  },
  footerText: {
    color: '#6B7280',
    fontSize: 11,
  },
  modalOverlay: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  modalOverlayWide: {
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  modalBackdrop: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(3, 7, 18, 0.78)',
  },
  modalContainer: {
    width: '100%',
    maxHeight: '92%',
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    overflow: 'hidden',
  },
  modalContainerWide: {
    width: '100%',
    maxWidth: 620,
    maxHeight: '88%',
    borderRadius: 20,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 18,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  modalTitleContainer: {
    flex: 1,
    paddingRight: 12,
  },
  modalTitle: {
    color: '#111827',
    fontSize: 18,
    fontWeight: '700',
  },
  modalSubtitle: {
    color: '#6B7280',
    fontSize: 11,
    marginTop: 5,
    lineHeight: 17,
  },
  closeButton: {
    width: 34,
    height: 34,
    borderRadius: 9,
    backgroundColor: '#E5E7EB',
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalScroll: {
    flexGrow: 0,
  },
  modalContent: {
    padding: 18,
    paddingBottom: 32,
  },
  inputLabel: {
    color: '#374151',
    fontSize: 12,
    fontWeight: '600',
    marginBottom: 7,
    marginTop: 14,
  },
  input: {
    height: 46,
    borderRadius: 9,
    borderWidth: 1,
    borderColor: '#D1D5DB',
    paddingHorizontal: 12,
    color: '#111827',
    fontSize: 13,
    backgroundColor: '#FFFFFF',
  },
  passwordContainer: {
    height: 46,
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 9,
    borderWidth: 1,
    borderColor: '#D1D5DB',
    paddingLeft: 12,
    backgroundColor: '#FFFFFF',
  },
  passwordInput: {
    flex: 1,
    color: '#111827',
    fontSize: 13,
  },
  passwordToggle: {
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  passwordToggleText: {
    color: '#F97316',
    fontSize: 12,
    fontWeight: '600',
  },
  helperText: {
    color: '#6B7280',
    fontSize: 10,
    marginTop: 6,
  },
  roleOptions: {
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: 10,
    overflow: 'hidden',
  },
  roleOption: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 12,
    paddingVertical: 13,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  roleOptionSelected: {
    backgroundColor: '#E5E7EB',
  },
  radioOuter: {
    width: 18,
    height: 18,
    borderRadius: 9,
    borderWidth: 1.5,
    borderColor: '#6B7280',
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioOuterSelected: {
    borderColor: '#F97316',
  },
  radioInner: {
    width: 9,
    height: 9,
    borderRadius: 5,
    backgroundColor: '#F97316',
  },
  roleOptionText: {
    color: '#6B7280',
    fontSize: 13,
  },
  roleOptionTextSelected: {
    color: '#EA580C',
    fontWeight: '600',
  },
  formError: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#FEF2F2',
    padding: 11,
    borderRadius: 8,
    marginTop: 16,
  },
  formErrorText: {
    color: '#B91C1C',
    fontSize: 11,
    flex: 1,
    lineHeight: 17,
  },
  modalActions: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 22,
  },
  cancelButton: {
    flex: 1,
    height: 46,
    borderRadius: 9,
    backgroundColor: '#E5E7EB',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelButtonText: {
    color: '#6B7280',
    fontSize: 13,
    fontWeight: '600',
  },
  submitButton: {
    flex: 1.5,
    height: 46,
    borderRadius: 9,
    backgroundColor: '#F97316',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  submitButtonText: {
    color: '#111827',
    fontSize: 13,
    fontWeight: '600',
  },
  disabledButton: {
    opacity: 0.6,
  },
  toast: {
    position: 'absolute',
    left: 16,
    right: 16,
    bottom: 20,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 14,
    paddingVertical: 13,
    borderRadius: 11,
    borderWidth: 1,
    elevation: 5,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.12,
    shadowRadius: 5,
  },
  successToast: {
    backgroundColor: '#F0FDF4',
    borderColor: '#166534',
  },
  errorToast: {
    backgroundColor: '#FEF2F2',
    borderColor: '#7F1D1D',
  },
  toastText: {
    flex: 1,
    color: '#374151',
    fontSize: 12,
    lineHeight: 18,
  },
})
