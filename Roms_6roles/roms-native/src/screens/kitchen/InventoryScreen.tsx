
import React, { useMemo, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { inventoryService } from '@/services/modules/inventoryService'
import {
  Alert,
  Image,
  Modal,
  Pressable,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  View,
  useWindowDimensions,
} from 'react-native'
import { useNavigation } from '@react-navigation/native'
import {
  Search,
  Bell,
  SlidersHorizontal,
  ShoppingCart,
  AlertTriangle,
  Package,
  TrendingDown,
  Warehouse,
  Menu,
  X,
  ChevronRight,
} from 'lucide-react-native'

import ChefSidebar from '@/components/kitchen/ChefSidebar'

/* =========================================================
 * TYPES
 * ========================================================= */

type StorageZone = 'Proteins' | 'Pantry' | 'Perishables'

interface CriticalItem {
  id: string
  name: string
  estRunout: string
  quantity: string
  image: string
}

interface StockCard {
  id: string
  name: string
  location: string
  quantity: string
  status: 'Optimal' | 'Reorder'
  image: string
  zone: StorageZone
}

/* =========================================================
 * SAMPLE DATA
 * ========================================================= */

const CRITICAL_ITEMS: CriticalItem[] = [
  {
    id: 'c-1',
    name: 'A5 WAGYU STRIPLOIN',
    estRunout: 'Tonight',
    quantity: '1.2kg',
    image:
      'https://images.unsplash.com/photo-1544025162-d76694265947?w=200&auto=format&fit=crop&q=80',
  },
  {
    id: 'c-2',
    name: 'PERIGORD TRUFFLES',
    estRunout: 'Tomorrow',
    quantity: '45g',
    image:
      'https://images.unsplash.com/photo-1633964913295-ceb43826e7c9?w=200&auto=format&fit=crop&q=80',
  },
]

const STOCK_CARDS: StockCard[] = [
  {
    id: 's-1',
    name: 'Diver Scallops',
    location: 'WALK-IN 1',
    quantity: '12 kg',
    status: 'Optimal',
    image:
      'https://images.unsplash.com/photo-1532550907401-a500c9a57435?w=400&auto=format&fit=crop&q=80',
    zone: 'Proteins',
  },
  {
    id: 's-2',
    name: 'Heirloom Tomatoes',
    location: 'PREP FRIDGE',
    quantity: '4 kg',
    status: 'Reorder',
    image:
      'https://images.unsplash.com/photo-1592924357228-91a4daadcfea?w=400&auto=format&fit=crop&q=80',
    zone: 'Perishables',
  },
  {
    id: 's-3',
    name: 'Beluga Caviar',
    location: 'SAFE',
    quantity: '250 g',
    status: 'Optimal',
    image:
      'https://images.unsplash.com/photo-1534483509719-3feaee7c30da?w=400&auto=format&fit=crop&q=80',
    zone: 'Pantry',
  },
]

const ZONES: StorageZone[] = [
  'Proteins',
  'Pantry',
  'Perishables',
]

/* =========================================================
 * COLORS
 * ========================================================= */

const COLORS = {
  background: '#F8FAFC',
  white: '#FFFFFF',
  heading: '#111827',
  text: '#334155',
  muted: '#64748B',
  border: '#E2E8F0',
  navy: '#111827',
  orange: '#F97316',
  orangeLight: '#FFF7ED',
  brown: '#8B5A19',
  brownLight: '#F5F1E8',
  amber: '#F59E0B',
  red: '#A12020',
  redLight: '#FEF2F2',
  redBorder: '#FECACA',
  green: '#15803D',
}

/* =========================================================
 * ZONE SELECTOR
 * ========================================================= */

interface ZoneSelectorProps {
  activeZone: StorageZone
  onChange: (zone: StorageZone) => void
}

function ZoneSelector({
  activeZone,
  onChange,
}: ZoneSelectorProps) {
  return (
    <View style={styles.zoneSelector}>
      {ZONES.map((zone) => {
        const active = activeZone === zone

        return (
          <Pressable
            key={zone}
            onPress={() => onChange(zone)}
            style={[
              styles.zoneButton,
              active && styles.zoneButtonActive,
            ]}
          >
            <Text
              numberOfLines={1}
              style={[
                styles.zoneButtonText,
                active && styles.zoneButtonTextActive,
              ]}
            >
              {zone}
            </Text>
          </Pressable>
        )
      })}
    </View>
  )
}

/* =========================================================
 * CRITICAL ITEM CARD
 * ========================================================= */

function CriticalItemCard({ item }: { item: CriticalItem }) {
  return (
    <View style={styles.criticalItemCard}>
      <Image
        source={{ uri: item.image }}
        style={styles.criticalImage}
        resizeMode="cover"
      />

      <View style={styles.criticalInfo}>
        <Text style={styles.criticalName} numberOfLines={2}>
          {item.name}
        </Text>

        <Text style={styles.criticalRunout}>
          Est. runout:{' '}
          <Text style={styles.criticalRunoutValue}>
            {item.estRunout}
          </Text>
        </Text>
      </View>

      <Text style={styles.criticalQuantity}>
        {item.quantity}
      </Text>
    </View>
  )
}

/* =========================================================
 * STORAGE CAPACITY
 * ========================================================= */

function StorageCapacity({
  activeZone,
}: {
  activeZone: StorageZone
}) {
  const zoneDetails: Record<
    StorageZone,
    { percentage: string; label: string }
  > = {
    Proteins: {
      percentage: '80%',
      label: 'PROTEINS',
    },
    Pantry: {
      percentage: '82%',
      label: 'TOTAL CAPACITY',
    },
    Perishables: {
      percentage: '28%',
      label: 'PERISHABLES',
    },
  }

  const selected = zoneDetails[activeZone]

  return (
    <View style={styles.capacityContainer}>
      <View style={styles.ringWrapper}>
        <View style={styles.outerRing} />
        <View style={styles.middleRing} />

        <View style={styles.innerRing}>
          <Text style={styles.capacityPercentage}>
            {selected.percentage}
          </Text>
          <Text style={styles.capacityLabel}>
            {selected.label}
          </Text>
        </View>

        <View style={styles.proteinLabel}>
          <Text style={styles.ringValue}>80%</Text>
          <Text style={styles.ringLabel}>PROTEINS</Text>
        </View>

        <View style={styles.perishableLabel}>
          <Text style={styles.ringValue}>28%</Text>
          <Text style={styles.ringLabel}>PERISHABLES</Text>
        </View>
      </View>

      <View style={styles.selectedZoneInfo}>
        <Text style={styles.selectedZoneTitle}>
          {activeZone} capacity
        </Text>
        <Text style={styles.selectedZoneValue}>
          {selected.percentage}
        </Text>
      </View>
    </View>
  )
}

/* =========================================================
 * STOCK ITEM CARD
 * ========================================================= */

function StockItemCard({ item }: { item: StockCard }) {
  const isOptimal = item.status === 'Optimal'

  return (
    <View style={styles.stockCard}>
      <View style={styles.stockImageContainer}>
        <Image
          source={{ uri: item.image }}
          style={styles.stockImage}
          resizeMode="cover"
        />

        <View style={styles.locationBadge}>
          <Text style={styles.locationText}>
            {item.location}
          </Text>
        </View>
      </View>

      <View style={styles.stockInfo}>
        <Text style={styles.stockName} numberOfLines={2}>
          {item.name}
        </Text>

        <View style={styles.stockDivider} />

        <View style={styles.stockBottom}>
          <View>
            <Text style={styles.stockQuantityLabel}>
              AVAILABLE STOCK
            </Text>
            <Text style={styles.stockQuantity}>
              {item.quantity}
            </Text>
          </View>

          <View
            style={[
              styles.statusBadge,
              isOptimal
                ? styles.optimalBadge
                : styles.reorderBadge,
            ]}
          >
            <View
              style={[
                styles.statusDot,
                {
                  backgroundColor: isOptimal
                    ? COLORS.green
                    : COLORS.red,
                },
              ]}
            />
            <Text
              style={[
                styles.statusText,
                isOptimal
                  ? styles.optimalText
                  : styles.reorderText,
              ]}
            >
              {item.status}
            </Text>
          </View>
        </View>
      </View>
    </View>
  )
}

/* =========================================================
 * MAIN SCREEN
 * ========================================================= */

export default function InventoryScreen() {
  const navigation = useNavigation<any>()
  const { width } = useWindowDimensions()

  const isDesktop = width >= 900
  const isTablet = width >= 600 && width < 900
  const horizontalPadding = isDesktop ? 30 : isTablet ? 24 : 16

  const [activeZone, setActiveZone] =
    useState<StorageZone>('Proteins')

  const [search, setSearch] = useState('')
  const [sidebarVisible, setSidebarVisible] = useState(false)

  const inventoryQuery = useQuery({
    queryKey: ['kitchen', 'inventory'],
    queryFn: () => inventoryService.getAll(),
  })

  const liveStockCards = useMemo<StockCard[]>(() => {
    const rows = Array.isArray(inventoryQuery.data) ? inventoryQuery.data : []
    return rows.map((r) => {
      const nameLower = r.itemName.toLowerCase()
      const zone: StorageZone =
        nameLower.includes('tuna') || nameLower.includes('salmon') || nameLower.includes('chicken')
          ? 'Proteins'
          : nameLower.includes('avocado') || nameLower.includes('cucumber') || nameLower.includes('ginger') || nameLower.includes('edamame') || nameLower.includes('cream')
            ? 'Perishables'
            : 'Pantry'
      return {
        id: r.id,
        name: r.itemName,
        location: zone === 'Proteins' ? 'WALK-IN 1' : zone === 'Perishables' ? 'PREP FRIDGE' : 'DRY PANTRY',
        quantity: `${Number(r.currentStock).toFixed(1)} ${r.unit}`,
        status: r.currentStock <= r.minAlertThreshold ? 'Reorder' : 'Optimal',
        image: 'https://images.unsplash.com/photo-1579871494447-9811cf80d66c?w=400&auto=format&fit=crop&q=80',
        zone,
      }
    })
  }, [inventoryQuery.data])

  const liveCriticalItems = useMemo<CriticalItem[]>(() => {
    const rows = Array.isArray(inventoryQuery.data) ? inventoryQuery.data : []
    return rows
      .filter((r) => r.currentStock <= r.minAlertThreshold)
      .map((r) => ({
        id: r.id,
        name: r.itemName.toUpperCase(),
        estRunout: 'Low stock',
        quantity: `${Number(r.currentStock).toFixed(1)} ${r.unit}`,
        image: 'https://images.unsplash.com/photo-1579871494447-9811cf80d66c?w=200&auto=format&fit=crop&q=80',
      }))
  }, [inventoryQuery.data])

  const filteredStock = useMemo(() => {
    const keyword = search.trim().toLowerCase()

    return liveStockCards.filter((item) => {
      const matchesSearch =
        !keyword ||
        item.name.toLowerCase().includes(keyword) ||
        item.location.toLowerCase().includes(keyword)

      const matchesZone = item.zone === activeZone

      return matchesSearch && matchesZone
    })
  }, [liveStockCards, activeZone, search])

  /* =======================================================
   * NAVIGATION
   * ======================================================= */

  const handleSidebarNavigation = (key: string) => {
    const routes: Record<string, string> = {
      dashboard: 'KitchenDashboard',
      queue: 'KitchenQueue',
      menu: 'ChefMenuManagement',
      inventory: 'KitchenInventory',
      analytics: 'ChefAIAnalytics',
    }

    const routeName = routes[key]

    setSidebarVisible(false)

    if (routeName && key !== 'inventory') {
      navigation.navigate(routeName)
    }
  }

  /* =======================================================
   * ACTIONS
   * ======================================================= */

  const handleNewPurchaseOrder = () => {
    Alert.alert(
      'New Purchase Order',
      'Chức năng tạo đơn đặt hàng cần được tích hợp với Purchase Order API.',
    )
  }

  const handleExpediteOrder = () => {
    Alert.alert(
      'Expedite Order',
      'Chức năng ưu tiên đặt hàng cần được kết nối với quy trình mua hàng.',
    )
  }

  const handleNotifications = () => {
    Alert.alert(
      'Notifications',
      'Chức năng thông báo chưa được kết nối.',
    )
  }

  const handleSettings = () => {
    Alert.alert(
      'Inventory Settings',
      'Chức năng cài đặt kho chưa được kết nối.',
    )
  }

  /* =======================================================
   * CONTENT
   * ======================================================= */

  return (
    <View style={styles.app}>
      <StatusBar barStyle="light-content" />

      {/* DESKTOP SIDEBAR */}
      {isDesktop && (
        <View style={styles.desktopSidebar}>
          <ChefSidebar
            activeKey="inventory"
            onNavigate={handleSidebarNavigation}
          />
        </View>
      )}

      {/* MOBILE / TABLET SIDEBAR DRAWER */}
      {!isDesktop && (
        <Modal
          visible={sidebarVisible}
          transparent
          animationType="fade"
          onRequestClose={() => setSidebarVisible(false)}
        >
          <View style={styles.drawerOverlay}>
            <Pressable
              style={styles.drawerBackdrop}
              onPress={() => setSidebarVisible(false)}
            />

            <View style={styles.drawerContainer}>
              <View style={styles.drawerHeader}>
                <Text style={styles.drawerTitle}>
                  ROMS Kitchen
                </Text>

                <Pressable
                  onPress={() => setSidebarVisible(false)}
                  style={styles.drawerCloseButton}
                >
                  <X size={20} color={COLORS.white} />
                </Pressable>
              </View>

              <View style={styles.drawerSidebar}>
                <ChefSidebar
                  activeKey="inventory"
                  onNavigate={handleSidebarNavigation}
                  onClose={() => setSidebarVisible(false)}
                />
              </View>
            </View>
          </View>
        </Modal>
      )}

      {/* MAIN CONTENT */}
      <View style={styles.mainArea}>
        {/* TOP HEADER */}
        <View style={styles.header}>
          <View style={styles.headerLeft}>
            {!isDesktop && (
              <Pressable
                style={styles.menuButton}
                onPress={() => setSidebarVisible(true)}
              >
                <Menu size={21} color={COLORS.heading} />
              </Pressable>
            )}

            <View style={styles.headerLogo}>
              <Warehouse size={21} color={COLORS.orange} />
            </View>

            <View style={styles.headerBrandText}>
              <Text style={styles.brandTitle}>
                ROMS Kitchen
              </Text>
              <Text style={styles.brandSubtitle}>
                INVENTORY MANAGEMENT
              </Text>
            </View>
          </View>

          <View style={styles.headerActions}>
            <Pressable
              style={styles.headerIconButton}
              onPress={handleNotifications}
            >
              <Bell size={19} color={COLORS.muted} />
              <View style={styles.notificationDot} />
            </Pressable>

            <Pressable
              style={styles.headerIconButton}
              onPress={handleSettings}
            >
              <SlidersHorizontal
                size={19}
                color={COLORS.muted}
              />
            </Pressable>
          </View>
        </View>

        {/* PAGE SCROLL */}
        <ScrollView
          style={styles.scrollView}
          contentContainerStyle={[
            styles.content,
            {
              paddingHorizontal: horizontalPadding,
              maxWidth: isDesktop ? 1500 : undefined,
              alignSelf: isDesktop ? 'center' : 'stretch',
              width: '100%',
            },
          ]}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {/* SEARCH */}
          <View style={styles.searchContainer}>
            <Search size={18} color="#94A3B8" />

            <TextInput
              value={search}
              onChangeText={setSearch}
              placeholder="Search stock items or locations..."
              placeholderTextColor="#94A3B8"
              style={styles.searchInput}
              returnKeyType="search"
            />

            {search.length > 0 && (
              <Pressable onPress={() => setSearch('')}>
                <Text style={styles.clearText}>Clear</Text>
              </Pressable>
            )}
          </View>

          {/* PAGE HEADING */}
          <View
            style={[
              styles.pageHeading,
              isTablet || isDesktop
                ? styles.pageHeadingWide
                : undefined,
            ]}
          >
            <View style={styles.pageHeadingText}>
              <View style={styles.breadcrumb}>
                <Text style={styles.breadcrumbText}>
                  Kitchen
                </Text>
                <ChevronRight size={13} color="#94A3B8" />
                <Text style={styles.breadcrumbActive}>
                  Inventory
                </Text>
              </View>

              <Text style={styles.pageTitle}>
                Stock Intelligence
              </Text>

              <Text style={styles.pageSubtitle}>
                Real-time inventory analysis and automated
                replenishment tracking across all storage zones.
              </Text>
            </View>

            <Pressable
              style={styles.purchaseButton}
              onPress={handleNewPurchaseOrder}
            >
              <ShoppingCart size={17} color={COLORS.white} />
              <Text style={styles.purchaseButtonText}>
                New Purchase Order
              </Text>
            </Pressable>
          </View>

          {/* CRITICAL LOW + STORAGE OVERVIEW */}
          <View
            style={[
              styles.topContentGrid,
              isDesktop && styles.topContentGridDesktop,
            ]}
          >
            {/* CRITICAL LOW */}
            <View
              style={[
                styles.criticalSection,
                isDesktop && styles.criticalDesktop,
              ]}
            >
              <View style={styles.criticalHeader}>
                <View style={styles.criticalHeadingLeft}>
                  <View style={styles.criticalIcon}>
                    <AlertTriangle
                      size={18}
                      color={COLORS.red}
                    />
                  </View>

                  <View>
                    <Text style={styles.criticalTitle}>
                      Critical Low
                    </Text>
                    <Text style={styles.criticalSubtitle}>
                      Items requiring immediate attention
                    </Text>
                  </View>
                </View>

                <View style={styles.criticalCount}>
                  <Text style={styles.criticalCountText}>
                    {liveCriticalItems.length}
                  </Text>
                </View>
              </View>

              <View style={styles.criticalList}>
                {liveCriticalItems.map((item) => (
                  <CriticalItemCard
                    key={item.id}
                    item={item}
                  />
                ))}
              </View>

              <Pressable
                style={styles.expediteButton}
                onPress={handleExpediteOrder}
              >
                <Text style={styles.expediteButtonText}>
                  Expedite Order
                </Text>
                <ChevronRight
                  size={16}
                  color={COLORS.white}
                />
              </Pressable>
            </View>

            {/* STORAGE ZONES */}
            <View style={styles.storageCard}>
              <View style={styles.storageHeader}>
                <View>
                  <Text style={styles.storageTitle}>
                    Storage Zones
                  </Text>
                  <Text style={styles.storageSubtitle}>
                    Warehouse capacity overview
                  </Text>
                </View>

                <View style={styles.storageIcon}>
                  <Warehouse
                    size={20}
                    color={COLORS.orange}
                  />
                </View>
              </View>

              <ZoneSelector
                activeZone={activeZone}
                onChange={setActiveZone}
              />

              <StorageCapacity activeZone={activeZone} />

              <Text style={styles.storageFooter}>
                Optimal warehouse threshold maintained at
                75–85% overall fill.
              </Text>
            </View>
          </View>

          {/* WASTE MITIGATION */}
          <View style={styles.wasteCard}>
            <View style={styles.wasteTopRow}>
              <View style={styles.wasteHeader}>
                <View style={styles.wasteIcon}>
                  <TrendingDown
                    size={19}
                    color={COLORS.orange}
                  />
                </View>

                <View>
                  <Text style={styles.wasteLabel}>
                    WASTE MITIGATION
                  </Text>
                  <Text style={styles.wasteSubLabel}>
                    Weekly inventory variance
                  </Text>
                </View>
              </View>

              <View style={styles.wasteTargetBadge}>
                <Text style={styles.wasteTargetBadgeText}>
                  Target: {'<'} 3.0%
                </Text>
              </View>
            </View>

            <View style={styles.wasteValueRow}>
              <Text style={styles.wasteValue}>2.4%</Text>

              <View style={styles.wasteDescriptionContainer}>
                <Text style={styles.wasteDescription}>
                  Total variance this week
                </Text>
                <Text style={styles.wasteStatus}>
                  Within target range
                </Text>
              </View>
            </View>

            <View style={styles.wasteProgressBackground}>
              <View style={styles.wasteProgressFill} />
            </View>
          </View>

          {/* STOCK ITEMS */}
          <View style={styles.stockSection}>
            <View style={styles.stockSectionHeader}>
              <View style={styles.stockHeadingText}>
                <Text style={styles.stockSectionTitle}>
                  Stock Items
                </Text>
                <Text style={styles.stockSectionSubtitle}>
                  Inventory by storage zone
                </Text>
              </View>

              <View style={styles.stockCountBadge}>
                <Package size={15} color={COLORS.orange} />
                <Text style={styles.stockCountText}>
                  {filteredStock.length} items
                </Text>
              </View>
            </View>

            {filteredStock.length === 0 ? (
              <View style={styles.emptyState}>
                <View style={styles.emptyIcon}>
                  <Package size={30} color="#94A3B8" />
                </View>

                <Text style={styles.emptyTitle}>
                  No stock items found
                </Text>

                <Text style={styles.emptyDescription}>
                  No inventory items match this zone or search.
                </Text>

                {search.length > 0 && (
                  <Pressable
                    onPress={() => setSearch('')}
                    style={styles.resetSearchButton}
                  >
                    <Text style={styles.resetSearchText}>
                      Clear search
                    </Text>
                  </Pressable>
                )}
              </View>
            ) : (
              <View
                style={[
                  styles.stockList,
                  (isTablet || isDesktop) &&
                    styles.stockListWide,
                ]}
              >
                {filteredStock.map((item) => (
                  <View
                    key={item.id}
                    style={[
                      styles.stockItemWrapper,
                      isTablet && styles.stockItemTablet,
                      isDesktop && styles.stockItemDesktop,
                    ]}
                  >
                    <StockItemCard item={item} />
                  </View>
                ))}
              </View>
            )}
          </View>

          {/* FOOTER */}
          <View style={styles.footer}>
            <Warehouse size={16} color={COLORS.orange} />
            <Text style={styles.footerText}>
              ROMS Kitchen Inventory Management
            </Text>
          </View>
        </ScrollView>
      </View>
    </View>
  )
}

/* =========================================================
 * STYLES
 * ========================================================= */

const styles = StyleSheet.create({
  app: {
    flex: 1,
    flexDirection: 'row',
    backgroundColor: COLORS.background,
  },

  desktopSidebar: {
    width: 260,
    height: '100%',
    backgroundColor: COLORS.navy,
    zIndex: 10,
  },

  mainArea: {
    flex: 1,
    minWidth: 0,
    backgroundColor: COLORS.background,
  },

  /* DRAWER */

  drawerOverlay: {
    flex: 1,
    flexDirection: 'row',
    backgroundColor: 'rgba(15, 23, 42, 0.55)',
  },

  drawerBackdrop: {
    ...StyleSheet.absoluteFill,
  },

  drawerContainer: {
    width: 285,
    maxWidth: '85%',
    height: '100%',
    backgroundColor: COLORS.navy,
  },

  drawerHeader: {
    height: 62,
    paddingHorizontal: 18,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.1)',
  },

  drawerTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: COLORS.white,
  },

  drawerCloseButton: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.1)',
  },

  drawerSidebar: {
    flex: 1,
    minHeight: 0,
  },

  /* HEADER */

  header: {
    minHeight: 68,
    paddingHorizontal: 22,
    paddingVertical: 10,
    backgroundColor: COLORS.white,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },

  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    flex: 1,
    minWidth: 0,
  },

  menuButton: {
    width: 38,
    height: 38,
    borderRadius: 11,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
  },

  headerLogo: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: COLORS.orangeLight,
    alignItems: 'center',
    justifyContent: 'center',
  },

  headerBrandText: {
    minWidth: 0,
  },

  brandTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: COLORS.heading,
  },

  brandSubtitle: {
    fontSize: 9,
    color: COLORS.muted,
    fontWeight: '700',
    letterSpacing: 0.8,
    marginTop: 3,
  },

  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },

  headerIconButton: {
    width: 39,
    height: 39,
    borderRadius: 12,
    backgroundColor: '#F8FAFC',
    alignItems: 'center',
    justifyContent: 'center',
  },

  notificationDot: {
    position: 'absolute',
    top: 8,
    right: 8,
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: '#EF4444',
  },

  /* PAGE */

  scrollView: {
    flex: 1,
  },

  content: {
    paddingTop: 22,
    paddingBottom: 35,
    gap: 18,
  },

  searchContainer: {
    minHeight: 46,
    paddingHorizontal: 14,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.white,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },

  searchInput: {
    flex: 1,
    minWidth: 0,
    paddingVertical: 10,
    fontSize: 12,
    color: COLORS.text,
  },

  clearText: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.orange,
  },

  pageHeading: {
    gap: 14,
  },

  pageHeadingWide: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
  },

  pageHeadingText: {
    flex: 1,
    minWidth: 0,
  },

  breadcrumb: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginBottom: 8,
  },

  breadcrumbText: {
    fontSize: 10,
    color: COLORS.muted,
    fontWeight: '600',
  },

  breadcrumbActive: {
    fontSize: 10,
    color: COLORS.orange,
    fontWeight: '700',
  },

  pageTitle: {
    fontSize: 27,
    fontWeight: '900',
    color: COLORS.heading,
    letterSpacing: -0.7,
  },

  pageSubtitle: {
    maxWidth: 600,
    fontSize: 12,
    lineHeight: 19,
    color: COLORS.muted,
    marginTop: 6,
  },

  purchaseButton: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: COLORS.orange,
    borderRadius: 11,
  },

  purchaseButtonText: {
    fontSize: 11,
    fontWeight: '800',
    color: COLORS.white,
  },

  /* TOP GRID */

  topContentGrid: {
    gap: 16,
  },

  topContentGridDesktop: {
    flexDirection: 'row',
    alignItems: 'stretch',
  },

  /* CRITICAL */

  criticalSection: {
    flex: 1,
    minWidth: 0,
    backgroundColor: COLORS.redLight,
    borderWidth: 1,
    borderColor: '#FECACA',
    borderRadius: 18,
    padding: 17,
  },

  criticalDesktop: {
    flex: 1,
  },

  criticalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 15,
  },

  criticalHeadingLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
    minWidth: 0,
  },

  criticalIcon: {
    width: 38,
    height: 38,
    borderRadius: 11,
    backgroundColor: '#FEE2E2',
    alignItems: 'center',
    justifyContent: 'center',
  },

  criticalTitle: {
    fontSize: 19,
    fontWeight: '900',
    color: '#7F1D1D',
  },

  criticalSubtitle: {
    fontSize: 10,
    color: '#991B1B',
    marginTop: 3,
  },

  criticalCount: {
    minWidth: 28,
    height: 28,
    borderRadius: 9,
    backgroundColor: '#FEE2E2',
    alignItems: 'center',
    justifyContent: 'center',
  },

  criticalCountText: {
    fontSize: 12,
    fontWeight: '800',
    color: COLORS.red,
  },

  criticalList: {
    gap: 9,
  },

  criticalItemCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.white,
    borderRadius: 12,
    padding: 10,
    borderWidth: 1,
    borderColor: '#FEE2E2',
    gap: 10,
  },

  criticalImage: {
    width: 48,
    height: 48,
    borderRadius: 9,
    backgroundColor: '#E2E8F0',
  },

  criticalInfo: {
    flex: 1,
    minWidth: 0,
  },

  criticalName: {
    fontSize: 10,
    fontWeight: '900',
    color: '#7F1D1D',
    letterSpacing: 0.3,
  },

  criticalRunout: {
    fontSize: 10,
    color: COLORS.muted,
    marginTop: 5,
  },

  criticalRunoutValue: {
    fontWeight: '800',
    color: COLORS.text,
  },

  criticalQuantity: {
    fontSize: 15,
    fontWeight: '900',
    color: COLORS.red,
  },

  expediteButton: {
    marginTop: 13,
    paddingVertical: 12,
    borderRadius: 10,
    backgroundColor: COLORS.red,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
  },

  expediteButtonText: {
    fontSize: 11,
    fontWeight: '800',
    color: COLORS.white,
  },

  /* STORAGE */

  storageCard: {
    flex: 1,
    minWidth: 0,
    backgroundColor: COLORS.white,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 17,
  },

  storageHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 15,
  },

  storageTitle: {
    fontSize: 19,
    fontWeight: '900',
    color: COLORS.heading,
  },

  storageSubtitle: {
    fontSize: 10,
    color: COLORS.muted,
    marginTop: 4,
  },

  storageIcon: {
    width: 38,
    height: 38,
    borderRadius: 11,
    backgroundColor: COLORS.orangeLight,
    alignItems: 'center',
    justifyContent: 'center',
  },

  zoneSelector: {
    flexDirection: 'row',
    backgroundColor: '#F1F5F9',
    borderRadius: 11,
    padding: 4,
    gap: 3,
  },

  zoneButton: {
    flex: 1,
    minWidth: 0,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 9,
    paddingHorizontal: 2,
    borderRadius: 8,
  },

  zoneButtonActive: {
    backgroundColor: COLORS.orange,
  },

  zoneButtonText: {
    fontSize: 9,
    fontWeight: '600',
    color: '#475569',
  },

  zoneButtonTextActive: {
    fontWeight: '800',
    color: COLORS.white,
  },

  capacityContainer: {
    alignItems: 'center',
    paddingVertical: 17,
  },

  ringWrapper: {
    width: 230,
    height: 230,
    maxWidth: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },

  outerRing: {
    position: 'absolute',
    width: 220,
    height: 220,
    borderRadius: 110,
    borderWidth: 9,
    borderColor: '#5A5751',
  },

  middleRing: {
    position: 'absolute',
    width: 178,
    height: 178,
    borderRadius: 89,
    borderWidth: 9,
    borderColor: COLORS.brown,
  },

  innerRing: {
    width: 136,
    height: 136,
    borderRadius: 68,
    borderWidth: 9,
    borderColor: '#C49A45',
    backgroundColor: COLORS.white,
    alignItems: 'center',
    justifyContent: 'center',
  },

  capacityPercentage: {
    fontSize: 29,
    fontWeight: '900',
    color: COLORS.heading,
  },

  capacityLabel: {
    maxWidth: 105,
    textAlign: 'center',
    fontSize: 8,
    fontWeight: '800',
    color: COLORS.muted,
    letterSpacing: 0.7,
    marginTop: 3,
  },

  proteinLabel: {
    position: 'absolute',
    top: 0,
    left: 0,
  },

  perishableLabel: {
    position: 'absolute',
    bottom: 0,
    right: 0,
  },

  ringValue: {
    fontSize: 13,
    fontWeight: '900',
    color: COLORS.text,
  },

  ringLabel: {
    fontSize: 7,
    fontWeight: '800',
    color: COLORS.muted,
    letterSpacing: 0.3,
    marginTop: 2,
  },

  selectedZoneInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#F8FAFC',
    paddingHorizontal: 13,
    paddingVertical: 8,
    borderRadius: 9,
  },

  selectedZoneTitle: {
    fontSize: 10,
    fontWeight: '700',
    color: COLORS.muted,
  },

  selectedZoneValue: {
    fontSize: 12,
    fontWeight: '900',
    color: COLORS.orange,
  },

  storageFooter: {
    textAlign: 'center',
    fontSize: 9,
    lineHeight: 15,
    color: '#94A3B8',
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
  },

  /* WASTE MITIGATION */

  wasteCard: {
    backgroundColor: COLORS.white,
    borderRadius: 17,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 17,
  },

  wasteTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 10,
  },

  wasteHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },

  wasteIcon: {
    width: 38,
    height: 38,
    borderRadius: 11,
    backgroundColor: COLORS.orangeLight,
    alignItems: 'center',
    justifyContent: 'center',
  },

  wasteLabel: {
    fontSize: 10,
    fontWeight: '900',
    color: COLORS.heading,
    letterSpacing: 0.8,
  },

  wasteSubLabel: {
    fontSize: 10,
    color: COLORS.muted,
    marginTop: 3,
  },

  wasteTargetBadge: {
    backgroundColor: '#F0FDF4',
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 7,
  },

  wasteTargetBadgeText: {
    fontSize: 10,
    fontWeight: '800',
    color: COLORS.green,
  },

  wasteValueRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 13,
    marginTop: 14,
  },

  wasteValue: {
    fontSize: 34,
    fontWeight: '900',
    color: COLORS.orange,
  },

  wasteDescriptionContainer: {
    flex: 1,
    minWidth: 130,
  },

  wasteDescription: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.text,
  },

  wasteStatus: {
    fontSize: 10,
    color: COLORS.green,
    fontWeight: '700',
    marginTop: 4,
  },

  wasteProgressBackground: {
    width: '100%',
    height: 6,
    backgroundColor: '#E2E8F0',
    borderRadius: 5,
    marginTop: 13,
    overflow: 'hidden',
  },

  wasteProgressFill: {
    width: '80%',
    height: '100%',
    backgroundColor: COLORS.orange,
    borderRadius: 5,
  },

  /* STOCK ITEMS */

  stockSection: {
    gap: 13,
  },

  stockSectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },

  stockHeadingText: {
    flex: 1,
    minWidth: 0,
  },

  stockSectionTitle: {
    fontSize: 21,
    fontWeight: '900',
    color: COLORS.heading,
  },

  stockSectionSubtitle: {
    fontSize: 11,
    color: COLORS.muted,
    marginTop: 4,
  },

  stockCountBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 9,
    backgroundColor: COLORS.orangeLight,
  },

  stockCountText: {
    fontSize: 10,
    fontWeight: '800',
    color: COLORS.orange,
  },

  stockList: {
    gap: 13,
  },

  stockListWide: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'stretch',
  },

  stockItemWrapper: {
    width: '100%',
    minWidth: 0,
  },

  stockItemTablet: {
    width: '48.5%',
  },

  stockItemDesktop: {
    width: '32%',
  },

  stockCard: {
    height: '100%',
    backgroundColor: COLORS.white,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    overflow: 'hidden',
  },

  stockImageContainer: {
    height: 155,
    backgroundColor: '#F1F5F9',
  },

  stockImage: {
    width: '100%',
    height: '100%',
  },

  locationBadge: {
    position: 'absolute',
    top: 11,
    right: 11,
    backgroundColor: 'rgba(15, 23, 42, 0.78)',
    paddingHorizontal: 9,
    paddingVertical: 6,
    borderRadius: 6,
  },

  locationText: {
    color: COLORS.white,
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 0.5,
  },

  stockInfo: {
    padding: 14,
  },

  stockName: {
    fontSize: 15,
    fontWeight: '900',
    color: COLORS.heading,
    marginBottom: 12,
  },

  stockDivider: {
    height: 1,
    backgroundColor: '#F1F5F9',
    marginBottom: 12,
  },

  stockBottom: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },

  stockQuantityLabel: {
    fontSize: 8,
    fontWeight: '800',
    color: '#94A3B8',
    letterSpacing: 0.5,
    marginBottom: 3,
  },

  stockQuantity: {
    fontSize: 13,
    fontWeight: '800',
    color: COLORS.text,
  },

  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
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

  optimalBadge: {
    backgroundColor: '#F0FDF4',
  },

  reorderBadge: {
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#FECACA',
  },

  statusText: {
    fontSize: 9,
    fontWeight: '800',
  },

  optimalText: {
    color: COLORS.green,
  },

  reorderText: {
    color: COLORS.red,
  },

  /* EMPTY STATE */

  emptyState: {
    backgroundColor: COLORS.white,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 30,
    alignItems: 'center',
    gap: 10,
  },

  emptyIcon: {
    width: 58,
    height: 58,
    borderRadius: 18,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
  },

  emptyTitle: {
    fontSize: 14,
    fontWeight: '900',
    color: COLORS.text,
  },

  emptyDescription: {
    fontSize: 11,
    lineHeight: 17,
    color: COLORS.muted,
    textAlign: 'center',
  },

  resetSearchButton: {
    marginTop: 4,
    paddingHorizontal: 13,
    paddingVertical: 8,
    borderRadius: 8,
    backgroundColor: COLORS.orangeLight,
  },

  resetSearchText: {
    fontSize: 10,
    fontWeight: '800',
    color: COLORS.orange,
  },

  /* FOOTER */

  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 14,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },

  footerText: {
    fontSize: 10,
    fontWeight: '600',
    color: COLORS.muted,
  },
})
