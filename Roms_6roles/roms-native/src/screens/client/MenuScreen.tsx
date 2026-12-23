import React, { useMemo, useState } from 'react'
import {
  ActivityIndicator,
  Alert,
  Image,
  ImageBackground,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  useWindowDimensions,
} from 'react-native'
import { useNavigation, useRoute } from '@react-navigation/native'
import { useQuery } from '@tanstack/react-query'
import {
  ShoppingCart,
  SlidersHorizontal,
  Search,
  X,
  ChevronDown,
  ChevronUp,
  ArrowLeft,
  Sparkles,
  UtensilsCrossed,
} from 'lucide-react-native'
import ClientFooter from '@/components/client/ClientFooter'
import { useCartStore } from '@/stores/cartStore'
import { menuService } from '@/services/modules/menuService'
import { queryKeys } from '@/constants/queryKeys'
import { useClientLocale } from '@/contexts/ClientLocaleContext'
import { ROUTES } from '@/constants/routes'
import { formatCustomerUSD, parseValidPrice } from '@/utils/formatCustomerUSD'

const COLORS = {
  background: '#FFFAF2',
  white: '#FFFFFF',
  dark: '#1C1917',
  muted: '#78716C',
  orange: '#F97316',
  orangeDark: '#EA580C',
  orangeLight: '#FFF7ED',
  border: '#E7E5E4',
  danger: '#DC2626',
  gray: '#A8A29E',
}

const DEFAULT_DISH_IMAGE =
  'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=800&q=80'

const MENU_BANNER_IMAGE =
  'https://images.unsplash.com/photo-1414235077428-338989a2e8c0?auto=format&fit=crop&w=1400&q=85'

const COLLECTION_IMAGE =
  'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?auto=format&fit=crop&w=800&q=80'

export default function MenuScreen() {
  const { t } = useClientLocale()
  const navigation = useNavigation<any>()
  const route = useRoute<any>()
  const reservationDraft = route.params?.reservationDraft

  const { width } = useWindowDimensions()

  // Responsive breakpoints
  const isDesktop = width >= 1024
  const isTablet = width >= 768 && width < 1024
  const isWideScreen = width >= 1440

  const addItem = useCartStore((state) => state.addItem)
  const cartItems = useCartStore((state) => state.items)
  const selectedDineInTable = useCartStore((state) => state.selectedDineInTable)
  const cartCount = useMemo(
    () => cartItems.reduce((sum, item) => sum + item.quantity, 0),
    [cartItems],
  )

  const [selectedCategory, setSelectedCategory] = useState('All')
  const [maxPrice, setMaxPrice] = useState(30)
  const [selectedTag, setSelectedTag] = useState('')
  const [searchQuery, setSearchQuery] = useState('')
  const [showFilters, setShowFilters] = useState(true)

  // Load menu items
  const {
    data: menuItems = [],
    isLoading: isMenuLoading,
    isError: menuError,
    refetch: refetchMenu,
  } = useQuery({
    queryKey: queryKeys.menu.all(),
    queryFn: menuService.getAll,
  })

  // Load menu categories
  const {
    data: menuCategories = [],
    isLoading: isCategoriesLoading,
  } = useQuery({
    queryKey: queryKeys.menu.categories(),
    queryFn: menuService.getCategories,
  })

  // Active categories
  const categories = useMemo(() => {
    return [
      { id: 'All', name: t('Tất cả', 'All') },
      ...menuCategories
        .filter((category) => category.isActive)
        .map((category) => ({
          id: category.id,
          name: category.name,
        })),
    ]
  }, [menuCategories, t])

  const popularTags = menuCategories
    .filter((category) => category.isActive)
    .map((category) => ({ id: category.id, name: category.name }))

  // Filter dishes
  const filteredDishes = useMemo(() => {
    const normalizedSearch = searchQuery.trim().toLocaleLowerCase()
    return menuItems.filter((dish) => {
      const dishCategoryId = dish.categoryId ?? dish.category?.id ?? ''
      const matchCategory =
        selectedCategory === 'All' ||
        dishCategoryId === selectedCategory

      const price = parseValidPrice(dish.price)
      const matchPrice = price !== null && price >= 0 && price <= maxPrice

      const searchableText = [
        dish.name,
        dish.description ?? '',
        dish.category?.name ?? '',
      ]
        .join(' ')
        .toLocaleLowerCase()

      const matchSearch =
        !normalizedSearch || searchableText.includes(normalizedSearch)

      const matchTag =
        !selectedTag ||
        dishCategoryId === selectedTag

      return matchCategory && matchPrice && matchSearch && matchTag
    })
  }, [
    menuItems,
    selectedCategory,
    maxPrice,
    selectedTag,
    searchQuery,
  ])

  // Category counts
  const getCategoryCount = (categoryId: string) => {
    if (categoryId === 'All') {
      return menuItems.length
    }

    return menuItems.filter(
      (dish) => (dish.categoryId ?? dish.category?.id) === categoryId,
    ).length
  }

  // Cart information
  const cartCategoryIds = useMemo(
    () =>
      new Set(
        cartItems.map(({ menuItem }) => menuItem.categoryId ?? menuItem.category?.id),
      ),
    [cartItems],
  )

  const cartDishIds = useMemo(
    () =>
      new Set(
        cartItems.map(({ menuItem }) => menuItem.id),
      ),
    [cartItems],
  )

  // Recommended dishes
  const recommendations = useMemo(() => {
    return menuItems
      .filter(
        (dish) =>
          dish.isAvailable &&
          !dish.isLowStock &&
          parseValidPrice(dish.price) !== null &&
          !cartDishIds.has(dish.id),
      )
      .sort((a, b) => {
        const aCat = a.categoryId ?? a.category?.id
        const bCat = b.categoryId ?? b.category?.id
        const aScore =
          (a.isRecommendable ? 2 : 0) +
          (cartCategoryIds.has(aCat) ? 1 : 0)

        const bScore =
          (b.isRecommendable ? 2 : 0) +
          (cartCategoryIds.has(bCat) ? 1 : 0)

        return bScore - aScore
      })
      .slice(0, 3)
  }, [menuItems, cartDishIds, cartCategoryIds])

  const openDishDetail = (dishId: string) => {
    navigation.navigate('DishDetail', { dishId })
  }

  const handleAddToCart = (dish: any) => {
    const validPrice = parseValidPrice(dish.price)
    if (!dish.isAvailable || dish.isLowStock || validPrice === null) {
      Alert.alert(
        t('Không thể thêm món', 'Unavailable dish'),
        validPrice === null
          ? t('Món ăn hiện chưa có giá hợp lệ.', 'This dish has no available price.')
          : t('Món ăn hiện không khả dụng.', 'This dish is currently unavailable.'),
      )
      return
    }

    addItem({ ...dish, price: validPrice }, 1)

    Alert.alert(
      t('Đã thêm vào giỏ hàng', 'Added to cart'),
      t(
        `${dish.name} đã được thêm vào giỏ hàng.`,
        `${dish.name} has been added to your cart.`,
      ),
    )
  }

  const resetFilters = () => {
    setSelectedCategory('All')
    setMaxPrice(50)
    setSelectedTag('')
    setSearchQuery('')
  }

  const isLoading = isMenuLoading || isCategoriesLoading

  // Responsive styles
  const responsiveContentStyle = {
    width: '100%' as const,
    maxWidth: isWideScreen ? 1360 : 1200,
    alignSelf: 'center' as const,
    paddingHorizontal: isDesktop ? 28 : isTablet ? 22 : 16,
  }

  const responsiveMainLayoutStyle = isDesktop
    ? styles.mainLayoutDesktop
    : styles.mainLayout

  const responsiveDishListStyle = [
    styles.dishList,
    isDesktop && styles.dishListDesktop,
    isTablet && styles.dishListTablet,
  ]

  const responsiveDishCardStyle = [
    styles.dishCard,
    isDesktop && styles.dishCardDesktop,
    isTablet && styles.dishCardTablet,
  ]

  return (
    <View style={styles.screen}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {/* HEADER BANNER */}
        <ImageBackground
          source={{ uri: MENU_BANNER_IMAGE }}
          style={[
            styles.banner,
            isDesktop && styles.bannerDesktop,
          ]}
          imageStyle={styles.bannerImage}
        >
          <View style={styles.bannerOverlay} />

          <View
            style={[
              styles.bannerContent,
              isDesktop && styles.bannerContentDesktop,
            ]}
          >
            <Text
              style={[
                styles.bannerTitle,
                isDesktop && styles.bannerTitleDesktop,
              ]}
            >
              {t('Thực Đơn', 'Food Menu')}
            </Text>

            <Text
              style={[
                styles.bannerSubtitle,
                isDesktop && styles.bannerSubtitleDesktop,
              ]}
            >
              {t(
                'Trải nghiệm hương vị độc đáo và sáng tạo từ ROMS',
                'Experience the unique and creative flavors from ROMS',
              )}
            </Text>
          </View>
        </ImageBackground>

        {reservationDraft ? (
          <Pressable
            accessibilityRole="button"
            style={styles.returnReservationButton}
            onPress={() => navigation.navigate(ROUTES.RESERVATION, { reservationDraft })}
          >
            <ArrowLeft size={17} color={COLORS.white} />
            <Text style={styles.returnReservationText}>
              {t('Quay lại đặt bàn', 'Return to reservation')}
            </Text>
          </Pressable>
        ) : selectedDineInTable ? (
          <View
            style={{
              maxWidth: 1200,
              width: '100%',
              alignSelf: 'center',
              marginTop: 14,
              marginHorizontal: 16,
              paddingHorizontal: 16,
              paddingVertical: 12,
              backgroundColor: '#171717',
              borderRadius: 12,
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: 10,
            }}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <UtensilsCrossed size={17} color="#F97316" />
              <Text style={{ color: '#FFFFFF', fontSize: 14, fontWeight: '800' }}>
                {t(
                  `Đang gọi món cho Bàn ${selectedDineInTable.tableNumber}${typeof selectedDineInTable.floor === 'number' ? ` (Tầng ${selectedDineInTable.floor})` : ''}`,
                  `Ordering for Table ${selectedDineInTable.tableNumber}${typeof selectedDineInTable.floor === 'number' ? ` (Floor ${selectedDineInTable.floor})` : ''}`,
                )}
              </Text>
            </View>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <Pressable
                onPress={() => navigation.navigate(ROUTES.CLIENT.ORDER_STATUS, { pickTable: true })}
                style={{
                  borderWidth: 1,
                  borderColor: '#404040',
                  backgroundColor: '#262626',
                  paddingHorizontal: 12,
                  paddingVertical: 7,
                  borderRadius: 8,
                }}
              >
                <Text style={{ color: '#F5F5F4', fontSize: 12, fontWeight: '700' }}>
                  {t('Đổi bàn', 'Change table')}
                </Text>
              </Pressable>
              <Pressable
                onPress={() =>
                  navigation.navigate(ROUTES.CLIENT.CART, {
                    tableId: selectedDineInTable.id,
                  })
                }
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 6,
                  backgroundColor: '#D95D16',
                  paddingHorizontal: 14,
                  paddingVertical: 7,
                  borderRadius: 8,
                }}
              >
                <ShoppingCart size={14} color="#FFFFFF" />
                <Text style={{ color: '#FFFFFF', fontSize: 12, fontWeight: '800' }}>
                  {t(`Giỏ hàng & Gửi đơn (${cartCount})`, `Cart & Send Order (${cartCount})`)}
                </Text>
              </Pressable>
            </View>
          </View>
        ) : null}

        <View style={responsiveContentStyle}>
          {/* RECOMMENDATIONS */}
          {recommendations.length > 0 && (
            <View
              style={[
                styles.recommendationSection,
                isDesktop && styles.recommendationSectionDesktop,
              ]}
            >
              <View style={styles.sectionTitleRow}>
                <Sparkles
                  size={21}
                  color={COLORS.orange}
                  fill={COLORS.orange}
                />

                <Text style={styles.sectionTitle}>
                  {cartItems.length
                    ? t('Thêm món phù hợp', 'Add a pairing')
                    : t(
                        'Món ăn gợi ý cho bạn',
                        'Recommended Dishes for You',
                      )}
                </Text>
              </View>

              <Text style={styles.recommendationSubtitle}>
                {cartItems.length
                  ? t(
                      'Những món phù hợp với giỏ hàng của bạn',
                      'Dishes that pair well with your cart',
                    )
                  : t(
                      'Những lựa chọn nổi bật dành cho bạn',
                      'Popular picks selected for you',
                    )}
              </Text>

              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.recommendationList}
              >
                {recommendations.map((dish) => (
                  <View
                    key={`recommendation-${dish.id}`}
                    style={[
                      styles.recommendationCard,
                      isDesktop &&
                        styles.recommendationCardDesktop,
                    ]}
                  >
                    <Pressable
                      onPress={() => openDishDetail(dish.id)}
                    >
                      <Image
                        source={{
                          uri: dish.imageUrl || DEFAULT_DISH_IMAGE,
                        }}
                        style={styles.recommendationImage}
                      />
                    </Pressable>

                    <View style={styles.recommendationInfo}>
                      <Pressable
                        onPress={() => openDishDetail(dish.id)}
                      >
                        <Text
                          style={styles.recommendationName}
                          numberOfLines={1}
                        >
                          {dish.name}
                        </Text>
                      </Pressable>

                      <Text
                        style={styles.recommendationDescription}
                        numberOfLines={2}
                      >
                        {dish.description || ''}
                      </Text>

                      <View style={styles.recommendationBottom}>
                        <Text style={styles.recommendationPrice}>
                          {(() => {
                            const price = parseValidPrice(dish.price)
                            return price === null
                              ? t('Chưa có giá', 'Price unavailable')
                              : formatCustomerUSD(price)
                          })()}
                        </Text>

                        <Pressable
                          style={styles.smallAddButton}
                          onPress={() => handleAddToCart(dish)}
                        >
                          <ShoppingCart
                            size={15}
                            color={COLORS.white}
                          />
                        </Pressable>
                      </View>
                    </View>
                  </View>
                ))}
              </ScrollView>
            </View>
          )}

          {/* MAIN CONTENT */}
          <View style={responsiveMainLayoutStyle}>
            {/* FILTER SIDEBAR */}
            <View
              style={[
                styles.filterPanel,
                isDesktop && styles.filterPanelDesktop,
              ]}
            >
              <Pressable
                style={styles.filterHeader}
                onPress={() => setShowFilters((previous) => !previous)}
              >
                <View style={styles.filterHeaderLeft}>
                  <SlidersHorizontal
                    size={19}
                    color={COLORS.orange}
                  />

                  <Text style={styles.filterHeaderTitle}>
                    {t('Bộ lọc thực đơn', 'Menu Filters')}
                  </Text>
                </View>

                {showFilters ? (
                  <ChevronUp size={20} color={COLORS.muted} />
                ) : (
                  <ChevronDown size={20} color={COLORS.muted} />
                )}
              </Pressable>

              {showFilters && (
                <View style={styles.filterContainer}>
                  {/* SEARCH */}
                  <View style={styles.searchContainer}>
                    <Search
                      size={18}
                      color={COLORS.muted}
                    />

                    <TextInput
                      value={searchQuery}
                      onChangeText={setSearchQuery}
                      placeholder={t(
                        'Tìm món ăn...',
                        'Search dishes...',
                      )}
                      placeholderTextColor={COLORS.gray}
                      style={styles.searchInput}
                      returnKeyType="search"
                    />

                    {searchQuery.length > 0 && (
                      <Pressable onPress={() => setSearchQuery('')}>
                        <X size={18} color={COLORS.muted} />
                      </Pressable>
                    )}
                  </View>

                  {/* CATEGORIES */}
                  <Text style={styles.filterTitle}>
                    {t('Danh mục', 'Categories')}
                  </Text>

                  <View style={styles.categoryList}>
                    {categories.map((category) => {
                      const isSelected =
                        selectedCategory === category.id

                      return (
                        <Pressable
                          key={category.id}
                          onPress={() =>
                            setSelectedCategory(category.id)
                          }
                          style={[
                            styles.categoryButton,
                            isSelected &&
                              styles.categoryButtonSelected,
                          ]}
                        >
                          <Text
                            style={[
                              styles.categoryButtonText,
                              isSelected &&
                                styles.categoryButtonTextSelected,
                            ]}
                          >
                            {category.name}
                          </Text>

                          <Text
                            style={[
                              styles.categoryCount,
                              isSelected &&
                                styles.categoryCountSelected,
                            ]}
                          >
                            {getCategoryCount(category.id)}
                          </Text>
                        </Pressable>
                      )
                    })}
                  </View>

                  {/* PRICE FILTER */}
                  <View style={styles.filterDivider} />

                  <View style={styles.priceHeader}>
                    <Text style={styles.filterTitle}>
                      {t('Lọc theo giá', 'Price Filter')}
                    </Text>

                    <Text style={styles.priceValue}>
                      ${maxPrice}
                    </Text>
                  </View>

                  <Text style={styles.priceDescription}>
                    {t(
                      'Giá tối đa của món ăn',
                      'Maximum dish price',
                    )}
                  </Text>

                  <View style={styles.priceControls}>
                    <Pressable
                      style={styles.priceAdjustButton}
                      onPress={() =>
                        setMaxPrice((value) =>
                          Math.max(0, value - 5),
                        )
                      }
                      disabled={maxPrice <= 0}
                    >
                      <Text style={styles.priceAdjustText}>−</Text>
                    </Pressable>

                    <View style={styles.priceProgressContainer}>
                      <View
                        style={[
                          styles.priceProgress,
                          {
                            width: `${(maxPrice / 50) * 100}%`,
                          },
                        ]}
                      />
                    </View>

                    <Pressable
                      style={styles.priceAdjustButton}
                      onPress={() =>
                        setMaxPrice((value) =>
                          Math.min(50, value + 5),
                        )
                      }
                      disabled={maxPrice >= 50}
                    >
                      <Text style={styles.priceAdjustText}>+</Text>
                    </Pressable>
                  </View>

                  <View style={styles.priceFooter}>
                    <Text style={styles.priceRange}>$0</Text>

                    <Pressable onPress={() => setMaxPrice(50)}>
                      <Text style={styles.resetText}>
                        {t('Đặt lại giá', 'Reset price')}
                      </Text>
                    </Pressable>

                    <Text style={styles.priceRange}>$50</Text>
                  </View>

                  {/* POPULAR TAGS */}
                  <View style={styles.filterDivider} />

                  <Text style={styles.filterTitle}>
                    {t('Tags phổ biến', 'Popular Tags')}
                  </Text>

                  <View style={styles.tagList}>
                    {popularTags.map((tag) => {
                      const isSelected = selectedTag === tag.id

                      return (
                        <Pressable
                          key={tag.id}
                          onPress={() => {
                            setSelectedCategory('All')
                            setSelectedTag(isSelected ? '' : tag.id)
                          }}
                          style={[
                            styles.tagButton,
                            isSelected && styles.tagButtonSelected,
                          ]}
                        >
                          <Text
                            style={[
                              styles.tagText,
                              isSelected && styles.tagTextSelected,
                            ]}
                          >
                            {tag.name}
                          </Text>
                        </Pressable>
                      )
                    })}
                  </View>

                  {/* RESET ALL */}
                  <Pressable
                    style={styles.resetAllButton}
                    onPress={resetFilters}
                  >
                    <X size={15} color={COLORS.orangeDark} />

                    <Text style={styles.resetAllText}>
                      {t('Xóa tất cả bộ lọc', 'Clear all filters')}
                    </Text>
                  </Pressable>
                </View>
              )}
            </View>

            {/* MENU RESULTS */}
            <View
              style={[
                styles.resultsContainer,
                isDesktop && styles.resultsContainerDesktop,
              ]}
            >
              {/* COLLECTION BANNER */}
              <ImageBackground
                source={{ uri: COLLECTION_IMAGE }}
                style={[
                  styles.collectionBanner,
                  isDesktop && styles.collectionBannerDesktop,
                ]}
                imageStyle={styles.collectionImage}
              >
                <View style={styles.collectionOverlay} />

                <View style={styles.collectionContent}>
                  <Text style={styles.collectionLabel}>
                    SPECIAL OFFER
                  </Text>

                  <Text
                    style={[
                      styles.collectionTitle,
                      isDesktop && styles.collectionTitleDesktop,
                    ]}
                  >
                    Foods Collections
                  </Text>

                  <Text style={styles.collectionDescription}>
                    Get up to 30% off family party combo packages.
                  </Text>
                </View>
              </ImageBackground>

              {/* DISHES HEADER */}
              <View style={styles.dishesHeader}>
                <View>
                  <Text style={styles.dishesTitle}>
                    {t('Khám phá thực đơn', 'Explore Our Menu')}
                  </Text>

                  <Text style={styles.dishesSubtitle}>
                    {t(
                      `${filteredDishes.length} món ăn`,
                      `${filteredDishes.length} dishes`,
                    )}
                  </Text>
                </View>

                <View style={styles.dishesIcon}>
                  <UtensilsCrossed
                    size={21}
                    color={COLORS.orange}
                  />
                </View>
              </View>

              {/* LOADING */}
              {isLoading ? (
                <View style={styles.stateContainer}>
                  <ActivityIndicator
                    size="large"
                    color={COLORS.orange}
                  />

                  <Text style={styles.stateText}>
                    {t(
                      'Đang tải thực đơn...',
                      'Loading menu...',
                    )}
                  </Text>
                </View>
              ) : menuError ? (
                <View style={styles.stateContainer}>
                  <Text style={styles.errorText}>
                    {t(
                      'Không thể tải thực đơn. Vui lòng thử lại.',
                      'Unable to load the menu. Please try again later.',
                    )}
                  </Text>

                  <Pressable
                    style={styles.retryButton}
                    onPress={() => refetchMenu()}
                  >
                    <Text style={styles.retryButtonText}>
                      {t('Thử lại', 'Try again')}
                    </Text>
                  </Pressable>
                </View>
              ) : filteredDishes.length === 0 ? (
                <View style={styles.stateContainer}>
                  <UtensilsCrossed
                    size={38}
                    color={COLORS.gray}
                  />

                  <Text style={styles.emptyTitle}>
                    {t(
                      'Không tìm thấy món ăn',
                      'No dishes found',
                    )}
                  </Text>

                  <Text style={styles.stateText}>
                    {t(
                      'Không có món ăn phù hợp với bộ lọc.',
                      'No dishes match your selected filters.',
                    )}
                  </Text>

                  <Pressable
                    style={styles.retryButton}
                    onPress={resetFilters}
                  >
                    <Text style={styles.retryButtonText}>
                      {t('Xóa bộ lọc', 'Clear filters')}
                    </Text>
                  </Pressable>
                </View>
              ) : (
                <View style={responsiveDishListStyle}>
                  {filteredDishes.map((dish) => {
                    const unavailable =
                      !dish.isAvailable || dish.isLowStock

                    return (
                      <View
                        key={dish.id}
                        style={responsiveDishCardStyle}
                      >
                        <Pressable
                          onPress={() => openDishDetail(dish.id)}
                        >
                          <View style={styles.dishImageContainer}>
                            <Image
                              source={{
                                uri:
                                  dish.imageUrl ||
                                  DEFAULT_DISH_IMAGE,
                              }}
                              style={styles.dishImage}
                              resizeMode="cover"
                            />

                            {(dish.tags?.length ?? 0) > 0 && (
                              <View style={styles.dishTag}>
                                <Text style={styles.dishTagText}>
                                  {dish.tags?.[0] ?? ''}
                                </Text>
                              </View>
                            )}

                            {unavailable && (
                              <View style={styles.unavailableBadge}>
                                <Text
                                  style={styles.unavailableBadgeText}
                                >
                                  {t('Tạm hết', 'Unavailable')}
                                </Text>
                              </View>
                            )}
                          </View>
                        </Pressable>

                        <View style={styles.dishInfo}>
                          <Pressable
                            onPress={() =>
                              openDishDetail(dish.id)
                            }
                          >
                            <Text
                              style={styles.dishName}
                              numberOfLines={1}
                            >
                              {dish.name}
                            </Text>
                          </Pressable>

                          <Text
                            style={styles.dishDescription}
                            numberOfLines={2}
                          >
                            {dish.description ||
                              t(
                                'Món ăn hấp dẫn từ ROMS.',
                                'A delicious dish from ROMS.',
                              )}
                          </Text>

                          <View style={styles.dishBottom}>
                            <Text style={styles.dishPrice}>
                              {(() => {
                                const price = parseValidPrice(dish.price)
                                return price === null
                                  ? t('Chưa có giá', 'Price unavailable')
                                  : formatCustomerUSD(price)
                              })()}
                            </Text>

                            <Pressable
                              disabled={unavailable || parseValidPrice(dish.price) === null}
                              onPress={() =>
                                handleAddToCart(dish)
                              }
                              style={[
                                styles.addButton,
                                (unavailable || parseValidPrice(dish.price) === null) &&
                                  styles.addButtonDisabled,
                              ]}
                            >
                              <ShoppingCart
                                size={18}
                                color={COLORS.white}
                              />
                            </Pressable>
                          </View>
                        </View>
                      </View>
                    )
                  })}
                </View>
              )}
            </View>
          </View>
        </View>

        {/* FOOTER */}
       <ClientFooter navigation={navigation} />
       
      </ScrollView>
    </View>
  )
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: COLORS.background,
  },

  returnReservationButton: {
    minHeight: 46,
    marginHorizontal: 20,
    marginTop: 14,
    paddingHorizontal: 14,
    borderRadius: 10,
    backgroundColor: COLORS.orangeDark,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },

  returnReservationText: {
    color: COLORS.white,
    fontSize: 14,
    fontWeight: '800',
  },

  scrollContent: {
    paddingBottom: 0,
  },

  // Banner
  banner: {
    height: 230,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: COLORS.dark,
  },

  bannerDesktop: {
    height: 300,
  },

  bannerImage: {
    resizeMode: 'cover',
  },

  bannerOverlay: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(20, 15, 10, 0.58)',
  },

  bannerContent: {
    paddingHorizontal: 24,
    alignItems: 'center',
  },

  bannerContentDesktop: {
    maxWidth: 900,
    width: '100%',
    paddingHorizontal: 40,
  },

  bannerTitle: {
    color: COLORS.white,
    fontSize: 36,
    fontWeight: '800',
    letterSpacing: 1,
    textAlign: 'center',
  },

  bannerTitleDesktop: {
    fontSize: 48,
  },

  bannerSubtitle: {
    color: '#FDBA74',
    fontSize: 13,
    fontWeight: '600',
    textAlign: 'center',
    marginTop: 12,
    lineHeight: 20,
  },

  bannerSubtitleDesktop: {
    fontSize: 16,
    lineHeight: 25,
    maxWidth: 650,
  },

  content: {
    paddingHorizontal: 16,
    paddingTop: 22,
  },

  // Recommendations
  recommendationSection: {
    backgroundColor: '#FFF7ED',
    borderWidth: 1,
    borderColor: '#FED7AA',
    borderRadius: 20,
    padding: 15,
    marginBottom: 24,
  },

  recommendationSectionDesktop: {
    padding: 22,
    marginTop: 28,
    marginBottom: 30,
  },

  sectionTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },

  sectionTitle: {
    flex: 1,
    color: COLORS.dark,
    fontSize: 17,
    fontWeight: '800',
  },

  recommendationSubtitle: {
    color: COLORS.muted,
    fontSize: 12,
    marginTop: 7,
    marginBottom: 13,
  },

  recommendationList: {
    gap: 12,
    paddingRight: 4,
  },

  recommendationCard: {
    width: 245,
    flexDirection: 'row',
    backgroundColor: COLORS.white,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 9,
    gap: 10,
  },

  recommendationCardDesktop: {
    width: 290,
  },

  recommendationImage: {
    width: 78,
    height: 90,
    borderRadius: 10,
    backgroundColor: '#F5F5F4',
  },

  recommendationInfo: {
    flex: 1,
    justifyContent: 'space-between',
    paddingVertical: 2,
    minWidth: 0,
  },

  recommendationName: {
    color: COLORS.dark,
    fontSize: 13,
    fontWeight: '800',
  },

  recommendationDescription: {
    color: COLORS.muted,
    fontSize: 11,
    marginTop: 4,
    lineHeight: 15,
  },

  recommendationBottom: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 7,
  },

  recommendationPrice: {
    color: COLORS.orange,
    fontWeight: '800',
    fontSize: 14,
  },

  smallAddButton: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: COLORS.orange,
    alignItems: 'center',
    justifyContent: 'center',
  },

  // Main layout - mobile
  mainLayout: {
    gap: 16,
  },

  // Main layout - desktop
  mainLayoutDesktop: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 24,
  },

  filterPanel: {
    width: '100%',
    gap: 12,
  },

  filterPanelDesktop: {
    width: 285,
    flexShrink: 0,
    gap: 12,
  },

  resultsContainer: {
    width: '100%',
    gap: 16,
    minWidth: 0,
  },

  resultsContainerDesktop: {
    flex: 1,
    minWidth: 0,
    gap: 20,
  },

  filterHeader: {
    backgroundColor: COLORS.white,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 16,
    paddingVertical: 15,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },

  filterHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },

  filterHeaderTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: COLORS.dark,
  },

  filterContainer: {
    backgroundColor: COLORS.white,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 16,
  },

  searchContainer: {
    height: 46,
    borderRadius: 11,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    marginBottom: 20,
  },

  searchInput: {
    flex: 1,
    minWidth: 0,
    color: COLORS.dark,
    fontSize: 13,
    paddingVertical: 0,
  },

  filterTitle: {
    color: COLORS.dark,
    fontSize: 14,
    fontWeight: '800',
    marginBottom: 12,
  },

  categoryList: {
    gap: 7,
  },

  categoryButton: {
    minHeight: 42,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 10,
    backgroundColor: '#FAFAF9',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },

  categoryButtonSelected: {
    backgroundColor: COLORS.orange,
  },

  categoryButtonText: {
    flex: 1,
    color: '#57534E',
    fontSize: 13,
    fontWeight: '600',
  },

  categoryButtonTextSelected: {
    color: COLORS.white,
    fontWeight: '800',
  },

  categoryCount: {
    color: COLORS.muted,
    fontSize: 12,
  },

  categoryCountSelected: {
    color: COLORS.white,
  },

  filterDivider: {
    height: 1,
    backgroundColor: '#F0EEEB',
    marginVertical: 18,
  },

  // Price filter
  priceHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },

  priceValue: {
    color: COLORS.orange,
    fontSize: 16,
    fontWeight: '800',
  },

  priceDescription: {
    color: COLORS.muted,
    fontSize: 12,
    marginTop: -5,
    marginBottom: 12,
  },

  priceControls: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },

  priceAdjustButton: {
    width: 32,
    height: 32,
    borderRadius: 9,
    backgroundColor: COLORS.orangeLight,
    alignItems: 'center',
    justifyContent: 'center',
  },

  priceAdjustText: {
    color: COLORS.orangeDark,
    fontSize: 21,
    fontWeight: '700',
    lineHeight: 25,
  },

  priceProgressContainer: {
    flex: 1,
    height: 7,
    backgroundColor: '#E7E5E4',
    borderRadius: 10,
    overflow: 'hidden',
  },

  priceProgress: {
    height: '100%',
    backgroundColor: COLORS.orange,
    borderRadius: 10,
  },

  priceFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 12,
  },

  priceRange: {
    color: COLORS.muted,
    fontSize: 12,
    fontWeight: '600',
  },

  resetText: {
    color: COLORS.orangeDark,
    fontSize: 12,
    fontWeight: '700',
  },

  // Tags
  tagList: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },

  tagButton: {
    borderRadius: 8,
    backgroundColor: '#F5F5F4',
    paddingHorizontal: 11,
    paddingVertical: 8,
    borderWidth: 1,
    borderColor: '#F5F5F4',
  },

  tagButtonSelected: {
    backgroundColor: COLORS.orange,
    borderColor: COLORS.orange,
  },

  tagText: {
    color: '#57534E',
    fontSize: 11,
    fontWeight: '700',
  },

  tagTextSelected: {
    color: COLORS.white,
  },

  resetAllButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    marginTop: 18,
    paddingVertical: 10,
    borderRadius: 9,
    backgroundColor: COLORS.orangeLight,
  },

  resetAllText: {
    color: COLORS.orangeDark,
    fontSize: 12,
    fontWeight: '700',
  },

  // Collection banner
  collectionBanner: {
    height: 145,
    borderRadius: 16,
    overflow: 'hidden',
    justifyContent: 'center',
    backgroundColor: COLORS.dark,
  },

  collectionBannerDesktop: {
    height: 190,
  },

  collectionImage: {
    borderRadius: 16,
  },

  collectionOverlay: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(20, 15, 10, 0.62)',
  },

  collectionContent: {
    paddingHorizontal: 20,
    paddingVertical: 15,
  },

  collectionLabel: {
    color: '#FDBA74',
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 2,
  },

  collectionTitle: {
    color: COLORS.white,
    fontSize: 23,
    fontWeight: '800',
    marginTop: 6,
  },

  collectionTitleDesktop: {
    fontSize: 30,
  },

  collectionDescription: {
    color: '#E7E5E4',
    fontSize: 11,
    marginTop: 5,
  },

  // Dishes
  dishesHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 7,
  },

  dishesTitle: {
    color: COLORS.dark,
    fontSize: 19,
    fontWeight: '800',
  },

  dishesSubtitle: {
    color: COLORS.muted,
    fontSize: 12,
    marginTop: 5,
  },

  dishesIcon: {
    width: 42,
    height: 42,
    borderRadius: 13,
    backgroundColor: COLORS.orangeLight,
    alignItems: 'center',
    justifyContent: 'center',
  },

  // Mobile dish list
  dishList: {
    gap: 16,
  },

  // Desktop dish grid
  dishListDesktop: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 18,
    alignItems: 'stretch',
  },

  // Tablet dish grid
  dishListTablet: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 14,
  },

  dishCard: {
    backgroundColor: COLORS.white,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    overflow: 'hidden',
  },

  dishCardDesktop: {
    width: '31.5%',
    flexGrow: 1,
    flexBasis: '30%',
    maxWidth: '33%',
  },

  dishCardTablet: {
    width: '48%',
    flexGrow: 1,
    flexBasis: '45%',
  },

  dishImageContainer: {
    height: 190,
    width: '100%',
    backgroundColor: '#F5F5F4',
  },

  dishImage: {
    width: '100%',
    height: '100%',
  },

  dishTag: {
    position: 'absolute',
    top: 12,
    left: 12,
    backgroundColor: COLORS.orange,
    borderRadius: 6,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },

  dishTagText: {
    color: COLORS.white,
    fontSize: 10,
    fontWeight: '800',
  },

  unavailableBadge: {
    position: 'absolute',
    right: 12,
    top: 12,
    backgroundColor: 'rgba(28, 25, 23, 0.85)',
    borderRadius: 6,
    paddingHorizontal: 9,
    paddingVertical: 6,
  },

  unavailableBadgeText: {
    color: COLORS.white,
    fontSize: 10,
    fontWeight: '700',
  },

  dishInfo: {
    paddingHorizontal: 15,
    paddingTop: 13,
    paddingBottom: 14,
  },

  dishName: {
    color: COLORS.dark,
    fontSize: 16,
    fontWeight: '800',
  },

  dishDescription: {
    color: COLORS.muted,
    fontSize: 12,
    lineHeight: 18,
    marginTop: 6,
    minHeight: 36,
  },

  dishBottom: {
    borderTopWidth: 1,
    borderTopColor: '#F0EEEB',
    marginTop: 12,
    paddingTop: 12,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },

  dishPrice: {
    color: COLORS.orange,
    fontSize: 20,
    fontWeight: '800',
  },

  addButton: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: COLORS.orange,
    alignItems: 'center',
    justifyContent: 'center',
  },

  addButtonDisabled: {
    backgroundColor: '#A8A29E',
  },

  // States
  stateContainer: {
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 16,
    paddingHorizontal: 20,
    paddingVertical: 35,
    alignItems: 'center',
    justifyContent: 'center',
  },

  stateText: {
    color: COLORS.muted,
    fontSize: 13,
    textAlign: 'center',
    marginTop: 12,
    lineHeight: 20,
  },

  errorText: {
    color: COLORS.danger,
    fontSize: 13,
    textAlign: 'center',
    lineHeight: 20,
  },

  emptyTitle: {
    color: COLORS.dark,
    fontSize: 16,
    fontWeight: '800',
    marginTop: 12,
  },

  retryButton: {
    backgroundColor: COLORS.orange,
    borderRadius: 9,
    paddingHorizontal: 18,
    paddingVertical: 10,
    marginTop: 16,
  },

  retryButtonText: {
    color: COLORS.white,
    fontSize: 12,
    fontWeight: '800',
  },

  // Footer
  footer: {
    backgroundColor: '#1C1917',
    paddingHorizontal: 22,
    paddingTop: 25,
    paddingBottom: 25,
    marginTop: 30,
  },

  footerInner: {
    width: '100%',
  },

  footerInnerDesktop: {
    maxWidth: 1200,
    alignSelf: 'center',
  },

  footerBrandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
  },

  footerBrand: {
    color: COLORS.white,
    fontSize: 22,
    fontWeight: '900',
    letterSpacing: 2,
  },

  footerDescription: {
    color: '#D6D3D1',
    fontSize: 12,
    lineHeight: 20,
    marginTop: 13,
    maxWidth: 600,
  },

  footerDivider: {
    height: 1,
    backgroundColor: '#44403C',
    marginVertical: 18,
  },

  footerCopyright: {
    color: '#A8A29E',
    fontSize: 11,
    textAlign: 'center',
  },
})
