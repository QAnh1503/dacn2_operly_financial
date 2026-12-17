'use client'

import { useMemo, useState } from 'react'
import { Modal, Platform, Pressable, StyleSheet, Text, TextInput, View, type ViewStyle } from 'react-native'
import { Search, X } from 'lucide-react-native'
import { ingredientTranslations, menuDishTranslations, type Locale } from '../../../i18n/translations'
import { menuDishes } from '../../../data/menuForecast'
import { copy, Panel, ScreenFrame, Stat, styles, Tag } from '../ai/shared'

type MenuItem = {
  menu_item_id: string
  sku: string
  name: string
  category: string
  price: number
  cost_price: number
  is_available: boolean
  is_recommendable: boolean
  recipes: { inventory_item: string; quantity_required: number; unit: string }[]
}

const seed: MenuItem[] = menuDishes.map((dish) => ({
  menu_item_id: dish.sku,
  sku: dish.sku,
  name: dish.name,
  category: dish.category,
  price: dish.price,
  cost_price: Math.round(dish.price * (dish.sku === 'CG-03' || dish.sku === 'BB-02' ? 0.54 : 0.36)),
  is_available: true,
  is_recommendable: ['PB-01', 'GC-04', 'TD-08'].includes(dish.sku),
  recipes: dish.recipe.map((recipe) => ({
    inventory_item: recipe.ingredient,
    quantity_required: recipe.quantity,
    unit: recipe.unit,
  })),
}))

const categories = ['All', 'Appetizers', 'Noodles & Pho', 'Rice & Hotpot', 'Beverages']
const formatPrice = (amount: number) => `₫${amount.toLocaleString('en-US')}`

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
  const [items, setItems] = useState(seed)
  const [category, setCategory] = useState('All')
  const [query, setQuery] = useState('')
  const [selected, setSelected] = useState<MenuItem | null>(null)
  const [addOpen, setAddOpen] = useState(false)
  const [newName, setNewName] = useState('')
  const [newPrice, setNewPrice] = useState('')

  const shown = useMemo(
    () =>
      items.filter(
        (item) =>
          (category === 'All' || item.category === category) &&
          (menuDishTranslations[locale][item.sku] ?? item.name).toLowerCase().includes(query.toLowerCase()),
      ),
    [items, category, query, locale],
  )

  const toggleAvailable = (sku: string) =>
    setItems((previous) =>
      previous.map((item) => (item.sku === sku ? { ...item, is_available: !item.is_available } : item)),
    )

  const addDish = () => {
    const amount = Number(newPrice)
    if (!newName.trim() || !Number.isFinite(amount) || amount <= 0) return
    const sku = `NEW-${String(items.length + 1).padStart(2, '0')}`
    setItems((previous) => [
      {
        menu_item_id: sku,
        sku,
        name: newName.trim(),
        category: 'Appetizers',
        price: amount,
        cost_price: Math.round(amount * 0.36),
        is_available: true,
        is_recommendable: false,
        recipes: [],
      },
      ...previous,
    ])
    setNewName('')
    setNewPrice('')
    setAddOpen(false)
  }

  const categoryLabel = (value: string) =>
    locale === 'VI'
      ? ({
          All: 'Tất cả',
          Appetizers: 'Món khai vị',
          'Noodles & Pho': 'Mì & phở',
          'Rice & Hotpot': 'Cơm & lẩu',
          Beverages: 'Đồ uống',
        } as Record<string, string>)[value] ?? value
      : value

  const avgMargin = Math.round(
    items.reduce((sum, item) => sum + ((item.price - item.cost_price) / item.price) * 100, 0) /
      Math.max(1, items.length),
  )

  return (
    <ScreenFrame
      locale={locale}
      title={copy(locale, 'Menu Management', 'Quản lý thực đơn')}
      subtitle={copy(
        locale,
        'Categories, pricing, availability, recommendations, and recipe BOMs.',
        'Danh mục, giá bán, tình trạng phục vụ, đề xuất và định mức công thức.',
      )}
    >
      <View style={styles.statGrid}>
        <Stat
          label={copy(locale, 'Menu items', 'Số món')}
          value={`${items.length}`}
          detail={copy(locale, 'Across all categories', 'Trong tất cả danh mục')}
        />
        <Stat
          label={copy(locale, 'Available now', 'Đang phục vụ')}
          value={`${items.filter((item) => item.is_available).length}`}
          detail={copy(locale, 'Menu items enabled', 'Món đang bật')}
        />
        <Stat
          label={copy(locale, 'Average gross margin', 'Biên lợi nhuận gộp trung bình')}
          value={`${avgMargin}%`}
          detail={copy(locale, 'Price less recipe cost', 'Giá bán trừ giá vốn công thức')}
        />
      </View>

      <Panel title={copy(locale, 'Menu catalog', 'Danh mục thực đơn')}>
        <View style={menuStyles.toolbar}>
          <View style={menuStyles.search}>
            <Search size={14} color="#9298A3" />
            <TextInput
              accessibilityLabel={copy(locale, 'Search dishes', 'Tìm món')}
              placeholder={copy(locale, 'Search dishes...', 'Tìm món...')}
              placeholderTextColor="#9298A3"
              value={query}
              onChangeText={setQuery}
              style={[menuStyles.input, webInputReset]}
            />
          </View>
          <Pressable
            accessibilityRole="button"
            onPress={() => setAddOpen(true)}
            style={({ pressed }: { pressed: boolean }) => [
              menuStyles.add,
              { transform: [{ scale: pressed ? 0.98 : 1 }] },
            ]}
          >
            <Text style={menuStyles.addText}>+ {copy(locale, 'Add Dish', 'Thêm món')}</Text>
          </Pressable>
        </View>

        <View style={[styles.row, { flexWrap: 'wrap', gap: 6, marginBottom: 12 }]}>
          {categories.map((option) => (
            <Pressable
              key={option}
              accessibilityRole="button"
              accessibilityState={{ selected: category === option }}
              onPress={() => setCategory(option)}
              style={({ pressed, hovered }: { pressed: boolean; hovered?: boolean }) => [
                menuStyles.filter,
                {
                  backgroundColor: category === option ? '#FFF3E8' : hovered ? '#F9FAFB' : '#F5F6F8',
                  borderColor: category === option || hovered ? '#FF6B00' : 'transparent',
                  transform: [{ scale: pressed ? 0.98 : 1 }],
                },
              ]}
            >
              <Text style={{ fontSize: 9, fontWeight: '700', color: category === option ? '#E96500' : '#707784' }}>
                {categoryLabel(option)}
              </Text>
            </Pressable>
          ))}
        </View>

        {shown.map((item) => {
          const margin = Math.round(((item.price - item.cost_price) / item.price) * 100)
          return (
            <View key={item.menu_item_id} style={menuStyles.item}>
              <View style={{ flex: 1, minWidth: 135 }}>
                <Text style={menuStyles.name}>{menuDishTranslations[locale][item.sku] ?? item.name}</Text>
                <Text style={menuStyles.meta}>
                  {item.sku} · {categoryLabel(item.category)}
                </Text>
                <Text style={menuStyles.prices}>
                  {copy(locale, 'Price', 'Giá')}: {formatPrice(item.price)} · {copy(locale, 'Cost', 'Giá vốn')}:{' '}
                  {formatPrice(item.cost_price)}
                </Text>
              </View>

              <View style={menuStyles.margin}>
                <Text style={menuStyles.marginValue}>{margin}%</Text>
                <Text style={menuStyles.meta}>{copy(locale, 'margin', 'biên')}</Text>
              </View>

              <View style={menuStyles.flags}>
                {item.is_recommendable ? (
                  <Tag tone="orange">{copy(locale, 'Featured', 'Đề xuất')}</Tag>
                ) : null}
                <Pressable
                  accessibilityRole="switch"
                  accessibilityState={{ checked: item.is_available }}
                  accessibilityLabel={`${copy(locale, 'Available', 'Đang phục vụ')}: ${item.name}`}
                  onPress={() => toggleAvailable(item.sku)}
                  style={[menuStyles.switch, { backgroundColor: item.is_available ? '#16A34A' : '#C7CBD1' }]}
                >
                  <View style={[menuStyles.knob, { alignSelf: item.is_available ? 'flex-end' : 'flex-start' }]} />
                </Pressable>
              </View>

              <Pressable accessibilityRole="button" onPress={() => setSelected(item)} style={menuStyles.recipeButton}>
                <Text style={menuStyles.recipeText}>{copy(locale, 'View BOM Recipe', 'Xem công thức BOM')}</Text>
              </Pressable>
            </View>
          )
        })}
      </Panel>

      <Modal visible={Boolean(selected)} transparent animationType="fade" onRequestClose={() => setSelected(null)}>
        <View style={menuStyles.overlay}>
          <Pressable
            accessibilityLabel={copy(locale, 'Close recipe', 'Đóng công thức')}
            onPress={() => setSelected(null)}
            style={menuStyles.backdrop}
          />
          <View style={[menuStyles.modal, modalShadow]}>
            <View style={menuStyles.modalHead}>
              <View style={{ flex: 1 }}>
                <Text style={menuStyles.modalTitle}>
                  {selected ? (menuDishTranslations[locale][selected.sku] ?? selected.name) : ''}
                </Text>
                <Text style={menuStyles.meta}>
                  {selected?.sku} · {copy(locale, 'Bill of materials recipe', 'Định mức nguyên liệu')}
                </Text>
              </View>
              <Pressable accessibilityLabel={copy(locale, 'Close', 'Đóng')} onPress={() => setSelected(null)}>
                <X size={18} color="#68707D" />
              </Pressable>
            </View>
            {selected?.recipes.length ? (
              selected.recipes.map((recipe) => (
                <View key={recipe.inventory_item} style={menuStyles.recipeRow}>
                  <Text style={menuStyles.recipeName}>
                    {ingredientTranslations[locale][recipe.inventory_item] ?? recipe.inventory_item}
                  </Text>
                  <Text style={menuStyles.recipeQuantity}>
                    {recipe.quantity_required.toFixed(3)} {recipe.unit}
                  </Text>
                </View>
              ))
            ) : (
              <Text style={menuStyles.meta}>
                {copy(
                  locale,
                  'Recipe ingredients can be added when the dish is created.',
                  'Có thể thêm nguyên liệu khi tạo món.',
                )}
              </Text>
            )}
          </View>
        </View>
      </Modal>

      <Modal visible={addOpen} transparent animationType="fade" onRequestClose={() => setAddOpen(false)}>
        <View style={menuStyles.overlay}>
          <Pressable
            accessibilityLabel={copy(locale, 'Close add dish', 'Đóng thêm món')}
            onPress={() => setAddOpen(false)}
            style={menuStyles.backdrop}
          />
          <View style={[menuStyles.modal, modalShadow]}>
            <View style={menuStyles.modalHead}>
              <Text style={menuStyles.modalTitle}>{copy(locale, 'Add menu item', 'Thêm món ăn')}</Text>
              <Pressable accessibilityLabel={copy(locale, 'Close', 'Đóng')} onPress={() => setAddOpen(false)}>
                <X size={18} color="#68707D" />
              </Pressable>
            </View>

            <Text style={menuStyles.fieldLabel}>{copy(locale, 'Dish name', 'Tên món')}</Text>
            <TextInput
              accessibilityLabel={copy(locale, 'Dish name', 'Tên món')}
              value={newName}
              onChangeText={setNewName}
              placeholder={copy(locale, 'Enter dish name', 'Nhập tên món')}
              placeholderTextColor="#9CA3AF"
              style={[menuStyles.field, webInputReset]}
            />

            <Text style={menuStyles.fieldLabel}>{copy(locale, 'Price (VND)', 'Giá (VND)')}</Text>
            <TextInput
              accessibilityLabel={copy(locale, 'Price (VND)', 'Giá (VND)')}
              value={newPrice}
              onChangeText={setNewPrice}
              keyboardType="numeric"
              placeholder="0"
              placeholderTextColor="#9CA3AF"
              style={[menuStyles.field, webInputReset]}
            />

            <Pressable accessibilityRole="button" onPress={addDish} style={menuStyles.addSubmit}>
              <Text style={menuStyles.addText}>{copy(locale, 'Create Dish', 'Tạo món')}</Text>
            </Pressable>
          </View>
        </View>
      </Modal>
    </ScreenFrame>
  )
}

const menuStyles = StyleSheet.create({
  toolbar: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8, marginBottom: 11 },
  search: {
    minWidth: 160,
    flex: 1,
    height: 36,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 10,
    borderWidth: 1,
    borderColor: '#ECEEF1',
    borderRadius: 9,
  },
  input: { flex: 1, fontSize: 10, color: '#111827', borderWidth: 0, backgroundColor: 'transparent' },
  add: { paddingHorizontal: 11, paddingVertical: 9, borderRadius: 9, backgroundColor: '#FF6B00' },
  addText: { color: '#FFFFFF', fontSize: 9, fontWeight: '800' },
  filter: { paddingHorizontal: 9, paddingVertical: 7, borderRadius: 8, borderWidth: 1 },
  item: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 12,
    borderTopWidth: 1,
    borderColor: '#F0F1F3',
  },
  name: { fontSize: 11, fontWeight: '800', color: '#0F0F12' },
  meta: { fontSize: 9, color: '#9298A3', marginTop: 4 },
  prices: { fontSize: 9, color: '#616976', marginTop: 5 },
  margin: { width: 52, alignItems: 'center' },
  marginValue: { fontSize: 12, fontWeight: '800', color: '#0F0F12' },
  flags: { flexDirection: 'row', alignItems: 'center', gap: 7 },
  switch: { width: 32, height: 18, justifyContent: 'center', borderRadius: 10, padding: 2 },
  knob: { width: 14, height: 14, borderRadius: 8, backgroundColor: '#FFFFFF' },
  recipeButton: { paddingHorizontal: 9, paddingVertical: 7, borderRadius: 8, backgroundColor: '#FFF3E8' },
  recipeText: { fontSize: 8, fontWeight: '700', color: '#D85D00' },
  overlay: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 16, backgroundColor: 'rgba(15,15,18,.4)' },
  backdrop: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0 },
  modal: { width: '100%', maxWidth: 430, padding: 18, borderRadius: 16, backgroundColor: '#FFFFFF' },
  modalHead: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 13 },
  modalTitle: { fontSize: 15, fontWeight: '800', color: '#0F0F12' },
  recipeRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 10, borderTopWidth: 1, borderColor: '#F0F1F3' },
  recipeName: { fontSize: 10, fontWeight: '700', color: '#2C3139' },
  recipeQuantity: { fontSize: 10, fontWeight: '800', color: '#FF6B00' },
  fieldLabel: { fontSize: 10, fontWeight: '700', color: '#4B5563', marginBottom: 5 },
  field: {
    height: 38,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: 8,
    paddingHorizontal: 10,
    marginBottom: 11,
    color: '#111827',
    backgroundColor: '#FFFFFF',
  },
  addSubmit: { padding: 11, borderRadius: 9, alignItems: 'center', backgroundColor: '#FF6B00', marginTop: 4 },
})