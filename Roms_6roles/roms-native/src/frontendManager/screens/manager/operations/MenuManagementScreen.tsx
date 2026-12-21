// @ts-nocheck
'use client'

import { useMemo, useState } from 'react'
import { ActivityIndicator, Image, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View, useWindowDimensions, type ViewStyle } from 'react-native'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { ChefHat, ChevronLeft, ChevronRight, Eye, EyeOff, Pencil, Plus, Search, Sparkles, Trash2, X } from 'lucide-react-native'
import type { Locale } from '../../../i18n/translations'
import { menuService } from '@/services/modules/menuService'
import { inventoryService } from '@/services/modules/inventoryService'
import { copy, Panel, ScreenFrame, Stat, styles } from '../ai/shared'

const PAGE_SIZE = 8
const FALLBACK_IMG = 'https://images.unsplash.com/photo-1579871494447-9811cf80d66c?w=700&auto=format&fit=crop&q=80'

const formatPrice = (amount: number | string) =>
  `$${Number(amount || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`

const modalShadow: ViewStyle =
  Platform.select<ViewStyle>({
    web: { boxShadow: '0 20px 60px rgba(15, 15, 18, 0.18)' } as ViewStyle,
    default: {
      shadowColor: '#0F0F12',
      shadowOffset: { width: 0, height: 20 },
      shadowOpacity: 0.18,
      shadowRadius: 30,
      elevation: 12,
    },
  }) ?? {}

const webInputReset: ViewStyle =
  Platform.select<ViewStyle>({
    web: { outlineStyle: 'none' } as ViewStyle,
    default: {},
  }) ?? {}

export function MenuManagementScreen({ locale }: { locale: Locale }) {
  const queryClient = useQueryClient()
  const { width } = useWindowDimensions()
  const isTwoCol = width >= 720

  const [category, setCategory] = useState('All')
  const [query, setQuery] = useState('')
  const [page, setPage] = useState(1)
  const [recipeDish, setRecipeDish] = useState<any | null>(null)
  const [formOpen, setFormOpen] = useState(false)
  const [editingDish, setEditingDish] = useState<any | null>(null)

  const [name, setName] = useState('')
  const [categoryId, setCategoryId] = useState('')
  const [price, setPrice] = useState('')
  const [costPrice, setCostPrice] = useState('')
  const [description, setDescription] = useState('')
  const [imageUrl, setImageUrl] = useState('')
  const [isRecommendable, setIsRecommendable] = useState(true)
  const [recipeRows, setRecipeRows] = useState<{ inventoryItemId: string; quantityRequired: string }[]>([])
  const [errorText, setErrorText] = useState('')

  const menuQuery = useQuery({
    queryKey: ['manager', 'menu-items'],
    queryFn: () => menuService.getAllManage(),
  })

  const categoriesQuery = useQuery({
    queryKey: ['manager', 'categories'],
    queryFn: () => menuService.getCategoriesManage(),
  })

  const inventoryQuery = useQuery({
    queryKey: ['manager', 'inventory-items'],
    queryFn: () => inventoryService.getAll(),
  })

  const toggleMutation = useMutation({
    mutationFn: ({ id, isAvailable }: { id: string; isAvailable: boolean }) =>
      menuService.toggleAvailability(id, isAvailable),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['manager', 'menu-items'] })
    },
  })

  const saveMutation = useMutation({
    mutationFn: (payload: any) =>
      editingDish ? menuService.update(editingDish.id, payload) : menuService.create(payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['manager', 'menu-items'] })
      setFormOpen(false)
      setEditingDish(null)
      setErrorText('')
    },
    onError: (err: any) => {
      setErrorText(err?.response?.data?.message || err?.message || 'Failed to save menu item')
    },
  })

  const deleteMutation = useMutation({
    mutationFn: (id: string) => menuService.delete(id),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['manager', 'menu-items'] })
      setErrorText('')
    },
    onError: (err: any) => {
      setErrorText(err?.response?.data?.message || err?.message || 'Cannot delete dish')
    },
  })

  const items = useMemo(() => (Array.isArray(menuQuery.data) ? menuQuery.data : []), [menuQuery.data])
  const categoryList = useMemo(() => (Array.isArray(categoriesQuery.data) ? categoriesQuery.data : []), [categoriesQuery.data])
  const inventoryList = useMemo(() => (Array.isArray(inventoryQuery.data) ? inventoryQuery.data : []), [inventoryQuery.data])
  const categories = useMemo(() => ['All', ...categoryList.map((c: any) => c.name)], [categoryList])

  const filtered = useMemo(
    () =>
      items.filter(
        (item: any) =>
          (category === 'All' || item.category?.name === category) &&
          String(item.name || '').toLowerCase().includes(query.toLowerCase()),
      ),
    [items, category, query],
  )

  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const safePage = Math.min(page, pageCount)
  const shown = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE)

  const openAdd = () => {
    setEditingDish(null)
    setName('')
    setCategoryId(categoryList[0]?.id ?? '')
    setPrice('')
    setCostPrice('')
    setDescription('')
    setImageUrl('')
    setIsRecommendable(true)
    setRecipeRows(inventoryList[0] ? [{ inventoryItemId: inventoryList[0].id, quantityRequired: '0.100' }] : [])
    setErrorText('')
    setFormOpen(true)
  }

  const openEdit = (item: any) => {
    setEditingDish(item)
    setName(item.name ?? '')
    setCategoryId(item.categoryId ?? item.category?.id ?? categoryList[0]?.id ?? '')
    setPrice(String(item.price ?? ''))
    setCostPrice(item.costPrice !== null && item.costPrice !== undefined ? String(item.costPrice) : '')
    setDescription(item.description ?? '')
    setImageUrl(item.imageUrl ?? '')
    setIsRecommendable(Boolean(item.isRecommendable))
    setRecipeRows(
      Array.isArray(item.recipes)
        ? item.recipes.map((r: any) => ({
            inventoryItemId: r.inventoryItemId,
            quantityRequired: String(r.quantityRequired ?? '0.1'),
          }))
        : [],
    )
    setErrorText('')
    setFormOpen(true)
  }

  const addRecipeRow = () => {
    const used = new Set(recipeRows.map((r) => r.inventoryItemId))
    const nextInv = inventoryList.find((inv: any) => !used.has(inv.id)) ?? inventoryList[0]
    if (!nextInv) return
    setRecipeRows((prev) => [...prev, { inventoryItemId: nextInv.id, quantityRequired: '0.100' }])
  }

  const handleSave = () => {
    const p = Number(price)
    const c = costPrice.trim() ? Number(costPrice) : undefined
    const targetCat = categoryId || categoryList[0]?.id
    if (!name.trim() || !Number.isFinite(p) || p <= 0 || !targetCat) {
      setErrorText(copy(locale, 'Enter valid dish name, category, and price.', 'Nhập tên món, danh mục và giá hợp lệ.'))
      return
    }
    const validRecipes = recipeRows
      .filter((r) => r.inventoryItemId && Number(r.quantityRequired) > 0)
      .map((r) => ({
        inventoryItemId: r.inventoryItemId,
        quantityRequired: Number(Number(r.quantityRequired).toFixed(3)),
      }))
    const uniqueInv = new Set(validRecipes.map((r) => r.inventoryItemId))
    if (uniqueInv.size !== validRecipes.length) {
      setErrorText(copy(locale, 'Each ingredient can only appear once in the recipe.', 'Mỗi nguyên liệu chỉ được chọn 1 lần trong công thức.'))
      return
    }

    saveMutation.mutate({
      categoryId: targetCat,
      name: name.trim(),
      description: description.trim() || undefined,
      price: p,
      ...(c !== undefined && Number.isFinite(c) && c >= 0 ? { costPrice: c } : {}),
      ...(imageUrl.trim() ? { imageUrl: imageUrl.trim() } : {}),
      isRecommendable,
      ...(validRecipes.length ? { recipeItems: validRecipes } : {}),
    })
  }

  const avgMargin = Math.round(
    items.reduce((sum: number, item: any) => {
      const p = Number(item.price || 0)
      const c = Number(item.costPrice || 0)
      return p > 0 ? sum + ((p - c) / p) * 100 : sum
    }, 0) / Math.max(1, items.length),
  )

  return (
    <ScreenFrame
      locale={locale}
      title={copy(locale, 'Menu Management', 'Quản lý thực đơn')}
      subtitle={copy(
        locale,
        'Create, edit, delete dishes, upload image URLs, and manage recipe BOMs.',
        'Thêm, sửa, xóa món ăn, cập nhật hình ảnh và công thức BOM.',
      )}
    >
      <View style={styles.statGrid}>
        <Stat label={copy(locale, 'Menu items', 'Số món')} value={`${items.length}`} detail={copy(locale, 'Across all categories', 'Trong tất cả danh mục')} />
        <Stat label={copy(locale, 'Available now', 'Đang phục vụ')} value={`${items.filter((item: any) => item.isAvailable).length}`} detail={copy(locale, 'Menu items enabled', 'Món đang bật')} />
        <Stat label={copy(locale, 'Average gross margin', 'Biên lợi nhuận gộp TB')} value={`${avgMargin}%`} detail={copy(locale, 'Price less recipe cost', 'Giá bán trừ giá vốn')} />
      </View>

      {errorText && !formOpen ? (
        <View style={menuStyles.errorBanner}>
          <Text style={menuStyles.errorBannerText}>{errorText}</Text>
        </View>
      ) : null}

      <Panel title={copy(locale, 'Menu catalog', 'Danh mục thực đơn')}>
        <View style={menuStyles.toolbar}>
          <View style={menuStyles.search}>
            <Search size={14} color="#9298A3" />
            <TextInput
              accessibilityLabel={copy(locale, 'Search dishes', 'Tìm món')}
              placeholder={copy(locale, 'Search dishes...', 'Tìm món...')}
              placeholderTextColor="#9298A3"
              value={query}
              onChangeText={(txt) => {
                setQuery(txt)
                setPage(1)
              }}
              style={[menuStyles.input, webInputReset]}
            />
          </View>
          <Pressable accessibilityRole="button" onPress={openAdd} style={menuStyles.add}>
            <Plus size={14} color="#FFFFFF" />
            <Text style={menuStyles.addText}>{copy(locale, 'Add Dish', 'Thêm món')}</Text>
          </Pressable>
        </View>

        <View style={[styles.row, { flexWrap: 'wrap', gap: 6, marginBottom: 14 }]}>
          {categories.map((option) => (
            <Pressable
              key={option}
              accessibilityRole="button"
              onPress={() => {
                setCategory(option)
                setPage(1)
              }}
              style={[
                menuStyles.filter,
                {
                  backgroundColor: category === option ? '#FFF3E8' : '#F5F6F8',
                  borderColor: category === option ? '#FF6B00' : 'transparent',
                },
              ]}
            >
              <Text style={{ fontSize: 10, fontWeight: '700', color: category === option ? '#E96500' : '#707784' }}>
                {option === 'All' && locale === 'VI' ? 'Tất cả' : option}
              </Text>
            </Pressable>
          ))}
        </View>

        {menuQuery.isLoading ? (
          <View style={{ padding: 24, alignItems: 'center' }}>
            <ActivityIndicator color="#FF6B00" />
          </View>
        ) : null}

        <View style={menuStyles.cardGrid}>
          {shown.map((item: any) => {
            const p = Number(item.price || 0)
            const c = Number(item.costPrice || 0)
            const margin = p > 0 ? Math.max(0, Math.min(100, Math.round(((p - c) / p) * 100))) : 0
            const recipeCount = Array.isArray(item.recipes) ? item.recipes.length : 0

            return (
              <Pressable
                key={item.id}
                onPress={() => openEdit(item)}
                style={[menuStyles.card, { width: isTwoCol ? '48.8%' : '100%' }]}
              >
                <View style={menuStyles.imageWrap}>
                  <Image source={{ uri: item.imageUrl || FALLBACK_IMG }} style={menuStyles.cardImage} resizeMode="cover" />
                  <View style={menuStyles.badgeStack}>
                    <View style={menuStyles.catBadge}>
                      <Text style={menuStyles.catBadgeText}>{item.category?.name ?? 'Menu'}</Text>
                    </View>
                    {item.isRecommendable ? (
                      <View style={menuStyles.recBadge}>
                        <Sparkles size={11} color="#FFFFFF" />
                        <Text style={menuStyles.recBadgeText}>{copy(locale, 'Recommended', 'Đề xuất')}</Text>
                      </View>
                    ) : null}
                  </View>
                </View>

                <View style={menuStyles.cardBody}>
                  <View style={menuStyles.titleRow}>
                    <Text style={menuStyles.cardTitle} numberOfLines={1}>{item.name}</Text>
                    <Text style={menuStyles.cardPrice}>{formatPrice(p)}</Text>
                  </View>

                  <Text style={menuStyles.cardDesc} numberOfLines={2}>
                    {item.description || `${item.category?.name ?? 'Japanese'} specialty dish.`}
                  </Text>

                  <View style={menuStyles.costBox}>
                    <View style={menuStyles.costRow}>
                      <Text style={menuStyles.costText}>COST: {formatPrice(c)}</Text>
                      <Text style={menuStyles.marginText}>MARGIN: {margin}%</Text>
                    </View>
                    <View style={menuStyles.progressTrack}>
                      <View style={[menuStyles.progressFill, { width: `${margin}%` as any }]} />
                    </View>
                  </View>

                  <View style={menuStyles.actionsRow}>
                    <Pressable
                      onPress={(e) => {
                        e?.stopPropagation?.()
                        toggleMutation.mutate({ id: item.id, isAvailable: !item.isAvailable })
                      }}
                      style={[
                        menuStyles.stockBtn,
                        { backgroundColor: item.isAvailable ? '#ECFDF5' : '#FEF2F2', borderColor: item.isAvailable ? '#BBF7D0' : '#FECACA' },
                      ]}
                    >
                      {item.isAvailable ? <Eye size={13} color="#15803D" /> : <EyeOff size={13} color="#DC2626" />}
                      <Text style={[menuStyles.stockBtnText, { color: item.isAvailable ? '#15803D' : '#DC2626' }]}>
                        {item.isAvailable ? copy(locale, 'In Stock', 'Còn hàng') : copy(locale, 'Out of Stock', 'Hết hàng')}
                      </Text>
                    </Pressable>

                    <Pressable
                      onPress={(e) => {
                        e?.stopPropagation?.()
                        setRecipeDish(item)
                      }}
                      style={menuStyles.ingredBtn}
                    >
                      <ChefHat size={13} color="#B45309" />
                      <Text style={menuStyles.ingredBtnText}>{recipeCount} ingred.</Text>
                    </Pressable>

                    <Pressable
                      onPress={(e) => {
                        e?.stopPropagation?.()
                        openEdit(item)
                      }}
                      style={menuStyles.iconBtn}
                    >
                      <Pencil size={14} color="#4B5563" />
                    </Pressable>

                    <Pressable
                      onPress={(e) => {
                        e?.stopPropagation?.()
                        deleteMutation.mutate(item.id)
                      }}
                      style={menuStyles.iconBtn}
                    >
                      <Trash2 size={14} color="#DC2626" />
                    </Pressable>
                  </View>
                </View>
              </Pressable>
            )
          })}
        </View>

        {pageCount > 1 ? (
          <View style={menuStyles.paginationRow}>
            <Pressable
              disabled={safePage <= 1}
              onPress={() => setPage((p) => Math.max(1, p - 1))}
              style={[menuStyles.pageBtn, safePage <= 1 && { opacity: 0.5 }]}
            >
              <ChevronLeft size={14} color={safePage <= 1 ? '#CBD5E1' : '#374151'} />
              <Text style={menuStyles.pageBtnText}>{copy(locale, 'Prev', 'Trước')}</Text>
            </Pressable>
            <Text style={menuStyles.pageInfo}>
              {copy(locale, `Page ${safePage} / ${pageCount}`, `Trang ${safePage} / ${pageCount}`)} ({filtered.length})
            </Text>
            <Pressable
              disabled={safePage >= pageCount}
              onPress={() => setPage((p) => Math.min(pageCount, p + 1))}
              style={[menuStyles.pageBtn, safePage >= pageCount && { opacity: 0.5 }]}
            >
              <Text style={menuStyles.pageBtnText}>{copy(locale, 'Next', 'Sau')}</Text>
              <ChevronRight size={14} color={safePage >= pageCount ? '#CBD5E1' : '#374151'} />
            </Pressable>
          </View>
        ) : null}
      </Panel>

      {/* BOM Recipe Modal */}
      <Modal visible={Boolean(recipeDish)} transparent animationType="fade" onRequestClose={() => setRecipeDish(null)}>
        <View style={menuStyles.overlay}>
          <Pressable onPress={() => setRecipeDish(null)} style={menuStyles.backdrop} />
          <View style={[menuStyles.modal, modalShadow]}>
            <View style={menuStyles.modalHead}>
              <View style={{ flex: 1 }}>
                <Text style={menuStyles.modalTitle}>{recipeDish?.name ?? ''}</Text>
                <Text style={menuStyles.meta}>{copy(locale, 'Bill of materials recipe', 'Định mức nguyên liệu')}</Text>
              </View>
              <Pressable onPress={() => setRecipeDish(null)}><X size={18} color="#68707D" /></Pressable>
            </View>
            {recipeDish?.recipes?.length ? (
              recipeDish.recipes.map((r: any, idx: number) => (
                <View key={r.inventoryItemId ?? idx} style={menuStyles.recipeRow}>
                  <Text style={menuStyles.recipeName}>{r.inventoryItem?.itemName ?? r.inventoryItemId}</Text>
                  <Text style={menuStyles.recipeQuantity}>
                    {Number(r.quantityRequired).toFixed(3)} {r.inventoryItem?.unit ?? 'kg'}
                  </Text>
                </View>
              ))
            ) : (
              <Text style={menuStyles.meta}>{copy(locale, 'No recipe ingredients configured.', 'Chưa có nguyên liệu.')}</Text>
            )}
          </View>
        </View>
      </Modal>

      {/* Add / Edit Dish Modal */}
      <Modal visible={formOpen} transparent animationType="fade" onRequestClose={() => setFormOpen(false)}>
        <View style={menuStyles.overlay}>
          <Pressable onPress={() => setFormOpen(false)} style={menuStyles.backdrop} />
          <ScrollView style={[menuStyles.modal, modalShadow]} contentContainerStyle={{ paddingBottom: 14 }}>
            <View style={menuStyles.modalHead}>
              <Text style={menuStyles.modalTitle}>
                {editingDish ? copy(locale, 'Edit Menu Item', 'Chỉnh sửa món ăn') : copy(locale, 'Add Menu Item', 'Thêm món ăn mới')}
              </Text>
              <Pressable onPress={() => setFormOpen(false)}><X size={18} color="#68707D" /></Pressable>
            </View>

            <Text style={menuStyles.fieldLabel}>{copy(locale, 'Dish Name', 'Tên món')}</Text>
            <TextInput value={name} onChangeText={setName} placeholder="Spicy Tuna Roll" style={[menuStyles.field, webInputReset]} />

            <Text style={menuStyles.fieldLabel}>{copy(locale, 'Category', 'Danh mục')}</Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: 11 }}>
              {categoryList.map((cat: any) => (
                <Pressable
                  key={cat.id}
                  onPress={() => setCategoryId(cat.id)}
                  style={[
                    menuStyles.filter,
                    { backgroundColor: categoryId === cat.id ? '#FFF3E8' : '#F5F6F8', borderColor: categoryId === cat.id ? '#FF6B00' : 'transparent' },
                  ]}
                >
                  <Text style={{ fontSize: 10, fontWeight: '700', color: categoryId === cat.id ? '#E96500' : '#4B5563' }}>{cat.name}</Text>
                </Pressable>
              ))}
            </View>

            <View style={{ flexDirection: 'row', gap: 10 }}>
              <View style={{ flex: 1 }}>
                <Text style={menuStyles.fieldLabel}>{copy(locale, 'Price ($)', 'Giá bán ($)')}</Text>
                <TextInput value={price} onChangeText={setPrice} keyboardType="decimal-pad" placeholder="11.00" style={[menuStyles.field, webInputReset]} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={menuStyles.fieldLabel}>{copy(locale, 'Cost Price ($)', 'Giá vốn ($)')}</Text>
                <TextInput value={costPrice} onChangeText={setCostPrice} keyboardType="decimal-pad" placeholder="3.10" style={[menuStyles.field, webInputReset]} />
              </View>
            </View>

            <Text style={menuStyles.fieldLabel}>{copy(locale, 'Image URL', 'Đường dẫn hình ảnh (URL)')}</Text>
            <TextInput value={imageUrl} onChangeText={setImageUrl} placeholder="https://images.unsplash.com/..." style={[menuStyles.field, webInputReset]} />

            {imageUrl.trim() ? (
              <Image source={{ uri: imageUrl.trim() }} style={{ width: '100%', height: 110, borderRadius: 10, marginBottom: 11 }} resizeMode="cover" />
            ) : null}

            <Text style={menuStyles.fieldLabel}>{copy(locale, 'Description', 'Mô tả')}</Text>
            <TextInput value={description} onChangeText={setDescription} multiline placeholder={copy(locale, 'Dish description...', 'Mô tả món ăn...')} style={[menuStyles.field, { height: 60, paddingTop: 8 }, webInputReset]} />

            {/* Recipe Ingredients (kg) */}
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
              <Text style={menuStyles.fieldLabel}>{copy(locale, 'Recipe Ingredients (kg)', 'Nguyên liệu chế biến (kg)')}</Text>
              <Pressable onPress={addRecipeRow} style={menuStyles.addRecipeBtn}>
                <Plus size={12} color="#EA580C" />
                <Text style={menuStyles.addRecipeText}>{copy(locale, 'Add ingredient', 'Thêm nguyên liệu')}</Text>
              </Pressable>
            </View>

            {recipeRows.map((row, idx) => (
              <View key={idx} style={menuStyles.recipeInputRow}>
                <View style={{ flex: 1 }}>
                  <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 5 }}>
                    {inventoryList.map((inv: any) => (
                      <Pressable
                        key={inv.id}
                        onPress={() =>
                          setRecipeRows((prev) =>
                            prev.map((r, i) => (i === idx ? { ...r, inventoryItemId: inv.id } : r)),
                          )
                        }
                        style={[
                          menuStyles.ingChip,
                          row.inventoryItemId === inv.id && menuStyles.ingChipActive,
                        ]}
                      >
                        <Text style={[menuStyles.ingChipText, row.inventoryItemId === inv.id && { color: '#EA580C' }]}>
                          {inv.itemName}
                        </Text>
                      </Pressable>
                    ))}
                  </ScrollView>
                </View>
                <TextInput
                  value={row.quantityRequired}
                  onChangeText={(val) =>
                    setRecipeRows((prev) =>
                      prev.map((r, i) => (i === idx ? { ...r, quantityRequired: val } : r)),
                    )
                  }
                  keyboardType="decimal-pad"
                  placeholder="kg"
                  style={menuStyles.qtyInput}
                />
                <Pressable onPress={() => setRecipeRows((prev) => prev.filter((_, i) => i !== idx))} style={{ padding: 4 }}>
                  <Trash2 size={14} color="#DC2626" />
                </Pressable>
              </View>
            ))}

            <Pressable onPress={() => setIsRecommendable((v) => !v)} style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 6, marginBottom: 12 }}>
              <View style={[menuStyles.switch, { backgroundColor: isRecommendable ? '#FF6B00' : '#C7CBD1' }]}>
                <View style={[menuStyles.knob, { alignSelf: isRecommendable ? 'flex-end' : 'flex-start' }]} />
              </View>
              <Text style={menuStyles.fieldLabel}>{copy(locale, 'Mark as Recommended', 'Đánh dấu món Đề xuất')}</Text>
            </Pressable>

            {errorText ? <Text style={{ color: '#DC2626', fontSize: 11, marginBottom: 8 }}>{errorText}</Text> : null}

            <Pressable onPress={handleSave} disabled={saveMutation.isPending} style={menuStyles.addSubmit}>
              <Text style={menuStyles.addText}>{editingDish ? copy(locale, 'Save Changes', 'Lưu thay đổi') : copy(locale, 'Create Dish', 'Tạo món')}</Text>
            </Pressable>
          </ScrollView>
        </View>
      </Modal>
    </ScreenFrame>
  )
}

const menuStyles = StyleSheet.create({
  toolbar: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8, marginBottom: 11 },
  search: { minWidth: 160, flex: 1, height: 38, flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 10, borderWidth: 1, borderColor: '#ECEEF1', borderRadius: 9 },
  input: { flex: 1, fontSize: 11, color: '#111827', borderWidth: 0, backgroundColor: 'transparent' },
  add: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 12, paddingVertical: 9, borderRadius: 9, backgroundColor: '#FF6B00' },
  addText: { color: '#FFFFFF', fontSize: 11, fontWeight: '800' },
  filter: { paddingHorizontal: 10, paddingVertical: 7, borderRadius: 8, borderWidth: 1 },
  errorBanner: { padding: 12, borderRadius: 10, backgroundColor: '#FEF2F2', borderWidth: 1, borderColor: '#FECACA', marginBottom: 12 },
  errorBannerText: { color: '#DC2626', fontSize: 11, fontWeight: '600' },
  cardGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 14 },
  card: { borderRadius: 16, borderWidth: 1, borderColor: '#ECEEF1', backgroundColor: '#FFFFFF', overflow: 'hidden' },
  imageWrap: { position: 'relative', height: 158, backgroundColor: '#F3F4F6' },
  cardImage: { width: '100%', height: '100%' },
  badgeStack: { position: 'absolute', top: 10, left: 10, gap: 6, alignItems: 'flex-start' },
  catBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999, backgroundColor: 'rgba(17,24,39,0.78)' },
  catBadgeText: { color: '#FFFFFF', fontSize: 10, fontWeight: '700' },
  recBadge: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 9, paddingVertical: 4, borderRadius: 999, backgroundColor: '#F97316' },
  recBadgeText: { color: '#FFFFFF', fontSize: 10, fontWeight: '700' },
  cardBody: { padding: 14 },
  titleRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  cardTitle: { flex: 1, fontSize: 15, fontWeight: '800', color: '#111827' },
  cardPrice: { fontSize: 15, fontWeight: '800', color: '#111827' },
  cardDesc: { fontSize: 11, color: '#6B7280', marginTop: 6, minHeight: 30, lineHeight: 16 },
  costBox: { marginTop: 10, padding: 10, borderRadius: 10, backgroundColor: '#F9FAFB', borderWidth: 1, borderColor: '#F1F5F9' },
  costRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 },
  costText: { fontSize: 10, fontWeight: '700', color: '#4B5563' },
  marginText: { fontSize: 10, fontWeight: '800', color: '#15803D' },
  progressTrack: { height: 5, borderRadius: 4, backgroundColor: '#E5E7EB', overflow: 'hidden' },
  progressFill: { height: '100%', borderRadius: 4, backgroundColor: '#16A34A' },
  actionsRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 12 },
  stockBtn: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 5, height: 34, borderRadius: 9, borderWidth: 1 },
  stockBtnText: { fontSize: 11, fontWeight: '700' },
  ingredBtn: { flexDirection: 'row', alignItems: 'center', gap: 5, height: 34, paddingHorizontal: 10, borderRadius: 9, borderWidth: 1, borderColor: '#FDE68A', backgroundColor: '#FFFBEB' },
  ingredBtnText: { fontSize: 11, fontWeight: '700', color: '#B45309' },
  iconBtn: { width: 34, height: 34, alignItems: 'center', justifyContent: 'center', borderRadius: 9, borderWidth: 1, borderColor: '#E5E7EB', backgroundColor: '#FFFFFF' },
  paginationRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 16, paddingTop: 12, borderTopWidth: 1, borderColor: '#F0F1F3' },
  pageBtn: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 10, paddingVertical: 7, borderRadius: 8, borderWidth: 1, borderColor: '#E5E7EB', backgroundColor: '#FFFFFF' },
  pageBtnText: { fontSize: 10, fontWeight: '700', color: '#374151' },
  pageInfo: { fontSize: 10, fontWeight: '700', color: '#6B7280' },
  meta: { fontSize: 10, color: '#9298A3', marginTop: 4 },
  switch: { width: 34, height: 20, justifyContent: 'center', borderRadius: 10, padding: 2 },
  knob: { width: 16, height: 16, borderRadius: 8, backgroundColor: '#FFFFFF' },
  overlay: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 16, backgroundColor: 'rgba(15,15,18,.4)' },
  backdrop: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0 },
  modal: { width: '100%', maxWidth: 520, maxHeight: '92%', padding: 20, borderRadius: 16, backgroundColor: '#FFFFFF' },
  modalHead: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 14 },
  modalTitle: { fontSize: 16, fontWeight: '800', color: '#0F0F12' },
  recipeRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 10, borderTopWidth: 1, borderColor: '#F0F1F3' },
  recipeName: { fontSize: 12, fontWeight: '700', color: '#2C3139' },
  recipeQuantity: { fontSize: 12, fontWeight: '800', color: '#FF6B00' },
  fieldLabel: { fontSize: 11, fontWeight: '700', color: '#4B5563', marginBottom: 5 },
  field: { height: 38, borderWidth: 1, borderColor: '#E5E7EB', borderRadius: 8, paddingHorizontal: 10, marginBottom: 11, color: '#111827', backgroundColor: '#FFFFFF' },
  addRecipeBtn: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 8, paddingVertical: 4, borderRadius: 7, backgroundColor: '#FFF3E8' },
  addRecipeText: { fontSize: 10, fontWeight: '700', color: '#EA580C' },
  recipeInputRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 8, padding: 8, borderRadius: 9, borderWidth: 1, borderColor: '#ECEEF1', backgroundColor: '#FAFAFA' },
  ingChip: { paddingHorizontal: 8, paddingVertical: 5, borderRadius: 6, borderWidth: 1, borderColor: '#E5E7EB', backgroundColor: '#FFFFFF' },
  ingChipActive: { borderColor: '#FF6B00', backgroundColor: '#FFF3E8' },
  ingChipText: { fontSize: 10, fontWeight: '600', color: '#4B5563' },
  qtyInput: { width: 64, height: 32, borderWidth: 1, borderColor: '#E5E7EB', borderRadius: 7, paddingHorizontal: 8, fontSize: 11, color: '#111827', backgroundColor: '#FFFFFF', textAlign: 'right' },
  addSubmit: { padding: 12, borderRadius: 9, alignItems: 'center', backgroundColor: '#FF6B00', marginTop: 4 },
})
