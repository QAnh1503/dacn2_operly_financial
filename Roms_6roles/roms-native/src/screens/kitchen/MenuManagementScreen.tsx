
import React, { useEffect, useMemo, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { menuService } from '@/services/modules/menuService'
import {
  Alert,
  Image,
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
  Search,
  Bell,
  SlidersHorizontal,
  Filter,
  ArrowUpDown,
  AlertTriangle,
  Eye,
  Plus,
  Minus,
  Megaphone,
  PackageX,
  X,
  Utensils,
  Clock,
  Menu,
} from 'lucide-react-native'

import { useNavigation } from '@react-navigation/native'
import ChefSidebar from '@/components/kitchen/ChefSidebar'

interface DishItem {
  id: string
  name: string
  description: string
  price: number
  margin: number
  prepTime: number
  isAvailable: boolean
  category: string
  isSignature?: boolean
  isLowStock?: boolean
  lowStockWarning?: string
  outOfStockReason?: string
  image: string
}

const INITIAL_DISHES: DishItem[] = [
  {
    id: 'dish-1',
    name: 'Pan-Seared Hokkaido Scallops',
    description: 'English pea purée, pancetta crisp, yuzu beurre',
    price: 42,
    margin: 68,
    prepTime: 12,
    isAvailable: true,
    category: 'Signatures',
    isSignature: true,
    image:
      'https://images.unsplash.com/photo-1532550907401-a500c9a57435?w=500&auto=format&fit=crop&q=80',
  },
  {
    id: 'dish-2',
    name: 'Wild Mushroom Risotto',
    description:
      'Warning: Truffle inventory critical (approx. 4 portions left).',
    price: 38,
    margin: 55,
    prepTime: 22,
    isAvailable: true,
    category: 'Signatures',
    isLowStock: true,
    lowStockWarning:
      'Warning: Truffle inventory critical (approx. 4 portions left).',
    image:
      'https://images.unsplash.com/photo-1633964913295-ceb43826e7c9?w=500&auto=format&fit=crop&q=80',
  },
  {
    id: 'dish-3',
    name: 'Dry-Aged Bone-In Ribeye',
    description: 'Out of stock: Premium Ribeye Cut.',
    price: 85,
    margin: 60,
    prepTime: 35,
    isAvailable: false,
    category: 'Signatures',
    outOfStockReason: 'Out of stock: Premium Ribeye Cut.',
    image:
      'https://images.unsplash.com/photo-1544025162-d76694265947?w=500&auto=format&fit=crop&q=80',
  },
]

const CATEGORIES = [
  { name: 'Signatures', count: 12 },
  { name: 'Appetizers', count: 8 },
  { name: 'Mains', count: 14 },
  { name: 'Desserts', count: 5 },
]

const COLORS = {
  background: '#F8F9FA',
  white: '#FFFFFF',
  text: '#1E293B',
  muted: '#64748B',
  lightMuted: '#94A3B8',
  border: '#E2E8F0',
  amber: '#D97706',
  amberDark: '#8B5A19',
  amberLight: '#FEF3C7',
  red: '#DC2626',
  redLight: '#FEF2F2',
  green: '#15803D',
  greenLight: '#F0FDF4',
  navy: '#111827',
}

const CHEF_ROUTES: Record<string, string> = {
  dashboard: 'KitchenDashboard',
  queue: 'KitchenQueue',
  menu: 'ChefMenuManagement',
  inventory: 'KitchenInventory',
  analytics: 'ChefAIAnalytics',
}

export default function ChefMenuManagementScreen() {
  const navigation = useNavigation<any>()
  const { width } = useWindowDimensions()

  const isDesktop = width >= 1100
  const isSidebarDesktop = width >= 900
  const isTablet = width >= 650 && width < 1100
  const isSmallMobile = width < 380

  const menuQuery = useQuery({
    queryKey: ['kitchen', 'menu-items'],
    queryFn: () => menuService.getAllManage(),
  })

  const [dishes, setDishes] = useState<DishItem[]>([])
  const [selectedCategory, setSelectedCategory] = useState('All')

  useEffect(() => {
    if (!Array.isArray(menuQuery.data)) return
    setDishes(
      menuQuery.data.map((item: any) => {
        const price = Number(item.price || 0)
        const cost = Number(item.costPrice || 0)
        const margin = price > 0 ? Math.round(((price - cost) / price) * 100) : 0
        return {
          id: item.id,
          name: item.name,
          description: item.description || `${item.category?.name ?? 'Dish'}`,
          price,
          margin,
          prepTime: 10,
          isAvailable: Boolean(item.isAvailable),
          category: item.category?.name ?? 'Roll',
          isSignature: Boolean(item.isRecommendable),
          image: item.imageUrl || 'https://images.unsplash.com/photo-1579871494447-9811cf80d66c?w=500&auto=format&fit=crop&q=80',
        }
      }),
    )
  }, [menuQuery.data])
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedDish, setSelectedDish] = useState<DishItem | null>(null)
  const [sortByPopularity, setSortByPopularity] = useState(true)
  const [sidebarVisible, setSidebarVisible] = useState(false)

  const count86 = dishes.filter((dish) => !dish.isAvailable).length
  const categories = useMemo(() => {
    const counts = new Map<string, number>()
    for (const dish of dishes) {
      counts.set(dish.category, (counts.get(dish.category) ?? 0) + 1)
    }
    return [
      { name: 'All', count: dishes.length },
      ...Array.from(counts, ([name, count]) => ({ name, count })),
    ]
  }, [dishes])

  const filteredDishes = useMemo(() => {
    let result = dishes.filter((dish) => {
      const matchesCategory =
        selectedCategory === 'All'
          ? true
          : selectedCategory === "86'D"
            ? !dish.isAvailable
            : dish.category === selectedCategory

      const query = searchQuery.trim().toLowerCase()

      const matchesSearch =
        !query ||
        dish.name.toLowerCase().includes(query) ||
        dish.description.toLowerCase().includes(query)

      return matchesCategory && matchesSearch
    })

    if (!sortByPopularity) {
      result = [...result].sort((a, b) =>
        a.name.localeCompare(b.name),
      )
    }

    return result
  }, [dishes, selectedCategory, searchQuery, sortByPopularity])

  const handleNavigate = (key: string) => {
    const routeName = CHEF_ROUTES[key]

    setSidebarVisible(false)

    if (routeName) {
      navigation.navigate(routeName)
    }
  }

  const handleToggleAvailable = async (id: string) => {
    const current = dishes.find((d) => d.id === id)
    if (!current) return
    const next = !current.isAvailable
    setDishes((previous) =>
      previous.map((dish) =>
        dish.id === id
          ? { ...dish, isAvailable: next }
          : dish,
      ),
    )
    try {
      await menuService.toggleAvailability(id, next)
      void menuQuery.refetch()
    } catch {
      // revert on error
      setDishes((previous) =>
        previous.map((dish) =>
          dish.id === id
            ? { ...dish, isAvailable: current.isAvailable }
            : dish,
        ),
      )
    }
  }

  const handleAdjustPrepTime = (id: string, delta: number) => {
    setDishes((previous) =>
      previous.map((dish) =>
        dish.id === id
          ? {
              ...dish,
              prepTime: Math.max(1, dish.prepTime + delta),
            }
          : dish,
      ),
    )
  }

  const handleNotifications = () => {
    Alert.alert(
      'Notifications',
      'Chưa có dữ liệu thông báo được kết nối.',
    )
  }

  const handleFilters = () => {
    Alert.alert(
      'Filter',
      'Bộ lọc nâng cao chưa được triển khai. Bạn có thể lọc theo danh mục và trạng thái 86’D ở màn hình này.',
    )
  }

  const handleLoadMore = () => {
    Alert.alert(
      'Load More',
      'Danh sách hiện tại đang sử dụng dữ liệu mẫu. Hãy kết nối menuService để tải thêm món ăn.',
    )
  }

  const renderDishCard = (dish: DishItem) => (
    <View
      key={dish.id}
      style={[
        styles.dishCard,
        !dish.isAvailable && styles.dishCardUnavailable,
        isDesktop && styles.dishCardDesktop,
      ]}
    >
      <View
        style={[
          styles.imageContainer,
          isDesktop && styles.imageContainerDesktop,
          isTablet && styles.imageContainerTablet,
        ]}
      >
        <Image
          source={{ uri: dish.image }}
          style={[
            styles.dishImage,
            !dish.isAvailable && styles.dishImageUnavailable,
          ]}
          resizeMode="cover"
        />

        {dish.isSignature && dish.isAvailable && (
          <View style={styles.signatureBadge}>
            <Text style={styles.signatureBadgeText}>Signature</Text>
          </View>
        )}

        {dish.isLowStock && dish.isAvailable && (
          <View style={styles.lowStockBadge}>
            <PackageX size={12} color="#FCD34D" />
            <Text style={styles.lowStockBadgeText}>Low Stock</Text>
          </View>
        )}

        {!dish.isAvailable && (
          <View style={styles.unavailableOverlay}>
            <Text style={styles.unavailableBadge}>86'D</Text>
          </View>
        )}
      </View>

      <View style={styles.dishInfo}>
        <View style={styles.dishTopRow}>
          <View style={styles.dishNameContainer}>
            <Text
              style={[
                styles.dishName,
                !dish.isAvailable && styles.dishNameUnavailable,
              ]}
            >
              {dish.name}
            </Text>

            {dish.isLowStock && (
              <View style={styles.warningRow}>
                <AlertTriangle size={14} color={COLORS.amber} />
                <Text style={styles.warningText}>Low inventory</Text>
              </View>
            )}

            <Text
              style={[
                styles.dishDescription,
                dish.isLowStock && styles.dishDescriptionWarning,
                !dish.isAvailable &&
                  styles.dishDescriptionUnavailable,
              ]}
            >
              {dish.description}
            </Text>
          </View>

          <View style={styles.priceContainer}>
            <Text style={styles.price}>${dish.price}</Text>

            {dish.isAvailable && (
              <Text style={styles.marginBadge}>
                Margin: {dish.margin}%
              </Text>
            )}
          </View>
        </View>

        <View style={styles.dishDivider} />

        <View style={styles.dishBottomRow}>
          <View style={styles.prepTimeContainer}>
            <Text style={styles.smallLabel}>PREP TIME</Text>

            <View style={styles.prepTimeControls}>
              <Pressable
                disabled={!dish.isAvailable}
                onPress={() => handleAdjustPrepTime(dish.id, -1)}
                style={[
                  styles.quantityButton,
                  !dish.isAvailable && styles.disabledButton,
                ]}
              >
                <Minus size={14} color={COLORS.text} />
              </Pressable>

              <Text style={styles.prepTimeValue}>
                {dish.prepTime}m
              </Text>

              <Pressable
                disabled={!dish.isAvailable}
                onPress={() => handleAdjustPrepTime(dish.id, 1)}
                style={[
                  styles.quantityButton,
                  !dish.isAvailable && styles.disabledButton,
                ]}
              >
                <Plus size={14} color={COLORS.text} />
              </Pressable>
            </View>
          </View>

          <Pressable
            style={styles.recipeButton}
            onPress={() => setSelectedDish(dish)}
          >
            <Eye size={15} color={COLORS.amberDark} />
            <Text style={styles.recipeButtonText}>Recipe</Text>
          </Pressable>
        </View>

        <View style={styles.availabilityRow}>
          <View style={styles.availabilityLabelContainer}>
            <View
              style={[
                styles.availabilityDot,
                {
                  backgroundColor: dish.isAvailable
                    ? COLORS.green
                    : COLORS.red,
                },
              ]}
            />

            <Text
              style={[
                styles.availabilityText,
                {
                  color: dish.isAvailable
                    ? COLORS.green
                    : COLORS.red,
                },
              ]}
            >
              {dish.isAvailable ? 'Available' : 'Unavailable'}
            </Text>
          </View>

          <Switch
            value={dish.isAvailable}
            onValueChange={() => handleToggleAvailable(dish.id)}
            trackColor={{
              false: '#CBD5E1',
              true: '#F59E0B',
            }}
            thumbColor={COLORS.white}
          />
        </View>
      </View>
    </View>
  )

  return (
    <View style={styles.root}>
      {/* DESKTOP SIDEBAR */}
      {isSidebarDesktop && (
        <View style={styles.desktopSidebar}>
          <ChefSidebar
            activeKey="menu"
            onNavigate={handleNavigate}
          />
        </View>
      )}

      <View style={styles.mainContainer}>
        {/* HEADER */}
        <View style={styles.header}>
          <View style={styles.headerLeft}>
            {!isSidebarDesktop && (
              <Pressable
                style={styles.menuButton}
                onPress={() => setSidebarVisible(true)}
              >
                <Menu size={21} color={COLORS.text} />
              </Pressable>
            )}

            <View style={styles.headerTitle}>
              <View style={styles.headerIcon}>
                <Utensils size={19} color={COLORS.amberDark} />
              </View>

              <View style={styles.headerTitleContent}>
                <Text style={styles.headerTitleText}>
                  Menu Management
                </Text>
                <Text style={styles.headerSubtitle}>
                  CHEF WORKSPACE
                </Text>
              </View>
            </View>
          </View>

          <View style={styles.headerActions}>
            <Pressable
              style={styles.iconButton}
              onPress={handleNotifications}
            >
              <Bell size={19} color={COLORS.text} />
              <View style={styles.notificationDot} />
            </Pressable>

            <Pressable
              style={styles.iconButton}
              onPress={handleFilters}
            >
              <SlidersHorizontal
                size={19}
                color={COLORS.text}
              />
            </Pressable>
          </View>
        </View>

        {/* PAGE CONTENT */}
        <ScrollView
          style={styles.scrollView}
          contentContainerStyle={[
            styles.content,
            isDesktop && styles.contentDesktop,
            isSmallMobile && styles.contentSmallMobile,
          ]}
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.contentInner}>
            {/* PAGE HEADING */}
            <View style={styles.pageHeading}>
              <View style={styles.pageHeadingText}>
                <Text style={styles.pageTitle}>Service Menu</Text>
                <Text style={styles.pageDescription}>
                  Manage tonight's offerings, adjust prep times, and
                  update ingredient availability in real-time.
                </Text>
              </View>
            </View>

            {/* STATISTICS */}
            <View
              style={[
                styles.statsRow,
                isSmallMobile && styles.statsRowSmall,
              ]}
            >
              <View
                style={[
                  styles.statCard,
                  styles.statCardWarning,
                ]}
              >
                <Text style={styles.statLabel}>
                  ITEMS 86'D TONIGHT
                </Text>

                <View style={styles.statValueRow}>
                  <Text style={styles.statDangerValue}>
                    {count86 + 2}
                  </Text>
                  <Text style={styles.statUnit}>/ 42 total</Text>
                </View>
              </View>

              <View
                style={[
                  styles.statCard,
                  styles.statCardNeutral,
                ]}
              >
                <Text style={styles.statLabel}>
                  AVG TICKET TIME
                </Text>

                <View style={styles.statValueRow}>
                  <Text style={styles.statValue}>18m</Text>
                  <Text style={styles.statTrend}>
                    +2m vs avg
                  </Text>
                </View>
              </View>
            </View>

            {/* CHEF NOTE */}
            <View style={styles.chefNote}>
              <View style={styles.chefNoteHeader}>
                <Megaphone size={17} color={COLORS.amberDark} />
                <Text style={styles.chefNoteTitle}>
                  CHEF'S NOTE
                </Text>
              </View>

              <Text style={styles.chefNoteText}>
                "Truffle supplier delayed. Conserve shavings on the
                risotto. Recommend pushing the Sea Bass tonight."
              </Text>
            </View>

            {/* CATEGORY HEADER */}
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Categories</Text>
              <Text style={styles.sectionCount}>
                {filteredDishes.length} dishes
              </Text>
            </View>

            {/* CATEGORY FILTER */}
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.categoryList}
            >
              {categories.map((category) => {
                const active =
                  selectedCategory === category.name

                return (
                  <Pressable
                    key={category.name}
                    onPress={() =>
                      setSelectedCategory(category.name)
                    }
                    style={[
                      styles.categoryButton,
                      active && styles.categoryButtonActive,
                    ]}
                  >
                    <Text
                      style={[
                        styles.categoryText,
                        active && styles.categoryTextActive,
                      ]}
                    >
                      {category.name}
                    </Text>

                    <View
                      style={[
                        styles.categoryCount,
                        active && styles.categoryCountActive,
                      ]}
                    >
                      <Text
                        style={[
                          styles.categoryCountText,
                          active &&
                            styles.categoryCountTextActive,
                        ]}
                      >
                        {category.count}
                      </Text>
                    </View>
                  </Pressable>
                )
              })}

              <Pressable
                onPress={() => setSelectedCategory("86'D")}
                style={[
                  styles.categoryButton,
                  styles.unavailableCategory,
                  selectedCategory === "86'D" &&
                    styles.unavailableCategoryActive,
                ]}
              >
                <AlertTriangle
                  size={14}
                  color={COLORS.red}
                />
                <Text style={styles.unavailableCategoryText}>
                  86'D
                </Text>
              </Pressable>
            </ScrollView>

            {/* SEARCH AND FILTER */}
            <View
              style={[
                styles.searchSection,
                isTablet && styles.searchSectionTablet,
              ]}
            >
              <View style={styles.searchInputContainer}>
                <Search
                  size={17}
                  color={COLORS.lightMuted}
                />

                <TextInput
                  value={searchQuery}
                  onChangeText={setSearchQuery}
                  placeholder="Find dish..."
                  placeholderTextColor={COLORS.lightMuted}
                  style={styles.searchInput}
                  returnKeyType="search"
                />

                {searchQuery.length > 0 && (
                  <Pressable
                    onPress={() => setSearchQuery('')}
                  >
                    <X size={17} color={COLORS.muted} />
                  </Pressable>
                )}
              </View>

              <View style={styles.filterActions}>
                <Pressable
                  style={styles.filterButton}
                  onPress={handleFilters}
                >
                  <Filter size={15} color={COLORS.muted} />
                  <Text style={styles.filterButtonText}>
                    Filter
                  </Text>
                </Pressable>

                <Pressable
                  style={styles.filterButton}
                  onPress={() =>
                    setSortByPopularity((value) => !value)
                  }
                >
                  <ArrowUpDown
                    size={15}
                    color={COLORS.muted}
                  />
                  <Text style={styles.filterButtonText}>
                    {sortByPopularity ? 'Popularity' : 'Name'}
                  </Text>
                </Pressable>
              </View>
            </View>

            {/* DISH LIST */}
            {filteredDishes.length === 0 ? (
              <View style={styles.emptyState}>
                <PackageX
                  size={36}
                  color={COLORS.lightMuted}
                />
                <Text style={styles.emptyTitle}>
                  No dishes found
                </Text>
                <Text style={styles.emptyDescription}>
                  Try another category or search keyword.
                </Text>
              </View>
            ) : (
              <View
                style={[
                  styles.dishList,
                  isDesktop && styles.dishListDesktop,
                  isTablet && styles.dishListTablet,
                ]}
              >
                {filteredDishes.map(renderDishCard)}
              </View>
            )}

            {/* LOAD MORE */}
            <Pressable
              style={styles.loadMoreButton}
              onPress={handleLoadMore}
            >
              <Text style={styles.loadMoreText}>
                Load More Items
              </Text>
            </Pressable>

            <Text style={styles.footerText}>
              ROMS · CHEF MENU MANAGEMENT
            </Text>
          </View>
        </ScrollView>
      </View>

      {/* MOBILE SIDEBAR */}
      {!isSidebarDesktop && (
        <Modal
          visible={sidebarVisible}
          transparent
          animationType="fade"
          onRequestClose={() => setSidebarVisible(false)}
        >
          <View style={styles.sidebarModal}>
            <Pressable
              style={styles.sidebarBackdrop}
              onPress={() => setSidebarVisible(false)}
            />

            <View style={styles.mobileSidebar}>
              <ChefSidebar
                activeKey="menu"
                onNavigate={handleNavigate}
                onClose={() => setSidebarVisible(false)}
              />
            </View>
          </View>
        </Modal>
      )}

      {/* RECIPE MODAL */}
      <Modal
        visible={selectedDish !== null}
        transparent
        animationType="slide"
        onRequestClose={() => setSelectedDish(null)}
      >
        <View style={styles.modalBackdrop}>
          <View
            style={[
              styles.modalCard,
              isDesktop && styles.modalCardDesktop,
            ]}
          >
            <View style={styles.modalHeader}>
              <View>
                <Text style={styles.modalEyebrow}>
                  CHEF WORKSPACE
                </Text>
                <Text style={styles.modalTitle}>
                  Dish Information
                </Text>
              </View>

              <Pressable
                style={styles.modalCloseButton}
                onPress={() => setSelectedDish(null)}
              >
                <X size={20} color={COLORS.text} />
              </Pressable>
            </View>

            {selectedDish && (
              <>
                <ScrollView
                  showsVerticalScrollIndicator={false}
                  style={styles.modalScroll}
                >
                  <Image
                    source={{ uri: selectedDish.image }}
                    style={styles.modalImage}
                    resizeMode="cover"
                  />

                  <Text style={styles.modalDishName}>
                    {selectedDish.name}
                  </Text>

                  <Text style={styles.modalDescription}>
                    {selectedDish.description}
                  </Text>

                  <View style={styles.modalInfoRow}>
                    <View style={styles.modalInfoItem}>
                      <Clock
                        size={16}
                        color={COLORS.amberDark}
                      />
                      <Text style={styles.modalInfoText}>
                        {selectedDish.prepTime} minutes
                      </Text>
                    </View>

                    <Text style={styles.modalPrice}>
                      ${selectedDish.price}
                    </Text>
                  </View>

                  {selectedDish.lowStockWarning && (
                    <View style={styles.modalWarning}>
                      <AlertTriangle
                        size={17}
                        color={COLORS.amberDark}
                      />
                      <Text style={styles.modalWarningText}>
                        {selectedDish.lowStockWarning}
                      </Text>
                    </View>
                  )}

                  {selectedDish.outOfStockReason && (
                    <View style={styles.modalWarning}>
                      <PackageX
                        size={17}
                        color={COLORS.red}
                      />
                      <Text style={styles.modalWarningText}>
                        {selectedDish.outOfStockReason}
                      </Text>
                    </View>
                  )}

                  <Text style={styles.modalDisclaimer}>
                    Recipe components and preparation instructions
                    have not been connected to the recipe service yet.
                  </Text>
                </ScrollView>

                <Pressable
                  style={styles.modalDoneButton}
                  onPress={() => setSelectedDish(null)}
                >
                  <Text style={styles.modalDoneText}>Close</Text>
                </Pressable>
              </>
            )}
          </View>
        </View>
      </Modal>
    </View>
  )
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    flexDirection: 'row',
    backgroundColor: COLORS.background,
  },

  desktopSidebar: {
    width: 260,
    height: '100%',
    backgroundColor: COLORS.navy,
  },

  mainContainer: {
    flex: 1,
    minWidth: 0,
    backgroundColor: COLORS.background,
  },

  header: {
    minHeight: 68,
    paddingHorizontal: 22,
    backgroundColor: COLORS.white,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    zIndex: 2,
  },

  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    minWidth: 0,
    gap: 12,
  },

  menuButton: {
    width: 40,
    height: 40,
    borderRadius: 11,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
  },

  headerTitle: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    minWidth: 0,
  },

  headerIcon: {
    width: 39,
    height: 39,
    borderRadius: 12,
    backgroundColor: '#FEF3C7',
    alignItems: 'center',
    justifyContent: 'center',
  },

  headerTitleContent: {
    minWidth: 0,
  },

  headerTitleText: {
    fontSize: 16,
    fontWeight: '800',
    color: COLORS.text,
  },

  headerSubtitle: {
    fontSize: 9,
    color: COLORS.muted,
    letterSpacing: 1.2,
    marginTop: 2,
    fontWeight: '700',
  },

  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
  },

  iconButton: {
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
    backgroundColor: COLORS.red,
  },

  scrollView: {
    flex: 1,
  },

  content: {
    padding: 20,
    paddingBottom: 40,
  },

  contentDesktop: {
    paddingHorizontal: 30,
    paddingVertical: 26,
  },

  contentSmallMobile: {
    paddingHorizontal: 13,
    paddingVertical: 17,
  },

  contentInner: {
    width: '100%',
    maxWidth: 1450,
    alignSelf: 'center',
  },

  pageHeading: {
    marginBottom: 20,
  },

  pageHeadingText: {
    maxWidth: 760,
  },

  pageTitle: {
    fontSize: 28,
    fontWeight: '900',
    color: '#0F172A',
    letterSpacing: -0.6,
  },

  pageDescription: {
    fontSize: 12,
    lineHeight: 19,
    color: COLORS.muted,
    marginTop: 6,
  },

  statsRow: {
    flexDirection: 'row',
    gap: 13,
    marginBottom: 17,
  },

  statsRowSmall: {
    gap: 8,
  },

  statCard: {
    flex: 1,
    minWidth: 0,
    minHeight: 91,
    borderRadius: 15,
    padding: 15,
    justifyContent: 'center',
  },

  statCardWarning: {
    backgroundColor: '#F4F2EE',
    borderLeftWidth: 4,
    borderLeftColor: COLORS.amberDark,
  },

  statCardNeutral: {
    backgroundColor: '#EDECE8',
  },

  statLabel: {
    fontSize: 9,
    fontWeight: '800',
    color: COLORS.muted,
    letterSpacing: 0.5,
  },

  statValueRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    flexWrap: 'wrap',
    gap: 5,
    marginTop: 6,
  },

  statDangerValue: {
    fontSize: 26,
    fontWeight: '900',
    color: COLORS.red,
  },

  statValue: {
    fontSize: 26,
    fontWeight: '900',
    color: COLORS.text,
  },

  statUnit: {
    fontSize: 10,
    color: COLORS.muted,
  },

  statTrend: {
    fontSize: 9,
    color: COLORS.amberDark,
    fontWeight: '700',
  },

  chefNote: {
    backgroundColor: '#EDECE8',
    borderRadius: 16,
    padding: 16,
    marginBottom: 25,
    borderWidth: 1,
    borderColor: COLORS.border,
  },

  chefNoteHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 9,
  },

  chefNoteTitle: {
    fontSize: 10,
    color: COLORS.muted,
    fontWeight: '800',
    letterSpacing: 1,
  },

  chefNoteText: {
    fontSize: 12,
    lineHeight: 20,
    color: '#475569',
    fontStyle: 'italic',
  },

  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },

  sectionTitle: {
    fontSize: 18,
    fontWeight: '900',
    color: COLORS.text,
  },

  sectionCount: {
    fontSize: 11,
    color: COLORS.muted,
  },

  categoryList: {
    gap: 9,
    paddingBottom: 17,
  },

  categoryButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 11,
    paddingHorizontal: 13,
    paddingVertical: 10,
  },

  categoryButtonActive: {
    backgroundColor: COLORS.amber,
    borderColor: COLORS.amber,
  },

  categoryText: {
    color: COLORS.muted,
    fontSize: 11,
    fontWeight: '700',
  },

  categoryTextActive: {
    color: COLORS.white,
  },

  categoryCount: {
    backgroundColor: '#F1F5F9',
    borderRadius: 10,
    paddingHorizontal: 6,
    paddingVertical: 3,
  },

  categoryCountActive: {
    backgroundColor: '#B45309',
  },

  categoryCountText: {
    color: COLORS.muted,
    fontSize: 9,
    fontWeight: '700',
  },

  categoryCountTextActive: {
    color: COLORS.white,
  },

  unavailableCategory: {
    borderColor: '#FECACA',
    backgroundColor: COLORS.redLight,
  },

  unavailableCategoryActive: {
    borderWidth: 2,
    borderColor: COLORS.red,
  },

  unavailableCategoryText: {
    color: COLORS.red,
    fontSize: 10,
    fontWeight: '800',
  },

  searchSection: {
    gap: 10,
    marginBottom: 17,
  },

  searchSectionTablet: {
    flexDirection: 'row',
    alignItems: 'center',
  },

  searchInputContainer: {
    minHeight: 46,
    flex: 1,
    minWidth: 0,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    paddingHorizontal: 12,
  },

  searchInput: {
    flex: 1,
    minWidth: 0,
    color: COLORS.text,
    fontSize: 13,
    paddingVertical: 10,
  },

  filterActions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },

  filterButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 10,
    backgroundColor: '#EDECE8',
  },

  filterButtonText: {
    color: COLORS.text,
    fontSize: 11,
    fontWeight: '700',
  },

  dishList: {
    gap: 15,
  },

  dishListDesktop: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'stretch',
  },

  dishListTablet: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'stretch',
  },

  dishCard: {
    backgroundColor: COLORS.white,
    borderRadius: 17,
    borderWidth: 1,
    borderColor: COLORS.border,
    overflow: 'hidden',
  },

  dishCardDesktop: {
    width: '48.8%',
  },

  dishCardUnavailable: {
    backgroundColor: '#F8FAFC',
    opacity: 0.88,
  },

  imageContainer: {
    height: 185,
    backgroundColor: '#E2E8F0',
    position: 'relative',
  },

  imageContainerDesktop: {
    height: 205,
  },

  imageContainerTablet: {
    height: 175,
  },

  dishImage: {
    width: '100%',
    height: '100%',
  },

  dishImageUnavailable: {
    opacity: 0.45,
  },

  signatureBadge: {
    position: 'absolute',
    bottom: 11,
    left: 11,
    backgroundColor: COLORS.amberDark,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 7,
  },

  signatureBadgeText: {
    color: COLORS.white,
    fontSize: 10,
    fontWeight: '800',
  },

  lowStockBadge: {
    position: 'absolute',
    top: 11,
    left: 11,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#1E293B',
    paddingHorizontal: 9,
    paddingVertical: 6,
    borderRadius: 7,
  },

  lowStockBadgeText: {
    color: COLORS.white,
    fontSize: 10,
    fontWeight: '700',
  },

  unavailableOverlay: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: 'rgba(0,0,0,0.4)',
    alignItems: 'center',
    justifyContent: 'center',
  },

  unavailableBadge: {
    color: COLORS.white,
    backgroundColor: COLORS.red,
    paddingHorizontal: 15,
    paddingVertical: 8,
    borderRadius: 7,
    fontWeight: '900',
    fontSize: 13,
  },

  dishInfo: {
    padding: 15,
  },

  dishTopRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
  },

  dishNameContainer: {
    flex: 1,
    minWidth: 0,
  },

  dishName: {
    fontSize: 15,
    fontWeight: '900',
    color: '#0F172A',
    lineHeight: 22,
  },

  dishNameUnavailable: {
    color: COLORS.muted,
    textDecorationLine: 'line-through',
  },

  dishDescription: {
    fontSize: 11,
    lineHeight: 18,
    color: COLORS.muted,
    marginTop: 5,
  },

  dishDescriptionWarning: {
    color: '#92400E',
    fontWeight: '600',
  },

  dishDescriptionUnavailable: {
    color: COLORS.red,
  },

  warningRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginTop: 6,
  },

  warningText: {
    fontSize: 10,
    color: COLORS.amberDark,
    fontWeight: '700',
  },

  priceContainer: {
    alignItems: 'flex-end',
    minWidth: 66,
  },

  price: {
    fontSize: 19,
    fontWeight: '900',
    color: COLORS.text,
  },

  marginBadge: {
    fontSize: 9,
    color: '#78350F',
    backgroundColor: COLORS.amberLight,
    paddingHorizontal: 6,
    paddingVertical: 4,
    borderRadius: 5,
    marginTop: 5,
    overflow: 'hidden',
    fontWeight: '800',
  },

  dishDivider: {
    height: 1,
    backgroundColor: '#F1F5F9',
    marginVertical: 14,
  },

  dishBottomRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },

  prepTimeContainer: {
    flex: 1,
    minWidth: 0,
  },

  smallLabel: {
    color: COLORS.lightMuted,
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 0.7,
    marginBottom: 7,
  },

  prepTimeControls: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    backgroundColor: '#F1F5F9',
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 9,
    padding: 3,
  },

  quantityButton: {
    width: 30,
    height: 30,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 6,
  },

  disabledButton: {
    opacity: 0.3,
  },

  prepTimeValue: {
    minWidth: 42,
    textAlign: 'center',
    fontSize: 12,
    fontWeight: '800',
    color: COLORS.text,
  },

  recipeButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 9,
    paddingHorizontal: 11,
    backgroundColor: '#FEF3C7',
    borderRadius: 8,
  },

  recipeButtonText: {
    fontSize: 11,
    color: COLORS.amberDark,
    fontWeight: '800',
  },

  availabilityRow: {
    marginTop: 14,
    paddingTop: 11,
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },

  availabilityLabelContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },

  availabilityDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },

  availabilityText: {
    fontSize: 11,
    fontWeight: '800',
  },

  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 50,
    backgroundColor: COLORS.white,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
  },

  emptyTitle: {
    color: COLORS.text,
    fontWeight: '800',
    fontSize: 15,
    marginTop: 12,
  },

  emptyDescription: {
    color: COLORS.muted,
    fontSize: 11,
    marginTop: 5,
    textAlign: 'center',
    paddingHorizontal: 15,
  },

  loadMoreButton: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    backgroundColor: COLORS.white,
    marginTop: 20,
  },

  loadMoreText: {
    color: COLORS.text,
    fontWeight: '800',
    fontSize: 12,
  },

  footerText: {
    textAlign: 'center',
    color: COLORS.lightMuted,
    fontSize: 9,
    fontWeight: '700',
    letterSpacing: 1.3,
    marginTop: 27,
  },

  sidebarModal: {
    flex: 1,
    flexDirection: 'row',
    backgroundColor: 'transparent',
  },

  sidebarBackdrop: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(15,23,42,0.55)',
  },

  mobileSidebar: {
    width: 275,
    maxWidth: '85%',
    height: '100%',
    backgroundColor: COLORS.navy,
  },

  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15,23,42,0.55)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 16,
  },

  modalCard: {
    width: '100%',
    maxHeight: '90%',
    backgroundColor: COLORS.white,
    borderRadius: 22,
    padding: 20,
    paddingBottom: 22,
  },

  modalCardDesktop: {
    maxWidth: 560,
  },

  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 15,
  },

  modalEyebrow: {
    color: COLORS.amberDark,
    fontSize: 9,
    fontWeight: '900',
    letterSpacing: 1.2,
    marginBottom: 4,
  },

  modalTitle: {
    color: COLORS.text,
    fontSize: 19,
    fontWeight: '900',
  },

  modalCloseButton: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
  },

  modalScroll: {
    flexGrow: 0,
  },

  modalImage: {
    width: '100%',
    height: 190,
    borderRadius: 13,
    backgroundColor: '#E2E8F0',
  },

  modalDishName: {
    color: COLORS.text,
    fontSize: 19,
    fontWeight: '900',
    marginTop: 15,
  },

  modalDescription: {
    color: COLORS.muted,
    fontSize: 12,
    lineHeight: 19,
    marginTop: 5,
  },

  modalInfoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 16,
    paddingVertical: 13,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: COLORS.border,
  },

  modalInfoItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },

  modalInfoText: {
    color: COLORS.text,
    fontSize: 12,
    fontWeight: '700',
  },

  modalPrice: {
    color: COLORS.amberDark,
    fontSize: 19,
    fontWeight: '900',
  },

  modalWarning: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    backgroundColor: '#FFFBEB',
    padding: 12,
    borderRadius: 10,
    marginTop: 12,
  },

  modalWarningText: {
    flex: 1,
    color: '#92400E',
    fontSize: 11,
    lineHeight: 17,
    fontWeight: '600',
  },

  modalDisclaimer: {
    color: COLORS.muted,
    fontSize: 11,
    lineHeight: 18,
    marginTop: 15,
  },

  modalDoneButton: {
    alignItems: 'center',
    backgroundColor: COLORS.amberDark,
    paddingVertical: 14,
    borderRadius: 11,
    marginTop: 17,
  },

  modalDoneText: {
    color: COLORS.white,
    fontSize: 13,
    fontWeight: '800',
  },
})
