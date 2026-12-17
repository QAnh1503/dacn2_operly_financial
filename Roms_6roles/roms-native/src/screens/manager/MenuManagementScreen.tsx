
// import React, { useEffect, useMemo, useState } from 'react'
// import {
//   ActivityIndicator,
//   Image,
//   ImageBackground,
//   Modal,
//   Pressable,
//   ScrollView,
//   StyleSheet,
//   Switch,
//   Text,
//   TextInput,
//   View,
// } from 'react-native'
// import {
//   AlertCircle,
//   AlertTriangle,
//   ChefHat,
//   CheckCircle2,
//   ChevronDown,
//   Eye,
//   EyeOff,
//   Edit2,
//   Filter,
//   Package,
//   Plus,
//   RefreshCw,
//   Search,
//   Sparkles,
//   Trash2,
//   Utensils,
//   X,
// } from 'lucide-react-native'
// import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

// import { useManagerLocale } from '@/contexts/ManagerLocaleContext'
// import { menuService } from '@/services/modules/menuService'
// import {
//   inventoryService,
//   type InventoryItem,
// } from '@/services/modules/inventoryService'
// import type {
//   CreateMenuItemPayload,
//   MenuCategory,
//   MenuItem,
// } from '@/types/menu.types'

// const FALLBACK_IMAGE =
//   'https://images.unsplash.com/photo-1546833999-b9f581a1996d?w=900&q=80'

// type StatusFilter =
//   | 'ALL'
//   | 'AVAILABLE'
//   | 'UNAVAILABLE'
//   | 'LOW_STOCK'
//   | 'RECOMMENDED'

// type ToastState = {
//   type: 'success' | 'error'
//   message: string
// } | null

// type RecipeDraftItem = {
//   inventoryItemId: string
//   itemName: string
//   unit: string
//   currentStock: number
//   minAlertThreshold: number
//   quantityRequired: number
// }

// const formatMoney = (value: number) => `$${value.toFixed(2)}`

// const getMargin = (item: MenuItem) => {
//   const price = Number(item.price) || 0
//   const cost = Number(item.costPrice) || 0

//   if (typeof item.margin === 'number') return item.margin
//   if (price <= 0) return 0

//   return Math.round(((price - cost) / price) * 100)
// }

// export default function MenuManagementScreen() {
//   const { t } = useManagerLocale()
//   const queryClient = useQueryClient()

//   const [search, setSearch] = useState('')
//   const [selectedCategory, setSelectedCategory] = useState('ALL')
//   const [selectedStatus, setSelectedStatus] =
//     useState<StatusFilter>('ALL')

//   const [isFormModalOpen, setIsFormModalOpen] = useState(false)
//   const [editingItem, setEditingItem] = useState<MenuItem | null>(null)
//   const [deletingItem, setDeletingItem] = useState<MenuItem | null>(null)

//   const [formName, setFormName] = useState('')
//   const [formCategoryId, setFormCategoryId] = useState('')
//   const [formPrice, setFormPrice] = useState('0')
//   const [formCostPrice, setFormCostPrice] = useState('0')
//   const [formImageUrl, setFormImageUrl] = useState('')
//   const [formDescription, setFormDescription] = useState('')
//   const [formIsAvailable, setFormIsAvailable] = useState(true)
//   const [formIsRecommendable, setFormIsRecommendable] = useState(false)
//   const [formError, setFormError] = useState('')

//   const [recipeModalItem, setRecipeModalItem] = useState<MenuItem | null>(
//     null
//   )
//   const [recipeDraft, setRecipeDraft] = useState<RecipeDraftItem[]>([])
//   const [newIngredientId, setNewIngredientId] = useState('')
//   const [newIngredientQuantity, setNewIngredientQuantity] = useState('1')
//   const [recipeError, setRecipeError] = useState('')

//   const [toast, setToast] = useState<ToastState>(null)

//   useEffect(() => {
//     if (!toast) return

//     const timer = setTimeout(() => setToast(null), 3000)
//     return () => clearTimeout(timer)
//   }, [toast])

//   // ---------------------------------------------------------------------------
//   // Queries
//   // ---------------------------------------------------------------------------

//   const dishesQuery = useQuery({
//     queryKey: ['menu-items'],
//     queryFn: menuService.getAll,
//   })

//   const categoriesQuery = useQuery({
//     queryKey: ['categories'],
//     queryFn: menuService.getCategories,
//   })

//   const inventoryQuery = useQuery({
//     queryKey: ['inventory'],
//     queryFn: inventoryService.getAll,
//   })

//   const dishes = dishesQuery.data ?? []
//   const categories = categoriesQuery.data ?? []
//   const inventory: InventoryItem[] = Array.isArray(inventoryQuery.data)
//     ? inventoryQuery.data
//     : []

//   // ---------------------------------------------------------------------------
//   // Mutations
//   // ---------------------------------------------------------------------------

//   const createMutation = useMutation({
//     mutationFn: (payload: CreateMenuItemPayload) =>
//       menuService.create(payload),
//     onSuccess: async () => {
//       await queryClient.invalidateQueries({ queryKey: ['menu-items'] })
//       setToast({
//         type: 'success',
//         message: t('Đã thêm món ăn thành công.', 'Menu item created successfully.'),
//       })
//       closeFormModal()
//     },
//     onError: () => {
//       setFormError(
//         t(
//           'Không thể tạo món ăn. Vui lòng kiểm tra lại dữ liệu.',
//           'Could not create menu item. Please check the information.'
//         )
//       )
//     },
//   })

//   const updateMutation = useMutation({
//     mutationFn: ({
//       id,
//       payload,
//     }: {
//       id: string
//       payload: Partial<CreateMenuItemPayload>
//     }) => menuService.update(id, payload),
//     onSuccess: async () => {
//       await queryClient.invalidateQueries({ queryKey: ['menu-items'] })
//       setToast({
//         type: 'success',
//         message: t('Đã cập nhật món ăn.', 'Menu item updated successfully.'),
//       })
//       closeFormModal()
//     },
//     onError: () => {
//       setFormError(
//         t(
//           'Không thể cập nhật món ăn. Vui lòng thử lại.',
//           'Could not update menu item. Please try again.'
//         )
//       )
//     },
//   })

//   const deleteMutation = useMutation({
//     mutationFn: (id: string) => menuService.delete(id),
//     onSuccess: async () => {
//       await queryClient.invalidateQueries({ queryKey: ['menu-items'] })
//       setDeletingItem(null)
//       setToast({
//         type: 'success',
//         message: t('Đã xóa món khỏi thực đơn.', 'Menu item deleted.'),
//       })
//     },
//     onError: () => {
//       setToast({
//         type: 'error',
//         message: t('Không thể xóa món ăn.', 'Could not delete menu item.'),
//       })
//     },
//   })

//   const toggleAvailabilityMutation = useMutation({
//     mutationFn: ({
//       id,
//       isAvailable,
//     }: {
//       id: string
//       isAvailable: boolean
//     }) => menuService.toggleAvailability(id, isAvailable),
//     onSuccess: async (_, variables) => {
//       await queryClient.invalidateQueries({ queryKey: ['menu-items'] })
//       setToast({
//         type: 'success',
//         message: variables.isAvailable
//           ? t('Đã mở bán món ăn.', 'Item is now available.')
//           : t('Đã chuyển món sang hết hàng.', 'Item is now unavailable.'),
//       })
//     },
//     onError: async () => {
//       await queryClient.invalidateQueries({ queryKey: ['menu-items'] })
//       setToast({
//         type: 'error',
//         message: t(
//           'Không thể thay đổi trạng thái món ăn.',
//           'Could not update item availability.'
//         ),
//       })
//     },
//   })

//   const updateRecipesMutation = useMutation({
//     mutationFn: ({
//       id,
//       recipes,
//     }: {
//       id: string
//       recipes: { inventoryItemId: string; quantityRequired: number }[]
//     }) => menuService.updateRecipes(id, recipes),
//     onSuccess: async () => {
//       await queryClient.invalidateQueries({ queryKey: ['menu-items'] })
//       await queryClient.invalidateQueries({ queryKey: ['inventory'] })
//       setRecipeModalItem(null)
//       setRecipeDraft([])
//       setRecipeError('')
//       setToast({
//         type: 'success',
//         message: t('Đã lưu công thức định lượng.', 'Recipe saved successfully.'),
//       })
//     },
//     onError: () => {
//       setRecipeError(
//         t(
//           'Không thể lưu công thức. Vui lòng thử lại.',
//           'Could not save recipe. Please try again.'
//         )
//       )
//     },
//   })

//   // ---------------------------------------------------------------------------
//   // Derived values
//   // ---------------------------------------------------------------------------

//   const filteredDishes = useMemo(() => {
//     const keyword = search.trim().toLowerCase()

//     return dishes.filter((dish) => {
//       const matchesSearch =
//         !keyword ||
//         dish.name.toLowerCase().includes(keyword) ||
//         (dish.description ?? '').toLowerCase().includes(keyword) ||
//         (dish.category?.name ?? '').toLowerCase().includes(keyword)

//       const matchesCategory =
//         selectedCategory === 'ALL' ||
//         dish.categoryId === selectedCategory

//       let matchesStatus = true

//       if (selectedStatus === 'AVAILABLE') {
//         matchesStatus = dish.isAvailable
//       } else if (selectedStatus === 'UNAVAILABLE') {
//         matchesStatus = !dish.isAvailable
//       } else if (selectedStatus === 'LOW_STOCK') {
//         matchesStatus = Boolean(dish.isLowStock)
//       } else if (selectedStatus === 'RECOMMENDED') {
//         matchesStatus = Boolean(dish.isRecommendable)
//       }

//       return matchesSearch && matchesCategory && matchesStatus
//     })
//   }, [dishes, search, selectedCategory, selectedStatus])

//   const availableCount = dishes.filter((item) => item.isAvailable).length
//   const lowStockCount = dishes.filter((item) => item.isLowStock).length
//   const recommendedCount = dishes.filter(
//     (item) => item.isRecommendable
//   ).length

//   const averageMargin =
//     dishes.length > 0
//       ? Math.round(
//           dishes.reduce((total, item) => total + getMargin(item), 0) /
//             dishes.length
//         )
//       : 0

//   const lowestMarginDishes = useMemo(
//     () =>
//       [...dishes]
//         .sort((a, b) => getMargin(a) - getMargin(b))
//         .slice(0, 4),
//     [dishes]
//   )

//   const liveFormMargin = useMemo(() => {
//     const price = Number(formPrice) || 0
//     const cost = Number(formCostPrice) || 0

//     if (price <= 0) return 0
//     return Math.round(((price - cost) / price) * 100)
//   }, [formPrice, formCostPrice])

//   const availableInventoryOptions = inventory.filter(
//     (item) =>
//       !recipeDraft.some(
//         (recipe) => recipe.inventoryItemId === item.id
//       )
//   )

//   // ---------------------------------------------------------------------------
//   // Form helpers
//   // ---------------------------------------------------------------------------

//   const resetForm = () => {
//     setFormName('')
//     setFormCategoryId('')
//     setFormPrice('0')
//     setFormCostPrice('0')
//     setFormImageUrl('')
//     setFormDescription('')
//     setFormIsAvailable(true)
//     setFormIsRecommendable(false)
//     setFormError('')
//   }

//   const closeFormModal = () => {
//     setIsFormModalOpen(false)
//     setEditingItem(null)
//     resetForm()
//   }

//   const openCreateModal = () => {
//     setEditingItem(null)
//     resetForm()
//     setIsFormModalOpen(true)
//   }

//   const openEditModal = (item: MenuItem) => {
//     setEditingItem(item)
//     setFormName(item.name)
//     setFormCategoryId(item.categoryId)
//     setFormPrice(String(item.price ?? 0))
//     setFormCostPrice(String(item.costPrice ?? 0))
//     setFormImageUrl(item.imageUrl ?? '')
//     setFormDescription(item.description ?? '')
//     setFormIsAvailable(item.isAvailable)
//     setFormIsRecommendable(Boolean(item.isRecommendable))
//     setFormError('')
//     setIsFormModalOpen(true)
//   }

//   const handleSubmitForm = () => {
//     const name = formName.trim()
//     const price = Number(formPrice)
//     const costPrice = Number(formCostPrice)

//     if (!name) {
//       setFormError(t('Vui lòng nhập tên món ăn.', 'Please enter a dish name.'))
//       return
//     }

//     if (!formCategoryId) {
//       setFormError(t('Vui lòng chọn danh mục.', 'Please select a category.'))
//       return
//     }

//     if (!Number.isFinite(price) || price < 0) {
//       setFormError(t('Giá bán không hợp lệ.', 'Invalid selling price.'))
//       return
//     }

//     if (!Number.isFinite(costPrice) || costPrice < 0) {
//       setFormError(t('Giá vốn không hợp lệ.', 'Invalid cost price.'))
//       return
//     }

//     const payload: CreateMenuItemPayload = {
//       name,
//       categoryId: formCategoryId,
//       price,
//       costPrice,
//       imageUrl: formImageUrl.trim() || undefined,
//       description: formDescription.trim() || undefined,
//       isAvailable: formIsAvailable,
//       isRecommendable: formIsRecommendable,
//     }

//     setFormError('')

//     if (editingItem) {
//       updateMutation.mutate({
//         id: editingItem.id,
//         payload,
//       })
//     } else {
//       createMutation.mutate(payload)
//     }
//   }

//   // ---------------------------------------------------------------------------
//   // Recipe helpers
//   // ---------------------------------------------------------------------------

//   const openRecipeModal = (item: MenuItem) => {
//     setRecipeModalItem(item)
//     setRecipeError('')
//     setNewIngredientId('')
//     setNewIngredientQuantity('1')

//     const initialDraft: RecipeDraftItem[] = (item.recipes ?? []).map(
//       (recipe) => ({
//         inventoryItemId: recipe.inventoryItemId,
//         itemName: recipe.itemName,
//         unit: recipe.unit,
//         currentStock: Number(recipe.currentStock) || 0,
//         minAlertThreshold: Number(recipe.minAlertThreshold) || 0,
//         quantityRequired: Number(recipe.quantityRequired) || 0,
//       })
//     )

//     setRecipeDraft(initialDraft)
//   }

//   const closeRecipeModal = () => {
//     setRecipeModalItem(null)
//     setRecipeDraft([])
//     setRecipeError('')
//     setNewIngredientId('')
//     setNewIngredientQuantity('1')
//   }

//   const handleAddIngredientToDraft = () => {
//     if (!newIngredientId) {
//       setRecipeError(
//         t('Vui lòng chọn nguyên liệu từ kho.', 'Please select an inventory item.')
//       )
//       return
//     }

//     const quantity = Number(newIngredientQuantity)

//     if (!Number.isFinite(quantity) || quantity <= 0) {
//       setRecipeError(
//         t('Định lượng phải lớn hơn 0.', 'Quantity must be greater than zero.')
//       )
//       return
//     }

//     const selected = inventory.find(
//       (item) => item.id === newIngredientId
//     )

//     if (!selected) {
//       setRecipeError(
//         t('Không tìm thấy nguyên liệu trong kho.', 'Inventory item not found.')
//       )
//       return
//     }

//     setRecipeDraft((current) => [
//       ...current,
//       {
//         inventoryItemId: selected.id,
//         itemName: selected.name || selected.itemName,
//         unit: selected.unit,
//         currentStock: Number(selected.currentStock) || 0,
//         minAlertThreshold:
//           Number(selected.minAlertThreshold ?? selected.minStockLevel) || 0,
//         quantityRequired: quantity,
//       },
//     ])

//     setNewIngredientId('')
//     setNewIngredientQuantity('1')
//     setRecipeError('')
//   }

//   const handleRemoveIngredientFromDraft = (inventoryItemId: string) => {
//     setRecipeDraft((current) =>
//       current.filter(
//         (item) => item.inventoryItemId !== inventoryItemId
//       )
//     )
//   }

//   const handleQuantityChangeInDraft = (
//     inventoryItemId: string,
//     value: string
//   ) => {
//     const quantity = value === '' ? 0 : Number(value)

//     setRecipeDraft((current) =>
//       current.map((item) =>
//         item.inventoryItemId === inventoryItemId
//           ? {
//               ...item,
//               quantityRequired: Number.isFinite(quantity)
//                 ? quantity
//                 : 0,
//             }
//           : item
//       )
//     )
//   }

//   const handleSaveRecipes = () => {
//     if (!recipeModalItem) return

//     const invalidRecipe = recipeDraft.some(
//       (item) =>
//         !Number.isFinite(item.quantityRequired) ||
//         item.quantityRequired <= 0
//     )

//     if (invalidRecipe) {
//       setRecipeError(
//         t(
//           'Mỗi nguyên liệu phải có định lượng lớn hơn 0.',
//           'Every ingredient must have a quantity greater than zero.'
//         )
//       )
//       return
//     }

//     updateRecipesMutation.mutate({
//       id: recipeModalItem.id,
//       recipes: recipeDraft.map((item) => ({
//         inventoryItemId: item.inventoryItemId,
//         quantityRequired: item.quantityRequired,
//       })),
//     })
//   }

//   const handleToggleAvailability = (item: MenuItem) => {
//     toggleAvailabilityMutation.mutate({
//       id: item.id,
//       isAvailable: !item.isAvailable,
//     })
//   }

//   // ---------------------------------------------------------------------------
//   // Reusable UI
//   // ---------------------------------------------------------------------------

//   const renderStatusChip = (
//     label: string,
//     value: StatusFilter
//   ) => {
//     const active = selectedStatus === value

//     return (
//       <Pressable
//         key={value}
//         onPress={() => setSelectedStatus(value)}
//         style={[
//           styles.filterChip,
//           active && styles.filterChipActive,
//         ]}
//       >
//         <Text
//           style={[
//             styles.filterChipText,
//             active && styles.filterChipTextActive,
//           ]}
//         >
//           {label}
//         </Text>
//       </Pressable>
//     )
//   }

//   const renderKpi = (
//     label: string,
//     value: string | number,
//     caption: string,
//     icon: React.ReactNode,
//     accent: string
//   ) => (
//     <View style={styles.kpiCard}>
//       <View style={styles.kpiTop}>
//         <View
//           style={[
//             styles.kpiIcon,
//             { backgroundColor: `${accent}18` },
//           ]}
//         >
//           {icon}
//         </View>
//         <Text style={styles.kpiCaption}>{caption}</Text>
//       </View>
//       <Text style={styles.kpiValue}>{value}</Text>
//       <Text style={styles.kpiLabel}>{label}</Text>
//     </View>
//   )

//   // ---------------------------------------------------------------------------
//   // Main screen
//   // ---------------------------------------------------------------------------

//   return (
//     <View style={styles.screen}>
//       <ScrollView
//         showsVerticalScrollIndicator={false}
//         contentContainerStyle={styles.content}
//       >
//         {/* Page heading */}
//         <View style={styles.headingRow}>
//           <View style={styles.headingTextWrap}>
//             <Text style={styles.eyebrow}>
//               {t('QUẢN LÝ NHÀ HÀNG', 'RESTAURANT MANAGEMENT')}
//             </Text>
//             <Text style={styles.pageTitle}>
//               {t('Thực đơn & Món ăn', 'Menu Management')}
//             </Text>
//             <Text style={styles.pageSubtitle}>
//               {t(
//                 'Quản lý món ăn, giá bán, lợi nhuận và định lượng nguyên liệu.',
//                 'Manage dishes, pricing, margins and ingredient recipes.'
//               )}
//             </Text>
//           </View>

//           <Pressable
//             style={styles.refreshButton}
//             onPress={() => {
//               dishesQuery.refetch()
//               categoriesQuery.refetch()
//               inventoryQuery.refetch()
//             }}
//           >
//             <RefreshCw size={18} color={COLORS.ink} />
//           </Pressable>
//         </View>

//         {/* KPI cards */}
//         <View style={styles.kpiGrid}>
//           {renderKpi(
//             t('Tổng số món', 'Total dishes'),
//             dishes.length,
//             t('Trong thực đơn', 'In menu'),
//             <Utensils size={19} color="#E0611D" />,
//             '#E0611D'
//           )}
//           {renderKpi(
//             t('Đang phục vụ', 'Available'),
//             availableCount,
//             t('Có thể đặt món', 'Ready to order'),
//             <Eye size={19} color="#16834A" />,
//             '#16834A'
//           )}
//           {renderKpi(
//             t('Cảnh báo kho', 'Low stock'),
//             lowStockCount,
//             t('Món có nguyên liệu thấp', 'Items with low stock'),
//             <AlertTriangle size={19} color="#D97706" />,
//             '#D97706'
//           )}
//           {renderKpi(
//             t('Biên lợi nhuận TB', 'Average margin'),
//             `${averageMargin}%`,
//             t('Trên toàn bộ thực đơn', 'Across all dishes'),
//             <ActivityIndicatorIcon />,
//             '#4776C8'
//           )}
//         </View>

//         {/* Recommended summary */}
//         <View style={styles.recommendedStrip}>
//           <View style={styles.recommendedIcon}>
//             <Sparkles size={18} color="#E0611D" />
//           </View>
//           <View style={styles.recommendedTextWrap}>
//             <Text style={styles.recommendedTitle}>
//               {t('Món được đề xuất', 'Recommended dishes')}
//             </Text>
//             <Text style={styles.recommendedDescription}>
//               {t(
//                 `${recommendedCount} món đang được đánh dấu nổi bật trong thực đơn.`,
//                 `${recommendedCount} dishes are currently featured in the menu.`
//               )}
//             </Text>
//           </View>
//         </View>

//         {/* Filters */}
//         <View style={styles.filterSection}>
//           <View style={styles.sectionHeadingRow}>
//             <View style={styles.sectionTitleWrap}>
//               <Filter size={17} color={COLORS.ink} />
//               <Text style={styles.sectionTitle}>
//                 {t('Danh sách thực đơn', 'Menu items')}
//               </Text>
//             </View>

//             <Pressable
//               style={styles.addButton}
//               onPress={openCreateModal}
//             >
//               <Plus size={17} color="#FFFFFF" />
//               <Text style={styles.addButtonText}>
//                 {t('Thêm món', 'Add item')}
//               </Text>
//             </Pressable>
//           </View>

//           <View style={styles.searchBox}>
//             <Search size={18} color={COLORS.muted} />
//             <TextInput
//               value={search}
//               onChangeText={setSearch}
//               placeholder={t('Tìm tên món, mô tả...', 'Search dishes, descriptions...')}
//               placeholderTextColor="#A49B91"
//               style={styles.searchInput}
//               returnKeyType="search"
//             />
//             {search.length > 0 && (
//               <Pressable onPress={() => setSearch('')}>
//                 <X size={17} color={COLORS.muted} />
//               </Pressable>
//             )}
//           </View>

//           <ScrollView
//             horizontal
//             showsHorizontalScrollIndicator={false}
//             contentContainerStyle={styles.categoryList}
//           >
//             <Pressable
//               onPress={() => setSelectedCategory('ALL')}
//               style={[
//                 styles.categoryChip,
//                 selectedCategory === 'ALL' && styles.categoryChipActive,
//               ]}
//             >
//               <Text
//                 style={[
//                   styles.categoryChipText,
//                   selectedCategory === 'ALL' &&
//                     styles.categoryChipTextActive,
//                 ]}
//               >
//                 {t('Tất cả', 'All')} ({dishes.length})
//               </Text>
//             </Pressable>

//             {categories.map((category: MenuCategory) => {
//               const count = dishes.filter(
//                 (dish) => dish.categoryId === category.id
//               ).length
//               const active = selectedCategory === category.id

//               return (
//                 <Pressable
//                   key={category.id}
//                   onPress={() => setSelectedCategory(category.id)}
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
//                     {category.name} ({count})
//                   </Text>
//                 </Pressable>
//               )
//             })}
//           </ScrollView>

//           <ScrollView
//             horizontal
//             showsHorizontalScrollIndicator={false}
//             contentContainerStyle={styles.statusList}
//           >
//             {renderStatusChip(t('Tất cả trạng thái', 'All status'), 'ALL')}
//             {renderStatusChip(t('Còn món', 'Available'), 'AVAILABLE')}
//             {renderStatusChip(t('Hết món', 'Unavailable'), 'UNAVAILABLE')}
//             {renderStatusChip(t('Kho thấp', 'Low stock'), 'LOW_STOCK')}
//             {renderStatusChip(t('Đề xuất', 'Recommended'), 'RECOMMENDED')}
//           </ScrollView>
//         </View>

//         {/* Low margin insight */}
//         {lowestMarginDishes.length > 0 && (
//           <View style={styles.insightCard}>
//             <View style={styles.insightHeader}>
//               <View style={styles.insightIcon}>
//                 <AlertTriangle size={17} color="#B45309" />
//               </View>
//               <View style={styles.insightHeading}>
//                 <Text style={styles.insightTitle}>
//                   {t('Theo dõi biên lợi nhuận', 'Margin watchlist')}
//                 </Text>
//                 <Text style={styles.insightSubtitle}>
//                   {t(
//                     'Các món có biên lợi nhuận thấp nhất.',
//                     'Dishes with the lowest gross margins.'
//                   )}
//                 </Text>
//               </View>
//             </View>

//             {lowestMarginDishes.map((item) => {
//               const margin = getMargin(item)

//               return (
//                 <View key={item.id} style={styles.marginRow}>
//                   <Text style={styles.marginDishName} numberOfLines={1}>
//                     {item.name}
//                   </Text>
//                   <View style={styles.marginValueWrap}>
//                     <View style={styles.marginTrack}>
//                       <View
//                         style={[
//                           styles.marginFill,
//                           {
//                             width: `${Math.min(
//                               100,
//                               Math.max(0, margin)
//                             )}%`,
//                             backgroundColor:
//                               margin >= 65
//                                 ? COLORS.green
//                                 : margin >= 50
//                                   ? COLORS.amber
//                                   : COLORS.red,
//                           },
//                         ]}
//                       />
//                     </View>
//                     <Text
//                       style={[
//                         styles.marginValue,
//                         {
//                           color:
//                             margin >= 65
//                               ? COLORS.green
//                               : margin >= 50
//                                 ? COLORS.amber
//                                 : COLORS.red,
//                         },
//                       ]}
//                     >
//                       {margin}%
//                     </Text>
//                   </View>
//                 </View>
//               )
//             })}
//           </View>
//         )}

//         {/* Dish grid */}
//         <View style={styles.dishSection}>
//           {dishesQuery.isLoading ? (
//             <View style={styles.stateContainer}>
//               <ActivityIndicator size="large" color={COLORS.orange} />
//               <Text style={styles.stateText}>
//                 {t(
//                   'Đang tải thực đơn từ máy chủ...',
//                   'Loading menu items from server...'
//                 )}
//               </Text>
//             </View>
//           ) : dishesQuery.isError ? (
//             <View style={styles.stateContainer}>
//               <AlertCircle size={30} color={COLORS.red} />
//               <Text style={styles.stateTitle}>
//                 {t(
//                   'Lỗi tải dữ liệu thực đơn.',
//                   'Failed to load menu items.'
//                 )}
//               </Text>
//               <Text style={styles.stateText}>
//                 {t('Vui lòng thử lại.', 'Please try again.')}
//               </Text>
//               <Pressable
//                 style={styles.retryButton}
//                 onPress={() => dishesQuery.refetch()}
//               >
//                 <RefreshCw size={15} color="#FFFFFF" />
//                 <Text style={styles.retryButtonText}>
//                   {t('Thử lại', 'Retry')}
//                 </Text>
//               </Pressable>
//             </View>
//           ) : filteredDishes.length === 0 ? (
//             <View style={styles.stateContainer}>
//               <Utensils size={30} color="#B9AFA4" />
//               <Text style={styles.stateTitle}>
//                 {t('Không tìm thấy món ăn nào', 'No dishes found')}
//               </Text>
//               <Text style={styles.stateText}>
//                 {t(
//                   'Hãy thử thay đổi từ khóa hoặc bộ lọc.',
//                   'Try changing your search keyword or filters.'
//                 )}
//               </Text>
//             </View>
//           ) : (
//             <View style={styles.dishGrid}>
//               {filteredDishes.map((dish) => {
//                 const price = Number(dish.price) || 0
//                 const cost = Number(dish.costPrice) || 0
//                 const margin = getMargin(dish)
//                 const marginColor =
//                   margin >= 65
//                     ? COLORS.green
//                     : margin >= 50
//                       ? COLORS.amber
//                       : COLORS.red
//                 const recipeCount = dish.recipes?.length ?? 0

//                 return (
//                   <View
//                     key={dish.id}
//                     style={[
//                       styles.dishCard,
//                       !dish.isAvailable && styles.dishCardUnavailable,
//                     ]}
//                   >
//                     <ImageBackground
//                       source={{
//                         uri: dish.imageUrl || FALLBACK_IMAGE,
//                       }}
//                       style={styles.dishImage}
//                       imageStyle={styles.dishImageRadius}
//                       resizeMode="cover"
//                     >
//                       <View style={styles.imageTopRow}>
//                         <View style={styles.badgeGroup}>
//                           {!!dish.category?.name && (
//                             <View style={styles.categoryBadge}>
//                               <Text style={styles.categoryBadgeText}>
//                                 {dish.category.name}
//                               </Text>
//                             </View>
//                           )}
//                           {dish.isRecommendable && (
//                             <View style={styles.recommendBadge}>
//                               <Sparkles size={11} color="#FFFFFF" />
//                               <Text style={styles.badgeText}>
//                                 {t('Đề xuất', 'Recommended')}
//                               </Text>
//                             </View>
//                           )}
//                         </View>
//                       </View>

//                       <View style={styles.imageBottomRow}>
//                         {dish.isLowStock && (
//                           <View style={styles.lowStockBadge}>
//                             <AlertTriangle size={11} color="#FFFFFF" />
//                             <Text style={styles.badgeText}>
//                               {t('Kho thấp', 'Low stock')}
//                             </Text>
//                           </View>
//                         )}
//                         {!dish.isAvailable && (
//                           <View style={styles.unavailableBadge}>
//                             <Text style={styles.badgeText}>
//                               {t('Tạm hết', 'Out of stock')}
//                             </Text>
//                           </View>
//                         )}
//                       </View>
//                     </ImageBackground>

//                     <View style={styles.dishBody}>
//                       <View style={styles.dishTitleRow}>
//                         <Text style={styles.dishName} numberOfLines={2}>
//                           {dish.name}
//                         </Text>
//                         <Text style={styles.dishPrice}>
//                           {formatMoney(price)}
//                         </Text>
//                       </View>

//                       <Text style={styles.dishDescription} numberOfLines={2}>
//                         {dish.description ||
//                           t(
//                             'Chưa có mô tả chi tiết cho món ăn này.',
//                             'No description available for this dish.'
//                           )}
//                       </Text>

//                       <View style={styles.financialRow}>
//                         <Text style={styles.costText}>
//                           {t('VỐN', 'COST')}: {formatMoney(cost)}
//                         </Text>
//                         <Text
//                           style={[
//                             styles.marginText,
//                             { color: marginColor },
//                           ]}
//                         >
//                           MARGIN: {margin}%
//                         </Text>
//                       </View>

//                       <View style={styles.costTrack}>
//                         <View
//                           style={[
//                             styles.costFill,
//                             {
//                               width: `${Math.min(
//                                 100,
//                                 Math.max(5, margin)
//                               )}%`,
//                               backgroundColor: marginColor,
//                             },
//                           ]}
//                         />
//                       </View>

//                       <View style={styles.dishActions}>
//                         <Pressable
//                           disabled={toggleAvailabilityMutation.isPending}
//                           onPress={() => handleToggleAvailability(dish)}
//                           style={[
//                             styles.availabilityButton,
//                             dish.isAvailable
//                               ? styles.availabilityActive
//                               : styles.availabilityInactive,
//                           ]}
//                         >
//                           {dish.isAvailable ? (
//                             <Eye size={13} color={COLORS.green} />
//                           ) : (
//                             <EyeOff size={13} color={COLORS.red} />
//                           )}
//                           <Text
//                             style={[
//                               styles.availabilityText,
//                               {
//                                 color: dish.isAvailable
//                                   ? COLORS.green
//                                   : COLORS.red,
//                               },
//                             ]}
//                           >
//                             {dish.isAvailable
//                               ? t('Còn món', 'In stock')
//                               : t('Hết món', 'Out of stock')}
//                           </Text>
//                         </Pressable>

//                         <Pressable
//                           style={styles.recipeButton}
//                           onPress={() => openRecipeModal(dish)}
//                         >
//                           <ChefHat size={14} color={COLORS.orange} />
//                           <Text style={styles.recipeButtonText}>
//                             {recipeCount} {t('NL', 'ing.')}
//                           </Text>
//                         </Pressable>

//                         <Pressable
//                           style={styles.iconButton}
//                           onPress={() => openEditModal(dish)}
//                         >
//                           <Edit2 size={15} color={COLORS.ink} />
//                         </Pressable>

//                         <Pressable
//                           style={[styles.iconButton, styles.deleteIconButton]}
//                           onPress={() => setDeletingItem(dish)}
//                         >
//                           <Trash2 size={15} color={COLORS.red} />
//                         </Pressable>
//                       </View>
//                     </View>
//                   </View>
//                 )
//               })}
//             </View>
//           )}

//           <Pressable
//             style={styles.newDishCard}
//             onPress={openCreateModal}
//           >
//             <View style={styles.newDishIcon}>
//               <Plus size={22} color={COLORS.orange} />
//             </View>
//             <Text style={styles.newDishTitle}>
//               {t('Thêm Món Ăn Mới', 'Add New Menu Item')}
//             </Text>
//             <Text style={styles.newDishDescription}>
//               {t(
//                 'Thiết lập giá bán, giá vốn và đồng bộ món ăn tới các thiết bị phục vụ.',
//                 'Set selling price, cost price and publish the item to service terminals.'
//               )}
//             </Text>
//           </Pressable>
//         </View>
//       </ScrollView>

//       {/* --------------------------------------------------------------------- */}
//       {/* Recipe BOM modal */}
//       {/* --------------------------------------------------------------------- */}

//       <Modal
//         visible={Boolean(recipeModalItem)}
//         transparent
//         animationType="slide"
//         onRequestClose={closeRecipeModal}
//       >
//         <View style={styles.modalOverlay}>
//           <View style={styles.modalCard}>
//             <View style={styles.modalHeader}>
//               <View style={styles.modalHeaderText}>
//                 <View style={styles.modalTitleRow}>
//                   <ChefHat size={20} color={COLORS.orange} />
//                   <Text style={styles.modalTitle}>
//                     {t('Công thức & Định lượng (BOM)', 'Recipe & Bill of Materials')}
//                   </Text>
//                 </View>
//                 <Text style={styles.modalSubtitle}>
//                   {t('Món:', 'Dish:')}{' '}
//                   <Text style={styles.modalSubtitleStrong}>
//                     {recipeModalItem?.name}
//                   </Text>
//                   {'  •  '}
//                   {t('Giá bán:', 'Price:')}{' '}
//                   {formatMoney(Number(recipeModalItem?.price) || 0)}
//                 </Text>
//               </View>
//               <Pressable
//                 onPress={closeRecipeModal}
//                 style={styles.modalCloseButton}
//               >
//                 <X size={19} color={COLORS.ink} />
//               </Pressable>
//             </View>

//             <ScrollView
//               style={styles.modalScroll}
//               contentContainerStyle={styles.modalBody}
//               keyboardShouldPersistTaps="handled"
//               showsVerticalScrollIndicator={false}
//             >
//               {recipeError ? (
//                 <View style={styles.errorBanner}>
//                   <AlertCircle size={16} color={COLORS.red} />
//                   <Text style={styles.errorBannerText}>{recipeError}</Text>
//                 </View>
//               ) : null}

//               <View style={styles.recipeSectionHeading}>
//                 <Text style={styles.formLabel}>
//                   {t(
//                     'Nguyên liệu cho một phần ăn',
//                     'Ingredients for one serving'
//                   )}
//                 </Text>
//                 <Text style={styles.mutedSmall}>
//                   {recipeDraft.length}{' '}
//                   {t('loại nguyên liệu', 'ingredients')}
//                 </Text>
//               </View>

//               {recipeDraft.length === 0 ? (
//                 <View style={styles.emptyRecipe}>
//                   <Package size={26} color="#A89F94" />
//                   <Text style={styles.emptyRecipeTitle}>
//                     {t(
//                       'Món này chưa có công thức định lượng.',
//                       'No ingredients defined for this dish yet.'
//                     )}
//                   </Text>
//                   <Text style={styles.emptyRecipeDescription}>
//                     {t(
//                       'Chọn nguyên liệu từ kho bên dưới để bắt đầu.',
//                       'Select an inventory item below to get started.'
//                     )}
//                   </Text>
//                 </View>
//               ) : (
//                 <View style={styles.recipeList}>
//                   {recipeDraft.map((item) => {
//                     const isStockLow =
//                       item.currentStock <= item.minAlertThreshold

//                     return (
//                       <View
//                         key={item.inventoryItemId}
//                         style={styles.recipeItem}
//                       >
//                         <View style={styles.recipeItemInfo}>
//                           <Text style={styles.recipeItemName}>
//                             {item.itemName}
//                           </Text>
//                           <Text style={styles.recipeItemUnit}>
//                             {t('Đơn vị', 'Unit')}: {item.unit}
//                           </Text>
//                           <View
//                             style={[
//                               styles.stockPill,
//                               isStockLow
//                                 ? styles.stockPillLow
//                                 : styles.stockPillNormal,
//                             ]}
//                           >
//                             {isStockLow && (
//                               <AlertTriangle
//                                 size={11}
//                                 color={COLORS.red}
//                               />
//                             )}
//                             <Text
//                               style={[
//                                 styles.stockPillText,
//                                 {
//                                   color: isStockLow
//                                     ? COLORS.red
//                                     : COLORS.green,
//                                 },
//                               ]}
//                             >
//                               {t('Tồn kho:', 'Stock:')}{' '}
//                               {item.currentStock} {item.unit}
//                             </Text>
//                           </View>
//                         </View>

//                         <View style={styles.recipeQuantityArea}>
//                           <Text style={styles.recipeQuantityLabel}>
//                             {t('Định lượng', 'Quantity')}
//                           </Text>
//                           <TextInput
//                             value={String(item.quantityRequired)}
//                             onChangeText={(value) =>
//                               handleQuantityChangeInDraft(
//                                 item.inventoryItemId,
//                                 value
//                               )
//                             }
//                             keyboardType="decimal-pad"
//                             style={styles.quantityInput}
//                           />
//                           <Text style={styles.recipeItemUnit}>
//                             {item.unit}
//                           </Text>
//                         </View>

//                         <Pressable
//                           style={styles.removeIngredientButton}
//                           onPress={() =>
//                             handleRemoveIngredientFromDraft(
//                               item.inventoryItemId
//                             )
//                           }
//                         >
//                           <Trash2 size={16} color={COLORS.red} />
//                         </Pressable>
//                       </View>
//                     )
//                   })}
//                 </View>
//               )}

//               <View style={styles.addIngredientSection}>
//                 <Text style={styles.formLabel}>
//                   {t(
//                     '+ Thêm nguyên liệu từ kho',
//                     '+ Add ingredient from inventory'
//                   )}
//                 </Text>

//                 <Pressable
//                   style={styles.selectField}
//                   onPress={() => {
//                     if (availableInventoryOptions.length === 0) {
//                       setRecipeError(
//                         t(
//                           'Không còn nguyên liệu mới để thêm.',
//                           'No additional inventory items available.'
//                         )
//                       )
//                       return
//                     }

//                     const currentIndex = availableInventoryOptions.findIndex(
//                       (item) => item.id === newIngredientId
//                     )
//                     const nextIndex =
//                       (currentIndex + 1) % availableInventoryOptions.length
//                     setNewIngredientId(
//                       availableInventoryOptions[nextIndex].id
//                     )
//                     setRecipeError('')
//                   }}
//                 >
//                   <Text
//                     style={[
//                       styles.selectFieldText,
//                       !newIngredientId && styles.placeholderText,
//                     ]}
//                     numberOfLines={2}
//                   >
//                     {newIngredientId
//                       ? (() => {
//                           const selected = availableInventoryOptions.find(
//                             (item) => item.id === newIngredientId
//                           )
//                           return selected
//                             ? `${selected.name || selected.itemName} (${selected.currentStock} ${selected.unit})`
//                             : t('Chọn nguyên liệu', 'Select ingredient')
//                         })()
//                       : t(
//                           `Chọn nguyên liệu (${availableInventoryOptions.length} có sẵn)`,
//                           `Select ingredient (${availableInventoryOptions.length} available)`
//                         )}
//                   </Text>
//                   <ChevronDown size={18} color={COLORS.muted} />
//                 </Pressable>

//                 {availableInventoryOptions.length > 0 && (
//                   <View style={styles.inventoryOptionList}>
//                     {availableInventoryOptions.map((item) => (
//                       <Pressable
//                         key={item.id}
//                         onPress={() => {
//                           setNewIngredientId(item.id)
//                           setRecipeError('')
//                         }}
//                         style={[
//                           styles.inventoryOption,
//                           newIngredientId === item.id &&
//                             styles.inventoryOptionActive,
//                         ]}
//                       >
//                         <View style={styles.inventoryOptionText}>
//                           <Text style={styles.inventoryOptionName}>
//                             {item.name || item.itemName}
//                           </Text>
//                           <Text style={styles.inventoryOptionStock}>
//                             {t('Tồn kho:', 'Stock:')} {item.currentStock}{' '}
//                             {item.unit}
//                           </Text>
//                         </View>
//                         {newIngredientId === item.id && (
//                           <CheckCircle2
//                             size={17}
//                             color={COLORS.orange}
//                           />
//                         )}
//                       </Pressable>
//                     ))}
//                   </View>
//                 )}

//                 <View style={styles.addIngredientRow}>
//                   <View style={styles.quantityInputWrap}>
//                     <TextInput
//                       value={newIngredientQuantity}
//                       onChangeText={setNewIngredientQuantity}
//                       keyboardType="decimal-pad"
//                       placeholder={t('Số lượng', 'Quantity')}
//                       placeholderTextColor="#A49B91"
//                       style={styles.addQuantityInput}
//                     />
//                   </View>

//                   <Pressable
//                     style={styles.addIngredientButton}
//                     onPress={handleAddIngredientToDraft}
//                   >
//                     <Plus size={16} color="#FFFFFF" />
//                     <Text style={styles.addIngredientButtonText}>
//                       {t('Thêm vào', 'Add')}
//                     </Text>
//                   </Pressable>
//                 </View>
//               </View>

//               <View style={styles.automationNote}>
//                 <Text style={styles.automationTitle}>
//                   {t('Cơ chế tự động', 'Automation rule')}
//                 </Text>
//                 <Text style={styles.automationDescription}>
//                   {t(
//                     'Khi món được bếp xác nhận, hệ thống sử dụng định lượng BOM để tính lượng nguyên liệu cần trừ kho. Cảnh báo tồn kho thấp được hiển thị theo ngưỡng đã cấu hình.',
//                     'When the kitchen confirms an order, the BOM quantities define the inventory deduction. Low-stock warnings are based on configured thresholds.'
//                   )}
//                 </Text>
//               </View>
//             </ScrollView>

//             <View style={styles.modalFooter}>
//               <Pressable
//                 style={styles.secondaryButton}
//                 onPress={closeRecipeModal}
//               >
//                 <Text style={styles.secondaryButtonText}>
//                   {t('Hủy bỏ', 'Cancel')}
//                 </Text>
//               </Pressable>

//               <Pressable
//                 style={[
//                   styles.primaryButton,
//                   updateRecipesMutation.isPending &&
//                     styles.disabledButton,
//                 ]}
//                 disabled={updateRecipesMutation.isPending}
//                 onPress={handleSaveRecipes}
//               >
//                 {updateRecipesMutation.isPending ? (
//                   <ActivityIndicator color="#FFFFFF" size="small" />
//                 ) : (
//                   <Text style={styles.primaryButtonText}>
//                     {t(
//                       `Lưu công thức (${recipeDraft.length})`,
//                       `Save recipe (${recipeDraft.length})`
//                     )}
//                   </Text>
//                 )}
//               </Pressable>
//             </View>
//           </View>
//         </View>
//       </Modal>

//       {/* --------------------------------------------------------------------- */}
//       {/* Create / edit modal */}
//       {/* --------------------------------------------------------------------- */}

//       <Modal
//         visible={isFormModalOpen}
//         transparent
//         animationType="slide"
//         onRequestClose={closeFormModal}
//       >
//         <View style={styles.modalOverlay}>
//           <View style={styles.modalCard}>
//             <View style={styles.modalHeader}>
//               <View style={styles.modalHeaderText}>
//                 <Text style={styles.modalTitle}>
//                   {editingItem
//                     ? t(
//                         `Chỉnh sửa: ${editingItem.name}`,
//                         `Edit: ${editingItem.name}`
//                       )
//                     : t('Thêm món mới vào thực đơn', 'Add new menu item')}
//                 </Text>
//                 <Text style={styles.modalSubtitle}>
//                   {t(
//                     'Cập nhật thông tin và giá trị kinh doanh của món.',
//                     'Update dish details and pricing information.'
//                   )}
//                 </Text>
//               </View>
//               <Pressable
//                 onPress={closeFormModal}
//                 style={styles.modalCloseButton}
//               >
//                 <X size={19} color={COLORS.ink} />
//               </Pressable>
//             </View>

//             <ScrollView
//               style={styles.modalScroll}
//               contentContainerStyle={styles.modalBody}
//               keyboardShouldPersistTaps="handled"
//               showsVerticalScrollIndicator={false}
//             >
//               {formError ? (
//                 <View style={styles.errorBanner}>
//                   <AlertCircle size={16} color={COLORS.red} />
//                   <Text style={styles.errorBannerText}>{formError}</Text>
//                 </View>
//               ) : null}

//               <Text style={styles.formLabel}>
//                 {t('Tên món ăn *', 'Dish name *')}
//               </Text>
//               <TextInput
//                 value={formName}
//                 onChangeText={setFormName}
//                 placeholder={t(
//                   'VD: Bò Wagyu nướng sốt nấm',
//                   'e.g. Grilled beef with mushroom sauce'
//                 )}
//                 placeholderTextColor="#A49B91"
//                 style={styles.formInput}
//               />

//               <Text style={styles.formLabel}>
//                 {t('Danh mục món *', 'Category *')}
//               </Text>
//               <View style={styles.categorySelectList}>
//                 {categories.map((category) => (
//                   <Pressable
//                     key={category.id}
//                     onPress={() => setFormCategoryId(category.id)}
//                     style={[
//                       styles.formCategoryOption,
//                       formCategoryId === category.id &&
//                         styles.formCategoryOptionActive,
//                     ]}
//                   >
//                     <Text
//                       style={[
//                         styles.formCategoryOptionText,
//                         formCategoryId === category.id &&
//                           styles.formCategoryOptionTextActive,
//                       ]}
//                     >
//                       {category.name}
//                     </Text>
//                     {formCategoryId === category.id && (
//                       <CheckCircle2
//                         size={16}
//                         color={COLORS.orange}
//                       />
//                     )}
//                   </Pressable>
//                 ))}
//               </View>

//               <View style={styles.formTwoColumns}>
//                 <View style={styles.formColumn}>
//                   <Text style={styles.formLabel}>
//                     {t('Giá bán ($) *', 'Price ($) *')}
//                   </Text>
//                   <TextInput
//                     value={formPrice}
//                     onChangeText={setFormPrice}
//                     keyboardType="decimal-pad"
//                     placeholder="15.99"
//                     placeholderTextColor="#A49B91"
//                     style={styles.formInput}
//                   />
//                 </View>

//                 <View style={styles.formColumn}>
//                   <Text style={styles.formLabel}>
//                     {t('Giá vốn ($)', 'Cost price ($)')}
//                   </Text>
//                   <TextInput
//                     value={formCostPrice}
//                     onChangeText={setFormCostPrice}
//                     keyboardType="decimal-pad"
//                     placeholder="4.50"
//                     placeholderTextColor="#A49B91"
//                     style={styles.formInput}
//                   />
//                 </View>
//               </View>

//               <View style={styles.marginPreview}>
//                 <View>
//                   <Text style={styles.marginPreviewLabel}>
//                     {t('Biên lợi nhuận dự kiến', 'Estimated gross margin')}
//                   </Text>
//                   <Text style={styles.marginPreviewHint}>
//                     {t('Tỷ lệ lãi gộp', 'Gross margin')}
//                   </Text>
//                 </View>
//                 <Text
//                   style={[
//                     styles.marginPreviewValue,
//                     {
//                       color:
//                         liveFormMargin >= 65
//                           ? COLORS.green
//                           : liveFormMargin >= 50
//                             ? COLORS.amber
//                             : COLORS.red,
//                     },
//                   ]}
//                 >
//                   {liveFormMargin}%
//                 </Text>
//               </View>

//               {editingItem && (
//                 <Pressable
//                   style={styles.configureRecipeButton}
//                   onPress={() => {
//                     const item = editingItem
//                     closeFormModal()
//                     openRecipeModal(item)
//                   }}
//                 >
//                   <ChefHat size={17} color={COLORS.orange} />
//                   <Text style={styles.configureRecipeText}>
//                     {t(
//                       `Cấu hình công thức BOM (${editingItem.recipes?.length ?? 0} nguyên liệu)`,
//                       `Configure recipe BOM (${editingItem.recipes?.length ?? 0} ingredients)`
//                     )}
//                   </Text>
//                 </Pressable>
//               )}

//               <Text style={styles.formLabel}>
//                 {t('URL hình ảnh', 'Image URL')}
//               </Text>
//               <TextInput
//                 value={formImageUrl}
//                 onChangeText={setFormImageUrl}
//                 placeholder="https://..."
//                 placeholderTextColor="#A49B91"
//                 autoCapitalize="none"
//                 style={styles.formInput}
//               />

//               {formImageUrl.trim().length > 0 && (
//                 <Image
//                   source={{ uri: formImageUrl.trim() }}
//                   style={styles.formImagePreview}
//                   resizeMode="cover"
//                 />
//               )}

//               <Text style={styles.formLabel}>
//                 {t('Mô tả món ăn', 'Description')}
//               </Text>
//               <TextInput
//                 value={formDescription}
//                 onChangeText={setFormDescription}
//                 placeholder={t(
//                   'Nguyên liệu chính, hương vị đặc trưng...',
//                   'Key ingredients, flavor profile...'
//                 )}
//                 placeholderTextColor="#A49B91"
//                 multiline
//                 textAlignVertical="top"
//                 style={[styles.formInput, styles.descriptionInput]}
//               />

//               <View style={styles.switchRow}>
//                 <View style={styles.switchTextWrap}>
//                   <Text style={styles.switchTitle}>
//                     {t('Đang phục vụ', 'Available')}
//                   </Text>
//                   <Text style={styles.switchDescription}>
//                     {t('Khách hàng có thể đặt món này.', 'Customers can order this item.')}
//                   </Text>
//                 </View>
//                 <Switch
//                   value={formIsAvailable}
//                   onValueChange={setFormIsAvailable}
//                   trackColor={{
//                     false: '#D6CEC4',
//                     true: '#A8D7B8',
//                   }}
//                   thumbColor={formIsAvailable ? COLORS.green : '#FFFFFF'}
//                 />
//               </View>

//               <View style={styles.switchRow}>
//                 <View style={styles.switchTextWrap}>
//                   <Text style={styles.switchTitle}>
//                     {t('Món được đề xuất', 'Recommended item')}
//                   </Text>
//                   <Text style={styles.switchDescription}>
//                     {t('Đánh dấu món nổi bật trong thực đơn.', 'Feature this item in the menu.')}
//                   </Text>
//                 </View>
//                 <Switch
//                   value={formIsRecommendable}
//                   onValueChange={setFormIsRecommendable}
//                   trackColor={{
//                     false: '#D6CEC4',
//                     true: '#F6C7A8',
//                   }}
//                   thumbColor={
//                     formIsRecommendable ? COLORS.orange : '#FFFFFF'
//                   }
//                 />
//               </View>
//             </ScrollView>

//             <View style={styles.modalFooter}>
//               <Pressable
//                 style={styles.secondaryButton}
//                 onPress={closeFormModal}
//               >
//                 <Text style={styles.secondaryButtonText}>
//                   {t('Hủy bỏ', 'Cancel')}
//                 </Text>
//               </Pressable>

//               <Pressable
//                 style={[
//                   styles.primaryButton,
//                   (createMutation.isPending || updateMutation.isPending) &&
//                     styles.disabledButton,
//                 ]}
//                 disabled={
//                   createMutation.isPending || updateMutation.isPending
//                 }
//                 onPress={handleSubmitForm}
//               >
//                 {createMutation.isPending || updateMutation.isPending ? (
//                   <ActivityIndicator color="#FFFFFF" size="small" />
//                 ) : (
//                   <Text style={styles.primaryButtonText}>
//                     {editingItem
//                       ? t('Lưu thay đổi', 'Save changes')
//                       : t('Tạo món ăn', 'Create item')}
//                   </Text>
//                 )}
//               </Pressable>
//             </View>
//           </View>
//         </View>
//       </Modal>

//       {/* --------------------------------------------------------------------- */}
//       {/* Delete confirmation modal */}
//       {/* --------------------------------------------------------------------- */}

//       <Modal
//         visible={Boolean(deletingItem)}
//         transparent
//         animationType="fade"
//         onRequestClose={() => setDeletingItem(null)}
//       >
//         <View style={styles.modalOverlay}>
//           <View style={styles.confirmCard}>
//             <View style={styles.confirmHeader}>
//               <View style={styles.confirmIcon}>
//                 <AlertTriangle size={21} color={COLORS.red} />
//               </View>
//               <Pressable
//                 onPress={() => setDeletingItem(null)}
//                 style={styles.modalCloseButton}
//               >
//                 <X size={19} color={COLORS.ink} />
//               </Pressable>
//             </View>

//             <Text style={styles.confirmTitle}>
//               {t('Xác nhận xóa món', 'Confirm item deletion')}
//             </Text>
//             <Text style={styles.confirmDescription}>
//               {t(
//                 `Bạn có chắc chắn muốn xóa món "${deletingItem?.name ?? ''}" khỏi thực đơn?`,
//                 `Are you sure you want to delete "${deletingItem?.name ?? ''}" from the menu?`
//               )}
//             </Text>
//             <Text style={styles.confirmWarning}>
//               {t(
//                 'Thao tác này sẽ xóa món và các liên kết công thức định lượng liên quan.',
//                 'This will delete the item and its associated recipe mappings.'
//               )}
//             </Text>

//             <View style={styles.modalFooter}>
//               <Pressable
//                 style={styles.secondaryButton}
//                 onPress={() => setDeletingItem(null)}
//               >
//                 <Text style={styles.secondaryButtonText}>
//                   {t('Hủy bỏ', 'Cancel')}
//                 </Text>
//               </Pressable>

//               <Pressable
//                 style={[
//                   styles.deleteConfirmButton,
//                   deleteMutation.isPending && styles.disabledButton,
//                 ]}
//                 disabled={deleteMutation.isPending}
//                 onPress={() => {
//                   if (deletingItem) {
//                     deleteMutation.mutate(deletingItem.id)
//                   }
//                 }}
//               >
//                 {deleteMutation.isPending ? (
//                   <ActivityIndicator color="#FFFFFF" size="small" />
//                 ) : (
//                   <Text style={styles.primaryButtonText}>
//                     {t('Xóa món ngay', 'Delete item')}
//                   </Text>
//                 )}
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
//             toast.type === 'success'
//               ? styles.toastSuccess
//               : styles.toastError,
//           ]}
//         >
//           {toast.type === 'success' ? (
//             <CheckCircle2 size={18} color={COLORS.green} />
//           ) : (
//             <AlertCircle size={18} color={COLORS.red} />
//           )}
//           <Text style={styles.toastText}>{toast.message}</Text>
//           <Pressable onPress={() => setToast(null)}>
//             <X size={16} color={COLORS.ink} />
//           </Pressable>
//         </View>
//       )}
//     </View>
//   )
// }

// function ActivityIndicatorIcon() {
//   return <Text style={styles.percentIcon}>%</Text>
// }

// const COLORS = {
//   background: '#F7F5F2',
//   card: '#FFFFFF',
//   ink: '#1A1714',
//   body: '#3F3934',
//   muted: '#7A736C',
//   border: '#ECE7E1',
//   orange: '#E0611D',
//   green: '#1E8A4C',
//   amber: '#D97706',
//   red: '#D1372F',
// }

// const styles = StyleSheet.create({
//   screen: {
//     flex: 1,
//     backgroundColor: COLORS.background,
//   },
//   content: {
//     padding: 16,
//     paddingBottom: 40,
//   },
//   headingRow: {
//     flexDirection: 'row',
//     alignItems: 'flex-start',
//     justifyContent: 'space-between',
//     marginBottom: 20,
//   },
//   headingTextWrap: {
//     flex: 1,
//     paddingRight: 12,
//   },
//   eyebrow: {
//     fontSize: 10,
//     fontWeight: '800',
//     letterSpacing: 1.1,
//     color: COLORS.orange,
//     marginBottom: 6,
//   },
//   pageTitle: {
//     fontSize: 25,
//     lineHeight: 31,
//     fontWeight: '800',
//     color: COLORS.ink,
//   },
//   pageSubtitle: {
//     marginTop: 6,
//     fontSize: 12,
//     lineHeight: 18,
//     color: COLORS.muted,
//   },
//   refreshButton: {
//     width: 42,
//     height: 42,
//     borderRadius: 13,
//     backgroundColor: COLORS.card,
//     borderWidth: 1,
//     borderColor: COLORS.border,
//     alignItems: 'center',
//     justifyContent: 'center',
//   },
//   kpiGrid: {
//     flexDirection: 'row',
//     flexWrap: 'wrap',
//     gap: 10,
//     marginBottom: 14,
//   },
//   kpiCard: {
//     width: '48%',
//     flexGrow: 1,
//     minHeight: 112,
//     backgroundColor: COLORS.card,
//     borderRadius: 15,
//     borderWidth: 1,
//     borderColor: COLORS.border,
//     padding: 13,
//   },
//   kpiTop: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     justifyContent: 'space-between',
//   },
//   kpiIcon: {
//     width: 34,
//     height: 34,
//     borderRadius: 11,
//     alignItems: 'center',
//     justifyContent: 'center',
//   },
//   kpiCaption: {
//     color: COLORS.muted,
//     fontSize: 10,
//     fontWeight: '600',
//     flexShrink: 1,
//     textAlign: 'right',
//   },
//   kpiValue: {
//     marginTop: 10,
//     color: COLORS.ink,
//     fontSize: 25,
//     fontWeight: '800',
//   },
//   kpiLabel: {
//     marginTop: 2,
//     color: COLORS.muted,
//     fontSize: 11,
//   },
//   percentIcon: {
//     fontSize: 22,
//     fontWeight: '800',
//     color: '#4776C8',
//   },
//   recommendedStrip: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     backgroundColor: '#FFF8F2',
//     borderColor: '#F3DDCC',
//     borderWidth: 1,
//     borderRadius: 14,
//     padding: 13,
//     marginBottom: 22,
//   },
//   recommendedIcon: {
//     width: 36,
//     height: 36,
//     borderRadius: 11,
//     backgroundColor: '#FCE8D9',
//     alignItems: 'center',
//     justifyContent: 'center',
//     marginRight: 11,
//   },
//   recommendedTextWrap: {
//     flex: 1,
//   },
//   recommendedTitle: {
//     fontSize: 13,
//     color: COLORS.ink,
//     fontWeight: '800',
//   },
//   recommendedDescription: {
//     marginTop: 3,
//     fontSize: 11,
//     lineHeight: 16,
//     color: COLORS.muted,
//   },
//   filterSection: {
//     marginBottom: 18,
//   },
//   sectionHeadingRow: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     justifyContent: 'space-between',
//     marginBottom: 12,
//   },
//   sectionTitleWrap: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     gap: 8,
//   },
//   sectionTitle: {
//     color: COLORS.ink,
//     fontSize: 16,
//     fontWeight: '800',
//   },
//   addButton: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     justifyContent: 'center',
//     gap: 5,
//     backgroundColor: COLORS.orange,
//     paddingHorizontal: 12,
//     minHeight: 38,
//     borderRadius: 10,
//   },
//   addButtonText: {
//     color: '#FFFFFF',
//     fontSize: 12,
//     fontWeight: '700',
//   },
//   searchBox: {
//     minHeight: 45,
//     backgroundColor: COLORS.card,
//     borderWidth: 1,
//     borderColor: COLORS.border,
//     borderRadius: 12,
//     paddingHorizontal: 12,
//     flexDirection: 'row',
//     alignItems: 'center',
//     gap: 9,
//   },
//   searchInput: {
//     flex: 1,
//     minHeight: 43,
//     color: COLORS.ink,
//     fontSize: 13,
//     paddingVertical: 0,
//   },
//   categoryList: {
//     gap: 8,
//     paddingVertical: 13,
//   },
//   categoryChip: {
//     borderRadius: 20,
//     borderWidth: 1,
//     borderColor: COLORS.border,
//     backgroundColor: COLORS.card,
//     paddingHorizontal: 13,
//     paddingVertical: 8,
//   },
//   categoryChipActive: {
//     backgroundColor: '#FFF0E6',
//     borderColor: COLORS.orange,
//   },
//   categoryChipText: {
//     color: COLORS.muted,
//     fontSize: 11,
//     fontWeight: '600',
//   },
//   categoryChipTextActive: {
//     color: COLORS.orange,
//     fontWeight: '800',
//   },
//   statusList: {
//     gap: 7,
//     paddingBottom: 3,
//   },
//   filterChip: {
//     paddingHorizontal: 11,
//     paddingVertical: 7,
//     borderRadius: 9,
//     backgroundColor: '#EFECE7',
//   },
//   filterChipActive: {
//     backgroundColor: COLORS.ink,
//   },
//   filterChipText: {
//     fontSize: 10,
//     color: COLORS.muted,
//     fontWeight: '700',
//   },
//   filterChipTextActive: {
//     color: '#FFFFFF',
//   },
//   insightCard: {
//     backgroundColor: '#FFFCF6',
//     borderWidth: 1,
//     borderColor: '#F0E4D0',
//     borderRadius: 15,
//     padding: 14,
//     marginBottom: 18,
//   },
//   insightHeader: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     marginBottom: 12,
//   },
//   insightIcon: {
//     width: 34,
//     height: 34,
//     borderRadius: 10,
//     backgroundColor: '#FCECCF',
//     alignItems: 'center',
//     justifyContent: 'center',
//     marginRight: 10,
//   },
//   insightHeading: {
//     flex: 1,
//   },
//   insightTitle: {
//     fontSize: 13,
//     fontWeight: '800',
//     color: COLORS.ink,
//   },
//   insightSubtitle: {
//     fontSize: 11,
//     color: COLORS.muted,
//     marginTop: 3,
//   },
//   marginRow: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     justifyContent: 'space-between',
//     gap: 12,
//     paddingVertical: 7,
//     borderTopWidth: 1,
//     borderTopColor: '#F1EADD',
//   },
//   marginDishName: {
//     flex: 1,
//     fontSize: 11,
//     color: COLORS.body,
//     fontWeight: '600',
//   },
//   marginValueWrap: {
//     width: '48%',
//     flexDirection: 'row',
//     alignItems: 'center',
//     gap: 8,
//   },
//   marginTrack: {
//     flex: 1,
//     height: 6,
//     borderRadius: 10,
//     backgroundColor: '#EAE4DB',
//     overflow: 'hidden',
//   },
//   marginFill: {
//     height: '100%',
//     borderRadius: 10,
//   },
//   marginValue: {
//     width: 36,
//     textAlign: 'right',
//     fontSize: 11,
//     fontWeight: '800',
//   },
//   dishSection: {
//     gap: 14,
//   },
//   stateContainer: {
//     minHeight: 190,
//     padding: 24,
//     alignItems: 'center',
//     justifyContent: 'center',
//     backgroundColor: COLORS.card,
//     borderRadius: 15,
//     borderWidth: 1,
//     borderColor: COLORS.border,
//   },
//   stateTitle: {
//     marginTop: 10,
//     color: COLORS.ink,
//     fontSize: 15,
//     fontWeight: '800',
//     textAlign: 'center',
//   },
//   stateText: {
//     marginTop: 7,
//     color: COLORS.muted,
//     fontSize: 12,
//     textAlign: 'center',
//     lineHeight: 18,
//   },
//   retryButton: {
//     marginTop: 14,
//     flexDirection: 'row',
//     alignItems: 'center',
//     gap: 7,
//     backgroundColor: COLORS.orange,
//     paddingHorizontal: 15,
//     paddingVertical: 10,
//     borderRadius: 9,
//   },
//   retryButtonText: {
//     color: '#FFFFFF',
//     fontSize: 12,
//     fontWeight: '700',
//   },
//   dishGrid: {
//     gap: 14,
//   },
//   dishCard: {
//     backgroundColor: COLORS.card,
//     borderRadius: 16,
//     borderWidth: 1,
//     borderColor: COLORS.border,
//     overflow: 'hidden',
//   },
//   dishCardUnavailable: {
//     opacity: 0.78,
//   },
//   dishImage: {
//     height: 165,
//     justifyContent: 'space-between',
//     padding: 10,
//     backgroundColor: '#E8E1D8',
//   },
//   dishImageRadius: {
//     borderTopLeftRadius: 15,
//     borderTopRightRadius: 15,
//   },
//   imageTopRow: {
//     flexDirection: 'row',
//     justifyContent: 'flex-start',
//   },
//   badgeGroup: {
//     flexDirection: 'row',
//     flexWrap: 'wrap',
//     gap: 6,
//   },
//   categoryBadge: {
//     backgroundColor: 'rgba(26,23,20,0.78)',
//     borderRadius: 6,
//     paddingHorizontal: 8,
//     paddingVertical: 5,
//   },
//   categoryBadgeText: {
//     color: '#FFFFFF',
//     fontSize: 10,
//     fontWeight: '700',
//   },
//   recommendBadge: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     gap: 4,
//     backgroundColor: COLORS.orange,
//     borderRadius: 6,
//     paddingHorizontal: 7,
//     paddingVertical: 5,
//   },
//   badgeText: {
//     color: '#FFFFFF',
//     fontSize: 10,
//     fontWeight: '700',
//   },
//   imageBottomRow: {
//     flexDirection: 'row',
//     justifyContent: 'flex-end',
//     gap: 6,
//   },
//   lowStockBadge: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     gap: 4,
//     backgroundColor: '#B45309',
//     borderRadius: 6,
//     paddingHorizontal: 7,
//     paddingVertical: 5,
//   },
//   unavailableBadge: {
//     backgroundColor: COLORS.red,
//     borderRadius: 6,
//     paddingHorizontal: 7,
//     paddingVertical: 5,
//   },
//   dishBody: {
//     padding: 13,
//   },
//   dishTitleRow: {
//     flexDirection: 'row',
//     alignItems: 'flex-start',
//     justifyContent: 'space-between',
//     gap: 10,
//   },
//   dishName: {
//     flex: 1,
//     color: COLORS.ink,
//     fontSize: 15,
//     fontWeight: '800',
//     lineHeight: 20,
//   },
//   dishPrice: {
//     color: COLORS.orange,
//     fontSize: 15,
//     fontWeight: '800',
//   },
//   dishDescription: {
//     minHeight: 34,
//     marginTop: 6,
//     color: COLORS.muted,
//     fontSize: 11,
//     lineHeight: 16,
//   },
//   financialRow: {
//     flexDirection: 'row',
//     justifyContent: 'space-between',
//     alignItems: 'center',
//     marginTop: 12,
//   },
//   costText: {
//     color: COLORS.muted,
//     fontSize: 10,
//     fontWeight: '700',
//   },
//   marginText: {
//     fontSize: 10,
//     fontWeight: '800',
//   },
//   costTrack: {
//     height: 5,
//     borderRadius: 10,
//     backgroundColor: '#EEEAE5',
//     marginTop: 7,
//     overflow: 'hidden',
//   },
//   costFill: {
//     height: '100%',
//     borderRadius: 10,
//   },
//   dishActions: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     gap: 6,
//     marginTop: 13,
//   },
//   availabilityButton: {
//     flex: 1,
//     minHeight: 34,
//     borderRadius: 8,
//     paddingHorizontal: 7,
//     flexDirection: 'row',
//     alignItems: 'center',
//     justifyContent: 'center',
//     gap: 5,
//   },
//   availabilityActive: {
//     backgroundColor: '#EAF6EE',
//   },
//   availabilityInactive: {
//     backgroundColor: '#FDECEC',
//   },
//   availabilityText: {
//     fontSize: 10,
//     fontWeight: '800',
//   },
//   recipeButton: {
//     minHeight: 34,
//     borderRadius: 8,
//     borderWidth: 1,
//     borderColor: '#F2D5C2',
//     backgroundColor: '#FFF7F1',
//     paddingHorizontal: 8,
//     flexDirection: 'row',
//     alignItems: 'center',
//     justifyContent: 'center',
//     gap: 4,
//   },
//   recipeButtonText: {
//     fontSize: 10,
//     color: COLORS.orange,
//     fontWeight: '800',
//   },
//   iconButton: {
//     width: 34,
//     height: 34,
//     borderRadius: 8,
//     borderWidth: 1,
//     borderColor: COLORS.border,
//     alignItems: 'center',
//     justifyContent: 'center',
//     backgroundColor: '#FFFFFF',
//   },
//   deleteIconButton: {
//     borderColor: '#F4D5D3',
//     backgroundColor: '#FFF7F6',
//   },
//   newDishCard: {
//     minHeight: 165,
//     borderWidth: 1.5,
//     borderStyle: 'dashed',
//     borderColor: '#E7B99D',
//     borderRadius: 15,
//     backgroundColor: '#FFFAF6',
//     alignItems: 'center',
//     justifyContent: 'center',
//     padding: 22,
//   },
//   newDishIcon: {
//     width: 42,
//     height: 42,
//     borderRadius: 14,
//     backgroundColor: '#FCE8D9',
//     alignItems: 'center',
//     justifyContent: 'center',
//     marginBottom: 10,
//   },
//   newDishTitle: {
//     fontSize: 14,
//     fontWeight: '800',
//     color: COLORS.ink,
//   },
//   newDishDescription: {
//     marginTop: 6,
//     maxWidth: 280,
//     fontSize: 11,
//     lineHeight: 17,
//     color: COLORS.muted,
//     textAlign: 'center',
//   },
//   modalOverlay: {
//     flex: 1,
//     backgroundColor: 'rgba(20,16,12,0.58)',
//     justifyContent: 'center',
//     padding: 14,
//   },
//   modalCard: {
//     maxHeight: '92%',
//     backgroundColor: COLORS.background,
//     borderRadius: 18,
//     overflow: 'hidden',
//   },
//   modalHeader: {
//     flexDirection: 'row',
//     alignItems: 'flex-start',
//     justifyContent: 'space-between',
//     padding: 17,
//     backgroundColor: '#FFFFFF',
//     borderBottomWidth: 1,
//     borderBottomColor: COLORS.border,
//   },
//   modalHeaderText: {
//     flex: 1,
//     paddingRight: 10,
//   },
//   modalTitleRow: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     gap: 8,
//   },
//   modalTitle: {
//     flex: 1,
//     color: COLORS.ink,
//     fontSize: 16,
//     lineHeight: 22,
//     fontWeight: '800',
//   },
//   modalSubtitle: {
//     marginTop: 6,
//     color: COLORS.muted,
//     fontSize: 11,
//     lineHeight: 17,
//   },
//   modalSubtitleStrong: {
//     color: COLORS.ink,
//     fontWeight: '800',
//   },
//   modalCloseButton: {
//     width: 32,
//     height: 32,
//     borderRadius: 9,
//     alignItems: 'center',
//     justifyContent: 'center',
//     backgroundColor: '#F3F0EC',
//   },
//   modalScroll: {
//     flexGrow: 0,
//   },
//   modalBody: {
//     padding: 16,
//     paddingBottom: 22,
//   },
//   modalFooter: {
//     flexDirection: 'row',
//     justifyContent: 'flex-end',
//     gap: 9,
//     padding: 14,
//     backgroundColor: '#FFFFFF',
//     borderTopWidth: 1,
//     borderTopColor: COLORS.border,
//   },
//   errorBanner: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     gap: 8,
//     backgroundColor: '#FDE8E7',
//     borderRadius: 9,
//     padding: 11,
//     marginBottom: 14,
//   },
//   errorBannerText: {
//     flex: 1,
//     color: '#B91C1C',
//     fontSize: 12,
//     lineHeight: 17,
//   },
//   recipeSectionHeading: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     justifyContent: 'space-between',
//     marginBottom: 10,
//   },
//   formLabel: {
//     color: COLORS.ink,
//     fontSize: 12,
//     fontWeight: '800',
//     marginBottom: 7,
//   },
//   mutedSmall: {
//     color: COLORS.muted,
//     fontSize: 10,
//   },
//   emptyRecipe: {
//     alignItems: 'center',
//     justifyContent: 'center',
//     backgroundColor: '#FAF7F2',
//     borderWidth: 1,
//     borderStyle: 'dashed',
//     borderColor: '#DED7CF',
//     borderRadius: 11,
//     padding: 22,
//     marginBottom: 18,
//   },
//   emptyRecipeTitle: {
//     marginTop: 9,
//     color: COLORS.body,
//     fontSize: 12,
//     fontWeight: '700',
//     textAlign: 'center',
//   },
//   emptyRecipeDescription: {
//     marginTop: 5,
//     color: COLORS.muted,
//     fontSize: 11,
//     textAlign: 'center',
//   },
//   recipeList: {
//     gap: 9,
//     marginBottom: 18,
//   },
//   recipeItem: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     gap: 8,
//     padding: 11,
//     backgroundColor: '#FFFFFF',
//     borderWidth: 1,
//     borderColor: COLORS.border,
//     borderRadius: 11,
//   },
//   recipeItemInfo: {
//     flex: 1,
//     gap: 4,
//   },
//   recipeItemName: {
//     color: COLORS.ink,
//     fontSize: 12,
//     fontWeight: '800',
//   },
//   recipeItemUnit: {
//     color: COLORS.muted,
//     fontSize: 10,
//   },
//   stockPill: {
//     alignSelf: 'flex-start',
//     flexDirection: 'row',
//     alignItems: 'center',
//     gap: 4,
//     borderRadius: 20,
//     paddingHorizontal: 7,
//     paddingVertical: 4,
//   },
//   stockPillLow: {
//     backgroundColor: '#FDE8E7',
//   },
//   stockPillNormal: {
//     backgroundColor: '#E8F5E9',
//   },
//   stockPillText: {
//     fontSize: 9,
//     fontWeight: '700',
//   },
//   recipeQuantityArea: {
//     width: 78,
//     alignItems: 'center',
//     gap: 4,
//   },
//   recipeQuantityLabel: {
//     color: COLORS.muted,
//     fontSize: 9,
//     fontWeight: '700',
//   },
//   quantityInput: {
//     width: 72,
//     height: 35,
//     borderRadius: 7,
//     borderWidth: 1,
//     borderColor: COLORS.border,
//     backgroundColor: '#FFFFFF',
//     color: COLORS.ink,
//     fontSize: 12,
//     textAlign: 'center',
//     paddingHorizontal: 4,
//   },
//   removeIngredientButton: {
//     width: 30,
//     height: 34,
//     alignItems: 'center',
//     justifyContent: 'center',
//   },
//   addIngredientSection: {
//     padding: 12,
//     backgroundColor: '#FFFFFF',
//     borderWidth: 1,
//     borderColor: COLORS.border,
//     borderRadius: 11,
//     marginBottom: 14,
//   },
//   selectField: {
//     minHeight: 43,
//     borderWidth: 1,
//     borderColor: COLORS.border,
//     borderRadius: 8,
//     backgroundColor: '#FFFFFF',
//     paddingHorizontal: 10,
//     flexDirection: 'row',
//     alignItems: 'center',
//     justifyContent: 'space-between',
//     gap: 8,
//   },
//   selectFieldText: {
//     flex: 1,
//     color: COLORS.ink,
//     fontSize: 11,
//   },
//   placeholderText: {
//     color: COLORS.muted,
//   },
//   inventoryOptionList: {
//     marginTop: 7,
//     maxHeight: 150,
//     borderWidth: 1,
//     borderColor: COLORS.border,
//     borderRadius: 8,
//     overflow: 'hidden',
//   },
//   inventoryOption: {
//     minHeight: 43,
//     flexDirection: 'row',
//     alignItems: 'center',
//     justifyContent: 'space-between',
//     paddingHorizontal: 10,
//     paddingVertical: 7,
//     borderBottomWidth: 1,
//     borderBottomColor: '#F1EDE8',
//   },
//   inventoryOptionActive: {
//     backgroundColor: '#FFF5EE',
//   },
//   inventoryOptionText: {
//     flex: 1,
//   },
//   inventoryOptionName: {
//     color: COLORS.ink,
//     fontSize: 11,
//     fontWeight: '700',
//   },
//   inventoryOptionStock: {
//     color: COLORS.muted,
//     fontSize: 10,
//     marginTop: 2,
//   },
//   addIngredientRow: {
//     flexDirection: 'row',
//     gap: 8,
//     marginTop: 10,
//   },
//   quantityInputWrap: {
//     flex: 1,
//   },
//   addQuantityInput: {
//     height: 40,
//     borderWidth: 1,
//     borderColor: COLORS.border,
//     borderRadius: 8,
//     paddingHorizontal: 10,
//     color: COLORS.ink,
//     backgroundColor: '#FFFFFF',
//     fontSize: 12,
//   },
//   addIngredientButton: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     justifyContent: 'center',
//     gap: 5,
//     minWidth: 95,
//     paddingHorizontal: 12,
//     borderRadius: 8,
//     backgroundColor: COLORS.orange,
//   },
//   addIngredientButtonText: {
//     color: '#FFFFFF',
//     fontSize: 11,
//     fontWeight: '800',
//   },
//   automationNote: {
//     padding: 12,
//     borderRadius: 9,
//     backgroundColor: '#F2F0EC',
//     borderWidth: 1,
//     borderColor: '#E7E1D9',
//   },
//   automationTitle: {
//     color: COLORS.ink,
//     fontSize: 11,
//     fontWeight: '800',
//     marginBottom: 5,
//   },
//   automationDescription: {
//     color: COLORS.muted,
//     fontSize: 10,
//     lineHeight: 16,
//   },
//   formInput: {
//     minHeight: 43,
//     borderRadius: 9,
//     borderWidth: 1,
//     borderColor: COLORS.border,
//     backgroundColor: '#FFFFFF',
//     paddingHorizontal: 11,
//     color: COLORS.ink,
//     fontSize: 12,
//     marginBottom: 14,
//   },
//   categorySelectList: {
//     gap: 7,
//     marginBottom: 14,
//   },
//   formCategoryOption: {
//     minHeight: 39,
//     flexDirection: 'row',
//     alignItems: 'center',
//     justifyContent: 'space-between',
//     paddingHorizontal: 11,
//     borderRadius: 8,
//     borderWidth: 1,
//     borderColor: COLORS.border,
//     backgroundColor: '#FFFFFF',
//   },
//   formCategoryOptionActive: {
//     borderColor: COLORS.orange,
//     backgroundColor: '#FFF5EE',
//   },
//   formCategoryOptionText: {
//     color: COLORS.body,
//     fontSize: 11,
//     fontWeight: '600',
//   },
//   formCategoryOptionTextActive: {
//     color: COLORS.orange,
//     fontWeight: '800',
//   },
//   formTwoColumns: {
//     flexDirection: 'row',
//     gap: 10,
//   },
//   formColumn: {
//     flex: 1,
//   },
//   marginPreview: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     justifyContent: 'space-between',
//     padding: 12,
//     backgroundColor: '#F4F1EC',
//     borderRadius: 9,
//     marginBottom: 15,
//   },
//   marginPreviewLabel: {
//     color: COLORS.ink,
//     fontSize: 11,
//     fontWeight: '800',
//   },
//   marginPreviewHint: {
//     color: COLORS.muted,
//     fontSize: 10,
//     marginTop: 3,
//   },
//   marginPreviewValue: {
//     fontSize: 22,
//     fontWeight: '900',
//   },
//   configureRecipeButton: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     gap: 8,
//     padding: 12,
//     borderWidth: 1,
//     borderColor: '#EFCDB8',
//     backgroundColor: '#FFF7F1',
//     borderRadius: 9,
//     marginBottom: 15,
//   },
//   configureRecipeText: {
//     flex: 1,
//     color: COLORS.orange,
//     fontSize: 11,
//     fontWeight: '800',
//   },
//   formImagePreview: {
//     width: '100%',
//     height: 145,
//     borderRadius: 10,
//     marginTop: -5,
//     marginBottom: 14,
//     backgroundColor: '#EAE4DB',
//   },
//   descriptionInput: {
//     minHeight: 90,
//     paddingTop: 11,
//   },
//   switchRow: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     justifyContent: 'space-between',
//     paddingVertical: 12,
//     borderTopWidth: 1,
//     borderTopColor: COLORS.border,
//   },
//   switchTextWrap: {
//     flex: 1,
//     paddingRight: 10,
//   },
//   switchTitle: {
//     color: COLORS.ink,
//     fontSize: 12,
//     fontWeight: '800',
//   },
//   switchDescription: {
//     marginTop: 3,
//     color: COLORS.muted,
//     fontSize: 10,
//     lineHeight: 15,
//   },
//   primaryButton: {
//     minWidth: 115,
//     minHeight: 41,
//     alignItems: 'center',
//     justifyContent: 'center',
//     backgroundColor: COLORS.orange,
//     borderRadius: 9,
//     paddingHorizontal: 15,
//   },
//   primaryButtonText: {
//     color: '#FFFFFF',
//     fontSize: 11,
//     fontWeight: '800',
//   },
//   secondaryButton: {
//     minWidth: 85,
//     minHeight: 41,
//     alignItems: 'center',
//     justifyContent: 'center',
//     backgroundColor: '#F1EEE9',
//     borderRadius: 9,
//     paddingHorizontal: 14,
//   },
//   secondaryButtonText: {
//     color: COLORS.body,
//     fontSize: 11,
//     fontWeight: '700',
//   },
//   disabledButton: {
//     opacity: 0.55,
//   },
//   confirmCard: {
//     backgroundColor: '#FFFFFF',
//     borderRadius: 17,
//     padding: 18,
//   },
//   confirmHeader: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     justifyContent: 'space-between',
//   },
//   confirmIcon: {
//     width: 42,
//     height: 42,
//     borderRadius: 12,
//     backgroundColor: '#FDE8E7',
//     alignItems: 'center',
//     justifyContent: 'center',
//   },
//   confirmTitle: {
//     marginTop: 14,
//     color: COLORS.red,
//     fontSize: 17,
//     fontWeight: '800',
//   },
//   confirmDescription: {
//     marginTop: 9,
//     color: COLORS.body,
//     fontSize: 12,
//     lineHeight: 19,
//   },
//   confirmWarning: {
//     marginTop: 8,
//     color: COLORS.muted,
//     fontSize: 11,
//     lineHeight: 17,
//   },
//   deleteConfirmButton: {
//     minWidth: 115,
//     minHeight: 41,
//     alignItems: 'center',
//     justifyContent: 'center',
//     backgroundColor: COLORS.red,
//     borderRadius: 9,
//     paddingHorizontal: 14,
//   },
//   toast: {
//     position: 'absolute',
//     left: 16,
//     right: 16,
//     bottom: 22,
//     minHeight: 50,
//     flexDirection: 'row',
//     alignItems: 'center',
//     gap: 9,
//     paddingHorizontal: 13,
//     paddingVertical: 10,
//     borderRadius: 12,
//     backgroundColor: '#FFFFFF',
//     borderWidth: 1,
//     borderColor: COLORS.border,
//     elevation: 6,
//   },
//   toastSuccess: {
//     borderLeftWidth: 4,
//     borderLeftColor: COLORS.green,
//   },
//   toastError: {
//     borderLeftWidth: 4,
//     borderLeftColor: COLORS.red,
//   },
//   toastText: {
//     flex: 1,
//     color: COLORS.ink,
//     fontSize: 12,
//     fontWeight: '600',
//   },
// })
import React, { useEffect, useMemo, useState } from 'react'
import {
  ActivityIndicator,
  Image,
  ImageBackground,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
  useWindowDimensions,
} from 'react-native'
import {
  AlertCircle,
  AlertTriangle,
  ChefHat,
  CheckCircle2,
  ChevronDown,
  Eye,
  EyeOff,
  Edit2,
  Filter,
  Package,
  Plus,
  Percent,
  RefreshCw,
  Search,
  Sparkles,
  Trash2,
  Utensils,
  X,
} from 'lucide-react-native'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

import { useManagerLocale } from '@/contexts/ManagerLocaleContext'
import ManagerLayout from '@/components/manager/ManagerLayout'
import { menuService } from '@/services/modules/menuService'
import {
  inventoryService,
  type InventoryItem,
} from '@/services/modules/inventoryService'
import type {
  CreateMenuItemPayload,
  MenuCategory,
  MenuItem,
} from '@/types/menu.types'

const FALLBACK_IMAGE =
  'https://images.unsplash.com/photo-1546833999-b9f581a1996d?w=900&q=80'

const COLORS = {
  page: '#FFFFFF',
  card: '#FFFFFF',
  soft: '#F8FAFC',
  ink: '#172033',
  body: '#475467',
  muted: '#667085',
  border: '#E5E7EB',
  orange: '#EA580C',
  orangeSoft: '#FFF7ED',
  green: '#15803D',
  greenSoft: '#F0FDF4',
  amber: '#B45309',
  amberSoft: '#FFFBEB',
  red: '#DC2626',
  redSoft: '#FEF2F2',
}

type StatusFilter =
  | 'ALL'
  | 'AVAILABLE'
  | 'UNAVAILABLE'
  | 'LOW_STOCK'
  | 'RECOMMENDED'

type ToastState = {
  type: 'success' | 'error'
  message: string
} | null

type RecipeDraftItem = {
  inventoryItemId: string
  itemName: string
  unit: string
  currentStock: number
  minAlertThreshold: number
  quantityRequired: number
}

const formatMoney = (value: number) => `$${value.toFixed(2)}`

const getMargin = (item: MenuItem) => {
  const price = Number(item.price) || 0
  const cost = Number(item.costPrice) || 0

  if (typeof item.margin === 'number') return item.margin
  if (price <= 0) return 0

  return Math.round(((price - cost) / price) * 100)
}

export default function MenuManagementScreen() {
  const { t } = useManagerLocale()
  const queryClient = useQueryClient()
  const { width } = useWindowDimensions()
  const isCompact = width < 680

  const [search, setSearch] = useState('')
  const [selectedCategory, setSelectedCategory] = useState('ALL')
  const [selectedStatus, setSelectedStatus] = useState<StatusFilter>('ALL')

  const [isFormModalOpen, setIsFormModalOpen] = useState(false)
  const [editingItem, setEditingItem] = useState<MenuItem | null>(null)
  const [deletingItem, setDeletingItem] = useState<MenuItem | null>(null)

  const [formName, setFormName] = useState('')
  const [formCategoryId, setFormCategoryId] = useState('')
  const [formPrice, setFormPrice] = useState('0')
  const [formCostPrice, setFormCostPrice] = useState('0')
  const [formImageUrl, setFormImageUrl] = useState('')
  const [formDescription, setFormDescription] = useState('')
  const [formIsAvailable, setFormIsAvailable] = useState(true)
  const [formIsRecommendable, setFormIsRecommendable] = useState(false)
  const [formError, setFormError] = useState('')

  const [recipeModalItem, setRecipeModalItem] = useState<MenuItem | null>(null)
  const [recipeDraft, setRecipeDraft] = useState<RecipeDraftItem[]>([])
  const [newIngredientId, setNewIngredientId] = useState('')
  const [newIngredientQuantity, setNewIngredientQuantity] = useState('1')
  const [recipeError, setRecipeError] = useState('')

  const [toast, setToast] = useState<ToastState>(null)

  useEffect(() => {
    if (!toast) return
    const timer = setTimeout(() => setToast(null), 3000)
    return () => clearTimeout(timer)
  }, [toast])

  const dishesQuery = useQuery({
    queryKey: ['menu-items'],
    queryFn: menuService.getAll,
  })

  const categoriesQuery = useQuery({
    queryKey: ['categories'],
    queryFn: menuService.getCategories,
  })

  const inventoryQuery = useQuery({
    queryKey: ['inventory'],
    queryFn: inventoryService.getAll,
  })

  const dishes = dishesQuery.data ?? []
  const categories = categoriesQuery.data ?? []
  const inventory: InventoryItem[] = Array.isArray(inventoryQuery.data)
    ? inventoryQuery.data
    : []

  const closeFormModal = () => {
    setIsFormModalOpen(false)
    setEditingItem(null)
    setFormName('')
    setFormCategoryId('')
    setFormPrice('0')
    setFormCostPrice('0')
    setFormImageUrl('')
    setFormDescription('')
    setFormIsAvailable(true)
    setFormIsRecommendable(false)
    setFormError('')
  }

  const createMutation = useMutation({
    mutationFn: (payload: CreateMenuItemPayload) => menuService.create(payload),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['menu-items'] })
      setToast({ type: 'success', message: t('Đã thêm món ăn thành công.', 'Menu item created successfully.') })
      closeFormModal()
    },
    onError: () => setFormError(t('Không thể tạo món ăn. Vui lòng kiểm tra lại dữ liệu.', 'Could not create menu item. Please check the information.')),
  })

  const updateMutation = useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: Partial<CreateMenuItemPayload> }) =>
      menuService.update(id, payload),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['menu-items'] })
      setToast({ type: 'success', message: t('Đã cập nhật món ăn.', 'Menu item updated successfully.') })
      closeFormModal()
    },
    onError: () => setFormError(t('Không thể cập nhật món ăn. Vui lòng thử lại.', 'Could not update menu item. Please try again.')),
  })

  const deleteMutation = useMutation({
    mutationFn: (id: string) => menuService.delete(id),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['menu-items'] })
      setDeletingItem(null)
      setToast({ type: 'success', message: t('Đã xóa món khỏi thực đơn.', 'Menu item deleted.') })
    },
    onError: () => setToast({ type: 'error', message: t('Không thể xóa món ăn.', 'Could not delete menu item.') }),
  })

  const toggleAvailabilityMutation = useMutation({
    mutationFn: ({ id, isAvailable }: { id: string; isAvailable: boolean }) =>
      menuService.toggleAvailability(id, isAvailable),
    onSuccess: async (_, variables) => {
      await queryClient.invalidateQueries({ queryKey: ['menu-items'] })
      setToast({
        type: 'success',
        message: variables.isAvailable
          ? t('Đã mở bán món ăn.', 'Item is now available.')
          : t('Đã chuyển món sang hết hàng.', 'Item is now unavailable.'),
      })
    },
    onError: async () => {
      await queryClient.invalidateQueries({ queryKey: ['menu-items'] })
      setToast({ type: 'error', message: t('Không thể thay đổi trạng thái món ăn.', 'Could not update item availability.') })
    },
  })

  const updateRecipesMutation = useMutation({
    mutationFn: ({ id, recipes }: {
      id: string
      recipes: { inventoryItemId: string; quantityRequired: number }[]
    }) => menuService.updateRecipes(id, recipes),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['menu-items'] })
      await queryClient.invalidateQueries({ queryKey: ['inventory'] })
      setRecipeModalItem(null)
      setRecipeDraft([])
      setRecipeError('')
      setToast({ type: 'success', message: t('Đã lưu công thức định lượng.', 'Recipe saved successfully.') })
    },
    onError: () => setRecipeError(t('Không thể lưu công thức. Vui lòng thử lại.', 'Could not save recipe. Please try again.')),
  })

  const filteredDishes = useMemo(() => {
    const keyword = search.trim().toLowerCase()

    return dishes.filter((dish) => {
      const matchesSearch =
        !keyword ||
        dish.name.toLowerCase().includes(keyword) ||
        (dish.description ?? '').toLowerCase().includes(keyword) ||
        (dish.category?.name ?? '').toLowerCase().includes(keyword)

      const matchesCategory =
        selectedCategory === 'ALL' || dish.categoryId === selectedCategory

      let matchesStatus = true
      if (selectedStatus === 'AVAILABLE') matchesStatus = dish.isAvailable
      if (selectedStatus === 'UNAVAILABLE') matchesStatus = !dish.isAvailable
      if (selectedStatus === 'LOW_STOCK') matchesStatus = Boolean(dish.isLowStock)
      if (selectedStatus === 'RECOMMENDED') matchesStatus = Boolean(dish.isRecommendable)

      return matchesSearch && matchesCategory && matchesStatus
    })
  }, [dishes, search, selectedCategory, selectedStatus])

  const availableCount = dishes.filter((item) => item.isAvailable).length
  const lowStockCount = dishes.filter((item) => item.isLowStock).length
  const recommendedCount = dishes.filter((item) => item.isRecommendable).length
  const averageMargin = dishes.length
    ? Math.round(dishes.reduce((total, item) => total + getMargin(item), 0) / dishes.length)
    : 0

  const lowestMarginDishes = useMemo(
    () => [...dishes].sort((a, b) => getMargin(a) - getMargin(b)).slice(0, 4),
    [dishes]
  )

  const liveFormMargin = useMemo(() => {
    const price = Number(formPrice) || 0
    const cost = Number(formCostPrice) || 0
    return price > 0 ? Math.round(((price - cost) / price) * 100) : 0
  }, [formPrice, formCostPrice])

  const availableInventoryOptions = inventory.filter(
    (item) => !recipeDraft.some((recipe) => recipe.inventoryItemId === item.id)
  )

  const openCreateModal = () => {
    setEditingItem(null)
    setFormName('')
    setFormCategoryId('')
    setFormPrice('0')
    setFormCostPrice('0')
    setFormImageUrl('')
    setFormDescription('')
    setFormIsAvailable(true)
    setFormIsRecommendable(false)
    setFormError('')
    setIsFormModalOpen(true)
  }

  const openEditModal = (item: MenuItem) => {
    setEditingItem(item)
    setFormName(item.name)
    setFormCategoryId(item.categoryId)
    setFormPrice(String(item.price ?? 0))
    setFormCostPrice(String(item.costPrice ?? 0))
    setFormImageUrl(item.imageUrl ?? '')
    setFormDescription(item.description ?? '')
    setFormIsAvailable(item.isAvailable)
    setFormIsRecommendable(Boolean(item.isRecommendable))
    setFormError('')
    setIsFormModalOpen(true)
  }

  const handleSubmitForm = () => {
    const name = formName.trim()
    const price = Number(formPrice)
    const costPrice = Number(formCostPrice)

    if (!name) return setFormError(t('Vui lòng nhập tên món ăn.', 'Please enter a dish name.'))
    if (!formCategoryId) return setFormError(t('Vui lòng chọn danh mục.', 'Please select a category.'))
    if (!Number.isFinite(price) || price < 0) return setFormError(t('Giá bán không hợp lệ.', 'Invalid selling price.'))
    if (!Number.isFinite(costPrice) || costPrice < 0) return setFormError(t('Giá vốn không hợp lệ.', 'Invalid cost price.'))

    const payload: CreateMenuItemPayload = {
      name,
      categoryId: formCategoryId,
      price,
      costPrice,
      imageUrl: formImageUrl.trim() || undefined,
      description: formDescription.trim() || undefined,
      isAvailable: formIsAvailable,
      isRecommendable: formIsRecommendable,
    }

    setFormError('')
    if (editingItem) updateMutation.mutate({ id: editingItem.id, payload })
    else createMutation.mutate(payload)
  }

  const openRecipeModal = (item: MenuItem) => {
    setRecipeModalItem(item)
    setRecipeError('')
    setNewIngredientId('')
    setNewIngredientQuantity('1')
    setRecipeDraft((item.recipes ?? []).map((recipe) => ({
      inventoryItemId: recipe.inventoryItemId,
      itemName: recipe.itemName,
      unit: recipe.unit,
      currentStock: Number(recipe.currentStock) || 0,
      minAlertThreshold: Number(recipe.minAlertThreshold) || 0,
      quantityRequired: Number(recipe.quantityRequired) || 0,
    })))
  }

  const closeRecipeModal = () => {
    setRecipeModalItem(null)
    setRecipeDraft([])
    setRecipeError('')
    setNewIngredientId('')
    setNewIngredientQuantity('1')
  }

  const handleAddIngredientToDraft = () => {
    if (!newIngredientId) {
      setRecipeError(t('Vui lòng chọn nguyên liệu từ kho.', 'Please select an inventory item.'))
      return
    }

    const quantity = Number(newIngredientQuantity)
    if (!Number.isFinite(quantity) || quantity <= 0) {
      setRecipeError(t('Định lượng phải lớn hơn 0.', 'Quantity must be greater than zero.'))
      return
    }

    const selected = inventory.find((item) => item.id === newIngredientId)
    if (!selected) {
      setRecipeError(t('Không tìm thấy nguyên liệu trong kho.', 'Inventory item not found.'))
      return
    }

    setRecipeDraft((current) => [...current, {
      inventoryItemId: selected.id,
      itemName: selected.name || selected.itemName,
      unit: selected.unit,
      currentStock: Number(selected.currentStock) || 0,
      minAlertThreshold: Number(selected.minAlertThreshold ?? selected.minStockLevel) || 0,
      quantityRequired: quantity,
    }])
    setNewIngredientId('')
    setNewIngredientQuantity('1')
    setRecipeError('')
  }

  const handleSaveRecipes = () => {
    if (!recipeModalItem) return
    if (recipeDraft.some((item) => !Number.isFinite(item.quantityRequired) || item.quantityRequired <= 0)) {
      setRecipeError(t('Mỗi nguyên liệu phải có định lượng lớn hơn 0.', 'Every ingredient must have a quantity greater than zero.'))
      return
    }

    updateRecipesMutation.mutate({
      id: recipeModalItem.id,
      recipes: recipeDraft.map((item) => ({
        inventoryItemId: item.inventoryItemId,
        quantityRequired: item.quantityRequired,
      })),
    })
  }

  const handleToggleAvailability = (item: MenuItem) => {
    toggleAvailabilityMutation.mutate({ id: item.id, isAvailable: !item.isAvailable })
  }

  const refreshAll = () => {
    dishesQuery.refetch()
    categoriesQuery.refetch()
    inventoryQuery.refetch()
  }

  const renderStatusChip = (label: string, value: StatusFilter) => {
    const active = selectedStatus === value
    return (
      <Pressable key={value} onPress={() => setSelectedStatus(value)} style={[styles.statusChip, active && styles.statusChipActive]}>
        <Text style={[styles.statusChipText, active && styles.statusChipTextActive]}>{label}</Text>
      </Pressable>
    )
  }

  const marginColor = (margin: number) =>
    margin >= 65 ? COLORS.green : margin >= 50 ? COLORS.amber : COLORS.red

  return (
    <ManagerLayout
      activeKey="menu"
      title={t('Thực đơn & Món ăn', 'Menu Management')}
      subtitle={t('Quản lý thực đơn nhà hàng', 'Restaurant menu administration')}
    >
      <View style={styles.screen}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[styles.content, isCompact && styles.contentCompact]}
      >
        <View style={[styles.headingRow, isCompact && styles.headingRowCompact]}>
          <View style={styles.headingTextWrap}>
            <Text style={styles.eyebrow}>{t('QUẢN LÝ NHÀ HÀNG', 'RESTAURANT MANAGEMENT')}</Text>
            <Text style={styles.pageTitle}>{t('Thực đơn & Món ăn', 'Menu Management')}</Text>
            <Text style={styles.pageSubtitle}>
              {t(
                'Quản lý món ăn, giá bán, lợi nhuận và định lượng nguyên liệu.',
                'Manage dishes, pricing, margins and ingredient recipes.'
              )}
            </Text>
          </View>
          <Pressable style={styles.refreshButton} onPress={refreshAll} accessibilityLabel="Refresh menu">
            <RefreshCw size={18} color={COLORS.ink} />
          </Pressable>
        </View>

        <View style={styles.kpiGrid}>
          <KpiCard icon={<Utensils size={18} color={COLORS.orange} />} label={t('Tổng số món', 'Total dishes')} value={String(dishes.length)} detail={t('Trong thực đơn', 'In menu')} />
          <KpiCard icon={<Eye size={18} color={COLORS.green} />} label={t('Đang phục vụ', 'Available')} value={String(availableCount)} detail={t('Có thể đặt món', 'Ready to order')} />
          <KpiCard icon={<AlertTriangle size={18} color={COLORS.amber} />} label={t('Cảnh báo kho', 'Low stock')} value={String(lowStockCount)} detail={t('Món có nguyên liệu thấp', 'Items with low stock')} />
          <KpiCard icon={<Percent size={18} color="#2563EB" />} label={t('Biên lợi nhuận TB', 'Average margin')} value={`${averageMargin}%`} detail={t('Trên toàn bộ thực đơn', 'Across all dishes')} />
        </View>

        <View style={styles.recommendedStrip}>
          <View style={styles.recommendedIcon}><Sparkles size={18} color={COLORS.orange} /></View>
          <View style={styles.flexOne}>
            <Text style={styles.recommendedTitle}>{t('Món được đề xuất', 'Recommended dishes')}</Text>
            <Text style={styles.recommendedDescription}>
              {t(
                `${recommendedCount} món đang được đánh dấu nổi bật trong thực đơn.`,
                `${recommendedCount} dishes are currently featured in the menu.`
              )}
            </Text>
          </View>
          <Text style={styles.recommendedCount}>{recommendedCount}</Text>
        </View>

        <View style={styles.sectionCard}>
          <View style={[styles.sectionHeadingRow, isCompact && styles.sectionHeadingCompact]}>
            <View style={styles.sectionTitleWrap}>
              <Filter size={17} color={COLORS.ink} />
              <Text style={styles.sectionTitle}>{t('Danh sách thực đơn', 'Menu items')}</Text>
            </View>
            <Pressable style={styles.addButton} onPress={openCreateModal}>
              <Plus size={17} color="#FFFFFF" />
              <Text style={styles.addButtonText}>{t('Thêm món', 'Add item')}</Text>
            </Pressable>
          </View>

          <View style={styles.searchBox}>
            <Search size={18} color={COLORS.muted} />
            <TextInput
              value={search}
              onChangeText={setSearch}
              placeholder={t('Tìm tên món, mô tả...', 'Search dishes, descriptions...')}
              placeholderTextColor="#98A2B3"
              style={styles.searchInput}
              returnKeyType="search"
            />
            {!!search && <Pressable onPress={() => setSearch('')}><X size={17} color={COLORS.muted} /></Pressable>}
          </View>

          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.horizontalChips}>
            <Pressable onPress={() => setSelectedCategory('ALL')} style={[styles.categoryChip, selectedCategory === 'ALL' && styles.categoryChipActive]}>
              <Text style={[styles.categoryChipText, selectedCategory === 'ALL' && styles.categoryChipTextActive]}>
                {t('Tất cả', 'All')} ({dishes.length})
              </Text>
            </Pressable>
            {categories.map((category: MenuCategory) => {
              const count = dishes.filter((dish) => dish.categoryId === category.id).length
              const active = selectedCategory === category.id
              return (
                <Pressable key={category.id} onPress={() => setSelectedCategory(category.id)} style={[styles.categoryChip, active && styles.categoryChipActive]}>
                  <Text style={[styles.categoryChipText, active && styles.categoryChipTextActive]}>{category.name} ({count})</Text>
                </Pressable>
              )
            })}
          </ScrollView>

          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.horizontalChips}>
            {renderStatusChip(t('Tất cả trạng thái', 'All status'), 'ALL')}
            {renderStatusChip(t('Còn món', 'Available'), 'AVAILABLE')}
            {renderStatusChip(t('Hết món', 'Unavailable'), 'UNAVAILABLE')}
            {renderStatusChip(t('Kho thấp', 'Low stock'), 'LOW_STOCK')}
            {renderStatusChip(t('Đề xuất', 'Recommended'), 'RECOMMENDED')}
          </ScrollView>
        </View>

        {lowestMarginDishes.length > 0 && (
          <View style={styles.insightCard}>
            <View style={styles.insightHeader}>
              <View style={styles.insightIcon}><AlertTriangle size={17} color={COLORS.amber} /></View>
              <View style={styles.flexOne}>
                <Text style={styles.insightTitle}>{t('Theo dõi biên lợi nhuận', 'Margin watchlist')}</Text>
                <Text style={styles.insightSubtitle}>{t('Các món có biên lợi nhuận thấp nhất.', 'Dishes with the lowest gross margins.')}</Text>
              </View>
            </View>
            {lowestMarginDishes.map((item) => {
              const margin = getMargin(item)
              return (
                <View key={item.id} style={styles.marginRow}>
                  <Text style={styles.marginDishName} numberOfLines={1}>{item.name}</Text>
                  <View style={styles.marginValueWrap}>
                    <View style={styles.marginTrack}>
                      <View style={[styles.marginFill, { width: `${Math.min(100, Math.max(0, margin))}%`, backgroundColor: marginColor(margin) }]} />
                    </View>
                    <Text style={[styles.marginValue, { color: marginColor(margin) }]}>{margin}%</Text>
                  </View>
                </View>
              )
            })}
          </View>
        )}

        {dishesQuery.isLoading ? (
          <StatePanel icon={<ActivityIndicator size="large" color={COLORS.orange} />} title={t('Đang tải thực đơn...', 'Loading menu...')} />
        ) : dishesQuery.isError ? (
          <StatePanel
            icon={<AlertCircle size={30} color={COLORS.red} />}
            title={t('Lỗi tải dữ liệu thực đơn.', 'Failed to load menu items.')}
            description={t('Vui lòng thử lại.', 'Please try again.')}
            action={<Pressable style={styles.retryButton} onPress={() => dishesQuery.refetch()}><RefreshCw size={15} color="#FFFFFF" /><Text style={styles.retryButtonText}>{t('Thử lại', 'Retry')}</Text></Pressable>}
          />
        ) : filteredDishes.length === 0 ? (
          <StatePanel
            icon={<Utensils size={30} color="#98A2B3" />}
            title={t('Không tìm thấy món ăn nào', 'No dishes found')}
            description={t('Hãy thử thay đổi từ khóa hoặc bộ lọc.', 'Try changing your search keyword or filters.')}
          />
        ) : (
          <View style={[styles.dishGrid, !isCompact && styles.dishGridWide]}>
            {filteredDishes.map((dish) => {
              const price = Number(dish.price) || 0
              const cost = Number(dish.costPrice) || 0
              const margin = getMargin(dish)
              const recipeCount = dish.recipes?.length ?? 0
              return (
                <View key={dish.id} style={[styles.dishCard, !dish.isAvailable && styles.dishCardUnavailable, !isCompact && styles.dishCardWide]}>
                  <ImageBackground
                    source={{ uri: dish.imageUrl || FALLBACK_IMAGE }}
                    style={styles.dishImage}
                    imageStyle={styles.dishImageRadius}
                    resizeMode="cover"
                  >
                    <View style={styles.imageTopRow}>
                      <View style={styles.badgeGroup}>
                        {!!dish.category?.name && <View style={styles.categoryBadge}><Text style={styles.badgeText}>{dish.category.name}</Text></View>}
                        {dish.isRecommendable && <View style={styles.recommendBadge}><Sparkles size={11} color="#FFFFFF" /><Text style={styles.badgeText}>{t('Đề xuất', 'Recommended')}</Text></View>}
                      </View>
                    </View>
                    <View style={styles.imageBottomRow}>
                      {dish.isLowStock && <View style={styles.lowStockBadge}><AlertTriangle size={11} color="#FFFFFF" /><Text style={styles.badgeText}>{t('Kho thấp', 'Low stock')}</Text></View>}
                      {!dish.isAvailable && <View style={styles.unavailableBadge}><Text style={styles.badgeText}>{t('Tạm hết', 'Out of stock')}</Text></View>}
                    </View>
                  </ImageBackground>

                  <View style={styles.dishBody}>
                    <View style={styles.dishTitleRow}>
                      <Text style={styles.dishName} numberOfLines={2}>{dish.name}</Text>
                      <Text style={styles.dishPrice}>{formatMoney(price)}</Text>
                    </View>
                    <Text style={styles.dishDescription} numberOfLines={2}>
                      {dish.description || t('Chưa có mô tả chi tiết cho món ăn này.', 'No description available for this dish.')}
                    </Text>
                    <View style={styles.financialRow}>
                      <Text style={styles.costText}>{t('VỐN', 'COST')}: {formatMoney(cost)}</Text>
                      <Text style={[styles.marginText, { color: marginColor(margin) }]}>MARGIN: {margin}%</Text>
                    </View>
                    <View style={styles.costTrack}><View style={[styles.costFill, { width: `${Math.min(100, Math.max(5, margin))}%`, backgroundColor: marginColor(margin) }]} /></View>

                    <View style={styles.dishActions}>
                      <Pressable
                        disabled={toggleAvailabilityMutation.isPending}
                        onPress={() => handleToggleAvailability(dish)}
                        style={[styles.availabilityButton, dish.isAvailable ? styles.availabilityActive : styles.availabilityInactive]}
                      >
                        {dish.isAvailable ? <Eye size={13} color={COLORS.green} /> : <EyeOff size={13} color={COLORS.red} />}
                        <Text style={[styles.availabilityText, { color: dish.isAvailable ? COLORS.green : COLORS.red }]}>
                          {dish.isAvailable ? t('Còn món', 'In stock') : t('Hết món', 'Out of stock')}
                        </Text>
                      </Pressable>
                      <Pressable style={styles.recipeButton} onPress={() => openRecipeModal(dish)}>
                        <ChefHat size={14} color={COLORS.orange} />
                        <Text style={styles.recipeButtonText}>{recipeCount} {t('NL', 'ing.')}</Text>
                      </Pressable>
                      <Pressable style={styles.iconButton} onPress={() => openEditModal(dish)}><Edit2 size={15} color={COLORS.ink} /></Pressable>
                      <Pressable style={[styles.iconButton, styles.deleteIconButton]} onPress={() => setDeletingItem(dish)}><Trash2 size={15} color={COLORS.red} /></Pressable>
                    </View>
                  </View>
                </View>
              )
            })}
          </View>
        )}

        <Pressable style={styles.newDishCard} onPress={openCreateModal}>
          <View style={styles.newDishIcon}><Plus size={22} color={COLORS.orange} /></View>
          <Text style={styles.newDishTitle}>{t('Thêm Món Ăn Mới', 'Add New Menu Item')}</Text>
          <Text style={styles.newDishDescription}>
            {t(
              'Thiết lập giá bán, giá vốn và đồng bộ món ăn tới các thiết bị phục vụ.',
              'Set selling price, cost price and publish the item to service terminals.'
            )}
          </Text>
        </Pressable>
      </ScrollView>

      {/* Recipe / BOM modal */}
      <Modal visible={Boolean(recipeModalItem)} transparent animationType="slide" onRequestClose={closeRecipeModal}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <ModalHeader
              icon={<ChefHat size={20} color={COLORS.orange} />}
              title={t('Công thức & Định lượng (BOM)', 'Recipe & Bill of Materials')}
              subtitle={<>{t('Món:', 'Dish:')} <Text style={styles.strongText}>{recipeModalItem?.name}</Text>{'  •  '}{t('Giá bán:', 'Price:')} {formatMoney(Number(recipeModalItem?.price) || 0)}</>}
              onClose={closeRecipeModal}
            />
            <ScrollView style={styles.modalScroll} contentContainerStyle={styles.modalBody} keyboardShouldPersistTaps="handled">
              {!!recipeError && <ErrorBanner message={recipeError} />}
              <View style={styles.recipeSectionHeading}>
                <Text style={styles.formLabel}>{t('Nguyên liệu cho một phần ăn', 'Ingredients for one serving')}</Text>
                <Text style={styles.mutedSmall}>{recipeDraft.length} {t('loại nguyên liệu', 'ingredients')}</Text>
              </View>

              {recipeDraft.length === 0 ? (
                <View style={styles.emptyRecipe}>
                  <Package size={27} color="#98A2B3" />
                  <Text style={styles.emptyRecipeTitle}>{t('Món này chưa có công thức định lượng.', 'No ingredients defined for this dish yet.')}</Text>
                  <Text style={styles.emptyRecipeDescription}>{t('Chọn nguyên liệu từ kho bên dưới để bắt đầu.', 'Select an inventory item below to get started.')}</Text>
                </View>
              ) : (
                <View style={styles.recipeList}>
                  {recipeDraft.map((item) => {
                    const isStockLow = item.currentStock <= item.minAlertThreshold
                    return (
                      <View key={item.inventoryItemId} style={styles.recipeItem}>
                        <View style={styles.recipeItemInfo}>
                          <Text style={styles.recipeItemName}>{item.itemName}</Text>
                          <Text style={styles.recipeItemUnit}>{t('Đơn vị', 'Unit')}: {item.unit}</Text>
                          <View style={[styles.stockPill, isStockLow ? styles.stockPillLow : styles.stockPillNormal]}>
                            {isStockLow && <AlertTriangle size={11} color={COLORS.red} />}
                            <Text style={[styles.stockPillText, { color: isStockLow ? COLORS.red : COLORS.green }]}>{t('Tồn kho:', 'Stock:')} {item.currentStock} {item.unit}</Text>
                          </View>
                        </View>
                        <View style={styles.recipeQuantityArea}>
                          <Text style={styles.recipeQuantityLabel}>{t('Định lượng', 'Quantity')}</Text>
                          <TextInput
                            value={String(item.quantityRequired)}
                            onChangeText={(value) => setRecipeDraft((current) => current.map((row) => row.inventoryItemId === item.inventoryItemId ? { ...row, quantityRequired: value === '' ? 0 : Number(value) || 0 } : row))}
                            keyboardType="decimal-pad"
                            style={styles.quantityInput}
                          />
                          <Text style={styles.recipeItemUnit}>{item.unit}</Text>
                        </View>
                        <Pressable style={styles.removeIngredientButton} onPress={() => setRecipeDraft((current) => current.filter((row) => row.inventoryItemId !== item.inventoryItemId))}>
                          <Trash2 size={16} color={COLORS.red} />
                        </Pressable>
                      </View>
                    )
                  })}
                </View>
              )}

              <View style={styles.addIngredientSection}>
                <Text style={styles.formLabel}>{t('+ Thêm nguyên liệu từ kho', '+ Add ingredient from inventory')}</Text>
                <Pressable
                  style={styles.selectField}
                  onPress={() => {
                    if (!availableInventoryOptions.length) {
                      setRecipeError(t('Không còn nguyên liệu mới để thêm.', 'No additional inventory items available.'))
                      return
                    }
                    const currentIndex = availableInventoryOptions.findIndex((item) => item.id === newIngredientId)
                    setNewIngredientId(availableInventoryOptions[(currentIndex + 1) % availableInventoryOptions.length].id)
                    setRecipeError('')
                  }}
                >
                  <Text style={[styles.selectFieldText, !newIngredientId && styles.placeholderText]} numberOfLines={2}>
                    {newIngredientId
                      ? (() => {
                          const selected = availableInventoryOptions.find((item) => item.id === newIngredientId)
                          return selected ? `${selected.name || selected.itemName} (${selected.currentStock} ${selected.unit})` : t('Chọn nguyên liệu', 'Select ingredient')
                        })()
                      : t(`Chọn nguyên liệu (${availableInventoryOptions.length} có sẵn)`, `Select ingredient (${availableInventoryOptions.length} available)`)}
                  </Text>
                  <ChevronDown size={18} color={COLORS.muted} />
                </Pressable>

                {!!availableInventoryOptions.length && (
                  <View style={styles.inventoryOptionList}>
                    {availableInventoryOptions.map((item) => (
                      <Pressable key={item.id} onPress={() => { setNewIngredientId(item.id); setRecipeError('') }} style={[styles.inventoryOption, newIngredientId === item.id && styles.inventoryOptionActive]}>
                        <View style={styles.flexOne}>
                          <Text style={styles.inventoryOptionName}>{item.name || item.itemName}</Text>
                          <Text style={styles.inventoryOptionStock}>{t('Tồn kho:', 'Stock:')} {item.currentStock} {item.unit}</Text>
                        </View>
                        {newIngredientId === item.id && <CheckCircle2 size={17} color={COLORS.orange} />}
                      </Pressable>
                    ))}
                  </View>
                )}

                <View style={styles.addIngredientRow}>
                  <TextInput value={newIngredientQuantity} onChangeText={setNewIngredientQuantity} keyboardType="decimal-pad" placeholder={t('Số lượng', 'Quantity')} placeholderTextColor="#98A2B3" style={styles.addQuantityInput} />
                  <Pressable style={styles.addIngredientButton} onPress={handleAddIngredientToDraft}>
                    <Plus size={16} color="#FFFFFF" />
                    <Text style={styles.addIngredientButtonText}>{t('Thêm vào', 'Add')}</Text>
                  </Pressable>
                </View>
              </View>

              <View style={styles.automationNote}>
                <Text style={styles.automationTitle}>{t('Cơ chế tự động', 'Automation rule')}</Text>
                <Text style={styles.automationDescription}>
                  {t(
                    'Khi món được bếp xác nhận, hệ thống sử dụng định lượng BOM để tính lượng nguyên liệu cần trừ kho. Cảnh báo tồn kho thấp được hiển thị theo ngưỡng đã cấu hình.',
                    'When the kitchen confirms an order, the BOM quantities define the inventory deduction. Low-stock warnings are based on configured thresholds.'
                  )}
                </Text>
              </View>
            </ScrollView>
            <ModalFooter
              onCancel={closeRecipeModal}
              onConfirm={handleSaveRecipes}
              loading={updateRecipesMutation.isPending}
              confirmText={t(`Lưu công thức (${recipeDraft.length})`, `Save recipe (${recipeDraft.length})`)}
              cancelText={t('Hủy bỏ', 'Cancel')}
            />
          </View>
        </View>
      </Modal>

      {/* Create / edit modal */}
      <Modal visible={isFormModalOpen} transparent animationType="slide" onRequestClose={closeFormModal}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <ModalHeader
              title={editingItem ? t(`Chỉnh sửa: ${editingItem.name}`, `Edit: ${editingItem.name}`) : t('Thêm món mới vào thực đơn', 'Add new menu item')}
              subtitle={t('Cập nhật thông tin và giá trị kinh doanh của món.', 'Update dish details and pricing information.')}
              onClose={closeFormModal}
            />
            <ScrollView style={styles.modalScroll} contentContainerStyle={styles.modalBody} keyboardShouldPersistTaps="handled">
              {!!formError && <ErrorBanner message={formError} />}

              <Text style={styles.formLabel}>{t('Tên món ăn *', 'Dish name *')}</Text>
              <TextInput value={formName} onChangeText={setFormName} placeholder={t('VD: Bò Wagyu nướng sốt nấm', 'e.g. Grilled beef with mushroom sauce')} placeholderTextColor="#98A2B3" style={styles.formInput} />

              <Text style={styles.formLabel}>{t('Danh mục món *', 'Category *')}</Text>
              <View style={styles.categorySelectList}>
                {categories.map((category) => (
                  <Pressable key={category.id} onPress={() => setFormCategoryId(category.id)} style={[styles.formCategoryOption, formCategoryId === category.id && styles.formCategoryOptionActive]}>
                    <Text style={[styles.formCategoryOptionText, formCategoryId === category.id && styles.formCategoryOptionTextActive]}>{category.name}</Text>
                    {formCategoryId === category.id && <CheckCircle2 size={16} color={COLORS.orange} />}
                  </Pressable>
                ))}
              </View>

              <View style={[styles.formTwoColumns, isCompact && styles.formTwoColumnsCompact]}>
                <View style={styles.formColumn}>
                  <Text style={styles.formLabel}>{t('Giá bán ($) *', 'Price ($) *')}</Text>
                  <TextInput value={formPrice} onChangeText={setFormPrice} keyboardType="decimal-pad" placeholder="15.99" placeholderTextColor="#98A2B3" style={styles.formInput} />
                </View>
                <View style={styles.formColumn}>
                  <Text style={styles.formLabel}>{t('Giá vốn ($)', 'Cost price ($)')}</Text>
                  <TextInput value={formCostPrice} onChangeText={setFormCostPrice} keyboardType="decimal-pad" placeholder="4.50" placeholderTextColor="#98A2B3" style={styles.formInput} />
                </View>
              </View>

              <View style={styles.marginPreview}>
                <View>
                  <Text style={styles.marginPreviewLabel}>{t('Biên lợi nhuận dự kiến', 'Estimated gross margin')}</Text>
                  <Text style={styles.marginPreviewHint}>{t('Tỷ lệ lãi gộp', 'Gross margin')}</Text>
                </View>
                <Text style={[styles.marginPreviewValue, { color: marginColor(liveFormMargin) }]}>{liveFormMargin}%</Text>
              </View>

              {editingItem && (
                <Pressable style={styles.configureRecipeButton} onPress={() => { const item = editingItem; closeFormModal(); openRecipeModal(item) }}>
                  <ChefHat size={17} color={COLORS.orange} />
                  <Text style={styles.configureRecipeText}>{t(`Cấu hình công thức BOM (${editingItem.recipes?.length ?? 0} nguyên liệu)`, `Configure recipe BOM (${editingItem.recipes?.length ?? 0} ingredients)`)}</Text>
                </Pressable>
              )}

              <Text style={styles.formLabel}>{t('URL hình ảnh', 'Image URL')}</Text>
              <TextInput value={formImageUrl} onChangeText={setFormImageUrl} placeholder="https://..." placeholderTextColor="#98A2B3" autoCapitalize="none" style={styles.formInput} />
              {!!formImageUrl.trim() && <Image source={{ uri: formImageUrl.trim() }} style={styles.formImagePreview} resizeMode="cover" />}

              <Text style={styles.formLabel}>{t('Mô tả món ăn', 'Description')}</Text>
              <TextInput value={formDescription} onChangeText={setFormDescription} placeholder={t('Nguyên liệu chính, hương vị đặc trưng...', 'Key ingredients, flavor profile...')} placeholderTextColor="#98A2B3" multiline textAlignVertical="top" style={[styles.formInput, styles.descriptionInput]} />

              <View style={styles.switchRow}>
                <View style={styles.switchTextWrap}>
                  <Text style={styles.switchTitle}>{t('Đang phục vụ', 'Available')}</Text>
                  <Text style={styles.switchDescription}>{t('Khách hàng có thể đặt món này.', 'Customers can order this item.')}</Text>
                </View>
                <Switch value={formIsAvailable} onValueChange={setFormIsAvailable} trackColor={{ false: '#D0D5DD', true: '#A7DDB8' }} thumbColor={formIsAvailable ? COLORS.green : '#FFFFFF'} />
              </View>
              <View style={styles.switchRow}>
                <View style={styles.switchTextWrap}>
                  <Text style={styles.switchTitle}>{t('Món được đề xuất', 'Recommended item')}</Text>
                  <Text style={styles.switchDescription}>{t('Đánh dấu món nổi bật trong thực đơn.', 'Feature this item in the menu.')}</Text>
                </View>
                <Switch value={formIsRecommendable} onValueChange={setFormIsRecommendable} trackColor={{ false: '#D0D5DD', true: '#FDBA8C' }} thumbColor={formIsRecommendable ? COLORS.orange : '#FFFFFF'} />
              </View>
            </ScrollView>
            <ModalFooter
              onCancel={closeFormModal}
              onConfirm={handleSubmitForm}
              loading={createMutation.isPending || updateMutation.isPending}
              confirmText={editingItem ? t('Lưu thay đổi', 'Save changes') : t('Tạo món ăn', 'Create item')}
              cancelText={t('Hủy bỏ', 'Cancel')}
            />
          </View>
        </View>
      </Modal>

      {/* Delete confirmation */}
      <Modal visible={Boolean(deletingItem)} transparent animationType="fade" onRequestClose={() => setDeletingItem(null)}>
        <View style={styles.modalOverlay}>
          <View style={styles.confirmCard}>
            <View style={styles.confirmHeader}>
              <View style={styles.confirmIcon}><AlertTriangle size={21} color={COLORS.red} /></View>
              <Pressable onPress={() => setDeletingItem(null)} style={styles.modalCloseButton}><X size={19} color={COLORS.ink} /></Pressable>
            </View>
            <Text style={styles.confirmTitle}>{t('Xác nhận xóa món', 'Confirm item deletion')}</Text>
            <Text style={styles.confirmDescription}>
              {t(
                `Bạn có chắc chắn muốn xóa món "${deletingItem?.name ?? ''}" khỏi thực đơn?`,
                `Are you sure you want to delete "${deletingItem?.name ?? ''}" from the menu?`
              )}
            </Text>
            <Text style={styles.confirmWarning}>{t('Thao tác này sẽ xóa món và các liên kết công thức định lượng liên quan.', 'This will delete the item and its associated recipe mappings.')}</Text>
            <View style={styles.modalFooter}>
              <Pressable style={styles.secondaryButton} onPress={() => setDeletingItem(null)}><Text style={styles.secondaryButtonText}>{t('Hủy bỏ', 'Cancel')}</Text></Pressable>
              <Pressable
                style={[styles.deleteConfirmButton, deleteMutation.isPending && styles.disabledButton]}
                disabled={deleteMutation.isPending}
                onPress={() => deletingItem && deleteMutation.mutate(deletingItem.id)}
              >
                {deleteMutation.isPending ? <ActivityIndicator color="#FFFFFF" size="small" /> : <Text style={styles.primaryButtonText}>{t('Xóa món ngay', 'Delete item')}</Text>}
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>

      {!!toast && (
        <View style={[styles.toast, toast.type === 'success' ? styles.toastSuccess : styles.toastError]}>
          {toast.type === 'success' ? <CheckCircle2 size={18} color={COLORS.green} /> : <AlertCircle size={18} color={COLORS.red} />}
          <Text style={styles.toastText}>{toast.message}</Text>
          <Pressable onPress={() => setToast(null)}><X size={16} color={COLORS.ink} /></Pressable>
        </View>
      )}
      </View>
    </ManagerLayout>
  )
}

function KpiCard({ icon, label, value, detail }: {
  icon: React.ReactNode
  label: string
  value: string
  detail: string
}) {
  return (
    <View style={styles.kpiCard}>
      <View style={styles.kpiTop}>
        <View style={styles.kpiIcon}>{icon}</View>
        <Text style={styles.kpiDetail} numberOfLines={1}>{detail}</Text>
      </View>
      <Text style={styles.kpiValue}>{value}</Text>
      <Text style={styles.kpiLabel}>{label}</Text>
    </View>
  )
}

function StatePanel({ icon, title, description, action }: {
  icon: React.ReactNode
  title: string
  description?: string
  action?: React.ReactNode
}) {
  return (
    <View style={styles.stateContainer}>
      {icon}
      <Text style={styles.stateTitle}>{title}</Text>
      {!!description && <Text style={styles.stateText}>{description}</Text>}
      {action}
    </View>
  )
}

function ModalHeader({ icon, title, subtitle, onClose }: {
  icon?: React.ReactNode
  title: string
  subtitle?: React.ReactNode
  onClose: () => void
}) {
  return (
    <View style={styles.modalHeader}>
      <View style={styles.modalHeaderText}>
        <View style={styles.modalTitleRow}>
          {icon}
          <Text style={styles.modalTitle}>{title}</Text>
        </View>
        {!!subtitle && <Text style={styles.modalSubtitle}>{subtitle}</Text>}
      </View>
      <Pressable onPress={onClose} style={styles.modalCloseButton}><X size={19} color={COLORS.ink} /></Pressable>
    </View>
  )
}

function ErrorBanner({ message }: { message: string }) {
  return (
    <View style={styles.errorBanner}>
      <AlertCircle size={16} color={COLORS.red} />
      <Text style={styles.errorBannerText}>{message}</Text>
    </View>
  )
}

function ModalFooter({ onCancel, onConfirm, loading, confirmText, cancelText }: {
  onCancel: () => void
  onConfirm: () => void
  loading: boolean
  confirmText: string
  cancelText: string
}) {
  return (
    <View style={styles.modalFooter}>
      <Pressable style={styles.secondaryButton} onPress={onCancel}>
        <Text style={styles.secondaryButtonText}>{cancelText}</Text>
      </Pressable>
      <Pressable style={[styles.primaryButton, loading && styles.disabledButton]} disabled={loading} onPress={onConfirm}>
        {loading ? <ActivityIndicator color="#FFFFFF" size="small" /> : <Text style={styles.primaryButtonText}>{confirmText}</Text>}
      </Pressable>
    </View>
  )
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: COLORS.page,
    minWidth: 0,
  },
  content: {
    width: '100%',
    maxWidth: 1440,
    alignSelf: 'center',
    paddingHorizontal: 28,
    paddingTop: 26,
    paddingBottom: 48,
    gap: 18,
  },
  contentCompact: {
    paddingHorizontal: 15,
    paddingTop: 18,
    gap: 15,
  },
  flexOne: {
    flex: 1,
    minWidth: 0,
  },
  headingRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 16,
    marginBottom: 2,
  },
  headingRowCompact: {
    gap: 10,
  },
  headingTextWrap: {
    flex: 1,
    minWidth: 0,
  },
  eyebrow: {
    color: COLORS.orange,
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1.2,
    marginBottom: 7,
  },
  pageTitle: {
    color: COLORS.ink,
    fontSize: 27,
    lineHeight: 34,
    fontWeight: '800',
  },
  pageSubtitle: {
    color: COLORS.muted,
    fontSize: 13,
    lineHeight: 20,
    marginTop: 6,
    maxWidth: 720,
  },
  refreshButton: {
    width: 42,
    height: 42,
    borderRadius: 12,
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  kpiGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  kpiCard: {
    flexGrow: 1,
    flexBasis: 210,
    minWidth: 145,
    minHeight: 124,
    padding: 16,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.card,
  },
  kpiTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  kpiIcon: {
    width: 36,
    height: 36,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.orangeSoft,
  },
  kpiDetail: {
    flexShrink: 1,
    color: COLORS.muted,
    fontSize: 10,
    fontWeight: '600',
    textAlign: 'right',
  },
  kpiValue: {
    color: COLORS.ink,
    fontSize: 26,
    fontWeight: '800',
    marginTop: 12,
  },
  kpiLabel: {
    color: COLORS.muted,
    fontSize: 12,
    fontWeight: '600',
    marginTop: 2,
  },
  recommendedStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 14,
    borderRadius: 13,
    backgroundColor: '#FFFAF5',
    borderWidth: 1,
    borderColor: '#F5DCCB',
  },
  recommendedIcon: {
    width: 38,
    height: 38,
    borderRadius: 11,
    backgroundColor: '#FFEDD5',
    alignItems: 'center',
    justifyContent: 'center',
  },
  recommendedTitle: {
    color: COLORS.ink,
    fontSize: 13,
    fontWeight: '800',
  },
  recommendedDescription: {
    color: COLORS.muted,
    fontSize: 11,
    lineHeight: 16,
    marginTop: 3,
  },
  recommendedCount: {
    color: COLORS.orange,
    fontSize: 22,
    fontWeight: '800',
    paddingHorizontal: 5,
  },
  sectionCard: {
    padding: 17,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 15,
    backgroundColor: COLORS.card,
    gap: 12,
  },
  sectionHeadingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  sectionHeadingCompact: {
    alignItems: 'flex-start',
  },
  sectionTitleWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    flex: 1,
    minWidth: 0,
  },
  sectionTitle: {
    color: COLORS.ink,
    fontSize: 16,
    fontWeight: '800',
  },
  addButton: {
    minHeight: 39,
    paddingHorizontal: 14,
    borderRadius: 9,
    backgroundColor: COLORS.orange,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  addButtonText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '800',
  },
  searchBox: {
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    paddingHorizontal: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 10,
    backgroundColor: '#FFFFFF',
  },
  searchInput: {
    flex: 1,
    minWidth: 0,
    minHeight: 42,
    color: COLORS.ink,
    fontSize: 13,
    paddingVertical: 0,
    outlineStyle: 'none',
  } as any,
  horizontalChips: {
    flexDirection: 'row',
    gap: 8,
    paddingVertical: 2,
  },
  categoryChip: {
    paddingHorizontal: 13,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: '#FFFFFF',
  },
  categoryChipActive: {
    backgroundColor: COLORS.orangeSoft,
    borderColor: '#FDBA8C',
  },
  categoryChipText: {
    color: COLORS.muted,
    fontSize: 11,
    fontWeight: '700',
  },
  categoryChipTextActive: {
    color: COLORS.orange,
    fontWeight: '800',
  },
  statusChip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    backgroundColor: '#F2F4F7',
  },
  statusChipActive: {
    backgroundColor: COLORS.ink,
  },
  statusChipText: {
    color: COLORS.muted,
    fontSize: 10,
    fontWeight: '700',
  },
  statusChipTextActive: {
    color: '#FFFFFF',
  },
  insightCard: {
    padding: 16,
    borderRadius: 14,
    backgroundColor: '#FFFCF5',
    borderWidth: 1,
    borderColor: '#F2E5C9',
  },
  insightHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 10,
  },
  insightIcon: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: '#FEF3C7',
    alignItems: 'center',
    justifyContent: 'center',
  },
  insightTitle: {
    color: COLORS.ink,
    fontSize: 13,
    fontWeight: '800',
  },
  insightSubtitle: {
    color: COLORS.muted,
    fontSize: 11,
    marginTop: 3,
  },
  marginRow: {
    minHeight: 35,
    paddingVertical: 7,
    borderTopWidth: 1,
    borderTopColor: '#F1E8D8',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 14,
  },
  marginDishName: {
    flex: 1,
    minWidth: 0,
    color: COLORS.body,
    fontSize: 11,
    fontWeight: '600',
  },
  marginValueWrap: {
    width: '46%',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  marginTrack: {
    flex: 1,
    height: 6,
    borderRadius: 8,
    backgroundColor: '#E8E8E8',
    overflow: 'hidden',
  },
  marginFill: {
    height: '100%',
    borderRadius: 8,
  },
  marginValue: {
    width: 38,
    textAlign: 'right',
    fontSize: 11,
    fontWeight: '800',
  },
  stateContainer: {
    minHeight: 190,
    padding: 24,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.card,
  },
  stateTitle: {
    color: COLORS.ink,
    fontSize: 14,
    fontWeight: '800',
    textAlign: 'center',
    marginTop: 10,
  },
  stateText: {
    color: COLORS.muted,
    fontSize: 12,
    lineHeight: 18,
    textAlign: 'center',
    marginTop: 6,
  },
  retryButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 9,
    backgroundColor: COLORS.orange,
    marginTop: 13,
  },
  retryButtonText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '800',
  },
  dishGrid: {
    flexDirection: 'column',
    gap: 14,
  },
  dishGridWide: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'stretch',
  },
  dishCard: {
    minWidth: 0,
    overflow: 'hidden',
    borderRadius: 15,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.card,
  },
  dishCardWide: {
    flexGrow: 1,
    flexBasis: 330,
  },
  dishCardUnavailable: {
    opacity: 0.78,
  },
  dishImage: {
    height: 176,
    padding: 11,
    justifyContent: 'space-between',
    backgroundColor: '#E5E7EB',
  },
  dishImageRadius: {
    borderTopLeftRadius: 14,
    borderTopRightRadius: 14,
  },
  imageTopRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  badgeGroup: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  categoryBadge: {
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: 6,
    backgroundColor: 'rgba(17,24,39,0.82)',
  },
  recommendBadge: {
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: 6,
    backgroundColor: COLORS.orange,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  badgeText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '800',
  },
  imageBottomRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 6,
  },
  lowStockBadge: {
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: 6,
    backgroundColor: COLORS.amber,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  unavailableBadge: {
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: 6,
    backgroundColor: COLORS.red,
  },
  dishBody: {
    padding: 14,
  },
  dishTitleRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 10,
  },
  dishName: {
    flex: 1,
    minWidth: 0,
    color: COLORS.ink,
    fontSize: 15,
    lineHeight: 21,
    fontWeight: '800',
  },
  dishPrice: {
    color: COLORS.orange,
    fontSize: 15,
    fontWeight: '800',
  },
  dishDescription: {
    minHeight: 35,
    marginTop: 6,
    color: COLORS.muted,
    fontSize: 11,
    lineHeight: 17,
  },
  financialRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 12,
    gap: 8,
  },
  costText: {
    color: COLORS.muted,
    fontSize: 10,
    fontWeight: '700',
  },
  marginText: {
    fontSize: 10,
    fontWeight: '800',
  },
  costTrack: {
    height: 5,
    marginTop: 7,
    borderRadius: 8,
    backgroundColor: '#EAECF0',
    overflow: 'hidden',
  },
  costFill: {
    height: '100%',
    borderRadius: 8,
  },
  dishActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 14,
  },
  availabilityButton: {
    flex: 1,
    minWidth: 0,
    minHeight: 35,
    paddingHorizontal: 6,
    borderRadius: 8,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
  },
  availabilityActive: {
    backgroundColor: COLORS.greenSoft,
  },
  availabilityInactive: {
    backgroundColor: COLORS.redSoft,
  },
  availabilityText: {
    fontSize: 10,
    fontWeight: '800',
  },
  recipeButton: {
    minHeight: 35,
    paddingHorizontal: 9,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#FED7AA',
    backgroundColor: COLORS.orangeSoft,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  recipeButtonText: {
    color: COLORS.orange,
    fontSize: 10,
    fontWeight: '800',
  },
  iconButton: {
    width: 35,
    height: 35,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  deleteIconButton: {
    borderColor: '#FECACA',
    backgroundColor: '#FFF7F7',
  },
  newDishCard: {
    minHeight: 155,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: '#FDBA8C',
    borderRadius: 14,
    backgroundColor: '#FFFAF6',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 22,
  },
  newDishIcon: {
    width: 42,
    height: 42,
    borderRadius: 13,
    backgroundColor: '#FFEDD5',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
  },
  newDishTitle: {
    color: COLORS.ink,
    fontSize: 14,
    fontWeight: '800',
  },
  newDishDescription: {
    maxWidth: 340,
    color: COLORS.muted,
    fontSize: 11,
    lineHeight: 17,
    textAlign: 'center',
    marginTop: 6,
  },
  modalOverlay: {
    flex: 1,
    justifyContent: 'center',
    padding: 14,
    backgroundColor: 'rgba(16,24,40,0.56)',
  },
  modalCard: {
    width: '100%',
    maxWidth: 720,
    maxHeight: '92%',
    alignSelf: 'center',
    overflow: 'hidden',
    borderRadius: 17,
    backgroundColor: '#FFFFFF',
  },
  modalHeader: {
    padding: 17,
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 12,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  modalHeaderText: {
    flex: 1,
    minWidth: 0,
  },
  modalTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  modalTitle: {
    flex: 1,
    color: COLORS.ink,
    fontSize: 16,
    lineHeight: 22,
    fontWeight: '800',
  },
  modalSubtitle: {
    color: COLORS.muted,
    fontSize: 11,
    lineHeight: 17,
    marginTop: 6,
  },
  strongText: {
    color: COLORS.ink,
    fontWeight: '800',
  },
  modalCloseButton: {
    width: 33,
    height: 33,
    borderRadius: 9,
    backgroundColor: '#F2F4F7',
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalScroll: {
    flexGrow: 0,
    backgroundColor: '#FFFFFF',
  },
  modalBody: {
    padding: 17,
    paddingBottom: 24,
  },
  modalFooter: {
    padding: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 9,
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 11,
    borderRadius: 9,
    backgroundColor: COLORS.redSoft,
    marginBottom: 14,
  },
  errorBannerText: {
    flex: 1,
    color: '#B42318',
    fontSize: 12,
    lineHeight: 17,
  },
  recipeSectionHeading: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    marginBottom: 10,
  },
  formLabel: {
    color: COLORS.ink,
    fontSize: 12,
    fontWeight: '800',
    marginBottom: 7,
  },
  mutedSmall: {
    color: COLORS.muted,
    fontSize: 10,
  },
  emptyRecipe: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: 23,
    marginBottom: 17,
    borderRadius: 11,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: COLORS.border,
    backgroundColor: COLORS.soft,
  },
  emptyRecipeTitle: {
    color: COLORS.body,
    fontSize: 12,
    fontWeight: '700',
    textAlign: 'center',
    marginTop: 9,
  },
  emptyRecipeDescription: {
    color: COLORS.muted,
    fontSize: 11,
    textAlign: 'center',
    marginTop: 5,
  },
  recipeList: {
    gap: 9,
    marginBottom: 18,
  },
  recipeItem: {
    padding: 11,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 11,
    backgroundColor: '#FFFFFF',
  },
  recipeItemInfo: {
    flex: 1,
    minWidth: 0,
    gap: 4,
  },
  recipeItemName: {
    color: COLORS.ink,
    fontSize: 12,
    fontWeight: '800',
  },
  recipeItemUnit: {
    color: COLORS.muted,
    fontSize: 10,
  },
  stockPill: {
    alignSelf: 'flex-start',
    paddingHorizontal: 7,
    paddingVertical: 4,
    borderRadius: 20,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  stockPillLow: {
    backgroundColor: COLORS.redSoft,
  },
  stockPillNormal: {
    backgroundColor: COLORS.greenSoft,
  },
  stockPillText: {
    fontSize: 9,
    fontWeight: '700',
  },
  recipeQuantityArea: {
    width: 78,
    alignItems: 'center',
    gap: 4,
  },
  recipeQuantityLabel: {
    color: COLORS.muted,
    fontSize: 9,
    fontWeight: '700',
  },
  quantityInput: {
    width: 72,
    height: 35,
    paddingHorizontal: 4,
    borderRadius: 7,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: '#FFFFFF',
    color: COLORS.ink,
    textAlign: 'center',
    fontSize: 12,
  },
  removeIngredientButton: {
    width: 30,
    height: 34,
    alignItems: 'center',
    justifyContent: 'center',
  },
  addIngredientSection: {
    padding: 12,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 11,
    backgroundColor: '#FFFFFF',
  },
  selectField: {
    minHeight: 43,
    paddingHorizontal: 10,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 8,
    backgroundColor: '#FFFFFF',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  selectFieldText: {
    flex: 1,
    color: COLORS.ink,
    fontSize: 11,
  },
  placeholderText: {
    color: COLORS.muted,
  },
  inventoryOptionList: {
    maxHeight: 155,
    marginTop: 7,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 8,
    overflow: 'hidden',
  },
  inventoryOption: {
    minHeight: 43,
    paddingHorizontal: 10,
    paddingVertical: 7,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderBottomWidth: 1,
    borderBottomColor: '#F2F4F7',
  },
  inventoryOptionActive: {
    backgroundColor: COLORS.orangeSoft,
  },
  inventoryOptionName: {
    color: COLORS.ink,
    fontSize: 11,
    fontWeight: '700',
  },
  inventoryOptionStock: {
    color: COLORS.muted,
    fontSize: 10,
    marginTop: 2,
  },
  addIngredientRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 10,
  },
  addQuantityInput: {
    flex: 1,
    minWidth: 0,
    height: 40,
    paddingHorizontal: 10,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 8,
    backgroundColor: '#FFFFFF',
    color: COLORS.ink,
    fontSize: 12,
  },
  addIngredientButton: {
    minWidth: 96,
    paddingHorizontal: 12,
    borderRadius: 8,
    backgroundColor: COLORS.orange,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
  },
  addIngredientButtonText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '800',
  },
  automationNote: {
    padding: 12,
    borderRadius: 9,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  automationTitle: {
    color: COLORS.ink,
    fontSize: 11,
    fontWeight: '800',
    marginBottom: 5,
  },
  automationDescription: {
    color: COLORS.muted,
    fontSize: 10,
    lineHeight: 16,
  },
  formInput: {
    minHeight: 43,
    paddingHorizontal: 11,
    borderRadius: 9,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: '#FFFFFF',
    color: COLORS.ink,
    fontSize: 12,
    marginBottom: 14,
  },
  categorySelectList: {
    gap: 7,
    marginBottom: 14,
  },
  formCategoryOption: {
    minHeight: 40,
    paddingHorizontal: 11,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: '#FFFFFF',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  formCategoryOptionActive: {
    borderColor: '#FDBA8C',
    backgroundColor: COLORS.orangeSoft,
  },
  formCategoryOptionText: {
    color: COLORS.body,
    fontSize: 11,
    fontWeight: '600',
  },
  formCategoryOptionTextActive: {
    color: COLORS.orange,
    fontWeight: '800',
  },
  formTwoColumns: {
    flexDirection: 'row',
    gap: 12,
  },
  formTwoColumnsCompact: {
    gap: 8,
  },
  formColumn: {
    flex: 1,
    minWidth: 0,
  },
  marginPreview: {
    padding: 13,
    marginBottom: 15,
    borderRadius: 9,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: COLORS.border,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  marginPreviewLabel: {
    color: COLORS.ink,
    fontSize: 11,
    fontWeight: '800',
  },
  marginPreviewHint: {
    color: COLORS.muted,
    fontSize: 10,
    marginTop: 3,
  },
  marginPreviewValue: {
    fontSize: 22,
    fontWeight: '900',
  },
  configureRecipeButton: {
    padding: 12,
    marginBottom: 15,
    borderWidth: 1,
    borderColor: '#FED7AA',
    backgroundColor: COLORS.orangeSoft,
    borderRadius: 9,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  configureRecipeText: {
    flex: 1,
    color: COLORS.orange,
    fontSize: 11,
    fontWeight: '800',
  },
  formImagePreview: {
    width: '100%',
    height: 150,
    borderRadius: 10,
    marginTop: -5,
    marginBottom: 14,
    backgroundColor: '#EAECF0',
  },
  descriptionInput: {
    minHeight: 90,
    paddingTop: 11,
  },
  switchRow: {
    paddingVertical: 12,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  switchTextWrap: {
    flex: 1,
    minWidth: 0,
    paddingRight: 8,
  },
  switchTitle: {
    color: COLORS.ink,
    fontSize: 12,
    fontWeight: '800',
  },
  switchDescription: {
    color: COLORS.muted,
    fontSize: 10,
    lineHeight: 15,
    marginTop: 3,
  },
  primaryButton: {
    minWidth: 118,
    minHeight: 41,
    paddingHorizontal: 15,
    borderRadius: 9,
    backgroundColor: COLORS.orange,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryButtonText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '800',
  },
  secondaryButton: {
    minWidth: 85,
    minHeight: 41,
    paddingHorizontal: 14,
    borderRadius: 9,
    backgroundColor: '#F2F4F7',
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondaryButtonText: {
    color: COLORS.body,
    fontSize: 11,
    fontWeight: '700',
  },
  disabledButton: {
    opacity: 0.55,
  },
  confirmCard: {
    width: '100%',
    maxWidth: 440,
    alignSelf: 'center',
    padding: 19,
    borderRadius: 17,
    backgroundColor: '#FFFFFF',
  },
  confirmHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  confirmIcon: {
    width: 42,
    height: 42,
    borderRadius: 12,
    backgroundColor: COLORS.redSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  confirmTitle: {
    color: COLORS.red,
    fontSize: 17,
    fontWeight: '800',
    marginTop: 14,
  },
  confirmDescription: {
    color: COLORS.body,
    fontSize: 12,
    lineHeight: 19,
    marginTop: 9,
  },
  confirmWarning: {
    color: COLORS.muted,
    fontSize: 11,
    lineHeight: 17,
    marginTop: 8,
  },
  deleteConfirmButton: {
    minWidth: 115,
    minHeight: 41,
    paddingHorizontal: 14,
    borderRadius: 9,
    backgroundColor: COLORS.red,
    alignItems: 'center',
    justifyContent: 'center',
  },
  toast: {
    position: 'absolute',
    left: 16,
    right: 16,
    bottom: 22,
    minHeight: 52,
    paddingHorizontal: 13,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: '#FFFFFF',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    elevation: 6,
  },
  toastSuccess: {
    borderLeftWidth: 4,
    borderLeftColor: COLORS.green,
  },
  toastError: {
    borderLeftWidth: 4,
    borderLeftColor: COLORS.red,
  },
  toastText: {
    flex: 1,
    color: COLORS.ink,
    fontSize: 12,
    fontWeight: '600',
  },
})
