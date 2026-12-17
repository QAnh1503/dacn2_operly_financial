// import { useMemo, useState } from 'react'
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
//   AlertCircle,
//   Check,
//   CheckCircle2,
//   ChevronDown,
//   Download,
//   Edit2,
//   Mail,
//   MapPin,
//   Phone,
//   Plus,
//   Search,
//   ShoppingBasket,
//   Sparkles,
//   Star,
//   Store,
//   Trash2,
//   X,
// } from 'lucide-react-native'
// import {
//   useMutation,
//   useQuery,
//   useQueryClient,
// } from '@tanstack/react-query'

// import ManagerPageHeading from './ManagerPageHeading'
// import ManagerKPI from './ManagerKPI'
// import { useManagerLocale } from '@/contexts/ManagerLocaleContext'
// import {
//   suppliersService,
//   type Supplier,
//   type CreateSupplierPayload,
//   type UpdateSupplierPayload,
// } from '@/services/modules/suppliersService'

// const CATEGORIES = [
//   { key: 'ALL', vi: 'Tất cả danh mục', en: 'All Categories' },
//   { key: 'Rau củ quả tươi', vi: 'Rau củ quả tươi', en: 'Fresh Produce' },
//   { key: 'Hải sản tươi', vi: 'Hải sản tươi', en: 'Fresh Seafood' },
//   { key: 'Gia cầm & Trứng', vi: 'Gia cầm & Trứng', en: 'Poultry & Eggs' },
//   { key: 'Thịt bò & Heo', vi: 'Thịt bò & Heo', en: 'Meat & Pork' },
//   { key: 'Bơ sữa & Phô mai', vi: 'Bơ sữa & Phô mai', en: 'Dairy & Cheese' },
//   { key: 'Gia vị & Thảo mộc', vi: 'Gia vị & Thảo mộc', en: 'Herbs & Spices' },
//   {
//     key: 'Đồ khô & Gia vị truyền thống',
//     vi: 'Đồ khô & Bột',
//     en: 'Dry Goods & Seasoning',
//   },
//   {
//     key: 'Vật tư tiêu hao',
//     vi: 'Vật tư tiêu hao',
//     en: 'Disposables & Packaging',
//   },
// ]

// const INITIAL_FORM: CreateSupplierPayload = {
//   name: '',
//   category: 'Rau củ quả tươi',
//   contactPerson: '',
//   phone: '',
//   email: '',
//   address: '',
//   status: 'ACTIVE',
//   rating: 5,
//   inFlightOrders: 0,
// }

// type ToastState = {
//   message: string
//   type: 'success' | 'error'
// } | null

// interface FieldProps {
//   label: string
//   value: string
//   onChangeText: (value: string) => void
//   placeholder?: string
//   keyboardType?: 'default' | 'email-address' | 'phone-pad' | 'numeric'
//   multiline?: boolean
// }

// function FormField({
//   label,
//   value,
//   onChangeText,
//   placeholder,
//   keyboardType = 'default',
//   multiline = false,
// }: FieldProps) {
//   return (
//     <View style={styles.fieldContainer}>
//       <Text style={styles.fieldLabel}>{label}</Text>
//       <TextInput
//         value={value}
//         onChangeText={onChangeText}
//         placeholder={placeholder}
//         placeholderTextColor="#a8a29e"
//         keyboardType={keyboardType}
//         autoCapitalize={keyboardType === 'email-address' ? 'none' : 'sentences'}
//         multiline={multiline}
//         textAlignVertical={multiline ? 'top' : 'center'}
//         style={[
//           styles.input,
//           multiline && styles.multilineInput,
//         ]}
//       />
//     </View>
//   )
// }

// interface ActionButtonProps {
//   label: string
//   icon: typeof Plus
//   onPress: () => void
//   variant?: 'primary' | 'secondary' | 'danger'
//   disabled?: boolean
// }

// function ActionButton({
//   label,
//   icon: Icon,
//   onPress,
//   variant = 'secondary',
//   disabled = false,
// }: ActionButtonProps) {
//   return (
//     <Pressable
//       onPress={onPress}
//       disabled={disabled}
//       style={({ pressed }) => [
//         styles.actionButton,
//         variant === 'primary' && styles.primaryButton,
//         variant === 'danger' && styles.dangerButton,
//         disabled && styles.disabledButton,
//         pressed && !disabled && styles.pressedButton,
//       ]}
//     >
//       <Icon
//         size={16}
//         color={variant === 'primary' || variant === 'danger' ? '#ffffff' : '#57534e'}
//       />
//       <Text
//         style={[
//           styles.actionButtonText,
//           (variant === 'primary' || variant === 'danger') && styles.lightButtonText,
//         ]}
//       >
//         {label}
//       </Text>
//     </Pressable>
//   )
// }

// function getErrorMessage(error: unknown, fallback: string) {
//   const err = error as {
//     response?: {
//       data?: {
//         message?: string | string[]
//       }
//     }
//   }

//   const message = err?.response?.data?.message

//   if (Array.isArray(message)) {
//     return message.join(', ')
//   }

//   return message || fallback
// }

// function escapeCsv(value: string | number | null | undefined) {
//   const text = String(value ?? '')
//   return `"${text.replace(/"/g, '""')}"`
// }

// export default function SuppliersScreen() {
//   const { isEn, t } = useManagerLocale()
//   const queryClient = useQueryClient()

//   const [searchTerm, setSearchTerm] = useState('')
//   const [selectedCategory, setSelectedCategory] = useState('ALL')

//   const [isFormOpen, setIsFormOpen] = useState(false)
//   const [editTarget, setEditTarget] = useState<Supplier | null>(null)
//   const [deleteTarget, setDeleteTarget] = useState<Supplier | null>(null)

//   const [formData, setFormData] =
//     useState<CreateSupplierPayload>({ ...INITIAL_FORM })

//   const [formError, setFormError] = useState<string | null>(null)
//   const [toast, setToast] = useState<ToastState>(null)

//   const showToast = (message: string, type: 'success' | 'error' = 'success') => {
//     setToast({ message, type })
//   }

//   const suppliersQuery = useQuery({
//     queryKey: ['suppliers', searchTerm, selectedCategory],
//     queryFn: () => suppliersService.getAll(searchTerm, selectedCategory),
//   })

//   const statsQuery = useQuery({
//     queryKey: ['suppliers-stats'],
//     queryFn: suppliersService.getStats,
//   })

//   const suppliers = suppliersQuery.data ?? []
//   const stats = statsQuery.data

//   const createMutation = useMutation({
//     mutationFn: (payload: CreateSupplierPayload) =>
//       suppliersService.create(payload),
//     onSuccess: async () => {
//       await queryClient.invalidateQueries({ queryKey: ['suppliers'] })
//       await queryClient.invalidateQueries({ queryKey: ['suppliers-stats'] })

//       setIsFormOpen(false)
//       setEditTarget(null)
//       setFormData({ ...INITIAL_FORM })
//       setFormError(null)

//       showToast(
//         t(
//           'Đăng ký nhà cung cấp thành công!',
//           'Supplier registered successfully!',
//         ),
//       )
//     },
//     onError: (error: unknown) => {
//       setFormError(
//         getErrorMessage(
//           error,
//           t('Không thể thêm nhà cung cấp.', 'Failed to add supplier.'),
//         ),
//       )
//     },
//   })

//   const updateMutation = useMutation({
//     mutationFn: ({
//       id,
//       payload,
//     }: {
//       id: string
//       payload: UpdateSupplierPayload
//     }) => suppliersService.update(id, payload),
//     onSuccess: async () => {
//       await queryClient.invalidateQueries({ queryKey: ['suppliers'] })
//       await queryClient.invalidateQueries({ queryKey: ['suppliers-stats'] })

//       setIsFormOpen(false)
//       setEditTarget(null)
//       setFormData({ ...INITIAL_FORM })
//       setFormError(null)

//       showToast(
//         t(
//           'Cập nhật nhà cung cấp thành công!',
//           'Supplier updated successfully!',
//         ),
//       )
//     },
//     onError: (error: unknown) => {
//       setFormError(
//         getErrorMessage(
//           error,
//           t('Không thể cập nhật nhà cung cấp.', 'Failed to update supplier.'),
//         ),
//       )
//     },
//   })

//   const deleteMutation = useMutation({
//     mutationFn: (id: string) => suppliersService.delete(id),
//     onSuccess: async () => {
//       await queryClient.invalidateQueries({ queryKey: ['suppliers'] })
//       await queryClient.invalidateQueries({ queryKey: ['suppliers-stats'] })

//       setDeleteTarget(null)

//       showToast(
//         t('Đã xóa nhà cung cấp.', 'Supplier deleted successfully.'),
//       )
//     },
//     onError: (error: unknown) => {
//       showToast(
//         getErrorMessage(
//           error,
//           t('Không thể xóa nhà cung cấp.', 'Failed to delete supplier.'),
//         ),
//         'error',
//       )
//     },
//   })

//   const isSaving = createMutation.isPending || updateMutation.isPending

//   const preferredCount = useMemo(
//     () =>
//       stats?.preferredVendors ??
//       suppliers.filter((supplier) => Number(supplier.rating) >= 4.8).length,
//     [stats?.preferredVendors, suppliers],
//   )

//   const resetForm = () => {
//     setFormData({ ...INITIAL_FORM })
//     setFormError(null)
//   }

//   const openAddForm = () => {
//     setEditTarget(null)
//     resetForm()
//     setIsFormOpen(true)
//   }

//   const openEditForm = (supplier: Supplier) => {
//     setEditTarget(supplier)
//     setFormData({
//       name: supplier.name,
//       category: supplier.category,
//       contactPerson: supplier.contactPerson || '',
//       phone: supplier.phone || '',
//       email: supplier.email || '',
//       address: supplier.address || '',
//       status: supplier.status || 'ACTIVE',
//       rating: supplier.rating ?? 5,
//       inFlightOrders: supplier.inFlightOrders ?? 0,
//     })
//     setFormError(null)
//     setIsFormOpen(true)
//   }

//   const closeForm = () => {
//     if (isSaving) return

//     setIsFormOpen(false)
//     setEditTarget(null)
//     resetForm()
//   }

//   const updateField = <K extends keyof CreateSupplierPayload>(
//     key: K,
//     value: CreateSupplierPayload[K],
//   ) => {
//     setFormData((previous) => ({
//       ...previous,
//       [key]: value,
//     }))
//   }

//   const handleSubmit = () => {
//     setFormError(null)

//     if (!formData.name?.trim()) {
//       setFormError(
//         t('Vui lòng nhập tên nhà cung cấp.', 'Please enter supplier name.'),
//       )
//       return
//     }

//     if (!formData.category?.trim()) {
//       setFormError(
//         t('Vui lòng chọn danh mục nguyên liệu.', 'Please select category.'),
//       )
//       return
//     }

//     const payload: CreateSupplierPayload = {
//       name: formData.name.trim(),
//       category: formData.category.trim(),
//       contactPerson: formData.contactPerson?.trim() || undefined,
//       phone: formData.phone?.trim() || undefined,
//       email: formData.email?.trim() || undefined,
//       address: formData.address?.trim() || undefined,
//       status: formData.status || 'ACTIVE',
//       rating: Number(formData.rating ?? 5),
//       inFlightOrders: Number(formData.inFlightOrders ?? 0),
//     }

//     if (editTarget) {
//       updateMutation.mutate({
//         id: editTarget.id,
//         payload,
//       })
//     } else {
//       createMutation.mutate(payload)
//     }
//   }

//   const handleExportCsv = async () => {
//     if (suppliers.length === 0) {
//       showToast(
//         t('Không có dữ liệu để xuất.', 'There is no data to export.'),
//         'error',
//       )
//       return
//     }

//     const headers = [
//       'ID',
//       'Supplier Name',
//       'Category',
//       'Contact Person',
//       'Phone',
//       'Email',
//       'Address',
//       'Status',
//       'Rating',
//       'In Flight Orders',
//     ]

//     const rows = suppliers.map((supplier) =>
//       [
//         escapeCsv(supplier.id),
//         escapeCsv(supplier.name),
//         escapeCsv(supplier.category),
//         escapeCsv(supplier.contactPerson),
//         escapeCsv(supplier.phone),
//         escapeCsv(supplier.email),
//         escapeCsv(supplier.address),
//         escapeCsv(supplier.status),
//         escapeCsv(supplier.rating),
//         escapeCsv(supplier.inFlightOrders),
//       ].join(','),
//     )

//     const csvContent = [
//       '\uFEFF' + headers.join(','),
//       ...rows,
//     ].join('\n')

//     try {
//       await Share.share({
//         title: 'ROMS Suppliers',
//         message: csvContent,
//       })
//     } catch {
//       showToast(
//         t('Không thể chia sẻ dữ liệu.', 'Unable to share data.'),
//         'error',
//       )
//     }
//   }

//   const handleDelete = () => {
//     if (!deleteTarget) return
//     deleteMutation.mutate(deleteTarget.id)
//   }

//   return (
//     <View style={styles.screen}>
//       <ScrollView
//         contentContainerStyle={styles.content}
//         keyboardShouldPersistTaps="handled"
//         refreshControl={
//           <RefreshControl
//             refreshing={suppliersQuery.isRefetching || statsQuery.isRefetching}
//             onRefresh={async () => {
//               await Promise.all([
//                 suppliersQuery.refetch(),
//                 statsQuery.refetch(),
//               ])
//             }}
//             tintColor="#ea580c"
//           />
//         }
//       >
//         <ManagerPageHeading
//           eyebrow={t('ĐỐI TÁC VẬN HÀNH & NGUỒN CUNG', 'SUPPLY CHAIN & LOGISTICS')}
//           title={t('Nhà Cung Cấp & Đối Tác', 'Suppliers & Vendors')}
//           description={t(
//             'Quản lý đối tác, phân loại ngành hàng nguyên liệu và theo dõi tiến độ giao nhận trong hệ thống ROMS.',
//             'Manage vendor records, product categories, and monitor in-flight orders with live database records.',
//           )}
//           actions={
//             <View style={styles.headerActions}>
//               <ActionButton
//                 label={t('Xuất CSV', 'Export CSV')}
//                 icon={Download}
//                 onPress={handleExportCsv}
//                 disabled={suppliers.length === 0}
//               />
//               <ActionButton
//                 label={t('Đăng ký nhà cung cấp', 'Register Supplier')}
//                 icon={Plus}
//                 onPress={openAddForm}
//                 variant="primary"
//               />
//             </View>
//           }
//         />

//         {/* KPI section */}
//         <View style={styles.kpiGrid}>
//           <ManagerKPI
//             icon={Store}
//             label={t('TỔNG NHÀ CUNG CẤP', 'TOTAL SUPPLIERS')}
//             value={String(stats?.totalSuppliers ?? suppliers.length)}
//             detail={`${t('Hoạt động', 'Active')}: ${stats?.activeSuppliers ?? suppliers.filter((s) => s.status === 'ACTIVE').length}`}
//             variant="success"
//           />

//           <ManagerKPI
//             icon={ShoppingBasket}
//             label={t('ĐƠN CHỜ GIAO', 'PENDING DELIVERIES')}
//             value={String(stats?.pendingDeliveries ?? 0)}
//             detail={t('Đang vận chuyển', 'In-flight orders')}
//           />

//           <ManagerKPI
//             icon={Sparkles}
//             label={t('ĐỐI TÁC ƯU TIÊN', 'PREFERRED VENDORS')}
//             value={String(preferredCount)}
//             detail={t('Đánh giá từ 4.8 sao', 'Rating of 4.8 or higher')}
//             variant="warning"
//           />

//           <ManagerKPI
//             icon={CheckCircle2}
//             label={t('TỶ LỆ ĐÁP ỨNG', 'FULFILLMENT RATE')}
//             value="99.2%"
//             detail={t('Chuẩn chỉ cam kết', 'On-time delivery')}
//             variant="success"
//           />
//         </View>

//         {/* Search */}
//         <View style={styles.filterPanel}>
//           <View style={styles.searchContainer}>
//             <Search size={18} color="#a8a29e" />
//             <TextInput
//               value={searchTerm}
//               onChangeText={setSearchTerm}
//               placeholder={t(
//                 'Tìm tên, người liên hệ, số điện thoại...',
//                 'Search name, contact, phone...',
//               )}
//               placeholderTextColor="#a8a29e"
//               style={styles.searchInput}
//               returnKeyType="search"
//             />
//             {searchTerm.length > 0 && (
//               <Pressable onPress={() => setSearchTerm('')} hitSlop={8}>
//                 <X size={18} color="#78716c" />
//               </Pressable>
//             )}
//           </View>

//           <View style={styles.filterTitleRow}>
//             <Text style={styles.filterLabel}>
//               {t('LỌC THEO DANH MỤC', 'FILTER BY CATEGORY')}
//             </Text>
//             <ChevronDown size={16} color="#78716c" />
//           </View>

//           <ScrollView
//             horizontal
//             showsHorizontalScrollIndicator={false}
//             contentContainerStyle={styles.categoryList}
//           >
//             {CATEGORIES.map((category) => {
//               const active = selectedCategory === category.key

//               return (
//                 <Pressable
//                   key={category.key}
//                   onPress={() => setSelectedCategory(category.key)}
//                   style={[
//                     styles.categoryChip,
//                     active && styles.categoryChipActive,
//                   ]}
//                 >
//                   <Text
//                     style={[
//                       styles.categoryChipText,
//                       active && styles.categoryChipTextActive,
//                     ]}
//                   >
//                     {isEn ? category.en : category.vi}
//                   </Text>
//                 </Pressable>
//               )
//             })}
//           </ScrollView>
//         </View>

//         {/* Supplier list */}
//         <View style={styles.listHeader}>
//           <View>
//             <Text style={styles.sectionTitle}>
//               {t('Danh sách nhà cung cấp', 'Supplier Directory')}
//             </Text>
//             <Text style={styles.sectionSubtitle}>
//               {t('Dữ liệu đồng bộ từ hệ thống', 'Live database records')}
//             </Text>
//           </View>

//           <View style={styles.countBadge}>
//             <Text style={styles.countBadgeText}>{suppliers.length}</Text>
//           </View>
//         </View>

//         {suppliersQuery.isLoading ? (
//           <View style={styles.stateCard}>
//             <ActivityIndicator size="large" color="#ea580c" />
//             <Text style={styles.stateText}>
//               {t(
//                 'Đang tải dữ liệu nhà cung cấp...',
//                 'Loading suppliers...',
//               )}
//             </Text>
//           </View>
//         ) : suppliersQuery.isError ? (
//           <View style={styles.stateCard}>
//             <AlertCircle size={30} color="#dc2626" />
//             <Text style={styles.stateTitle}>
//               {t('Không thể tải dữ liệu', 'Failed to load suppliers')}
//             </Text>
//             <Text style={styles.stateText}>
//               {t('Vui lòng kiểm tra kết nối và thử lại.', 'Please check your connection and try again.')}
//             </Text>
//             <Pressable
//               style={styles.retryButton}
//               onPress={() => suppliersQuery.refetch()}
//             >
//               <Text style={styles.retryButtonText}>
//                 {t('Thử lại', 'Retry')}
//               </Text>
//             </Pressable>
//           </View>
//         ) : suppliers.length === 0 ? (
//           <View style={styles.stateCard}>
//             <Store size={38} color="#d6d3d1" />
//             <Text style={styles.stateTitle}>
//               {t(
//                 'Không tìm thấy nhà cung cấp nào',
//                 'No suppliers found',
//               )}
//             </Text>
//             <Text style={styles.stateText}>
//               {searchTerm
//                 ? t(
//                     'Thử thay đổi từ khóa hoặc danh mục.',
//                     'Try adjusting your search or category.',
//                   )
//                 : t(
//                     'Đăng ký nhà cung cấp đầu tiên để bắt đầu.',
//                     'Register your first supplier to get started.',
//                   )}
//             </Text>
//           </View>
//         ) : (
//           <View style={styles.supplierList}>
//             {suppliers.map((supplier) => (
//               <View key={supplier.id} style={styles.supplierCard}>
//                 <View style={styles.supplierTopRow}>
//                   <View style={styles.supplierIdentity}>
//                     <View style={styles.supplierAvatar}>
//                       <Text style={styles.supplierAvatarText}>
//                         {supplier.name.slice(0, 2).toUpperCase()}
//                       </Text>
//                     </View>

//                     <View style={styles.supplierNameContainer}>
//                       <Text style={styles.supplierName} numberOfLines={2}>
//                         {supplier.name}
//                       </Text>
//                       <View style={styles.verifiedRow}>
//                         <Check size={12} color="#16a34a" />
//                         <Text style={styles.verifiedText}>
//                           {t('Đã xác thực', 'Verified Vendor')}
//                         </Text>
//                       </View>
//                     </View>
//                   </View>

//                   <View
//                     style={[
//                       styles.statusBadge,
//                       supplier.status === 'ACTIVE'
//                         ? styles.activeBadge
//                         : styles.inactiveBadge,
//                     ]}
//                   >
//                     <Text
//                       style={[
//                         styles.statusText,
//                         supplier.status === 'ACTIVE'
//                           ? styles.activeText
//                           : styles.inactiveText,
//                       ]}
//                     >
//                       {supplier.status === 'ACTIVE'
//                         ? t('Hoạt động', 'Active')
//                         : t('Tạm dừng', 'Inactive')}
//                     </Text>
//                   </View>
//                 </View>

//                 <View style={styles.categoryTag}>
//                   <Text style={styles.categoryTagText}>
//                     {supplier.category}
//                   </Text>
//                 </View>

//                 <View style={styles.supplierInfoGroup}>
//                   <View style={styles.infoRow}>
//                     <View style={styles.infoIcon}>
//                       <Phone size={14} color="#78716c" />
//                     </View>
//                     <View style={styles.infoContent}>
//                       <Text style={styles.infoLabel}>
//                         {t('Người liên hệ', 'Contact person')}
//                       </Text>
//                       <Text style={styles.infoValue}>
//                         {supplier.contactPerson || '---'}
//                       </Text>
//                       {!!supplier.phone && (
//                         <Text style={styles.infoSecondary}>
//                           {supplier.phone}
//                         </Text>
//                       )}
//                     </View>
//                   </View>

//                   <View style={styles.infoRow}>
//                     <View style={styles.infoIcon}>
//                       <Mail size={14} color="#78716c" />
//                     </View>
//                     <View style={styles.infoContent}>
//                       <Text style={styles.infoLabel}>Email</Text>
//                       <Text style={styles.infoValue} numberOfLines={2}>
//                         {supplier.email || '---'}
//                       </Text>
//                     </View>
//                   </View>

//                   <View style={styles.infoRow}>
//                     <View style={styles.infoIcon}>
//                       <MapPin size={14} color="#78716c" />
//                     </View>
//                     <View style={styles.infoContent}>
//                       <Text style={styles.infoLabel}>
//                         {t('Địa chỉ', 'Address')}
//                       </Text>
//                       <Text style={styles.infoValue} numberOfLines={2}>
//                         {supplier.address || '---'}
//                       </Text>
//                     </View>
//                   </View>
//                 </View>

//                 <View style={styles.supplierMetrics}>
//                   <View style={styles.metricItem}>
//                     <Text style={styles.metricLabel}>
//                       {t('ĐƠN ĐANG GIAO', 'IN-FLIGHT')}
//                     </Text>
//                     <View
//                       style={[
//                         styles.orderCountBadge,
//                         supplier.inFlightOrders > 0
//                           ? styles.orderCountActive
//                           : styles.orderCountInactive,
//                       ]}
//                     >
//                       <Text
//                         style={[
//                           styles.orderCountText,
//                           supplier.inFlightOrders > 0
//                             ? styles.orderCountTextActive
//                             : styles.orderCountTextInactive,
//                         ]}
//                       >
//                         {supplier.inFlightOrders}
//                       </Text>
//                     </View>
//                   </View>

//                   <View style={styles.metricItem}>
//                     <Text style={styles.metricLabel}>
//                       {t('ĐÁNH GIÁ', 'RATING')}
//                     </Text>
//                     <View style={styles.ratingBadge}>
//                       <Star size={13} color="#d97706" fill="#f59e0b" />
//                       <Text style={styles.ratingText}>
//                         {Number(supplier.rating || 5).toFixed(1)}
//                       </Text>
//                     </View>
//                   </View>
//                 </View>

//                 <View style={styles.cardActions}>
//                   <Pressable
//                     onPress={() => openEditForm(supplier)}
//                     style={styles.editButton}
//                   >
//                     <Edit2 size={15} color="#ea580c" />
//                     <Text style={styles.editButtonText}>
//                       {t('Chỉnh sửa', 'Edit')}
//                     </Text>
//                   </Pressable>

//                   <Pressable
//                     onPress={() => setDeleteTarget(supplier)}
//                     style={styles.deleteButton}
//                   >
//                     <Trash2 size={15} color="#dc2626" />
//                     <Text style={styles.deleteButtonText}>
//                       {t('Xóa', 'Delete')}
//                     </Text>
//                   </Pressable>
//                 </View>
//               </View>
//             ))}
//           </View>
//         )}

//         <View style={styles.footer}>
//           <Text style={styles.footerText}>
//             {t('Tổng cộng', 'Total')}:{' '}
//             <Text style={styles.footerStrong}>{suppliers.length}</Text>{' '}
//             {t('nhà cung cấp', 'suppliers')}
//           </Text>
//           <Text style={styles.footerHint}>
//             {t(
//               'Đồng bộ với Database PostgreSQL',
//               'Synced with PostgreSQL database',
//             )}
//           </Text>
//         </View>
//       </ScrollView>

//       {/* Add / Edit modal */}
//       <Modal
//         visible={isFormOpen}
//         transparent
//         animationType="slide"
//         onRequestClose={closeForm}
//       >
//         <View style={styles.modalOverlay}>
//           <View style={styles.formModal}>
//             <View style={styles.modalAccent} />

//             <View style={styles.modalHeader}>
//               <View style={styles.modalTitleContainer}>
//                 <Store size={20} color="#ea580c" />
//                 <Text style={styles.modalTitle}>
//                   {editTarget
//                     ? t('Chỉnh sửa nhà cung cấp', 'Edit Supplier')
//                     : t('Đăng ký nhà cung cấp mới', 'Register New Supplier')}
//                 </Text>
//               </View>

//               <Pressable onPress={closeForm} hitSlop={10} disabled={isSaving}>
//                 <X size={22} color="#78716c" />
//               </Pressable>
//             </View>

//             <ScrollView
//               style={styles.formScroll}
//               contentContainerStyle={styles.formContent}
//               keyboardShouldPersistTaps="handled"
//             >
//               {formError && (
//                 <View style={styles.formError}>
//                   <AlertCircle size={17} color="#dc2626" />
//                   <Text style={styles.formErrorText}>{formError}</Text>
//                 </View>
//               )}

//               <FormField
//                 label={t('Tên nhà cung cấp *', 'Supplier Name *')}
//                 value={formData.name || ''}
//                 onChangeText={(value) => updateField('name', value)}
//                 placeholder="VD: Green Meadow Farms"
//               />

//               <Text style={styles.fieldLabel}>
//                 {t('Danh mục nguyên liệu *', 'Category *')}
//               </Text>

//               <View style={styles.formCategoryList}>
//                 {CATEGORIES.filter((item) => item.key !== 'ALL').map((item) => (
//                   <Pressable
//                     key={item.key}
//                     onPress={() => updateField('category', item.key)}
//                     style={[
//                       styles.formCategoryOption,
//                       formData.category === item.key &&
//                         styles.formCategoryOptionActive,
//                     ]}
//                   >
//                     <Text
//                       style={[
//                         styles.formCategoryText,
//                         formData.category === item.key &&
//                           styles.formCategoryTextActive,
//                       ]}
//                     >
//                       {isEn ? item.en : item.vi}
//                     </Text>
//                     {formData.category === item.key && (
//                       <Check size={15} color="#ea580c" />
//                     )}
//                   </Pressable>
//                 ))}
//               </View>

//               <FormField
//                 label={t('Người liên hệ', 'Contact Person')}
//                 value={formData.contactPerson || ''}
//                 onChangeText={(value) => updateField('contactPerson', value)}
//                 placeholder="Nguyễn Văn A"
//               />

//               <FormField
//                 label={t('Số điện thoại', 'Phone Number')}
//                 value={formData.phone || ''}
//                 onChangeText={(value) => updateField('phone', value)}
//                 placeholder="0901234567"
//                 keyboardType="phone-pad"
//               />

//               <FormField
//                 label={t('Email liên hệ', 'Email')}
//                 value={formData.email || ''}
//                 onChangeText={(value) => updateField('email', value)}
//                 placeholder="contact@supplier.com"
//                 keyboardType="email-address"
//               />

//               <FormField
//                 label={t('Địa chỉ trụ sở / kho', 'Address')}
//                 value={formData.address || ''}
//                 onChangeText={(value) => updateField('address', value)}
//                 placeholder="123 Đường Nông Trại, Đà Lạt"
//                 multiline
//               />

//               <FormField
//                 label={t('Đánh giá sao (1.0 - 5.0)', 'Rating (1.0 - 5.0)')}
//                 value={String(formData.rating ?? 5)}
//                 onChangeText={(value) =>
//                   updateField('rating', Math.min(5, Math.max(1, Number(value) || 1)))
//                 }
//                 keyboardType="numeric"
//               />

//               <FormField
//                 label={t('Đơn hàng đang giao', 'In-Flight Orders')}
//                 value={String(formData.inFlightOrders ?? 0)}
//                 onChangeText={(value) =>
//                   updateField('inFlightOrders', Math.max(0, Number.parseInt(value, 10) || 0))
//                 }
//                 keyboardType="numeric"
//               />

//               <Text style={styles.fieldLabel}>
//                 {t('Trạng thái hợp tác', 'Partnership Status')}
//               </Text>

//               <View style={styles.statusOptions}>
//                 <Pressable
//                   onPress={() => updateField('status', 'ACTIVE')}
//                   style={[
//                     styles.statusOption,
//                     formData.status === 'ACTIVE' && styles.statusOptionActive,
//                   ]}
//                 >
//                   <CheckCircle2
//                     size={16}
//                     color={formData.status === 'ACTIVE' ? '#15803d' : '#78716c'}
//                   />
//                   <Text
//                     style={[
//                       styles.statusOptionText,
//                       formData.status === 'ACTIVE' && styles.statusOptionTextActive,
//                     ]}
//                   >
//                     {t('Hoạt động', 'Active')}
//                   </Text>
//                 </Pressable>

//                 <Pressable
//                   onPress={() => updateField('status', 'INACTIVE')}
//                   style={[
//                     styles.statusOption,
//                     formData.status === 'INACTIVE' && styles.statusOptionInactive,
//                   ]}
//                 >
//                   <X
//                     size={16}
//                     color={formData.status === 'INACTIVE' ? '#57534e' : '#78716c'}
//                   />
//                   <Text style={styles.statusOptionText}>
//                     {t('Tạm ngừng', 'Inactive')}
//                   </Text>
//                 </Pressable>
//               </View>
//             </ScrollView>

//             <View style={styles.modalFooter}>
//               <Pressable
//                 onPress={closeForm}
//                 disabled={isSaving}
//                 style={styles.cancelButton}
//               >
//                 <Text style={styles.cancelButtonText}>
//                   {t('Hủy bỏ', 'Cancel')}
//                 </Text>
//               </Pressable>

//               <Pressable
//                 onPress={handleSubmit}
//                 disabled={isSaving}
//                 style={[
//                   styles.submitButton,
//                   isSaving && styles.disabledButton,
//                 ]}
//               >
//                 {isSaving ? (
//                   <ActivityIndicator size="small" color="#ffffff" />
//                 ) : (
//                   <Check size={17} color="#ffffff" />
//                 )}
//                 <Text style={styles.submitButtonText}>
//                   {isSaving
//                     ? t('Đang lưu...', 'Saving...')
//                     : editTarget
//                       ? t('Lưu thay đổi', 'Save Changes')
//                       : t('Đăng ký ngay', 'Register')}
//                 </Text>
//               </Pressable>
//             </View>
//           </View>
//         </View>
//       </Modal>

//       {/* Delete confirmation modal */}
//       <Modal
//         visible={!!deleteTarget}
//         transparent
//         animationType="fade"
//         onRequestClose={() => {
//           if (!deleteMutation.isPending) setDeleteTarget(null)
//         }}
//       >
//         <View style={styles.modalOverlay}>
//           <View style={styles.deleteModal}>
//             <View style={styles.deleteIconContainer}>
//               <Trash2 size={24} color="#dc2626" />
//             </View>

//             <Text style={styles.deleteTitle}>
//               {t('Xác nhận xóa nhà cung cấp', 'Delete Supplier')}
//             </Text>

//             <Text style={styles.deleteDescription}>
//               {t(
//                 `Bạn có chắc chắn muốn xóa "${deleteTarget?.name ?? ''}" khỏi hệ thống không?`,
//                 `Are you sure you want to delete "${deleteTarget?.name ?? ''}"?`,
//               )}
//             </Text>

//             <View style={styles.deleteActions}>
//               <Pressable
//                 onPress={() => setDeleteTarget(null)}
//                 disabled={deleteMutation.isPending}
//                 style={styles.cancelButton}
//               >
//                 <Text style={styles.cancelButtonText}>
//                   {t('Hủy bỏ', 'Cancel')}
//                 </Text>
//               </Pressable>

//               <Pressable
//                 onPress={handleDelete}
//                 disabled={deleteMutation.isPending}
//                 style={[
//                   styles.confirmDeleteButton,
//                   deleteMutation.isPending && styles.disabledButton,
//                 ]}
//               >
//                 {deleteMutation.isPending ? (
//                   <ActivityIndicator size="small" color="#ffffff" />
//                 ) : (
//                   <Trash2 size={16} color="#ffffff" />
//                 )}
//                 <Text style={styles.submitButtonText}>
//                   {deleteMutation.isPending
//                     ? t('Đang xóa...', 'Deleting...')
//                     : t('Xác nhận xóa', 'Confirm Delete')}
//                 </Text>
//               </Pressable>
//             </View>
//           </View>
//         </View>
//       </Modal>

//       {/* Toast */}
//       {toast && (
//         <View
//           style={[
//             styles.toast,
//             toast.type === 'success' ? styles.toastSuccess : styles.toastError,
//           ]}
//         >
//           {toast.type === 'success' ? (
//             <CheckCircle2 size={19} color="#15803d" />
//           ) : (
//             <AlertCircle size={19} color="#dc2626" />
//           )}

//           <Text
//             style={[
//               styles.toastText,
//               toast.type === 'success'
//                 ? styles.toastSuccessText
//                 : styles.toastErrorText,
//             ]}
//           >
//             {toast.message}
//           </Text>

//           <Pressable onPress={() => setToast(null)} hitSlop={8}>
//             <X size={17} color="#78716c" />
//           </Pressable>
//         </View>
//       )}
//     </View>
//   )
// }

// const styles = StyleSheet.create({
//   screen: {
//     flex: 1,
//     backgroundColor: '#f7f5f2',
//   },
//   content: {
//     padding: 20,
//     paddingBottom: 42,
//     gap: 20,
//   },

//   headerActions: {
//     flexDirection: 'row',
//     flexWrap: 'wrap',
//     gap: 8,
//   },
//   actionButton: {
//     minHeight: 42,
//     paddingHorizontal: 13,
//     paddingVertical: 10,
//     borderRadius: 10,
//     borderWidth: 1,
//     borderColor: '#d5cec5',
//     backgroundColor: '#ffffff',
//     flexDirection: 'row',
//     alignItems: 'center',
//     justifyContent: 'center',
//     gap: 7,
//   },
//   primaryButton: {
//     backgroundColor: '#ea580c',
//     borderColor: '#ea580c',
//   },
//   dangerButton: {
//     backgroundColor: '#dc2626',
//     borderColor: '#dc2626',
//   },
//   actionButtonText: {
//     color: '#423d37',
//     fontSize: 12,
//     fontWeight: '700',
//   },
//   lightButtonText: {
//     color: '#ffffff',
//   },
//   disabledButton: {
//     opacity: 0.5,
//   },
//   pressedButton: {
//     opacity: 0.75,
//   },

//   kpiGrid: {
//     flexDirection: 'row',
//     flexWrap: 'wrap',
//     gap: 12,
//   },

//   filterPanel: {
//     backgroundColor: '#ffffff',
//     borderWidth: 1,
//     borderColor: '#e7e2dc',
//     borderRadius: 14,
//     padding: 14,
//     gap: 14,
//   },
//   searchContainer: {
//     minHeight: 46,
//     borderRadius: 10,
//     borderWidth: 1,
//     borderColor: '#d9d2c9',
//     backgroundColor: '#fbf9f6',
//     flexDirection: 'row',
//     alignItems: 'center',
//     paddingHorizontal: 12,
//     gap: 9,
//   },
//   searchInput: {
//     flex: 1,
//     color: '#1a1714',
//     fontSize: 13,
//     paddingVertical: 10,
//   },
//   filterTitleRow: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     justifyContent: 'space-between',
//   },
//   filterLabel: {
//     color: '#78716c',
//     fontSize: 10,
//     fontWeight: '800',
//     letterSpacing: 0.8,
//   },
//   categoryList: {
//     gap: 8,
//     paddingRight: 4,
//   },
//   categoryChip: {
//     borderRadius: 9,
//     borderWidth: 1,
//     borderColor: '#e7e2dc',
//     backgroundColor: '#faf8f5',
//     paddingHorizontal: 12,
//     paddingVertical: 9,
//   },
//   categoryChipActive: {
//     backgroundColor: '#fff7ed',
//     borderColor: '#fdba74',
//   },
//   categoryChipText: {
//     color: '#57534e',
//     fontSize: 12,
//     fontWeight: '600',
//   },
//   categoryChipTextActive: {
//     color: '#c2410c',
//     fontWeight: '800',
//   },

//   listHeader: {
//     flexDirection: 'row',
//     justifyContent: 'space-between',
//     alignItems: 'center',
//   },
//   sectionTitle: {
//     color: '#1a1714',
//     fontSize: 18,
//     fontWeight: '800',
//   },
//   sectionSubtitle: {
//     color: '#78716c',
//     fontSize: 12,
//     marginTop: 4,
//   },
//   countBadge: {
//     minWidth: 34,
//     height: 30,
//     paddingHorizontal: 9,
//     borderRadius: 9,
//     backgroundColor: '#fff7ed',
//     borderWidth: 1,
//     borderColor: '#fed7aa',
//     justifyContent: 'center',
//     alignItems: 'center',
//   },
//   countBadgeText: {
//     color: '#c2410c',
//     fontWeight: '800',
//     fontSize: 13,
//   },

//   supplierList: {
//     gap: 12,
//   },
//   supplierCard: {
//     backgroundColor: '#ffffff',
//     borderWidth: 1,
//     borderColor: '#e7e2dc',
//     borderRadius: 14,
//     padding: 15,
//     gap: 14,
//   },
//   supplierTopRow: {
//     flexDirection: 'row',
//     justifyContent: 'space-between',
//     alignItems: 'flex-start',
//     gap: 10,
//   },
//   supplierIdentity: {
//     flex: 1,
//     flexDirection: 'row',
//     alignItems: 'center',
//     gap: 11,
//   },
//   supplierAvatar: {
//     width: 43,
//     height: 43,
//     borderRadius: 11,
//     backgroundColor: '#fff7ed',
//     borderWidth: 1,
//     borderColor: '#fed7aa',
//     justifyContent: 'center',
//     alignItems: 'center',
//   },
//   supplierAvatarText: {
//     color: '#ea580c',
//     fontSize: 14,
//     fontWeight: '900',
//   },
//   supplierNameContainer: {
//     flex: 1,
//     gap: 5,
//   },
//   supplierName: {
//     color: '#1a1714',
//     fontSize: 14,
//     fontWeight: '800',
//   },
//   verifiedRow: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     gap: 4,
//   },
//   verifiedText: {
//     color: '#16a34a',
//     fontSize: 10,
//     fontWeight: '700',
//   },
//   statusBadge: {
//     paddingHorizontal: 9,
//     paddingVertical: 5,
//     borderRadius: 20,
//     borderWidth: 1,
//   },
//   activeBadge: {
//     backgroundColor: '#f0fdf4',
//     borderColor: '#bbf7d0',
//   },
//   inactiveBadge: {
//     backgroundColor: '#f5f5f4',
//     borderColor: '#e7e5e4',
//   },
//   statusText: {
//     fontSize: 10,
//     fontWeight: '800',
//   },
//   activeText: {
//     color: '#15803d',
//   },
//   inactiveText: {
//     color: '#57534e',
//   },
//   categoryTag: {
//     alignSelf: 'flex-start',
//     backgroundColor: '#f5f2ed',
//     borderWidth: 1,
//     borderColor: '#e5e0d8',
//     borderRadius: 8,
//     paddingHorizontal: 10,
//     paddingVertical: 6,
//   },
//   categoryTagText: {
//     color: '#5c544d',
//     fontSize: 11,
//     fontWeight: '700',
//   },

//   supplierInfoGroup: {
//     gap: 12,
//   },
//   infoRow: {
//     flexDirection: 'row',
//     alignItems: 'flex-start',
//     gap: 10,
//   },
//   infoIcon: {
//     width: 29,
//     height: 29,
//     borderRadius: 8,
//     backgroundColor: '#f5f5f4',
//     alignItems: 'center',
//     justifyContent: 'center',
//   },
//   infoContent: {
//     flex: 1,
//     gap: 2,
//   },
//   infoLabel: {
//     color: '#a8a29e',
//     fontSize: 10,
//     fontWeight: '700',
//   },
//   infoValue: {
//     color: '#423d37',
//     fontSize: 12,
//     fontWeight: '600',
//   },
//   infoSecondary: {
//     color: '#78716c',
//     fontSize: 11,
//   },

//   supplierMetrics: {
//     flexDirection: 'row',
//     gap: 12,
//     borderTopWidth: 1,
//     borderTopColor: '#f0ebe4',
//     paddingTop: 12,
//   },
//   metricItem: {
//     flex: 1,
//     gap: 7,
//   },
//   metricLabel: {
//     color: '#a8a29e',
//     fontSize: 9,
//     fontWeight: '800',
//     letterSpacing: 0.5,
//   },
//   orderCountBadge: {
//     alignSelf: 'flex-start',
//     minWidth: 32,
//     paddingHorizontal: 10,
//     paddingVertical: 5,
//     borderRadius: 20,
//     alignItems: 'center',
//   },
//   orderCountActive: {
//     backgroundColor: '#eff6ff',
//   },
//   orderCountInactive: {
//     backgroundColor: '#f5f5f4',
//   },
//   orderCountText: {
//     fontSize: 12,
//     fontWeight: '800',
//   },
//   orderCountTextActive: {
//     color: '#1d4ed8',
//   },
//   orderCountTextInactive: {
//     color: '#78716c',
//   },
//   ratingBadge: {
//     alignSelf: 'flex-start',
//     flexDirection: 'row',
//     alignItems: 'center',
//     gap: 5,
//     backgroundColor: '#fffbeb',
//     borderWidth: 1,
//     borderColor: '#fde68a',
//     borderRadius: 8,
//     paddingHorizontal: 9,
//     paddingVertical: 5,
//   },
//   ratingText: {
//     color: '#92400e',
//     fontSize: 12,
//     fontWeight: '800',
//   },

//   cardActions: {
//     flexDirection: 'row',
//     gap: 9,
//     borderTopWidth: 1,
//     borderTopColor: '#f0ebe4',
//     paddingTop: 12,
//   },
//   editButton: {
//     flex: 1,
//     flexDirection: 'row',
//     alignItems: 'center',
//     justifyContent: 'center',
//     gap: 7,
//     borderRadius: 9,
//     borderWidth: 1,
//     borderColor: '#fed7aa',
//     backgroundColor: '#fff7ed',
//     paddingVertical: 10,
//   },
//   editButtonText: {
//     color: '#c2410c',
//     fontSize: 12,
//     fontWeight: '700',
//   },
//   deleteButton: {
//     flex: 1,
//     flexDirection: 'row',
//     alignItems: 'center',
//     justifyContent: 'center',
//     gap: 7,
//     borderRadius: 9,
//     borderWidth: 1,
//     borderColor: '#fecaca',
//     backgroundColor: '#fef2f2',
//     paddingVertical: 10,
//   },
//   deleteButtonText: {
//     color: '#dc2626',
//     fontSize: 12,
//     fontWeight: '700',
//   },

//   stateCard: {
//     minHeight: 190,
//     padding: 24,
//     backgroundColor: '#ffffff',
//     borderWidth: 1,
//     borderColor: '#e7e2dc',
//     borderRadius: 14,
//     alignItems: 'center',
//     justifyContent: 'center',
//     gap: 12,
//   },
//   stateTitle: {
//     color: '#1a1714',
//     fontSize: 15,
//     fontWeight: '800',
//     textAlign: 'center',
//   },
//   stateText: {
//     color: '#78716c',
//     fontSize: 12,
//     textAlign: 'center',
//     lineHeight: 19,
//   },
//   retryButton: {
//     paddingHorizontal: 18,
//     paddingVertical: 9,
//     borderRadius: 9,
//     backgroundColor: '#fff7ed',
//     borderWidth: 1,
//     borderColor: '#fed7aa',
//   },
//   retryButtonText: {
//     color: '#c2410c',
//     fontSize: 12,
//     fontWeight: '800',
//   },

//   footer: {
//     borderTopWidth: 1,
//     borderTopColor: '#e7e2dc',
//     paddingTop: 13,
//     gap: 5,
//   },
//   footerText: {
//     color: '#78716c',
//     fontSize: 11,
//   },
//   footerStrong: {
//     color: '#1a1714',
//     fontWeight: '900',
//   },
//   footerHint: {
//     color: '#a8a29e',
//     fontSize: 10,
//   },

//   modalOverlay: {
//     flex: 1,
//     backgroundColor: 'rgba(28, 25, 23, 0.55)',
//     justifyContent: 'center',
//     alignItems: 'center',
//     padding: 16,
//   },
//   formModal: {
//     width: '100%',
//     maxWidth: 520,
//     maxHeight: '92%',
//     backgroundColor: '#ffffff',
//     borderRadius: 18,
//     overflow: 'hidden',
//   },
//   modalAccent: {
//     height: 5,
//     backgroundColor: '#ea580c',
//   },
//   modalHeader: {
//     minHeight: 60,
//     paddingHorizontal: 17,
//     borderBottomWidth: 1,
//     borderBottomColor: '#e7e2dc',
//     flexDirection: 'row',
//     alignItems: 'center',
//     justifyContent: 'space-between',
//     gap: 10,
//   },
//   modalTitleContainer: {
//     flex: 1,
//     flexDirection: 'row',
//     alignItems: 'center',
//     gap: 9,
//   },
//   modalTitle: {
//     flex: 1,
//     color: '#1a1714',
//     fontSize: 15,
//     fontWeight: '800',
//   },
//   formScroll: {
//     flexGrow: 0,
//   },
//   formContent: {
//     padding: 17,
//     gap: 13,
//   },
//   fieldContainer: {
//     gap: 7,
//   },
//   fieldLabel: {
//     color: '#423d37',
//     fontSize: 12,
//     fontWeight: '800',
//   },
//   input: {
//     minHeight: 44,
//     borderWidth: 1,
//     borderColor: '#d9d2c9',
//     borderRadius: 10,
//     backgroundColor: '#fbf9f6',
//     color: '#1a1714',
//     paddingHorizontal: 12,
//     paddingVertical: 10,
//     fontSize: 13,
//   },
//   multilineInput: {
//     minHeight: 75,
//   },
//   formCategoryList: {
//     gap: 7,
//   },
//   formCategoryOption: {
//     minHeight: 39,
//     borderWidth: 1,
//     borderColor: '#e7e2dc',
//     borderRadius: 9,
//     paddingHorizontal: 11,
//     paddingVertical: 8,
//     flexDirection: 'row',
//     alignItems: 'center',
//     justifyContent: 'space-between',
//     backgroundColor: '#ffffff',
//   },
//   formCategoryOptionActive: {
//     borderColor: '#fdba74',
//     backgroundColor: '#fff7ed',
//   },
//   formCategoryText: {
//     flex: 1,
//     color: '#57534e',
//     fontSize: 12,
//     fontWeight: '600',
//   },
//   formCategoryTextActive: {
//     color: '#c2410c',
//     fontWeight: '800',
//   },
//   statusOptions: {
//     flexDirection: 'row',
//     gap: 9,
//   },
//   statusOption: {
//     flex: 1,
//     minHeight: 42,
//     borderRadius: 9,
//     borderWidth: 1,
//     borderColor: '#e7e2dc',
//     backgroundColor: '#fafaf9',
//     flexDirection: 'row',
//     alignItems: 'center',
//     justifyContent: 'center',
//     gap: 7,
//   },
//   statusOptionActive: {
//     borderColor: '#86efac',
//     backgroundColor: '#f0fdf4',
//   },
//   statusOptionInactive: {
//     borderColor: '#d6d3d1',
//     backgroundColor: '#f5f5f4',
//   },
//   statusOptionText: {
//     color: '#57534e',
//     fontSize: 11,
//     fontWeight: '700',
//   },
//   statusOptionTextActive: {
//     color: '#15803d',
//   },
//   formError: {
//     padding: 11,
//     borderRadius: 9,
//     borderWidth: 1,
//     borderColor: '#fecaca',
//     backgroundColor: '#fef2f2',
//     flexDirection: 'row',
//     alignItems: 'flex-start',
//     gap: 8,
//   },
//   formErrorText: {
//     flex: 1,
//     color: '#b91c1c',
//     fontSize: 12,
//     lineHeight: 18,
//   },
//   modalFooter: {
//     padding: 14,
//     borderTopWidth: 1,
//     borderTopColor: '#e7e2dc',
//     flexDirection: 'row',
//     justifyContent: 'flex-end',
//     gap: 9,
//   },
//   cancelButton: {
//     minHeight: 42,
//     paddingHorizontal: 15,
//     borderRadius: 9,
//     borderWidth: 1,
//     borderColor: '#d5cec5',
//     backgroundColor: '#ffffff',
//     alignItems: 'center',
//     justifyContent: 'center',
//   },
//   cancelButtonText: {
//     color: '#423d37',
//     fontSize: 12,
//     fontWeight: '700',
//   },
//   submitButton: {
//     minHeight: 42,
//     paddingHorizontal: 15,
//     borderRadius: 9,
//     backgroundColor: '#ea580c',
//     flexDirection: 'row',
//     alignItems: 'center',
//     justifyContent: 'center',
//     gap: 7,
//   },
//   submitButtonText: {
//     color: '#ffffff',
//     fontSize: 12,
//     fontWeight: '800',
//   },

//   deleteModal: {
//     width: '100%',
//     maxWidth: 390,
//     padding: 22,
//     borderRadius: 17,
//     backgroundColor: '#ffffff',
//     alignItems: 'center',
//   },
//   deleteIconContainer: {
//     width: 53,
//     height: 53,
//     borderRadius: 14,
//     backgroundColor: '#fef2f2',
//     borderWidth: 1,
//     borderColor: '#fecaca',
//     alignItems: 'center',
//     justifyContent: 'center',
//     marginBottom: 14,
//   },
//   deleteTitle: {
//     color: '#1a1714',
//     fontSize: 17,
//     fontWeight: '900',
//     textAlign: 'center',
//   },
//   deleteDescription: {
//     color: '#78716c',
//     fontSize: 13,
//     lineHeight: 20,
//     textAlign: 'center',
//     marginTop: 9,
//   },
//   deleteActions: {
//     flexDirection: 'row',
//     gap: 9,
//     marginTop: 22,
//     width: '100%',
//   },
//   confirmDeleteButton: {
//     flex: 1,
//     minHeight: 42,
//     paddingHorizontal: 10,
//     borderRadius: 9,
//     backgroundColor: '#dc2626',
//     flexDirection: 'row',
//     alignItems: 'center',
//     justifyContent: 'center',
//     gap: 6,
//   },

//   toast: {
//     position: 'absolute',
//     bottom: 22,
//     left: 16,
//     right: 16,
//     minHeight: 54,
//     paddingHorizontal: 14,
//     paddingVertical: 11,
//     borderRadius: 12,
//     borderWidth: 1,
//     flexDirection: 'row',
//     alignItems: 'center',
//     gap: 10,
//     elevation: 5,
//   },
//   toastSuccess: {
//     backgroundColor: '#f0fdf4',
//     borderColor: '#bbf7d0',
//   },
//   toastError: {
//     backgroundColor: '#fef2f2',
//     borderColor: '#fecaca',
//   },
//   toastText: {
//     flex: 1,
//     fontSize: 12,
//     fontWeight: '700',
//   },
//   toastSuccessText: {
//     color: '#166534',
//   },
//   toastErrorText: {
//     color: '#b91c1c',
//   },
// })
import { useMemo, useState } from 'react'
import {
  ActivityIndicator,
  Modal,
  Pressable,
  RefreshControl,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native'
import {
  AlertCircle,
  Check,
  CheckCircle2,
  ChevronDown,
  Download,
  Edit2,
  Mail,
  MapPin,
  Phone,
  Plus,
  Search,
  ShoppingBasket,
  Sparkles,
  Star,
  Store,
  Trash2,
  X,
} from 'lucide-react-native'
import {
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query'

import ManagerLayout from '@/components/manager/ManagerLayout'
import ManagerPageHeading from '@/components/manager/ManagerPageHeading'
import ManagerKPI from '@/components/manager/ManagerKPI'
import { useManagerLocale } from '@/contexts/ManagerLocaleContext'
import {
  suppliersService,
  type Supplier,
  type CreateSupplierPayload,
  type UpdateSupplierPayload,
} from '@/services/modules/suppliersService'

const CATEGORIES = [
  { key: 'ALL', vi: 'Tất cả danh mục', en: 'All Categories' },
  { key: 'Rau củ quả tươi', vi: 'Rau củ quả tươi', en: 'Fresh Produce' },
  { key: 'Hải sản tươi', vi: 'Hải sản tươi', en: 'Fresh Seafood' },
  { key: 'Gia cầm & Trứng', vi: 'Gia cầm & Trứng', en: 'Poultry & Eggs' },
  { key: 'Thịt bò & Heo', vi: 'Thịt bò & Heo', en: 'Meat & Pork' },
  { key: 'Bơ sữa & Phô mai', vi: 'Bơ sữa & Phô mai', en: 'Dairy & Cheese' },
  { key: 'Gia vị & Thảo mộc', vi: 'Gia vị & Thảo mộc', en: 'Herbs & Spices' },
  {
    key: 'Đồ khô & Gia vị truyền thống',
    vi: 'Đồ khô & Bột',
    en: 'Dry Goods & Seasoning',
  },
  {
    key: 'Vật tư tiêu hao',
    vi: 'Vật tư tiêu hao',
    en: 'Disposables & Packaging',
  },
]

const INITIAL_FORM: CreateSupplierPayload = {
  name: '',
  category: 'Rau củ quả tươi',
  contactPerson: '',
  phone: '',
  email: '',
  address: '',
  status: 'ACTIVE',
  rating: 5,
  inFlightOrders: 0,
}

type ToastState = {
  message: string
  type: 'success' | 'error'
} | null

interface FieldProps {
  label: string
  value: string
  onChangeText: (value: string) => void
  placeholder?: string
  keyboardType?: 'default' | 'email-address' | 'phone-pad' | 'numeric'
  multiline?: boolean
}

function FormField({
  label,
  value,
  onChangeText,
  placeholder,
  keyboardType = 'default',
  multiline = false,
}: FieldProps) {
  return (
    <View style={styles.fieldContainer}>
      <Text style={styles.fieldLabel}>{label}</Text>
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor="#a8a29e"
        keyboardType={keyboardType}
        autoCapitalize={keyboardType === 'email-address' ? 'none' : 'sentences'}
        multiline={multiline}
        textAlignVertical={multiline ? 'top' : 'center'}
        style={[styles.input, multiline && styles.multilineInput]}
      />
    </View>
  )
}

interface ActionButtonProps {
  label: string
  icon: typeof Plus
  onPress: () => void
  variant?: 'primary' | 'secondary' | 'danger'
  disabled?: boolean
}

function ActionButton({
  label,
  icon: Icon,
  onPress,
  variant = 'secondary',
  disabled = false,
}: ActionButtonProps) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => [
        styles.actionButton,
        variant === 'primary' && styles.primaryButton,
        variant === 'danger' && styles.dangerButton,
        disabled && styles.disabledButton,
        pressed && !disabled && styles.pressedButton,
      ]}
    >
      <Icon
        size={16}
        color={variant === 'primary' || variant === 'danger' ? '#ffffff' : '#57534e'}
      />
      <Text
        style={[
          styles.actionButtonText,
          (variant === 'primary' || variant === 'danger') && styles.lightButtonText,
        ]}
      >
        {label}
      </Text>
    </Pressable>
  )
}

function getErrorMessage(error: unknown, fallback: string) {
  const err = error as {
    response?: {
      data?: {
        message?: string | string[]
      }
    }
  }

  const message = err?.response?.data?.message
  if (Array.isArray(message)) return message.join(', ')
  return message || fallback
}

function escapeCsv(value: string | number | null | undefined) {
  const text = String(value ?? '')
  return `"${text.replace(/"/g, '""')}"`
}

export default function SuppliersScreen() {
  const { isEn, t } = useManagerLocale()
  const queryClient = useQueryClient()

  const [searchTerm, setSearchTerm] = useState('')
  const [selectedCategory, setSelectedCategory] = useState('ALL')
  const [isFormOpen, setIsFormOpen] = useState(false)
  const [editTarget, setEditTarget] = useState<Supplier | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<Supplier | null>(null)
  const [formData, setFormData] = useState<CreateSupplierPayload>({ ...INITIAL_FORM })
  const [formError, setFormError] = useState<string | null>(null)
  const [toast, setToast] = useState<ToastState>(null)

  const showToast = (message: string, type: 'success' | 'error' = 'success') => {
    setToast({ message, type })
  }

  const suppliersQuery = useQuery({
    queryKey: ['suppliers', searchTerm, selectedCategory],
    queryFn: () => suppliersService.getAll(searchTerm, selectedCategory),
  })

  const statsQuery = useQuery({
    queryKey: ['suppliers-stats'],
    queryFn: suppliersService.getStats,
  })

  const suppliers = suppliersQuery.data ?? []
  const stats = statsQuery.data

  const createMutation = useMutation({
    mutationFn: (payload: CreateSupplierPayload) => suppliersService.create(payload),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['suppliers'] })
      await queryClient.invalidateQueries({ queryKey: ['suppliers-stats'] })
      setIsFormOpen(false)
      setEditTarget(null)
      setFormData({ ...INITIAL_FORM })
      setFormError(null)
      showToast(t('Đăng ký nhà cung cấp thành công!', 'Supplier registered successfully!'))
    },
    onError: (error: unknown) => {
      setFormError(getErrorMessage(error, t('Không thể thêm nhà cung cấp.', 'Failed to add supplier.')))
    },
  })

  const updateMutation = useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: UpdateSupplierPayload }) =>
      suppliersService.update(id, payload),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['suppliers'] })
      await queryClient.invalidateQueries({ queryKey: ['suppliers-stats'] })
      setIsFormOpen(false)
      setEditTarget(null)
      setFormData({ ...INITIAL_FORM })
      setFormError(null)
      showToast(t('Cập nhật nhà cung cấp thành công!', 'Supplier updated successfully!'))
    },
    onError: (error: unknown) => {
      setFormError(getErrorMessage(error, t('Không thể cập nhật nhà cung cấp.', 'Failed to update supplier.')))
    },
  })

  const deleteMutation = useMutation({
    mutationFn: (id: string) => suppliersService.delete(id),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['suppliers'] })
      await queryClient.invalidateQueries({ queryKey: ['suppliers-stats'] })
      setDeleteTarget(null)
      showToast(t('Đã xóa nhà cung cấp.', 'Supplier deleted successfully.'))
    },
    onError: (error: unknown) => {
      showToast(getErrorMessage(error, t('Không thể xóa nhà cung cấp.', 'Failed to delete supplier.')), 'error')
    },
  })

  const isSaving = createMutation.isPending || updateMutation.isPending

  const preferredCount = useMemo(
    () => stats?.preferredVendors ?? suppliers.filter((supplier) => Number(supplier.rating) >= 4.8).length,
    [stats?.preferredVendors, suppliers],
  )

  const resetForm = () => {
    setFormData({ ...INITIAL_FORM })
    setFormError(null)
  }

  const openAddForm = () => {
    setEditTarget(null)
    resetForm()
    setIsFormOpen(true)
  }

  const openEditForm = (supplier: Supplier) => {
    setEditTarget(supplier)
    setFormData({
      name: supplier.name,
      category: supplier.category,
      contactPerson: supplier.contactPerson || '',
      phone: supplier.phone || '',
      email: supplier.email || '',
      address: supplier.address || '',
      status: supplier.status || 'ACTIVE',
      rating: supplier.rating ?? 5,
      inFlightOrders: supplier.inFlightOrders ?? 0,
    })
    setFormError(null)
    setIsFormOpen(true)
  }

  const closeForm = () => {
    if (isSaving) return
    setIsFormOpen(false)
    setEditTarget(null)
    resetForm()
  }

  const updateField = <K extends keyof CreateSupplierPayload>(
    key: K,
    value: CreateSupplierPayload[K],
  ) => {
    setFormData((previous) => ({ ...previous, [key]: value }))
  }

  const handleSubmit = () => {
    setFormError(null)

    if (!formData.name?.trim()) {
      setFormError(t('Vui lòng nhập tên nhà cung cấp.', 'Please enter supplier name.'))
      return
    }
    if (!formData.category?.trim()) {
      setFormError(t('Vui lòng chọn danh mục nguyên liệu.', 'Please select category.'))
      return
    }

    const payload: CreateSupplierPayload = {
      name: formData.name.trim(),
      category: formData.category.trim(),
      contactPerson: formData.contactPerson?.trim() || undefined,
      phone: formData.phone?.trim() || undefined,
      email: formData.email?.trim() || undefined,
      address: formData.address?.trim() || undefined,
      status: formData.status || 'ACTIVE',
      rating: Number(formData.rating ?? 5),
      inFlightOrders: Number(formData.inFlightOrders ?? 0),
    }

    if (editTarget) {
      updateMutation.mutate({ id: editTarget.id, payload })
    } else {
      createMutation.mutate(payload)
    }
  }

  const handleExportCsv = async () => {
    if (suppliers.length === 0) {
      showToast(t('Không có dữ liệu để xuất.', 'There is no data to export.'), 'error')
      return
    }

    const headers = [
      'ID', 'Supplier Name', 'Category', 'Contact Person', 'Phone',
      'Email', 'Address', 'Status', 'Rating', 'In Flight Orders',
    ]

    const rows = suppliers.map((supplier) =>
      [
        escapeCsv(supplier.id),
        escapeCsv(supplier.name),
        escapeCsv(supplier.category),
        escapeCsv(supplier.contactPerson),
        escapeCsv(supplier.phone),
        escapeCsv(supplier.email),
        escapeCsv(supplier.address),
        escapeCsv(supplier.status),
        escapeCsv(supplier.rating),
        escapeCsv(supplier.inFlightOrders),
      ].join(','),
    )

    const csvContent = ['\uFEFF' + headers.join(','), ...rows].join('\n')

    try {
      await Share.share({ title: 'ROMS Suppliers', message: csvContent })
    } catch {
      showToast(t('Không thể chia sẻ dữ liệu.', 'Unable to share data.'), 'error')
    }
  }

  const handleDelete = () => {
    if (!deleteTarget) return
    deleteMutation.mutate(deleteTarget.id)
  }

  return (
    <ManagerLayout
      activeKey="suppliers"
      title={t('Nhà cung cấp', 'Suppliers')}
      subtitle={t('Quản lý đối tác và nguồn cung', 'Supplier and vendor management')}
    >
      <View style={styles.screen}>
        <ScrollView
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
          refreshControl={
            <RefreshControl
              refreshing={suppliersQuery.isRefetching || statsQuery.isRefetching}
              onRefresh={async () => {
                await Promise.all([suppliersQuery.refetch(), statsQuery.refetch()])
              }}
              tintColor="#ea580c"
            />
          }
        >
          <ManagerPageHeading
            eyebrow={t('ĐỐI TÁC VẬN HÀNH & NGUỒN CUNG', 'SUPPLY CHAIN & LOGISTICS')}
            title={t('Nhà Cung Cấp & Đối Tác', 'Suppliers & Vendors')}
            description={t(
              'Quản lý đối tác, phân loại ngành hàng nguyên liệu và theo dõi tiến độ giao nhận trong hệ thống ROMS.',
              'Manage vendor records, product categories, and monitor in-flight orders with live database records.',
            )}
            actions={
              <View style={styles.headerActions}>
                <ActionButton
                  label={t('Xuất CSV', 'Export CSV')}
                  icon={Download}
                  onPress={handleExportCsv}
                  disabled={suppliers.length === 0}
                />
                <ActionButton
                  label={t('Đăng ký nhà cung cấp', 'Register Supplier')}
                  icon={Plus}
                  onPress={openAddForm}
                  variant="primary"
                />
              </View>
            }
          />

          <View style={styles.kpiGrid}>
            <ManagerKPI
              icon={Store}
              label={t('TỔNG NHÀ CUNG CẤP', 'TOTAL SUPPLIERS')}
              value={String(stats?.totalSuppliers ?? suppliers.length)}
              detail={`${t('Hoạt động', 'Active')}: ${stats?.activeSuppliers ?? suppliers.filter((s) => s.status === 'ACTIVE').length}`}
              variant="success"
            />
            <ManagerKPI
              icon={ShoppingBasket}
              label={t('ĐƠN CHỜ GIAO', 'PENDING DELIVERIES')}
              value={String(stats?.pendingDeliveries ?? 0)}
              detail={t('Đang vận chuyển', 'In-flight orders')}
            />
            <ManagerKPI
              icon={Sparkles}
              label={t('ĐỐI TÁC ƯU TIÊN', 'PREFERRED VENDORS')}
              value={String(preferredCount)}
              detail={t('Đánh giá từ 4.8 sao', 'Rating of 4.8 or higher')}
              variant="warning"
            />
            <ManagerKPI
              icon={CheckCircle2}
              label={t('TỶ LỆ ĐÁP ỨNG', 'FULFILLMENT RATE')}
              value="99.2%"
              detail={t('Chuẩn chỉ cam kết', 'On-time delivery')}
              variant="success"
            />
          </View>

          <View style={styles.filterPanel}>
            <View style={styles.searchContainer}>
              <Search size={18} color="#a8a29e" />
              <TextInput
                value={searchTerm}
                onChangeText={setSearchTerm}
                placeholder={t('Tìm tên, người liên hệ, số điện thoại...', 'Search name, contact, phone...')}
                placeholderTextColor="#a8a29e"
                style={styles.searchInput}
                returnKeyType="search"
              />
              {searchTerm.length > 0 && (
                <Pressable onPress={() => setSearchTerm('')} hitSlop={8}>
                  <X size={18} color="#78716c" />
                </Pressable>
              )}
            </View>

            <View style={styles.filterTitleRow}>
              <Text style={styles.filterLabel}>{t('LỌC THEO DANH MỤC', 'FILTER BY CATEGORY')}</Text>
              <ChevronDown size={16} color="#78716c" />
            </View>

            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.categoryList}>
              {CATEGORIES.map((category) => {
                const active = selectedCategory === category.key
                return (
                  <Pressable
                    key={category.key}
                    onPress={() => setSelectedCategory(category.key)}
                    style={[styles.categoryChip, active && styles.categoryChipActive]}
                  >
                    <Text style={[styles.categoryChipText, active && styles.categoryChipTextActive]}>
                      {isEn ? category.en : category.vi}
                    </Text>
                  </Pressable>
                )
              })}
            </ScrollView>
          </View>

          <View style={styles.listHeader}>
            <View style={styles.listHeadingText}>
              <Text style={styles.sectionTitle}>{t('Danh sách nhà cung cấp', 'Supplier Directory')}</Text>
              <Text style={styles.sectionSubtitle}>{t('Dữ liệu đồng bộ từ hệ thống', 'Live database records')}</Text>
            </View>
            <View style={styles.countBadge}>
              <Text style={styles.countBadgeText}>{suppliers.length}</Text>
            </View>
          </View>

          {suppliersQuery.isLoading ? (
            <View style={styles.stateCard}>
              <ActivityIndicator size="large" color="#ea580c" />
              <Text style={styles.stateText}>{t('Đang tải dữ liệu nhà cung cấp...', 'Loading suppliers...')}</Text>
            </View>
          ) : suppliersQuery.isError ? (
            <View style={styles.stateCard}>
              <AlertCircle size={30} color="#dc2626" />
              <Text style={styles.stateTitle}>{t('Không thể tải dữ liệu', 'Failed to load suppliers')}</Text>
              <Text style={styles.stateText}>{t('Vui lòng kiểm tra kết nối và thử lại.', 'Please check your connection and try again.')}</Text>
              <Pressable style={styles.retryButton} onPress={() => suppliersQuery.refetch()}>
                <Text style={styles.retryButtonText}>{t('Thử lại', 'Retry')}</Text>
              </Pressable>
            </View>
          ) : suppliers.length === 0 ? (
            <View style={styles.stateCard}>
              <Store size={38} color="#d6d3d1" />
              <Text style={styles.stateTitle}>{t('Không tìm thấy nhà cung cấp nào', 'No suppliers found')}</Text>
              <Text style={styles.stateText}>
                {searchTerm
                  ? t('Thử thay đổi từ khóa hoặc danh mục.', 'Try adjusting your search or category.')
                  : t('Đăng ký nhà cung cấp đầu tiên để bắt đầu.', 'Register your first supplier to get started.')}
              </Text>
            </View>
          ) : (
            <View style={styles.supplierList}>
              {suppliers.map((supplier) => (
                <View key={supplier.id} style={styles.supplierCard}>
                  <View style={styles.supplierTopRow}>
                    <View style={styles.supplierIdentity}>
                      <View style={styles.supplierAvatar}>
                        <Text style={styles.supplierAvatarText}>{supplier.name.slice(0, 2).toUpperCase()}</Text>
                      </View>
                      <View style={styles.supplierNameContainer}>
                        <Text style={styles.supplierName} numberOfLines={2}>{supplier.name}</Text>
                        <View style={styles.verifiedRow}>
                          <Check size={12} color="#16a34a" />
                          <Text style={styles.verifiedText}>{t('Đã xác thực', 'Verified Vendor')}</Text>
                        </View>
                      </View>
                    </View>
                    <View style={[styles.statusBadge, supplier.status === 'ACTIVE' ? styles.activeBadge : styles.inactiveBadge]}>
                      <Text style={[styles.statusText, supplier.status === 'ACTIVE' ? styles.activeText : styles.inactiveText]}>
                        {supplier.status === 'ACTIVE' ? t('Hoạt động', 'Active') : t('Tạm dừng', 'Inactive')}
                      </Text>
                    </View>
                  </View>

                  <View style={styles.categoryTag}>
                    <Text style={styles.categoryTagText}>{supplier.category}</Text>
                  </View>

                  <View style={styles.supplierInfoGroup}>
                    <View style={styles.infoRow}>
                      <View style={styles.infoIcon}><Phone size={14} color="#78716c" /></View>
                      <View style={styles.infoContent}>
                        <Text style={styles.infoLabel}>{t('Người liên hệ', 'Contact person')}</Text>
                        <Text style={styles.infoValue}>{supplier.contactPerson || '---'}</Text>
                        {!!supplier.phone && <Text style={styles.infoSecondary}>{supplier.phone}</Text>}
                      </View>
                    </View>
                    <View style={styles.infoRow}>
                      <View style={styles.infoIcon}><Mail size={14} color="#78716c" /></View>
                      <View style={styles.infoContent}>
                        <Text style={styles.infoLabel}>Email</Text>
                        <Text style={styles.infoValue} numberOfLines={2}>{supplier.email || '---'}</Text>
                      </View>
                    </View>
                    <View style={styles.infoRow}>
                      <View style={styles.infoIcon}><MapPin size={14} color="#78716c" /></View>
                      <View style={styles.infoContent}>
                        <Text style={styles.infoLabel}>{t('Địa chỉ', 'Address')}</Text>
                        <Text style={styles.infoValue} numberOfLines={2}>{supplier.address || '---'}</Text>
                      </View>
                    </View>
                  </View>

                  <View style={styles.supplierMetrics}>
                    <View style={styles.metricItem}>
                      <Text style={styles.metricLabel}>{t('ĐƠN ĐANG GIAO', 'IN-FLIGHT')}</Text>
                      <View style={[styles.orderCountBadge, supplier.inFlightOrders > 0 ? styles.orderCountActive : styles.orderCountInactive]}>
                        <Text style={[styles.orderCountText, supplier.inFlightOrders > 0 ? styles.orderCountTextActive : styles.orderCountTextInactive]}>
                          {supplier.inFlightOrders}
                        </Text>
                      </View>
                    </View>
                    <View style={styles.metricItem}>
                      <Text style={styles.metricLabel}>{t('ĐÁNH GIÁ', 'RATING')}</Text>
                      <View style={styles.ratingBadge}>
                        <Star size={13} color="#d97706" fill="#f59e0b" />
                        <Text style={styles.ratingText}>{Number(supplier.rating || 5).toFixed(1)}</Text>
                      </View>
                    </View>
                  </View>

                  <View style={styles.cardActions}>
                    <Pressable onPress={() => openEditForm(supplier)} style={styles.editButton}>
                      <Edit2 size={15} color="#ea580c" />
                      <Text style={styles.editButtonText}>{t('Chỉnh sửa', 'Edit')}</Text>
                    </Pressable>
                    <Pressable onPress={() => setDeleteTarget(supplier)} style={styles.deleteButton}>
                      <Trash2 size={15} color="#dc2626" />
                      <Text style={styles.deleteButtonText}>{t('Xóa', 'Delete')}</Text>
                    </Pressable>
                  </View>
                </View>
              ))}
            </View>
          )}

          <View style={styles.footer}>
            <Text style={styles.footerText}>
              {t('Tổng cộng', 'Total')}: <Text style={styles.footerStrong}>{suppliers.length}</Text> {t('nhà cung cấp', 'suppliers')}
            </Text>
            <Text style={styles.footerHint}>{t('Đồng bộ với Database PostgreSQL', 'Synced with PostgreSQL database')}</Text>
          </View>
        </ScrollView>

        <Modal visible={isFormOpen} transparent animationType="slide" onRequestClose={closeForm}>
          <View style={styles.modalOverlay}>
            <View style={styles.formModal}>
              <View style={styles.modalAccent} />
              <View style={styles.modalHeader}>
                <View style={styles.modalTitleContainer}>
                  <Store size={20} color="#ea580c" />
                  <Text style={styles.modalTitle}>
                    {editTarget ? t('Chỉnh sửa nhà cung cấp', 'Edit Supplier') : t('Đăng ký nhà cung cấp mới', 'Register New Supplier')}
                  </Text>
                </View>
                <Pressable onPress={closeForm} hitSlop={10} disabled={isSaving}>
                  <X size={22} color="#78716c" />
                </Pressable>
              </View>

              <ScrollView style={styles.formScroll} contentContainerStyle={styles.formContent} keyboardShouldPersistTaps="handled">
                {formError && (
                  <View style={styles.formError}>
                    <AlertCircle size={17} color="#dc2626" />
                    <Text style={styles.formErrorText}>{formError}</Text>
                  </View>
                )}

                <FormField label={t('Tên nhà cung cấp *', 'Supplier Name *')} value={formData.name || ''} onChangeText={(value) => updateField('name', value)} placeholder="VD: Green Meadow Farms" />

                <View style={styles.fieldContainer}>
                  <Text style={styles.fieldLabel}>{t('Danh mục nguyên liệu *', 'Category *')}</Text>
                  <View style={styles.formCategoryList}>
                    {CATEGORIES.filter((item) => item.key !== 'ALL').map((item) => (
                      <Pressable
                        key={item.key}
                        onPress={() => updateField('category', item.key)}
                        style={[styles.formCategoryOption, formData.category === item.key && styles.formCategoryOptionActive]}
                      >
                        <Text style={[styles.formCategoryText, formData.category === item.key && styles.formCategoryTextActive]}>
                          {isEn ? item.en : item.vi}
                        </Text>
                        {formData.category === item.key && <Check size={15} color="#ea580c" />}
                      </Pressable>
                    ))}
                  </View>
                </View>

                <FormField label={t('Người liên hệ', 'Contact Person')} value={formData.contactPerson || ''} onChangeText={(value) => updateField('contactPerson', value)} placeholder="Nguyễn Văn A" />
                <FormField label={t('Số điện thoại', 'Phone Number')} value={formData.phone || ''} onChangeText={(value) => updateField('phone', value)} placeholder="0901234567" keyboardType="phone-pad" />
                <FormField label={t('Email liên hệ', 'Email')} value={formData.email || ''} onChangeText={(value) => updateField('email', value)} placeholder="contact@supplier.com" keyboardType="email-address" />
                <FormField label={t('Địa chỉ trụ sở / kho', 'Address')} value={formData.address || ''} onChangeText={(value) => updateField('address', value)} placeholder="123 Đường Nông Trại, Đà Lạt" multiline />
                <FormField
                  label={t('Đánh giá sao (1.0 - 5.0)', 'Rating (1.0 - 5.0)')}
                  value={String(formData.rating ?? 5)}
                  onChangeText={(value) => updateField('rating', Math.min(5, Math.max(1, Number(value) || 1)))}
                  keyboardType="numeric"
                />
                <FormField
                  label={t('Đơn hàng đang giao', 'In-Flight Orders')}
                  value={String(formData.inFlightOrders ?? 0)}
                  onChangeText={(value) => updateField('inFlightOrders', Math.max(0, Number.parseInt(value, 10) || 0))}
                  keyboardType="numeric"
                />

                <View style={styles.fieldContainer}>
                  <Text style={styles.fieldLabel}>{t('Trạng thái hợp tác', 'Partnership Status')}</Text>
                  <View style={styles.statusOptions}>
                    <Pressable onPress={() => updateField('status', 'ACTIVE')} style={[styles.statusOption, formData.status === 'ACTIVE' && styles.statusOptionActive]}>
                      <CheckCircle2 size={16} color={formData.status === 'ACTIVE' ? '#15803d' : '#78716c'} />
                      <Text style={[styles.statusOptionText, formData.status === 'ACTIVE' && styles.statusOptionTextActive]}>{t('Hoạt động', 'Active')}</Text>
                    </Pressable>
                    <Pressable onPress={() => updateField('status', 'INACTIVE')} style={[styles.statusOption, formData.status === 'INACTIVE' && styles.statusOptionInactive]}>
                      <X size={16} color={formData.status === 'INACTIVE' ? '#57534e' : '#78716c'} />
                      <Text style={styles.statusOptionText}>{t('Tạm ngừng', 'Inactive')}</Text>
                    </Pressable>
                  </View>
                </View>
              </ScrollView>

              <View style={styles.modalFooter}>
                <Pressable onPress={closeForm} disabled={isSaving} style={styles.cancelButton}>
                  <Text style={styles.cancelButtonText}>{t('Hủy bỏ', 'Cancel')}</Text>
                </Pressable>
                <Pressable onPress={handleSubmit} disabled={isSaving} style={[styles.submitButton, isSaving && styles.disabledButton]}>
                  {isSaving ? <ActivityIndicator size="small" color="#ffffff" /> : <Check size={17} color="#ffffff" />}
                  <Text style={styles.submitButtonText}>
                    {isSaving ? t('Đang lưu...', 'Saving...') : editTarget ? t('Lưu thay đổi', 'Save Changes') : t('Đăng ký ngay', 'Register')}
                  </Text>
                </Pressable>
              </View>
            </View>
          </View>
        </Modal>

        <Modal
          visible={!!deleteTarget}
          transparent
          animationType="fade"
          onRequestClose={() => {
            if (!deleteMutation.isPending) setDeleteTarget(null)
          }}
        >
          <View style={styles.modalOverlay}>
            <View style={styles.deleteModal}>
              <View style={styles.deleteIconContainer}><Trash2 size={24} color="#dc2626" /></View>
              <Text style={styles.deleteTitle}>{t('Xác nhận xóa nhà cung cấp', 'Delete Supplier')}</Text>
              <Text style={styles.deleteDescription}>
                {t(
                  `Bạn có chắc chắn muốn xóa "${deleteTarget?.name ?? ''}" khỏi hệ thống không?`,
                  `Are you sure you want to delete "${deleteTarget?.name ?? ''}"?`,
                )}
              </Text>
              <View style={styles.deleteActions}>
                <Pressable onPress={() => setDeleteTarget(null)} disabled={deleteMutation.isPending} style={styles.cancelButton}>
                  <Text style={styles.cancelButtonText}>{t('Hủy bỏ', 'Cancel')}</Text>
                </Pressable>
                <Pressable onPress={handleDelete} disabled={deleteMutation.isPending} style={[styles.confirmDeleteButton, deleteMutation.isPending && styles.disabledButton]}>
                  {deleteMutation.isPending ? <ActivityIndicator size="small" color="#ffffff" /> : <Trash2 size={16} color="#ffffff" />}
                  <Text style={styles.submitButtonText}>{deleteMutation.isPending ? t('Đang xóa...', 'Deleting...') : t('Xác nhận xóa', 'Confirm Delete')}</Text>
                </Pressable>
              </View>
            </View>
          </View>
        </Modal>

        {toast && (
          <View style={[styles.toast, toast.type === 'success' ? styles.toastSuccess : styles.toastError]}>
            {toast.type === 'success' ? <CheckCircle2 size={19} color="#15803d" /> : <AlertCircle size={19} color="#dc2626" />}
            <Text style={[styles.toastText, toast.type === 'success' ? styles.toastSuccessText : styles.toastErrorText]}>{toast.message}</Text>
            <Pressable onPress={() => setToast(null)} hitSlop={8}><X size={17} color="#78716c" /></Pressable>
          </View>
        )}
      </View>
    </ManagerLayout>
  )
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    minWidth: 0,
    backgroundColor: '#ffffff',
  },
  content: {
    width: '100%',
    maxWidth: 1440,
    alignSelf: 'center',
    padding: 20,
    paddingBottom: 42,
    gap: 20,
  },
  headerActions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  actionButton: {
    minHeight: 42,
    paddingHorizontal: 13,
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#d5cec5',
    backgroundColor: '#ffffff',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
  },
  primaryButton: { backgroundColor: '#ea580c', borderColor: '#ea580c' },
  dangerButton: { backgroundColor: '#dc2626', borderColor: '#dc2626' },
  actionButtonText: { color: '#423d37', fontSize: 12, fontWeight: '700' },
  lightButtonText: { color: '#ffffff' },
  disabledButton: { opacity: 0.5 },
  pressedButton: { opacity: 0.75 },
  kpiGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  filterPanel: {
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#e7e2dc',
    borderRadius: 14,
    padding: 14,
    gap: 14,
  },
  searchContainer: {
    minHeight: 46,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#d9d2c9',
    backgroundColor: '#fbf9f6',
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    gap: 9,
  },
  searchInput: { flex: 1, minWidth: 0, color: '#1a1714', fontSize: 13, paddingVertical: 10 },
  filterTitleRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  filterLabel: { color: '#78716c', fontSize: 10, fontWeight: '800', letterSpacing: 0.8 },
  categoryList: { gap: 8, paddingRight: 4 },
  categoryChip: {
    borderRadius: 9,
    borderWidth: 1,
    borderColor: '#e7e2dc',
    backgroundColor: '#faf8f5',
    paddingHorizontal: 12,
    paddingVertical: 9,
  },
  categoryChipActive: { backgroundColor: '#fff7ed', borderColor: '#fdba74' },
  categoryChipText: { color: '#57534e', fontSize: 12, fontWeight: '600' },
  categoryChipTextActive: { color: '#c2410c', fontWeight: '800' },
  listHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 12 },
  listHeadingText: { flex: 1, minWidth: 0 },
  sectionTitle: { color: '#1a1714', fontSize: 18, fontWeight: '800' },
  sectionSubtitle: { color: '#78716c', fontSize: 12, marginTop: 4 },
  countBadge: {
    minWidth: 34,
    height: 30,
    paddingHorizontal: 9,
    borderRadius: 9,
    backgroundColor: '#fff7ed',
    borderWidth: 1,
    borderColor: '#fed7aa',
    justifyContent: 'center',
    alignItems: 'center',
  },
  countBadgeText: { color: '#c2410c', fontWeight: '800', fontSize: 13 },
  supplierList: { gap: 12 },
  supplierCard: {
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#e7e2dc',
    borderRadius: 14,
    padding: 15,
    gap: 14,
  },
  supplierTopRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10 },
  supplierIdentity: { flex: 1, minWidth: 0, flexDirection: 'row', alignItems: 'center', gap: 11 },
  supplierAvatar: {
    width: 43,
    height: 43,
    borderRadius: 11,
    backgroundColor: '#fff7ed',
    borderWidth: 1,
    borderColor: '#fed7aa',
    justifyContent: 'center',
    alignItems: 'center',
  },
  supplierAvatarText: { color: '#ea580c', fontSize: 14, fontWeight: '900' },
  supplierNameContainer: { flex: 1, minWidth: 0, gap: 5 },
  supplierName: { color: '#1a1714', fontSize: 14, fontWeight: '800' },
  verifiedRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  verifiedText: { color: '#16a34a', fontSize: 10, fontWeight: '700' },
  statusBadge: { paddingHorizontal: 9, paddingVertical: 5, borderRadius: 20, borderWidth: 1 },
  activeBadge: { backgroundColor: '#f0fdf4', borderColor: '#bbf7d0' },
  inactiveBadge: { backgroundColor: '#f5f5f4', borderColor: '#e7e5e4' },
  statusText: { fontSize: 10, fontWeight: '800' },
  activeText: { color: '#15803d' },
  inactiveText: { color: '#57534e' },
  categoryTag: {
    alignSelf: 'flex-start',
    maxWidth: '100%',
    backgroundColor: '#f5f2ed',
    borderWidth: 1,
    borderColor: '#e5e0d8',
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  categoryTagText: { color: '#5c544d', fontSize: 11, fontWeight: '700' },
  supplierInfoGroup: { gap: 12 },
  infoRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
  infoIcon: {
    width: 29,
    height: 29,
    borderRadius: 8,
    backgroundColor: '#f5f5f4',
    alignItems: 'center',
    justifyContent: 'center',
  },
  infoContent: { flex: 1, minWidth: 0, gap: 2 },
  infoLabel: { color: '#a8a29e', fontSize: 10, fontWeight: '700' },
  infoValue: { color: '#423d37', fontSize: 12, fontWeight: '600' },
  infoSecondary: { color: '#78716c', fontSize: 11 },
  supplierMetrics: {
    flexDirection: 'row',
    gap: 12,
    borderTopWidth: 1,
    borderTopColor: '#f0ebe4',
    paddingTop: 12,
  },
  metricItem: { flex: 1, gap: 7 },
  metricLabel: { color: '#a8a29e', fontSize: 9, fontWeight: '800', letterSpacing: 0.5 },
  orderCountBadge: { alignSelf: 'flex-start', minWidth: 32, paddingHorizontal: 10, paddingVertical: 5, borderRadius: 20, alignItems: 'center' },
  orderCountActive: { backgroundColor: '#eff6ff' },
  orderCountInactive: { backgroundColor: '#f5f5f4' },
  orderCountText: { fontSize: 12, fontWeight: '800' },
  orderCountTextActive: { color: '#1d4ed8' },
  orderCountTextInactive: { color: '#78716c' },
  ratingBadge: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#fffbeb',
    borderWidth: 1,
    borderColor: '#fde68a',
    borderRadius: 8,
    paddingHorizontal: 9,
    paddingVertical: 5,
  },
  ratingText: { color: '#92400e', fontSize: 12, fontWeight: '800' },
  cardActions: { flexDirection: 'row', gap: 9, borderTopWidth: 1, borderTopColor: '#f0ebe4', paddingTop: 12 },
  editButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    borderRadius: 9,
    borderWidth: 1,
    borderColor: '#fed7aa',
    backgroundColor: '#fff7ed',
    paddingVertical: 10,
  },
  editButtonText: { color: '#c2410c', fontSize: 12, fontWeight: '700' },
  deleteButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    borderRadius: 9,
    borderWidth: 1,
    borderColor: '#fecaca',
    backgroundColor: '#fef2f2',
    paddingVertical: 10,
  },
  deleteButtonText: { color: '#dc2626', fontSize: 12, fontWeight: '700' },
  stateCard: {
    minHeight: 190,
    padding: 24,
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#e7e2dc',
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
  },
  stateTitle: { color: '#1a1714', fontSize: 15, fontWeight: '800', textAlign: 'center' },
  stateText: { color: '#78716c', fontSize: 12, textAlign: 'center', lineHeight: 19 },
  retryButton: { paddingHorizontal: 18, paddingVertical: 9, borderRadius: 9, backgroundColor: '#fff7ed', borderWidth: 1, borderColor: '#fed7aa' },
  retryButtonText: { color: '#c2410c', fontSize: 12, fontWeight: '800' },
  footer: { borderTopWidth: 1, borderTopColor: '#e7e2dc', paddingTop: 13, gap: 5 },
  footerText: { color: '#78716c', fontSize: 11 },
  footerStrong: { color: '#1a1714', fontWeight: '900' },
  footerHint: { color: '#a8a29e', fontSize: 10 },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(28, 25, 23, 0.55)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 16,
  },
  formModal: { width: '100%', maxWidth: 560, maxHeight: '92%', backgroundColor: '#ffffff', borderRadius: 18, overflow: 'hidden' },
  modalAccent: { height: 5, backgroundColor: '#ea580c' },
  modalHeader: {
    minHeight: 60,
    paddingHorizontal: 17,
    borderBottomWidth: 1,
    borderBottomColor: '#e7e2dc',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  modalTitleContainer: { flex: 1, minWidth: 0, flexDirection: 'row', alignItems: 'center', gap: 9 },
  modalTitle: { flex: 1, color: '#1a1714', fontSize: 15, fontWeight: '800' },
  formScroll: { flexGrow: 0, flexShrink: 1 },
  formContent: { padding: 17, gap: 13 },
  fieldContainer: { gap: 7 },
  fieldLabel: { color: '#423d37', fontSize: 12, fontWeight: '800' },
  input: {
    minHeight: 44,
    borderWidth: 1,
    borderColor: '#d9d2c9',
    borderRadius: 10,
    backgroundColor: '#fbf9f6',
    color: '#1a1714',
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 13,
  },
  multilineInput: { minHeight: 75 },
  formCategoryList: { gap: 7 },
  formCategoryOption: {
    minHeight: 39,
    borderWidth: 1,
    borderColor: '#e7e2dc',
    borderRadius: 9,
    paddingHorizontal: 11,
    paddingVertical: 8,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#ffffff',
  },
  formCategoryOptionActive: { borderColor: '#fdba74', backgroundColor: '#fff7ed' },
  formCategoryText: { flex: 1, color: '#57534e', fontSize: 12, fontWeight: '600' },
  formCategoryTextActive: { color: '#c2410c', fontWeight: '800' },
  statusOptions: { flexDirection: 'row', gap: 9 },
  statusOption: {
    flex: 1,
    minHeight: 42,
    borderRadius: 9,
    borderWidth: 1,
    borderColor: '#e7e2dc',
    backgroundColor: '#fafaf9',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
  },
  statusOptionActive: { borderColor: '#86efac', backgroundColor: '#f0fdf4' },
  statusOptionInactive: { borderColor: '#d6d3d1', backgroundColor: '#f5f5f4' },
  statusOptionText: { color: '#57534e', fontSize: 11, fontWeight: '700' },
  statusOptionTextActive: { color: '#15803d' },
  formError: { padding: 11, borderRadius: 9, borderWidth: 1, borderColor: '#fecaca', backgroundColor: '#fef2f2', flexDirection: 'row', alignItems: 'flex-start', gap: 8 },
  formErrorText: { flex: 1, color: '#b91c1c', fontSize: 12, lineHeight: 18 },
  modalFooter: { padding: 14, borderTopWidth: 1, borderTopColor: '#e7e2dc', flexDirection: 'row', justifyContent: 'flex-end', gap: 9 },
  cancelButton: {
    minHeight: 42,
    paddingHorizontal: 15,
    borderRadius: 9,
    borderWidth: 1,
    borderColor: '#d5cec5',
    backgroundColor: '#ffffff',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelButtonText: { color: '#423d37', fontSize: 12, fontWeight: '700' },
  submitButton: {
    minHeight: 42,
    paddingHorizontal: 15,
    borderRadius: 9,
    backgroundColor: '#ea580c',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
  },
  submitButtonText: { color: '#ffffff', fontSize: 12, fontWeight: '800' },
  deleteModal: { width: '100%', maxWidth: 390, padding: 22, borderRadius: 17, backgroundColor: '#ffffff', alignItems: 'center' },
  deleteIconContainer: {
    width: 53,
    height: 53,
    borderRadius: 14,
    backgroundColor: '#fef2f2',
    borderWidth: 1,
    borderColor: '#fecaca',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  deleteTitle: { color: '#1a1714', fontSize: 17, fontWeight: '900', textAlign: 'center' },
  deleteDescription: { color: '#78716c', fontSize: 13, lineHeight: 20, textAlign: 'center', marginTop: 9 },
  deleteActions: { flexDirection: 'row', gap: 9, marginTop: 22, width: '100%' },
  confirmDeleteButton: {
    flex: 1,
    minHeight: 42,
    paddingHorizontal: 10,
    borderRadius: 9,
    backgroundColor: '#dc2626',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  toast: {
    position: 'absolute',
    bottom: 22,
    left: 16,
    right: 16,
    minHeight: 54,
    paddingHorizontal: 14,
    paddingVertical: 11,
    borderRadius: 12,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    elevation: 5,
    shadowColor: '#000000',
    shadowOpacity: 0.12,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 5 },
  },
  toastSuccess: { backgroundColor: '#f0fdf4', borderColor: '#bbf7d0' },
  toastError: { backgroundColor: '#fef2f2', borderColor: '#fecaca' },
  toastText: { flex: 1, fontSize: 12, fontWeight: '700' },
  toastSuccessText: { color: '#166534' },
  toastErrorText: { color: '#b91c1c' },
})
