
// import React, { useEffect, useMemo, useState } from 'react'
// import {
//   ActivityIndicator,
//   Alert,
//   FlatList,
//   Modal,
//   ScrollView,
//   Share,
//   StyleSheet,
//   Text,
//   TextInput,
//   TouchableOpacity,
//   View,
// } from 'react-native'
// import {
//   AlertCircle,
//   AlertTriangle,
//   ArrowDownRight,
//   ArrowUpRight,
//   CheckCircle2,
//   Clock,
//   Download,
//   Edit2,
//   FileText,
//   History,
//   Layers,
//   Package,
//   PackageCheck,
//   PackagePlus,
//   PackageX,
//   Plus,
//   RefreshCw,
//   Search,
//   Trash2,
//   X,
// } from 'lucide-react-native'
// import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

// import {
//   inventoryService,
//   type InventoryItem,
//   type CreateInventoryPayload,
//   type UpdateInventoryPayload,
//   type AdjustStockPayload,
//   type CreateReceiptPayload,
// } from '@/services/modules/inventoryService'
// import { suppliersService } from '@/services/modules/suppliersService'
// import { useManagerLocale } from '@/contexts/ManagerLocaleContext'

// const CATEGORIES = [
//   { key: 'ALL', vi: 'Tất cả danh mục', en: 'All Categories' },
//   { key: 'Hải sản tươi', vi: 'Hải sản tươi', en: 'Fresh Seafood' },
//   { key: 'Thịt các loại', vi: 'Thịt các loại', en: 'Meats & Beef' },
//   { key: 'Gia cầm & Trứng', vi: 'Gia cầm & Trứng', en: 'Poultry & Eggs' },
//   { key: 'Rau củ & Nấm', vi: 'Rau củ & Nấm', en: 'Vegetables & Mushrooms' },
//   { key: 'Bơ sữa & Phô mai', vi: 'Bơ sữa & Phô mai', en: 'Dairy & Cheese' },
//   { key: 'Đồ khô & Bột', vi: 'Đồ khô & Bột', en: 'Dry Goods & Flour' },
//   { key: 'Gia vị & Sốt', vi: 'Gia vị & Sốt', en: 'Spices & Sauces' },
//   { key: 'Khác', vi: 'Khác', en: 'Other' },
// ]

// const STATUS_FILTERS = [
//   { key: 'ALL', vi: 'Tất cả trạng thái', en: 'All Statuses' },
//   { key: 'OK', vi: 'Còn hàng', en: 'In Stock' },
//   { key: 'LOW', vi: 'Sắp hết', en: 'Low Stock' },
//   { key: 'OUT', vi: 'Hết hàng', en: 'Out of Stock' },
// ]

// type SelectOption = {
//   label: string
//   value: string
// }

// type SelectFieldProps = {
//   label: string
//   value: string
//   options: SelectOption[]
//   placeholder?: string
//   onChange: (value: string) => void
// }

// function SelectField({
//   label,
//   value,
//   options,
//   placeholder,
//   onChange,
// }: SelectFieldProps) {
//   const [visible, setVisible] = useState(false)
//   const selected = options.find((option) => option.value === value)

//   return (
//     <View style={styles.field}>
//       <Text style={styles.label}>{label}</Text>

//       <TouchableOpacity
//         style={styles.selectButton}
//         onPress={() => setVisible(true)}
//         activeOpacity={0.75}
//       >
//         <Text
//           style={[
//             styles.selectText,
//             !selected && styles.placeholderText,
//           ]}
//           numberOfLines={1}
//         >
//           {selected?.label || placeholder || 'Select'}
//         </Text>
//         <Text style={styles.selectArrow}>⌄</Text>
//       </TouchableOpacity>

//       <Modal
//         visible={visible}
//         transparent
//         animationType="fade"
//         onRequestClose={() => setVisible(false)}
//       >
//         <View style={styles.modalBackdrop}>
//           <View style={styles.selectModal}>
//             <View style={styles.modalHeader}>
//               <Text style={styles.modalTitle}>{label}</Text>
//               <TouchableOpacity onPress={() => setVisible(false)}>
//                 <X size={20} color={COLORS.muted} />
//               </TouchableOpacity>
//             </View>

//             <ScrollView>
//               {options.map((option) => (
//                 <TouchableOpacity
//                   key={option.value}
//                   style={[
//                     styles.option,
//                     option.value === value && styles.optionSelected,
//                   ]}
//                   onPress={() => {
//                     onChange(option.value)
//                     setVisible(false)
//                   }}
//                 >
//                   <Text
//                     style={[
//                       styles.optionText,
//                       option.value === value && styles.optionTextSelected,
//                     ]}
//                   >
//                     {option.label}
//                   </Text>
//                   {option.value === value && (
//                     <CheckCircle2 size={18} color={COLORS.orange} />
//                   )}
//                 </TouchableOpacity>
//               ))}
//             </ScrollView>
//           </View>
//         </View>
//       </Modal>
//     </View>
//   )
// }

// const COLORS = {
//   background: '#F7F5F2',
//   surface: '#FFFFFF',
//   surfaceAlt: '#FAF8F5',
//   border: '#E7E2DC',
//   borderInput: '#D9D2C9',
//   text: '#1A1714',
//   textSecondary: '#7A736C',
//   muted: '#8C827A',
//   orange: '#EA580C',
//   orangeDark: '#C2410C',
//   orangeLight: '#FFF7ED',
//   green: '#059669',
//   greenLight: '#ECFDF5',
//   amber: '#D97706',
//   amberLight: '#FFFBEB',
//   red: '#DC2626',
//   redLight: '#FEF2F2',
//   blue: '#2563EB',
//   blueLight: '#EFF6FF',
// }

// export default function InventoryScreen() {
//   const { isEn, t } = useManagerLocale()
//   const queryClient = useQueryClient()

//   // Search and filters
//   const [searchTerm, setSearchTerm] = useState('')
//   const [selectedCategory, setSelectedCategory] = useState('ALL')
//   const [selectedStatus, setSelectedStatus] = useState('ALL')

//   // Modal states
//   const [isAddModalOpen, setIsAddModalOpen] = useState(false)
//   const [editTarget, setEditTarget] = useState<InventoryItem | null>(null)
//   const [adjustTarget, setAdjustTarget] = useState<InventoryItem | null>(null)
//   const [deleteTarget, setDeleteTarget] = useState<InventoryItem | null>(null)
//   const [isReceiptModalOpen, setIsReceiptModalOpen] = useState(false)
//   const [isHistoryModalOpen, setIsHistoryModalOpen] = useState(false)

//   // Form states
//   const [itemForm, setItemForm] = useState<CreateInventoryPayload>({
//     itemName: '',
//     unit: 'kg',
//     currentStock: 10,
//     minAlertThreshold: 5,
//     category: 'Rau củ & Nấm',
//     sku: '',
//   })

//   const [adjustForm, setAdjustForm] = useState<{
//     delta: number
//     type: string
//     note: string
//   }>({
//     delta: 5,
//     type: 'IN_RECEIPT',
//     note: '',
//   })

//   const [receiptForm, setReceiptForm] = useState<{
//     supplierName: string
//     items: {
//       inventoryItemId: string
//       quantity: number
//       unitPrice: number
//     }[]
//   }>({
//     supplierName: '',
//     items: [{ inventoryItemId: '', quantity: 10, unitPrice: 50000 }],
//   })

//   const [formError, setFormError] = useState<string | null>(null)
//   const [toast, setToast] = useState<{
//     message: string
//     type: 'success' | 'error'
//   } | null>(null)

//   useEffect(() => {
//     if (!toast) return
//     const timer = setTimeout(() => setToast(null), 3500)
//     return () => clearTimeout(timer)
//   }, [toast])

//   const showToast = (
//     message: string,
//     type: 'success' | 'error' = 'success',
//   ) => {
//     setToast({ message, type })
//   }

//   // Queries
//   const {
//     data: items = [],
//     isLoading,
//     isError,
//     refetch,
//   } = useQuery({
//     queryKey: ['inventory'],
//     queryFn: inventoryService.getAll,
//   })

//   const { data: receipts = [] } = useQuery({
//     queryKey: ['inventory-receipts'],
//     queryFn: inventoryService.getReceipts,
//   })

//   const { data: suppliersList = [] } = useQuery({
//     queryKey: ['suppliers-list'],
//     queryFn: () => suppliersService.getAll(),
//   })

//   // Form helpers
//   const resetItemForm = () => {
//     setItemForm({
//       itemName: '',
//       unit: 'kg',
//       currentStock: 10,
//       minAlertThreshold: 5,
//       category: 'Rau củ & Nấm',
//       sku: '',
//     })
//     setFormError(null)
//   }

//   const closeItemModal = () => {
//     setIsAddModalOpen(false)
//     setEditTarget(null)
//     resetItemForm()
//   }

//   const closeReceiptModal = () => {
//     setIsReceiptModalOpen(false)
//     setFormError(null)
//   }

//   // Mutations
//   const createItemMutation = useMutation({
//     mutationFn: (payload: CreateInventoryPayload) =>
//       inventoryService.create(payload),
//     onSuccess: () => {
//       queryClient.invalidateQueries({ queryKey: ['inventory'] })
//       closeItemModal()
//       showToast(
//         t('Thêm nguyên liệu thành công!', 'Ingredient added successfully!'),
//       )
//     },
//     onError: (err: any) => {
//       const msg =
//         err.response?.data?.message ||
//         t('Không thể thêm nguyên liệu.', 'Failed to add ingredient.')
//       setFormError(Array.isArray(msg) ? msg.join(', ') : msg)
//     },
//   })

//   const updateItemMutation = useMutation({
//     mutationFn: ({
//       id,
//       payload,
//     }: {
//       id: string
//       payload: UpdateInventoryPayload
//     }) => inventoryService.update(id, payload),
//     onSuccess: () => {
//       queryClient.invalidateQueries({ queryKey: ['inventory'] })
//       closeItemModal()
//       showToast(
//         t('Cập nhật nguyên liệu thành công!', 'Ingredient updated successfully!'),
//       )
//     },
//     onError: (err: any) => {
//       const msg =
//         err.response?.data?.message ||
//         t('Không thể cập nhật nguyên liệu.', 'Failed to update ingredient.')
//       setFormError(Array.isArray(msg) ? msg.join(', ') : msg)
//     },
//   })

//   const deleteItemMutation = useMutation({
//     mutationFn: (id: string) => inventoryService.delete(id),
//     onSuccess: () => {
//       queryClient.invalidateQueries({ queryKey: ['inventory'] })
//       setDeleteTarget(null)
//       showToast(t('Đã xóa nguyên liệu.', 'Ingredient deleted successfully.'))
//     },
//     onError: (err: any) => {
//       const msg =
//         err.response?.data?.message ||
//         t('Không thể xóa nguyên liệu.', 'Failed to delete ingredient.')
//       showToast(Array.isArray(msg) ? msg.join(', ') : msg, 'error')
//     },
//   })

//   const adjustStockMutation = useMutation({
//     mutationFn: ({
//       id,
//       payload,
//     }: {
//       id: string
//       payload: AdjustStockPayload
//     }) => inventoryService.adjustStock(id, payload),
//     onSuccess: () => {
//       queryClient.invalidateQueries({ queryKey: ['inventory'] })
//       setAdjustTarget(null)
//       showToast(
//         t(
//           'Điều chỉnh số lượng tồn kho thành công!',
//           'Stock level adjusted successfully!',
//         ),
//       )
//     },
//     onError: (err: any) => {
//       const msg =
//         err.response?.data?.message ||
//         t('Không thể điều chỉnh tồn kho.', 'Failed to adjust stock.')
//       showToast(Array.isArray(msg) ? msg.join(', ') : msg, 'error')
//     },
//   })

//   const createReceiptMutation = useMutation({
//     mutationFn: (payload: CreateReceiptPayload) =>
//       inventoryService.createReceipt(payload),
//     onSuccess: () => {
//       queryClient.invalidateQueries({ queryKey: ['inventory'] })
//       queryClient.invalidateQueries({ queryKey: ['inventory-receipts'] })
//       closeReceiptModal()
//       setReceiptForm({
//         supplierName: '',
//         items: [{ inventoryItemId: '', quantity: 10, unitPrice: 50000 }],
//       })
//       showToast(
//         t(
//           'Tạo phiếu nhập kho thành công! Tồn kho đã được cộng dồn.',
//           'Stock receipt created successfully! Inventory updated.',
//         ),
//       )
//     },
//     onError: (err: any) => {
//       const msg =
//         err.response?.data?.message ||
//         t('Không thể tạo phiếu nhập kho.', 'Failed to create stock receipt.')
//       setFormError(Array.isArray(msg) ? msg.join(', ') : msg)
//     },
//   })

//   // Open forms
//   const handleOpenAddModal = () => {
//     resetItemForm()
//     setEditTarget(null)
//     setIsAddModalOpen(true)
//   }

//   const handleOpenEditModal = (item: InventoryItem) => {
//     setEditTarget(item)
//     setItemForm({
//       itemName: item.itemName || item.name,
//       unit: item.unit,
//       minAlertThreshold: item.minAlertThreshold,
//       category: item.category || 'Khác',
//       sku: item.sku || '',
//     })
//     setFormError(null)
//   }

//   const handleOpenAdjustModal = (item: InventoryItem) => {
//     setAdjustTarget(item)
//     setAdjustForm({
//       delta: 5,
//       type: 'IN_RECEIPT',
//       note: '',
//     })
//   }

//   // Submit item
//   const handleSubmitItem = () => {
//     setFormError(null)

//     if (!itemForm.itemName.trim()) {
//       setFormError(
//         t('Vui lòng nhập tên nguyên liệu.', 'Please enter ingredient name.'),
//       )
//       return
//     }

//     if (!itemForm.unit.trim()) {
//       setFormError(
//         t(
//           'Vui lòng nhập đơn vị tính (kg, g, lít...).',
//           'Please enter measurement unit.',
//         ),
//       )
//       return
//     }

//     if (editTarget) {
//       updateItemMutation.mutate({
//         id: editTarget.id,
//         payload: {
//           itemName: itemForm.itemName.trim(),
//           unit: itemForm.unit.trim(),
//           minAlertThreshold: Number(itemForm.minAlertThreshold),
//           category: itemForm.category,
//           sku: itemForm.sku?.trim() || undefined,
//         },
//       })
//     } else {
//       createItemMutation.mutate({
//         itemName: itemForm.itemName.trim(),
//         unit: itemForm.unit.trim(),
//         currentStock: Number(itemForm.currentStock) || 0,
//         minAlertThreshold: Number(itemForm.minAlertThreshold) || 0,
//         category: itemForm.category,
//         sku: itemForm.sku?.trim() || undefined,
//       })
//     }
//   }

//   // Submit stock adjustment
//   const handleSubmitAdjust = () => {
//     if (!adjustTarget) return

//     if (Number(adjustForm.delta) <= 0) {
//       Alert.alert(
//         t('Số lượng không hợp lệ', 'Invalid quantity'),
//         t('Số lượng phải lớn hơn 0.', 'Quantity must be greater than 0.'),
//       )
//       return
//     }

//     let delta = Number(adjustForm.delta)

//     if (adjustForm.type === 'WASTE_SPOILED') {
//       delta = -Math.abs(delta)
//     } else if (adjustForm.type === 'IN_RECEIPT') {
//       delta = Math.abs(delta)
//     }

//     adjustStockMutation.mutate({
//       id: adjustTarget.id,
//       payload: {
//         deltaQuantity: delta,
//         movementType: adjustForm.type as any,
//         note: adjustForm.note.trim() || undefined,
//       },
//     })
//   }

//   // Submit receipt
//   const handleSubmitReceipt = () => {
//     setFormError(null)

//     const validItems = receiptForm.items.filter(
//       (item) => item.inventoryItemId && item.quantity > 0,
//     )

//     if (validItems.length === 0) {
//       setFormError(
//         t(
//           'Vui lòng chọn ít nhất 1 nguyên liệu hợp lệ để nhập kho.',
//           'Please select at least 1 valid ingredient.',
//         ),
//       )
//       return
//     }

//     createReceiptMutation.mutate({
//       supplierName: receiptForm.supplierName.trim() || undefined,
//       details: validItems.map((item) => ({
//         inventoryItemId: item.inventoryItemId,
//         quantity: Number(item.quantity),
//         unitPrice: Number(item.unitPrice) || 0,
//       })),
//     })
//   }

//   const updateReceiptItem = (
//     index: number,
//     field: 'inventoryItemId' | 'quantity' | 'unitPrice',
//     value: string,
//   ) => {
//     setReceiptForm((previous) => ({
//       ...previous,
//       items: previous.items.map((item, itemIndex) => {
//         if (itemIndex !== index) return item

//         if (field === 'inventoryItemId') {
//           return { ...item, inventoryItemId: value }
//         }

//         return {
//           ...item,
//           [field]: Number(value) || 0,
//         }
//       }),
//     }))
//   }

//   // Filter items
//   const filteredItems = useMemo(() => {
//     return items.filter((item) => {
//       const query = searchTerm.toLowerCase().trim()

//       const nameMatch =
//         !query ||
//         item.itemName?.toLowerCase().includes(query) ||
//         item.name?.toLowerCase().includes(query) ||
//         item.sku?.toLowerCase().includes(query)

//       const categoryMatch =
//         selectedCategory === 'ALL' || item.category === selectedCategory

//       let statusMatch = true

//       if (selectedStatus === 'OK') {
//         statusMatch = item.currentStock > item.minAlertThreshold
//       } else if (selectedStatus === 'LOW') {
//         statusMatch =
//           item.currentStock > 0 &&
//           item.currentStock <= item.minAlertThreshold
//       } else if (selectedStatus === 'OUT') {
//         statusMatch = item.currentStock <= 0
//       }

//       return nameMatch && categoryMatch && statusMatch
//     })
//   }, [items, searchTerm, selectedCategory, selectedStatus])

//   // Statistics
//   const stats = useMemo(() => {
//     let low = 0
//     let out = 0
//     let ok = 0

//     for (const item of items) {
//       if (item.currentStock <= 0) out++
//       else if (item.currentStock <= item.minAlertThreshold) low++
//       else ok++
//     }

//     return {
//       total: items.length,
//       low,
//       out,
//       ok,
//     }
//   }, [items])

//   const receiptTotal = useMemo(
//     () =>
//       receiptForm.items.reduce(
//         (sum, item) =>
//           sum + (Number(item.quantity) || 0) * (Number(item.unitPrice) || 0),
//         0,
//       ),
//     [receiptForm.items],
//   )

//   // CSV export via native share sheet
//   const handleExportCsv = async () => {
//     if (!items.length) return

//     const headers = [
//       'ID',
//       'SKU',
//       'Ingredient Name',
//       'Category',
//       'Current Stock',
//       'Unit',
//       'Min Alert Threshold',
//       'Status',
//     ]

//     const rows = items.map((item) => {
//       let status = 'In Stock'

//       if (item.currentStock <= 0) status = 'Out of Stock'
//       else if (item.currentStock <= item.minAlertThreshold) {
//         status = 'Low Stock'
//       }

//       const escapeCsv = (value: string) =>
//         `"${String(value).replace(/"/g, '""')}"`

//       return [
//         item.id,
//         escapeCsv(item.sku || ''),
//         escapeCsv(item.itemName || item.name),
//         escapeCsv(item.category || ''),
//         item.currentStock,
//         escapeCsv(item.unit),
//         item.minAlertThreshold,
//         escapeCsv(status),
//       ].join(',')
//     })

//     const csvContent =
//       '\uFEFF' + [headers.join(','), ...rows].join('\n')

//     try {
//       await Share.share({
//         title: 'ROMS Inventory CSV',
//         message: csvContent,
//       })
//       showToast(
//         t('Đã mở chia sẻ dữ liệu CSV.', 'CSV data is ready to share.'),
//       )
//     } catch {
//       showToast(
//         t('Không thể chia sẻ dữ liệu CSV.', 'Unable to share CSV data.'),
//         'error',
//       )
//     }
//   }

//   const categoryOptions = CATEGORIES.map((category) => ({
//     value: category.key,
//     label: isEn ? category.en : category.vi,
//   }))

//   const statusOptions = STATUS_FILTERS.map((status) => ({
//     value: status.key,
//     label: isEn ? status.en : status.vi,
//   }))

//   const inventoryOptions = items.map((item) => ({
//     value: item.id,
//     label: `${item.itemName || item.name} (${item.unit})`,
//   }))

//   const supplierOptions = [
//     {
//       value: '',
//       label: t('-- Chọn Nhà cung cấp --', '-- Select Supplier --'),
//     },
//     ...suppliersList.map((supplier: any) => ({
//       value: supplier.name,
//       label: `${supplier.name} (${supplier.category || ''})`,
//     })),
//   ]

//   const isSavingItem =
//     createItemMutation.isPending || updateItemMutation.isPending

//   const getItemStatus = (item: InventoryItem) => {
//     if (item.currentStock <= 0) return 'OUT'
//     if (item.currentStock <= item.minAlertThreshold) return 'LOW'
//     return 'OK'
//   }

//   const renderInventoryItem = ({ item }: { item: InventoryItem }) => {
//     const status = getItemStatus(item)
//     const statusColor =
//       status === 'OUT'
//         ? COLORS.red
//         : status === 'LOW'
//           ? COLORS.amber
//           : COLORS.green

//     const statusBackground =
//       status === 'OUT'
//         ? COLORS.redLight
//         : status === 'LOW'
//           ? COLORS.amberLight
//           : COLORS.greenLight

//     return (
//       <View style={styles.inventoryCard}>
//         <View style={styles.inventoryCardTop}>
//           <View style={styles.itemIdentity}>
//             <View style={styles.itemAvatar}>
//               <Text style={styles.itemAvatarText}>
//                 {(item.itemName || item.name)?.[0]?.toUpperCase() || '?'}
//               </Text>
//             </View>

//             <View style={styles.itemIdentityText}>
//               <Text style={styles.itemName}>
//                 {item.itemName || item.name}
//               </Text>
//               <Text style={styles.itemId}>
//                 ID: {item.id.slice(0, 8)}
//               </Text>
//             </View>
//           </View>

//           <View
//             style={[
//               styles.statusBadge,
//               { backgroundColor: statusBackground },
//             ]}
//           >
//             <View
//               style={[styles.statusDot, { backgroundColor: statusColor }]}
//             />
//             <Text style={[styles.statusText, { color: statusColor }]}>
//               {status === 'OUT'
//                 ? t('Hết hàng', 'Out of Stock')
//                 : status === 'LOW'
//                   ? t('Sắp hết', 'Low Stock')
//                   : t('Còn hàng', 'In Stock')}
//             </Text>
//           </View>
//         </View>

//         <View style={styles.itemMetaRow}>
//           <View style={styles.metaBlock}>
//             <Text style={styles.metaLabel}>
//               {t('Danh mục', 'Category')}
//             </Text>
//             <Text style={styles.metaValue}>
//               {item.category || 'Khác'}
//             </Text>
//           </View>

//           <View style={styles.metaBlock}>
//             <Text style={styles.metaLabel}>SKU</Text>
//             <Text style={styles.metaValue}>
//               {item.sku || `ING-${item.id.slice(0, 6).toUpperCase()}`}
//             </Text>
//           </View>
//         </View>

//         <View style={styles.stockInfoRow}>
//           <View>
//             <Text style={styles.metaLabel}>
//               {t('Tồn kho hiện tại', 'Current Stock')}
//             </Text>
//             <Text style={[styles.stockValue, { color: statusColor }]}>
//               {Number(item.currentStock).toFixed(2)}{' '}
//               <Text style={styles.stockUnit}>{item.unit}</Text>
//             </Text>
//           </View>

//           <View style={styles.thresholdBlock}>
//             <Text style={styles.metaLabel}>
//               {t('Cảnh báo tối thiểu', 'Min Alert')}
//             </Text>
//             <Text style={styles.metaValue}>
//               {Number(item.minAlertThreshold).toFixed(2)} {item.unit}
//             </Text>
//           </View>
//         </View>

//         <View style={styles.cardActions}>
//           <TouchableOpacity
//             style={styles.adjustButton}
//             onPress={() => handleOpenAdjustModal(item)}
//           >
//             <RefreshCw size={15} color={COLORS.orange} />
//             <Text style={styles.adjustButtonText}>
//               {t('Kiểm kê', 'Adjust')}
//             </Text>
//           </TouchableOpacity>

//           <TouchableOpacity
//             style={styles.iconButton}
//             onPress={() => handleOpenEditModal(item)}
//           >
//             <Edit2 size={17} color={COLORS.textSecondary} />
//           </TouchableOpacity>

//           <TouchableOpacity
//             style={styles.iconButton}
//             onPress={() => setDeleteTarget(item)}
//           >
//             <Trash2 size={17} color={COLORS.red} />
//           </TouchableOpacity>
//         </View>
//       </View>
//     )
//   }

//   return (
//     <View style={styles.container}>
//       <ScrollView
//         style={styles.scroll}
//         contentContainerStyle={styles.content}
//         keyboardShouldPersistTaps="handled"
//         showsVerticalScrollIndicator={false}
//       >
//         {/* Toast */}
//         {toast && (
//           <View
//             style={[
//               styles.toast,
//               toast.type === 'success'
//                 ? styles.toastSuccess
//                 : styles.toastError,
//             ]}
//           >
//             {toast.type === 'success' ? (
//               <CheckCircle2 size={19} color={COLORS.green} />
//             ) : (
//               <AlertCircle size={19} color={COLORS.red} />
//             )}
//             <Text style={styles.toastText}>{toast.message}</Text>
//             <TouchableOpacity onPress={() => setToast(null)}>
//               <X size={17} color={COLORS.textSecondary} />
//             </TouchableOpacity>
//           </View>
//         )}

//         {/* Header */}
//         <View style={styles.header}>
//           <Text style={styles.eyebrow}>
//             {t(
//               'QUẢN LÝ KHO & ĐỊNH LƯỢNG NGUYÊN LIỆU',
//               'INVENTORY & INGREDIENTS TRACKING',
//             )}
//           </Text>

//           <View style={styles.titleRow}>
//             <Package size={27} color={COLORS.orange} />
//             <Text style={styles.pageTitle}>
//               {t('Kho Nguyên Liệu & Tồn Kho', 'Inventory & Stock Levels')}
//             </Text>
//           </View>

//           <Text style={styles.description}>
//             {t(
//               'Giám sát số lượng tồn kho theo thời gian thực, thiết lập cảnh báo nguyên liệu sắp hết và quản lý phiếu nhập hàng trực tiếp với cơ sở dữ liệu.',
//               'Monitor live ingredient stock balances, minimum alert thresholds, and process warehouse inbound receipts with real-time database sync.',
//             )}
//           </Text>

//           <View style={styles.headerActions}>
//             <ActionButton
//               label={t('Lịch sử nhập kho', 'Receipts Log')}
//               icon={<History size={16} color={COLORS.text} />}
//               onPress={() => setIsHistoryModalOpen(true)}
//               variant="secondary"
//             />
//             <ActionButton
//               label={t('Xuất CSV', 'Export CSV')}
//               icon={<Download size={16} color={COLORS.text} />}
//               onPress={handleExportCsv}
//               variant="secondary"
//               disabled={items.length === 0}
//             />
//             <ActionButton
//               label={t('Nhập kho', 'Stock In')}
//               icon={<PackagePlus size={17} color="#FFFFFF" />}
//               onPress={() => {
//                 setFormError(null)
//                 setIsReceiptModalOpen(true)
//               }}
//               variant="green"
//             />
//             <ActionButton
//               label={t('Thêm nguyên liệu', 'Add Item')}
//               icon={<Plus size={17} color="#FFFFFF" />}
//               onPress={handleOpenAddModal}
//               variant="primary"
//             />
//           </View>
//         </View>

//         {/* KPI */}
//         <View style={styles.statsGrid}>
//           <StatCard
//             icon={<Layers size={22} color={COLORS.orange} />}
//             iconBackground="#FFF7ED"
//             label={t('Tổng mặt hàng', 'Total Ingredients')}
//             value={stats.total}
//             description={t('Đang quản lý', 'In catalog')}
//             color={COLORS.text}
//           />
//           <StatCard
//             icon={<AlertTriangle size={22} color={COLORS.amber} />}
//             iconBackground={COLORS.amberLight}
//             label={t('Cảnh báo sắp hết', 'Low Stock Alert')}
//             value={stats.low}
//             description={t('Cần nhập thêm', 'Needs reorder')}
//             color={COLORS.amber}
//           />
//           <StatCard
//             icon={<PackageX size={22} color={COLORS.red} />}
//             iconBackground={COLORS.redLight}
//             label={t('Hết hàng', 'Out of Stock')}
//             value={stats.out}
//             description={t('Tồn kho = 0', 'Zero balance')}
//             color={COLORS.red}
//           />
//           <StatCard
//             icon={<PackageCheck size={22} color={COLORS.green} />}
//             iconBackground={COLORS.greenLight}
//             label={t('Đủ tồn kho', 'Healthy Stock')}
//             value={stats.ok}
//             description={t('Đạt ngưỡng an toàn', 'Above threshold')}
//             color={COLORS.green}
//           />
//         </View>

//         {/* Search and filters */}
//         <View style={styles.filterCard}>
//           <View style={styles.searchBox}>
//             <Search size={18} color={COLORS.muted} />
//             <TextInput
//               value={searchTerm}
//               onChangeText={setSearchTerm}
//               placeholder={t(
//                 'Tìm theo tên nguyên liệu, mã SKU...',
//                 'Search by ingredient name, SKU code...',
//               )}
//               placeholderTextColor={COLORS.muted}
//               style={styles.searchInput}
//             />
//             {searchTerm.length > 0 && (
//               <TouchableOpacity onPress={() => setSearchTerm('')}>
//                 <X size={17} color={COLORS.muted} />
//               </TouchableOpacity>
//             )}
//           </View>

//           <View style={styles.filterSelects}>
//             <View style={styles.filterSelect}>
//               <SelectField
//                 label={t('Danh mục', 'Category')}
//                 value={selectedCategory}
//                 options={categoryOptions}
//                 onChange={setSelectedCategory}
//               />
//             </View>

//             <View style={styles.filterSelect}>
//               <SelectField
//                 label={t('Trạng thái', 'Status')}
//                 value={selectedStatus}
//                 options={statusOptions}
//                 onChange={setSelectedStatus}
//               />
//             </View>
//           </View>
//         </View>

//         {/* Inventory list */}
//         <View style={styles.listHeader}>
//           <Text style={styles.sectionTitle}>
//             {t('Danh sách nguyên liệu', 'Inventory Items')}
//           </Text>
//           <Text style={styles.listCount}>
//             {filteredItems.length} / {items.length}
//           </Text>
//         </View>

//         {isLoading ? (
//           <View style={styles.stateContainer}>
//             <ActivityIndicator size="large" color={COLORS.orange} />
//             <Text style={styles.stateText}>
//               {t(
//                 'Đang tải dữ liệu nguyên liệu từ database...',
//                 'Loading inventory from database...',
//               )}
//             </Text>
//           </View>
//         ) : isError ? (
//           <View style={styles.stateContainer}>
//             <AlertCircle size={34} color={COLORS.red} />
//             <Text style={styles.errorText}>
//               {t(
//                 'Lỗi tải dữ liệu kho. Vui lòng thử lại.',
//                 'Failed to load inventory.',
//               )}
//             </Text>
//             <TouchableOpacity style={styles.retryButton} onPress={() => refetch()}>
//               <RefreshCw size={15} color="#FFFFFF" />
//               <Text style={styles.retryText}>{t('Thử lại', 'Retry')}</Text>
//             </TouchableOpacity>
//           </View>
//         ) : filteredItems.length === 0 ? (
//           <View style={styles.stateContainer}>
//             <Package size={38} color="#C9C2BA" />
//             <Text style={styles.emptyTitle}>
//               {t('Không tìm thấy nguyên liệu nào', 'No ingredients found')}
//             </Text>
//             <Text style={styles.stateText}>
//               {searchTerm
//                 ? t(
//                     'Thử thay đổi từ khóa tìm kiếm hoặc bỏ bộ lọc',
//                     'Try adjusting search query or filters',
//                   )
//                 : t(
//                     "Bấm nút 'Thêm nguyên liệu' để tạo bản ghi đầu tiên",
//                     "Click 'Add Item' to create an ingredient",
//                   )}
//             </Text>
//           </View>
//         ) : (
//           <FlatList
//             data={filteredItems}
//             keyExtractor={(item) => item.id}
//             renderItem={renderInventoryItem}
//             scrollEnabled={false}
//             ItemSeparatorComponent={() => <View style={{ height: 12 }} />}
//           />
//         )}

//         <View style={styles.footerInfo}>
//           <Text style={styles.footerText}>
//             {t('Hiển thị', 'Showing')} {filteredItems.length} / {items.length}{' '}
//             {t('nguyên liệu', 'ingredients')}
//           </Text>
//           <Text style={styles.footerSubtext}>
//             {t(
//               'Đồng bộ trực tiếp với Database PostgreSQL',
//               'Real-time PostgreSQL sync',
//             )}
//           </Text>
//         </View>
//       </ScrollView>

//       {/* Add / Edit item modal */}
//       <Modal
//         visible={isAddModalOpen || !!editTarget}
//         transparent
//         animationType="slide"
//         onRequestClose={closeItemModal}
//       >
//         <View style={styles.modalBackdrop}>
//           <View style={styles.formModal}>
//             <ModalHeader
//               title={
//                 editTarget
//                   ? t('Chỉnh sửa Nguyên liệu', 'Edit Ingredient')
//                   : t('Thêm Nguyên liệu mới', 'Add New Ingredient')
//               }
//               icon={<Package size={21} color={COLORS.orange} />}
//               onClose={closeItemModal}
//             />

//             <ScrollView
//               keyboardShouldPersistTaps="handled"
//               showsVerticalScrollIndicator={false}
//             >
//               <ErrorMessage message={formError} />

//               <FormInput
//                 label={t('Tên nguyên liệu *', 'Ingredient Name *')}
//                 value={itemForm.itemName}
//                 onChangeText={(value) =>
//                   setItemForm((previous) => ({
//                     ...previous,
//                     itemName: value,
//                   }))
//                 }
//                 placeholder="VD: Thịt thăn bò Úc Premium"
//               />

//               <SelectField
//                 label={t('Danh mục *', 'Category *')}
//                 value={itemForm.category ?? ''}
//                 options={categoryOptions.filter(
//                   (option) => option.value !== 'ALL',
//                 )}
//                 onChange={(value) =>
//                   setItemForm((previous) => ({
//                     ...previous,
//                     category: value,
//                   }))
//                 }
//               />

//               <FormInput
//                 label={t('Đơn vị tính *', 'Unit *')}
//                 value={itemForm.unit}
//                 onChangeText={(value) =>
//                   setItemForm((previous) => ({
//                     ...previous,
//                     unit: value,
//                   }))
//                 }
//                 placeholder="kg, gram, lon, chai, gói..."
//               />

//               {!editTarget && (
//                 <FormInput
//                   label={t('Tồn kho ban đầu', 'Initial Stock')}
//                   value={String(itemForm.currentStock ?? 0)}
//                   onChangeText={(value) =>
//                     setItemForm((previous) => ({
//                       ...previous,
//                       currentStock: Number(value) || 0,
//                     }))
//                   }
//                   keyboardType="decimal-pad"
//                 />
//               )}

//               <FormInput
//                 label={t(
//                   'Ngưỡng cảnh báo tối thiểu',
//                   'Min Alert Threshold',
//                 )}
//                 value={String(itemForm.minAlertThreshold ?? 0)}
//                 onChangeText={(value) =>
//                   setItemForm((previous) => ({
//                     ...previous,
//                     minAlertThreshold: Number(value) || 0,
//                   }))
//                 }
//                 keyboardType="decimal-pad"
//               />

//               <FormInput
//                 label={t('Mã SKU (tùy chọn)', 'SKU Code (optional)')}
//                 value={itemForm.sku || ''}
//                 onChangeText={(value) =>
//                   setItemForm((previous) => ({
//                     ...previous,
//                     sku: value,
//                   }))
//                 }
//                 placeholder="VD: ING-BEEF-01"
//                 autoCapitalize="characters"
//               />

//               <View style={styles.modalActions}>
//                 <ActionButton
//                   label={t('Hủy bỏ', 'Cancel')}
//                   onPress={closeItemModal}
//                   variant="secondary"
//                 />
//                 <ActionButton
//                   label={
//                     isSavingItem
//                       ? t('Đang lưu...', 'Saving...')
//                       : editTarget
//                         ? t('Lưu thay đổi', 'Save Changes')
//                         : t('Thêm nguyên liệu', 'Add Item')
//                   }
//                   onPress={handleSubmitItem}
//                   variant="primary"
//                   loading={isSavingItem}
//                   disabled={isSavingItem}
//                 />
//               </View>
//             </ScrollView>
//           </View>
//         </View>
//       </Modal>

//       {/* Adjust stock modal */}
//       <Modal
//         visible={!!adjustTarget}
//         transparent
//         animationType="slide"
//         onRequestClose={() => setAdjustTarget(null)}
//       >
//         <View style={styles.modalBackdrop}>
//           <View style={styles.formModal}>
//             <ModalHeader
//               title={t('Kiểm kê / Điều chỉnh tồn kho', 'Adjust Stock Level')}
//               icon={<RefreshCw size={19} color={COLORS.amber} />}
//               onClose={() => setAdjustTarget(null)}
//             />

//             {adjustTarget && (
//               <ScrollView keyboardShouldPersistTaps="handled">
//                 <View style={styles.currentStockBox}>
//                   <View style={{ flex: 1 }}>
//                     <Text style={styles.currentStockName}>
//                       {adjustTarget.itemName || adjustTarget.name}
//                     </Text>
//                     <Text style={styles.metaLabel}>
//                       {adjustTarget.category} · {adjustTarget.unit}
//                     </Text>
//                   </View>
//                   <View style={{ alignItems: 'flex-end' }}>
//                     <Text style={styles.metaLabel}>
//                       {t('Hiện tại', 'Current')}
//                     </Text>
//                     <Text style={styles.currentStockValue}>
//                       {Number(adjustTarget.currentStock).toFixed(2)}{' '}
//                       {adjustTarget.unit}
//                     </Text>
//                   </View>
//                 </View>

//                 <Text style={styles.label}>
//                   {t('Loại điều chỉnh', 'Adjustment Type')}
//                 </Text>

//                 <View style={styles.adjustTypeRow}>
//                   <TouchableOpacity
//                     style={[
//                       styles.adjustTypeButton,
//                       adjustForm.type === 'IN_RECEIPT' &&
//                         styles.adjustTypeInActive,
//                     ]}
//                     onPress={() =>
//                       setAdjustForm((previous) => ({
//                         ...previous,
//                         type: 'IN_RECEIPT',
//                       }))
//                     }
//                   >
//                     <ArrowUpRight size={16} color={COLORS.green} />
//                     <Text style={styles.adjustTypeText}>
//                       {t('+ Nhập thêm', '+ Stock In')}
//                     </Text>
//                   </TouchableOpacity>

//                   <TouchableOpacity
//                     style={[
//                       styles.adjustTypeButton,
//                       adjustForm.type === 'WASTE_SPOILED' &&
//                         styles.adjustTypeOutActive,
//                     ]}
//                     onPress={() =>
//                       setAdjustForm((previous) => ({
//                         ...previous,
//                         type: 'WASTE_SPOILED',
//                       }))
//                     }
//                   >
//                     <ArrowDownRight size={16} color={COLORS.red} />
//                     <Text style={styles.adjustTypeText}>
//                       {t('- Hủy / Hao hụt', '- Waste / Spoiled')}
//                     </Text>
//                   </TouchableOpacity>
//                 </View>

//                 <FormInput
//                   label={t(
//                     `Số lượng (${adjustTarget.unit}) *`,
//                     `Quantity (${adjustTarget.unit}) *`,
//                   )}
//                   value={String(adjustForm.delta)}
//                   onChangeText={(value) =>
//                     setAdjustForm((previous) => ({
//                       ...previous,
//                       delta: Number(value) || 0,
//                     }))
//                   }
//                   keyboardType="decimal-pad"
//                 />

//                 <FormInput
//                   label={t('Lý do / Ghi chú', 'Reason / Notes')}
//                   value={adjustForm.note}
//                   onChangeText={(value) =>
//                     setAdjustForm((previous) => ({
//                       ...previous,
//                       note: value,
//                     }))
//                   }
//                   placeholder={t(
//                     'VD: Kiểm kê định kỳ, bù hao hụt...',
//                     'E.g. Daily recount, damaged box...',
//                   )}
//                 />

//                 <View style={styles.modalActions}>
//                   <ActionButton
//                     label={t('Hủy bỏ', 'Cancel')}
//                     onPress={() => setAdjustTarget(null)}
//                     variant="secondary"
//                   />
//                   <ActionButton
//                     label={t('Xác nhận kiểm kê', 'Confirm Adjustment')}
//                     onPress={handleSubmitAdjust}
//                     variant="warning"
//                     loading={adjustStockMutation.isPending}
//                     disabled={adjustStockMutation.isPending}
//                   />
//                 </View>
//               </ScrollView>
//             )}
//           </View>
//         </View>
//       </Modal>

//       {/* Create receipt modal */}
//       <Modal
//         visible={isReceiptModalOpen}
//         transparent
//         animationType="slide"
//         onRequestClose={closeReceiptModal}
//       >
//         <View style={styles.modalBackdrop}>
//           <View style={styles.largeModal}>
//             <ModalHeader
//               title={t('Tạo Phiếu Nhập Kho', 'Create Stock In Receipt')}
//               icon={<PackagePlus size={21} color={COLORS.green} />}
//               onClose={closeReceiptModal}
//             />

//             <ScrollView
//               keyboardShouldPersistTaps="handled"
//               showsVerticalScrollIndicator={false}
//             >
//               <ErrorMessage message={formError} />

//               <SelectField
//                 label={t(
//                   'Nhà cung cấp (Chọn hoặc nhập tên)',
//                   'Supplier / Vendor',
//                 )}
//                 value={receiptForm.supplierName}
//                 options={supplierOptions}
//                 onChange={(value) =>
//                   setReceiptForm((previous) => ({
//                     ...previous,
//                     supplierName: value,
//                   }))
//                 }
//               />

//               <FormInput
//                 label={t('Hoặc tự nhập tên NCC', 'Or type supplier name')}
//                 value={receiptForm.supplierName}
//                 onChangeText={(value) =>
//                   setReceiptForm((previous) => ({
//                     ...previous,
//                     supplierName: value,
//                   }))
//                 }
//                 placeholder={t(
//                   'Nhập tên nhà cung cấp...',
//                   'Enter supplier name...',
//                 )}
//               />

//               <View style={styles.receiptSectionHeader}>
//                 <Text style={styles.label}>
//                   {t('Danh sách nguyên liệu nhập kho *', 'Receipt Items *')}
//                 </Text>
//                 <TouchableOpacity
//                   style={styles.addLineButton}
//                   onPress={() =>
//                     setReceiptForm((previous) => ({
//                       ...previous,
//                       items: [
//                         ...previous.items,
//                         {
//                           inventoryItemId: '',
//                           quantity: 5,
//                           unitPrice: 50000,
//                         },
//                       ],
//                     }))
//                   }
//                 >
//                   <Plus size={15} color={COLORS.green} />
//                   <Text style={styles.addLineText}>
//                     {t('Thêm dòng', 'Add Line')}
//                   </Text>
//                 </TouchableOpacity>
//               </View>

//               {receiptForm.items.map((receiptItem, index) => (
//                 <View key={index} style={styles.receiptItemCard}>
//                   <View style={styles.receiptItemHeader}>
//                     <Text style={styles.receiptItemTitle}>
//                       {t('Nguyên liệu', 'Item')} #{index + 1}
//                     </Text>
//                     {receiptForm.items.length > 1 && (
//                       <TouchableOpacity
//                         onPress={() =>
//                           setReceiptForm((previous) => ({
//                             ...previous,
//                             items: previous.items.filter(
//                               (_, itemIndex) => itemIndex !== index,
//                             ),
//                           }))
//                         }
//                       >
//                         <Trash2 size={17} color={COLORS.red} />
//                       </TouchableOpacity>
//                     )}
//                   </View>

//                   <SelectField
//                     label={t('Chọn nguyên liệu', 'Select Ingredient')}
//                     value={receiptItem.inventoryItemId}
//                     options={inventoryOptions}
//                     placeholder={t(
//                       '-- Chọn nguyên liệu --',
//                       '-- Select Item --',
//                     )}
//                     onChange={(value) =>
//                       updateReceiptItem(index, 'inventoryItemId', value)
//                     }
//                   />

//                   <View style={styles.receiptNumberRow}>
//                     <View style={{ flex: 1 }}>
//                       <FormInput
//                         label={t('Số lượng', 'Quantity')}
//                         value={String(receiptItem.quantity)}
//                         onChangeText={(value) =>
//                           updateReceiptItem(index, 'quantity', value)
//                         }
//                         keyboardType="decimal-pad"
//                       />
//                     </View>
//                     <View style={{ flex: 1 }}>
//                       <FormInput
//                         label={t('Đơn giá', 'Unit Price')}
//                         value={String(receiptItem.unitPrice)}
//                         onChangeText={(value) =>
//                           updateReceiptItem(index, 'unitPrice', value)
//                         }
//                         keyboardType="numeric"
//                       />
//                     </View>
//                   </View>
//                 </View>
//               ))}

//               <View style={styles.receiptTotalBox}>
//                 <Text style={styles.receiptTotalLabel}>
//                   {t('Tổng tiền phiếu nhập:', 'Total Receipt Cost:')}
//                 </Text>
//                 <Text style={styles.receiptTotalValue}>
//                   {receiptTotal.toLocaleString('vi-VN')} VNĐ
//                 </Text>
//               </View>

//               <View style={styles.modalActions}>
//                 <ActionButton
//                   label={t('Hủy bỏ', 'Cancel')}
//                   onPress={closeReceiptModal}
//                   variant="secondary"
//                 />
//                 <ActionButton
//                   label={t('Xác nhận nhập kho', 'Confirm Stock Receipt')}
//                   onPress={handleSubmitReceipt}
//                   variant="green"
//                   loading={createReceiptMutation.isPending}
//                   disabled={createReceiptMutation.isPending}
//                 />
//               </View>
//             </ScrollView>
//           </View>
//         </View>
//       </Modal>

//       {/* Receipt history modal */}
//       <Modal
//         visible={isHistoryModalOpen}
//         transparent
//         animationType="slide"
//         onRequestClose={() => setIsHistoryModalOpen(false)}
//       >
//         <View style={styles.modalBackdrop}>
//           <View style={styles.largeModal}>
//             <ModalHeader
//               title={t('Lịch sử Phiếu Nhập Kho', 'Stock Inbound History')}
//               icon={<History size={20} color={COLORS.blue} />}
//               onClose={() => setIsHistoryModalOpen(false)}
//             />

//             <ScrollView showsVerticalScrollIndicator={false}>
//               {receipts.length === 0 ? (
//                 <View style={styles.stateContainer}>
//                   <FileText size={38} color="#C9C2BA" />
//                   <Text style={styles.stateText}>
//                     {t(
//                       'Chưa có phiếu nhập kho nào được tạo.',
//                       'No stock receipts recorded yet.',
//                     )}
//                   </Text>
//                 </View>
//               ) : (
//                 receipts.map((receipt: any) => (
//                   <View key={receipt.id} style={styles.historyCard}>
//                     <View style={styles.historyTop}>
//                       <View style={{ flex: 1 }}>
//                         <Text style={styles.receiptCode}>
//                           {receipt.receiptCode}
//                         </Text>
//                         <Text style={styles.historySupplier}>
//                           {receipt.supplierName ||
//                             t('Nhập kho nội bộ', 'Internal Restock')}
//                         </Text>
//                       </View>
//                       <Text style={styles.historyCost}>
//                         {Number(receipt.totalCost).toLocaleString('vi-VN')} VNĐ
//                       </Text>
//                     </View>

//                     <View style={styles.historyMeta}>
//                       <Clock size={13} color={COLORS.textSecondary} />
//                       <Text style={styles.historyMetaText}>
//                         {new Date(receipt.createdAt).toLocaleString('vi-VN')}
//                       </Text>
//                     </View>

//                     {receipt.managerName && (
//                       <Text style={styles.historyMetaText}>
//                         {t('Người tạo', 'Created by')}:{' '}
//                         <Text style={styles.historyManager}>
//                           {receipt.managerName}
//                         </Text>
//                       </Text>
//                     )}

//                     <View style={styles.historyDivider} />

//                     {receipt.details?.map((detail: any) => (
//                       <View key={detail.id} style={styles.historyDetail}>
//                         <Text style={styles.historyDetailName}>
//                           {detail.itemName}
//                         </Text>
//                         <Text style={styles.historyDetailQuantity}>
//                           +{detail.quantity} {detail.unit}
//                         </Text>
//                       </View>
//                     ))}
//                   </View>
//                 ))
//               )}
//             </ScrollView>

//             <View style={styles.modalActions}>
//               <ActionButton
//                 label={t('Đóng', 'Close')}
//                 onPress={() => setIsHistoryModalOpen(false)}
//                 variant="secondary"
//               />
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
//           if (!deleteItemMutation.isPending) setDeleteTarget(null)
//         }}
//       >
//         <View style={styles.modalBackdrop}>
//           <View style={styles.confirmModal}>
//             <View style={styles.confirmIcon}>
//               <Trash2 size={23} color={COLORS.red} />
//             </View>

//             <Text style={styles.confirmTitle}>
//               {t('Xác nhận xóa nguyên liệu', 'Delete Ingredient')}
//             </Text>

//             <Text style={styles.confirmDescription}>
//               {t(
//                 `Bạn có chắc chắn muốn xóa "${deleteTarget?.itemName || deleteTarget?.name}" không? Thao tác này sẽ xóa vĩnh viễn khỏi kho.`,
//                 `Are you sure you want to delete "${deleteTarget?.itemName || deleteTarget?.name}"? This cannot be undone.`,
//               )}
//             </Text>

//             <View style={styles.modalActions}>
//               <ActionButton
//                 label={t('Hủy bỏ', 'Cancel')}
//                 onPress={() => setDeleteTarget(null)}
//                 variant="secondary"
//                 disabled={deleteItemMutation.isPending}
//               />
//               <ActionButton
//                 label={t('Xác nhận xóa', 'Confirm Delete')}
//                 onPress={() => {
//                   if (deleteTarget) {
//                     deleteItemMutation.mutate(deleteTarget.id)
//                   }
//                 }}
//                 variant="danger"
//                 loading={deleteItemMutation.isPending}
//                 disabled={deleteItemMutation.isPending}
//               />
//             </View>
//           </View>
//         </View>
//       </Modal>
//     </View>
//   )
// }

// // Reusable components

// function ActionButton({
//   label,
//   icon,
//   onPress,
//   variant = 'secondary',
//   disabled = false,
//   loading = false,
// }: {
//   label: string
//   icon?: React.ReactNode
//   onPress: () => void
//   variant?: 'primary' | 'secondary' | 'green' | 'warning' | 'danger'
//   disabled?: boolean
//   loading?: boolean
// }) {
//   const buttonStyle =
//     variant === 'primary'
//       ? styles.primaryButton
//       : variant === 'green'
//         ? styles.greenButton
//         : variant === 'warning'
//           ? styles.warningButton
//           : variant === 'danger'
//             ? styles.dangerButton
//             : styles.secondaryButton

//   const textStyle =
//     variant === 'secondary'
//       ? styles.secondaryButtonText
//       : styles.filledButtonText

//   return (
//     <TouchableOpacity
//       style={[styles.actionButton, buttonStyle, disabled && styles.disabledButton]}
//       onPress={onPress}
//       disabled={disabled || loading}
//       activeOpacity={0.75}
//     >
//       {loading ? (
//         <ActivityIndicator
//           size="small"
//           color={variant === 'secondary' ? COLORS.orange : '#FFFFFF'}
//         />
//       ) : (
//         icon
//       )}
//       <Text style={textStyle}>{label}</Text>
//     </TouchableOpacity>
//   )
// }

// function StatCard({
//   icon,
//   iconBackground,
//   label,
//   value,
//   description,
//   color,
// }: {
//   icon: React.ReactNode
//   iconBackground: string
//   label: string
//   value: number
//   description: string
//   color: string
// }) {
//   return (
//     <View style={styles.statCard}>
//       <View style={[styles.statIcon, { backgroundColor: iconBackground }]}>
//         {icon}
//       </View>
//       <Text style={styles.statLabel}>{label}</Text>
//       <Text style={[styles.statValue, { color }]}>{value}</Text>
//       <Text style={styles.statDescription}>{description}</Text>
//     </View>
//   )
// }

// function FormInput({
//   label,
//   value,
//   onChangeText,
//   placeholder,
//   keyboardType = 'default',
//   autoCapitalize = 'sentences',
// }: {
//   label: string
//   value: string
//   onChangeText: (value: string) => void
//   placeholder?: string
//   keyboardType?: 'default' | 'numeric' | 'decimal-pad'
//   autoCapitalize?: 'none' | 'sentences' | 'words' | 'characters'
// }) {
//   return (
//     <View style={styles.field}>
//       <Text style={styles.label}>{label}</Text>
//       <TextInput
//         value={value}
//         onChangeText={onChangeText}
//         placeholder={placeholder}
//         placeholderTextColor={COLORS.muted}
//         keyboardType={keyboardType}
//         autoCapitalize={autoCapitalize}
//         style={styles.input}
//       />
//     </View>
//   )
// }

// function ModalHeader({
//   title,
//   icon,
//   onClose,
// }: {
//   title: string
//   icon: React.ReactNode
//   onClose: () => void
// }) {
//   return (
//     <View style={styles.modalHeader}>
//       <View style={styles.modalTitleRow}>
//         {icon}
//         <Text style={styles.modalTitle}>{title}</Text>
//       </View>
//       <TouchableOpacity onPress={onClose} style={styles.closeButton}>
//         <X size={20} color={COLORS.textSecondary} />
//       </TouchableOpacity>
//     </View>
//   )
// }

// function ErrorMessage({ message }: { message: string | null }) {
//   if (!message) return null

//   return (
//     <View style={styles.errorMessage}>
//       <AlertCircle size={17} color={COLORS.red} />
//       <Text style={styles.errorMessageText}>{message}</Text>
//     </View>
//   )
// }

// // Styles
// const styles = StyleSheet.create({
//   container: {
//     flex: 1,
//     backgroundColor: COLORS.background,
//   },
//   scroll: {
//     flex: 1,
//   },
//   content: {
//     padding: 18,
//     paddingBottom: 36,
//   },
//   toast: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     gap: 9,
//     padding: 13,
//     borderRadius: 12,
//     borderWidth: 1,
//     marginBottom: 16,
//   },
//   toastSuccess: {
//     backgroundColor: COLORS.greenLight,
//     borderColor: '#A7F3D0',
//   },
//   toastError: {
//     backgroundColor: COLORS.redLight,
//     borderColor: '#FECACA',
//   },
//   toastText: {
//     flex: 1,
//     color: COLORS.text,
//     fontSize: 13,
//     fontWeight: '600',
//   },
//   header: {
//     marginBottom: 20,
//   },
//   eyebrow: {
//     color: COLORS.orange,
//     fontSize: 10,
//     fontWeight: '800',
//     letterSpacing: 1.1,
//     marginBottom: 8,
//   },
//   titleRow: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     gap: 9,
//   },
//   pageTitle: {
//     flex: 1,
//     color: COLORS.text,
//     fontSize: 22,
//     fontWeight: '800',
//   },
//   description: {
//     color: COLORS.textSecondary,
//     fontSize: 13,
//     lineHeight: 20,
//     marginTop: 8,
//   },
//   headerActions: {
//     flexDirection: 'row',
//     flexWrap: 'wrap',
//     gap: 8,
//     marginTop: 16,
//   },
//   actionButton: {
//     minHeight: 40,
//     paddingHorizontal: 12,
//     paddingVertical: 9,
//     borderRadius: 10,
//     flexDirection: 'row',
//     alignItems: 'center',
//     justifyContent: 'center',
//     gap: 7,
//   },
//   primaryButton: {
//     backgroundColor: COLORS.orange,
//   },
//   greenButton: {
//     backgroundColor: COLORS.green,
//   },
//   warningButton: {
//     backgroundColor: COLORS.amber,
//   },
//   dangerButton: {
//     backgroundColor: COLORS.red,
//   },
//   secondaryButton: {
//     backgroundColor: COLORS.surface,
//     borderWidth: 1,
//     borderColor: COLORS.borderInput,
//   },
//   secondaryButtonText: {
//     color: COLORS.text,
//     fontSize: 12,
//     fontWeight: '700',
//   },
//   filledButtonText: {
//     color: '#FFFFFF',
//     fontSize: 12,
//     fontWeight: '700',
//   },
//   disabledButton: {
//     opacity: 0.45,
//   },
//   statsGrid: {
//     flexDirection: 'row',
//     flexWrap: 'wrap',
//     gap: 10,
//     marginBottom: 16,
//   },
//   statCard: {
//     width: '48%',
//     flexGrow: 1,
//     backgroundColor: COLORS.surface,
//     borderWidth: 1,
//     borderColor: COLORS.border,
//     borderRadius: 15,
//     padding: 13,
//   },
//   statIcon: {
//     width: 39,
//     height: 39,
//     borderRadius: 11,
//     alignItems: 'center',
//     justifyContent: 'center',
//     marginBottom: 10,
//   },
//   statLabel: {
//     color: COLORS.textSecondary,
//     fontSize: 10,
//     fontWeight: '700',
//     minHeight: 26,
//   },
//   statValue: {
//     fontSize: 25,
//     fontWeight: '900',
//     marginTop: 3,
//   },
//   statDescription: {
//     color: COLORS.textSecondary,
//     fontSize: 10,
//     marginTop: 3,
//   },
//   filterCard: {
//     backgroundColor: COLORS.surface,
//     borderWidth: 1,
//     borderColor: COLORS.border,
//     borderRadius: 15,
//     padding: 13,
//     marginBottom: 18,
//   },
//   searchBox: {
//     height: 44,
//     borderRadius: 10,
//     borderWidth: 1,
//     borderColor: COLORS.borderInput,
//     backgroundColor: '#FBF9F6',
//     flexDirection: 'row',
//     alignItems: 'center',
//     paddingHorizontal: 11,
//     gap: 8,
//   },
//   searchInput: {
//     flex: 1,
//     color: COLORS.text,
//     fontSize: 13,
//     paddingVertical: 7,
//   },
//   filterSelects: {
//     flexDirection: 'row',
//     gap: 10,
//     marginTop: 12,
//   },
//   filterSelect: {
//     flex: 1,
//   },
//   field: {
//     marginBottom: 13,
//   },
//   label: {
//     color: '#423D37',
//     fontSize: 12,
//     fontWeight: '700',
//     marginBottom: 6,
//   },
//   input: {
//     minHeight: 44,
//     borderWidth: 1,
//     borderColor: COLORS.borderInput,
//     borderRadius: 10,
//     backgroundColor: '#FBF9F6',
//     paddingHorizontal: 12,
//     paddingVertical: 9,
//     color: COLORS.text,
//     fontSize: 13,
//   },
//   selectButton: {
//     minHeight: 44,
//     borderWidth: 1,
//     borderColor: COLORS.borderInput,
//     borderRadius: 10,
//     backgroundColor: '#FBF9F6',
//     paddingHorizontal: 12,
//     flexDirection: 'row',
//     alignItems: 'center',
//     justifyContent: 'space-between',
//     gap: 8,
//   },
//   selectText: {
//     flex: 1,
//     color: COLORS.text,
//     fontSize: 12,
//     fontWeight: '500',
//   },
//   placeholderText: {
//     color: COLORS.muted,
//   },
//   selectArrow: {
//     color: COLORS.textSecondary,
//     fontSize: 20,
//   },
//   listHeader: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     justifyContent: 'space-between',
//     marginBottom: 11,
//   },
//   sectionTitle: {
//     color: COLORS.text,
//     fontSize: 16,
//     fontWeight: '800',
//   },
//   listCount: {
//     color: COLORS.textSecondary,
//     fontSize: 12,
//     fontWeight: '700',
//   },
//   inventoryCard: {
//     backgroundColor: COLORS.surface,
//     borderWidth: 1,
//     borderColor: COLORS.border,
//     borderRadius: 15,
//     padding: 14,
//   },
//   inventoryCardTop: {
//     flexDirection: 'row',
//     justifyContent: 'space-between',
//     alignItems: 'flex-start',
//     gap: 8,
//   },
//   itemIdentity: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     flex: 1,
//     gap: 10,
//   },
//   itemAvatar: {
//     width: 38,
//     height: 38,
//     borderRadius: 11,
//     backgroundColor: '#FFF7ED',
//     borderWidth: 1,
//     borderColor: '#FED7AA',
//     alignItems: 'center',
//     justifyContent: 'center',
//   },
//   itemAvatarText: {
//     color: COLORS.orange,
//     fontWeight: '900',
//     fontSize: 14,
//   },
//   itemIdentityText: {
//     flex: 1,
//   },
//   itemName: {
//     color: COLORS.text,
//     fontSize: 14,
//     fontWeight: '800',
//   },
//   itemId: {
//     color: COLORS.muted,
//     fontSize: 10,
//     marginTop: 3,
//   },
//   statusBadge: {
//     borderRadius: 20,
//     paddingHorizontal: 8,
//     paddingVertical: 5,
//     flexDirection: 'row',
//     alignItems: 'center',
//     gap: 5,
//   },
//   statusDot: {
//     width: 6,
//     height: 6,
//     borderRadius: 3,
//   },
//   statusText: {
//     fontSize: 10,
//     fontWeight: '800',
//   },
//   itemMetaRow: {
//     flexDirection: 'row',
//     gap: 18,
//     borderTopWidth: 1,
//     borderTopColor: '#F0EBE4',
//     marginTop: 13,
//     paddingTop: 11,
//   },
//   metaBlock: {
//     flex: 1,
//   },
//   metaLabel: {
//     color: COLORS.textSecondary,
//     fontSize: 10,
//     marginBottom: 4,
//   },
//   metaValue: {
//     color: COLORS.text,
//     fontSize: 12,
//     fontWeight: '600',
//   },
//   stockInfoRow: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     justifyContent: 'space-between',
//     backgroundColor: COLORS.surfaceAlt,
//     borderRadius: 10,
//     padding: 11,
//     marginTop: 12,
//   },
//   stockValue: {
//     fontSize: 21,
//     fontWeight: '900',
//     marginTop: 2,
//   },
//   stockUnit: {
//     fontSize: 12,
//     color: COLORS.textSecondary,
//     fontWeight: '600',
//   },
//   thresholdBlock: {
//     alignItems: 'flex-end',
//   },
//   cardActions: {
//     flexDirection: 'row',
//     justifyContent: 'flex-end',
//     alignItems: 'center',
//     gap: 8,
//     marginTop: 12,
//   },
//   adjustButton: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     gap: 6,
//     backgroundColor: COLORS.orangeLight,
//     borderColor: '#FED7AA',
//     borderWidth: 1,
//     borderRadius: 8,
//     paddingHorizontal: 10,
//     paddingVertical: 8,
//   },
//   adjustButtonText: {
//     color: COLORS.orange,
//     fontSize: 11,
//     fontWeight: '800',
//   },
//   iconButton: {
//     width: 35,
//     height: 35,
//     borderRadius: 8,
//     backgroundColor: COLORS.surfaceAlt,
//     alignItems: 'center',
//     justifyContent: 'center',
//   },
//   stateContainer: {
//     alignItems: 'center',
//     justifyContent: 'center',
//     padding: 30,
//     backgroundColor: COLORS.surface,
//     borderWidth: 1,
//     borderColor: COLORS.border,
//     borderRadius: 14,
//     gap: 10,
//   },
//   stateText: {
//     color: COLORS.textSecondary,
//     fontSize: 12,
//     textAlign: 'center',
//     lineHeight: 18,
//   },
//   errorText: {
//     color: COLORS.red,
//     fontSize: 13,
//     fontWeight: '600',
//     textAlign: 'center',
//   },
//   emptyTitle: {
//     color: COLORS.text,
//     fontSize: 15,
//     fontWeight: '800',
//   },
//   retryButton: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     gap: 7,
//     backgroundColor: COLORS.orange,
//     borderRadius: 9,
//     paddingHorizontal: 14,
//     paddingVertical: 9,
//   },
//   retryText: {
//     color: '#FFFFFF',
//     fontSize: 12,
//     fontWeight: '700',
//   },
//   footerInfo: {
//     borderTopWidth: 1,
//     borderTopColor: COLORS.border,
//     marginTop: 17,
//     paddingTop: 12,
//     gap: 4,
//   },
//   footerText: {
//     color: COLORS.text,
//     fontSize: 11,
//     fontWeight: '700',
//   },
//   footerSubtext: {
//     color: COLORS.muted,
//     fontSize: 10,
//   },
//   modalBackdrop: {
//     flex: 1,
//     backgroundColor: 'rgba(28, 25, 23, 0.48)',
//     justifyContent: 'center',
//     alignItems: 'center',
//     padding: 16,
//   },
//   formModal: {
//     width: '100%',
//     maxHeight: '88%',
//     backgroundColor: COLORS.surface,
//     borderRadius: 18,
//     padding: 18,
//   },
//   largeModal: {
//     width: '100%',
//     maxHeight: '90%',
//     backgroundColor: COLORS.surface,
//     borderRadius: 18,
//     padding: 18,
//   },
//   confirmModal: {
//     width: '100%',
//     backgroundColor: COLORS.surface,
//     borderRadius: 18,
//     padding: 20,
//   },
//   modalHeader: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     justifyContent: 'space-between',
//     borderBottomWidth: 1,
//     borderBottomColor: COLORS.border,
//     paddingBottom: 13,
//     marginBottom: 16,
//   },
//   modalTitleRow: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     gap: 8,
//     flex: 1,
//   },
//   modalTitle: {
//     flex: 1,
//     color: COLORS.text,
//     fontSize: 16,
//     fontWeight: '800',
//   },
//   closeButton: {
//     padding: 4,
//   },
//   modalActions: {
//     flexDirection: 'row',
//     justifyContent: 'flex-end',
//     flexWrap: 'wrap',
//     gap: 9,
//     borderTopWidth: 1,
//     borderTopColor: COLORS.border,
//     paddingTop: 14,
//     marginTop: 8,
//     marginBottom: 3,
//   },
//   errorMessage: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     gap: 8,
//     backgroundColor: COLORS.redLight,
//     borderWidth: 1,
//     borderColor: '#FECACA',
//     borderRadius: 10,
//     padding: 11,
//     marginBottom: 13,
//   },
//   errorMessageText: {
//     flex: 1,
//     color: '#B91C1C',
//     fontSize: 12,
//   },
//   selectModal: {
//     width: '100%',
//     maxHeight: '70%',
//     backgroundColor: COLORS.surface,
//     borderRadius: 16,
//     padding: 16,
//   },
//   option: {
//     minHeight: 46,
//     borderBottomWidth: 1,
//     borderBottomColor: '#F0EBE4',
//     flexDirection: 'row',
//     alignItems: 'center',
//     justifyContent: 'space-between',
//     paddingHorizontal: 7,
//   },
//   optionSelected: {
//     backgroundColor: COLORS.orangeLight,
//   },
//   optionText: {
//     color: COLORS.text,
//     fontSize: 13,
//   },
//   optionTextSelected: {
//     color: COLORS.orange,
//     fontWeight: '800',
//   },
//   currentStockBox: {
//     backgroundColor: COLORS.surfaceAlt,
//     borderWidth: 1,
//     borderColor: COLORS.border,
//     borderRadius: 12,
//     padding: 13,
//     marginBottom: 16,
//     flexDirection: 'row',
//     alignItems: 'center',
//     gap: 8,
//   },
//   currentStockName: {
//     color: COLORS.text,
//     fontSize: 13,
//     fontWeight: '800',
//     marginBottom: 4,
//   },
//   currentStockValue: {
//     color: COLORS.orange,
//     fontSize: 16,
//     fontWeight: '900',
//   },
//   adjustTypeRow: {
//     flexDirection: 'row',
//     gap: 8,
//     marginBottom: 15,
//   },
//   adjustTypeButton: {
//     flex: 1,
//     minHeight: 43,
//     borderWidth: 1,
//     borderColor: COLORS.borderInput,
//     borderRadius: 10,
//     flexDirection: 'row',
//     alignItems: 'center',
//     justifyContent: 'center',
//     gap: 5,
//     paddingHorizontal: 5,
//   },
//   adjustTypeInActive: {
//     backgroundColor: COLORS.greenLight,
//     borderColor: '#6EE7B7',
//   },
//   adjustTypeOutActive: {
//     backgroundColor: COLORS.redLight,
//     borderColor: '#FCA5A5',
//   },
//   adjustTypeText: {
//     color: COLORS.text,
//     fontSize: 10,
//     fontWeight: '700',
//   },
//   receiptSectionHeader: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     justifyContent: 'space-between',
//     marginBottom: 8,
//   },
//   addLineButton: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     gap: 4,
//   },
//   addLineText: {
//     color: COLORS.green,
//     fontSize: 11,
//     fontWeight: '800',
//   },
//   receiptItemCard: {
//     backgroundColor: COLORS.surfaceAlt,
//     borderWidth: 1,
//     borderColor: COLORS.border,
//     borderRadius: 12,
//     padding: 11,
//     marginBottom: 10,
//   },
//   receiptItemHeader: {
//     flexDirection: 'row',
//     justifyContent: 'space-between',
//     alignItems: 'center',
//     marginBottom: 9,
//   },
//   receiptItemTitle: {
//     color: COLORS.text,
//     fontSize: 12,
//     fontWeight: '800',
//   },
//   receiptNumberRow: {
//     flexDirection: 'row',
//     gap: 10,
//   },
//   receiptTotalBox: {
//     backgroundColor: COLORS.greenLight,
//     borderWidth: 1,
//     borderColor: '#A7F3D0',
//     borderRadius: 11,
//     padding: 13,
//     marginTop: 4,
//     gap: 6,
//   },
//   receiptTotalLabel: {
//     color: COLORS.textSecondary,
//     fontSize: 11,
//     fontWeight: '700',
//   },
//   receiptTotalValue: {
//     color: '#047857',
//     fontSize: 19,
//     fontWeight: '900',
//     textAlign: 'right',
//   },
//   historyCard: {
//     backgroundColor: COLORS.surfaceAlt,
//     borderWidth: 1,
//     borderColor: COLORS.border,
//     borderRadius: 13,
//     padding: 13,
//     marginBottom: 11,
//   },
//   historyTop: {
//     flexDirection: 'row',
//     alignItems: 'flex-start',
//     gap: 8,
//   },
//   receiptCode: {
//     color: COLORS.blue,
//     fontSize: 11,
//     fontWeight: '900',
//     marginBottom: 5,
//   },
//   historySupplier: {
//     color: COLORS.text,
//     fontSize: 13,
//     fontWeight: '800',
//   },
//   historyCost: {
//     color: COLORS.green,
//     fontSize: 12,
//     fontWeight: '900',
//   },
//   historyMeta: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     gap: 6,
//     marginTop: 10,
//   },
//   historyMetaText: {
//     color: COLORS.textSecondary,
//     fontSize: 10,
//     marginTop: 5,
//   },
//   historyManager: {
//     color: COLORS.text,
//     fontWeight: '800',
//   },
//   historyDivider: {
//     height: 1,
//     backgroundColor: COLORS.border,
//     marginVertical: 10,
//   },
//   historyDetail: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     justifyContent: 'space-between',
//     backgroundColor: COLORS.surface,
//     borderRadius: 8,
//     padding: 9,
//     marginBottom: 6,
//   },
//   historyDetailName: {
//     flex: 1,
//     color: COLORS.text,
//     fontSize: 11,
//     fontWeight: '600',
//   },
//   historyDetailQuantity: {
//     color: COLORS.orange,
//     fontSize: 11,
//     fontWeight: '900',
//   },
//   confirmIcon: {
//     width: 48,
//     height: 48,
//     borderRadius: 13,
//     backgroundColor: COLORS.redLight,
//     borderWidth: 1,
//     borderColor: '#FECACA',
//     alignItems: 'center',
//     justifyContent: 'center',
//     marginBottom: 13,
//   },
//   confirmTitle: {
//     color: COLORS.text,
//     fontSize: 17,
//     fontWeight: '900',
//   },
//   confirmDescription: {
//     color: COLORS.textSecondary,
//     fontSize: 13,
//     lineHeight: 20,
//     marginTop: 8,
//   },
// })

import React, { useEffect, useMemo, useState } from 'react'
import {
  ActivityIndicator,
  Alert,
  Modal,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
  useWindowDimensions,
} from 'react-native'
import {
  AlertCircle,
  AlertTriangle,
  ArrowDownRight,
  ArrowUpRight,
  CheckCircle2,
  Clock,
  Download,
  Edit2,
  FileText,
  History,
  Layers,
  Package,
  PackageCheck,
  PackagePlus,
  PackageX,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  X,
} from 'lucide-react-native'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

import ManagerLayout from '@/components/manager/ManagerLayout'
import {
  inventoryService,
  type InventoryItem,
  type CreateInventoryPayload,
  type UpdateInventoryPayload,
  type AdjustStockPayload,
  type CreateReceiptPayload,
} from '@/services/modules/inventoryService'
import { suppliersService } from '@/services/modules/suppliersService'
import { useManagerLocale } from '@/contexts/ManagerLocaleContext'

const COLORS = {
  background: '#FFFFFF',
  surface: '#FFFFFF',
  surfaceAlt: '#FAFAF9',
  border: '#E7E5E4',
  borderInput: '#D6D3D1',
  text: '#1C1917',
  textSecondary: '#78716C',
  muted: '#A8A29E',
  orange: '#EA580C',
  orangeDark: '#C2410C',
  orangeLight: '#FFF7ED',
  green: '#059669',
  greenLight: '#ECFDF5',
  amber: '#D97706',
  amberLight: '#FFFBEB',
  red: '#DC2626',
  redLight: '#FEF2F2',
  blue: '#2563EB',
  blueLight: '#EFF6FF',
}

const CATEGORIES = [
  { key: 'ALL', vi: 'Tất cả danh mục', en: 'All Categories' },
  { key: 'Hải sản tươi', vi: 'Hải sản tươi', en: 'Fresh Seafood' },
  { key: 'Thịt các loại', vi: 'Thịt các loại', en: 'Meats & Beef' },
  { key: 'Gia cầm & Trứng', vi: 'Gia cầm & Trứng', en: 'Poultry & Eggs' },
  { key: 'Rau củ & Nấm', vi: 'Rau củ & Nấm', en: 'Vegetables & Mushrooms' },
  { key: 'Bơ sữa & Phô mai', vi: 'Bơ sữa & Phô mai', en: 'Dairy & Cheese' },
  { key: 'Đồ khô & Bột', vi: 'Đồ khô & Bột', en: 'Dry Goods & Flour' },
  { key: 'Gia vị & Sốt', vi: 'Gia vị & Sốt', en: 'Spices & Sauces' },
  { key: 'Khác', vi: 'Khác', en: 'Other' },
]

const STATUS_FILTERS = [
  { key: 'ALL', vi: 'Tất cả trạng thái', en: 'All Statuses' },
  { key: 'OK', vi: 'Còn hàng', en: 'In Stock' },
  { key: 'LOW', vi: 'Sắp hết', en: 'Low Stock' },
  { key: 'OUT', vi: 'Hết hàng', en: 'Out of Stock' },
]

type SelectOption = { label: string; value: string }
type ToastState = { message: string; type: 'success' | 'error' }

export default function InventoryScreen() {
  const { isEn, t } = useManagerLocale()
  const queryClient = useQueryClient()
  const { width } = useWindowDimensions()
  const isWide = width >= 1100
  const isCompact = width < 640

  const [searchTerm, setSearchTerm] = useState('')
  const [selectedCategory, setSelectedCategory] = useState('ALL')
  const [selectedStatus, setSelectedStatus] = useState('ALL')

  const [isAddModalOpen, setIsAddModalOpen] = useState(false)
  const [editTarget, setEditTarget] = useState<InventoryItem | null>(null)
  const [adjustTarget, setAdjustTarget] = useState<InventoryItem | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<InventoryItem | null>(null)
  const [isReceiptModalOpen, setIsReceiptModalOpen] = useState(false)
  const [isHistoryModalOpen, setIsHistoryModalOpen] = useState(false)

  const [itemForm, setItemForm] = useState<CreateInventoryPayload>({
    itemName: '',
    unit: 'kg',
    currentStock: 10,
    minAlertThreshold: 5,
    category: 'Rau củ & Nấm',
    sku: '',
  })

  const [adjustForm, setAdjustForm] = useState({
    delta: 5,
    type: 'IN_RECEIPT',
    note: '',
  })

  const [receiptForm, setReceiptForm] = useState<{
    supplierName: string
    items: { inventoryItemId: string; quantity: number; unitPrice: number }[]
  }>({
    supplierName: '',
    items: [{ inventoryItemId: '', quantity: 10, unitPrice: 50000 }],
  })

  const [formError, setFormError] = useState<string | null>(null)
  const [toast, setToast] = useState<ToastState | null>(null)

  useEffect(() => {
    if (!toast) return
    const timer = setTimeout(() => setToast(null), 3500)
    return () => clearTimeout(timer)
  }, [toast])

  const showToast = (message: string, type: ToastState['type'] = 'success') => {
    setToast({ message, type })
  }

  const {
    data: items = [],
    isLoading,
    isError,
    refetch,
  } = useQuery({
    queryKey: ['inventory'],
    queryFn: inventoryService.getAll,
  })

  const { data: receipts = [] } = useQuery({
    queryKey: ['inventory-receipts'],
    queryFn: inventoryService.getReceipts,
  })

  const { data: suppliersList = [] } = useQuery({
    queryKey: ['suppliers-list'],
    queryFn: () => suppliersService.getAll(),
  })

  const resetItemForm = () => {
    setItemForm({
      itemName: '',
      unit: 'kg',
      currentStock: 10,
      minAlertThreshold: 5,
      category: 'Rau củ & Nấm',
      sku: '',
    })
    setFormError(null)
  }

  const closeItemModal = () => {
    setIsAddModalOpen(false)
    setEditTarget(null)
    resetItemForm()
  }

  const closeReceiptModal = () => {
    setIsReceiptModalOpen(false)
    setFormError(null)
  }

  const createItemMutation = useMutation({
    mutationFn: (payload: CreateInventoryPayload) => inventoryService.create(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['inventory'] })
      closeItemModal()
      showToast(t('Thêm nguyên liệu thành công!', 'Ingredient added successfully!'))
    },
    onError: (err: any) => {
      const msg = err.response?.data?.message || t('Không thể thêm nguyên liệu.', 'Failed to add ingredient.')
      setFormError(Array.isArray(msg) ? msg.join(', ') : msg)
    },
  })

  const updateItemMutation = useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: UpdateInventoryPayload }) =>
      inventoryService.update(id, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['inventory'] })
      closeItemModal()
      showToast(t('Cập nhật nguyên liệu thành công!', 'Ingredient updated successfully!'))
    },
    onError: (err: any) => {
      const msg = err.response?.data?.message || t('Không thể cập nhật nguyên liệu.', 'Failed to update ingredient.')
      setFormError(Array.isArray(msg) ? msg.join(', ') : msg)
    },
  })

  const deleteItemMutation = useMutation({
    mutationFn: (id: string) => inventoryService.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['inventory'] })
      setDeleteTarget(null)
      showToast(t('Đã xóa nguyên liệu.', 'Ingredient deleted successfully.'))
    },
    onError: (err: any) => {
      const msg = err.response?.data?.message || t('Không thể xóa nguyên liệu.', 'Failed to delete ingredient.')
      showToast(Array.isArray(msg) ? msg.join(', ') : msg, 'error')
    },
  })

  const adjustStockMutation = useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: AdjustStockPayload }) =>
      inventoryService.adjustStock(id, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['inventory'] })
      setAdjustTarget(null)
      showToast(t('Điều chỉnh số lượng tồn kho thành công!', 'Stock level adjusted successfully!'))
    },
    onError: (err: any) => {
      const msg = err.response?.data?.message || t('Không thể điều chỉnh tồn kho.', 'Failed to adjust stock.')
      showToast(Array.isArray(msg) ? msg.join(', ') : msg, 'error')
    },
  })

  const createReceiptMutation = useMutation({
    mutationFn: (payload: CreateReceiptPayload) => inventoryService.createReceipt(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['inventory'] })
      queryClient.invalidateQueries({ queryKey: ['inventory-receipts'] })
      closeReceiptModal()
      setReceiptForm({
        supplierName: '',
        items: [{ inventoryItemId: '', quantity: 10, unitPrice: 50000 }],
      })
      showToast(t(
        'Tạo phiếu nhập kho thành công! Tồn kho đã được cộng dồn.',
        'Stock receipt created successfully! Inventory updated.',
      ))
    },
    onError: (err: any) => {
      const msg = err.response?.data?.message || t('Không thể tạo phiếu nhập kho.', 'Failed to create stock receipt.')
      setFormError(Array.isArray(msg) ? msg.join(', ') : msg)
    },
  })

  const handleOpenAddModal = () => {
    resetItemForm()
    setEditTarget(null)
    setIsAddModalOpen(true)
  }

  const handleOpenEditModal = (item: InventoryItem) => {
    setEditTarget(item)
    setItemForm({
      itemName: item.itemName || item.name,
      unit: item.unit,
      minAlertThreshold: item.minAlertThreshold,
      category: item.category || 'Khác',
      sku: item.sku || '',
    })
    setFormError(null)
  }

  const handleOpenAdjustModal = (item: InventoryItem) => {
    setAdjustTarget(item)
    setAdjustForm({ delta: 5, type: 'IN_RECEIPT', note: '' })
  }

  const handleSubmitItem = () => {
    setFormError(null)

    if (!itemForm.itemName.trim()) {
      setFormError(t('Vui lòng nhập tên nguyên liệu.', 'Please enter ingredient name.'))
      return
    }

    if (!itemForm.unit.trim()) {
      setFormError(t('Vui lòng nhập đơn vị tính (kg, g, lít...).', 'Please enter measurement unit.'))
      return
    }

    if (editTarget) {
      updateItemMutation.mutate({
        id: editTarget.id,
        payload: {
          itemName: itemForm.itemName.trim(),
          unit: itemForm.unit.trim(),
          minAlertThreshold: Number(itemForm.minAlertThreshold),
          category: itemForm.category,
          sku: itemForm.sku?.trim() || undefined,
        },
      })
    } else {
      createItemMutation.mutate({
        itemName: itemForm.itemName.trim(),
        unit: itemForm.unit.trim(),
        currentStock: Number(itemForm.currentStock) || 0,
        minAlertThreshold: Number(itemForm.minAlertThreshold) || 0,
        category: itemForm.category,
        sku: itemForm.sku?.trim() || undefined,
      })
    }
  }

  const handleSubmitAdjust = () => {
    if (!adjustTarget) return

    if (Number(adjustForm.delta) <= 0) {
      Alert.alert(
        t('Số lượng không hợp lệ', 'Invalid quantity'),
        t('Số lượng phải lớn hơn 0.', 'Quantity must be greater than 0.'),
      )
      return
    }

    let delta = Number(adjustForm.delta)
    if (adjustForm.type === 'WASTE_SPOILED') delta = -Math.abs(delta)
    else if (adjustForm.type === 'IN_RECEIPT') delta = Math.abs(delta)

    adjustStockMutation.mutate({
      id: adjustTarget.id,
      payload: {
        deltaQuantity: delta,
        movementType: adjustForm.type as any,
        note: adjustForm.note.trim() || undefined,
      },
    })
  }

  const handleSubmitReceipt = () => {
    setFormError(null)
    const validItems = receiptForm.items.filter(
      (item) => item.inventoryItemId && item.quantity > 0,
    )

    if (validItems.length === 0) {
      setFormError(t(
        'Vui lòng chọn ít nhất 1 nguyên liệu hợp lệ để nhập kho.',
        'Please select at least 1 valid ingredient.',
      ))
      return
    }

    createReceiptMutation.mutate({
      supplierName: receiptForm.supplierName.trim() || undefined,
      details: validItems.map((item) => ({
        inventoryItemId: item.inventoryItemId,
        quantity: Number(item.quantity),
        unitPrice: Number(item.unitPrice) || 0,
      })),
    })
  }

  const updateReceiptItem = (
    index: number,
    field: 'inventoryItemId' | 'quantity' | 'unitPrice',
    value: string,
  ) => {
    setReceiptForm((previous) => ({
      ...previous,
      items: previous.items.map((item, itemIndex) => {
        if (itemIndex !== index) return item
        if (field === 'inventoryItemId') return { ...item, inventoryItemId: value }
        return { ...item, [field]: Number(value) || 0 }
      }),
    }))
  }

  const filteredItems = useMemo(() => {
    return items.filter((item) => {
      const query = searchTerm.toLowerCase().trim()
      const nameMatch =
        !query ||
        item.itemName?.toLowerCase().includes(query) ||
        item.name?.toLowerCase().includes(query) ||
        item.sku?.toLowerCase().includes(query)
      const categoryMatch = selectedCategory === 'ALL' || item.category === selectedCategory

      let statusMatch = true
      if (selectedStatus === 'OK') statusMatch = item.currentStock > item.minAlertThreshold
      else if (selectedStatus === 'LOW') {
        statusMatch = item.currentStock > 0 && item.currentStock <= item.minAlertThreshold
      } else if (selectedStatus === 'OUT') statusMatch = item.currentStock <= 0

      return nameMatch && categoryMatch && statusMatch
    })
  }, [items, searchTerm, selectedCategory, selectedStatus])

  const stats = useMemo(() => {
    let low = 0
    let out = 0
    let ok = 0

    for (const item of items) {
      if (item.currentStock <= 0) out++
      else if (item.currentStock <= item.minAlertThreshold) low++
      else ok++
    }

    return { total: items.length, low, out, ok }
  }, [items])

  const receiptTotal = useMemo(
    () => receiptForm.items.reduce(
      (sum, item) => sum + (Number(item.quantity) || 0) * (Number(item.unitPrice) || 0),
      0,
    ),
    [receiptForm.items],
  )

  const handleExportCsv = async () => {
    if (!items.length) return

    const headers = [
      'ID', 'SKU', 'Ingredient Name', 'Category',
      'Current Stock', 'Unit', 'Min Alert Threshold', 'Status',
    ]

    const rows = items.map((item) => {
      let status = 'In Stock'
      if (item.currentStock <= 0) status = 'Out of Stock'
      else if (item.currentStock <= item.minAlertThreshold) status = 'Low Stock'

      const escapeCsv = (value: string) => `"${String(value).replace(/"/g, '""')}"`
      return [
        item.id,
        escapeCsv(item.sku || ''),
        escapeCsv(item.itemName || item.name),
        escapeCsv(item.category || ''),
        item.currentStock,
        escapeCsv(item.unit),
        item.minAlertThreshold,
        escapeCsv(status),
      ].join(',')
    })

    const csvContent = '\uFEFF' + [headers.join(','), ...rows].join('\n')
    try {
      await Share.share({ title: 'ROMS Inventory CSV', message: csvContent })
      showToast(t('Đã mở chia sẻ dữ liệu CSV.', 'CSV data is ready to share.'))
    } catch {
      showToast(t('Không thể chia sẻ dữ liệu CSV.', 'Unable to share CSV data.'), 'error')
    }
  }

  const categoryOptions = CATEGORIES.map((category) => ({
    value: category.key,
    label: isEn ? category.en : category.vi,
  }))

  const statusOptions = STATUS_FILTERS.map((status) => ({
    value: status.key,
    label: isEn ? status.en : status.vi,
  }))

  const inventoryOptions = items.map((item) => ({
    value: item.id,
    label: `${item.itemName || item.name} (${item.unit})`,
  }))

  const supplierOptions = [
    { value: '', label: t('-- Chọn Nhà cung cấp --', '-- Select Supplier --') },
    ...suppliersList.map((supplier: any) => ({
      value: supplier.name,
      label: `${supplier.name} (${supplier.category || ''})`,
    })),
  ]

  const isSavingItem = createItemMutation.isPending || updateItemMutation.isPending

  const getItemStatus = (item: InventoryItem) => {
    if (item.currentStock <= 0) return 'OUT'
    if (item.currentStock <= item.minAlertThreshold) return 'LOW'
    return 'OK'
  }

  const renderInventoryItem = (item: InventoryItem) => {
    const status = getItemStatus(item)
    const statusColor = status === 'OUT' ? COLORS.red : status === 'LOW' ? COLORS.amber : COLORS.green
    const statusBackground = status === 'OUT'
      ? COLORS.redLight
      : status === 'LOW'
        ? COLORS.amberLight
        : COLORS.greenLight

    return (
      <View key={item.id} style={[styles.inventoryCard, isWide && styles.inventoryCardWide]}>
        <View style={styles.inventoryCardTop}>
          <View style={styles.itemIdentity}>
            <View style={styles.itemAvatar}>
              <Text style={styles.itemAvatarText}>
                {(item.itemName || item.name)?.[0]?.toUpperCase() || '?'}
              </Text>
            </View>
            <View style={styles.itemIdentityText}>
              <Text style={styles.itemName}>{item.itemName || item.name}</Text>
              <Text style={styles.itemId}>ID: {item.id.slice(0, 8)}</Text>
            </View>
          </View>
          <View style={[styles.statusBadge, { backgroundColor: statusBackground }]}>
            <View style={[styles.statusDot, { backgroundColor: statusColor }]} />
            <Text style={[styles.statusText, { color: statusColor }]}>
              {status === 'OUT'
                ? t('Hết hàng', 'Out of Stock')
                : status === 'LOW'
                  ? t('Sắp hết', 'Low Stock')
                  : t('Còn hàng', 'In Stock')}
            </Text>
          </View>
        </View>

        <View style={styles.itemMetaRow}>
          <View style={styles.metaBlock}>
            <Text style={styles.metaLabel}>{t('Danh mục', 'Category')}</Text>
            <Text style={styles.metaValue} numberOfLines={1}>{item.category || 'Khác'}</Text>
          </View>
          <View style={styles.metaBlock}>
            <Text style={styles.metaLabel}>SKU</Text>
            <Text style={styles.metaValue} numberOfLines={1}>
              {item.sku || `ING-${item.id.slice(0, 6).toUpperCase()}`}
            </Text>
          </View>
        </View>

        <View style={styles.stockInfoRow}>
          <View style={styles.stockMain}>
            <Text style={styles.metaLabel}>{t('Tồn kho hiện tại', 'Current Stock')}</Text>
            <Text style={[styles.stockValue, { color: statusColor }]}>
              {Number(item.currentStock).toFixed(2)} <Text style={styles.stockUnit}>{item.unit}</Text>
            </Text>
          </View>
          <View style={styles.thresholdBlock}>
            <Text style={styles.metaLabel}>{t('Cảnh báo tối thiểu', 'Min Alert')}</Text>
            <Text style={styles.metaValue}>
              {Number(item.minAlertThreshold).toFixed(2)} {item.unit}
            </Text>
          </View>
        </View>

        <View style={styles.cardActions}>
          <TouchableOpacity style={styles.adjustButton} onPress={() => handleOpenAdjustModal(item)}>
            <RefreshCw size={15} color={COLORS.orange} />
            <Text style={styles.adjustButtonText}>{t('Kiểm kê', 'Adjust')}</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.iconButton} onPress={() => handleOpenEditModal(item)}>
            <Edit2 size={17} color={COLORS.textSecondary} />
          </TouchableOpacity>
          <TouchableOpacity style={styles.iconButton} onPress={() => setDeleteTarget(item)}>
            <Trash2 size={17} color={COLORS.red} />
          </TouchableOpacity>
        </View>
      </View>
    )
  }

  return (
    <ManagerLayout activeKey="inventory">
      <View style={styles.container}>
        <ScrollView
          style={styles.scroll}
          contentContainerStyle={[
            styles.content,
            { paddingHorizontal: isCompact ? 14 : isWide ? 28 : 22 },
          ]}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.pageInner}>
            {toast && (
              <View style={[
                styles.toast,
                toast.type === 'success' ? styles.toastSuccess : styles.toastError,
              ]}>
                {toast.type === 'success'
                  ? <CheckCircle2 size={19} color={COLORS.green} />
                  : <AlertCircle size={19} color={COLORS.red} />}
                <Text style={styles.toastText}>{toast.message}</Text>
                <TouchableOpacity onPress={() => setToast(null)}>
                  <X size={17} color={COLORS.textSecondary} />
                </TouchableOpacity>
              </View>
            )}

            <View style={styles.header}>
              <Text style={styles.eyebrow}>
                {t('QUẢN LÝ KHO & ĐỊNH LƯỢNG NGUYÊN LIỆU', 'INVENTORY & INGREDIENTS TRACKING')}
              </Text>
              <View style={styles.titleRow}>
                <View style={styles.titleIcon}>
                  <Package size={24} color={COLORS.orange} />
                </View>
                <Text style={styles.pageTitle}>
                  {t('Kho Nguyên Liệu & Tồn Kho', 'Inventory & Stock Levels')}
                </Text>
              </View>
              <Text style={styles.description}>
                {t(
                  'Giám sát số lượng tồn kho theo thời gian thực, thiết lập cảnh báo nguyên liệu sắp hết và quản lý phiếu nhập hàng trực tiếp với cơ sở dữ liệu.',
                  'Monitor live ingredient stock balances, minimum alert thresholds, and process warehouse inbound receipts with real-time database sync.',
                )}
              </Text>
              <View style={styles.headerActions}>
                <ActionButton
                  label={t('Lịch sử nhập kho', 'Receipts Log')}
                  icon={<History size={16} color={COLORS.text} />}
                  onPress={() => setIsHistoryModalOpen(true)}
                  variant="secondary"
                />
                <ActionButton
                  label={t('Xuất CSV', 'Export CSV')}
                  icon={<Download size={16} color={COLORS.text} />}
                  onPress={handleExportCsv}
                  variant="secondary"
                  disabled={items.length === 0}
                />
                <ActionButton
                  label={t('Nhập kho', 'Stock In')}
                  icon={<PackagePlus size={17} color="#FFFFFF" />}
                  onPress={() => {
                    setFormError(null)
                    setIsReceiptModalOpen(true)
                  }}
                  variant="green"
                />
                <ActionButton
                  label={t('Thêm nguyên liệu', 'Add Item')}
                  icon={<Plus size={17} color="#FFFFFF" />}
                  onPress={handleOpenAddModal}
                  variant="primary"
                />
              </View>
            </View>

            <View style={styles.statsGrid}>
              <StatCard
                icon={<Layers size={21} color={COLORS.orange} />}
                iconBackground={COLORS.orangeLight}
                label={t('Tổng mặt hàng', 'Total Ingredients')}
                value={stats.total}
                description={t('Đang quản lý', 'In catalog')}
                color={COLORS.text}
              />
              <StatCard
                icon={<AlertTriangle size={21} color={COLORS.amber} />}
                iconBackground={COLORS.amberLight}
                label={t('Cảnh báo sắp hết', 'Low Stock Alert')}
                value={stats.low}
                description={t('Cần nhập thêm', 'Needs reorder')}
                color={COLORS.amber}
              />
              <StatCard
                icon={<PackageX size={21} color={COLORS.red} />}
                iconBackground={COLORS.redLight}
                label={t('Hết hàng', 'Out of Stock')}
                value={stats.out}
                description={t('Tồn kho = 0', 'Zero balance')}
                color={COLORS.red}
              />
              <StatCard
                icon={<PackageCheck size={21} color={COLORS.green} />}
                iconBackground={COLORS.greenLight}
                label={t('Đủ tồn kho', 'Healthy Stock')}
                value={stats.ok}
                description={t('Đạt ngưỡng an toàn', 'Above threshold')}
                color={COLORS.green}
              />
            </View>

            <View style={styles.filterCard}>
              <View style={styles.searchBox}>
                <Search size={18} color={COLORS.muted} />
                <TextInput
                  value={searchTerm}
                  onChangeText={setSearchTerm}
                  placeholder={t('Tìm theo tên nguyên liệu, mã SKU...', 'Search by ingredient name, SKU code...')}
                  placeholderTextColor={COLORS.muted}
                  style={styles.searchInput}
                />
                {!!searchTerm && (
                  <TouchableOpacity onPress={() => setSearchTerm('')}>
                    <X size={17} color={COLORS.muted} />
                  </TouchableOpacity>
                )}
              </View>
              <View style={[styles.filterSelects, isCompact && styles.filterSelectsCompact]}>
                <View style={styles.filterSelect}>
                  <SelectField
                    label={t('Danh mục', 'Category')}
                    value={selectedCategory}
                    options={categoryOptions}
                    onChange={setSelectedCategory}
                  />
                </View>
                <View style={styles.filterSelect}>
                  <SelectField
                    label={t('Trạng thái', 'Status')}
                    value={selectedStatus}
                    options={statusOptions}
                    onChange={setSelectedStatus}
                  />
                </View>
              </View>
            </View>

            <View style={styles.listHeader}>
              <View>
                <Text style={styles.sectionTitle}>{t('Danh sách nguyên liệu', 'Inventory Items')}</Text>
                <Text style={styles.sectionSubtitle}>
                  {t('Theo dõi số lượng và tình trạng từng nguyên liệu', 'Track quantity and stock status for each ingredient')}
                </Text>
              </View>
              <View style={styles.countBadge}>
                <Text style={styles.listCount}>{filteredItems.length} / {items.length}</Text>
              </View>
            </View>

            {isLoading ? (
              <View style={styles.stateContainer}>
                <ActivityIndicator size="large" color={COLORS.orange} />
                <Text style={styles.stateText}>
                  {t('Đang tải dữ liệu nguyên liệu từ database...', 'Loading inventory from database...')}
                </Text>
              </View>
            ) : isError ? (
              <View style={styles.stateContainer}>
                <AlertCircle size={34} color={COLORS.red} />
                <Text style={styles.errorText}>
                  {t('Lỗi tải dữ liệu kho. Vui lòng thử lại.', 'Failed to load inventory.')}
                </Text>
                <TouchableOpacity style={styles.retryButton} onPress={() => refetch()}>
                  <RefreshCw size={15} color="#FFFFFF" />
                  <Text style={styles.retryText}>{t('Thử lại', 'Retry')}</Text>
                </TouchableOpacity>
              </View>
            ) : filteredItems.length === 0 ? (
              <View style={styles.stateContainer}>
                <Package size={38} color="#C9C2BA" />
                <Text style={styles.emptyTitle}>{t('Không tìm thấy nguyên liệu nào', 'No ingredients found')}</Text>
                <Text style={styles.stateText}>
                  {searchTerm
                    ? t('Thử thay đổi từ khóa tìm kiếm hoặc bỏ bộ lọc', 'Try adjusting search query or filters')
                    : t("Bấm nút 'Thêm nguyên liệu' để tạo bản ghi đầu tiên", "Click 'Add Item' to create an ingredient")}
                </Text>
              </View>
            ) : (
              <View style={styles.inventoryGrid}>
                {filteredItems.map(renderInventoryItem)}
              </View>
            )}

            <View style={styles.footerInfo}>
              <Text style={styles.footerText}>
                {t('Hiển thị', 'Showing')} {filteredItems.length} / {items.length} {t('nguyên liệu', 'ingredients')}
              </Text>
              <Text style={styles.footerSubtext}>
                {t('Đồng bộ trực tiếp với Database PostgreSQL', 'Real-time PostgreSQL sync')}
              </Text>
            </View>
          </View>
        </ScrollView>

        {/* Add / Edit item */}
        <Modal visible={isAddModalOpen || !!editTarget} transparent animationType="slide" onRequestClose={closeItemModal}>
          <ModalBackdrop>
            <View style={styles.formModal}>
              <ModalHeader
                title={editTarget ? t('Chỉnh sửa Nguyên liệu', 'Edit Ingredient') : t('Thêm Nguyên liệu mới', 'Add New Ingredient')}
                icon={<Package size={21} color={COLORS.orange} />}
                onClose={closeItemModal}
              />
              <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
                <ErrorMessage message={formError} />
                <FormInput
                  label={t('Tên nguyên liệu *', 'Ingredient Name *')}
                  value={itemForm.itemName}
                  onChangeText={(value) => setItemForm((previous) => ({ ...previous, itemName: value }))}
                  placeholder="VD: Thịt thăn bò Úc Premium"
                />
                <SelectField
                  label={t('Danh mục *', 'Category *')}
                  value={itemForm.category ?? ''}
                  options={categoryOptions.filter((option) => option.value !== 'ALL')}
                  onChange={(value) => setItemForm((previous) => ({ ...previous, category: value }))}
                />
                <FormInput
                  label={t('Đơn vị tính *', 'Unit *')}
                  value={itemForm.unit}
                  onChangeText={(value) => setItemForm((previous) => ({ ...previous, unit: value }))}
                  placeholder="kg, gram, lon, chai, gói..."
                />
                {!editTarget && (
                  <FormInput
                    label={t('Tồn kho ban đầu', 'Initial Stock')}
                    value={String(itemForm.currentStock ?? 0)}
                    onChangeText={(value) => setItemForm((previous) => ({ ...previous, currentStock: Number(value) || 0 }))}
                    keyboardType="decimal-pad"
                  />
                )}
                <FormInput
                  label={t('Ngưỡng cảnh báo tối thiểu', 'Min Alert Threshold')}
                  value={String(itemForm.minAlertThreshold ?? 0)}
                  onChangeText={(value) => setItemForm((previous) => ({ ...previous, minAlertThreshold: Number(value) || 0 }))}
                  keyboardType="decimal-pad"
                />
                <FormInput
                  label={t('Mã SKU (tùy chọn)', 'SKU Code (optional)')}
                  value={itemForm.sku || ''}
                  onChangeText={(value) => setItemForm((previous) => ({ ...previous, sku: value }))}
                  placeholder="VD: ING-BEEF-01"
                  autoCapitalize="characters"
                />
                <ModalActions>
                  <ActionButton label={t('Hủy bỏ', 'Cancel')} onPress={closeItemModal} variant="secondary" />
                  <ActionButton
                    label={isSavingItem ? t('Đang lưu...', 'Saving...') : editTarget ? t('Lưu thay đổi', 'Save Changes') : t('Thêm nguyên liệu', 'Add Item')}
                    onPress={handleSubmitItem}
                    variant="primary"
                    loading={isSavingItem}
                    disabled={isSavingItem}
                  />
                </ModalActions>
              </ScrollView>
            </View>
          </ModalBackdrop>
        </Modal>

        {/* Adjust stock */}
        <Modal visible={!!adjustTarget} transparent animationType="slide" onRequestClose={() => setAdjustTarget(null)}>
          <ModalBackdrop>
            <View style={styles.formModal}>
              <ModalHeader
                title={t('Kiểm kê / Điều chỉnh tồn kho', 'Adjust Stock Level')}
                icon={<RefreshCw size={19} color={COLORS.amber} />}
                onClose={() => setAdjustTarget(null)}
              />
              {adjustTarget && (
                <ScrollView keyboardShouldPersistTaps="handled">
                  <View style={styles.currentStockBox}>
                    <View style={styles.currentStockInfo}>
                      <Text style={styles.currentStockName}>{adjustTarget.itemName || adjustTarget.name}</Text>
                      <Text style={styles.metaLabel}>{adjustTarget.category} · {adjustTarget.unit}</Text>
                    </View>
                    <View style={styles.currentStockRight}>
                      <Text style={styles.metaLabel}>{t('Hiện tại', 'Current')}</Text>
                      <Text style={styles.currentStockValue}>
                        {Number(adjustTarget.currentStock).toFixed(2)} {adjustTarget.unit}
                      </Text>
                    </View>
                  </View>
                  <Text style={styles.label}>{t('Loại điều chỉnh', 'Adjustment Type')}</Text>
                  <View style={[styles.adjustTypeRow, isCompact && styles.adjustTypeColumn]}>
                    <TouchableOpacity
                      style={[styles.adjustTypeButton, adjustForm.type === 'IN_RECEIPT' && styles.adjustTypeInActive]}
                      onPress={() => setAdjustForm((previous) => ({ ...previous, type: 'IN_RECEIPT' }))}
                    >
                      <ArrowUpRight size={16} color={COLORS.green} />
                      <Text style={styles.adjustTypeText}>{t('+ Nhập thêm', '+ Stock In')}</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={[styles.adjustTypeButton, adjustForm.type === 'WASTE_SPOILED' && styles.adjustTypeOutActive]}
                      onPress={() => setAdjustForm((previous) => ({ ...previous, type: 'WASTE_SPOILED' }))}
                    >
                      <ArrowDownRight size={16} color={COLORS.red} />
                      <Text style={styles.adjustTypeText}>{t('- Hủy / Hao hụt', '- Waste / Spoiled')}</Text>
                    </TouchableOpacity>
                  </View>
                  <FormInput
                    label={t(`Số lượng (${adjustTarget.unit}) *`, `Quantity (${adjustTarget.unit}) *`)}
                    value={String(adjustForm.delta)}
                    onChangeText={(value) => setAdjustForm((previous) => ({ ...previous, delta: Number(value) || 0 }))}
                    keyboardType="decimal-pad"
                  />
                  <FormInput
                    label={t('Lý do / Ghi chú', 'Reason / Notes')}
                    value={adjustForm.note}
                    onChangeText={(value) => setAdjustForm((previous) => ({ ...previous, note: value }))}
                    placeholder={t('VD: Kiểm kê định kỳ, bù hao hụt...', 'E.g. Daily recount, damaged box...')}
                  />
                  <ModalActions>
                    <ActionButton label={t('Hủy bỏ', 'Cancel')} onPress={() => setAdjustTarget(null)} variant="secondary" />
                    <ActionButton
                      label={t('Xác nhận kiểm kê', 'Confirm Adjustment')}
                      onPress={handleSubmitAdjust}
                      variant="warning"
                      loading={adjustStockMutation.isPending}
                      disabled={adjustStockMutation.isPending}
                    />
                  </ModalActions>
                </ScrollView>
              )}
            </View>
          </ModalBackdrop>
        </Modal>

        {/* Create receipt */}
        <Modal visible={isReceiptModalOpen} transparent animationType="slide" onRequestClose={closeReceiptModal}>
          <ModalBackdrop>
            <View style={styles.largeModal}>
              <ModalHeader
                title={t('Tạo Phiếu Nhập Kho', 'Create Stock In Receipt')}
                icon={<PackagePlus size={21} color={COLORS.green} />}
                onClose={closeReceiptModal}
              />
              <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
                <ErrorMessage message={formError} />
                <SelectField
                  label={t('Nhà cung cấp (Chọn hoặc nhập tên)', 'Supplier / Vendor')}
                  value={receiptForm.supplierName}
                  options={supplierOptions}
                  onChange={(value) => setReceiptForm((previous) => ({ ...previous, supplierName: value }))}
                />
                <FormInput
                  label={t('Hoặc tự nhập tên NCC', 'Or type supplier name')}
                  value={receiptForm.supplierName}
                  onChangeText={(value) => setReceiptForm((previous) => ({ ...previous, supplierName: value }))}
                  placeholder={t('Nhập tên nhà cung cấp...', 'Enter supplier name...')}
                />
                <View style={styles.receiptSectionHeader}>
                  <Text style={styles.label}>{t('Danh sách nguyên liệu nhập kho *', 'Receipt Items *')}</Text>
                  <TouchableOpacity
                    style={styles.addLineButton}
                    onPress={() => setReceiptForm((previous) => ({
                      ...previous,
                      items: [...previous.items, { inventoryItemId: '', quantity: 5, unitPrice: 50000 }],
                    }))}
                  >
                    <Plus size={15} color={COLORS.green} />
                    <Text style={styles.addLineText}>{t('Thêm dòng', 'Add Line')}</Text>
                  </TouchableOpacity>
                </View>
                {receiptForm.items.map((receiptItem, index) => (
                  <View key={index} style={styles.receiptItemCard}>
                    <View style={styles.receiptItemHeader}>
                      <Text style={styles.receiptItemTitle}>{t('Nguyên liệu', 'Item')} #{index + 1}</Text>
                      {receiptForm.items.length > 1 && (
                        <TouchableOpacity onPress={() => setReceiptForm((previous) => ({
                          ...previous,
                          items: previous.items.filter((_, itemIndex) => itemIndex !== index),
                        }))}>
                          <Trash2 size={17} color={COLORS.red} />
                        </TouchableOpacity>
                      )}
                    </View>
                    <SelectField
                      label={t('Chọn nguyên liệu', 'Select Ingredient')}
                      value={receiptItem.inventoryItemId}
                      options={inventoryOptions}
                      placeholder={t('-- Chọn nguyên liệu --', '-- Select Item --')}
                      onChange={(value) => updateReceiptItem(index, 'inventoryItemId', value)}
                    />
                    <View style={[styles.receiptNumberRow, isCompact && styles.receiptNumberColumn]}>
                      <View style={styles.receiptNumberField}>
                        <FormInput
                          label={t('Số lượng', 'Quantity')}
                          value={String(receiptItem.quantity)}
                          onChangeText={(value) => updateReceiptItem(index, 'quantity', value)}
                          keyboardType="decimal-pad"
                        />
                      </View>
                      <View style={styles.receiptNumberField}>
                        <FormInput
                          label={t('Đơn giá', 'Unit Price')}
                          value={String(receiptItem.unitPrice)}
                          onChangeText={(value) => updateReceiptItem(index, 'unitPrice', value)}
                          keyboardType="numeric"
                        />
                      </View>
                    </View>
                  </View>
                ))}
                <View style={styles.receiptTotalBox}>
                  <Text style={styles.receiptTotalLabel}>{t('Tổng tiền phiếu nhập:', 'Total Receipt Cost:')}</Text>
                  <Text style={styles.receiptTotalValue}>{receiptTotal.toLocaleString('vi-VN')} VNĐ</Text>
                </View>
                <ModalActions>
                  <ActionButton label={t('Hủy bỏ', 'Cancel')} onPress={closeReceiptModal} variant="secondary" />
                  <ActionButton
                    label={t('Xác nhận nhập kho', 'Confirm Stock Receipt')}
                    onPress={handleSubmitReceipt}
                    variant="green"
                    loading={createReceiptMutation.isPending}
                    disabled={createReceiptMutation.isPending}
                  />
                </ModalActions>
              </ScrollView>
            </View>
          </ModalBackdrop>
        </Modal>

        {/* Receipt history */}
        <Modal visible={isHistoryModalOpen} transparent animationType="slide" onRequestClose={() => setIsHistoryModalOpen(false)}>
          <ModalBackdrop>
            <View style={styles.largeModal}>
              <ModalHeader
                title={t('Lịch sử Phiếu Nhập Kho', 'Stock Inbound History')}
                icon={<History size={20} color={COLORS.blue} />}
                onClose={() => setIsHistoryModalOpen(false)}
              />
              <ScrollView showsVerticalScrollIndicator={false}>
                {receipts.length === 0 ? (
                  <View style={styles.stateContainer}>
                    <FileText size={38} color="#C9C2BA" />
                    <Text style={styles.stateText}>{t('Chưa có phiếu nhập kho nào được tạo.', 'No stock receipts recorded yet.')}</Text>
                  </View>
                ) : receipts.map((receipt: any) => (
                  <View key={receipt.id} style={styles.historyCard}>
                    <View style={styles.historyTop}>
                      <View style={styles.historyHeading}>
                        <Text style={styles.receiptCode}>{receipt.receiptCode}</Text>
                        <Text style={styles.historySupplier}>
                          {receipt.supplierName || t('Nhập kho nội bộ', 'Internal Restock')}
                        </Text>
                      </View>
                      <Text style={styles.historyCost}>{Number(receipt.totalCost).toLocaleString('vi-VN')} VNĐ</Text>
                    </View>
                    <View style={styles.historyMeta}>
                      <Clock size={13} color={COLORS.textSecondary} />
                      <Text style={styles.historyMetaText}>{new Date(receipt.createdAt).toLocaleString('vi-VN')}</Text>
                    </View>
                    {receipt.managerName && (
                      <Text style={styles.historyMetaText}>
                        {t('Người tạo', 'Created by')}: <Text style={styles.historyManager}>{receipt.managerName}</Text>
                      </Text>
                    )}
                    <View style={styles.historyDivider} />
                    {receipt.details?.map((detail: any) => (
                      <View key={detail.id} style={styles.historyDetail}>
                        <Text style={styles.historyDetailName}>{detail.itemName}</Text>
                        <Text style={styles.historyDetailQuantity}>+{detail.quantity} {detail.unit}</Text>
                      </View>
                    ))}
                  </View>
                ))}
              </ScrollView>
              <ModalActions>
                <ActionButton label={t('Đóng', 'Close')} onPress={() => setIsHistoryModalOpen(false)} variant="secondary" />
              </ModalActions>
            </View>
          </ModalBackdrop>
        </Modal>

        {/* Delete confirmation */}
        <Modal
          visible={!!deleteTarget}
          transparent
          animationType="fade"
          onRequestClose={() => {
            if (!deleteItemMutation.isPending) setDeleteTarget(null)
          }}
        >
          <ModalBackdrop>
            <View style={styles.confirmModal}>
              <View style={styles.confirmIcon}><Trash2 size={23} color={COLORS.red} /></View>
              <Text style={styles.confirmTitle}>{t('Xác nhận xóa nguyên liệu', 'Delete Ingredient')}</Text>
              <Text style={styles.confirmDescription}>
                {t(
                  `Bạn có chắc chắn muốn xóa "${deleteTarget?.itemName || deleteTarget?.name}" không? Thao tác này sẽ xóa vĩnh viễn khỏi kho.`,
                  `Are you sure you want to delete "${deleteTarget?.itemName || deleteTarget?.name}"? This cannot be undone.`,
                )}
              </Text>
              <ModalActions>
                <ActionButton
                  label={t('Hủy bỏ', 'Cancel')}
                  onPress={() => setDeleteTarget(null)}
                  variant="secondary"
                  disabled={deleteItemMutation.isPending}
                />
                <ActionButton
                  label={t('Xác nhận xóa', 'Confirm Delete')}
                  onPress={() => {
                    if (deleteTarget) deleteItemMutation.mutate(deleteTarget.id)
                  }}
                  variant="danger"
                  loading={deleteItemMutation.isPending}
                  disabled={deleteItemMutation.isPending}
                />
              </ModalActions>
            </View>
          </ModalBackdrop>
        </Modal>
      </View>
    </ManagerLayout>
  )
}

function ModalBackdrop({ children }: { children: React.ReactNode }) {
  return <View style={styles.modalBackdrop}>{children}</View>
}

function ActionButton({
  label,
  icon,
  onPress,
  variant = 'secondary',
  disabled = false,
  loading = false,
}: {
  label: string
  icon?: React.ReactNode
  onPress: () => void
  variant?: 'primary' | 'secondary' | 'green' | 'warning' | 'danger'
  disabled?: boolean
  loading?: boolean
}) {
  const buttonStyle = variant === 'primary'
    ? styles.primaryButton
    : variant === 'green'
      ? styles.greenButton
      : variant === 'warning'
        ? styles.warningButton
        : variant === 'danger'
          ? styles.dangerButton
          : styles.secondaryButton

  const textStyle = variant === 'secondary' ? styles.secondaryButtonText : styles.filledButtonText

  return (
    <TouchableOpacity
      style={[styles.actionButton, buttonStyle, disabled && styles.disabledButton]}
      onPress={onPress}
      disabled={disabled || loading}
      activeOpacity={0.75}
    >
      {loading
        ? <ActivityIndicator size="small" color={variant === 'secondary' ? COLORS.orange : '#FFFFFF'} />
        : icon}
      <Text style={textStyle} numberOfLines={1}>{label}</Text>
    </TouchableOpacity>
  )
}

function StatCard({
  icon,
  iconBackground,
  label,
  value,
  description,
  color,
}: {
  icon: React.ReactNode
  iconBackground: string
  label: string
  value: number
  description: string
  color: string
}) {
  return (
    <View style={styles.statCard}>
      <View style={[styles.statIcon, { backgroundColor: iconBackground }]}>{icon}</View>
      <Text style={styles.statLabel} numberOfLines={2}>{label}</Text>
      <Text style={[styles.statValue, { color }]}>{value}</Text>
      <Text style={styles.statDescription}>{description}</Text>
    </View>
  )
}

function FormInput({
  label,
  value,
  onChangeText,
  placeholder,
  keyboardType = 'default',
  autoCapitalize = 'sentences',
}: {
  label: string
  value: string
  onChangeText: (value: string) => void
  placeholder?: string
  keyboardType?: 'default' | 'numeric' | 'decimal-pad'
  autoCapitalize?: 'none' | 'sentences' | 'words' | 'characters'
}) {
  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={COLORS.muted}
        keyboardType={keyboardType}
        autoCapitalize={autoCapitalize}
        style={styles.input}
      />
    </View>
  )
}

function SelectField({
  label,
  value,
  options,
  placeholder,
  onChange,
}: {
  label: string
  value: string
  options: SelectOption[]
  placeholder?: string
  onChange: (value: string) => void
}) {
  const [visible, setVisible] = useState(false)
  const selected = options.find((option) => option.value === value)

  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      <TouchableOpacity style={styles.selectButton} onPress={() => setVisible(true)} activeOpacity={0.75}>
        <Text style={[styles.selectText, !selected && styles.placeholderText]} numberOfLines={1}>
          {selected?.label || placeholder || 'Select'}
        </Text>
        <Text style={styles.selectArrow}>⌄</Text>
      </TouchableOpacity>
      <Modal visible={visible} transparent animationType="fade" onRequestClose={() => setVisible(false)}>
        <ModalBackdrop>
          <View style={styles.selectModal}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>{label}</Text>
              <TouchableOpacity onPress={() => setVisible(false)} style={styles.closeButton}>
                <X size={20} color={COLORS.textSecondary} />
              </TouchableOpacity>
            </View>
            <ScrollView>
              {options.map((option) => (
                <TouchableOpacity
                  key={option.value}
                  style={[styles.option, option.value === value && styles.optionSelected]}
                  onPress={() => {
                    onChange(option.value)
                    setVisible(false)
                  }}
                >
                  <Text style={[styles.optionText, option.value === value && styles.optionTextSelected]}>
                    {option.label}
                  </Text>
                  {option.value === value && <CheckCircle2 size={18} color={COLORS.orange} />}
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        </ModalBackdrop>
      </Modal>
    </View>
  )
}

function ModalHeader({
  title,
  icon,
  onClose,
}: {
  title: string
  icon: React.ReactNode
  onClose: () => void
}) {
  return (
    <View style={styles.modalHeader}>
      <View style={styles.modalTitleRow}>
        {icon}
        <Text style={styles.modalTitle}>{title}</Text>
      </View>
      <TouchableOpacity onPress={onClose} style={styles.closeButton}>
        <X size={20} color={COLORS.textSecondary} />
      </TouchableOpacity>
    </View>
  )
}

function ModalActions({ children }: { children: React.ReactNode }) {
  return <View style={styles.modalActions}>{children}</View>
}

function ErrorMessage({ message }: { message: string | null }) {
  if (!message) return null
  return (
    <View style={styles.errorMessage}>
      <AlertCircle size={17} color={COLORS.red} />
      <Text style={styles.errorMessageText}>{message}</Text>
    </View>
  )
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
    minHeight: '100%',
  },
  scroll: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  content: {
    width: '100%',
    alignItems: 'center',
    paddingTop: 24,
    paddingBottom: 40,
  },
  pageInner: {
    width: '100%',
    maxWidth: 1480,
  },
  toast: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 13,
    borderRadius: 12,
    borderWidth: 1,
    marginBottom: 18,
  },
  toastSuccess: {
    backgroundColor: COLORS.greenLight,
    borderColor: '#A7F3D0',
  },
  toastError: {
    backgroundColor: COLORS.redLight,
    borderColor: '#FECACA',
  },
  toastText: {
    flex: 1,
    color: COLORS.text,
    fontSize: 13,
    fontWeight: '600',
    lineHeight: 19,
  },
  header: {
    marginBottom: 22,
  },
  eyebrow: {
    color: COLORS.orange,
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1.15,
    marginBottom: 9,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
  },
  titleIcon: {
    width: 44,
    height: 44,
    borderRadius: 13,
    backgroundColor: COLORS.orangeLight,
    borderWidth: 1,
    borderColor: '#FED7AA',
    alignItems: 'center',
    justifyContent: 'center',
  },
  pageTitle: {
    flex: 1,
    color: COLORS.text,
    fontSize: 25,
    lineHeight: 32,
    fontWeight: '800',
  },
  description: {
    maxWidth: 900,
    color: COLORS.textSecondary,
    fontSize: 13,
    lineHeight: 21,
    marginTop: 10,
  },
  headerActions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 9,
    marginTop: 17,
  },
  actionButton: {
    minHeight: 41,
    paddingHorizontal: 13,
    paddingVertical: 9,
    borderRadius: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    maxWidth: '100%',
  },
  primaryButton: {
    backgroundColor: COLORS.orange,
  },
  greenButton: {
    backgroundColor: COLORS.green,
  },
  warningButton: {
    backgroundColor: COLORS.amber,
  },
  dangerButton: {
    backgroundColor: COLORS.red,
  },
  secondaryButton: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.borderInput,
  },
  secondaryButtonText: {
    color: COLORS.text,
    fontSize: 12,
    fontWeight: '700',
  },
  filledButtonText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },
  disabledButton: {
    opacity: 0.45,
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    marginBottom: 17,
  },
  statCard: {
    flexGrow: 1,
    flexBasis: '22%',
    minWidth: 145,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 15,
    padding: 15,
  },
  statIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 11,
  },
  statLabel: {
    color: COLORS.textSecondary,
    fontSize: 11,
    fontWeight: '700',
    minHeight: 30,
    lineHeight: 16,
  },
  statValue: {
    fontSize: 27,
    fontWeight: '900',
    marginTop: 2,
  },
  statDescription: {
    color: COLORS.textSecondary,
    fontSize: 10,
    marginTop: 4,
  },
  filterCard: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 15,
    padding: 15,
    marginBottom: 22,
  },
  searchBox: {
    minHeight: 46,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: COLORS.borderInput,
    backgroundColor: '#FAFAF9',
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    gap: 9,
  },
  searchInput: {
    flex: 1,
    minWidth: 0,
    color: COLORS.text,
    fontSize: 13,
    paddingVertical: 9,
    outlineStyle: 'none',
  } as any,
  filterSelects: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 12,
  },
  filterSelectsCompact: {
    flexDirection: 'column',
    gap: 0,
  },
  filterSelect: {
    flex: 1,
    minWidth: 0,
  },
  field: {
    marginBottom: 13,
  },
  label: {
    color: '#44403C',
    fontSize: 12,
    fontWeight: '700',
    marginBottom: 6,
  },
  input: {
    minHeight: 44,
    borderWidth: 1,
    borderColor: COLORS.borderInput,
    borderRadius: 10,
    backgroundColor: '#FAFAF9',
    paddingHorizontal: 12,
    paddingVertical: 9,
    color: COLORS.text,
    fontSize: 13,
  },
  selectButton: {
    minHeight: 44,
    borderWidth: 1,
    borderColor: COLORS.borderInput,
    borderRadius: 10,
    backgroundColor: '#FAFAF9',
    paddingHorizontal: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  selectText: {
    flex: 1,
    color: COLORS.text,
    fontSize: 12,
    fontWeight: '500',
  },
  placeholderText: {
    color: COLORS.muted,
  },
  selectArrow: {
    color: COLORS.textSecondary,
    fontSize: 20,
  },
  listHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    marginBottom: 13,
  },
  sectionTitle: {
    color: COLORS.text,
    fontSize: 17,
    fontWeight: '800',
  },
  sectionSubtitle: {
    color: COLORS.textSecondary,
    fontSize: 11,
    marginTop: 4,
  },
  countBadge: {
    backgroundColor: COLORS.orangeLight,
    borderRadius: 9,
    paddingHorizontal: 10,
    paddingVertical: 7,
  },
  listCount: {
    color: COLORS.orangeDark,
    fontSize: 12,
    fontWeight: '800',
  },
  inventoryGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 13,
    alignItems: 'stretch',
  },
  inventoryCard: {
    width: '100%',
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 15,
    padding: 15,
  },
  inventoryCardWide: {
    width: '49%',
    flexGrow: 1,
    maxWidth: 'calc(50% - 7px)' as any,
  },
  inventoryCardTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 9,
  },
  itemIdentity: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    minWidth: 0,
    gap: 10,
  },
  itemAvatar: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: COLORS.orangeLight,
    borderWidth: 1,
    borderColor: '#FED7AA',
    alignItems: 'center',
    justifyContent: 'center',
  },
  itemAvatarText: {
    color: COLORS.orange,
    fontWeight: '900',
    fontSize: 14,
  },
  itemIdentityText: {
    flex: 1,
    minWidth: 0,
  },
  itemName: {
    color: COLORS.text,
    fontSize: 14,
    lineHeight: 19,
    fontWeight: '800',
  },
  itemId: {
    color: COLORS.muted,
    fontSize: 10,
    marginTop: 3,
  },
  statusBadge: {
    borderRadius: 20,
    paddingHorizontal: 8,
    paddingVertical: 6,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  statusText: {
    fontSize: 10,
    fontWeight: '800',
  },
  itemMetaRow: {
    flexDirection: 'row',
    gap: 18,
    borderTopWidth: 1,
    borderTopColor: '#F0EBE4',
    marginTop: 14,
    paddingTop: 12,
  },
  metaBlock: {
    flex: 1,
    minWidth: 0,
  },
  metaLabel: {
    color: COLORS.textSecondary,
    fontSize: 10,
    marginBottom: 4,
  },
  metaValue: {
    color: COLORS.text,
    fontSize: 12,
    fontWeight: '600',
  },
  stockInfoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    backgroundColor: COLORS.surfaceAlt,
    borderRadius: 10,
    padding: 12,
    marginTop: 13,
  },
  stockMain: {
    flex: 1,
    minWidth: 0,
  },
  stockValue: {
    fontSize: 22,
    fontWeight: '900',
    marginTop: 2,
  },
  stockUnit: {
    fontSize: 12,
    color: COLORS.textSecondary,
    fontWeight: '600',
  },
  thresholdBlock: {
    alignItems: 'flex-end',
  },
  cardActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    alignItems: 'center',
    gap: 8,
    marginTop: 13,
  },
  adjustButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: COLORS.orangeLight,
    borderColor: '#FED7AA',
    borderWidth: 1,
    borderRadius: 9,
    paddingHorizontal: 11,
    paddingVertical: 9,
  },
  adjustButtonText: {
    color: COLORS.orange,
    fontSize: 11,
    fontWeight: '800',
  },
  iconButton: {
    width: 37,
    height: 37,
    borderRadius: 9,
    backgroundColor: COLORS.surfaceAlt,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stateContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: 34,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 14,
    gap: 11,
  },
  stateText: {
    color: COLORS.textSecondary,
    fontSize: 12,
    textAlign: 'center',
    lineHeight: 19,
  },
  errorText: {
    color: COLORS.red,
    fontSize: 13,
    fontWeight: '600',
    textAlign: 'center',
  },
  emptyTitle: {
    color: COLORS.text,
    fontSize: 15,
    fontWeight: '800',
  },
  retryButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    backgroundColor: COLORS.orange,
    borderRadius: 9,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  retryText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },
  footerInfo: {
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    marginTop: 20,
    paddingTop: 13,
    gap: 4,
  },
  footerText: {
    color: COLORS.text,
    fontSize: 11,
    fontWeight: '700',
  },
  footerSubtext: {
    color: COLORS.muted,
    fontSize: 10,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(28, 25, 23, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 16,
  },
  formModal: {
    width: '100%',
    maxWidth: 560,
    maxHeight: '90%',
    backgroundColor: COLORS.surface,
    borderRadius: 18,
    padding: 18,
  },
  largeModal: {
    width: '100%',
    maxWidth: 760,
    maxHeight: '92%',
    backgroundColor: COLORS.surface,
    borderRadius: 18,
    padding: 18,
  },
  confirmModal: {
    width: '100%',
    maxWidth: 440,
    backgroundColor: COLORS.surface,
    borderRadius: 18,
    padding: 20,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    paddingBottom: 13,
    marginBottom: 16,
    gap: 10,
  },
  modalTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1,
    minWidth: 0,
  },
  modalTitle: {
    flex: 1,
    color: COLORS.text,
    fontSize: 16,
    fontWeight: '800',
  },
  closeButton: {
    padding: 5,
  },
  modalActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    flexWrap: 'wrap',
    gap: 9,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    paddingTop: 14,
    marginTop: 8,
    marginBottom: 3,
  },
  errorMessage: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: COLORS.redLight,
    borderWidth: 1,
    borderColor: '#FECACA',
    borderRadius: 10,
    padding: 11,
    marginBottom: 13,
  },
  errorMessageText: {
    flex: 1,
    color: '#B91C1C',
    fontSize: 12,
    lineHeight: 18,
  },
  selectModal: {
    width: '100%',
    maxWidth: 520,
    maxHeight: '72%',
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    padding: 16,
  },
  option: {
    minHeight: 47,
    borderBottomWidth: 1,
    borderBottomColor: '#F0EBE4',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 8,
    gap: 10,
  },
  optionSelected: {
    backgroundColor: COLORS.orangeLight,
  },
  optionText: {
    flex: 1,
    color: COLORS.text,
    fontSize: 13,
  },
  optionTextSelected: {
    color: COLORS.orange,
    fontWeight: '800',
  },
  currentStockBox: {
    backgroundColor: COLORS.surfaceAlt,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    padding: 13,
    marginBottom: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  currentStockInfo: {
    flex: 1,
    minWidth: 0,
  },
  currentStockRight: {
    alignItems: 'flex-end',
  },
  currentStockName: {
    color: COLORS.text,
    fontSize: 13,
    fontWeight: '800',
    marginBottom: 4,
  },
  currentStockValue: {
    color: COLORS.orange,
    fontSize: 16,
    fontWeight: '900',
  },
  adjustTypeRow: {
    flexDirection: 'row',
    gap: 9,
    marginBottom: 15,
  },
  adjustTypeColumn: {
    flexDirection: 'column',
  },
  adjustTypeButton: {
    flex: 1,
    minHeight: 44,
    borderWidth: 1,
    borderColor: COLORS.borderInput,
    borderRadius: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingHorizontal: 8,
  },
  adjustTypeInActive: {
    backgroundColor: COLORS.greenLight,
    borderColor: '#6EE7B7',
  },
  adjustTypeOutActive: {
    backgroundColor: COLORS.redLight,
    borderColor: '#FCA5A5',
  },
  adjustTypeText: {
    color: COLORS.text,
    fontSize: 11,
    fontWeight: '700',
  },
  receiptSectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    marginBottom: 8,
  },
  addLineButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingVertical: 5,
  },
  addLineText: {
    color: COLORS.green,
    fontSize: 11,
    fontWeight: '800',
  },
  receiptItemCard: {
    backgroundColor: COLORS.surfaceAlt,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    padding: 12,
    marginBottom: 11,
  },
  receiptItemHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 9,
  },
  receiptItemTitle: {
    color: COLORS.text,
    fontSize: 12,
    fontWeight: '800',
  },
  receiptNumberRow: {
    flexDirection: 'row',
    gap: 10,
  },
  receiptNumberColumn: {
    flexDirection: 'column',
    gap: 0,
  },
  receiptNumberField: {
    flex: 1,
    minWidth: 0,
  },
  receiptTotalBox: {
    backgroundColor: COLORS.greenLight,
    borderWidth: 1,
    borderColor: '#A7F3D0',
    borderRadius: 11,
    padding: 14,
    marginTop: 4,
    gap: 6,
  },
  receiptTotalLabel: {
    color: COLORS.textSecondary,
    fontSize: 11,
    fontWeight: '700',
  },
  receiptTotalValue: {
    color: '#047857',
    fontSize: 19,
    fontWeight: '900',
    textAlign: 'right',
  },
  historyCard: {
    backgroundColor: COLORS.surfaceAlt,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 13,
    padding: 13,
    marginBottom: 11,
  },
  historyTop: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 9,
  },
  historyHeading: {
    flex: 1,
    minWidth: 0,
  },
  receiptCode: {
    color: COLORS.blue,
    fontSize: 11,
    fontWeight: '900',
    marginBottom: 5,
  },
  historySupplier: {
    color: COLORS.text,
    fontSize: 13,
    fontWeight: '800',
  },
  historyCost: {
    color: COLORS.green,
    fontSize: 12,
    fontWeight: '900',
    textAlign: 'right',
  },
  historyMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 10,
  },
  historyMetaText: {
    color: COLORS.textSecondary,
    fontSize: 10,
    marginTop: 5,
  },
  historyManager: {
    color: COLORS.text,
    fontWeight: '800',
  },
  historyDivider: {
    height: 1,
    backgroundColor: COLORS.border,
    marginVertical: 10,
  },
  historyDetail: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    backgroundColor: COLORS.surface,
    borderRadius: 8,
    padding: 9,
    marginBottom: 6,
  },
  historyDetailName: {
    flex: 1,
    color: COLORS.text,
    fontSize: 11,
    fontWeight: '600',
  },
  historyDetailQuantity: {
    color: COLORS.orange,
    fontSize: 11,
    fontWeight: '900',
  },
  confirmIcon: {
    width: 48,
    height: 48,
    borderRadius: 13,
    backgroundColor: COLORS.redLight,
    borderWidth: 1,
    borderColor: '#FECACA',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 13,
  },
  confirmTitle: {
    color: COLORS.text,
    fontSize: 17,
    fontWeight: '900',
  },
  confirmDescription: {
    color: COLORS.textSecondary,
    fontSize: 13,
    lineHeight: 20,
    marginTop: 8,
  },
})
