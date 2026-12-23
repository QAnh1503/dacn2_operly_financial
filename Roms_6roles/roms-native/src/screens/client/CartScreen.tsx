
import React, { useMemo, useState } from 'react'
import {
  ActivityIndicator,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native'
import { useNavigation, useRoute } from '@react-navigation/native'
import { useQuery } from '@tanstack/react-query'
import {
  ArrowRight,
  CalendarCheck,
  Info,
  MapPin,
  Minus,
  Plus,
  ShoppingBag,
  Trash2,
  Utensils,
} from 'lucide-react-native'

import { useCartStore } from '@/stores/cartStore'
import { orderService } from '@/services/modules/orderService'
import { useClientLocale } from '@/contexts/ClientLocaleContext'
import { ROUTES } from '@/constants/routes'
import { formatCustomerUSD, parseValidPrice } from '@/utils/formatCustomerUSD'

const DEFAULT_DISH_IMAGE =
  'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=400&q=80'

const formatPrice = (value: unknown) => {
  const valid = parseValidPrice(value)
  return valid === null ? '--' : formatCustomerUSD(valid)
}

export default function CartScreen() {
  const navigation = useNavigation<any>()
  const route = useRoute<any>()
  const { t } = useClientLocale()
  const { width } = useWindowDimensions()
  const isCompactMobile = width < 400

  const {
    items,
    selectedDineInTable,
    setSelectedDineInTable,
    updateQuantity,
    removeItem,
    clearCart,
  } = useCartStore()

  const [isSubmitting, setIsSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState('')
  const [selectedTableId, setSelectedTableId] = useState<string | null>(null)

  const tablesQuery = useQuery({
    queryKey: ['customer', 'tables'],
    queryFn: orderService.getCustomerTables,
  })
  const customerTables = useMemo(
    () => (Array.isArray(tablesQuery.data) ? tablesQuery.data : []),
    [tablesQuery.data],
  )

  // Lấy tableId được truyền từ màn hình bàn ăn / store.
  const tableId = route.params?.tableId
  const qrToken = route.params?.qrToken
  const effectiveTableId =
    selectedTableId ??
    selectedDineInTable?.id ??
    (tableId && tableId !== 'demo' ? String(tableId) : null)

  // Khách đặt món trước và khách gọi món tại bàn (chỉ auto-QR nếu có qrToken).
  const isDineIn = Boolean(qrToken)

  // Tính tiền.
  const subtotal = useMemo(
    () =>
      items.reduce(
        (sum, item) =>
          sum + (parseValidPrice(item.menuItem.price) ?? 0) * item.quantity,
        0,
      ),
    [items],
  )

  const tax = subtotal * 0.08
  const total = subtotal + tax

  const handleGoToMenu = () => {
    if (isDineIn) {
      navigation.navigate(ROUTES.CLIENT.MENU, { tableId })
    } else {
      navigation.navigate(ROUTES.CLIENT.MENU)
    }
  }

  const handleCheckout = async () => {
    if (items.length === 0 || isSubmitting) return

    setSubmitError('')

    // 1. Đặt món trước: chuyển sang màn hình đặt bàn.
    if (!isDineIn) {
      navigation.navigate(ROUTES.RESERVATION)
      return
    }

    // 2. Gọi món tại bàn: gửi order đến backend.
    try {
      setIsSubmitting(true)

      if (!qrToken) {
        setSubmitError(t('Vui lòng quét lại mã QR tại bàn.', 'Please scan the QR code on your table again.'))
        return
      }
      const { table, session } = await orderService.resolveCustomerQr(qrToken)
      if (tableId && table.id !== tableId) {
        setSubmitError(t('Mã QR không khớp với bàn đã chọn.', 'The QR code does not match the selected table.'))
        return
      }
      const order = await orderService.createCustomerOrder({
        qrToken,
        sessionId: session.id,
        items: items.map(({ menuItem, quantity }) => ({
          menuItemId: menuItem.id,
          quantity,
        })),
      })

      // Chỉ xóa giỏ hàng sau khi backend tạo order thành công.
      clearCart()

      navigation.navigate(ROUTES.CLIENT.ORDER_STATUS, {
        tableId: table.id,
        orderId: order.id,
      })
    } catch (error: any) {
      const message = error?.response?.data?.message

      setSubmitError(
        Array.isArray(message)
          ? message.join(', ')
          : message ||
              t(
                'Không thể gửi đơn gọi món. Vui lòng thử lại hoặc nhờ nhân viên phục vụ hỗ trợ.',
                'We could not send your order. Please try again or ask a waiter for help.',
              ),
      )
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleDineInAtTable = async () => {
    if (items.length === 0 || isSubmitting) return
    if (!effectiveTableId) {
      setSubmitError(t('Vui lòng chọn bàn trống ở mục Đơn tại bàn trước khi gửi đơn.', 'Please select an available table first before sending a dine-in order.'))
      return
    }
    setSubmitError('')
    try {
      setIsSubmitting(true)
      const sessionId =
        selectedDineInTable?.id === effectiveTableId
          ? selectedDineInTable?.sessionId ?? undefined
          : undefined
      const order = await orderService.createCustomerDineInOrder({
        tableId: effectiveTableId,
        ...(sessionId ? { sessionId } : {}),
        items: items.map(({ menuItem, quantity }) => ({
          menuItemId: menuItem.id,
          quantity,
        })),
      })
      clearCart()
      navigation.navigate(ROUTES.CLIENT.ORDER_STATUS, {
        tableId: effectiveTableId,
        orderId: order.id,
      })
    } catch (error: any) {
      const message = error?.response?.data?.message
      setSubmitError(
        Array.isArray(message)
          ? message.join(', ')
          : message || t('Không thể gửi đơn gọi món tại bàn.', 'Could not place dine-in order.'),
      )
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      {/* HEADER */}
      <View style={styles.header}>
        <View style={styles.headerTitleRow}>
          <ShoppingBag size={25} color="#F97316" />

          <Text style={styles.headerTitle}>
            {isDineIn
              // ? t('Giỏ hàng gọi món tại bàn', 'Dine-In Cart')
              // : t('Giỏ hàng món ăn (Đặt trước)', 'Pre-Order Cart')
              ? t('Giỏ hàng', 'Cart')
              : t('Giỏ hàng', 'Cart')
              }
          </Text>
        </View>

        {/* <Text style={styles.headerDescription}>
          {isDineIn
            ? t(
                'Các món sẽ được gửi trực tiếp đến Bếp để chế biến cho bàn của bạn.',
                'Dishes will be sent straight to the kitchen for preparation.',
              )
            : t(
                'Các món bạn chọn sẽ được liên kết với đơn đặt bàn để nhà hàng chuẩn bị chu đáo trước.',
                'Your selected dishes will be included with your table reservation.',
              )}
        </Text> */}

        {items.length > 0 && (
          <Pressable
            onPress={handleGoToMenu}
            style={({ pressed }) => [
              styles.addMoreButton,
              pressed && styles.pressed,
            ]}
          >
            <Plus size={15} color="#EA580C" />
            <Text style={styles.addMoreText}>
              {t('Thêm món khác từ thực đơn', 'Add more dishes from menu')}
            </Text>
          </Pressable>
        )}
      </View>

      {/* PRE-ORDER NOTICE */}
      {/* {items.length > 0 && !isDineIn && (
        <View style={styles.notice}>
          <Info size={20} color="#D97706" />

          <View style={styles.noticeContent}>
            <Text style={styles.noticeTitle}>
              {t(
                'Bạn đang chọn món để Đặt bàn trước (Pre-order):',
                'You are selecting dishes for Table Reservation (Pre-order):',
              )}
            </Text>

            <Text style={styles.noticeDescription}>
              {t(
                'Nhấn nút "Tiếp tục đặt bàn" bên dưới để chọn Ngày, Giờ và Số lượng khách. Món ăn sẽ được ghi nhận vào đơn đặt của bạn.',
                'Click "Proceed to reservation" below to choose Date, Time, and Party size. Dishes will be included in your reservation.',
              )}
            </Text>
          </View>
        </View>
      )} */}

      {/* EMPTY CART */}
      {items.length === 0 ? (
        <View style={styles.emptyContainer}>
          <View style={styles.emptyIcon}>
            <Utensils size={34} color="#F97316" />
          </View>

          <Text style={styles.emptyTitle}>
            {t(
              'Giỏ hàng của bạn đang trống',
              'Your cart is currently empty',
            )}
          </Text>

          <Text style={styles.emptyDescription}>
            {t(
              'Hãy khám phá thực đơn đa dạng và chọn những món ăn hấp dẫn bạn yêu thích nhé!',
              'Explore our delicious menu and pick your favorite dishes!',
            )}
          </Text>

          <Pressable
            onPress={handleGoToMenu}
            style={({ pressed }) => [
              styles.exploreButton,
              pressed && styles.pressed,
            ]}
          >
            <Text style={styles.exploreButtonText}>
              {t('Khám phá thực đơn ngay', 'Explore the menu')}
            </Text>
            <ArrowRight size={17} color="#FFFFFF" />
          </Pressable>
        </View>
      ) : (
        <>
          {/* CART ITEMS */}
          <View style={styles.itemList}>
            <Text style={styles.sectionTitle}>
              {t('Món ăn đã chọn', 'Selected dishes')} ({items.length})
            </Text>

            {items.map((item) => {
              const menuItem = item.menuItem
              const unitPrice = parseValidPrice(menuItem.price)
              const itemTotal =
                unitPrice === null ? null : unitPrice * item.quantity

              return (
                <View key={menuItem.id} style={styles.cartItem}>
                  <Image
                    source={{
                      uri: menuItem.imageUrl || DEFAULT_DISH_IMAGE,
                    }}
                    style={styles.dishImage}
                    resizeMode="cover"
                  />

                  <View style={styles.itemInfo}>
                    <Text
                      style={styles.dishName}
                      numberOfLines={2}
                    >
                      {menuItem.name}
                    </Text>

                    <Text style={styles.dishPrice}>
                      {unitPrice === null
                        ? t('Chưa có giá', 'Price unavailable')
                        : formatPrice(unitPrice)}
                    </Text>

                    <Text style={styles.itemTotal}>
                      {t('Thành tiền:', 'Subtotal:')}{' '}
                      {itemTotal === null ? '--' : formatPrice(itemTotal)}
                    </Text>
                  </View>

                  <View style={styles.itemActions}>
                    <View style={styles.quantityControl}>
                      <Pressable
                        onPress={() =>
                          updateQuantity(
                            menuItem.id,
                            Math.max(1, item.quantity - 1),
                          )
                        }
                        style={styles.quantityButton}
                        accessibilityLabel={t(
                          'Giảm số lượng',
                          'Decrease quantity',
                        )}
                      >
                        <Minus size={14} color="#57534E" />
                      </Pressable>

                      <Text style={styles.quantityText}>
                        {item.quantity}
                      </Text>

                      <Pressable
                        onPress={() =>
                          updateQuantity(
                            menuItem.id,
                            item.quantity + 1,
                          )
                        }
                        style={styles.quantityButton}
                        accessibilityLabel={t(
                          'Tăng số lượng',
                          'Increase quantity',
                        )}
                      >
                        <Plus size={14} color="#57534E" />
                      </Pressable>
                    </View>

                    <Pressable
                      onPress={() => removeItem(menuItem.id)}
                      style={styles.removeButton}
                      accessibilityLabel={t('Xóa món', 'Remove item')}
                    >
                      <Trash2 size={17} color="#EF4444" />
                    </Pressable>
                  </View>
                </View>
              )
            })}
          </View>

          {/* ORDER SUMMARY */}
          <View style={styles.summary}>
            <Text style={styles.summaryTitle}>
              {t('Tóm tắt đơn hàng', 'Order summary')}
            </Text>

            <View style={styles.summaryDivider} />

            <View style={styles.summaryRow}>
              <Text style={styles.summaryLabel}>
                {t('Tạm tính', 'Subtotal')}
              </Text>
              <Text style={styles.summaryValue}>
                {formatPrice(subtotal)}
              </Text>
            </View>

            <View style={styles.summaryRow}>
              <Text style={styles.summaryLabel}>
                {t('Thuế VAT (8%)', 'Tax (8%)')}
              </Text>
              <Text style={styles.summaryValue}>
                {formatPrice(tax)}
              </Text>
            </View>

            <View style={styles.summaryDivider} />

            <View style={styles.totalRow}>
              <Text style={styles.totalLabel}>
                {t('Tổng cộng', 'Total')}
              </Text>
              <Text style={styles.totalValue}>
                {formatPrice(total)}
              </Text>
            </View>

            {/* SUBMIT ERROR */}
            {submitError !== '' && (
              <View style={styles.errorBox}>
                <Info size={17} color="#DC2626" />
                <Text style={styles.errorText}>{submitError}</Text>
              </View>
            )}

            {/* DINE-IN TABLE PICKER */}
            {!isDineIn && (
              <View style={{ marginTop: 12, paddingTop: 12, borderTopWidth: 1, borderTopColor: '#F5F5F4' }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                    <MapPin size={15} color="#EA580C" />
                    <Text style={{ fontSize: 13, fontWeight: '700', color: '#292524' }}>
                      {effectiveTableId && selectedDineInTable?.id === effectiveTableId
                        ? t(`Bàn đã chọn: ${selectedDineInTable.tableNumber}`, `Selected table: ${selectedDineInTable.tableNumber}`)
                        : t('Chọn bàn nếu bạn gọi món tại quán:', 'Select an available table for dine-in:')}
                    </Text>
                  </View>
                  <Pressable onPress={() => navigation.navigate(ROUTES.CLIENT.ORDER_STATUS, { pickTable: true })}>
                    <Text style={{ fontSize: 12, fontWeight: '700', color: '#EA580C' }}>
                      {t('Xem sơ đồ bàn', 'View table map')}
                    </Text>
                  </Pressable>
                </View>

                {tablesQuery.isLoading ? (
                  <ActivityIndicator size="small" color="#F97316" style={{ alignSelf: 'flex-start', marginBottom: 10 }} />
                ) : customerTables.length === 0 ? (
                  <Text style={{ fontSize: 12, color: '#78716C', marginBottom: 10 }}>
                    {t('Không tải được danh sách bàn. Vui lòng thử lại.', 'Could not load tables. Please try again.')}
                  </Text>
                ) : (
                  <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingBottom: 10 }}>
                    {customerTables.map((tb: any) => {
                      const selectable = tb.status === 'AVAILABLE' || Boolean(tb.isOwnActiveSession)
                      const active = effectiveTableId === tb.id
                      return (
                        <Pressable
                          key={tb.id}
                          disabled={!selectable}
                          onPress={() => {
                            setSelectedTableId(tb.id)
                            setSelectedDineInTable({
                              id: tb.id,
                              tableNumber: tb.tableNumber,
                              floor: tb.floor,
                              sessionId: tb.isOwnActiveSession ? tb.diningSessions?.[0]?.id ?? null : null,
                            })
                          }}
                          style={{
                            paddingHorizontal: 12,
                            paddingVertical: 8,
                            borderRadius: 10,
                            borderWidth: 1,
                            borderColor: active ? '#F97316' : '#E7E5E4',
                            backgroundColor: !selectable ? '#F3F4F6' : active ? '#FFF7ED' : '#FFFFFF',
                            opacity: selectable ? 1 : 0.6,
                          }}
                        >
                          <Text style={{ fontSize: 12, fontWeight: '700', color: !selectable ? '#9CA3AF' : active ? '#EA580C' : '#44403C' }}>
                            {t(`Bàn ${tb.tableNumber}`, `Table ${tb.tableNumber}`)} ({tb.capacity} {t('chỗ', 'seats')})
                            {!selectable ? ` · ${t('Đang bận', 'Busy')}` : ''}
                          </Text>
                        </Pressable>
                      )
                    })}
                  </ScrollView>
                )}
              </View>
            )}

            {/* CHECKOUT */}
            {isDineIn ? (
              <Pressable
                onPress={handleCheckout}
                disabled={isSubmitting}
                style={({ pressed }) => [
                  styles.checkoutButton,
                  (pressed || isSubmitting) && styles.checkoutButtonPressed,
                ]}
              >
                {isSubmitting ? (
                  <>
                    <ActivityIndicator size="small" color="#FFFFFF" />
                    <Text style={styles.checkoutText}>
                      {t('Đang gửi gọi món...', 'Sending order...')}
                    </Text>
                  </>
                ) : (
                  <>
                    <Utensils size={18} color="#FFFFFF" />
                    <Text style={styles.checkoutText}>
                      {t('Gửi gọi món vào bếp', 'Place Order')}
                    </Text>
                    <ArrowRight size={18} color="#FFFFFF" />
                  </>
                )}
              </Pressable>
            ) : (
              <View style={{ flexDirection: 'row', gap: isCompactMobile ? 8 : 12, marginTop: 8 }}>
                <Pressable
                  onPress={handleCheckout}
                  disabled={isSubmitting}
                  style={({ pressed }) => [
                    styles.checkoutButton,
                    { flex: 1, marginTop: 0, paddingHorizontal: isCompactMobile ? 8 : 12 },
                    (pressed || isSubmitting) && styles.checkoutButtonPressed,
                  ]}
                >
                  <CalendarCheck size={16} color="#FFFFFF" />
                  <Text style={[styles.checkoutText, { fontSize: isCompactMobile ? 12 : 13, textAlign: 'center' }]} numberOfLines={2}>
                    {t('Đặt bàn trước', 'Proceed to Reservation')}
                  </Text>
                </Pressable>

                <Pressable
                  onPress={handleDineInAtTable}
                  disabled={isSubmitting || !effectiveTableId}
                  style={({ pressed }) => [
                    styles.checkoutButton,
                    {
                      flex: 1,
                      marginTop: 0,
                      backgroundColor: effectiveTableId ? '#1C1917' : '#A8A29E',
                      paddingHorizontal: isCompactMobile ? 8 : 12,
                    },
                    (pressed || isSubmitting) && styles.checkoutButtonPressed,
                  ]}
                >
                  <Utensils size={16} color="#FFFFFF" />
                  <Text style={[styles.checkoutText, { fontSize: isCompactMobile ? 12 : 13, textAlign: 'center' }]} numberOfLines={2}>
                    {isSubmitting
                      ? t('Đang gửi đơn...', 'Sending...')
                      : t('Gửi đơn xuống bếp', 'Send Order to Kitchen')}
                  </Text>
                </Pressable>
              </View>
            )}

            {/* DINE-IN HINT */}
            {!isDineIn && (
              <Text style={styles.hint}>
                💡{' '}
                {effectiveTableId
                  ? t(
                      'Đơn sẽ được gửi thẳng xuống bếp và gắn với bàn bạn đã chọn.',
                      'Your order will be sent to the kitchen for your selected table.',
                    )
                  : t(
                      'Chọn bàn ở mục Đơn tại bàn hoặc ngay phía trên để gọi món tại quán, hoặc nhấn Đặt bàn trước.',
                      'Pick a table in My Order or above to dine in, or proceed to reservation pre-order.',
                    )}
              </Text>
            )}
          </View>
        </>
      )}
    </ScrollView>
  )
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFAF2',
  },
  content: {
    padding: 18,
    paddingBottom: 36,
  },

  // Header
  header: {
    marginBottom: 22,
  },
  headerTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  headerTitle: {
    flex: 1,
    color: '#1C1917',
    fontSize: 22,
    fontWeight: '800',
  },
  headerDescription: {
    color: '#78716C',
    fontSize: 13,
    lineHeight: 21,
    marginTop: 9,
  },
  addMoreButton: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    marginTop: 15,
    paddingHorizontal: 13,
    paddingVertical: 10,
    borderWidth: 1,
    borderColor: '#FED7AA',
    borderRadius: 12,
    backgroundColor: '#FFFFFF',
  },
  addMoreText: {
    color: '#EA580C',
    fontSize: 12,
    fontWeight: '700',
  },

  // Notice
  notice: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    padding: 15,
    marginBottom: 20,
    backgroundColor: '#FFFBEB',
    borderWidth: 1,
    borderColor: '#FDE68A',
    borderRadius: 15,
  },
  noticeContent: {
    flex: 1,
    gap: 5,
  },
  noticeTitle: {
    color: '#92400E',
    fontSize: 12,
    lineHeight: 19,
    fontWeight: '800',
  },
  noticeDescription: {
    color: '#92400E',
    fontSize: 12,
    lineHeight: 19,
  },

  // Empty state
  emptyContainer: {
    alignItems: 'center',
    paddingHorizontal: 22,
    paddingVertical: 45,
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    borderWidth: 1,
    borderColor: '#F5F5F4',
  },
  emptyIcon: {
    width: 68,
    height: 68,
    borderRadius: 34,
    backgroundColor: '#FFF7ED',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 17,
  },
  emptyTitle: {
    color: '#1C1917',
    fontSize: 19,
    fontWeight: '800',
    textAlign: 'center',
  },
  emptyDescription: {
    color: '#78716C',
    fontSize: 13,
    lineHeight: 21,
    textAlign: 'center',
    marginTop: 8,
  },
  exploreButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 9,
    backgroundColor: '#F97316',
    paddingHorizontal: 20,
    paddingVertical: 14,
    borderRadius: 12,
    marginTop: 23,
  },
  exploreButtonText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '800',
  },

  // Cart items
  itemList: {
    gap: 13,
    marginBottom: 22,
  },
  sectionTitle: {
    color: '#292524',
    fontSize: 16,
    fontWeight: '800',
    marginBottom: 3,
  },
  cartItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    padding: 12,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#F5F5F4',
    borderRadius: 17,
    elevation: 1,
  },
  dishImage: {
    width: 76,
    height: 76,
    borderRadius: 12,
    backgroundColor: '#F5F5F4',
  },
  itemInfo: {
    flex: 1,
    minWidth: 0,
    gap: 4,
  },
  dishName: {
    color: '#292524',
    fontSize: 13,
    fontWeight: '800',
  },
  dishPrice: {
    color: '#F97316',
    fontSize: 13,
    fontWeight: '800',
  },
  itemTotal: {
    color: '#78716C',
    fontSize: 11,
    fontWeight: '600',
  },
  itemActions: {
    alignItems: 'center',
    gap: 9,
  },
  quantityControl: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E7E5E4',
    borderRadius: 10,
    backgroundColor: '#FAFAF9',
  },
  quantityButton: {
    width: 27,
    height: 30,
    alignItems: 'center',
    justifyContent: 'center',
  },
  quantityText: {
    minWidth: 23,
    textAlign: 'center',
    color: '#292524',
    fontSize: 12,
    fontWeight: '800',
  },
  removeButton: {
    padding: 7,
  },

  // Summary
  summary: {
    padding: 19,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#F5F5F4',
    borderRadius: 22,
    elevation: 2,
  },
  summaryTitle: {
    color: '#1C1917',
    fontSize: 17,
    fontWeight: '800',
  },
  summaryDivider: {
    height: 1,
    backgroundColor: '#F5F5F4',
    marginVertical: 16,
  },
  summaryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  summaryLabel: {
    color: '#78716C',
    fontSize: 13,
  },
  summaryValue: {
    color: '#292524',
    fontSize: 13,
    fontWeight: '700',
  },
  totalRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 20,
  },
  totalLabel: {
    color: '#1C1917',
    fontSize: 15,
    fontWeight: '800',
  },
  totalValue: {
    color: '#F97316',
    fontSize: 21,
    fontWeight: '900',
  },

  // Error
  errorBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    padding: 12,
    marginBottom: 15,
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#FECACA',
    borderRadius: 12,
  },
  errorText: {
    flex: 1,
    color: '#DC2626',
    fontSize: 12,
    lineHeight: 18,
  },

  // Checkout
  checkoutButton: {
    minHeight: 51,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 9,
    paddingHorizontal: 12,
    paddingVertical: 14,
    backgroundColor: '#F97316',
    borderRadius: 12,
    elevation: 3,
  },
  checkoutButtonPressed: {
    opacity: 0.75,
  },
  checkoutText: {
    flexShrink: 1,
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '800',
    textAlign: 'center',
  },
  hint: {
    color: '#A8A29E',
    fontSize: 11,
    lineHeight: 18,
    textAlign: 'center',
    marginTop: 16,
  },
  pressed: {
    opacity: 0.7,
  },
})
