
import React, { useMemo, useState } from 'react'
import {
  ActivityIndicator,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  Alert,
} from 'react-native'
import {
  useNavigation,
  useRoute,
} from '@react-navigation/native'
import { useQuery } from '@tanstack/react-query'
import {
  ArrowLeft,
  Minus,
  Plus,
  ShoppingCart,
  UtensilsCrossed,
} from 'lucide-react-native'

import { useCartStore } from '@/stores/cartStore'
import { menuService } from '@/services/modules/menuService'
import { queryKeys } from '@/constants/queryKeys'
import { formatCustomerUSD, parseValidPrice } from '@/utils/formatCustomerUSD'

const COLORS = {
  background: '#FFFAF2',
  white: '#FFFFFF',
  primary: '#F97316',
  primaryLight: '#FFF0E5',
  text: '#292524',
  secondary: '#78716C',
  muted: '#A8A29E',
  border: '#E7E5E4',
  surface: '#F5F5F4',
  warning: '#92400E',
  warningBg: '#FFFBEB',
  success: '#15803D',
}

interface DishDetailRouteParams {
  dishId?: string
}

export default function DishDetailScreen() {
  const navigation = useNavigation<any>()
  const route = useRoute<any>()

  const { dishId } = (route.params ?? {}) as DishDetailRouteParams

  const addItem = useCartStore((state) => state.addItem)

  const [quantity, setQuantity] = useState(1)

  const {
    data: dish,
    isLoading,
    isError,
    refetch,
  } = useQuery({
    queryKey: queryKeys.menu.byId(dishId ?? ''),
    queryFn: () => menuService.getById(dishId!),
    enabled: Boolean(dishId),
  })

  const {
    data: menuItems = [],
  } = useQuery({
    queryKey: queryKeys.menu.all(),
    queryFn: menuService.getAll,
  })

  const relatedDishes = useMemo(() => {
    if (!dish) return []
    const currentCategoryId = dish.categoryId ?? dish.category?.id

    return menuItems
      .filter(
        (item) =>
          (item.categoryId ?? item.category?.id) === currentCategoryId &&
          item.id !== dish.id,
      )
      .slice(0, 4)
  }, [menuItems, dish])

  const dishPrice = parseValidPrice(dish?.price)
  const canOrder = Boolean(
    dish?.isAvailable && !dish?.isLowStock && dishPrice !== null,
  )

  const handleAddToCart = () => {
    if (!dish || !canOrder || dishPrice === null) return

    addItem({ ...dish, price: dishPrice }, quantity)

    Alert.alert(
      'Added to cart',
      `${dish.name} × ${quantity} has been added to your cart.`,
      [
        {
          text: 'Continue shopping',
          style: 'cancel',
        },
        {
          text: 'View cart',
          onPress: () => {
            navigation.navigate('ClientCart')
          },
        },
      ],
    )
  }

  const handleOpenDish = (relatedDishId: string) => {
    navigation.push('DishDetail', {
      dishId: relatedDishId,
    })
  }

  if (isLoading) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator
          size="large"
          color={COLORS.primary}
        />
        <Text style={styles.loadingText}>
          Loading dish...
        </Text>
      </View>
    )
  }

  if (isError || !dish) {
    return (
      <View style={styles.centerContainer}>
        <View style={styles.errorIcon}>
          <UtensilsCrossed
            size={30}
            color={COLORS.muted}
          />
        </View>

        <Text style={styles.errorTitle}>
          Unable to load this dish
        </Text>

        <Text style={styles.errorDescription}>
          Please check your connection and try again.
        </Text>

        <Pressable
          style={styles.retryButton}
          onPress={() => refetch()}
        >
          <Text style={styles.retryButtonText}>
            Try again
          </Text>
        </Pressable>

        <Pressable
          style={styles.backButton}
          onPress={() => navigation.goBack()}
        >
          <Text style={styles.backButtonText}>
            Back to Menu
          </Text>
        </Pressable>
      </View>
    )
  }

  const imageUrl = dish.imageUrl

  return (
    <View style={styles.container}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {/* HEADER */}
        <Pressable
          style={styles.backLink}
          onPress={() => navigation.goBack()}
        >
          <ArrowLeft
            size={19}
            color={COLORS.secondary}
          />
          <Text style={styles.backLinkText}>
            Back to Menu
          </Text>
        </Pressable>

        {/* DISH DETAIL */}
        <View style={styles.detailCard}>
          {/* IMAGE */}
          <View style={styles.imageContainer}>
            {imageUrl ? (
              <Image
                source={{ uri: imageUrl }}
                style={styles.dishImage}
                resizeMode="cover"
              />
            ) : (
              <View style={styles.imagePlaceholder}>
                <UtensilsCrossed
                  size={52}
                  color={COLORS.muted}
                />
                <Text style={styles.placeholderText}>
                  No image available
                </Text>
              </View>
            )}
          </View>

          {/* CONTENT */}
          <View style={styles.detailContent}>
            <View style={styles.topInfo}>
              <View style={styles.categoryBadge}>
                <Text style={styles.categoryText}>
                  {dish.category?.name ?? 'Uncategorized'}
                </Text>
              </View>

              <View style={styles.availabilityBadge}>
                <View
                  style={[
                    styles.statusDot,
                    {
                      backgroundColor: canOrder
                        ? COLORS.success
                        : '#D97706',
                    },
                  ]}
                />
                <Text
                  style={[
                    styles.availabilityText,
                    {
                      color: canOrder
                        ? COLORS.success
                        : COLORS.warning,
                    },
                  ]}
                >
                  {canOrder ? 'Available' : 'Unavailable'}
                </Text>
              </View>
            </View>

            <Text style={styles.dishName}>
              {dish.name}
            </Text>

            <Text style={styles.price}>
              {dishPrice === null
                ? 'Price unavailable'
                : formatCustomerUSD(dishPrice)}
            </Text>

            <Text style={styles.description}>
              {dish.description || 'No description available.'}
            </Text>

            {/* INGREDIENTS */}
            {!!dish.recipes?.length && (
              <View style={styles.ingredientsSection}>
                <Text style={styles.sectionLabel}>
                  INGREDIENTS
                </Text>

                <View style={styles.ingredientsList}>
                  {dish.recipes.map((recipe: any) => (
                    <View
                      key={recipe.id}
                      style={styles.ingredientBadge}
                    >
                      <Text style={styles.ingredientText}>
                        {recipe.itemName}
                      </Text>
                    </View>
                  ))}
                </View>
              </View>
            )}

            {/* UNAVAILABLE MESSAGE */}
            {!canOrder && (
              <View style={styles.warningBox}>
                <Text style={styles.warningText}>
                  This dish is currently unavailable.
                </Text>
              </View>
            )}

            {/* QUANTITY & ADD TO CART */}
            <View style={styles.purchaseSection}>
              <Text style={styles.sectionLabel}>
                QUANTITY
              </Text>

              <View style={styles.purchaseRow}>
                <View style={styles.quantityControl}>
                  <Pressable
                    accessibilityLabel="Decrease quantity"
                    disabled={quantity <= 1}
                    onPress={() =>
                      setQuantity((current) =>
                        Math.max(1, current - 1),
                      )
                    }
                    style={[
                      styles.quantityButton,
                      quantity <= 1 && styles.disabledButton,
                    ]}
                  >
                    <Minus
                      size={17}
                      color={
                        quantity <= 1
                          ? COLORS.muted
                          : COLORS.text
                      }
                    />
                  </Pressable>

                  <Text style={styles.quantityText}>
                    {quantity}
                  </Text>

                  <Pressable
                    accessibilityLabel="Increase quantity"
                    onPress={() =>
                      setQuantity((current) => current + 1)
                    }
                    style={styles.quantityButton}
                  >
                    <Plus
                      size={17}
                      color={COLORS.text}
                    />
                  </Pressable>
                </View>
              </View>

              <Pressable
                disabled={!canOrder}
                onPress={handleAddToCart}
                style={[
                  styles.addToCartButton,
                  !canOrder && styles.addToCartDisabled,
                ]}
              >
                <ShoppingCart
                  size={19}
                  color={COLORS.white}
                />

                <Text style={styles.addToCartText}>
                  {dishPrice === null
                    ? 'Price unavailable'
                    : canOrder
                      ? `Add to Cart (${formatCustomerUSD(dishPrice * quantity)})`
                      : 'Currently Unavailable'}
                </Text>
              </Pressable>
            </View>
          </View>
        </View>

        {/* RELATED DISHES */}
        {relatedDishes.length > 0 && (
          <View style={styles.relatedSection}>
            <Text style={styles.relatedTitle}>
              You may also like
            </Text>

            <View style={styles.relatedList}>
              {relatedDishes.map((item) => (
                <Pressable
                  key={item.id}
                  style={styles.relatedCard}
                  onPress={() => handleOpenDish(item.id)}
                >
                  {item.imageUrl ? (
                    <Image
                      source={{ uri: item.imageUrl }}
                      style={styles.relatedImage}
                      resizeMode="cover"
                    />
                  ) : (
                    <View style={styles.relatedImagePlaceholder}>
                      <UtensilsCrossed
                        size={28}
                        color={COLORS.muted}
                      />
                    </View>
                  )}

                  <Text
                    style={styles.relatedName}
                    numberOfLines={2}
                  >
                    {item.name}
                  </Text>

                  <Text style={styles.relatedPrice}>
                    {(() => {
                      const itemPrice = parseValidPrice(item.price)
                      return itemPrice === null
                        ? 'Price unavailable'
                        : formatCustomerUSD(itemPrice)
                    })()}
                  </Text>
                </Pressable>
              ))}
            </View>
          </View>
        )}
      </ScrollView>
    </View>
  )
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },

  scrollContent: {
    padding: 16,
    paddingBottom: 36,
  },

  centerContainer: {
    flex: 1,
    backgroundColor: COLORS.background,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },

  loadingText: {
    marginTop: 12,
    fontSize: 14,
    color: COLORS.secondary,
  },

  errorIcon: {
    width: 76,
    height: 76,
    borderRadius: 38,
    backgroundColor: COLORS.surface,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 18,
  },

  errorTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.text,
    textAlign: 'center',
  },

  errorDescription: {
    fontSize: 14,
    color: COLORS.secondary,
    marginTop: 8,
    textAlign: 'center',
  },

  retryButton: {
    marginTop: 22,
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 12,
    backgroundColor: COLORS.primary,
  },

  retryButtonText: {
    color: COLORS.white,
    fontWeight: '700',
  },

  backButton: {
    marginTop: 14,
    padding: 10,
  },

  backButtonText: {
    color: COLORS.secondary,
    fontWeight: '600',
  },

  backLink: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 8,
    paddingVertical: 12,
    marginBottom: 8,
  },

  backLinkText: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.secondary,
  },

  detailCard: {
    backgroundColor: COLORS.white,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: COLORS.border,
    overflow: 'hidden',
  },

  imageContainer: {
    width: '100%',
    height: 280,
    backgroundColor: COLORS.surface,
  },

  dishImage: {
    width: '100%',
    height: '100%',
  },

  imagePlaceholder: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },

  placeholderText: {
    marginTop: 10,
    color: COLORS.muted,
    fontSize: 13,
  },

  detailContent: {
    padding: 20,
  },

  topInfo: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 10,
  },

  categoryBadge: {
    backgroundColor: COLORS.primaryLight,
    borderRadius: 20,
    paddingHorizontal: 12,
    paddingVertical: 7,
  },

  categoryText: {
    color: COLORS.primary,
    fontSize: 12,
    fontWeight: '700',
  },

  availabilityBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },

  statusDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },

  availabilityText: {
    fontSize: 12,
    fontWeight: '600',
  },

  dishName: {
    marginTop: 22,
    fontSize: 27,
    lineHeight: 35,
    fontWeight: '800',
    color: COLORS.text,
  },

  price: {
    marginTop: 12,
    fontSize: 29,
    fontWeight: '800',
    color: COLORS.primary,
  },

  description: {
    marginTop: 14,
    fontSize: 14,
    lineHeight: 23,
    color: COLORS.secondary,
  },

  ingredientsSection: {
    marginTop: 26,
  },

  sectionLabel: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1,
    color: COLORS.muted,
  },

  ingredientsList: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 12,
  },

  ingredientBadge: {
    backgroundColor: COLORS.surface,
    paddingHorizontal: 11,
    paddingVertical: 8,
    borderRadius: 8,
  },

  ingredientText: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.text,
  },

  warningBox: {
    marginTop: 22,
    padding: 13,
    borderRadius: 12,
    backgroundColor: COLORS.warningBg,
  },

  warningText: {
    color: COLORS.warning,
    fontSize: 13,
    fontWeight: '600',
  },

  purchaseSection: {
    marginTop: 28,
    paddingTop: 22,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },

  purchaseRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 12,
  },

  quantityControl: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    padding: 4,
  },

  quantityButton: {
    width: 38,
    height: 38,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 9,
    backgroundColor: COLORS.white,
  },

  disabledButton: {
    opacity: 0.5,
  },

  quantityText: {
    width: 42,
    textAlign: 'center',
    fontSize: 15,
    fontWeight: '800',
    color: COLORS.text,
  },

  addToCartButton: {
    marginTop: 18,
    minHeight: 52,
    borderRadius: 13,
    backgroundColor: COLORS.primary,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 14,
  },

  addToCartDisabled: {
    backgroundColor: '#A8A29E',
  },

  addToCartText: {
    color: COLORS.white,
    fontSize: 14,
    fontWeight: '800',
  },

  relatedSection: {
    marginTop: 32,
  },

  relatedTitle: {
    fontSize: 23,
    fontWeight: '800',
    color: COLORS.text,
    marginBottom: 18,
  },

  relatedList: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },

  relatedCard: {
    width: '48%',
    flexGrow: 1,
    backgroundColor: COLORS.white,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 10,
  },

  relatedImage: {
    width: '100%',
    height: 125,
    borderRadius: 11,
    backgroundColor: COLORS.surface,
  },

  relatedImagePlaceholder: {
    width: '100%',
    height: 125,
    borderRadius: 11,
    backgroundColor: COLORS.surface,
    justifyContent: 'center',
    alignItems: 'center',
  },

  relatedName: {
    marginTop: 11,
    fontSize: 13,
    lineHeight: 19,
    fontWeight: '700',
    color: COLORS.text,
  },

  relatedPrice: {
    marginTop: 8,
    fontSize: 14,
    fontWeight: '800',
    color: COLORS.primary,
  },
})
