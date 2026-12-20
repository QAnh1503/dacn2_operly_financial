import { useMemo, useState } from 'react'
import {
  ActivityIndicator,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  useWindowDimensions,
} from 'react-native'
import { useNavigation } from '@react-navigation/native'
import { useQuery } from '@tanstack/react-query'
import { Menu, Search } from 'lucide-react-native'
import ChefSidebar from '@/components/kitchen/ChefSidebar'
import { useAuth } from '@/hooks/useAuth'
import { inventoryService } from '@/services/modules/inventoryService'
import { menuService } from '@/services/modules/menuService'

const PAGE_SIZE = 12
const colors = { ink: '#20351B', green: '#0F766E', border: '#DDE5DC', muted: '#64748B', bg: '#F7F8F4' }

export default function MenuInventoryScreen() {
  const navigation = useNavigation<any>()
  const { width } = useWindowDimensions()
  const { user } = useAuth()
  const desktop = width >= 900
  const [section, setSection] = useState<'menu' | 'inventory'>('menu')
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [sidebarVisible, setSidebarVisible] = useState(false)

  const menuQuery = useQuery({
    queryKey: ['chef', 'menu', page, search],
    queryFn: () => menuService.getKitchenPage({ page, pageSize: PAGE_SIZE, search: search.trim() || undefined }),
    enabled: section === 'menu',
  })
  const inventoryQuery = useQuery({
    queryKey: ['chef', 'inventory'],
    queryFn: inventoryService.getAll,
    enabled: section === 'inventory',
  })

  const inventory = useMemo(() => {
    const rows = inventoryQuery.data ?? []
    const term = search.trim().toLowerCase()
    const filtered = term
      ? rows.filter((row) => `${row.itemName} ${row.unit} ${row.category ?? ''}`.toLowerCase().includes(term))
      : rows
    const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
    const safePage = Math.min(page, pageCount)
    return { pageCount, rows: filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE) }
  }, [inventoryQuery.data, page, search])

  const menuPageCount = Math.max(1, menuQuery.data?.pagination.pageCount ?? 1)
  const pageCount = section === 'menu' ? menuPageCount : inventory.pageCount
  const currentRows = section === 'menu' ? menuQuery.data?.data ?? [] : inventory.rows
  const loading = section === 'menu' ? menuQuery.isLoading : inventoryQuery.isLoading
  const error = section === 'menu' ? menuQuery.isError : inventoryQuery.isError

  const navigate = (key: string) => {
    setSidebarVisible(false)
    const routes: Record<string, string> = { dashboard: 'KitchenDashboard', queue: 'KitchenQueue', menuInventory: 'KitchenMenuInventory' }
    if (routes[key]) navigation.navigate(routes[key])
  }
  const selectSection = (next: 'menu' | 'inventory') => {
    setSection(next)
    setSearch('')
    setPage(1)
  }
  const changeSearch = (value: string) => {
    setSearch(value)
    setPage(1)
  }

  return (
    <View style={styles.root}>
      {desktop ? (
        <View style={styles.sidebar}>
          <ChefSidebar activeKey="menuInventory" onNavigate={navigate} chefName={user?.fullName} />
        </View>
      ) : null}
      <View style={styles.main}>
        <View style={styles.topbar}>
          {!desktop ? <Pressable onPress={() => setSidebarVisible(true)} style={styles.menuButton} accessibilityLabel="Open navigation"><Menu color={colors.ink} /></Pressable> : null}
          <View style={{ flex: 1 }}>
            <Text style={styles.title}>Menu &amp; Inventory · Thực đơn &amp; Kho</Text>
            <Text style={styles.subtitle}>Live restaurant data · Dữ liệu trực tiếp từ hệ thống</Text>
          </View>
        </View>

        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <View style={styles.tabs}>
            <Pressable accessibilityRole="tab" accessibilityState={{ selected: section === 'menu' }} onPress={() => selectSection('menu')} style={[styles.tab, section === 'menu' && styles.activeTab]}>
              <Text style={[styles.tabText, section === 'menu' && styles.activeTabText]}>Menu · Thực đơn</Text>
            </Pressable>
            <Pressable accessibilityRole="tab" accessibilityState={{ selected: section === 'inventory' }} onPress={() => selectSection('inventory')} style={[styles.tab, section === 'inventory' && styles.activeTab]}>
              <Text style={[styles.tabText, section === 'inventory' && styles.activeTabText]}>Inventory · Kho</Text>
            </Pressable>
          </View>

          <View style={styles.searchBox}>
            <Search size={18} color={colors.muted} />
            <TextInput value={search} onChangeText={changeSearch} placeholder={section === 'menu' ? 'Search menu items · Tìm món ăn' : 'Search ingredients · Tìm nguyên liệu'} placeholderTextColor="#84908A" style={styles.searchInput} returnKeyType="search" />
          </View>

          {section === 'inventory' ? (
            <View style={styles.purchaseRow}>
              <View style={{ flex: 1 }}>
                <Text style={styles.sectionTitle}>Stock · Tồn kho</Text>
                <Text style={styles.caption}>Purchase orders are not enabled for this role. · Tài khoản đầu bếp chưa có quyền tạo đơn mua hàng.</Text>
              </View>
              <Pressable disabled style={[styles.purchaseButton, styles.disabledButton]} accessibilityState={{ disabled: true }}>
                <Text style={styles.purchaseButtonText}>New Purchase Order</Text>
              </Pressable>
            </View>
          ) : <Text style={styles.sectionTitle}>Menu items · Danh sách món</Text>}

          {loading ? <ActivityIndicator color={colors.green} style={{ marginVertical: 30 }} /> : null}
          {error ? <Text accessibilityRole="alert" style={styles.error}>Could not load live data. Check the API connection and try again. · Không tải được dữ liệu. Hãy kiểm tra kết nối API.</Text> : null}
          {!loading && !error && currentRows.length === 0 ? <Text style={styles.empty}>No records found. · Không có dữ liệu phù hợp.</Text> : null}

          {section === 'menu' && !loading && !error ? (currentRows as NonNullable<typeof menuQuery.data>['data']).map((item) => (
            <View key={item.id} style={styles.card}>
              <View style={{ flex: 1 }}>
                <Text style={styles.cardTitle}>{item.name}</Text>
                <Text style={styles.caption}>{item.category.name}{item.description ? ` · ${item.description}` : ''}</Text>
                <Text style={styles.value}>{Number(item.price).toLocaleString()} ₫</Text>
              </View>
              <Text style={[styles.status, item.isAvailable ? styles.available : styles.unavailable]}>{item.isAvailable ? 'Available · Có bán' : 'Unavailable · Tạm ngưng'}</Text>
            </View>
          )) : null}

          {section === 'inventory' && !loading && !error ? inventory.rows.map((item) => (
            <View key={item.id} style={styles.card}>
              <View style={{ flex: 1 }}>
                <Text style={styles.cardTitle}>{item.itemName}</Text>
                <Text style={styles.caption}>{item.category || '—'}</Text>
              </View>
              <View style={styles.stockValue}>
                <Text style={styles.value}>{item.currentStock} {item.unit}</Text>
                <Text style={[styles.status, item.isLow ? styles.unavailable : styles.available]}>{item.isLow ? 'Low stock · Sắp hết' : 'In stock · Còn hàng'}</Text>
              </View>
            </View>
          )) : null}

          <View style={styles.pagination}>
            <Pressable disabled={page <= 1} onPress={() => setPage((value) => Math.max(1, value - 1))} style={[styles.pageButton, page <= 1 && styles.disabledButton]}><Text style={styles.pageText}>Previous · Trước</Text></Pressable>
            <Text style={styles.caption}>Page {page} of {pageCount} · Trang {page}/{pageCount}</Text>
            <Pressable disabled={page >= pageCount} onPress={() => setPage((value) => Math.min(pageCount, value + 1))} style={[styles.pageButton, page >= pageCount && styles.disabledButton]}><Text style={styles.pageText}>Next · Tiếp</Text></Pressable>
          </View>
        </ScrollView>
      </View>

      <Modal visible={sidebarVisible} transparent animationType="fade" onRequestClose={() => setSidebarVisible(false)}>
        <View style={styles.drawerOverlay}>
          <Pressable style={styles.drawerBackdrop} onPress={() => setSidebarVisible(false)} />
          <View style={styles.drawer}><ChefSidebar activeKey="menuInventory" onNavigate={navigate} onClose={() => setSidebarVisible(false)} chefName={user?.fullName} /></View>
        </View>
      </Modal>
    </View>
  )
}

const styles = StyleSheet.create({
  root: { flex: 1, flexDirection: 'row', backgroundColor: colors.bg, minHeight: 0 },
  sidebar: { width: 260, backgroundColor: '#111827' },
  main: { flex: 1, minWidth: 0, minHeight: 0 },
  topbar: { minHeight: 76, flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 22, backgroundColor: '#FFFFFF', borderBottomWidth: 1, borderBottomColor: colors.border },
  menuButton: { width: 42, height: 42, borderRadius: 10, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.bg },
  title: { color: colors.ink, fontSize: 20, fontWeight: '800' },
  subtitle: { marginTop: 4, color: colors.muted, fontSize: 12 },
  content: { width: '100%', maxWidth: 1100, alignSelf: 'center', padding: 20, gap: 12 },
  tabs: { flexDirection: 'row', gap: 8 },
  tab: { flex: 1, minHeight: 44, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 10, borderRadius: 10, backgroundColor: '#E8ECE7' },
  activeTab: { backgroundColor: colors.green },
  tabText: { color: colors.ink, fontWeight: '700', fontSize: 13 },
  activeTabText: { color: '#FFFFFF' },
  searchBox: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 48, paddingHorizontal: 14, borderRadius: 10, borderWidth: 1, borderColor: colors.border, backgroundColor: '#FFFFFF' },
  searchInput: { flex: 1, minWidth: 0, color: colors.ink, paddingVertical: 10 },
  purchaseRow: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 12 },
  sectionTitle: { color: colors.ink, fontSize: 16, fontWeight: '800', marginVertical: 4 },
  caption: { color: colors.muted, fontSize: 12, lineHeight: 18 },
  purchaseButton: { minHeight: 42, justifyContent: 'center', paddingHorizontal: 14, borderRadius: 9, backgroundColor: colors.green },
  purchaseButtonText: { color: '#FFFFFF', fontWeight: '700', fontSize: 12 },
  disabledButton: { opacity: 0.48 },
  card: { flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 78, padding: 15, borderWidth: 1, borderColor: colors.border, borderRadius: 12, backgroundColor: '#FFFFFF' },
  cardTitle: { color: colors.ink, fontSize: 15, fontWeight: '700' },
  value: { color: colors.green, fontSize: 14, fontWeight: '800', marginTop: 5 },
  status: { alignSelf: 'center', overflow: 'hidden', borderRadius: 20, paddingHorizontal: 10, paddingVertical: 5, fontSize: 11, fontWeight: '700' },
  available: { color: '#087847', backgroundColor: '#DDF8E8' },
  unavailable: { color: '#A32020', backgroundColor: '#FCE2E2' },
  stockValue: { alignItems: 'flex-end' },
  pagination: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8, marginVertical: 8 },
  pageButton: { minHeight: 38, justifyContent: 'center', paddingHorizontal: 12, borderRadius: 8, backgroundColor: '#E8ECE7' },
  pageText: { color: colors.ink, fontSize: 12, fontWeight: '700' },
  empty: { padding: 24, textAlign: 'center', color: colors.muted },
  error: { padding: 15, color: '#A32020', backgroundColor: '#FCE2E2', borderRadius: 9 },
  drawerOverlay: { flex: 1, flexDirection: 'row', backgroundColor: 'rgba(12,20,12,.45)' },
  drawerBackdrop: { flex: 1 },
  drawer: { width: 280, backgroundColor: '#111827' },
})
